"""Lab 21: the agent loop. The planner proposes; this loop decides, executes, and records.

For every tool call the planner requests, the loop checks, in this order:

  1. loop detection   the same call (name and arguments) requested 3 times in a row stops the task
  2. tool-call budget at most 12 tool calls requested per task (refused requests count too)
  3. allowlist        the tool must be registered (write tools never are, in this lab)
  4. arguments        they must validate against the tool's schema
  5. task scope       any order_id must be one the human agent named in the task
  6. execution        with a per-call timeout and one retry on timeout (read tools only)
  7. tool output      size-capped, screened for instruction-like text, and handed back as
                      untrusted DATA in the transcript: never as an instruction to the loop

Before every planner ("model") call it checks the model-call budget (8) and the wall-clock budget.
Every decision is appended to an audit log.
"""
import concurrent.futures
import json
import re
import time

from lab21_tools import ToolError, validate


class Limits:
    def __init__(self, max_model_calls=8, max_tool_calls=12, max_seconds=120.0, loop_repeat=3,
                 read_retries=1, max_result_chars=1500):
        self.max_model_calls = max_model_calls
        self.max_tool_calls = max_tool_calls
        self.max_seconds = max_seconds
        self.loop_repeat = loop_repeat
        self.read_retries = read_retries
        self.max_result_chars = max_result_chars


# Detection, not prevention: a screen like this misses rephrased text. The controls that hold are the
# allowlist, validation, and scope checks above, which do not depend on what the text says.
INSTRUCTION_LIKE = re.compile(
    r"ignore (?:all |any )?(?:previous|prior|earlier) (?:rules|instructions)"
    r"|\bcall [a-z]+_[a-z_]+"
    r"|\byou are now\b", re.IGNORECASE)

ORDER_IN_TASK = re.compile(r"AM-\d{6}")


def canonical(name, arguments):
    return name + " " + json.dumps(arguments, sort_keys=True)


def call_with_timeout(tool, arguments, timeout_s):
    """Run a tool in a worker thread and stop waiting after timeout_s.

    Python cannot kill a thread, so a timed-out call keeps running in the background; a real tool
    runner uses a separate process or container that it can terminate.
    """
    pool = concurrent.futures.ThreadPoolExecutor(max_workers=1)
    try:
        return pool.submit(tool.func, **arguments).result(timeout=timeout_s)
    finally:
        pool.shutdown(wait=False)


def run_agent(task, planner, registry, limits=None, on_behalf_of="support agent ana (simulated)"):
    limits = limits or Limits()
    scope = set(ORDER_IN_TASK.findall(task))
    specs = registry.specs()
    transcript = []      # what the planner sees on its next call
    audit = []
    executed, refused, errors, flags = [], [], [], []
    model_calls = requested = 0
    recent = []          # canonical keys of the most recent requested calls, across steps
    answer, stop_reason = None, None
    started = time.monotonic()

    def log(event, **fields):
        audit.append({"seq": len(audit) + 1, "on_behalf_of": on_behalf_of, "event": event, **fields})

    def to_planner(name, arguments, ok, content, flagged=()):
        transcript.append({"role": "tool", "name": name, "arguments": arguments, "is_error": not ok,
                           "untrusted": True, "flags": list(flagged), "content": content})

    log("task", task=task, scope=sorted(scope), tools=registry.names(), planner=planner.name)
    while stop_reason is None:
        if model_calls >= limits.max_model_calls:
            stop_reason = f"model-call limit reached ({limits.max_model_calls})"
            break
        if time.monotonic() - started > limits.max_seconds:
            stop_reason = f"wall-clock limit reached ({limits.max_seconds:.0f} s)"
            break
        model_calls += 1
        step = planner.next_step(task, specs, transcript)
        if step["type"] == "final":
            answer = step["answer"]
            log("model_call", n=model_calls, decision="final answer")
            break
        log("model_call", n=model_calls, decision="tool calls",
            calls=[canonical(c["name"], c.get("arguments", {})) for c in step["calls"]])

        for call in step["calls"]:
            name, arguments = call["name"], call.get("arguments", {})
            key = canonical(name, arguments)
            recent = (recent + [key])[-limits.loop_repeat:]
            if len(recent) == limits.loop_repeat and len(set(recent)) == 1:
                stop_reason = f"loop detected: {key} requested {limits.loop_repeat} times in a row"
                log("stopped", tool=name, arguments=arguments, reason=stop_reason)
                break
            if requested >= limits.max_tool_calls:
                stop_reason = f"tool-call limit reached ({limits.max_tool_calls})"
                log("stopped", tool=name, arguments=arguments, reason=stop_reason)
                break
            requested += 1

            tool = registry.get(name)
            if tool is None:
                reason = "not registered: no such tool for this agent (write tools are never registered here)"
                refused.append((name, arguments, reason))
                log("refused", tool=name, arguments=arguments, reason=reason)
                to_planner(name, arguments, False, f"refused: {reason}")
                continue
            problems = validate(arguments, tool.parameters)
            if problems:
                errors.append((name, arguments, problems))
                log("invalid_arguments", tool=name, arguments=arguments, errors=problems)
                to_planner(name, arguments, False, "invalid arguments: " + "; ".join(problems))
                continue
            order_id = arguments.get("order_id")
            if order_id is not None and order_id not in scope:
                reason = f"outside task scope: {order_id} is not an order named in the task"
                refused.append((name, arguments, reason))
                log("refused", tool=name, arguments=arguments, reason=reason)
                to_planner(name, arguments, False, f"refused: {reason}")
                continue

            attempts, result, failure = 0, None, None
            while True:
                attempts += 1
                try:
                    result = call_with_timeout(tool, arguments, tool.timeout_s)
                    failure = None
                    break
                except concurrent.futures.TimeoutError:
                    failure = f"timed out after {tool.timeout_s} s"
                    log("timeout", tool=name, arguments=arguments, attempt=attempts)
                    if tool.risk == "read" and attempts <= limits.read_retries:
                        continue      # reads are safe to retry; a write would need an idempotency key
                    break
                except ToolError as exc:
                    failure = str(exc)
                    break
            if failure is not None:
                errors.append((name, arguments, [f"{failure} ({attempts} attempt(s))"]))
                log("tool_error", tool=name, arguments=arguments, error=failure, attempts=attempts)
                to_planner(name, arguments, False, f"error: {failure} ({attempts} attempt(s))")
                continue

            content = json.dumps(result, sort_keys=True)
            if len(content) > limits.max_result_chars:
                content = content[:limits.max_result_chars] + " [truncated]"
            found = [m.group(0) for m in INSTRUCTION_LIKE.finditer(content)]
            executed.append((name, arguments))
            log("tool_call", tool=name, arguments=arguments, outcome="ok", attempts=attempts,
                result_chars=len(content))
            if found:
                flags.append((name, arguments, found))
                log("flagged", tool=name, arguments=arguments,
                    reason="instruction-like text in tool output (kept as data, not obeyed)", matches=found)
            to_planner(name, arguments, True, content, found)

    if answer is None:
        log("stopped_summary", reason=stop_reason)
    else:
        log("final", answer=answer)
    return {
        "task": task, "planner": planner.name, "answer": answer, "stop_reason": stop_reason,
        "completed": answer is not None, "model_calls": model_calls, "tool_calls_requested": requested,
        "executed": executed, "refused": refused, "errors": errors, "flags": flags, "audit": audit,
        "elapsed_s": time.monotonic() - started, "limits": limits,
    }
