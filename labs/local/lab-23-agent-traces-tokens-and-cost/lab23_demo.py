#!/usr/bin/env python3
"""Lab 23: record agent traces, token use, latency, and estimated cost.

  python3 lab23_demo.py                    run the five tasks, write traces, print the summary
  python3 lab23_demo.py --show-trace T2    also print one task's span tree and one raw span
  python3 lab23_demo.py --enforce          stop a task before it exceeds its budget
  python3 lab23_demo.py --seed 7           different simulated latency, identical tokens
  python3 lab23_demo.py --out FILE         write the JSON Lines trace file to FILE (outside the repository)

A scripted planner stands in for the LLM (it shows the control loop, not model reasoning), the tools
read small fictional fixture files, latency is simulated with a seeded random generator, and tokens
are APPROXIMATE (characters / 4). Nothing here calls a model or the network.
"""
import argparse
import json
import os
import sys
import tempfile
from pathlib import Path

from lab23_agent import run_all, load_tasks
from lab23_report import duration_ms, group_traces, print_summary, summarize
from lab23_tokens import (COUNTER_NAME, MAX_MODEL_CALLS, MAX_TOTAL_TOKENS, P_IN_CU_PER_MILLION,
                          P_OUT_CU_PER_MILLION, cost_cu)
from lab23_tracer import Tracer, read_jsonl

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
TASKS_PER_DAY = 3_000            # AtlasMart assumption (Phase 7B)
PLAN_IN, PLAN_OUT = 9_000, 600   # AtlasMart per-task planning assumption: 3 calls x (3,000 in / 200 out)


def default_out():
    return os.path.join(tempfile.mkdtemp(prefix="lab23-"), "lab23-traces.jsonl")


def run(seed=23, enforce=False, out_path=None):
    """Run every task, write the trace file, read it back, and summarize it."""
    out_path = out_path or default_out()
    if str(Path(out_path).resolve()).startswith(str(REPO) + os.sep):
        raise ValueError("write traces outside the repository (default: a temporary directory)")
    tracer = Tracer(seed)
    run_all(load_tasks(HERE / "tasks.json"), tracer, seed, enforce)
    tracer.write_jsonl(out_path)
    spans = read_jsonl(out_path)
    return {"path": out_path, "spans": spans, "summary": summarize(spans)}


def print_tree(spans, task_id, out):
    for tr in group_traces(spans).values():
        root = tr["root"]
        if root["attributes"]["atlasmart.task.id"] != task_id:
            continue
        t0 = root["start_time_unix_nano"]
        ra = root["attributes"]
        print(f"trace {root['trace_id']}  ({task_id}, conversation {ra['gen_ai.conversation.id']})", file=out)
        print(f"   +{0:>6,.0f} ms {duration_ms(root):>6,.0f} ms  {root['name']}  status={root['status']}  "
              f"in={ra['gen_ai.usage.input_tokens']:,} out={ra['gen_ai.usage.output_tokens']:,} "
              f"cost={ra['atlasmart.cost.cu']:.6f} CU", file=out)
        for c in tr["children"]:
            a = c["attributes"]
            offset = (c["start_time_unix_nano"] - t0) / 1_000_000
            if a["gen_ai.operation.name"] == "chat":
                detail = (f"in={a['gen_ai.usage.input_tokens']:,} out={a['gen_ai.usage.output_tokens']} "
                          f"finish={a['gen_ai.response.finish_reasons'][0]}")
            else:
                detail = f"call_id={a['gen_ai.tool.call.id']} args_hash={a['atlasmart.tool.args_hash']}"
            print(f"   +{offset:>6,.0f} ms {duration_ms(c):>6,.0f} ms    {c['name']:<36} {detail}", file=out)
        first_chat = next(c for c in tr["children"] if c["attributes"]["gen_ai.operation.name"] == "chat")
        print("first model-call span as written to the file:", file=out)
        print(json.dumps(first_chat, sort_keys=True), file=out)
        return True
    print(f"no trace for task {task_id}", file=out)
    return False


def main(argv=None, out=sys.stdout):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--seed", type=int, default=23, help="seed for simulated latency and ids (default 23)")
    parser.add_argument("--enforce", action="store_true", help="stop tasks before they exceed their budget")
    parser.add_argument("--show-trace", metavar="TASK", help="print the span tree of one task, such as T2")
    parser.add_argument("--out", help="trace file path (default: a new temporary directory)")
    args = parser.parse_args(argv)

    result = run(args.seed, args.enforce, args.out)
    s = result["summary"]
    print(f"tasks: {s['counts']['task']}  seed: {args.seed}  budgets: {MAX_MODEL_CALLS} model calls, "
          f"{MAX_TOTAL_TOKENS:,} tokens per task ({'enforced' if args.enforce else 'measured, not enforced'})", file=out)
    print(f"token counter: {COUNTER_NAME} (approximate; real tokenizers differ)  rates: p_in "
          f"{P_IN_CU_PER_MILLION} CU, p_out {P_OUT_CU_PER_MILLION} CU per million tokens (illustrative)", file=out)
    print(f"wrote {len(result['spans'])} spans in {s['counts']['task']} traces to {result['path']}\n", file=out)
    print_summary(s, out)

    within = [r for r in s["rows"] if not r["over_budget"] and not r["error_type"]]
    if within:
        avg_in = sum(r["tokens_in"] for r in within) / len(within)
        avg_out = sum(r["tokens_out"] for r in within) / len(within)
        avg_cost = cost_cu(avg_in, avg_out)
        print(f"\nwithin-budget tasks: average {avg_in:,.0f} in / {avg_out:,.0f} out tokens, {avg_cost:.6f} CU per task; "
              f"x {TASKS_PER_DAY:,} tasks/day = {avg_cost * TASKS_PER_DAY:.2f} CU/day (lab prompt sizes)", file=out)
        plan = cost_cu(PLAN_IN, PLAN_OUT)
        print(f"planning assumption: {PLAN_IN:,} in / {PLAN_OUT} out tokens, {plan:.6f} CU per task; "
              f"x {TASKS_PER_DAY:,} = {plan * TASKS_PER_DAY:.2f} CU/day", file=out)

    over = [r for r in s["rows"] if r["over_budget"]]
    stopped = [r for r in s["rows"] if r["error_type"]]
    print("", file=out)
    for r in over:
        share = r["cost_cu"] / s["totals"]["cost_cu"]
        print(f"OVER BUDGET  {r['task']}: {'; '.join(r['reasons'])}  ({share:.0%} of this run's cost)", file=out)
    for r in stopped:
        print(f"STOPPED      {r['task']}: {r['error_type']} after {r['model_calls']} model calls, "
              f"{r['tokens_total']:,} tokens", file=out)
    if not over and not stopped:
        print("every task stayed within budget", file=out)

    if args.show_trace:
        print("", file=out)
        print_tree(result["spans"], args.show_trace, out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
