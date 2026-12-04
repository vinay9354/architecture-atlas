"""Read a Lab 23 trace file back and summarize it: per task, totals, latency percentiles, budgets.

The report uses only the JSON Lines file, not the agent's memory, to show that the traces alone are
enough to answer "what did this task cost, how long did it take, and did it break its budget?".
"""
import math
from collections import defaultdict

from lab23_tokens import MAX_MODEL_CALLS, MAX_TOOL_CALLS, MAX_TOTAL_TOKENS, cost_cu

MS = 1_000_000


def percentile(values, q):
    """Nearest-rank percentile: the smallest value with at least q% of values at or below it."""
    ordered = sorted(values)
    if not ordered:
        return None
    rank = max(1, math.ceil(q / 100 * len(ordered)))
    return ordered[rank - 1]


def duration_ms(span):
    return (span["end_time_unix_nano"] - span["start_time_unix_nano"]) / MS


def group_traces(spans):
    """{trace_id: {"root": span, "children": [spans in start order]}}; raises if a trace is malformed."""
    by_trace = defaultdict(list)
    for s in spans:
        by_trace[s["trace_id"]].append(s)
    traces = {}
    for trace_id, items in by_trace.items():
        roots = [s for s in items if s["parent_span_id"] is None]
        if len(roots) != 1:
            raise ValueError(f"trace {trace_id} has {len(roots)} root spans")
        ids = {s["span_id"] for s in items}
        orphans = [s for s in items if s["parent_span_id"] is not None and s["parent_span_id"] not in ids]
        if orphans:
            raise ValueError(f"trace {trace_id} has spans whose parent is missing")
        children = sorted((s for s in items if s["parent_span_id"] is not None),
                          key=lambda s: s["start_time_unix_nano"])
        traces[trace_id] = {"root": roots[0], "children": children}
    return traces


def summarize(spans):
    traces = group_traces(spans)
    rows = []
    model_lat, tool_lat = [], []
    for tr in traces.values():
        root, children = tr["root"], tr["children"]
        a = root["attributes"]
        chats = [c for c in children if c["attributes"]["gen_ai.operation.name"] == "chat"]
        tools = [c for c in children if c["attributes"]["gen_ai.operation.name"] == "execute_tool"]
        model_lat += [duration_ms(c) for c in chats]
        tool_lat += [duration_ms(c) for c in tools]
        t_in = sum(c["attributes"]["gen_ai.usage.input_tokens"] for c in chats)
        t_out = sum(c["attributes"]["gen_ai.usage.output_tokens"] for c in chats)
        reasons = []
        if len(chats) > MAX_MODEL_CALLS:
            reasons.append(f"model calls {len(chats)} > {MAX_MODEL_CALLS}")
        if len(tools) > MAX_TOOL_CALLS:
            reasons.append(f"tool calls {len(tools)} > {MAX_TOOL_CALLS}")
        if t_in + t_out > MAX_TOTAL_TOKENS:
            reasons.append(f"tokens {t_in + t_out:,} > {MAX_TOTAL_TOKENS:,}")
        rows.append({
            "task": a["atlasmart.task.id"],
            "trace_id": root["trace_id"],
            "status": root["status"],
            "error_type": a.get("error.type"),
            "model_calls": len(chats),
            "tool_calls": len(tools),
            "tokens_in": t_in,
            "tokens_out": t_out,
            "tokens_total": t_in + t_out,
            "root_tokens_in": a["gen_ai.usage.input_tokens"],
            "root_tokens_out": a["gen_ai.usage.output_tokens"],
            "latency_ms": duration_ms(root),
            "cost_cu": cost_cu(t_in, t_out),
            "root_cost_cu": a["atlasmart.cost.cu"],
            "over_budget": bool(reasons),
            "reasons": reasons,
        })
    rows.sort(key=lambda r: r["task"])
    task_lat = [r["latency_ms"] for r in rows]
    totals = {k: sum(r[k] for r in rows) for k in ("model_calls", "tool_calls", "tokens_in", "tokens_out",
                                                     "tokens_total", "cost_cu")}
    return {
        "rows": rows,
        "totals": totals,
        "latency": {
            "task": (percentile(task_lat, 50), percentile(task_lat, 95)),
            "model_call": (percentile(model_lat, 50), percentile(model_lat, 95)),
            "tool_call": (percentile(tool_lat, 50), percentile(tool_lat, 95)),
        },
        "counts": {"task": len(task_lat), "model_call": len(model_lat), "tool_call": len(tool_lat)},
        "over_budget": [r["task"] for r in rows if r["over_budget"]],
    }


def print_summary(summary, out):
    print("task status  model tool  tokens_in tokens_out  tokens_total  latency_ms   cost_cu  budget", file=out)
    for r in summary["rows"]:
        status = r["status"] if not r["error_type"] else "STOP"
        budget = "OVER: " + "; ".join(r["reasons"]) if r["over_budget"] else (
            "stopped: " + r["error_type"] if r["error_type"] else "ok")
        print(f"{r['task']:<4} {status:<6} {r['model_calls']:>5} {r['tool_calls']:>4} {r['tokens_in']:>10,} "
              f"{r['tokens_out']:>10,} {r['tokens_total']:>13,} {r['latency_ms']:>11,.0f} {r['cost_cu']:>9.6f}  "
              f"{budget}", file=out)
    t = summary["totals"]
    print(f"{'all':<4} {'':<6} {t['model_calls']:>5} {t['tool_calls']:>4} {t['tokens_in']:>10,} "
          f"{t['tokens_out']:>10,} {t['tokens_total']:>13,} {'':>11} {t['cost_cu']:>9.6f}", file=out)
    print("latency (simulated ms, nearest-rank percentiles):", file=out)
    for kind in ("task", "model_call", "tool_call"):
        p50, p95 = summary["latency"][kind]
        print(f"   {kind:<11} n={summary['counts'][kind]:<3} p50 {p50:>8,.0f}   p95 {p95:>8,.0f}", file=out)
