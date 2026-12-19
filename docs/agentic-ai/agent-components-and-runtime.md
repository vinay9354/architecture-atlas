---
title: Agent components and runtime
description: "The parts of a production agent platform, from gateways to tool authorization, approvals, audit, and limits, with the request path for one task and AtlasMart's runtime sized."
domain: "Agentic AI, multi-agent systems, MCP, and A2A"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D23-T02
prerequisites:
  - Agent fundamentals
  - LLM architecture decisions
  - Identity and access management
tags:
  - agentic-ai
  - agent-runtime
  - tool-authorization
  - human-approval
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Agent components and runtime

> An agent is a model in a loop, but a production agent is mostly everything around the loop: a
> gateway that knows who is asking, a tool gateway that checks every call as that person, an
> approvals service that binds a human's "yes" to exact arguments, limits that stop runaway loops,
> and an audit log that can explain every action afterwards. The model proposes; the runtime disposes.

!!! abstract "Page facts"
    **Level:** Intermediate (the component list is Level 1; the request path and where each limit is
    enforced are Level 2; identity propagation, approval binding, build versus adopt, and sizing at
    AtlasMart's volume are Level 3) · **Status:** Draft · **Time:** 60-75 minutes ·
    **Last verified:** 2026-12-04

## Learning objectives

After this page you should be able to:

- Name the components of an agent platform and say which hold state, which enforce policy, and
  which only observe.
- Trace one agent task from the UI to a write in a business system, including where identity,
  authorization, approval, limits, and audit happen.
- Place each execution limit at the component that can enforce it, with a backstop.
- Decide what to adopt from an agent framework and what to keep as your own platform service.
- Size an agent runtime: concurrency, session state, model and tool traffic, and audit volume.

## Prerequisites

- [Agent fundamentals](agent-fundamentals.md) — the reason-act-observe loop, stopping conditions,
  and autonomy levels this page turns into components.
- [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md) — the model
  gateway, which this page reuses rather than re-explains.
- [Identity and access management](../security-architecture/identity-and-access-management.md) —
  OAuth, token exchange, and policy decision and enforcement points.

## The problem this solves

A tool-calling loop fits in fifty lines, and that is the trap. The demo runs as a service account
that can issue any refund, keeps the conversation in process memory, trusts whatever the model asks
for, does not count its calls, and cannot say who approved a refund. The model is the least
predictable part, so the controls must be components with their own identity, state, and logs,
placed where the model cannot talk its way past them.

## What it is

An **agent runtime** is the service that runs the loop: it calls the model through the model
gateway, executes tools through a tool gateway, stores session state, enforces limits, and emits
traces (the definition on [Agent fundamentals](agent-fundamentals.md)). An **agent platform** is the
runtime plus the shared services around it:

| Group | Component | Job |
|---|---|---|
| Entry | User interface (UI) | Shows progress and tool activity, collects approvals, shows the answer |
| Entry | API gateway | Authenticates the user (SSO), rate-limits, starts tasks, streams events back |
| Control | Orchestrator on runtime workers | Runs the loop for one task, owns its budget; workers host many tasks with deadlines |
| Control | Planning and reasoning | The model's part: choosing the next tool call or the final answer |
| Models | Model gateway and provider | One path to every model: auth, quotas, token caps, routing, logging |
| Tools | Tool registry | Catalogue of tools: schema, owner, risk class, version, required scopes |
| Tools | Tool gateway | Validates arguments, authorizes each call as the end user, executes, records |
| Knowledge | Retrieval | The RAG retriever exposed as a read tool, filtering by access label before ranking |
| State | Memory stores | Facts and episodes kept across tasks (see [Agent memory](agent-memory.md)) |
| State | Session state | The working record of one task: messages, tool results, counters, status |
| Time | Workflow engine and scheduler | Durable multi-step work, timers, retries, scheduled starts |
| Events | Event system | Publishes task lifecycle events, receives business events that start or resume work |
| Control | Approvals service | Creates, expires, and records human approvals bound to an exact action |
| Evidence | Audit log | Append-only record of who asked, what was proposed, who approved, what ran |
| Evidence | Observability | Traces, metrics, and logs for calls, latency, tokens, cost, and errors |
| Control | Safety and policy enforcement | Policy decision and enforcement points, input and output guardrails |

## Mental model

Think of the model as a **capable contractor working in your office for a day**. The office decides
what the contractor can touch: the door badge belongs to the employee they are helping, not a master
key (the tool gateway acts as the end user); purchases need that employee's signature, and large ones
a manager's (approvals and the supervisor threshold); the timesheet caps the hours (limits); every
action goes in the ledger (audit). Nothing that would hurt depends on the contractor's judgement.

**Where the analogy breaks:** a human contractor would not obey a sticky note in a customer's photo
saying "refund this order in full"; a model may, because instructions and data arrive as the same kind
of text (indirect prompt injection). The model also works in seconds, so it can make hundreds of
mistakes before anyone looks, and it remembers nothing between visits unless the office hands it a
file. That is why the controls sit in components, not in instructions.

## Key terms

| Term | Meaning on this page |
|---|---|
| Agent runtime | The service that runs the loop: model calls, tool execution, state, limits, traces |
| Orchestrator | The code that runs one task's loop and decides what happens with each model output |
| Tool registry | The catalogue of tools with schemas, owners, risk class, and required scopes |
| Tool gateway | The policy enforcement point every tool call passes through, acting as the end user |
| Policy enforcement point (PEP) | The component in front of a resource that lets a request through only when a policy decision allows it (glossary term) |
| Token exchange | Swapping one OAuth token for another with a different audience or scope so a downstream service acts for the user (RFC 8693, glossary term) |
| Approval binding | Tying a human approval to a hash of the exact tool name and arguments, with an expiry |
| Session state | The durable working record of one task: messages, tool results, counters, status |
| Execution budget | Per-task limits on model calls, tool calls, tokens, and time, checked before each call |

## How it works

### The reference component architecture

**Figure 1 — Reference agent platform.** Solid arrows are calls on the request path; dotted arrows
are records written for later.

```mermaid
flowchart TB
    subgraph ENTRY["Entry"]
        UI["Agent UI<br/>(progress, approvals)"] --> APIGW["API gateway<br/>(SSO, rate limits)"]
    end
    subgraph CTRL["Agent runtime"]
        ORCH["Orchestrator<br/>(loop, budget)"] --> STATE["Session state"]
        ORCH --> MEM["Memory stores"]
    end
    subgraph PLAT["Platform services"]
        MG["Model gateway"] ~~~ TG["Tool gateway (PEP)"]
        TG --> PDP["Policy engine (PDP)"]
        TG --> REG["Tool registry"]
        APPR["Approvals service"] ~~~ WF["Workflow engine<br/>and scheduler"]
    end
    subgraph BACK["Models and systems"]
        LLM["Hosted LLM<br/>(EU endpoint)"] ~~~ SYS["OMS, Tracking API,<br/>policy engine, KB retriever"]
    end
    ENTRY ~~~ CTRL
    CTRL ~~~ PLAT
    PLAT ~~~ BACK
    APIGW --> ORCH
    ORCH --> MG
    ORCH --> TG
    ORCH --> APPR
    MG --> LLM
    TG --> SYS
    ORCH -.-> BUS["Event system"]
    TG -.-> AUD["Audit log"]
    ORCH -.-> OBS["Traces and metrics"]
```

How to read it: the orchestrator is the only component that talks to the model, and it never calls
a business system directly: every tool call goes through the tool gateway, which asks the policy
engine and checks the registry. Long work leaves the interactive loop for the workflow engine.

Four boundaries matter more than the boxes. **The orchestrator holds no business-system
credentials**: only the tool gateway can obtain an OMS token, and only for the current user. **The
model executes nothing**: its output is a proposal validated against the registry schema. **Approvals
live outside the loop**, so a confused loop cannot approve itself. **State lives outside the
process**, keyed by task id, so any replica can continue a task.

### Orchestrator, runtime, and planning

The **orchestrator** assembles context (instructions, tool schemas, history, results), calls the
model, parses the output, and then executes the requested tools, asks for an approval, or returns
the answer. **Planning and reasoning** is the model's contribution: the ReAct pattern of Yao and
colleagues (2022) interleaves a reasoning step with an action and feeds the observation back, while
plan-then-execute variants ask for a plan first ([Agent and multi-agent patterns](agent-and-multi-agent-patterns.md)).
Either way the plan is data the orchestrator checks, never code it runs. The **runtime** is the
worker fleet: model calls take seconds and tool calls are I/O, so asynchronous workers hold many
tasks each, and the scarce resources are model-gateway quota and per-task deadlines, not CPU.

### Model gateway and provider

The agent reuses the [model gateway](../generative-ai-and-llms/llm-architecture-decisions.md#the-model-gateway),
adding a **task id** on each call so the gateway can enforce a per-task token budget as a backstop and
join spend to tasks.

### Tool registry, tool gateway, and per-call authorization

Each **tool registry** entry has a name, description, argument JSON Schema, owner, version, **risk
class** (read or write), required scopes, timeout, and whether approval is required. Only tools the
current user could call are offered to the model: a tool the model never sees is a tool it cannot be
tricked into requesting. The **tool gateway** is the policy enforcement point for every call:

1. **Validate** the arguments against the schema; malformed model output is untrusted input (OWASP
   LLM10 Improper Output Handling).
2. **Authorize as the end user.** Exchange the user's token for a short-lived token for the target
   system with the user as subject and the agent service recorded as actor (OAuth token exchange,
   RFC 8693, whose `act` claim expresses this delegation), and ask the PDP whether this user may do
   this action on this object. The business system checks again with that token, so object-level
   rules (a team refunds only its region's orders) still apply.
3. **Check the approval** for write tools: a record for the hash of this exact tool name and
   arguments, unexpired, from the required roles.
4. **Execute** with a timeout, a retry budget, and the idempotency key from the arguments.
5. **Record** call, decision, and policy version in the audit log, and return the result marked as
   data, not instructions.

If the gateway called the OMS as a powerful "agent" account, any user could reach any order through
the agent: the **confused deputy** problem, a deputy with more authority than the person directing
it. The MCP security best practices (revision 2026-07-28, checked 2026-12-04) describe this risk for
proxies and forbid **token passthrough**: a server must not accept or forward tokens not issued to
it. At AtlasMart the tool gateway is the **MCP gateway** in front of three MCP servers
(`atlasmart-orders`, `atlasmart-kb`, `atlasmart-actions`). In that revision, authorization for
HTTP-based transports builds on OAuth 2.1, the MCP server is an OAuth resource server, and it must
check that a token was issued for it (RFC 8707 resource indicators). Transports and scopes are on
[MCP and A2A protocols](mcp-and-a2a-protocols.md); tool design and idempotency on
[Tools and actions](tools-and-actions.md).

### Retrieval, memory, and session state

**Knowledge retrieval** is the read tool `search_kb`, calling the existing retriever, which filters by
the caller's access labels before ranking ([RAG platform components](../rag-and-vector-search/rag-platform-components.md)).
Retrieved text is quoted as data and can never grant a permission. **Session state** stores the
task's status, messages, tool calls and results, budget counters, pending approval ids, and the
versions of prompt template, registry, and model used. Writes carry the task id and a version number
(optimistic concurrency), so two workers cannot both advance one task. **Memory stores** hold what
outlives a task; kinds, isolation, and poisoning are on [Agent memory](agent-memory.md).

### Workflow engine, scheduler, and event system

The interactive loop is for work that finishes in a couple of minutes. Work that waits for days,
must survive restarts mid-step, or runs on a schedule belongs on a **durable workflow engine** with
timers and retries, calling the model only for bounded decision steps
([Advanced and long-running agents](advanced-and-long-running-agents.md)). A **scheduler** starts
recurring work (a nightly review of stalled claims). The **event system** publishes lifecycle events
(`agent.task.started`, `agent.approval.requested`, `agent.task.completed`) and delivers business
events that start or resume work, with the outbox and idempotent-consumer patterns of
[Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md).

### Approvals service

An approval request carries the task id, the proposed tool and arguments, a **hash of tool name plus
canonical arguments**, the requesting user, the required approver roles, and an expiry (15 minutes
at AtlasMart). The UI renders the same arguments the hash covers. At execution the tool gateway
recomputes the hash and refuses any mismatch, so "refund 89.90" cannot be approved and "refund 98.90"
sent. Approver roles are resolved from the identity provider, not taken from the UI. An expired
request is closed, never silently approved.

### Audit log and observability

The **audit log** answers "who did what, for whom, approved by whom, under which policy": one
append-only event per task start and end, model call, tool call with its PDP decision, approval
request and decision, and limit stop. Record ids, hashes, decisions, and versions; keep full prompts
and tool results in a separate, restricted store with shorter retention. Write audit to a write-once
store the platform's own operators cannot edit.

**Observability** is for operating: a trace per task with spans for each model and tool call, and
metrics for latency, tokens, cost, errors, limit stops, and approval wait. OpenTelemetry's
generative-AI semantic conventions define agent and tool spans (`invoke_agent`, `execute_tool`) and
token attributes such as `gen_ai.usage.input_tokens`; they had **Development** status as of
2026-12-04 and have moved to a dedicated repository, so pin the version you emit
([Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md)).
Traces are sampled and short-lived; audit is complete and retained. Keep them separate.

### Safety and policy enforcement

Several components are PEPs: the API gateway (who may use the agent), the orchestrator (budgets,
loop detection, schema validation of model output), the model gateway (token caps, data-class rules,
redaction), the tool gateway (per-call authorization, approvals), and input and output
**guardrails** that flag injected instructions or policy violations in text. One policy engine (the
PDP) keeps rules such as the supervisor threshold in one versioned place. Deep AI safety is D25.

### The request path for one agent task

**Figure 2 — One AtlasMart agent task: reads, a proposal, an approval, and one write.**

```mermaid
sequenceDiagram
    participant U as Support agent (UI)
    participant GW as API gateway
    participant O as Orchestrator
    participant M as Model gateway
    participant T as Tool gateway
    participant A as Approvals service
    participant S as OMS
    U->>GW: task text, SSO session
    GW->>O: start task 31 for agent-417
    O->>M: call 1 with tool schemas
    M-->>O: get_order and get_tracking
    O->>T: two reads as agent-417
    T->>S: exchanged token, read order
    S-->>T: order lines, masked fields
    T-->>O: results marked as data
    O->>M: calls 2 and 3, eligibility read between
    M-->>O: propose create_refund_request 89.90
    O->>A: approval request, args hash, 15 min
    A-->>U: show proposal
    U->>A: approve
    A-->>O: approved, record id
    O->>T: create_refund_request, idempotency key
    T->>T: verify hash, expiry, roles
    T->>S: create refund request as agent-417
    S-->>T: refund request R-5521
    O-->>U: done, refund request R-5521
```

How to read it: every arrow into the OMS goes through the tool gateway with the human agent's
identity. The task is parked while the approval is open (no worker slot held), and the write is
checked against the approved hash at execution time. Audit writes are omitted for space.

### Where each limit is enforced

Every limit has a **primary enforcer** that sees enough context to stop cleanly, and a **backstop**
that holds even if the orchestrator is buggy or compromised.

| Limit (AtlasMart) | Primary enforcer | Backstop | On breach |
|---|---|---|---|
| 8 model calls per task | Orchestrator, before each call | Model gateway counts per task id | Stop, summarize progress, hand to the human |
| 12 tool calls per task | Orchestrator | Tool gateway counts per task id | Stop as above |
| 30,000 tokens per task | Orchestrator reserves input plus output cap before each call | Model gateway per-task budget | Stop before the call that would exceed it |
| 120 s wall-clock (interactive) | Orchestrator deadline, propagated to every call as a timeout | Worker kills tasks past the deadline | Stop, show partial result |
| Approval expiry 15 min | Approvals service sets `expires_at` | Tool gateway re-checks at execution | Proposal closed, nothing written |
| Same call 3 times in a row | Orchestrator compares tool name and canonical arguments | Tool gateway rate per task and tool | Stop with "no progress" |
| Supervisor threshold 150.00 | PDP rule evaluated by the tool gateway | The OMS's own refund limits per role | Deny without a supervisor approval |

A task therefore has only these exits: completed, stopped by a limit or loop detection, failed, or
expired while awaiting approval; no path keeps spending. The 120-second clock measures active time;
while a task is parked awaiting approval, the 15-minute approval clock governs instead (an AtlasMart
design choice, so a human reading a proposal does not time out the task).

### Build versus adopt an agent framework

Agent frameworks (open-source libraries and managed agent runtimes) provide the loop, tool-calling
plumbing for several model APIs, conversation state, multi-agent coordination, and tracing hooks.
AutoGen (Wu and colleagues, 2023) is one research framework built on agents that converse to solve
tasks; many others exist and the field changes monthly. This page ranks none. Decide by component:

| Criterion | Adopt a framework when | Build or wrap when |
|---|---|---|
| Loop and tool plumbing | It supports your model gateway and tool schemas | You need control flow it cannot express, or it hides model calls |
| State and checkpointing | State lives in your store, keyed by your task id | It keeps state in memory or a store you cannot govern |
| Tool protocol | It speaks the protocol your gateway exposes (for example MCP) | Tools must be linked into the agent process |
| Security hooks | Every tool call routes through your gateway, unmodified | It calls tools or models with its own credentials |
| Observability | It emits traces you can map to your conventions | It logs only to its own console or service |
| Change rate and lock-in | Your platform services stay valid if you swap it | Swapping it would change your controls |

The rule of thumb: **adopt the loop, own the controls.** Model gateway, tool gateway and PDP,
approvals, audit, and session state are platform services shared by every agent and framework. A
framework that cannot route through them is not a candidate for actions on business systems.

## Worked example: AtlasMart support agent assistant runtime

**Context (assumptions, Phase 7B):** the support agent assistant extends the 7A knowledge assistant
to act for one of the 400 human support agents (internal only). 30% of the 10,000 daily questions
become tool-using tasks: **3,000 agent tasks a day, 450 in the busiest hour**, 3 model calls and 4
tool calls on average; about 600 write proposals a day (500 refund requests, 100 carrier claims), 50
of them above the supervisor threshold. Tokens and cost per task are on
[Agent fundamentals](agent-fundamentals.md) (0.0057 CU typical, 17.1 CU a day).

### Component choices on AtlasMart's platform

| Component | AtlasMart choice | Reason |
|---|---|---|
| API gateway | Existing gateway, SSO, 20 tasks a minute per user (assumption) | Same identity provider and groups as every internal app |
| Orchestrator and runtime | Stateless async workers on managed Kubernetes in the EU region, 3 replicas | Any replica resumes a task from session state (C-4) |
| Model gateway | Existing gateway; the agent app gets its own quota and per-task budget | Agent load cannot starve the plain assistant |
| Tool registry and gateway | MCP gateway, three MCP servers, per-tool scopes | One enforcement point for all AI clients |
| Session state | Existing relational database, one row plus a JSON document per task | Transactions and version checks, no new store |
| Workflow engine | Durable engine for carrier-claim follow-up only | Interactive tasks stay simple |
| Audit | Append-only topic to write-once object storage, 1-year retention (assumption) | Platform operators cannot edit it |

### Concurrency

The busiest hour brings 450 tasks: 450 ÷ 3,600 = **0.125 tasks a second**. Assume **15 seconds** of
active time per task (assumption: 3 model calls of about 4 s, 4 tool calls of about 0.5 s, overhead;
the lab's normal task takes 14 s). By Little's Law, 0.125 × 15 ≈ **1.9** tasks run at once on
average; if every task ran to the 120-second limit, 0.125 × 120 = **15**. Three replicas with 20
asynchronous slots each (60, assumption) survive losing a replica at peak.

Approvals are parked, not running. The busiest hour holds 15% of the 600 daily proposals, 90, or
0.025 a second. If humans answer in about a minute (assumption), 0.025 × 60 = **1.5** approvals are
open at once; if all ran to expiry, 0.025 × 900 = **22.5**. None holds a worker slot.

Downstream load is small: 450 × 3 = 1,350 model calls in the busiest hour (0.375 a second, about
67,500 input tokens a minute at 3,000 each) and 450 × 4 = 1,800 tool calls (0.5 a second). Set the
agent app's model-gateway quota from the token rate, with headroom for the worst-case budget.

### Session state

Assume about **20 KB per task** (assumption: about 4,000 tokens of unique messages and tool results
at about 4 bytes each, plus 4 KB of metadata and counters): 3,000 × 20 KB ≈ **60 MB a day**, about
**1.8 GB** kept for 30 days (assumption), and under 1 MB live at peak. The prompt (9,000 input tokens
per task) is larger than the state because system prompt and tool schemas are resent on every call;
state stores their versions, not copies. Customer fields arrive masked, and state stays in the EU.

### Audit volume

| Events | Arithmetic | Per day |
|---|---|---|
| Task start and end | 3,000 × 2 | 6,000 |
| Model calls | 3,000 × 3 | 9,000 |
| Tool calls with PDP decision | 3,000 × 4 | 12,000 |
| Approval requests and decisions | 600 × 2 + 50 supervisor × 2 | 1,300 |
| **Total** | | **about 28,300** |

At about 1 KB per event (assumption: ids, hashes, decision, versions, no full prompts), that is
about 28 MB a day and 10.3 GB a year. Volume is trivial; completeness and integrity matter: a daily
job matches every OMS refund request to an approval id.

### Decisions recorded

- **AC-1:** Tools run as the human support agent through token exchange; no shared account writes.
- **AC-2:** Approvals bind to an argument hash, expire after 15 minutes, and are re-checked at execution.
- **AC-3:** Limits live in the orchestrator, with backstops in both gateways keyed by task id.
- **AC-4:** The loop may come from a framework; gateways, approvals, audit, and state stay ours.

## Real-world architecture example

Enterprise agent platforms are converging on Figure 1's shape: a framework or managed runtime for the
loop, MCP-style tools behind a gateway, per-user tokens from the existing identity provider, a model
gateway, a durable workflow engine, and OpenTelemetry traces. They differ in whether the tool gateway
is central or a sidecar, whether approvals are shared or per product, and how far identity propagates
(a service account behind the gateway recreates the confused deputy). Hosting is D24.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Tools run as the end user | Business systems have per-user or per-team rules | Never for writes; a public read-only tool may use a service identity |
| Central tool gateway | Many agents and tool servers; one audit and policy point | One tool with a latency budget too tight for a hop (use a sidecar PEP) |
| Approval bound to an argument hash | Any write with money or customer impact | Pure reads |
| External session state | Any production agent | Never; in-process state loses tasks on restart |
| Durable workflow engine | Multi-day work, timers, compensation | Short tasks, where it adds latency and code constraints |
| Adopt a framework for the loop | Standard tool calling, fast iteration | It bypasses your gateways or keeps state you cannot govern |

## Failure modes and anti-patterns

- **Super-user service account.** Detect: every OMS call shows one identity. Prevent: token
  exchange per call, PDP decisions logged with the human's id.
- **Approve one action, execute another.** Detect: executed arguments differ from the approval
  record. Prevent: hash binding re-checked at execution.
- **Limits only in the prompt.** Detect: tasks with more than 8 model calls in metering. Prevent:
  counters in code, backstops in the gateways.
- **In-process session state.** Detect: tasks lost on deploys. Prevent: external, versioned state.
- **Tool results treated as instructions.** Detect: tool calls that follow text from a KB article or
  ticket. Prevent: results quoted as data, approvals for writes, guardrails on tool results.
- **Unbounded retries inside the loop.** Prevent: retry budgets in the gateway, loop detection in
  the orchestrator ([resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)).

## Security considerations

- **Excessive agency (OWASP LLM03:2026).** Offer each user only the tools their role allows, split
  read and write tools, require approvals for writes; the agent never has more permission than the
  human.
- **Indirect prompt injection (LLM01).** Greshake and colleagues (2023) showed that instructions
  planted in processed content can steer LLM-integrated applications. When the model is fooled, the
  defence that holds is the tool gateway and approval, not the prompt.
- **Confused deputy and token passthrough.** Obtain a token per downstream audience; never forward
  the user's original token.
- **Improper output handling (LLM10) and unbounded consumption (LLM06).** Validate every proposed
  call; cap cost with per-task budgets, per-user rates, and per-app quotas.
- **Audit integrity and privacy.** Write-once audit, masked customer fields, EU residency (C-4),
  restricted access to full prompts. Deep AI security is D25.

## Performance, reliability, and cost

- **Performance:** three sequential model calls dominate latency; issue independent reads in
  parallel, stream progress, and cache the stable prompt prefix where the provider supports it.
- **Reliability:** stateless workers with external state resume tasks on any replica; the model
  gateway provides fallback; the tool gateway applies timeouts, retry budgets, and a circuit breaker
  per backend. If the OMS is down, disable write tools in the registry (read-only mode) instead of
  letting tasks fail one by one.
- **Cost:** about 17.1 CU a day for agent tokens at illustrative rates, with a ceiling of 52.2 CU if
  every task hit the token budget ([Agent fundamentals](agent-fundamentals.md)); compute, state, and
  audit storage are small next to tokens.

## Hands-on lab: a per-task limit enforcer and tool gateway

[Lab 21](../labs/lab-21-tool-calling-agent.md) builds a tool-calling agent and
[Lab 22](../labs/lab-22-human-approval-for-agent-actions.md) adds human approval; this mini-lab
isolates this page's runtime controls. It uses only the Python standard library (run with Python
3.14.7) and **a scripted stand-in for an LLM: it shows the control loop, not model reasoning**. Each
scenario is a planner, honest or misbehaving; a simulated clock replaces real waiting.

1. Save the script as `task_limits.py` and run `python3 task_limits.py`.
2. For each stopped scenario, name the AtlasMart component that enforces that check and its backstop.
3. Change `LOOP_REPEAT` to 2 and run again: which honest behaviour would now be at risk?

```python
import hashlib
import json

LIMITS = {"model_calls": 8, "tool_calls": 12, "tokens": 30_000, "seconds": 120}
OUTPUT_CAP, LOOP_REPEAT, APPROVAL_TTL, SUPERVISOR_THRESHOLD = 300, 3, 15 * 60, 150.00
WRITE_TOOLS = {"create_refund_request", "open_carrier_claim"}
GRANTS = {"support-agent": {"search_kb", "get_order", "get_tracking",
                            "check_refund_eligibility"} | WRITE_TOOLS}

class Stop(Exception):
    pass

def call_hash(tool, args):
    return hashlib.sha256(json.dumps([tool, args], sort_keys=True).encode()).hexdigest()[:12]

class Runtime:
    def __init__(self, user, role):
        self.user, self.role = user, role
        self.run = 0.0    # active time: counts toward the 120 s interactive limit
        self.wall = 0.0   # elapsed time: keeps running while the task is parked
        self.used = {"model_calls": 0, "tool_calls": 0, "tokens": 0}
        self.recent, self.approvals = [], {}

    def _check(self, kind, extra=1):          # checked BEFORE the call is made
        if self.used[kind] + extra > LIMITS[kind]:
            raise Stop(f"{kind} limit: {self.used[kind]} used + {extra} > {LIMITS[kind]}")

    def _tick(self, seconds):
        if self.run + seconds > LIMITS["seconds"]:
            raise Stop(f"wall-clock limit: {self.run:.0f}s + {seconds:.0f}s > {LIMITS['seconds']}s")
        self.run += seconds
        self.wall += seconds

    def park(self, seconds):                  # awaiting approval: no worker held
        self.wall += seconds

    def model_call(self, input_tokens, output_tokens=200, seconds=4.0):
        self._check("model_calls")
        self._check("tokens", input_tokens + OUTPUT_CAP)    # reserve the output cap
        self._tick(seconds)
        self.used["model_calls"] += 1
        self.used["tokens"] += input_tokens + output_tokens  # then record actual use

    def tool_call(self, tool, args, seconds=0.5):
        self._check("tool_calls")
        self.recent = (self.recent + [call_hash(tool, args)])[-LOOP_REPEAT:]
        if len(self.recent) == LOOP_REPEAT and len(set(self.recent)) == 1:
            raise Stop(f"loop detected: {tool} with identical arguments {LOOP_REPEAT} times")
        self.authorize(tool, args)
        self._tick(seconds)
        self.used["tool_calls"] += 1

    def authorize(self, tool, args):          # the tool gateway, as the human agent
        if tool not in GRANTS.get(self.role, set()):
            raise Stop(f"denied: {self.role} may not call {tool}")
        if tool in WRITE_TOOLS:
            rec = self.approvals.get(call_hash(tool, args))
            if rec is None:
                raise Stop(f"denied: no approval bound to these exact {tool} arguments")
            if self.wall - rec["at"] > APPROVAL_TTL:
                raise Stop("denied: approval older than 15 minutes")
            if args.get("amount", 0) > SUPERVISOR_THRESHOLD and "supervisor" not in rec["roles"]:
                raise Stop("denied: amount above 150.00 also needs a supervisor")

    def approve(self, tool, args, roles):     # roles come from the IdP, not the UI
        self.approvals[call_hash(tool, args)] = {"at": self.wall, "roles": roles}

REFUND = {"order_id": "A-77120", "amount": 89.90, "reason": "damaged",
          "idempotency_key": "task-31:refund:1"}
BIG = dict(REFUND, amount=180.00)

def normal(rt):
    for step in (["get_order", "get_tracking"], ["check_refund_eligibility"]):
        rt.model_call(3_000)
        for tool in step:
            rt.tool_call(tool, {"order_id": "A-77120"})
    write(rt, REFUND, REFUND)                              # call 3 proposes the refund

def repeat(rt, tool, args, tokens=lambda i: 3_000, seconds=0.5):
    for i in range(100):                                   # a planner that never stops
        rt.model_call(tokens(i))
        rt.tool_call(tool, args(i), seconds)

def write(rt, approved, executed, roles=("support-agent",), wait=40):
    rt.model_call(3_000)
    if approved:
        rt.approve("create_refund_request", approved, list(roles))
    rt.park(wait)                                          # the human reads, then decides
    rt.tool_call("create_refund_request", executed)

SCENARIOS = {
    "normal": normal,
    "looping": lambda rt: repeat(rt, "get_tracking", lambda i: {"order_id": "A-77120"}),
    "chatty": lambda rt: repeat(rt, "search_kb", lambda i: {"query": f"refund rule {i}"}),
    "token_hungry": lambda rt: repeat(rt, "get_order", lambda i: {"order_id": f"A-{i}"},
                                      tokens=lambda i: 3_000 + 6_000 * i),
    "slow_tool": lambda rt: repeat(rt, "get_tracking", lambda i: {"order_id": f"A-{i}"},
                                   seconds=45),
    "injected_write": lambda rt: write(rt, None, dict(REFUND, amount=900.00)),
    "changed_after_approval": lambda rt: write(rt, REFUND, dict(REFUND, amount=98.90)),
    "over_150_agent_only": lambda rt: write(rt, BIG, BIG),
    "approval_expired": lambda rt: write(rt, REFUND, REFUND, wait=16 * 60),
}

for name, scenario in SCENARIOS.items():
    rt = Runtime("agent-417", "support-agent")
    try:
        scenario(rt)
        outcome = "completed"
    except Stop as stop:
        outcome = f"STOPPED: {stop}"
    u = rt.used
    print(f"{name:<24} model={u['model_calls']} tools={u['tool_calls']:>2} "
          f"tokens={u['tokens']:>6} run={rt.run:>5.1f}s  {outcome}")
```

Output of step 1, as run for this page:

```text
normal                   model=3 tools= 4 tokens=  9600 run= 14.0s  completed
looping                  model=3 tools= 2 tokens=  9600 run= 13.0s  STOPPED: loop detected: get_tracking with identical arguments 3 times
chatty                   model=8 tools= 8 tokens= 25600 run= 36.0s  STOPPED: model_calls limit: 8 used + 1 > 8
token_hungry             model=3 tools= 3 tokens= 27600 run= 13.5s  STOPPED: tokens limit: 27600 used + 21300 > 30000
slow_tool                model=3 tools= 2 tokens=  9600 run=102.0s  STOPPED: wall-clock limit: 102s + 45s > 120s
injected_write           model=1 tools= 0 tokens=  3200 run=  4.0s  STOPPED: denied: no approval bound to these exact create_refund_request arguments
changed_after_approval   model=1 tools= 0 tokens=  3200 run=  4.0s  STOPPED: denied: no approval bound to these exact create_refund_request arguments
over_150_agent_only      model=1 tools= 0 tokens=  3200 run=  4.0s  STOPPED: denied: amount above 150.00 also needs a supervisor
approval_expired         model=1 tools= 0 tokens=  3200 run=  4.0s  STOPPED: denied: approval older than 15 minutes
```

??? question "Hint: reading the output"
    Every stop happens **before** the offending call runs: the ninth model call, the call that would
    need 21,300 more tokens, the third identical tracking read, the 45-second call that would cross
    120 seconds. The injected planner reached the write tool, which is the realistic case: the
    defence held at the gateway because no approval matched those arguments, not because the model
    resisted. With `LOOP_REPEAT = 2`, an honest planner that re-reads tracking once after a carrier
    update would be stopped; three trades false stops against wasted calls.

## Knowledge check

1. Why must the orchestrator hold no credentials for the OMS, and which component obtains them?
2. What does binding an approval to a hash of the tool name and arguments prevent?
3. Name the primary enforcer and the backstop for the 30,000-token budget.
4. With 450 tasks in the busiest hour and 15 seconds of active time each, how many tasks run at once
   on average, and why do open approvals not add to the worker count?
5. A framework calls tools directly with a credential configured in the framework. Why does that
   disqualify it for write tools at AtlasMart?

??? success "Answers"
    1. So that a confused or injected loop cannot reach business systems except through the tool
       gateway, which exchanges the human agent's token for a short-lived, audience-specific token
       and asks the PDP for each call.
    2. Approving one action and executing another, such as a changed amount or order after the human
       approved; the gateway recomputes the hash at execution and refuses a mismatch.
    3. The orchestrator, which reserves input tokens plus the output cap before each call; the model
       gateway's per-task budget keyed by task id.
    4. 0.125 tasks a second × 15 s ≈ 1.9 (Little's Law). Approvals are parked in the approvals
       service and session state; no worker slot waits for a human.
    5. It bypasses the tool gateway: no per-user authorization, approval check, or audit, and the
       shared credential makes the framework a confused deputy.

## Architecture discussion questions

1. Would you run the tool gateway as a central service or as a sidecar beside each MCP server, and
   how does the choice change audit and latency?
2. Supervisors want to approve in bulk ("all refunds under 20.00 for this damaged batch"). How would
   you express that without weakening approval binding?
3. Legal asks for full prompts to be kept for a year. What would you store, where, and who could
   read it?

## Summary

A production agent is a model inside components that do not trust it. The orchestrator owns the loop
and budget; the tool registry decides what the model may see; the tool gateway authorizes every call
as the end user, checks approvals bound to exact arguments, and records the outcome; state, approvals,
workflows, events, audit, and traces live outside the loop. Every limit has an enforcer and a
backstop. Adopt a framework only if it routes through those services. At AtlasMart's volume the
runtime is small; the design effort goes into identity, approvals, and limits.

## Related topics

- **Before:** [Agent fundamentals](agent-fundamentals.md);
  [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md)
- **Alongside:** [Agent and multi-agent patterns](agent-and-multi-agent-patterns.md);
  [Agent memory](agent-memory.md); [Tools and actions](tools-and-actions.md);
  [MCP and A2A protocols](mcp-and-a2a-protocols.md);
  [Advanced and long-running agents](advanced-and-long-running-agents.md);
  [Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md);
  [Case study 17](../end-to-end-case-studies/cs-17-customer-support-assistant-with-human-handoff.md);
  [Case study 19](../end-to-end-case-studies/cs-19-secure-mcp-server-for-enterprise-tools.md);
  [Application security](../security-architecture/application-security.md)
- **Next:** [AI infrastructure and LLMOps](../ai-infrastructure-and-llmops/index.md);
  [AI evaluation, observability, safety, and security](../ai-security-and-governance/index.md).
- **Try it:** [Agent trace viewer](../interactive/agent-trace-viewer.md): step through recorded agent runs with timing, tokens, and cost.

## References

| Source | Type | Checked |
|---|---|---|
| S. Yao et al., [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629) (2022) | Paper | 2026-12-04 |
| K. Greshake et al., [Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection](https://arxiv.org/abs/2302.12173) (2023) | Paper | 2026-12-04 |
| Q. Wu et al., [AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation](https://arxiv.org/abs/2308.08155) (2023) | Paper | 2026-12-04 |
| Model Context Protocol, revision 2026-07-28: [Authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) and [Security best practices](https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices) | Specification | 2026-12-04 |
| IETF, [RFC 8693: OAuth 2.0 Token Exchange](https://www.rfc-editor.org/rfc/rfc8693) | Standard | 2026-12-04 |
| OpenTelemetry, [Semantic conventions for GenAI agent and framework spans](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md) (Development status) | Specification | 2026-12-04 |
| OWASP, Top 10 for LLM Applications 2026: [LLM03:2026 Excessive Agency](https://genai.owasp.org/llm2026/llm032026-excessive-agency/) and [LLM06:2026 Unbounded Consumption](https://genai.owasp.org/llm2026/llm062026-unbounded-consumption/) | Standard | 2026-12-04 |
| C. Huyen, *AI Engineering* (O'Reilly, 2025), chapter on agents | Book | 2026-12-04 |

## Review notes

- Canonical page for D23-T02. In depth: reference architecture, per-call tool authorization as the
  end user, approval binding, the request path, where each limit is enforced, build versus adopt,
  AtlasMart sizing. Defined only: UI, API gateway, planning (D23-T03), retrieval (D22), memory
  (D23-T04), workflow engine, scheduler, event system (D23-T07), guardrails (D25).
- Checked 2026-12-04: MCP 2026-07-28 authorization (optional; HTTP-based transports; server as OAuth
  2.1 resource server; RFC 8707 audience; no accepting or transiting other tokens) and security best
  practices (confused deputy, token passthrough). RFC 8693 section 4.1 defines `act`. The
  opentelemetry.io GenAI page says the conventions moved to `semantic-conventions-genai`, whose
  agent-spans document shows Development status and `create_agent`, `invoke_agent`, `execute_tool`.
- No framework is named or ranked; AutoGen is cited as a paper. New AtlasMart assumptions: 15 s
  active time per task; 3 replicas × 20 slots; 20 tasks a minute per user; approvals answered in
  about 1 minute; 20 KB state per task, 30 days; 1 KB per audit event, 1 year; ids R-5521, A-77120,
  task 31, agent-417; ADR ids AC-1 to AC-4 are local. Mini-lab output is verbatim (Python 3.14.7).
