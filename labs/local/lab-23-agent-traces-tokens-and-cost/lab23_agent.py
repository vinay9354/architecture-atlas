"""The agent loop for Lab 23: scripted planner, simulated tools, one trace per task.

Each task becomes one trace:

  invoke_agent atlasmart-support-agent          (root span, one per task)
  |-- chat scripted-planner-v1                  (one span per model call: tokens, cost)
  |-- execute_tool get_order                    (one span per tool call)
  |-- chat scripted-planner-v1
  ...

Model-call and tool-call spans are siblings under the task span, in the order they ran, which is the
shape the OpenTelemetry GenAI agent-spans page describes as typical. Each tool span carries the
gen_ai.tool.call.id that the preceding model call asked for.

Latency is simulated (no sleeping): a seeded random generator adds jitter to a simple model, so the
same seed gives the same numbers. Budgets are always measured; with enforce=True the runtime also
stops a task before a model call or tool call that would exceed them.
"""
import hashlib
import json
import random
from datetime import datetime, timezone

import lab23_planner as planner
from lab23_tokens import (COUNTER_NAME, MAX_MODEL_CALLS, MAX_TOOL_CALLS, MAX_TOTAL_TOKENS, approx_tokens,
                          cost_cu)
from lab23_tools import TOOL_BASE_MS, Tools, system_prompt, tool_schemas_text

AGENT_NAME = "atlasmart-support-agent"
PROVIDER = "atlasmart.local"            # custom value: no well-known provider applies to a scripted planner
MAX_OUTPUT_TOKENS = 300                 # the 7A output cap, recorded as gen_ai.request.max_tokens
STEP_OVERHEAD_MS = 3                    # orchestration time between steps (lab assumption)
SAFETY_NET_MODEL_CALLS = 50             # hard stop even when budgets are not enforced
EPOCH_NS = int(datetime(2026, 12, 4, 9, 0, tzinfo=timezone.utc).timestamp()) * 1_000_000_000
MS = 1_000_000


def model_latency_ms(input_tokens, output_tokens, rng):
    """Simulated: 250 ms + 0.04 ms per input token + 12 ms per output token, jittered; 1 call in 10 is slow."""
    base = 250 + 0.04 * input_tokens + 12 * output_tokens
    factor = rng.uniform(0.85, 1.35)
    if rng.random() < 0.10:
        factor *= 2.5
    return round(base * factor)


def tool_latency_ms(tool, rng):
    return round(TOOL_BASE_MS[tool] * rng.uniform(0.8, 1.5))


def args_hash(arguments):
    """A short fingerprint of the arguments: enough to spot repeated calls without logging content."""
    return hashlib.sha256(json.dumps(arguments, sort_keys=True).encode()).hexdigest()[:12]


