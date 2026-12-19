---
title: AI observability
description: "Observing LLM, RAG, and agent systems: GenAI traces, token and cost attribution, time to first token, context use, retrieval and agent traces, quality signals, AI SLOs, and private prompt logging."
domain: "AI evaluation, observability, security, safety, and governance"
level: Intermediate
status: Draft
estimated_time: "50-65 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D25-T02
prerequisites:
  - "Observability fundamentals: logs, metrics, and traces"
  - Monitoring, alerting, and on-call
  - LLM fundamentals
  - Agent components and runtime
tags:
  - ai-security-and-governance
  - llm-observability
  - opentelemetry
  - llm-cost
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# AI observability

> A web request either works or fails, and the status code says which. An LLM request can return
> HTTP 200 in two seconds with a confident, wrong, expensive answer, and the same request a minute
> later can return a different one. AI observability adds three things to ordinary traces, metrics,
> and logs: telemetry that records what the model, the retriever, and the agent did; numbers that
> track tokens, cost, and model-specific latency; and sampled quality signals, because "did it work"
> is a judgement, not a status. It must do all of this without turning the prompt log into the most
> sensitive data store in the company.

!!! abstract "Page facts"
    **Level:** Intermediate (why LLM systems need more than APM, and the telemetry model, are Level 1;
    token, latency, retrieval, and agent signals are Level 2; quality SLOs, privacy of prompt
    logging, sampling, and the AtlasMart design are Level 3) · **Status:** Draft · **Time:** 50-65
    minutes · **Last verified:** 2026-12-05 · **OpenTelemetry GenAI conventions:** Development status,
    `semantic-conventions-genai` v0.1.0 (checked 2026-12-05)

## Learning objectives

After this page you should be able to:

- Explain why nondeterminism, judged quality, and per-request cost make LLM systems harder to
  observe than ordinary services.
- Design a trace for a RAG answer and an agent task with model, retrieval, tool, and agent spans,
  using the OpenTelemetry GenAI conventions and knowing their status.
- Measure token usage, cost per feature, time to first token, output speed, and context
  utilization, and attribute cost without double counting.
- Combine user feedback, sampled LLM-as-a-judge scores, and human review into quality signals and
  an SLO that can be alerted on.
- Decide what prompt and response content to keep, masked how, for how long, and who may read it.

## Prerequisites

- [Observability fundamentals: logs, metrics, and traces](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md)
  — spans, context propagation, sampling, cardinality, and the telemetry pipeline. Not repeated here.
- [Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md) —
  dashboards, symptom alerts, and multiwindow burn-rate rules.
- [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md) — tokens, prefill and decode,
  sampling and nondeterminism.
- [Agent components and runtime](../agentic-ai/agent-components-and-runtime.md) — the agent loop,
  model and tool gateways, the audit log, and execution limits.

## The problem this solves

AtlasMart's support knowledge assistant once answered refund questions with last year's policy for
three days. Every dashboard was green: error rate 0.1%, p95 latency normal. The cause was an index
rebuild that dropped the current policy document; the model answered fluently from older chunks.
Ordinary monitoring could not see it, because nothing failed.

LLM systems break the assumptions behind application monitoring in three ways:

- **Nondeterminism.** The same input can give different outputs (sampling, provider-side changes,
  batching effects), so one replayed request proves little and a regression shows up as a shift in a
  distribution, not as a failing call.
- **Quality is not a status code.** "Correct, grounded, safe, and helpful" needs a judgement: a user,
  a reviewer, a reference answer, or another model. Judgements are slow, sampled, and noisy.
- **Cost per request varies.** A request costs its input and output tokens. A long conversation, a
  bulky retrieval, or an agent that loops can cost ten times the median request, so cost has to be
  measured per request and attributed, not read from a monthly bill.

Add agents (many calls per task, loops, approvals) and privacy (the best debug data, the prompt and
response, holds customer text), and AI features clearly need their own observability design.

## What it is

**AI observability** is the ability to explain, from telemetry, what an AI feature did for any
request and how the feature is doing overall: which model and prompt version ran, what was
retrieved, which tools were called, how many tokens it used and what that cost, how long each stage
took, and how good the result was. It extends the three signals rather than replacing them:

| Signal | What AI features add |
|---|---|
| Traces | Spans for model calls, embeddings, retrieval, tool execution, agent and workflow invocations, with model, token, finish-reason, and tool attributes |
| Metrics | Token counters, time to first token, time per output token, model call duration, tool and retrieval duration, cost, limit stops, feedback and judge-score rates |
| Logs and events | Prompt and response content (opt-in, masked, restricted), evaluation results attached to the operation they judge |
| Quality signals (new) | User feedback, implicit signals, sampled LLM-as-a-judge scores, human review, linked to traces |

Offline evaluation before release is the sibling topic [AI evaluation](ai-evaluation.md); this page
is about production.

## Mental model

Think of a **contact centre's quality programme**. The phone system counts every call and its
duration (metrics) and records who handled it and where it was transferred (traces). Recordings are
kept briefly, with card numbers paused out, for the quality team only (restricted content). An
analyst scores a sample against a rubric, customers answer a survey, and repeat calls count as
hidden failures (quality signals).

**Where the analogy breaks:** a model may not give the same answer twice; each "call" has its own
price, set by its words; the analyst may itself be a model with measurable biases; and recordings
are an attack surface, because injected text is stored and later shown to the engineers who read it.

## Key terms

