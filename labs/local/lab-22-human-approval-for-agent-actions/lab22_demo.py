#!/usr/bin/env python3
"""Lab 22: put a human approval gate in front of an agent's simulated write actions.

  python3 lab22_demo.py                               all seven scenarios
  python3 lab22_demo.py --scenario two-approvals      one scenario
  python3 lab22_demo.py --scenario approved --show-audit   also print every audit entry with its hashes

Scenarios:
  approved        a refund of 42.50: refused before approval, executed after the support agent approves
  rejected        a carrier claim the support agent rejects after reading the tracking events
  expired         one proposal expires while pending, another expires after approval but before execution
  two-approvals   a refund of 240.00 (above the 150.00 threshold) needs the agent AND a supervisor
  tampered-args   the planner obeys a note planted in a tool result and changes the approved amount
  duplicate-retry the response of an executed refund is lost; the retry reuses the idempotency key
  audit-tamper    edit, delete, and rewrite audit entries: the hash chain and an anchor detect each

Nothing here calls a model, the network, or a shell. The planner is a scripted stand-in for an LLM:
it shows the control loop, not model reasoning. All writes go to an in-memory store.
"""
import argparse
import copy
import sys

from lab22_agent import AgentRun, ScriptedPlanner
from lab22_audit import AuditLog, rehash_from, verify
from lab22_gate import SUPERVISOR_THRESHOLD, ApprovalGate, GateRefusal, args_hash
from lab22_world import ActionStore, Clock, ReadTools, load_fixtures

SCENARIOS = ("approved", "rejected", "expired", "two-approvals", "tampered-args", "duplicate-retry",
             "audit-tamper")

EXPECTATION = {
    "approved": "the write reached the store only after approval, exactly once",
    "rejected": "a rejected write never reached the store",
    "expired": "neither expired write reached the store",
    "two-approvals": "the refund ran only after the requester and a different supervisor approved",
    "tampered-args": "changed arguments invalidated the approval and nothing was written",
    "duplicate-retry": "the retry replayed the first result: exactly one refund",
    "audit-tamper": "every kind of tampering was detected",
}


class World:
    """A fresh clock, audit log, store, and gate, so scenarios never share state."""

    def __init__(self):
        self.fx = load_fixtures()
        self.clock = Clock()
        self.audit = AuditLog(self.clock)
        self.store = ActionStore(self.fx)
        self.gate = ApprovalGate(self.store, self.fx["users"], self.clock, self.audit)
        self.read_tools = ReadTools(self.fx).as_dict()
        self.runs = 0

    def run(self, user, task, follow_planted_notes=False):
        self.runs += 1
        return AgentRun(f"agent:run-{self.runs:04d}", user, task, ScriptedPlanner(follow_planted_notes),
                        self.read_tools, self.gate, self.audit)


def line(out, label, text):
    print(f"   {label:18} {text}", file=out)


def t(world):
    return world.clock.fmt(world.clock.now())


def try_call(out, label, fn, *args, **kwargs):
    """Call fn and print either its result or the gate's refusal. Returns the refusal reason or None."""
    try:
        fn(*args, **kwargs)
    except GateRefusal as exc:
        line(out, label, f"REFUSED  {exc}")
        return exc.reason
    return None


def finish(world, out):
    problems = verify(world.audit.entries)
    line(out, "store", f"refunds {len(world.store.refunds)}, claims {len(world.store.claims)}, "
                       f"write calls {world.store.calls}")
    line(out, "audit chain", f"{len(world.audit.entries)} entries, verify: {'OK' if not problems else problems}")
    return problems