def run_task(task, tools, tracer, rng, start_ns, enforce=False):
    trace_id, root_id = tracer.new_trace_id(), tracer.new_span_id()
    conv = {"gen_ai.conversation.id": task["session"]}
    messages = [system_prompt(), tool_schemas_text(), "user: " + task["text"]]
    results = []
    t = start_ns
    model_calls = tool_calls = tokens_in = tokens_out = 0
    cost = 0.0
    stop_reason = None

    while True:
        prompt = "\n".join(messages)
        in_tok = approx_tokens(prompt)
        if enforce and model_calls >= MAX_MODEL_CALLS:
            stop_reason = "budget_exceeded.model_calls"
        elif enforce and tokens_in + tokens_out + in_tok > MAX_TOTAL_TOKENS:
            stop_reason = "budget_exceeded.tokens"
        elif model_calls >= SAFETY_NET_MODEL_CALLS:
            stop_reason = "safety_net"
        if stop_reason:
            break

        output = planner.next_step(task["text"], results)
        out_tok = approx_tokens(output)
        step = json.loads(output)
        lat = model_latency_ms(in_tok, out_tok, rng)
        call_cost = cost_cu(in_tok, out_tok)
        model_calls += 1
        tokens_in += in_tok
        tokens_out += out_tok
        cost += call_cost
        tracer.record(trace_id, tracer.new_span_id(), root_id, f"chat {planner.MODEL_NAME}", "CLIENT",
                      t, t + lat * MS, {
                          "gen_ai.operation.name": "chat",
                          "gen_ai.provider.name": PROVIDER,
                          "gen_ai.request.model": planner.MODEL_NAME,
                          "gen_ai.response.model": planner.MODEL_NAME,
                          "gen_ai.request.max_tokens": MAX_OUTPUT_TOKENS,
                          "gen_ai.usage.input_tokens": in_tok,
                          "gen_ai.usage.output_tokens": out_tok,
                          "gen_ai.response.finish_reasons": ["tool_calls" if step["type"] == "tool_call" else "stop"],
                          **conv,
                          "atlasmart.model_call.index": model_calls,
                          "atlasmart.tokens.counter": COUNTER_NAME,
                          "atlasmart.cost.cu": call_cost,
                      })
        t += (lat + STEP_OVERHEAD_MS) * MS
        if step["type"] == "final":
            break

        if enforce and tool_calls >= MAX_TOOL_CALLS:
            stop_reason = "budget_exceeded.tool_calls"
            break
        tool_calls += 1
        call_id = f"call_{task['id']}_{tool_calls:02d}"
        result = tools.call(step["tool"], step["arguments"])
        lat = tool_latency_ms(step["tool"], rng)
        tracer.record(trace_id, tracer.new_span_id(), root_id, f"execute_tool {step['tool']}", "INTERNAL",
                      t, t + lat * MS, {
                          "gen_ai.operation.name": "execute_tool",
                          "gen_ai.tool.name": step["tool"],
                          "gen_ai.tool.call.id": call_id,
                          "gen_ai.tool.type": "function",
                          **conv,
                          "atlasmart.tool.args_hash": args_hash(step["arguments"]),
                          "atlasmart.tool.result_chars": len(json.dumps(result)),
                      })
        t += (lat + STEP_OVERHEAD_MS) * MS
        messages.append("assistant: " + output)
        messages.append("tool: " + json.dumps(result, separators=(",", ":")))
        results.append((step["tool"], result))

    reasons = []
    if model_calls > MAX_MODEL_CALLS:
        reasons.append(f"model calls {model_calls} > {MAX_MODEL_CALLS}")
    if tool_calls > MAX_TOOL_CALLS:
        reasons.append(f"tool calls {tool_calls} > {MAX_TOOL_CALLS}")
    if tokens_in + tokens_out > MAX_TOTAL_TOKENS:
        reasons.append(f"tokens {tokens_in + tokens_out:,} > {MAX_TOTAL_TOKENS:,}")
    attributes = {
        "gen_ai.operation.name": "invoke_agent",
        "gen_ai.agent.name": AGENT_NAME,
        "gen_ai.request.model": planner.MODEL_NAME,
        "gen_ai.usage.input_tokens": tokens_in,
        "gen_ai.usage.output_tokens": tokens_out,
        **conv,
        "atlasmart.task.id": task["id"],
        "atlasmart.task.model_calls": model_calls,
        "atlasmart.task.tool_calls": tool_calls,
        "atlasmart.tokens.counter": COUNTER_NAME,
        "atlasmart.cost.cu": cost,
        "atlasmart.budget.enforced": enforce,
        "atlasmart.budget.exceeded": bool(reasons),
        "atlasmart.budget.reasons": reasons,
    }
    if stop_reason:
        attributes["error.type"] = stop_reason
    tracer.record(trace_id, root_id, None, f"invoke_agent {AGENT_NAME}", "INTERNAL", start_ns, t,
                  attributes, status="ERROR" if stop_reason else "OK")
    return trace_id


def load_tasks(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def run_all(tasks, tracer, seed, enforce=False):
    """Run every task in order; task i starts at 09:00 UTC + i minutes on the simulated clock."""
    rng = random.Random(f"latency-{seed}")
    tools = Tools()
    return [run_task(task, tools, tracer, rng, EPOCH_NS + i * 60_000 * MS, enforce)
            for i, task in enumerate(tasks)]