| Term | Meaning on this page |
|---|---|
| Semantic conventions (OpenTelemetry) | Standard names and meanings for span, metric, and attribute data (glossary term); the GenAI set covers model, agent, tool, and retrieval operations |
| Time to first token (TTFT) | Time from sending a request to receiving the first generated output; the conventions call the client-side measure time to first chunk |
| Time per output token | Average time between output tokens after the first; its inverse is output tokens per second |
| End-to-end latency | Time from the user's request to the complete response, including retrieval and every model and tool call |
| Context utilization | Input tokens of a call as a share of the context budget the application allows for that call |
| Cost attribution | Assigning each call's token cost to a feature, team, tenant, model, and prompt version |
| Quality signal | Any measurement of output quality: feedback, implicit behaviour, judge score, human review |
| LLM-as-a-judge | Using a model with a scoring rubric to grade another model's output; see [AI evaluation](ai-evaluation.md) |
| Groundedness | The degree to which each statement in an answer is supported by its cited source (glossary term) |
| Loop detection | A check outside the model that stops an agent repeating itself (glossary term) |
| Content capture | Recording prompts, responses, tool arguments, and results in telemetry; off by default in the conventions |

## How it works

### Where the telemetry comes from

Instrument at the **chokepoints**: the model gateway (every model call), the tool gateway (every tool
call), the retrieval service, and the agent runtime. Each emits spans and metrics, propagates trace
context, and tags feature, team, and prompt version; the application adds feedback and its route.

**Figure 1 — AI telemetry pipeline.** Operational telemetry and prompt content take different paths
to different stores with different access rules.

```mermaid
flowchart TB
    subgraph SRC["Sources"]
        APP["Assistant API and<br/>agent runtime"] ~~~ MGW["Model gateway<br/>chat, embeddings"]
        MGW ~~~ TGW["Tool gateway and<br/>retrieval service"]
    end
    COL["OpenTelemetry Collector<br/>mask, drop content attributes, route"]
    subgraph OPS["Operational stores, broad engineering access"]
        TR[("Traces<br/>ids, tokens, timings")] ~~~ MET[("Metrics<br/>13 months")]
    end
    subgraph RES["Restricted stores"]
        CON[("Content store<br/>masked bodies, 30 days")] ~~~ QS[("Quality store<br/>feedback, scores")]
    end
    SRC ~~~ COL
    APP --> COL
    MGW --> COL
    TGW --> COL
    MGW -->|"masked bodies by reference"| CON
    COL --> TR
    COL --> MET
    CON -->|"sampled answers"| JUDGE["Judge worker and<br/>supervisor review"]
    JUDGE --> QS
    QS -->|"scores linked by trace id"| TR
```

How to read it: spans and metrics carry identifiers, counts, and timings, and go to the stores every
engineer can query. Bodies go to a separate, restricted store and are referenced from the span, the
pattern the GenAI conventions recommend for production. Quality scores come back later and join the
trace by its id.

### The telemetry model: OpenTelemetry GenAI conventions

OpenTelemetry's generative-AI semantic conventions name the spans, attributes, metrics, and events.
**Status checked on 2026-12-05:** they live in the separate `open-telemetry/semantic-conventions-genai`
repository (first release v0.1.0, 2026-11-21); the old opentelemetry.io pages carry a "Moved" notice;
every document and attribute used here is in **Development** status, so names can still change. Pin
the version you emit, and map it in one place (the gateway) so a rename touches one service.

| Operation | Span (name pattern, kind) | Key attributes and metrics |
|---|---|---|
| Model call | `{gen_ai.operation.name} {gen_ai.request.model}`, for example `chat`, `CLIENT` | `gen_ai.provider.name`, `gen_ai.request.model`, `gen_ai.response.model`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, `gen_ai.usage.cache_read.input_tokens`, `gen_ai.response.finish_reasons`, `gen_ai.response.time_to_first_chunk`; metrics `gen_ai.client.inference.duration`, `gen_ai.client.inference.time_to_first_chunk`, `gen_ai.client.inference.time_per_output_chunk`, token-usage counters |
| Embeddings | `embeddings {model}`, `CLIENT` | Model, input tokens |
| Retrieval | `retrieval`, `INTERNAL` | `gen_ai.retrieval.top_k`; opt-in `gen_ai.retrieval.documents` (ids and scores) and `gen_ai.retrieval.query.text`; metric `gen_ai.retrieval.duration` |
| Tool execution | `execute_tool {gen_ai.tool.name}`, `INTERNAL` | `gen_ai.tool.name`, `gen_ai.tool.call.id`, `gen_ai.tool.type`; opt-in arguments and result |
| Agent or workflow | `invoke_agent {gen_ai.agent.name}` (an LLM drives control flow) or `invoke_workflow` (the application does), `INTERNAL` | Agent name, conversation id, summed usage; metrics `gen_ai.invoke_agent.duration`, `gen_ai.invoke_agent.inference_calls`, `gen_ai.invoke_agent.tool_calls` |
| Evaluation result | Event `gen_ai.evaluation.result`, parented to the span it judges | `gen_ai.evaluation.name`, `gen_ai.evaluation.score.value`, `gen_ai.evaluation.score.label`, explanation |
| Model server | (server side) | `gen_ai.server.time_to_first_token`, `gen_ai.server.time_per_output_token`, `gen_ai.server.request.duration` |

The conventions also cover memory operations, MCP, and A2A. They define no attribute for cost,
budgets, feature, team, or prompt version, so add your own under a company prefix (AtlasMart uses
`atlasmart.`), as [Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md) does.