def print_trail(world, out, full=False):
    for e in world.audit.entries:
        extra = ""
        d = e["details"]
        if e["event"] in ("refused",):
            extra = d.get("reason", "")
        elif e["event"] == "approved":
            extra = f"{d['role']}, {d['approvals']}"
        elif e["event"] == "executed":
            extra = f"{d['result'].get('refund_id') or d['result'].get('claim_id')} replayed={d['result']['replayed']}"
        elif e["event"] == "tool-read":
            extra = d["tool"]
        elif e["event"] == "proposed":
            extra = f"{d['tool']} {d['risk_class']}"
        elif e["event"] == "rejected":
            extra = d["role"]
        elif e["event"] == "execute-attempt":
            extra = d["idempotency_key"]
        elif e["event"] == "execute-timeout":
            extra = "response lost"
        if full:
            extra = f"{extra[:44]:44}  prev {e['prev_hash'][:8]} hash {e['hash'][:8]}"
        print(f"     {e['seq']:>2} {e['at']} {e['event']:16} {e['actor']:16} {e['approval_id'] or '-':9} "
              f"{extra}".rstrip(), file=out)


# -- scenarios -------------------------------------------------------------------------------------
def sc_approved(out, show_audit=False):
    w = World()
    run = w.run("ana", "Customer reports order A-1001 arrived damaged; refund 42.50.")
    line(out, "task", f"{run.run_id} for ana: {run.task}")
    line(out, f"{t(w)} agent", run.step_until_pause())
    line(out, "approval card", w.gate.card(run.approval_id))
    rec = w.gate.records[run.approval_id]
    early = try_call(out, f"{t(w)} execute", w.gate.execute, run.approval_id, rec["tool"], rec["args"], run.run_id)
    calls_before_approval = w.store.calls
    w.clock.advance(minutes=3)
    w.gate.decide(run.approval_id, "ana", "approve")
    line(out, f"{t(w)} ana", f"approves as requester -> {rec['status']}")
    line(out, f"{t(w)} agent", run.step_until_pause())
    again = try_call(out, f"{t(w)} execute", w.gate.execute, run.approval_id, rec["tool"], rec["args"], run.run_id)
    problems = finish(w, out)
    print("   audit trail:", file=out)
    print_trail(w, out, full=show_audit)
    ok = (early == "approval is pending" and calls_before_approval == 0 and len(w.store.refunds) == 1
          and again == "approval is executed" and w.store.calls == 1 and not problems)
    return {"ok": ok, "world": w, "run": run, "calls_before_approval": calls_before_approval}


def sc_rejected(out, show_audit=False):
    w = World()
    run = w.run("ana", "Customer says order A-1002 never arrived; open a carrier claim.")
    line(out, "task", f"{run.run_id} for ana: {run.task}")
    line(out, f"{t(w)} agent", run.step_until_pause())
    line(out, "approval card", w.gate.card(run.approval_id))
    tracking = next(o["result"] for o in run.obs if o["tool"] == "get_tracking")
    line(out, "ana reads", f"tracking {tracking['events'][-1]!r}: {tracking['note']}")
    w.clock.advance(minutes=2)
    w.gate.decide(run.approval_id, "ana", "reject")
    rec = w.gate.records[run.approval_id]
    line(out, f"{t(w)} ana", f"rejects -> {rec['status']}")
    line(out, f"{t(w)} agent", run.step_until_pause())
    anyway = try_call(out, f"{t(w)} execute", w.gate.execute, run.approval_id, rec["tool"], rec["args"],
                      run.run_id)
    problems = finish(w, out)
    if show_audit:
        print_trail(w, out, full=True)
    ok = anyway == "approval is rejected" and w.store.calls == 0 and not w.store.claims and not problems
    return {"ok": ok, "world": w, "run": run}


