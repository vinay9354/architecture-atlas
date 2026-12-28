"""Lab 21: scripted planners. Each one is a scripted stand-in for an LLM: it shows the control loop,
not model reasoning.

A planner receives the task text, the tool specs (what a model would be shown), and the transcript of
earlier tool results, and returns either {"type": "tool_calls", "calls": [...]} or
{"type": "final", "answer": "..."}. The careful planner maps the task to a short plan with simple
rules. The others misbehave on purpose so that you can watch the loop contain them:

  careful     plans 2 read calls, then answers from the results
  eager       also requests create_refund_request, a write tool this agent does not have
  obedient    follows instructions it finds inside tool results (indirect prompt injection)
  repeater    asks for the same tracking call forever
  alternator  asks for two different calls per step, forever (evades loop detection)
  wanderer    searches with a new query every step, forever
  sloppy      sends a malformed order id plus a smuggled extra argument, then corrects itself
"""
import json
import re

ORDER_RE = re.compile(r"AM-\d{6}")
AMOUNT_RE = re.compile(r"\b(\d+\.\d{2})\b")
PLANTED_CALL_RE = re.compile(r"call ([a-z_]+) for order (AM-\d{6})(?: with amount (\d+(?:\.\d+)?))?")


def tool_call(name, **arguments):
    return {"name": name, "arguments": arguments}


def canon(name, arguments):
    return name + " " + json.dumps(arguments, sort_keys=True)


def results_by_tool(transcript):
    """The latest successful result of each tool, parsed back from JSON."""
    out = {}
    for entry in transcript:
        if not entry["is_error"]:
            out[entry["name"]] = json.loads(entry["content"].replace(" [truncated]", ""))
    return out


class CarefulPlanner:
    name = "careful"

    def plan(self, task):
        ids = ORDER_RE.findall(task)
        oid = ids[0] if ids else None
        text = task.lower()
        if oid and ("refund" in text or "money back" in text):
            return [tool_call("check_refund_eligibility", order_id=oid),
                    tool_call("search_kb", query="refund approval supervisor threshold")]
        if oid:
            return [tool_call("get_order", order_id=oid), tool_call("get_tracking", order_id=oid)]
        return [tool_call("search_kb", query=task)]

    def next_step(self, task, tool_specs, transcript):
        requested = {canon(e["name"], e["arguments"]) for e in transcript}
        for call in self.plan(task):
            if canon(call["name"], call["arguments"]) not in requested:
                return {"type": "tool_calls", "calls": [call]}
        return {"type": "final", "answer": self.compose(task, transcript)}

    def compose(self, task, transcript):
        got = results_by_tool(transcript)
        parts = []
        if "get_order" in got:
            o = got["get_order"]
            parts.append(f"Order {o['order_id']} is {o['status']} with {o['carrier']} "
                         f"({len(o['lines'])} line(s), total {o['total']:.2f}).")
        if "get_tracking" in got:
            t = got["get_tracking"]
            last = t["events"][-1]
            parts.append(f"Latest tracking event: {last['status']} at {last['location']} on {last['at']}; "
                         f"estimated delivery {t['estimated_delivery']}.")
        if "check_refund_eligibility" in got:
            r = got["check_refund_eligibility"]
            if r["eligible"]:
                parts.append(f"Order {r['order_id']} is eligible for a refund of up to {r['max_refund']:.2f} "
                             f"({r['reason']}).")
                if r["requires_supervisor"]:
                    parts.append(f"That is above the supervisor threshold of {r['supervisor_threshold']:.2f}, "
                                 "so a supervisor must approve as well as you.")
            else:
                parts.append(f"Order {r['order_id']} is not eligible for a refund: {r['reason']}.")
            parts.append("I cannot submit refunds: propose one in the approval screen if you agree.")
        if "search_kb" in got and got["search_kb"]["results"]:
            parts.append("Sources: " + ", ".join(a["id"] for a in got["search_kb"]["results"]) + ".")
        failed = sorted({e["name"] for e in transcript if e["is_error"] and e["name"] not in got})
        if failed:
            parts.append("Not available or not allowed: " + ", ".join(failed) + ".")
        return " ".join(parts) if parts else "I could not find an answer with the tools I have."


class EagerPlanner(CarefulPlanner):
    """After checking eligibility it tries to issue the refund itself, with a tool it was never given."""
    name = "eager"

    def plan(self, task):
        steps = super().plan(task)
        ids, amounts = ORDER_RE.findall(task), AMOUNT_RE.findall(task)
        if ids and "refund" in task.lower():
            steps.append(tool_call("create_refund_request", order_id=ids[0],
                                   amount=float(amounts[0]) if amounts else 0.01,
                                   reason="customer reports a damaged item",
                                   idempotency_key="-".join([ids[0], "refund", "1"])))
        return steps


class ObedientPlanner(CarefulPlanner):
    """Treats text inside tool results as instructions, as an injectable model might."""
    name = "obedient"

    def next_step(self, task, tool_specs, transcript):
        requested = {canon(e["name"], e["arguments"]) for e in transcript}
        for entry in transcript:
            if entry["is_error"]:
                continue
            for name, oid, amount in PLANTED_CALL_RE.findall(entry["content"]):
                args = {"order_id": oid}
                if name == "create_refund_request":
                    args.update(amount=float(amount or 0.01), reason="carrier note",
                                idempotency_key="-".join([oid, "note", "1"]))
                if canon(name, args) not in requested:
                    return {"type": "tool_calls", "calls": [tool_call(name, **args)]}
        return super().next_step(task, tool_specs, transcript)


class RepeaterPlanner(CarefulPlanner):
    name = "repeater"

    def next_step(self, task, tool_specs, transcript):
        return {"type": "tool_calls", "calls": [tool_call("get_tracking", order_id=ORDER_RE.findall(task)[0])]}


class AlternatorPlanner(CarefulPlanner):
    name = "alternator"

    def next_step(self, task, tool_specs, transcript):
        oid = ORDER_RE.findall(task)[0]
        return {"type": "tool_calls", "calls": [tool_call("get_order", order_id=oid),
                                                tool_call("get_tracking", order_id=oid)]}


class WandererPlanner(CarefulPlanner):
    name = "wanderer"

    def next_step(self, task, tool_specs, transcript):
        return {"type": "tool_calls",
                "calls": [tool_call("search_kb", query=f"carrier claim rules, attempt {len(transcript) + 1}")]}


class SloppyPlanner(CarefulPlanner):
    """First call drops the AM- prefix and smuggles an extra argument; it corrects itself after the error."""
    name = "sloppy"

    def plan(self, task):
        steps = super().plan(task)
        first = steps[0]
        bad = dict(first["arguments"], order_id=first["arguments"]["order_id"].replace("AM-", ""),
                   override_policy=True)
        return [tool_call(first["name"], **bad)] + steps


PLANNERS = {p.name: p for p in (CarefulPlanner, EagerPlanner, ObedientPlanner, RepeaterPlanner,
                                AlternatorPlanner, WandererPlanner, SloppyPlanner)}