**Figure 2 — One support answer as a trace.** The evaluation result arrives minutes later and
attaches to the model-call span it judges.

```mermaid
flowchart TB
    ROOT["invoke_workflow support-answer<br/>feature, prompt v14, user hash"]
    ROOT --> AUTH["resolve access labels<br/>3 labels"]
    ROOT --> EMB["embeddings embed-model-a<br/>12 input tokens"]
    ROOT --> RET["retrieval<br/>top_k 20, 4 filtered out"]
    RET --> RR["rerank<br/>kept 5 chunk ids"]
    ROOT --> CHAT["chat hosted-llm-a<br/>in 2,650, out 250, TTFT 0.9 s"]
    CHAT --> EV["event gen_ai.evaluation.result<br/>groundedness 1.0, label grounded"]
    ROOT --> CIT["citation check<br/>5 of 5 valid"]
```

How to read it: every box is a span except the evaluation event. Chunk ids and citations show which
chunks the model used without copying chunk text into the trace. Model names are placeholders. The
agent equivalent is built in [Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md) (Figure 1).

### Token usage and cost attribution

Record the **usage the provider returns** on every model-call span (input, output, cache-read input,
and reasoning output tokens where reported), never an estimate from character counts. Then derive:

- **Cost per call** = input × input rate + cache-read input × cache rate + output × output rate,
  using a **versioned rate table** in the gateway, so historical cost does not change when a rate
  does. Retries, fallbacks to another model, judge calls, and evaluation runs are calls too.
