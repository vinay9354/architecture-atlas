---
title: "Lab 23: Record agent traces, token use, latency, and estimated cost"
description: "Run a scripted support agent over five tasks, record one trace per task as JSON Lines spans named after the OpenTelemetry GenAI conventions, and find the task that broke its budget."
domain: "Agentic AI, multi-agent systems, MCP, and A2A"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D23-T02
  - D23-T07
prerequisites:
  - Agent components and runtime
  - Observability fundamentals: logs, metrics, and traces
  - LLM fundamentals
tags:
  - lab
  - agentic-ai
  - distributed-tracing
  - llm-cost
  - level-1-understand
  - level-2-apply
---

# Lab 23: Record agent traces, token use, latency, and estimated cost

!!! abstract "Lab facts"
    **Level:** Intermediate · **Time:** 60-75 minutes · **Cost:** Free, local only, Python standard
    library, no model or network calls · **Status:** Draft · **Last verified:** 2026-12-04 (macOS,
    Python 3.14.7 and 3.9.6)

## Goal and expected result

You will run a small version of the **AtlasMart support agent assistant** (the Phase 7B running
example: the 7A support knowledge assistant extended into an agent that looks up orders and tracking
and proposes refunds and carrier claims for a human support agent to approve). A **scripted
planner** stands in for the LLM and four simulated read tools answer from fictional fixture files.
Five tasks run one after another, and each becomes **one trace**: a task span with one child span per
model call and per tool call, written as one JSON object per line (JSON Lines). Every model-call span
records approximate input and output tokens and an estimated cost in cost units (CU); every span has
a simulated, seeded duration.

A report then reads the file back and prints, per task and in total, model calls, tool calls,
tokens in and out, latency, and cost, plus p50 and p95 latency for tasks, model calls, and tool
calls. One task (T5) misbehaves on purpose: it keeps rephrasing a knowledge-base search, so it is
flagged for breaking both the **8-model-call** and the **30,000-token** budgets and accounts for 60%
of the run's cost. With `--enforce` the runtime stops it at the eighth model call. By the end you
should be able to read an agent trace, explain why tokens per task grow faster than the number of
steps, and say which numbers an agent platform must record to answer "what did this task cost, and
why?".

## Concepts practiced

- The agent loop, the runtime, and execution limits from
  [Agent components and runtime](../agentic-ai/agent-components-and-runtime.md) and
  [Advanced and long-running agents](../agentic-ai/advanced-and-long-running-agents.md).
- Traces, spans, parent ids, and percentiles from
  [Observability fundamentals: logs, metrics, and traces](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md).
