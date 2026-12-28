"""Smoke test for Lab 22 (human approval for agent actions): an unapproved, rejected, expired, or changed
write never reaches the store, a retry yields exactly one refund, and tampering with the audit log is
detected."""
import copy
import importlib
import io
import py_compile
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / "labs" / "local" / "lab-22-human-approval-for-agent-actions"


def load(name):
    """Import a lab module by name, making sure it comes from THIS lab's folder.

    Several labs reuse module names (for example tracking_api.py in Labs 10 and 11). When the whole
    suite runs in one process, a module cached by another lab's test would otherwise be reused here.
    """
    lab = str(LAB)
    if lab in sys.path:
        sys.path.remove(lab)
    sys.path.insert(0, lab)  # the lab modules import each other by name
    cached = sys.modules.get(name)
    if cached is not None and not str(getattr(cached, "__file__", "")).startswith(lab):
        for mod_name, mod in list(sys.modules.items()):
            mod_file = str(getattr(mod, "__file__", "") or "")
            if mod_file.startswith(str(LAB.parent)) and not mod_file.startswith(lab):
                del sys.modules[mod_name]
    return importlib.import_module(name)


class Lab22Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.world_mod = load("lab22_world")
        cls.audit_mod = load("lab22_audit")
        cls.gate_mod = load("lab22_gate")
        cls.agent_mod = load("lab22_agent")
        cls.demo = load("lab22_demo")
        cls.results = {name: cls.demo.run_scenario(name) for name in cls.demo.SCENARIOS}

    def fresh(self):
        return self.demo.World()

    def test_sources_compile(self):
        for p in LAB.glob("*.py"):
            py_compile.compile(str(p), doraise=True)

    def test_every_scenario_meets_its_expectation(self):
        for name, r in self.results.items():
            self.assertTrue(r["ok"], name)

    def test_agent_runtime_has_no_route_to_the_store(self):
        w = self.fresh()
        run = w.run("ana", "Customer reports order A-1001 arrived damaged; refund 42.50.")
        self.assertNotIn("create_refund_request", run.read_tools)
        self.assertNotIn("open_carrier_claim", run.read_tools)
        self.assertEqual(run.step_until_pause(), "Waiting for approval apr-0001")
        self.assertEqual(w.store.calls, 0)      # proposing is not writing

    def test_unapproved_rejected_or_expired_writes_never_reach_the_store(self):
        self.assertEqual(self.results["approved"]["calls_before_approval"], 0)
        for name in ("rejected", "expired"):
            w = self.results[name]["world"]
            self.assertEqual(w.store.calls, 0, name)
            self.assertEqual(w.store.refunds + w.store.claims, [], name)
            self.assertNotIn("executed", w.audit.events(), name)
        statuses = {r["status"] for r in self.results["expired"]["world"].gate.records.values()}
        self.assertEqual(statuses, {"expired"})

    def test_expiry_follows_the_clock(self):
        w = self.fresh()
        run = w.run("ana", "Customer reports order A-1003 arrived damaged; refund 25.00.")
        run.step_until_pause()
        w.clock.advance(minutes=14, seconds=59)
        w.gate.decide(run.approval_id, "ana", "approve")      # one second before expiry: accepted
        w.clock.advance(seconds=1)
        rec = w.gate.records[run.approval_id]
        with self.assertRaises(self.gate_mod.GateRefusal):
            w.gate.execute(run.approval_id, rec["tool"], rec["args"], run.run_id)
        self.assertEqual(rec["status"], "expired")
        self.assertEqual(w.store.calls, 0)

    def test_above_threshold_needs_a_second_different_supervisor(self):
        r = self.results["two-approvals"]
        self.assertEqual(r["calls_after_one"], 0)
        rec = r["world"].gate.records[r["run"].approval_id]
        self.assertEqual(rec["risk_class"], "write-above-threshold")
        self.assertEqual(sorted(a["role"] for a in rec["approvals"]), ["requester", "supervisor"])
        self.assertEqual(len(r["world"].store.refunds), 1)
        # A supervisor acting for their own agent run still needs a different supervisor.
        w = self.fresh()
        run = w.run("sam", "Customer reports order A-1004 arrived damaged; refund 240.00.")
        run.step_until_pause()
        w.gate.decide(run.approval_id, "sam", "approve", "requester")
        with self.assertRaises(self.gate_mod.GateRefusal) as ctx:
            w.gate.decide(run.approval_id, "sam", "approve", "supervisor")
        self.assertEqual(ctx.exception.reason, "the same person cannot give two approvals")
        self.assertEqual(w.gate.records[run.approval_id]["status"], "pending")
        # The threshold itself is not "above": 150.00 needs only the requester.
        self.assertEqual(self.gate_mod.classify("create_refund_request", {"amount": "150.00"})[1], ["requester"])
        self.assertEqual(self.gate_mod.classify("create_refund_request", {"amount": "150.01"})[1],
                         ["requester", "supervisor"])

    def test_changed_arguments_invalidate_the_approval(self):
        r = self.results["tampered-args"]
        w = r["world"]
        self.assertEqual(w.gate.records[r["run"].approval_id]["status"], "invalidated")
        self.assertEqual(r["edited"], "arguments differ from the approved arguments")
        self.assertEqual(r["replan"]["required"], ["requester", "supervisor"])
        self.assertEqual(w.store.calls, 0)
        self.assertEqual(w.store.refunds_for("A-1005"), [])
        # The well-behaved planner re-emits the approved arguments unchanged and succeeds.
        w2 = self.fresh()
        run = w2.run("ana", "Customer reports the kettle in order A-1005 arrived damaged; refund 60.00. "
                            "Check tracking before submitting.")
        run.step_until_pause()
        w2.gate.decide(run.approval_id, "ana", "approve")
        run.step_until_pause()
        self.assertEqual([x["amount"] for x in w2.store.refunds], ["60.00"])

    def test_retry_yields_exactly_one_refund(self):
        r = self.results["duplicate-retry"]
        w = r["world"]
        self.assertEqual(len(w.store.refunds_for("A-1006")), 1)
        self.assertEqual(w.store.calls, 2)
        self.assertEqual(r["naive_refunds"], 2)    # the control shows why the key matters
        store = self.world_mod.ActionStore(self.world_mod.load_fixtures())
        store.create_refund_request("A-1006", "38.00", "item arrived damaged", "k-1")
        with self.assertRaises(ValueError):
            store.create_refund_request("A-1006", "380.00", "item arrived damaged", "k-1")
        self.assertEqual(len(store.refunds), 1)

    def test_audit_chain_detects_tampering(self):
        r = self.results["audit-tamper"]
        self.assertEqual(r["clean"], [])
        self.assertTrue(r["edit"])
        self.assertTrue(r["delete"])
        self.assertEqual(r["rewrite_chain"], [])        # a full rewrite fools the chain alone...
        self.assertTrue(r["rewrite_anchor"])            # ...but not the anchored head
        for name in self.demo.SCENARIOS[:-1]:
            entries = self.results[name]["world"].audit.entries
            self.assertEqual(self.audit_mod.verify(entries), [], name)
            reordered = copy.deepcopy(entries)
            reordered[1], reordered[2] = reordered[2], reordered[1]
            self.assertTrue(self.audit_mod.verify(reordered), name)

    def test_every_gate_decision_is_audited(self):
        w = self.results["two-approvals"]["world"]
        events = w.audit.events()
        self.assertEqual(events.count("refused"), 3)
        self.assertEqual(events.count("approved"), 2)
        self.assertLess(events.index("proposed"), events.index("approved"))
        self.assertLess(max(i for i, e in enumerate(events) if e == "approved"), events.index("executed"))

    def test_cli_runs_all_scenarios(self):
        out = io.StringIO()
        self.assertEqual(self.demo.main([], out=out), 0)
        text = out.getvalue()
        self.assertEqual(text.count("expectation        OK"), 7)
        self.assertNotIn("UNEXPECTED", text)


if __name__ == "__main__":
    unittest.main()