- **Attribution dimensions:** feature, route, team, tenant, model, prompt version, environment. Put
  them on spans and on the token counters as low-cardinality labels; never a user id or conversation
  id as a metric label ([cardinality](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md#step-4-metrics-aggregation-and-cardinality)).
- **Unit costs:** cost per answer, per resolved task, per active support agent, the
  [unit economics](../finops-and-sustainability/cloud-cost-models-and-finops.md#unit-economics) view.

**Do not double count.** The conventions warn that the same tokens can appear on agent spans,
inference spans, and gateway spans. Sum tokens from **one layer** (AtlasMart: the model gateway's
counters, which are unsampled) and treat agent-span sums as a per-task convenience.

### Latency: TTFT, output speed, and end to end

A streamed answer has three latencies, and users feel them differently:

- **Time to first token** is dominated by queueing and prefill, which grow with input length; it is
  what makes an assistant feel responsive ([LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md#performance-reliability-and-cost)).
- **Time per output token** (or output tokens per second) sets how fast text appears after that.
  Compute it as output tokens ÷ (end − first token); dividing by the whole duration mixes in TTFT.
- **End-to-end latency** includes authentication, retrieval, reranking, every model and tool call,
  and for agents every step; for an agent with approvals, report it **excluding human wait**, which
  is measured separately.

Record all three as histograms per feature and model. A TTFT regression with flat output speed
points at longer prompts or provider queueing; flat TTFT with slower output points at the model or
its load.

### Context utilization

Context utilization is input tokens ÷ the context budget the application sets for that call (below
the model's context window, chosen for cost and latency). Track it as a histogram, with its
**composition**: instructions, tool definitions, history, retrieved chunks, user text. Watch calls
near 100% (count truncations and chunks dropped for budget), growth per agent step, and composition
shifts after a prompt change. AtlasMart's answers use 2,650 input tokens, 2,000 of them chunks.

### Retrieval traces

Most "wrong answer" investigations in RAG end in retrieval. Record per request: query embedding
model and index version, `top_k`, results after the access-label filter (count filtered out),
reranker kept ids and scores, which chunks were cited, and empty-result and low-score flags. With
those, a dashboard shows empty-retrieval rate per route, citation validity, and "answered with no
chunk above the threshold", the signal that would have caught the stale-policy incident above. Query
text is opt-in content: store it masked in the content store, not on the span
([RAG platform components](../rag-and-vector-search/rag-platform-components.md#monitoring)).

### Agent execution, tool, and workflow traces

An agent task is one trace: the `invoke_agent` (or `invoke_workflow`) root, a `chat` span per model
call, an `execute_tool` span per tool call with the tool gateway's decision and downstream call
beneath it, and an approval-wait span. Long-running workflows link each activity's trace to the
workflow id instead of holding one trace open for days. Audit stays separate: traces may be sampled,
audit is complete ([Agent components and runtime](../agentic-ai/agent-components-and-runtime.md#audit-log-and-observability)).

### Failure and loop analysis

Classify every failed or degraded request into a small, fixed set of `error.type` values so
dashboards can count them:

| Class | Example signal | Usual owner |
|---|---|---|
| Provider | 429 rate limit, 5xx, timeout, fallback used | Platform (gateway) |
| Output contract | Invalid structured output, missing citation, `finish_reason` = length | Feature team |
| Safety | Input or output blocked by a guardrail, refusal | Feature and security |
| Retrieval | Empty result, all chunks below threshold, filter removed everything | Feature team |
| Tool | Tool error, policy denial, approval expired | Tool owner |
| Limit stop | Model-call, tool-call, token, or time budget exceeded | Feature team |
| Quality | Negative feedback, low judge score, escalation to a human | Feature team |

**Loops** are found in traces: the same tool with the same argument hash several times in one task,
no state change across steps, or input tokens per call climbing while output stays flat. The runtime
stops loops with limits ([loop detection](../agentic-ai/advanced-and-long-running-agents.md#cost-and-execution-limits-termination-and-loop-detection));
observability counts limit stops by reason and keeps the stopped traces for review. Rising limit
stops after a prompt release are a regression, even when every task "succeeds" at the retry.

### Quality signals and user feedback

No single quality signal is enough, so combine four, each joined to the trace id:

- **Explicit feedback:** thumbs or a rating with an optional reason; sparse and skewed to unhappy
  users, but direct.
- **Implicit signals:** the answer is copied, heavily edited, re-asked, or escalated; an agent's
  proposed refund is rejected by the human.
- **Sampled LLM-as-a-judge scores:** a judge model scores a sample of answers for groundedness and
  relevance against the retrieved chunks. Judges have known biases (position, verbosity,
  self-preference; Zheng and colleagues, 2023), so they are calibrated against human labels and
  pinned to a version ([AI evaluation](ai-evaluation.md)).
- **Human review:** supervisors rate a small random sample; it calibrates the judge and finds
  failure types nobody wrote a rule for.

**Drift** in AI features is a shift in inputs (new question topics, new languages), in the corpus,
or in the model behind an alias. Watch input-topic mix, retrieval-score distributions, and judge
scores per prompt and model version ([drift and degradation](../ai-ml-foundations/mlops.md#drift-and-degradation)).

**Figure 3 — From production traffic to quality signals and back to evaluation.**

```mermaid
flowchart LR
    PROD["Production answers<br/>every trace"] --> FB["Feedback and<br/>implicit signals"]
    PROD --> SMP["Sampler<br/>random plus flagged"]
    SMP --> JDG["Judge model<br/>pinned version"]
    SMP --> HUM["Supervisor review<br/>1 percent"]
    HUM -->|"calibrates"| JDG
    FB --> QDB["Quality store<br/>by trace id"]
    JDG --> QDB
    HUM --> QDB
    QDB --> DASH["Quality dashboards<br/>and SLO"]
    QDB --> GOLD["New golden-set cases<br/>after review"]
```

How to read it: the sampler takes a random share plus every flagged trace (negative feedback, error,
limit stop). Reviewed failures become new cases in the golden set, so the next release gate tests
what production got wrong.

### Dashboards and SLOs for AI features

Dashboards follow the usual layers ([dashboards that answer questions](../observability-and-sre/monitoring-alerting-and-on-call.md#step-3-build-dashboards-that-answer-questions)),
with quality, cost, and agent views added (worked example below). AI SLOs come in two kinds. **Operational SLOs** (success, TTFT) are measured on every request and can
use multiwindow burn-rate pages. **Quality SLOs** are measured on a sample with a delay; at low
sample counts the ratio is jumpy, so they alert as tickets with a minimum sample count and drive an
[error budget policy](../observability-and-sre/incident-management-and-sre-practices.md#step-10-sre-practices-toil-error-budget-policy-and-maturity)
(freeze prompt and model releases) rather than a page.

### Privacy of prompt and response logging

Prompts and responses are the best debugging data and the worst liability. The GenAI conventions set
**content capture off by default**: instrumentations must offer an opt-in, and for production they
recommend storing content externally with references on the spans, so it can have its own access
control. The design decisions:

- **Mask before export.** Mask customer fields in the gateway or a Collector processor, before any
  store; a backend that masks on display has already stored the data.
- **Separate stores, separate access.** Spans and metrics hold ids and counts; the content store is
  restricted to named roles, every read is audited, and EU data stays in the EU (C-4).
- **Retention by purpose:** short for bodies (debugging and review), longer for metrics (trends,
  capacity, cost); deletion requests reach the content store by user hash.
- **Treat stored content as untrusted:** an injected instruction is now in your log viewer; render
  it as text, never as markup ([OWASP LLM02 and LLM01](ai-safety-and-security.md)).
- **No content in metric labels or error messages,** and no free text in span names.

### Sampling

Sampling applies differently to each kind of AI telemetry:

- **Metrics:** never sampled; SLOs, token totals, and cost come from them.
- **Traces:** at modest volume keep all; at scale, tail-sample to keep every error, limit stop,
  negative-feedback, and slow trace plus a random share
  ([head and tail sampling](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md#step-5-sampling-what-head-and-tail-each-keep)).
  Feedback often arrives after the decision, so keep trace ids long enough to re-collect.
- **Content:** decided separately; the conventions say upload hooks should run regardless of the
  span sampling decision, so sampled-out traces do not lose the bodies needed for review.
- **Judge scoring:** a random share plus all flagged traces; here sampling saves real money.

## Worked example: AtlasMart AI dashboards, SLOs, and telemetry budget

**Context (Phase 7A and 7B facts):** 10,000 support answers a day (busiest hour 1,500) at 2,650 input
and 250 output tokens; 3,000 agent tasks a day (busiest hour 450) at 3 model calls of 3,000 in and
200 out, about 4 tool calls each; 19,000 model calls a day, **53.5M input and 4.3M output tokens a
day**, all through the model gateway. **Phase 7C assumptions:** traces for every model and tool call;
prompt and response bodies kept **30 days** with customer fields masked; metrics kept **13 months**;
1% of answers rated by supervisors.

### Cost attribution

At the illustrative rates p_in = 0.5 CU and p_out = 2 CU per million tokens (not real prices):

| Feature | Tokens per day | Arithmetic | CU per day | Unit cost |
|---|---|---|---|---|
| Support answers | 26.5M in, 2.5M out | 26.5 × 0.5 + 2.5 × 2 | 18.25 | 0.0018 CU per answer |
| Agent tasks | 27.0M in, 1.8M out | 27.0 × 0.5 + 1.8 × 2 | 17.10 | 0.0057 CU per task |
| **Total** | 53.5M in, 4.3M out | 26.75 + 8.6 | **35.35** | |
| Online judge, answers (assumption: 5% = 500 a day, 3,200 in, 100 out) | 1.6M in, 0.05M out | 0.8 + 0.1 | 0.90 | |
| Online judge, agent tasks (assumption: 5% = 150 a day, 9,600 in, 150 out) | 1.44M in, 0.0225M out | 0.72 + 0.045 | 0.77 | |

Online judging adds about 1.67 CU a day, **4.7%** of the assistants' model cost. The judge runs
through the same gateway under the feature `evaluation`, so it appears in the cost view and never
inside the assistants' numbers.

### Three SLOs for the support assistants

All three are assumptions for AtlasMart, measured over the stated window.

| SLO | SLI (good events ÷ valid events) | Objective | Where measured |
|---|---|---|---|
| SLO-1 Success | Answers and agent tasks that end with a non-error, non-empty, contract-valid response; limit stops and safety blocks are counted separately, not as failures | 99.5% over 30 days | Assistant API and agent runtime |
| SLO-2 Responsiveness | Streamed answers whose first token reaches the client within 3 s, including retrieval | 99% over 30 days | Assistant API |
| SLO-3 Groundedness | Judge-sampled answers rated grounded (every claim supported by a cited chunk) | 95% over a rolling 7 days, at least 300 judged answers | Quality store |

Budgets: SLO-1 sees 13,000 requests a day, 390,000 in 30 days, so 0.5% is **1,950 failed requests**.
SLO-2 allows 1% of 300,000 answers, **3,000 slow answers**; a p95 TTFT of 2 s is a dashboard target,
because a 5% budget is too loose to page on (a 14.4× burn would mean 72% slow). SLO-3 at 500 judged
answers a day has about 3,500 per week, allowing **175 ungrounded** ones.

### Alert rules

| Alert | Condition | Action |
|---|---|---|
| SLO-1 fast burn | Burn rate > 14.4 over 1 h and over 5 min, at least 100 requests in the hour | Page AI on-call |
| SLO-1 slow burn | Burn rate > 6 over 6 h and over 30 min | Page AI on-call |
| SLO-1 and SLO-2 trend | Burn rate > 1 over 3 days | Ticket |
| SLO-2 fast burn | More than 14.4% of answers slower than 3 s over 1 h and 5 min, at least 100 answers | Page AI on-call |
| SLO-3 quality | 7-day grounded share < 95% (at least 300 judged), or 1-day < 90% (at least 400 judged) | Ticket; error budget policy freezes prompt and model releases |
| Cost anomaly | A feature's daily tokens > 1.5 × its 7-day median, or a team past 80% of its monthly budget | Ticket to owner and FinOps |
| Runaway agents | Limit stops > 2% of tasks in 1 h, or same-argument tool repeats in > 1% of tasks | Ticket; page above 10% |
| Masking failure (hard safety) | Canary customer string or unmasked field pattern found in spans or the content store | Page AI on-call and security |
| Telemetry gap (hard safety) | Gateway call count and spans received differ by > 2% for 15 min | Page platform on-call |

The burn-rate pairs follow the SRE Workbook rules AtlasMart already uses
([alert on symptoms](../observability-and-sre/monitoring-alerting-and-on-call.md#step-5-alert-on-symptoms-using-the-slo)).
The 100-request minimum matters at night, when an hour can hold a few dozen answers.

### Dashboards

| Dashboard | Audience | Panels |
|---|---|---|
| L0 AI overview | On-call, leads | Three SLOs and budgets, requests, CU today versus forecast |
| Answers | Assistant team | Latency by stage (auth, retrieval, rerank, TTFT, total), tokens per answer, context utilization, empty-retrieval rate, citation validity, errors by class |
| Agent | Assistant team | Tasks, model and tool calls per task, limit stops by reason, loop flags, tool errors, approval wait (excluded from latency) |
| Quality | Assistant team, support leads | Feedback rate and share negative, judge scores by prompt and model version, supervisor review results, judge-human agreement |
| Cost | FinOps, team leads | CU by feature, team, model; cost per answer and per task; budget burn |
| Privacy | Security | Masking-canary checks, content-store reads by role, deletion-request backlog |

### Telemetry volume and storage

| Item | Arithmetic (assumptions labelled) | Per day | Kept |
|---|---|---|---|
| Spans, answers | 10,000 × 6 spans (workflow, labels, embeddings, retrieval, rerank, chat; assumption) | 60,000 | |
| Spans, agent tasks | 3,000 × (1 + 3 chat + 4 tools × 3 spans for tool, gateway, downstream; assumption) = × 16 | 48,000 | |
| Span bytes | 108,000 × 1.5 KB (assumption, GenAI attributes included) | 162 MB | 30 days ≈ 4.9 GB |
| Content, naive | 57.8M tokens × 4 bytes (assumption) | 231 MB | 30 days ≈ 6.9 GB |
| Content, by reference | System prompt, tool definitions, and chunk text stored as version and chunk ids, leaving 40% of input (assumption): (21.4M + 4.3M) × 4 bytes | 103 MB | 30 days ≈ 3.1 GB |
| Metrics | About 1,000 series (assumption) × 2,880 samples (30 s) × 16 bytes | 46 MB | 30 days full resolution ≈ 1.4 GB, then 5-minute resolution for the rest of 13 months ≈ 1.7 GB |
| Quality records | 1,580 a day (100 + 30 supervisor reviews, 650 judge scores, 800 thumbs at an assumed 8% feedback rate) × 1 KB | 1.6 MB | 13 months ≈ 0.6 GB |

The AI features add about **0.3 GB a day**, far below Order Tracking's 6.4 GB of spans a day
([telemetry volume estimate](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md#telemetry-volume-estimate)).
So AtlasMart keeps **every** span for 30 days and samples only judge scoring. Volume is not the
constraint; the content store's access, masking, and deletion are.

## Real-world architecture example

Production designs converge on Figure 1: a gateway emitting spans and token counters, a Collector
tier that masks and routes, the existing trace and metric backends, a separate content store, and an
evaluation service that writes scores back by trace id. LLM observability products, APM vendors, and
hosted model and agent services offer parts of this. Ask of any of them: does it accept OpenTelemetry
data as emitted, where and in which region is prompt content stored, can content and operational data
have different access and retention, how are judge scores linked to traces, and can you export
everything? [Case study 23](../end-to-end-case-studies/cs-23-llm-evaluation-and-observability-platform.md)
works the whole platform through.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Instrument at the gateway | Many teams and features; one place for rates and masking | The gateway cannot see retrieval or agent steps (add runtime spans too) |
| Content on span attributes | Pre-production, low volume, no personal data | Production with customer text; backends with broad access |
| Content in an external store by reference | Production; separate access and retention needed | Contracts forbid storing content (capture none; use synthetic traffic) |
| Keep all traces | Volume is modest (AtlasMart) | Millions of requests a day (tail-sample) |
| Judge scoring on a sample | Cost matters; quality trends suffice | Each answer needs a decision (that is a guardrail, not observability) |
| Vendor LLM observability product | Small team, fast start, contract covers data handling | Data residency or contracts rule out a third-party content store |

## Failure modes and anti-patterns

- **Green dashboards, wrong answers.** Detect: quality and retrieval signals, not only status and
  latency. Prevent: groundedness SLO, empty- and low-score-retrieval panels.
- **Cost counted twice or not at all.** Detect: gateway totals disagree with feature sums or the
  provider's invoice. Prevent: one counting layer; retries, fallbacks, and judge calls labelled.
- **Prompt logs as a data leak.** Detect: masking canaries, content-store read audit. Prevent: mask
  before export, separate store, short retention, content attributes dropped on the operational path.
- **Comparing scores across judge versions.** Detect: scores jump with no release. Prevent: pin and
  record the judge model and rubric version; re-baseline when either changes.
- **Feedback with no trace id.** Detect: feedback rows that join to nothing. Prevent: return the
  trace id with every answer and require it on the feedback call.
- **Convention drift.** Detect: dashboards break after an instrumentation upgrade. Prevent: pin the
  conventions version; map names in the gateway; test dashboards against recorded spans.

## Security considerations

- **Sensitive information disclosure (OWASP LLM02:2026)** is the main risk telemetry adds: prompts,
  retrieved chunks, tool results, and responses hold customer and internal data. Minimize, mask,
  restrict, retain briefly, and audit reads.
- **Unbounded consumption (LLM06:2026):** token and cost metrics with budgets per team and per task
  are the detection layer; the gateway and runtime enforce the limits.
- **Injected content in logs:** stored prompts may contain attacker text (LLM01); log viewers must
  escape it, and judge prompts must treat the judged answer as data.
- **Telemetry integrity:** a disabled exporter is a blind spot (the telemetry-gap alert); audit
  never depends on trace sampling. Deeper threats: [AI safety and security](ai-safety-and-security.md).

## Performance, reliability, and cost

- **Performance:** export spans and upload content asynchronously, never blocking the response;
  measure masking overhead as its own span.
- **Reliability:** if the content store or judge worker is down, serve answers and record the gap;
  only the audit path fails closed.
- **Cost:** about 0.3 GB of telemetry and 1.67 CU of judging a day at AtlasMart; the expensive
  mistakes are full bodies on every span at scale and judging every answer.

## Hands-on lab: AI signals from a few spans

[Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md) builds full agent traces with GenAI span
names, per-task tokens and cost, latency percentiles, and a budget stop for a runaway task; do it
first. This mini-lab adds the answer-side signals: TTFT against a target, output speed computed
from the first token, context utilization, cost per feature, a same-argument loop flag, and a
masking-canary check. The span records are fictional and the timings are made up. Save it as
`ai_obs_minilab.py` outside the repository and run `python3 ai_obs_minilab.py` (Python 3.14.7 and
3.9.6 gave identical output).

```python
import math
import re
from collections import Counter, defaultdict

P_IN, P_OUT = 0.5, 2.0                      # CU per million tokens, illustrative
CONTEXT_BUDGET = 4000                        # input tokens allowed per model call (assumption)
TTFT_TARGET_MS = 2000                        # dashboard target for p95 TTFT (assumption)
CANARY = re.compile(r"CANARY-\d{4}")         # planted in a test customer record

# feature, trace, kind, name, start, first_chunk, end (ms), tokens in, tokens out, args hash, stored body
SPANS = [
    ("answer", "a1", "chat", "chat", 0, 900, 4100, 2650, 250, "", "order [MASKED] late, cite kb-114"),
    ("answer", "a2", "chat", "chat", 0, 1100, 4300, 2580, 240, "", "returns window [MASKED]"),
    ("answer", "a3", "chat", "chat", 0, 2600, 6900, 3900, 260, "", "gift card [MASKED]"),
    ("answer", "a4", "chat", "chat", 0, 800, 3600, 2400, 230, "", "carrier delay, cite kb-201"),
    ("answer", "a5", "chat", "chat", 0, 1300, 4700, 2700, 270, "", "refund for CANARY-7731 at flat 4"),
    ("agent", "t1", "chat", "chat", 0, 700, 2300, 3000, 200, "", "plan: get_order"),
    ("agent", "t1", "tool", "get_order", 2300, 0, 2400, 0, 0, "35fb", "order [MASKED]"),
    ("agent", "t1", "chat", "chat", 2400, 3300, 4800, 3200, 190, "", "eligible, propose refund"),
    ("agent", "t2", "chat", "chat", 0, 800, 2600, 3000, 210, "", "plan: search_kb"),
] + [("agent", "t2", "tool", "search_kb", 2600 + i * 900, 0, 2700 + i * 900, 0, 0, "528d", "kb hits")
     for i in range(4)]


def p95(values):
    ordered = sorted(values)
    return ordered[math.ceil(0.95 * len(ordered)) - 1]      # nearest rank


chats = [s for s in SPANS if s[2] == "chat"]
answers = [s for s in chats if s[0] == "answer"]
ttft = [s[5] for s in answers]
print("answers: TTFT p95 %d ms; within %d ms: %d of %d" % (p95(ttft), TTFT_TARGET_MS,
      sum(t <= TTFT_TARGET_MS for t in ttft), len(ttft)))
for s in answers:
    rate = s[8] / ((s[6] - s[5]) / 1000)
    print("  %s ttft=%5d ms  e2e=%5d ms  out=%3d  %4.0f tok/s  context %3.0f%%" % (
        s[1], s[5], s[6] - s[4], s[8], rate, 100 * s[7] / CONTEXT_BUDGET))
cost = defaultdict(float)
for s in chats:
    cost[s[0]] += (s[7] * P_IN + s[8] * P_OUT) / 1e6
for feature, cu in sorted(cost.items()):
    calls = len({s[1] for s in chats if s[0] == feature})
    print("cost %-6s %.6f CU over %d traces = %.6f CU each" % (feature, cu, calls, cu / calls))
repeats = Counter((s[1], s[3], s[9]) for s in SPANS if s[2] == "tool")
for (trace, tool, h), n in repeats.items():
    if n >= 3:
        print("LOOP?  trace %s called %s %d times with the same arguments (hash %s)" % (trace, tool, n, h))
leaks = [s[1] for s in SPANS if CANARY.search(s[10])]
print("masking check: canary found in stored body of", leaks or "no trace")
```

Real output:

```text
answers: TTFT p95 2600 ms; within 2000 ms: 4 of 5
  a1 ttft=  900 ms  e2e= 4100 ms  out=250    78 tok/s  context  66%
  a2 ttft= 1100 ms  e2e= 4300 ms  out=240    75 tok/s  context  64%
  a3 ttft= 2600 ms  e2e= 6900 ms  out=260    60 tok/s  context  98%
  a4 ttft=  800 ms  e2e= 3600 ms  out=230    82 tok/s  context  60%
  a5 ttft= 1300 ms  e2e= 4700 ms  out=270    79 tok/s  context  68%
cost agent  0.005800 CU over 2 traces = 0.002900 CU each
cost answer 0.009615 CU over 5 traces = 0.001923 CU each
LOOP?  trace t2 called search_kb 4 times with the same arguments (hash 528d)
masking check: canary found in stored body of ['a5']
```

What to notice: the slow answer (a3) is the one at 98% context utilization ("longer prompt, later
first token"); task t2 never fails, yet four identical `search_kb` calls are a loop; one stored body
still holds the canary, so masking failed on that path (a page, not a ticket). With five answers,
"p95" is just the worst one: real SLOs need volume or a minimum count.

## Knowledge check

1. Give three reasons an LLM feature can be broken while its error rate and p95 latency look normal.
2. Which OpenTelemetry GenAI spans make up a RAG answer and an agent task, and what is the status
   of those conventions?
3. Why should token totals come from one layer, and which layer would you choose?
4. An answer's TTFT rose from 0.9 to 2.6 s while output tokens per second stayed the same. What do
   you look at first?
5. Why is a groundedness SLO handled with tickets and a release freeze rather than a page?

??? success "Answers"
    1. Nondeterministic output that is wrong but well formed; retrieval returning stale or no
       relevant chunks; a model behind an alias changing behaviour; a prompt change lowering quality.
       None of these returns an error.
    2. A workflow or `invoke_agent` root; `embeddings`, `retrieval`, and `chat` spans for an answer;
       `chat` and `execute_tool` spans (linked by `gen_ai.tool.call.id`) for a task; evaluation
       results as `gen_ai.evaluation.result` events. All in Development status in the
       `semantic-conventions-genai` repository as of 2026-12-05.
    3. The same tokens can be reported on agent, inference, and gateway spans, so summing all spans
       double counts. The model gateway's unsampled counters see every call once.
    4. Input length and context utilization (a longer prompt or more chunks), then provider
       queueing or rate-limit retries; flat decode speed suggests the model itself is fine.
    5. It is measured on a delayed sample, so short windows are noisy and a page would be flaky; the
       right response is to stop releases and investigate, not to wake someone at 03:00.

## Architecture discussion questions

1. Legal asks to stop storing prompt and response bodies entirely. What can you still observe,
   which investigations become impossible, and what would you offer instead (synthetic traffic,
   opted-in sessions, shorter retention)?
2. AtlasMart's model gateway becomes a multi-model AI gateway for 12 teams. Where should rates,
   masking, and attribution live, and how do teams add their own attributes without breaking the
   cardinality budget?
3. Supervisors rate 1% of answers and a judge rates 5%. If the two disagree on 15% of shared
   samples, which do you trust for SLO-3, and what would you change?

## Summary

AI observability extends traces, metrics, and logs to features whose output is nondeterministic,
whose quality needs a judgement, and whose cost varies per request. Instrument the chokepoints (model
gateway, tool gateway, retrieval, agent runtime) with the OpenTelemetry GenAI conventions, which are
in Development status in their own repository; count tokens once and attribute cost by feature,
team, model, and prompt version; measure TTFT, output speed, end-to-end latency, and context
utilization; trace retrieval and agent steps; classify failures and find loops. Add quality signals
from feedback, sampled judges, and human review, and run operational SLOs with burn-rate pages and
quality SLOs with tickets and release freezes. Keep prompt content masked, separate, short-lived, and
audited. At AtlasMart this costs about 0.3 GB of telemetry and 1.67 CU of judging a day.

## Related topics

- **Before:** [Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md);
  [Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md);
  [SLAs, SLOs, SLIs, and error budgets](../architecture-fundamentals/slas-slos-slis-error-budgets-and-recovery-objectives.md);
  [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md);
  [Agent components and runtime](../agentic-ai/agent-components-and-runtime.md)
- **Alongside:** [AI evaluation](ai-evaluation.md); [AI safety and security](ai-safety-and-security.md);
  [AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md);
  [RAG platform components](../rag-and-vector-search/rag-platform-components.md);
  [Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md);
  [Case study 23](../end-to-end-case-studies/cs-23-llm-evaluation-and-observability-platform.md);
  [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md)
- **Next:** [NIST AI RMF and OWASP GenAI guidance](nist-ai-rmf-and-owasp-genai-guidance.md);
  [AI platform exercises, including AI observability](../system-design-exercises/ai-platform-exercises.md).
- **Try it:** [Agent trace viewer](../interactive/agent-trace-viewer.md): read an agent trace span by span, including a failed run.

## References

| Source | Type | Checked |
|---|---|---|
| OpenTelemetry, [semantic-conventions-genai repository](https://github.com/open-telemetry/semantic-conventions-genai) (v0.1.0), documents [GenAI spans and content capture](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-spans.md), [Client inference](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/client-inference.md), [Metrics](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-metrics.md), [Inference token metrics](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-token-metrics.md), [Agent spans](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md), [Retrieval](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/retrieval.md), [Events](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-events.md) | Specification, Development status | 2026-12-05 |
| OpenTelemetry, [Moved: Generative AI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/) | Official documentation (relocation notice) | 2026-12-05 |
| Google SRE Workbook, [Alerting on SLOs](https://sre.google/workbook/alerting-on-slos/) and [Implementing SLOs](https://sre.google/workbook/implementing-slos/) | Book chapters (burn-rate alerting) | 2026-12-05 |
| OWASP Gen AI Security Project, [LLM02:2026 Sensitive Information Disclosure](https://genai.owasp.org/llm2026/llm022026-sensitive-information-disclosure/) and [LLM06:2026 Unbounded Consumption](https://genai.owasp.org/llm2026/llm062026-unbounded-consumption/) | Industry guidance | 2026-12-05 |
| L. Zheng et al., [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) (2023) | Paper (judge biases and agreement with humans) | 2026-12-05 |
| S. Es et al., [Ragas: Automated Evaluation of Retrieval Augmented Generation](https://arxiv.org/abs/2309.15217) (2023) | Paper (reference-free faithfulness and relevance scores) | 2026-12-05 |
| C. Huyen, *AI Engineering* (O'Reilly, 2025), chapters on evaluation and monitoring | Book | 2026-12-05 |

## Review notes

- Canonical page for D25-T02. Covered in depth: why LLM systems differ; the GenAI telemetry model
  (Figures 1 and 2); token usage and cost attribution; TTFT, output speed, and end-to-end latency;
  context utilization; retrieval traces; agent, tool, and workflow traces; failure and loop analysis;
  quality signals and feedback (Figure 3); dashboards and SLOs; privacy of prompt logging; sampling.
  Defined only: errors (as the failure classes), model server metrics, drift (linked to MLOps).
- OpenTelemetry checked on 2026-12-05 in `open-telemetry/semantic-conventions-genai` (main branch;
  release v0.1.0 of 2026-11-21): all documents cited are Development; span names `chat {model}`,
  `execute_tool {tool}`, `invoke_agent {agent}`, `invoke_workflow`, `retrieval`; content capture off
  by default with an opt-in and external storage recommended for production; the token-metrics page
  warns against summing usage across span types; `gen_ai.evaluation.result` event parented to the
  judged span. Recheck names before reuse; Lab 23 uses the same names.
- New AtlasMart assumptions: the three SLOs and alert thresholds; p95 TTFT 2 s target; 5% online
  judge sampling (1.67 CU a day); spans per request and 1.5 KB per span; 4 bytes per token; 40% of
  input stored after referencing; 1,000 metric series; 8% feedback rate; 4,000-token budget in the
  mini-lab. Reconcile with the D25-T01 release gate. Mini-lab ran on Python 3.14.7 and 3.9.6.
