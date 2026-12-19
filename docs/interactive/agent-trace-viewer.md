---
title: Agent trace viewer
description: "Step through pre-recorded traces of the AtlasMart support agent: plans, tool calls, results, guardrail checks, and human approvals on a span timeline, with tokens, latency, and estimated cost per step."
domain: "Agentic AI, multi-agent systems, MCP, and A2A"
level: Intermediate
status: Draft
estimated_time: "20-30 minutes"
last_verified: 2026-12-18
tags:
  - interactive
  - agentic-ai
  - observability
  - tracing
  - llm-cost
  - level-2-apply
---

# Agent trace viewer

What actually happened inside an agent run? An agent task is one **trace**: a root span with a child
span for every model call and tool call, plus the checks and approval waits around them. This viewer
replays three pre-recorded, fictional traces of the AtlasMart support agent assistant step by step,
on a span timeline, with the tokens, latency, and estimated cost of each step and the totals a
platform team would watch. It supports
[Agent components and runtime](../agentic-ai/agent-components-and-runtime.md),
[Tools and actions](../agentic-ai/tools-and-actions.md),
[Agent fundamentals](../agentic-ai/agent-fundamentals.md),
[Advanced and long-running agents](../agentic-ai/advanced-and-long-running-agents.md), and
[AI observability](../ai-security-and-governance/ai-observability.md), and replays two of the traces
that [Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md) records.

!!! info "About this visualization"
    The traces are simulated: fictional AtlasMart tasks, with token counts and timings from Lab 23
    or stated assumptions, and prices in illustrative cost units (CU), not real prices. The viewer runs
    only in your browser and sends nothing anywhere. Every control works with the keyboard (Tab, arrow
    keys, Enter or Space). It **replays recorded traces; it does not run an agent**, and it shows
    tool-result handling and checks as their own steps; the details are under
    [Simplifications](#simplifications).

## Try it

<link rel="stylesheet" href="../../assets/interactive/agent-trace-viewer.css">
<div class="atlas-viz" data-viz="agent-trace-viewer" markdown="0">
<p class="atlas-viz__fallback">This visualization needs JavaScript. The worked example below shows the same model with fixed inputs.</p>
</div>
<script src="../../assets/interactive/agent-trace-viewer.js" defer></script>

## What to try

1. **Find where the time went (trace A).** Step through the ten steps. The four model calls take
   4,233 ms of the 4,515 ms; the three tool calls take 261 ms. In an agent, model calls, not tools,
   usually dominate latency, and every model call re-reads everything before it.
2. **Watch input tokens climb (trace C).** Filter to "Plan (model call)" only and step through: input
   tokens rise from 1,380 to 3,544 while output stays at 19 to 24 tokens, because each search result
   is appended to the conversation and sent again. Every query differs, so a loop detector looking for
   three identical calls never fires; the budget check before model call 9 stops the task at 8 model
   calls and 19,063 tokens. The last search ran, and its result was never used.
3. **Follow a write through its gates (trace B).** The model only *proposes* the 239.00 refund; the
   tool gateway's policy check requires two approvals because 239.00 is above the 150.00 supervisor
   threshold, and the write runs with an idempotency key derived from the final approval. Switch the
   timeline scale to "Real time": the two approval waits (76 s) dwarf the 6.5 s the agent itself was
   active, which is why approvals pause a task durably instead of holding a model loop open.
4. **Spot the recovered failure and the blocked instruction (trace B).** Step 2 is a read that timed
   out at 2 s (dashed bar) and step 3 its single retry after a 200 ms backoff: safe because the tool
   only reads. Step 7 is a content check that flags instruction-like text inside a knowledge-base
   result; the text stays quoted as data and cannot change the approval rule, because that rule is
   enforced in the gateway, not in the prompt.
5. **Change the prices.** Set the input price to 0 and the output price to 2: trace C's cost falls to
   0.00037 CU. Agent cost is mostly input tokens, re-sent on every call, so shrinking what is re-sent
   (summarizing old tool results, fewer tool schemas) matters more than shortening answers.

## How the model works

Each trace is a fixed list of steps with a start offset and a duration in milliseconds, recorded as
data in the script. The viewer computes:

- **Cost of a model call** `= (tokens_in × p_in + tokens_out × p_out) / 1,000,000` CU, with the
  site's illustrative rates `p_in = 0.5` and `p_out = 2` CU per million tokens as defaults (editable,
  0 to 1,000). Tool, check, and approval steps carry no tokens: a tool result costs tokens only when
  the next model call reads it as input.