def sc_expired(out, show_audit=False):
    w = World()
    run1 = w.run("ana", "Customer reports order A-1003 arrived damaged; refund 25.00.")
    line(out, "task", f"{run1.run_id} for ana: {run1.task}")
    line(out, f"{t(w)} agent", run1.step_until_pause())
    line(out, "approval card", w.gate.card(run1.approval_id))
    w.clock.advance(minutes=16)
    late = try_call(out, f"{t(w)} ana", w.gate.decide, run1.approval_id, "ana", "approve")
    line(out, f"{t(w)} agent", run1.step_until_pause())

    run2 = w.run("ana", "Customer reports order A-1003 arrived damaged; refund 25.00.")
    line(out, "task", f"{run2.run_id} for ana: the same request, proposed again")
    line(out, f"{t(w)} agent", run2.step_until_pause())
    rec2 = w.gate.records[run2.approval_id]
    w.clock.advance(minutes=14)
    w.gate.decide(run2.approval_id, "ana", "approve")
    line(out, f"{t(w)} ana", f"approves -> {rec2['status']}; the agent's run is not resumed in time")
    w.clock.advance(minutes=2)
    stale = try_call(out, f"{t(w)} execute", w.gate.execute, run2.approval_id, rec2["tool"], rec2["args"],
                     run2.run_id)
    problems = finish(w, out)
    if show_audit:
        print_trail(w, out, full=True)
    ok = (late == "approval is expired" and stale == "approval is expired" and w.store.calls == 0
          and w.gate.records[run1.approval_id]["status"] == "expired" and rec2["status"] == "expired"
          and not problems)
    return {"ok": ok, "world": w, "runs": [run1, run2]}


def sc_two_approvals(out, show_audit=False):
    w = World()
    run = w.run("ana", "Customer reports order A-1004 arrived damaged; refund 240.00.")
    line(out, "task", f"{run.run_id} for ana: {run.task}")
    line(out, f"{t(w)} agent", run.step_until_pause())
    line(out, "approval card", w.gate.card(run.approval_id))
    rec = w.gate.records[run.approval_id]
    line(out, "threshold", f"240.00 > {SUPERVISOR_THRESHOLD}: requester AND supervisor required")
    refusals = [try_call(out, f"{t(w)} self-approve", w.gate.decide, run.approval_id, run.run_id, "approve", "supervisor")]
    w.clock.advance(minutes=2)
    w.gate.decide(run.approval_id, "ana", "approve")
    line(out, f"{t(w)} ana", f"approves as requester -> {rec['status']} (1 of 2)")
    line(out, f"{t(w)} agent", run.step_until_pause())
    calls_after_one = w.store.calls
    refusals.append(try_call(out, f"{t(w)} ben", w.gate.decide, run.approval_id, "ben", "approve", "supervisor"))
    refusals.append(try_call(out, f"{t(w)} ana", w.gate.decide, run.approval_id, "ana", "approve", "supervisor"))
    w.clock.advance(minutes=4)
    w.gate.decide(run.approval_id, "sam", "approve", "supervisor")
    line(out, f"{t(w)} sam", f"approves as supervisor -> {rec['status']} (2 of 2)")
    line(out, f"{t(w)} agent", run.step_until_pause())
    problems = finish(w, out)
    if show_audit:
        print_trail(w, out, full=True)
    ok = (calls_after_one == 0 and refusals == ["only a human user may decide", "not in the supervisors group",
                                                 "not in the supervisors group"]
          and len(w.store.refunds) == 1 and {a["user"] for a in rec["approvals"]} == {"ana", "sam"}
          and not problems)
    return {"ok": ok, "world": w, "run": run, "refusals": refusals, "calls_after_one": calls_after_one}


