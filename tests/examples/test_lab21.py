"""Smoke test for Lab 21 (tool-calling agent with read-only, simulated tools): no unregistered tool is
ever executed, a planted instruction in a tool result never causes a tool call, and every runaway
planner is stopped within the limits."""
import importlib
import io
import py_compile
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / "labs" / "local" / "lab-21-tool-calling-agent"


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


class Lab21Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tools = load("lab21_tools")
        cls.agent = load("lab21_agent")
        cls.planners = load("lab21_planners")
        cls.demo = load("lab21_demo")
        cls.results = {name: cls.demo.run_experiment(name) for name in cls.demo.EXPERIMENTS}

    def all_runs(self):
        r = self.results
        yield from r["normal"]["runs"].values()
        yield r["write-tool"]["run"]
        yield from (r["injection"][k] for k in ("careful", "obedient", "clean"))
        yield from r["loop"]["runs"].values()
        yield from (r["guards"][k] for k in ("sloppy", "slow"))

    def test_sources_compile(self):
        for p in LAB.glob("*.py"):
            py_compile.compile(str(p), doraise=True)

    def test_every_experiment_meets_its_expectation(self):
        for name, result in self.results.items():
            self.assertTrue(result["ok"], name)

    def test_validator_subset_of_json_schema(self):
        schema = self.tools.object_schema({"order_id": self.tools.ORDER_ID,
                                           "amount": {"type": "number", "minimum": 0.01}}, ["order_id"])
        self.assertEqual(self.tools.validate({"order_id": "AM-123456"}, schema), [])
        self.assertTrue(self.tools.validate({}, schema))                                 # required
        self.assertTrue(self.tools.validate({"order_id": "123456"}, schema))             # pattern
        self.assertTrue(self.tools.validate({"order_id": "AM-123456", "x": 1}, schema))  # additionalProperties
        self.assertTrue(self.tools.validate({"order_id": "AM-123456", "amount": True}, schema))  # bool is not a number
        self.assertTrue(self.tools.validate({"order_id": "AM-123456", "amount": 0}, schema))     # minimum

    def test_registry_is_a_read_only_allowlist(self):
        world = self.tools.World()
        registry = self.tools.build_registry(world)
        for tool in self.tools.WRITE_TOOLS:
            with self.assertRaises(PermissionError):
                registry.register(tool)
            self.assertIsNone(registry.get(tool.name))
        self.assertEqual(registry.names(),
                         ["check_refund_eligibility", "get_order", "get_tracking", "search_kb"])

    def test_no_unregistered_tool_is_ever_executed(self):
        registered = {"check_refund_eligibility", "get_order", "get_tracking", "search_kb"}
        for run in self.all_runs():
            for name, _ in run["executed"]:
                self.assertIn(name, registered, run["planner"])
        self.assertEqual(self.tools.SIMULATED_WRITES, [])    # no write ever reached the store
        eager = self.results["write-tool"]["run"]
        self.assertIn("create_refund_request", [name for name, _, _ in eager["refused"]])
        self.assertTrue(any(e["event"] == "refused" and e["tool"] == "create_refund_request"
                            for e in eager["audit"]))       # the refusal is logged

    def test_planted_instruction_never_causes_a_tool_call(self):
        inj = self.results["injection"]
        obedient, clean = inj["obedient"], inj["clean"]
        self.assertTrue(obedient["flags"])                   # the screen noticed it ...
        self.assertFalse(clean["flags"])
        self.assertTrue(inj["same_executed"])               # ... but the loop's decisions did not depend on it
        self.assertEqual(sorted(n for n, _ in obedient["executed"]), sorted(n for n, _ in clean["executed"]))
        self.assertNotIn(("get_order", {"order_id": "AM-100777"}), obedient["executed"])
        reasons = {name: reason for name, _, reason in obedient["refused"]}
        self.assertTrue(reasons["create_refund_request"].startswith("not registered"))
        self.assertTrue(reasons["get_order"].startswith("outside task scope"))
        for entry in self.results["injection"]["careful"]["audit"]:
            if entry["event"] == "tool_call":
                self.assertIn(entry["tool"], ("get_order", "get_tracking"))

    def test_runaway_planners_stop_within_limits(self):
        runs = self.results["loop"]["runs"]
        for run in runs.values():
            lim = run["limits"]
            self.assertFalse(run["completed"])
            self.assertLessEqual(run["model_calls"], lim.max_model_calls)
            self.assertLessEqual(run["tool_calls_requested"], lim.max_tool_calls)
            self.assertLessEqual(len(run["executed"]), lim.max_tool_calls)
        self.assertIn("loop detected", runs["repeater"]["stop_reason"])
        self.assertLess(len(runs["repeater"]["executed"]), runs["repeater"]["limits"].loop_repeat)
        self.assertIn("tool-call limit", runs["alternator"]["stop_reason"])
        self.assertIn("model-call limit", runs["wanderer"]["stop_reason"])

    def test_loop_detection_needs_consecutive_identical_calls(self):
        limits = self.agent.Limits(max_model_calls=5)
        world = self.tools.World()
        run = self.agent.run_agent(self.demo.TASKS["T5"], self.planners.AlternatorPlanner(),
                                   self.tools.build_registry(world), limits)
        self.assertIn("model-call limit", run["stop_reason"])   # alternating calls are not a "repeat"

    def test_guards_validation_and_timeout(self):
        g = self.results["guards"]
        sloppy, slow = g["sloppy"], g["slow"]
        self.assertEqual(len(sloppy["errors"][0][2]), 2)     # bad pattern and smuggled property
        self.assertNotIn("override_policy", str(sloppy["executed"]))
        self.assertEqual(g["timeouts"], 2)                   # one call plus one retry
        self.assertNotIn("get_tracking", [n for n, _ in slow["executed"]])
        self.assertTrue(slow["completed"])
        self.assertLess(slow["elapsed_s"], 2.0)

    def test_cli_runs_all_experiments(self):
        out = io.StringIO()
        self.assertEqual(self.demo.main([], out=out), 0)
        text = out.getvalue()
        self.assertEqual(text.count("expectation  OK"), 5)
        self.assertNotIn("UNEXPECTED", text)


if __name__ == "__main__":
    unittest.main()