- **Totals** over every step of the trace, whatever the filters: model calls (plan and final steps),
  tool calls (every attempt, so a retry counts), tokens in and out, cost, time in model calls, tools,
  and checks, and time waiting for people (approval steps). **Wall-clock latency** is the root span's
  duration; **active time** is wall clock minus approval waits.
- **Limits** shown next to the totals are AtlasMart's per-task assumptions: 8 model calls, 12 tool
  calls, 30,000 tokens, and 120 seconds for an interactive task.
- **Stepping** moves through the steps whose types are shown; if the selected step is hidden, the
  next step in the direction of travel is chosen.
- **Timeline.** One row per shown step, bars placed by start offset and sized by duration. With
  "Compress human approval waits", each approval wait is drawn 1 second wide and marked `//`, and
  later steps shift left by the removed time; the axis is then labelled "not to scale" and every
  duration is still printed in real time next to its bar.

The three traces:

| Trace | Source | Outcome |
|---|---|---|
| A. Refund eligibility check | Lab 23 task T2, seed 23: spans exactly as the lab prints them | Completed: eligible up to 108.50; a refund is proposed for the human to approve |
| B. Refund above the supervisor threshold | Built for this page from the AM-100402 flow on Tools and actions; model durations from Lab 23's latency formula with factor 1; other times assumed | Completed after two approvals; one read timed out and was retried once; one tool result flagged |
| C. Runaway search | Lab 23 task T5 with `--enforce`, seed 23: spans exactly as the lab prints them | Stopped: `budget_exceeded.model_calls` after 8 model calls |

### Simplifications

- **Replays, not runs.** No model, tool, or network is called; the traces are fixed data, and in
  Lab 23 the "model" is a scripted planner.
- **Tool-result and check steps are drawn as their own steps.** In Lab 23, validating and appending a
  result is part of the 3 ms of orchestration between spans, not a span; the viewer shows it as a
  3 ms step so the flow is visible. Other 3 ms gaps between spans are not shown as steps.
- **Flat trace.** Every step is a child of the task's root span; real traces nest the tool gateway's
  decision and the downstream call under each tool span, and long approvals often live in a separate
  workflow trace linked by id.
- **Tokens are approximate.** Lab 23 counts one token per four characters; a real system records the
  usage the provider returns.
- **Cost covers model tokens only.** Tool, gateway, retrieval, and human time are not priced.
- **The 120 s limit.** The pages give a 120-second interactive limit and a 15-minute approval expiry
  without saying whether approval waits count toward the 120 seconds; trace B stays under 120 s of
  wall clock either way.
- **One sample per trace.** Latency varies run to run (Lab 23's seed changes every duration and no
  token count); percentiles need many traces.

## Worked example

