"""A scripted stand-in for an LLM: it shows the control loop, not model reasoning.

Given the task text and the steps so far, the planner returns the next step: one tool call or the
final answer, as the JSON object the system prompt asks a model to produce. The rules are plain
keyword matches. One rule misbehaves on purpose: for "list every rule" tasks it keeps rephrasing
its knowledge-base search (so an identical-call loop detector would not fire) and only gives up after
nine searches, which is what blows the task's budget.
"""
import json
import re

MODEL_NAME = "scripted-planner-v1"      # recorded as gen_ai.request.model; not a real model

# The misbehaving rule's search queries: each one is different, none finds "every rule".
RUNAWAY_QUERIES = (
    "returns rules for televisions",
    "returns rules for wall mounts",
    "returns window for large items",
    "refund rules after 30 days",
    "warranty rules for televisions",
    "collection rules for large items",
    "damaged item refund rules",
    "goodwill rules for old orders",
    "any other returns rule for AM-1005",
)


def _order_id(text):
    m = re.search(r"\bAM-\d{4}\b", text)
    return m.group(0) if m else None


def _plan(task_text):
    """The list of (tool, arguments) the rules choose for this task text."""
    text = task_text.lower()
    oid = _order_id(task_text)
    if "every" in text and oid:
        return [("get_order", {"order_id": oid})] + [("search_kb", {"query": q}) for q in RUNAWAY_QUERIES]
    if oid and ("lost" in text or "not moved" in text):
        return [("get_order", {"order_id": oid}), ("get_tracking", {"order_id": oid}),
                ("search_kb", {"query": "lost parcel carrier claim no movement"})]
    if oid and "refund" in text:
        return [("get_order", {"order_id": oid}), ("check_refund_eligibility", {"order_id": oid}),
                ("search_kb", {"query": "refund damaged item"})]
    if oid and ("where is" in text or "late" in text):
        return [("get_order", {"order_id": oid}), ("get_tracking", {"order_id": oid})]
    return [("search_kb", {"query": task_text})]


def _final_text(task_text, results):
    """Template the final answer from the tool results gathered so far."""
    by_tool = {}
    for tool, result in results:
        by_tool.setdefault(tool, []).append(result)
    articles = [a for r in by_tool.get("search_kb", []) for a in r["results"]]
    cited = " ".join(f"[kb:{a['id']}]" for a in articles[:2])
    order = by_tool.get("get_order", [{}])[0].get("order") or {}
    oid = _order_id(task_text) or "-"
    if "every" in task_text.lower():
        ids = sorted({a["id"] for a in articles})
        return (f"I could not build a complete list of rules for {oid}. After {len(by_tool.get('search_kb', []))} "
                f"searches the knowledge base returned {len(ids)} articles ({', '.join(ids)}), none of which "
                "lists every rule. The order was delivered more than 30 days ago, so check the warranty route.")
    if "get_tracking" in by_tool and "search_kb" in by_tool:
        last = (by_tool["get_tracking"][0]["events"] or [{"at": "-", "event": "no events"}])[-1]
        return (f"Order {oid} looks lost: the last scan was '{last['event']}' at {last['at']}. {cited} "
                f"Proposed action (needs your approval): open_carrier_claim for {oid} with carrier "
                f"{order.get('carrier', '-')}. The customer may choose a replacement or a refund meanwhile.")
    if "check_refund_eligibility" in by_tool:
        rule = by_tool["check_refund_eligibility"][0]
        return (f"Order {oid} is {'eligible' if rule['eligible'] else 'not eligible'} for a refund: "
                f"{rule['reason']}. {cited} Proposed action (needs your approval): create_refund_request "
                f"up to {rule['max_amount']} with reason 'damaged item'.")
    if "get_tracking" in by_tool:
        last = (by_tool["get_tracking"][0]["events"] or [{"at": "-", "event": "no events"}])[-1]
        return (f"Order {oid} is late but moving: promised {order.get('promised_delivery', '-')}, "
                f"latest event '{last['event']}' at {last['at']} with {order.get('carrier', '-')}.")
    return f"From the knowledge base: {articles[0]['text'] if articles else 'no matching article'} {cited}".strip()


def next_step(task_text, results):
    """The planner's output for this step, as the JSON text a model would return.

    results: list of (tool_name, tool_result) already obtained in this task, in order.
    """
    plan = _plan(task_text)
    if len(results) < len(plan):
        tool, arguments = plan[len(results)]
        step = {"type": "tool_call", "tool": tool, "arguments": arguments}
    else:
        step = {"type": "final", "text": _final_text(task_text, results)}
    return json.dumps(step, separators=(",", ":"))