- Tokens and why counts differ by tokenizer from
  [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md#tokens-tokenization-and-vocabulary);
  context budgets from [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md).
- Conversation history as working memory, and why it grows, from
  [Agent memory](../agentic-ai/agent-memory.md).

## Prerequisites

- Knowledge: what a trace and a span are; what a token is; reading a short Python program.
- Completed labs: none required. [Lab 11](lab-11-tracing-and-structured-logging.md) builds traces
  across two HTTP services by hand; [Lab 21](lab-21-tool-calling-agent.md) builds a tool-calling
  agent loop. This lab instruments that kind of loop.

## Tools and versions

| Tool | Version tested | Install |
|---|---|---|
| Python | 3.14.7 and 3.9.6 locally | <https://www.python.org/downloads/> or your package manager |
| Standard library only (`json`, `random`, `hashlib`, `tempfile`, `argparse`) | bundled with Python | nothing to install |

No OpenTelemetry package is imported. The span shape and the attribute names follow OpenTelemetry so
that moving to a real SDK later changes the recorder, not the data.

## Cost and account warnings

!!! warning "Before you start"
    Everything runs in one Python process on your machine. No model, network, cloud account, or API
    key is involved. Orders, tracking events, articles, and tasks are fictional lab assumptions;
    customer fields are `masked`. The only file the lab writes is the trace file, in a new temporary
    directory (or a path you give with `--out`); the program refuses to write inside the repository.

## Setup

1. Clone or download the repository and open `labs/local/lab-23-agent-traces-tokens-and-cost/`.
2. Check Python: `python3 --version`.
3. Skim the files:

| File | What to read |
|---|---|
| `tasks.json` | The five tasks and their session (conversation) ids |
| `fixtures/` | `system_prompt.txt` and `tool_schemas.json` (sent with every model call), orders, tracking events, refund rules, 12 knowledge-base articles |
| `lab23_tokens.py` | `approx_tokens()` (characters / 4), `cost_cu()`, the illustrative rates, and the per-task budgets |
| `lab23_planner.py` | `next_step()`: the scripted stand-in for the LLM, and `RUNAWAY_QUERIES`, the misbehaving rule |
| `lab23_tools.py` | The four simulated read tools and their base latencies |
| `lab23_agent.py` | `run_task()`: the loop, the span attributes, simulated latency, and budget enforcement |
| `lab23_tracer.py` | `Tracer.record()` and `write_jsonl()`: one span per line |
| `lab23_report.py` | `group_traces()`, `summarize()`, and the nearest-rank `percentile()` |
| `lab23_demo.py` | The command line |

Lab assumptions, chosen for the exercise and labelled as such: per-task budgets of **8 model calls,
12 tool calls, and 30,000 total tokens** (the AtlasMart Phase 7B assumptions); illustrative rates
**p_in = 0.5 CU and p_out = 2 CU per million tokens** (not real prices); simulated model latency of
250 ms + 0.04 ms per input token + 12 ms per output token, multiplied by a seeded random factor
between 0.85 and 1.35, with one call in ten 2.5 times slower; tool base latencies of 45-140 ms with
jitter; 3 ms of orchestration between steps.

!!! note "Three stand-ins, labelled"
    The planner is **a scripted stand-in for an LLM: it shows the control loop, not model
    reasoning**. It matches keywords in the task text and returns the JSON a model would return. The
    token counter is **approximate: one token per four characters, rounded up**. Real tokenizers
    differ by model, language, and identifier, so a real system records the usage the provider
    returns ([LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md#tokens-tokenization-and-vocabulary)).
    Latency is **simulated** from a formula and a seeded random generator; nothing sleeps.

### What the spans are named after

The attribute names come from the OpenTelemetry semantic conventions for generative AI. **Status
checked on 2026-12-04:** the conventions have moved from the main semantic-conventions repository to
a separate `semantic-conventions-genai` repository; the old pages on opentelemetry.io now carry a
"moved" notice, and the attributes there are marked as moved. In the new repository every GenAI
document and attribute this lab uses is in **Development** status, so names can still change. Check
the current pages before copying a name into production code.

| Span in this lab | Convention it follows (Development) | Attributes recorded |
|---|---|---|
| `invoke_agent atlasmart-support-agent` (task, kind `INTERNAL`) | Invoke agent internal span, `gen_ai.operation.name` = `invoke_agent` | `gen_ai.agent.name`, `gen_ai.request.model`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, `gen_ai.conversation.id`, `error.type` when stopped |
| `chat scripted-planner-v1` (model call, kind `CLIENT`) | Client inference span, name `{operation} {model}` | `gen_ai.operation.name` = `chat`, `gen_ai.provider.name`, `gen_ai.request.model`, `gen_ai.response.model`, `gen_ai.request.max_tokens`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, `gen_ai.response.finish_reasons`, `gen_ai.conversation.id` |
| `execute_tool get_order` (tool call, kind `INTERNAL`) | Execute tool span, name `execute_tool {tool}` | `gen_ai.tool.name`, `gen_ai.tool.call.id`, `gen_ai.tool.type` = `function`, `gen_ai.conversation.id` |

The conventions define no attribute for cost, budgets, task ids, or the token counter, so the lab
adds its own under a made-up `atlasmart.` prefix: `atlasmart.cost.cu`, `atlasmart.task.id`,
`atlasmart.task.model_calls`, `atlasmart.budget.exceeded`, `atlasmart.tokens.counter`, and
`atlasmart.tool.args_hash`. The conventions make message content, tool arguments, and tool results
**opt-in** attributes; this lab records only a 12-character hash of the arguments, enough to spot a
repeated call without copying content into telemetry. `gen_ai.provider.name` is the custom value
`atlasmart.local`, because no well-known provider value fits a scripted planner.

**Figure 1 — One task becomes one trace.** The task span is the root; model calls and tool calls are
its children, in the order they ran.

```mermaid
flowchart LR
    ROOT["invoke_agent atlasmart-support-agent<br/>tokens in/out = sum of chat spans<br/>cost CU, budget flags"]
    ROOT --> C1["chat #1<br/>in 1,377 / out 19<br/>finish: tool_calls"]
    ROOT --> T1["execute_tool get_order<br/>call_T2_01"]
    ROOT --> C2["chat #2 and #3"]
    ROOT --> T2["execute_tool check_refund_eligibility,<br/>execute_tool search_kb"]
    ROOT --> C4["chat #4<br/>in 1,899 / out 76<br/>finish: stop"]
```

How to read it: tokens live only on model-call spans, because a tool result costs nothing until it is
sent to the model as part of the next call's input. The task span carries the sums, so a dashboard can
read one span per task; the children explain where the sum came from. The GenAI agent-spans page
describes tool spans as typically siblings of the model calls under the agent span, which is the shape
used here; the `gen_ai.tool.call.id` ties each tool span to the model call that requested it.

## Exercise

### Step 1 — Run the five tasks and read the summary

```bash
python3 lab23_demo.py
```

The first lines state the budgets, the counter, the rates, and where the trace file went. The table
has one row per task. Read T1 to T4 first: 2 to 4 model calls, 1 to 3 tool calls, 3,000 to 6,500
tokens, 2 to 6 seconds. Then T5: 11 model calls, 10 tool calls, 31,634 tokens, and the `OVER` flag
for both budgets.

Answer in writing: T5 made 2.75 times as many model calls as T2 but used about 4.9 times the
tokens. Why?

### Step 2 — Read one trace

```bash
python3 lab23_demo.py --show-trace T2
```

The tree shows each span's offset from the task start, its duration, and its key attributes. Check
three relationships by eye: the four `chat` spans' input tokens add up to the task's `in=`; each chat
with `finish=tool_calls` is followed by an `execute_tool` span; the last chat ends with
`finish=stop`. The last line is the first model-call span exactly as written to the file.

Questions: `get_order` and `check_refund_eligibility` have the same `args_hash`. Why is that correct,
and why would the same hash on two consecutive spans of the *same* tool be interesting?

### Step 3 — Find where the runaway task's tokens went

```bash
python3 lab23_demo.py --show-trace T5
```

Each search adds three articles to the conversation, and every later model call sends the whole
conversation again: input tokens per call climb from 1,380 to 4,441. The sum over calls grows roughly
with the square of the number of steps. Notice that the planner never repeats a query, so a loop
detector that looks for three identical calls in a row (the AtlasMart rule) never fires; only the
budget catches this task.

Questions: what would summarizing older tool results (see
[Agent memory](../agentic-ai/agent-memory.md)) do to the slope? Which budget would trip first if
each search returned ten articles?

### Step 4 — Enforce the budget

```bash
python3 lab23_demo.py --enforce --show-trace T5
```

The runtime now checks the budgets before every model call. T5 stops before its ninth call with
status `ERROR` and `error.type` = `budget_exceeded.model_calls`, at 19,063 tokens. T1 to T4 are
unchanged. Look at the end of the T5 tree: the eighth tool call ran, and its result was never used,
because the budget check happens only before model calls.

Question: where else should the check run, and what should the user see when a task is stopped?

### Step 5 — Change the seed

```bash
python3 lab23_demo.py --seed 7
```

Every latency changes and no token count does: tokens depend on the text, latency on the simulated
service. With five tasks, the task p95 is simply the slowest task (nearest rank: the 5th of 5).

Question: how many tasks would you need before a p95 says something about the system rather than
about one task?

### Step 6 — Change a task

Add a sixth task to `tasks.json` (for example "Where is order AM-1003?"), or change `top=3` in
`Tools.search_kb()` to `top=5`, and run Step 1 again. Which rows change, does T5 still break both
budgets, and does any other task start to?

## Expected output

From a real run of `python3 lab23_demo.py` (exit status 0). The temporary directory differs on every
run; it is shown here as `$TMPDIR/lab23-…`:

```text
tasks: 5  seed: 23  budgets: 8 model calls, 30,000 tokens per task (measured, not enforced)
token counter: approx-chars-div-4 (approximate; real tokenizers differ)  rates: p_in 0.5 CU, p_out 2.0 CU per million tokens (illustrative)
wrote 48 spans in 5 traces to $TMPDIR/lab23-…/lab23-traces.jsonl

task status  model tool  tokens_in tokens_out  tokens_total  latency_ms   cost_cu  budget
T1   OK         3    2      4,386         77         4,463       2,334  0.002347  ok
T2   OK         4    3      6,315        139         6,454       4,515  0.003436  ok
T3   OK         4    3      6,300        140         6,440       5,646  0.003430  ok
T4   OK         2    1      3,103        136         3,239       2,174  0.001824  ok
T5   OK        11   10     31,322        312        31,634      12,516  0.016285  OVER: model calls 11 > 8; tokens 31,634 > 30,000
all            24   19     51,426        804        52,230              0.027321
latency (simulated ms, nearest-rank percentiles):
   task        n=5   p50    4,515   p95   12,516
   model_call  n=24  p50      809   p95    1,755
   tool_call   n=19  p50      133   p95      206

within-budget tasks: average 5,026 in / 123 out tokens, 0.002759 CU per task; x 3,000 tasks/day = 8.28 CU/day (lab prompt sizes)
planning assumption: 9,000 in / 600 out tokens, 0.005700 CU per task; x 3,000 = 17.10 CU/day

OVER BUDGET  T5: model calls 11 > 8; tokens 31,634 > 30,000  (60% of this run's cost)
```

From `python3 lab23_demo.py --show-trace T2`, after the same summary:

```text
trace db187662003ee1831ff3e098f79e173e  (T2, conversation sess-0002)
   +     0 ms  4,515 ms  invoke_agent atlasmart-support-agent  status=OK  in=6,315 out=139 cost=0.003436 CU
   +     0 ms  1,535 ms    chat scripted-planner-v1             in=1,377 out=19 finish=tool_calls
   + 1,538 ms     66 ms    execute_tool get_order               call_id=call_T2_01 args_hash=35fb3c254fab
   + 1,607 ms    574 ms    chat scripted-planner-v1             in=1,483 out=23 finish=tool_calls
   + 2,184 ms     79 ms    execute_tool check_refund_eligibility call_id=call_T2_02 args_hash=35fb3c254fab
   + 2,266 ms    639 ms    chat scripted-planner-v1             in=1,556 out=21 finish=tool_calls
   + 2,908 ms    116 ms    execute_tool search_kb               call_id=call_T2_03 args_hash=528d1e1abd5d
   + 3,027 ms  1,485 ms    chat scripted-planner-v1             in=1,899 out=76 finish=stop
first model-call span as written to the file:
{"attributes": {"atlasmart.cost.cu": 0.0007265, "atlasmart.model_call.index": 1, "atlasmart.tokens.counter": "approx-chars-div-4", "gen_ai.conversation.id": "sess-0002", "gen_ai.operation.name": "chat", "gen_ai.provider.name": "atlasmart.local", "gen_ai.request.max_tokens": 300, "gen_ai.request.model": "scripted-planner-v1", "gen_ai.response.finish_reasons": ["tool_calls"], "gen_ai.response.model": "scripted-planner-v1", "gen_ai.usage.input_tokens": 1377, "gen_ai.usage.output_tokens": 19}, "end_time_unix_nano": 1796374861535000000, "kind": "CLIENT", "name": "chat scripted-planner-v1", "parent_span_id": "9c098b32b37170c6", "span_id": "bab99503b7b887f9", "start_time_unix_nano": 1796374860000000000, "status": "OK", "trace_id": "db187662003ee1831ff3e098f79e173e"}
```

Summary of a correct run:

| Run | T5 model calls | T5 tokens | T5 status | Other tasks | What it shows |
|---|---|---|---|---|---|
| default (seed 23) | 11 | 31,634 | `OK`, flagged `OVER` on both budgets | 2-4 calls, 3,239-6,454 tokens, ok | Measuring finds the runaway task after the fact |
| `--enforce` | 8 | 19,063 | `ERROR`, `budget_exceeded.model_calls` | unchanged | Enforcing stops it; one tool result is wasted |
| `--seed 7` | 11 | 31,634 | flagged | same tokens, different latency | Tokens come from text, latency from the service |

**Figure 2 — How the runtime records one step of a task.** The recorder writes each span when it
ends; the task span is written last, with the sums.

```mermaid
sequenceDiagram
    participant RT as Agent runtime
    participant P as Scripted planner
    participant TL as Simulated tools
    participant TR as Tracer
    RT->>RT: budget check before the model call
    RT->>P: system prompt, tool schemas, conversation
    P-->>RT: tool_call get_order AM-1002
    RT->>TR: chat span, tokens in and out, cost, duration
    RT->>TL: get_order AM-1002
    TL-->>RT: order lines, status, customer masked
    RT->>TR: execute_tool span, call id, args hash
    RT->>RT: append call and result to the conversation
    Note over RT,TR: repeat until finish is stop or a budget stops the task
    RT->>TR: invoke_agent span with sums and budget flags
```

How to read it: the budget check sits at the top of each step, before the expensive call. Appending
the tool result to the conversation is the line that makes every later model call larger, which is
what Step 3 measures.

## Validation

- `python3 lab23_demo.py` exits with status 0, writes 48 spans in 5 traces, and prints exactly one
  `OVER BUDGET` line, for T5, naming both budgets.
- In the `--show-trace T2` tree the four chat spans' input tokens (1,377 + 1,483 + 1,556 + 1,899)
  equal the task's 6,315.
- `--enforce` shows T5 as `STOP` in the table, followed by a `STOPPED` line for
  `budget_exceeded.model_calls` after 8 model calls, and no `OVER BUDGET` line (the trace itself
  records the stop as status `ERROR`).
- `--seed 7` changes every latency figure and no token figure.
- The automated smoke test passes from the repository root. It checks that every span except the
  root has a parent in the same trace, that each task's tokens and cost equal the sums of its
  model-call spans, that only T5 is flagged, that enforcement keeps every task within budget, that
  the same seed writes the same spans, and that the program refuses to write inside the repository:

```bash
python3 -m unittest tests.examples.test_lab23 -v
```

## Cleanup

Nothing keeps running. Each run writes one file in a new directory under your system's temporary
directory (`lab23-…`); your operating system clears it, or delete those directories yourself. If you
edited `tasks.json` or the fixtures, restore them with
`git checkout -- labs/local/lab-23-agent-traces-tokens-and-cost/`.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `ModuleNotFoundError: No module named 'lab23_agent'` | Running from another directory | `cd` into the lab directory first |
| `ValueError: write traces outside the repository` | `--out` points inside the repository | Use a path under your temporary or home directory |
| `KeyError: unknown tool` after editing the planner | A tool name that `Tools` does not define | Use one of the four read tools |
| `PermissionError: ... needs human approval` | The planner asked for a write tool | Expected: writes are Lab 22's subject |
| Numbers differ from the sample | Edited fixtures or tasks, a different `--seed`, or `top` changed | Run with no arguments on a fresh checkout first |

## Stretch challenge

1. **Check before tool calls too.** Make the runtime check the token budget before a tool call,
   using the tool's expected result size, so the wasted eighth search in Step 4 never runs.
2. **Compact the history.** After each search, replace older tool results in the conversation with
   a one-line summary. Plot input tokens per call for T5 before and after.
3. **Loop detection.** Add the AtlasMart rule (three identical calls in a row, same name and
   arguments, stop the task) using `atlasmart.tool.args_hash`. Show that it does not catch T5, then
   change one runaway query so that it does.
4. **Metrics from traces.** Compute a per-tool histogram of durations and a "tokens per task"
   distribution from the JSON Lines file only, the way a telemetry pipeline would derive metrics
   from spans.
5. **Budget alerts.** Add a warning when a task passes 80% of either budget, recorded as an
   attribute on the task span, and count how many tasks would have warned.

## Solution and hints

??? question "Hint 1: why do tokens grow faster than steps?"
    Each model call resends the system prompt, the tool schemas, and the whole conversation so far,
    including every earlier tool result. If each step adds about the same amount of text, call *n*
    sends about *n* times that amount, and the sum over *n* calls grows roughly with *n²*.

??? question "Hint 2: why is the task total not recorded only on the task span?"
    The task span holds the sum so dashboards can read one span per task, but the sum alone cannot
    say which step was expensive. The children explain the total, and the smoke test checks that
    they agree.

??? success "Full solution"
    Real output of every step with answers is in
    [`labs/solutions/lab-23/expected-results.md`](https://github.com/vinay9354/architecture-atlas/blob/main/labs/solutions/lab-23/expected-results.md)
    in the repository. Summary: T1 to T4 stay within budget (2-4 model calls, at most 6,454 tokens);
    T5 makes 11 model calls and uses 31,634 tokens, is flagged on both budgets, and accounts for 60%
    of the run's cost; with `--enforce` it stops at 8 model calls and 19,063 tokens; a different
    seed changes only latency.

## Optional appendix: a real model endpoint or the OpenTelemetry SDK

This appendix is optional and was **not executed**. To call a real model, replace
`lab23_planner.next_step()` with a call to an LLM endpoint whose address and credentials you read
from environment variables you set yourself (never written into the code), send only this fictional
data, and record the token usage the provider returns instead of `approx_tokens()`. To export real
telemetry, replace `Tracer` with the OpenTelemetry Python SDK: start a span per task, per model call,
and per tool call with the same names and attributes, and export them with an OTLP exporter to a
local collector (Lab 11's appendix shows the SDK set-up). Keep the budget checks and the report: they
are the point of the lab.

## Simplifications

- One tool call per model call; real agents may request several tool calls in one response, which
  is why the AtlasMart planning assumption (3 model calls and 4 tool calls per task) has more tool
  calls than model calls.
- The lab's prompts are smaller than the AtlasMart planning assumption of 3,000 input and 200 output
  tokens per call, so its CU per day (8.28) is lower than the planning figure (17.10).
- Latency is a formula, not a measurement: there is no queueing, rate limiting, streaming, or
  network time, and the model formula ignores time to first token.
- Spans are written to a local file; a real system batches them through an SDK and a collector,
  samples them, and applies retention ([Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md)).
- Cost covers model tokens only; tools, retrieval, and the runtime's own compute are left out.

## References

| Source | Type | Checked |
|---|---|---|
| OpenTelemetry, [Semantic conventions for generative AI systems](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/README.md) (status: Development) | Specification | 2026-12-04 |
| OpenTelemetry, [GenAI client inference spans](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/client-inference.md) and [execute tool spans](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/execute-tool.md) | Specification | 2026-12-04 |
| OpenTelemetry, [GenAI agent spans](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md) | Specification | 2026-12-04 |
| OpenTelemetry, [Generative AI semantic conventions (moved notice)](https://opentelemetry.io/docs/specs/semconv/gen-ai/) and [document status definitions](https://opentelemetry.io/docs/specs/otel/document-status/) | Specification | 2026-12-04 |
| OpenTelemetry, [Traces](https://opentelemetry.io/docs/concepts/signals/traces/) | Official documentation | 2026-12-04 |
| OWASP Gen AI Security Project, [LLM06:2026 Unbounded Consumption](https://genai.owasp.org/llm2026/llm062026-unbounded-consumption/) | Industry guidance | 2026-12-04 |
| [JSON Lines](https://jsonlines.org/) | Format description | 2026-12-04 |

## Review notes

- Executed: every command on this page (Python 3.14.7 and 3.9.6, macOS; the trace files from both
  versions were byte-identical for seed 23) and the smoke test. The optional appendix is not executed.
- Module names carry the `lab23_` prefix. Orders, tracking, articles, refund rules, latency
  formula, and tool base latencies are lab assumptions; budgets and rates are the Phase 7B AtlasMart
  assumptions.
- OpenTelemetry status checked on 2026-12-04: opentelemetry.io's GenAI pages say the conventions
  moved to `open-telemetry/semantic-conventions-genai`; there, the README, client inference, execute
  tool, and agent spans documents are all in Development status. Span names follow
  `{gen_ai.operation.name} {gen_ai.request.model}`, `execute_tool {gen_ai.tool.name}`, and
  `invoke_agent {gen_ai.agent.name}`; kinds `CLIENT`, `INTERNAL`, `INTERNAL`. The
  `tool_calls`/`stop` finish reasons are example values from the conventions' non-normative
  examples; real values are provider-reported. Re-check names before reuse.
- Reviewers: tool spans are siblings of model-call spans under the task span (the agent-spans page
  calls this typical), not children of the model call; the `gen_ai.tool.call.id` links them.