The default view is **trace A** (Lab 23 task T2: "Can order AM-1002 be refunded? The customer
reports a damaged blender jug.") at the default prices, `p_in = 0.5` and `p_out = 2` CU per million
tokens.

| Step | Type | Span | Start (ms) | Duration (ms) | Tokens in / out | Cost (CU) |
|---|---|---|---|---|---|---|
| 1 | Plan | `chat` #1, asks for `get_order` | 0 | 1,535 | 1,377 / 19 | 0.0007265 |
| 2 | Tool call | `execute_tool get_order` | 1,538 | 66 | - | - |
| 3 | Tool result | append result as data | 1,604 | 3 | - | - |
| 4 | Plan | `chat` #2, asks for `check_refund_eligibility` | 1,607 | 574 | 1,483 / 23 | 0.0007875 |
| 5 | Tool call | `execute_tool check_refund_eligibility` | 2,184 | 79 | - | - |
| 6 | Tool result | append result as data | 2,263 | 3 | - | - |
| 7 | Plan | `chat` #3, asks for `search_kb` | 2,266 | 639 | 1,556 / 21 | 0.0008200 |
| 8 | Tool call | `execute_tool search_kb` | 2,908 | 116 | - | - |
| 9 | Tool result | append result as data | 3,024 | 3 | - | - |
| 10 | Final | `chat` #4, answer with citations, `finish_reason = stop` | 3,027 | 1,485 | 1,899 / 76 | 0.0011015 |

Totals: wall clock **4,515 ms** (model calls 4,233 ms, tools 261 ms), **4 of 8** model calls,
**3 of 12** tool calls, **6,315** tokens in and **139** out (**6,454 of 30,000**), and
`(6,315 × 0.5 + 139 × 2) / 1,000,000 = 0.003436 CU`. These are Lab 23's printed values for T2.

The other two traces at the same prices:

| Trace | Wall clock | Waiting for people | Model calls | Tool calls | Tokens in / out | Cost (CU) | Status |
|---|---|---|---|---|---|---|---|
| B. Refund above threshold | 82,495 ms | 76,000 ms | 4 | 4 (1 retry) | 8,046 / 191 | 0.004405 | OK |
| C. Runaway search | 8,211 ms | 0 | 8 (limit) | 8 | 18,878 / 185 | 0.009809 | ERROR, `budget_exceeded.model_calls` |

**Figure 1 — Trace A as a span tree.** The root span carries the sums; its children ran in this
order.

```mermaid
flowchart LR
    ROOT["invoke_agent: 4,515 ms<br/>in 6,315 / out 139<br/>0.003436 CU"] --> C1["chat 1: 1,535 ms<br/>in 1,377 / out 19"]
    ROOT --> T1["get_order: 66 ms"]
    ROOT --> C2["chat 2: 574 ms<br/>in 1,483 / out 23"]
    ROOT --> T2["check_refund_eligibility: 79 ms"]
    ROOT --> C3["chat 3: 639 ms<br/>in 1,556 / out 21"]
    ROOT --> T3["search_kb: 116 ms"]
    ROOT --> C4["chat 4, final: 1,485 ms<br/>in 1,899 / out 76"]
```

How to read it: tokens and cost live on the model-call spans; tool spans carry time and identifiers.
Input grows on every call (1,377, 1,483, 1,556, 1,899) because each tool result joins the
conversation that the next call re-reads.

## Related pages

- [Agent fundamentals](../agentic-ai/agent-fundamentals.md): the plan, act, observe loop and its
  stopping conditions.
- [Agent components and runtime](../agentic-ai/agent-components-and-runtime.md): where each limit is
  enforced, loop detection, audit, and observability.
- [Tools and actions](../agentic-ai/tools-and-actions.md): risk classes, timeouts and retries,
  approvals, idempotency, and the AM-100402 refund flow.
- [Advanced and long-running agents](../agentic-ai/advanced-and-long-running-agents.md): durable
  waits, cost and execution limits, termination.
- [AI observability](../ai-security-and-governance/ai-observability.md): GenAI spans, token and cost
  attribution, failure classes, and loop analysis.
- Labs: [Lab 21](../labs/lab-21-tool-calling-agent.md) (a tool-calling agent),
  [Lab 22](../labs/lab-22-human-approval-for-agent-actions.md) (human approval),
  [Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md) (traces, tokens, and cost), and
  [Lab 24](../labs/lab-24-prompt-injection-defenses.md) (prompt-injection defenses).
- Case studies:
  [Customer-support assistant with human handoff](../end-to-end-case-studies/cs-17-customer-support-assistant-with-human-handoff.md)
  and [Cloud operations agent with least privilege](../end-to-end-case-studies/cs-20-cloud-operations-agent-with-least-privilege.md).

## Review notes

- Check that the defaults reproduce the worked example (asserted in
  `tests/interactive/agent-trace-viewer.test.js`).
- Traces A and C copy Lab 23's expected output: the `--show-trace T2` tree in the lab's Expected
  output section, and `--enforce --show-trace T5` (seed 23), re-run locally on 2026-12-18 to read the
  per-span values, which the lab page summarizes (8 model calls, 19,063 tokens, input tokens climbing
  from 1,380). The T5 search queries are the lab planner's `RUNAWAY_QUERIES`.
- Prices `p_in = 0.5` and `p_out = 2` CU per million tokens are the site's illustrative rates (LLM
  fundamentals; Lab 23; tools-and-actions.md).
- Limits (8 model calls, 12 tool calls, 30,000 tokens, 120 s, approvals expiring after 15 minutes),
  the 150.00 supervisor threshold, the 2 s read timeout with 1 retry, and the 5 s write timeout come
  from agent-fundamentals.md, agent-components-and-runtime.md, and the AtlasMart tool table on
  tools-and-actions.md. Trace B's refund (AM-100402, maximum 239.00, approvals A-1 and A-2, request
  R-9) follows Figure 4 on tools-and-actions.md.
- New assumptions for trace B only: about 300 more input tokens per call than Lab 23 for the two
  write-tool schemas (the tools page puts six schemas at about 900 tokens), a 200 ms retry backoff,
  check durations (18 ms and 12 ms), approval waits (14.2 s and 61.8 s), and a 412 ms refund write.
- The flagged text in trace B is described, not reproduced; no working injection text appears on
  this page or in the script.
- Lab 23 with `--enforce` prints T5 as `STOP` in its table and a `STOPPED` line, while the trace
  records status `ERROR` with `error.type = budget_exceeded.model_calls` (rerun 2026-12-19). The
  viewer shows `ERROR`, as the trace does.
