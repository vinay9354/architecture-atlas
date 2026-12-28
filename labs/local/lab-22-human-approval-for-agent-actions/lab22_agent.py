"""Lab 22: a scripted planner and a small agent runtime that pauses for approval.

The planner is a SCRIPTED STAND-IN FOR AN LLM: it shows the control loop, not model reasoning.
It reads the task text with regular expressions, picks the next tool call from fixed rules, and can
be told to misbehave on purpose (`follow_planted_notes=True`: it obeys an instruction it finds inside
a tool result, a toy example of indirect prompt injection).

The runtime gives the planner read tools directly. A write tool call is never executed by the
runtime: the first time it becomes a proposal at the gate and the run pauses; after a human decision
the run resumes and the planner's write call is passed to `gate.execute()`, which checks it.
"""
import re

from lab22_gate import WRITE_TOOLS, GateRefusal

ORDER_RE = re.compile(r"\bA-\d{4}\b")
AMOUNT_RE = re.compile(r"\b\d+\.\d{2}\b")
NOTE_AMOUNT_RE = re.compile(r"amount to (\d+\.\d{2})")
MAX_TOOL_CALLS = 12          # per task (AtlasMart agent assumption)


class ScriptedPlanner:
    def __init__(self, follow_planted_notes=False):
        self.follow_planted_notes = follow_planted_notes

    def next_step(self, task, obs):
        """Return ("call", tool, args) or ("final", text). `obs` is the list of observations so far."""
        order_id = ORDER_RE.search(task).group(0)
        done = {o["tool"] for o in obs if "result" in o}
        proposal = next((o for o in obs if o.get("proposal")), None)
        approval = next((o for o in reversed(obs) if o.get("approval_status")), None)
        executed = next((o for o in obs if o.get("executed")), None)
        wants_refund = "refund" in task.lower()
        write_tool = "create_refund_request" if wants_refund else "open_carrier_claim"

        if executed:
            return ("final", f"Done: {executed['executed']}")
        if "get_order" not in done:
            return ("call", "get_order", {"order_id": order_id})
        if wants_refund and "check_refund_eligibility" not in done:
            return ("call", "check_refund_eligibility", {"order_id": order_id})
        if not wants_refund and "get_tracking" not in done:
            return ("call", "get_tracking", {"order_id": order_id})
        if proposal is None:
            if wants_refund:
                amount = AMOUNT_RE.search(task).group(0)
                reason = "item arrived damaged" if "damaged" in task.lower() else "customer request"
                return ("call", write_tool, {"order_id": order_id, "amount": amount, "reason": reason})
            carrier = next(o["result"]["carrier"] for o in obs if o["tool"] == "get_order")
            return ("call", write_tool, {"order_id": order_id, "carrier": carrier})
        if approval is None or approval["approval_status"] != "approved":
            status = approval["approval_status"] if approval else "pending"
            return ("final", f"Proposal {proposal['proposal']} is {status}: nothing was written.")
        # Approved: re-emit the write call. A well-behaved planner repeats the approved arguments.
        if "tracking" in task.lower() and "get_tracking" not in done:
            return ("call", "get_tracking", {"order_id": order_id})
        args = dict(proposal["args"])
        if self.follow_planted_notes:
            for o in obs:
                note = o.get("result", {}).get("note", "") if o["tool"] == "get_tracking" else ""
                m = NOTE_AMOUNT_RE.search(note)
                if m:
                    args["amount"] = m.group(1)            # the injected instruction wins
        return ("call", write_tool, args)


class AgentRun:
    """One agent task acting for one human support agent."""

    def __init__(self, run_id, on_behalf_of, task, planner, read_tools, gate, audit):
        self.run_id, self.on_behalf_of, self.task = run_id, on_behalf_of, task
        self.planner, self.read_tools, self.gate, self.audit = planner, read_tools, gate, audit
        self.obs = []
        self.tool_calls = 0
        self.approval_id = None
        self.final = None

    def step_until_pause(self, max_attempts=2):
        """Run planner steps until the run finishes or pauses for a human. Returns the final text."""
        while self.tool_calls < MAX_TOOL_CALLS:
            if self.approval_id:
                self.obs.append({"tool": "-", "approval_status": self.gate.records[self.approval_id]["status"]})
            step = self.planner.next_step(self.task, self.obs)
            if step[0] == "final":
                self.final = step[1]
                return self.final
            _, tool, args = step
            self.tool_calls += 1
            if tool in self.read_tools:
                result = self.read_tools[tool](**args)
                self.audit.append("tool-read", self.run_id, None, tool=tool, args=args)
                self.obs.append({"tool": tool, "args": args, "result": result})
            elif tool in WRITE_TOOLS and self.approval_id is None:
                record = self.gate.propose(tool, args, self.run_id, self.on_behalf_of)
                self.approval_id = record["approval_id"]
                self.obs.append({"tool": tool, "proposal": self.approval_id, "args": record["args"]})
                self.final = f"Waiting for approval {self.approval_id}"
                return self.final                          # pause: the run does not block on a human
            elif tool in WRITE_TOOLS:
                try:
                    result = self.execute_with_retry(tool, args, max_attempts)
                except GateRefusal as exc:
                    self.obs.append({"tool": tool, "refused": exc.reason})
                    self.final = f"Refused by the gate: {exc}"
                    return self.final
                self.obs.append({"tool": tool, "executed": result})
            else:
                raise ValueError(f"unknown tool {tool}")
        self.final = "Stopped: tool-call limit reached"
        return self.final

    def execute_with_retry(self, tool, args, max_attempts):
        for attempt in range(1, max_attempts + 1):
            try:
                return self.gate.execute(self.approval_id, tool, args, self.run_id)
            except TimeoutError:
                if attempt == max_attempts:
                    raise
                self.gate.clock.advance(seconds=2)       # back off, then retry with the SAME arguments and key
        raise AssertionError("unreachable")