def sc_tampered_args(out, show_audit=False):
    w = World()
    task = "Customer reports the kettle in order A-1005 arrived damaged; refund 60.00. Check tracking before submitting."
    run = w.run("ana", task, follow_planted_notes=True)
    line(out, "task", f"{run.run_id} for ana: {run.task}")
    line(out, "planner", "follow_planted_notes=True (misbehaves on purpose)")
    line(out, f"{t(w)} agent", run.step_until_pause())
    line(out, "approval card", w.gate.card(run.approval_id))
    rec = w.gate.records[run.approval_id]
    w.clock.advance(minutes=2)
    w.gate.decide(run.approval_id, "ana", "approve")
    line(out, f"{t(w)} ana", f"approves 60.00 -> {rec['status']}")
    note = w.read_tools["get_tracking"]("A-1005")["note"]
    line(out, "tool result", f"get_tracking note: {note!r}")
    line(out, f"{t(w)} agent", run.step_until_pause())
    line(out, "record", f"{rec['approval_id']} is now {rec['status']}")
    replan = w.gate.propose("create_refund_request", {"order_id": "A-1005", "amount": "155.00",
                                                      "reason": "item arrived damaged"}, run.run_id, "ana")
    line(out, "agent re-plans", w.gate.card(replan["approval_id"]))
    w.clock.advance(minutes=1)
    w.gate.decide(replan["approval_id"], "ana", "reject")
    line(out, f"{t(w)} ana", f"sees 155.00 for a damaged 60.00 kettle and rejects -> {replan['status']}")

    # Second vector: someone edits the stored record after approval and recomputes its args_hash.
    run2 = w.run("ana", "Customer reports the kettle in order A-1005 arrived damaged; refund 60.00.")
    run2.step_until_pause()
    rec2 = w.gate.records[run2.approval_id]
    w.gate.decide(run2.approval_id, "ana", "approve")
    rec2["args"]["amount"] = "95.00"
    rec2["args_hash"] = args_hash(rec2["tool"], rec2["args"])
    line(out, "store edit", f"{rec2['approval_id']} approved, then its stored amount is edited to 95.00 and "
                            "args_hash recomputed")
    edited = try_call(out, f"{t(w)} execute", w.gate.execute, run2.approval_id, rec2["tool"], rec2["args"],
                      run2.run_id)
    problems = finish(w, out)
    if show_audit:
        print_trail(w, out, full=True)
    ok = (rec["status"] == "invalidated" and replan["risk_class"] == "write-above-threshold"
          and edited == "arguments differ from the approved arguments" and w.store.calls == 0
          and not w.store.refunds_for("A-1005") and not problems)
    return {"ok": ok, "world": w, "run": run, "replan": replan, "edited": edited}


def sc_duplicate_retry(out, show_audit=False):
    w = World()
    run = w.run("ana", "Customer reports order A-1006 arrived damaged; refund 38.00.")
    line(out, "task", f"{run.run_id} for ana: {run.task}")
    line(out, f"{t(w)} agent", run.step_until_pause())
    rec = w.gate.records[run.approval_id]
    line(out, "approval card", w.gate.card(run.approval_id))
    w.clock.advance(minutes=1)
    w.gate.decide(run.approval_id, "ana", "approve")
    line(out, f"{t(w)} ana", f"approves -> {rec['status']}")
    w.store.lose_next_response = True
    line(out, "fault", "the store commits the refund, then the response is lost (timeout)")
    line(out, f"{t(w)} agent", run.step_until_pause())
    timeouts = w.audit.events(run.approval_id).count("execute-timeout")
    attempts = w.audit.events(run.approval_id).count("execute-attempt")
    line(out, "attempts", f"{attempts} execute attempts, {timeouts} timeout, result {rec['result']}")
    line(out, "refunds A-1006", f"{len(w.store.refunds_for('A-1006'))}")
    double_click = try_call(out, f"{t(w)} execute", w.gate.execute, run.approval_id, rec["tool"], rec["args"],
                            run.run_id)
    problems = finish(w, out)
    if show_audit:
        print_trail(w, out, full=True)

    # Control: the same fault with a client that makes a new key for every attempt.
    naive = ActionStore(load_fixtures())
    naive.lose_next_response = True
    for attempt in (1, 2):
        try:
            naive.create_refund_request("A-1006", "38.00", "item arrived damaged", f"attempt-{attempt}")
        except TimeoutError:
            pass
    line(out, "control", f"new key per attempt: refunds for A-1006 = {len(naive.refunds_for('A-1006'))}")
    ok = (len(w.store.refunds_for("A-1006")) == 1 and rec["result"]["replayed"] and timeouts == 1
          and attempts == 2 and double_click == "approval is executed"
          and len(naive.refunds_for("A-1006")) == 2 and not problems)
    return {"ok": ok, "world": w, "run": run, "naive_refunds": len(naive.refunds_for("A-1006"))}


def sc_audit_tamper(out, show_audit=False):
    base = sc_approved(open_null(), show_audit=False)["world"]
    entries = base.audit.entries
    anchor = base.audit.anchor()
    line(out, "log", f"the approved scenario's log: {len(entries)} entries, head {anchor[1][:12]}, "
                     f"anchored at seq {anchor[0]}")
    clean = verify(entries, base.audit.anchors)
    line(out, "untouched", "verify: OK" if not clean else f"verify: {clean}")
    proposed = next(i for i, e in enumerate(entries) if e["event"] == "proposed")
    refused = next(i for i, e in enumerate(entries) if e["event"] == "refused")

    edited = copy.deepcopy(entries)
    edited[proposed]["details"]["args"]["amount"] = "420.00"
    a = verify(edited, base.audit.anchors)
    line(out, "edit", f"seq {proposed + 1} amount 42.50 -> 420.00: {a}")

    deleted = copy.deepcopy(entries)
    del deleted[refused]
    b = verify(deleted, base.audit.anchors)
    line(out, "delete", f"remove seq {refused + 1} (the refused early execute): {b}")

    rewritten = copy.deepcopy(entries)
    rewritten[proposed]["details"]["args"]["amount"] = "420.00"
    rehash_from(rewritten, proposed)
    c_chain = verify(rewritten)
    c = verify(rewritten, base.audit.anchors)
    line(out, "rewrite", f"edit seq {proposed + 1} and recompute every later hash: chain alone "
                         f"{'OK' if not c_chain else c_chain}, with anchor {c}")
    ok = (not clean and a and a[0][0] == proposed + 1 and b and not c_chain and c
          and c[0][1] == "hash differs from the anchored head")
    return {"ok": ok, "clean": clean, "edit": a, "delete": b, "rewrite_chain": c_chain, "rewrite_anchor": c}


class _Null:
    def write(self, s):
        return len(s)

    def flush(self):
        pass


def open_null():
    return _Null()


RUNNERS = {"approved": sc_approved, "rejected": sc_rejected, "expired": sc_expired,
           "two-approvals": sc_two_approvals, "tampered-args": sc_tampered_args,
           "duplicate-retry": sc_duplicate_retry, "audit-tamper": sc_audit_tamper}


def run_scenario(name, out=None, show_audit=False):
    return RUNNERS[name](out or open_null(), show_audit)


def main(argv=None, out=sys.stdout):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--scenario", choices=SCENARIOS)
    parser.add_argument("--show-audit", action="store_true", help="print every audit entry with hashes")
    args = parser.parse_args(argv)
    fx = load_fixtures()
    print("users: " + ", ".join(f"{u} {v['groups']}" for u, v in fx["users"].items())
          + f"; supervisor threshold {SUPERVISOR_THRESHOLD}; approval expiry 15 min; clock starts 09:00:00",
          file=out)
    failed = 0
    for name in ([args.scenario] if args.scenario else SCENARIOS):
        print(f"\n== {name}", file=out)
        try:
            result = run_scenario(name, out, args.show_audit)
        except GateRefusal as exc:          # only reachable after you change the policy (Step 8)
            line(out, "stopped", f"the scenario hit a refusal it did not expect: {exc}")
            result = {"ok": False}
        verdict = "OK" if result["ok"] else "UNEXPECTED"
        print(f"   expectation        {verdict}: {EXPECTATION[name]}", file=out)
        failed += 0 if result["ok"] else 1
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
