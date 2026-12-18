---
title: Agent fundamentals
description: "What makes an AI agent different from a chatbot, an assistant, or a fixed workflow: the reason-act-observe loop, autonomy levels, stopping conditions, governance, and lifecycle."
domain: "Agentic AI, multi-agent systems, MCP, and A2A"
level: Intermediate
status: Draft
estimated_time: "45-60 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D23-T01
prerequisites:
  - LLM fundamentals
  - Prompt and context engineering
  - RAG fundamentals
tags:
  - agentic-ai
  - agents
  - autonomy
  - llm-architecture
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Agent fundamentals

> An AI agent is a program in which a language model repeatedly decides the next step toward a goal,
> calls tools to act, reads what happened, and decides again until it finishes or a limit stops it.
> That loop lets software handle tasks whose steps are not known in advance, and it is also why an
> agent needs limits, permissions, approvals, and monitoring that a chatbot never did.

!!! abstract "Page facts"
    **Level:** Intermediate (the definitions and the loop are Level 1; choosing between a chatbot,
    an assistant, a workflow, and an agent is Level 2; autonomy levels, governance attach points, and
    lifecycle at AtlasMart's scale are Level 3) · **Status:** Draft · **Time:** 45-60 minutes ·
    **Last verified:** 2026-12-04

## Learning objectives

After this page you should be able to:

- Tell an agent apart from a chatbot, an assistant, and a deterministic workflow, and choose the
  simplest one that meets a requirement.
- Explain the reason-act-observe loop and the state, context, memory, tools, and runtime it needs.
- Place a use case on an autonomy scale from suggestion-only to bounded autonomous, and set goals
  and stopping conditions that keep the loop finite.
- Say where governance and monitoring attach to an agent and walk through an agent's lifecycle from
  design to retirement.

## Prerequisites

- [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md) — tokens, context windows, and
  why the same prompt can produce different outputs.
- [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md) —
  tool calling, prompt chaining, and prompt injection.
- [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md) — the AtlasMart support assistant
  this page turns into an agent.

## The problem this solves

A retrieval-augmented assistant answers *questions*: "what is the refund policy for damaged
parcels?" Support agents also have *tasks*: "this customer's parcel arrived damaged, sort it out".
That task needs live facts (the order, the tracking history, the refund rules for this order) and an
action (a refund request), and the steps depend on what each lookup returns. A fixed pipeline cannot
anticipate every branch, and a single model call cannot see systems it has no access to. Before
agents, the human did the glue work: copy the order number into three tools, read each result,
decide, and type the request. An agent moves that glue into software, with the human still deciding
on anything that changes the world.

## What it is

An **agent** is a system in which a language model directs its own process: it chooses which tool to
call next, with which arguments, reads the result, and repeats until the goal is met or a limit is
hit. Anthropic's engineering guidance draws the line that this page uses: **workflows** orchestrate
models and tools through code paths written in advance, while **agents** let the model decide the
path at run time. Both count as "agentic systems"; the difference is who owns the control flow.

Four kinds of system are easy to confuse:

| System | Who decides the steps | Can act on other systems | Typical example |
|---|---|---|---|
| Chatbot | Scripted dialogue or one model call per turn | No | A website FAQ bot |
| Assistant | One model call (often with retrieval) per request; the human decides what to do with the answer | No, or read-only lookups the code chose | AtlasMart's 7A support knowledge assistant |
| Deterministic workflow | Code: a fixed sequence or state machine, possibly with model calls as steps | Yes, through the steps the code defines | Classify a ticket, then route it to a queue |
| Agent | The model, in a loop, within limits set by code | Yes, through tools it selects | Investigate an order and propose a refund |

**Agentic versus traditional generative AI.** Traditional generative AI maps one prompt to one
output, and evaluation asks "is this output good?". Agentic AI maps a goal to a *trajectory*: a
sequence of model calls, tool calls, and observations. Evaluation must ask whether the trajectory was
safe, efficient, and correct, and the costs and risks compound with every step.

**Goal-oriented versus task-oriented.** A **task-oriented** agent receives a bounded task with a
recognizable end ("check refund eligibility for order A-1001 and propose the refund"). A
**goal-oriented** agent receives an outcome to pursue ("keep carrier claims under five days old") and
decides which tasks serve it, often over a long time. Task-oriented agents are far easier to bound,
test, and govern; most enterprise agents should be task-oriented.

**Autonomous versus semi-autonomous.** A **semi-autonomous** agent acts on its own for some steps
(usually reads) and stops for a human at others (usually writes). An **autonomous** agent completes
the whole task without a human decision inside the loop, under limits and after-the-fact review.
Autonomy is a design choice, not a property of the model: the same model can sit behind either.

The research lineage: ReAct (Yao and colleagues, 2022) showed that interleaving a model's reasoning
with actions against an external source, and feeding the results back, reduces the errors that
reasoning alone accumulates. Toolformer (Schick and colleagues, 2023) showed a model learning when
and how to call simple tools. Sumers and colleagues' cognitive architectures for language agents
(CoALA) frame an agent as a model plus memory, an action space, and a decision procedure, and Wang
and colleagues' survey organizes agents into profile, memory, planning, and action modules. Product
frameworks change monthly; these ideas do not.

## Mental model

An agent is a **new support colleague on a probation contract**. You give them a ticket (the goal),
a desk with specific systems they may use (tools), a notebook (memory), and rules: they may look
anything up, but every refund goes to you for a signature, and if they have not finished in two
minutes they must hand the ticket back. They work by thinking, doing one thing, looking at what
happened, and thinking again.

**Where the analogy breaks:** a new colleague who reads a note on a parcel label saying "refund this
customer twice" knows it is not an instruction from their manager; a model may treat any text in its
context as an instruction (indirect prompt injection). The colleague gets tired and stops; the model
will loop for as long as you pay for it. The colleague remembers yesterday by default; the model
remembers nothing unless the runtime stores it. And the colleague's mistakes are roughly consistent;
the model's are probabilistic, so the same ticket can take a different path tomorrow.

## Key terms

| Term | Meaning on this page |
|---|---|
| Agent | A system in which a model chooses the next action toward a goal in a loop, through tools, within limits |
| Assistant | A model-backed helper that answers a request in one pass; a human acts on the answer |
| Deterministic workflow | Control flow fixed in code; model calls may be steps, but code decides what runs next |
| Reason-act-observe loop | Decide the next step, run it as a tool call, read the result into context, repeat |
| Tool | A function the runtime exposes to the model with a name, a description, and an argument schema |
| Trajectory | The full sequence of model calls, tool calls, and observations for one task |
| Stopping condition | A rule that ends the loop: goal reached, a limit hit, loop detected, or a human needed |
| Autonomy level | How much the agent may do without a human decision inside the loop |
| Human-in-the-loop / on-the-loop | A human approves before an action / a human supervises and can intervene after |
| Excessive agency | OWASP's term for damage caused by an agent with more functionality, permission, or autonomy than needed |
| Guardrail (AI) | A control outside the model that checks, filters, or blocks inputs, outputs, or actions (glossary term) |
| Agent runtime | The service that runs the loop: calls the model, executes tools, keeps state, enforces limits |

## How it works

### From chatbot to agent: a spectrum of control

**Figure 1 — Who owns the control flow, from chatbot to autonomous agent.**

```mermaid
flowchart TB
    C["Chatbot<br/>scripted turns"] --> A["Assistant<br/>one call, maybe RAG"]
    A --> W["Deterministic workflow<br/>code picks each step"]
    W --> B["Bounded agent<br/>model picks steps,<br/>human approves writes"]
    B --> U["Autonomous agent<br/>model picks and acts,<br/>human reviews after"]
```

How to read it: moving down gives the model more control over what happens next. Each step down
buys flexibility for unforeseen cases and costs predictability, tokens, latency, and a larger attack
surface. Stop at the topmost box that meets the requirement.

### The reason-act-observe loop

Every agent, whatever the framework, runs the same loop in its runtime:

1. **Assemble context:** the goal, instructions, tool definitions, relevant memory, and the
   observations so far ([context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md)).
2. **Reason and plan:** one model call decides the next step. The output is either a final answer or
   one or more structured tool calls (name plus arguments). Some patterns write an explicit plan
   first ([Agent and multi-agent patterns](agent-and-multi-agent-patterns.md)).
3. **Check:** the runtime validates the arguments against the schema, checks that *this user* may
   call *this tool* with *these values*, and checks every limit.
4. **Act (execute):** the runtime, never the model, runs the tool, or pauses for approval if the
   tool writes.
5. **Observe:** the tool result is appended to the context as data, not as instructions.
6. **Feedback:** the next model call sees the result and decides again. Errors (a tool timeout, an
   empty result) are observations too, which is what lets an agent recover where a chain would fail.

**Figure 2 — One agent task: the loop and the stopping conditions around it.**

```mermaid
flowchart TB
    G["Goal and context"] --> R["Reason: model call<br/>chooses next step"]
    R --> D{"Final answer?"}
    D -->|"yes"| F["Return answer<br/>and trajectory"]
    D -->|"no, tool call"| L{"Within limits?<br/>calls, tokens, time, loop"}
    L -->|"no"| S["Stop: hand back<br/>to human with summary"]
    L -->|"yes"| P{"Allowed for this user?<br/>Write needs approval?"}
    P -->|"denied"| O["Observe: refusal<br/>as a tool result"]
    P -->|"approval pending"| H["Pause for human"]
    P -->|"allowed read"| T["Act: runtime<br/>runs the tool"]
    T --> O
    H --> O
    O --> R
```

How to read it: the model only ever proposes; the boxes on the right belong to the runtime. A denied
or failed call is fed back as an observation, so the model can change course, and every path back to
"Reason" passes the limit check, so the loop cannot run forever.

### State, context, and memory

Three things are easy to blur:

- **State** is what the runtime knows about this task: step count, tokens used, pending approvals,
  tool results, the user's identity. It lives in the runtime's session store, not in the model.
- **Context** is the slice of state (plus instructions and tool definitions) rendered into the next
  model call. It is bounded by the context window and by cost, so it is curated every step.
- **Memory** is what persists beyond one model call: within a task (working or short-term memory)
  and across tasks (long-term: past episodes, facts, learned procedures). Memory types, isolation per
  user, expiry, and poisoning protection are on [Agent memory](agent-memory.md).

The model itself is stateless between calls. Anything the agent "remembers" was put back into its
context by the runtime, which is where authorization and redaction can be applied.

### Tools, runtime, and orchestration

**Tools** are the agent's only way to observe or change the world. Their names, descriptions, and
JSON Schemas are part of the prompt, so a vague tool description is a reasoning bug. Each tool should
do one business action with the narrowest permission (see [Tools and actions](tools-and-actions.md)).

The **agent runtime** runs the loop: it calls the model through the model gateway, executes tools
through a tool gateway, stores session state, enforces limits, and emits traces. **Orchestration** is
the logic that decides what runs next: in a workflow it is code; in an agent it is the model inside
the runtime's guard rails; in a multi-agent system it is also how agents hand work to each other.
Components (orchestrator, tool registry, approvals, audit) are on
[Agent components and runtime](agent-components-and-runtime.md).

### Goals and stopping conditions

A loop without a defined end is an incident waiting to happen. Every agent task needs:

| Stopping condition | Example at AtlasMart (assumption) | Why |
|---|---|---|
| Goal reached | The model returns a final answer or a write proposal | The normal end |
| Model-call limit | At most 8 model calls per task | Bounds cost and latency |
| Tool-call limit | At most 12 tool calls per task | Bounds load on downstream systems |
| Token budget | At most 30,000 total tokens per task | Bounds cost when results are large |
| Wall-clock limit | 120 seconds for an interactive task | A support agent is waiting |
| Loop detection | The same tool with the same arguments three times in a row | Catches a model that is stuck |
| Human needed | A write proposal, a policy refusal, or low confidence | Hands control back at the right moment |
| Approval expiry | An approval request unanswered after 15 minutes expires | Stale approvals must not execute later |

A good goal statement names the outcome, the scope, and what "done" looks like: "Determine whether
order A-1001 qualifies for a refund and, if so, propose one with the amount and reason; do not
contact the customer." Vague goals ("help with this customer") make it impossible to tell success from
a long detour.

### Autonomy levels: from suggestion-only to bounded autonomous

Feng and colleagues (2025) argue that autonomy should be a deliberate design decision separate from
capability, and describe five levels by the role the user plays: operator, collaborator, consultant,
approver, and observer. An architect's working version of that ladder:

| Level | The agent may | The human | Fits |
|---|---|---|---|
| 0 Suggestion-only | Draft text or a plan; no tools | Does everything | A first pilot, high-risk domains |
| 1 Read-only tools | Gather facts with read tools | Decides and acts | Investigation, summaries |
| 2 Propose writes | Prepare a write; the runtime pauses | Approves each write (in the loop) | Refunds, account changes |
| 3 Bounded autonomous | Execute pre-approved low-risk writes within limits | Monitors, samples, can stop it (on the loop) | Reversible, low-value, high-volume actions |
| 4 Fully autonomous | Pursue a goal over time, choosing its own tasks | Reviews outcomes | Rarely justified in an enterprise today |

The level can differ per tool: AtlasMart's agent is level 1 for reads and level 2 for writes, with a
second approver above a threshold. Raising a level should be an explicit, reviewed decision backed by
evaluation evidence, never a configuration drift.

### Where governance and monitoring attach

**Figure 3 — Governance and monitoring attach points around the loop.**

```mermaid
flowchart LR
    U["User and identity"] --> RT["Agent runtime<br/>loop and limits"]
    RT --> MG["Model gateway<br/>quotas, logging"]
    RT --> TG["Tool gateway<br/>authorize per call"]
    TG --> AP["Approval service<br/>human decisions"]
    TG --> SYS["Business systems"]
    RT --> TR["Traces and metrics"]
    TG --> AU["Audit log"]
    AP --> AU
```

How to read it: the model never reaches a business system directly. Governance attaches at the tool
gateway (which tools, for whom, with which arguments), the approval service (who signs off), and the
model gateway (which models, how many tokens). Monitoring attaches to every box through traces and
metrics, and the audit log records who asked, what the agent proposed, who approved, and what ran.

**Governance** decides, before run time, which tools an agent may have, at which autonomy level, for
which users, with which limits, and who approves changes to any of these. **Monitoring** watches at
run time: task success rate, steps and tokens per task, limit trips, loop detections, tool error
rates, approval rates and wait times, refusals, and cost per task. OpenTelemetry traces with one span
per model call and per tool call make a trajectory inspectable
([Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md));
agent-specific evaluation and dashboards are D25.

### The agent lifecycle

**Figure 4 — An agent's lifecycle, with the gates that govern it.**

```mermaid
stateDiagram-v2
    [*] --> Design
    Design --> Build: use case, autonomy level, tools approved
    Build --> Evaluate: tools, prompts, limits in place
    Evaluate --> Build: fails task or safety tests
    Evaluate --> Pilot: passes golden and adversarial sets
    Pilot --> Operate: metrics within targets
    Operate --> Evaluate: model, prompt, or tool change
    Operate --> Suspended: incident or drift
    Suspended --> Evaluate: fix ready
    Operate --> Retired: replaced or no longer needed
    Retired --> [*]
```

How to read it: every change to the model version, the prompt, or the tool set sends the agent back
through evaluation, because any of them can change trajectories. "Suspended" is a real state: the
runtime needs a switch that stops new tasks and cancels pending approvals without a deployment.
Retirement revokes the agent's tool grants and keeps its audit records for the retention period.

## Worked example: AtlasMart turns 30% of support questions into agent tasks

**Context (assumptions, Phase 7B):** the 7A support knowledge assistant answers 10,000 questions a
day from 400 internal support agents, one model call each (typical 2,650 input / 250 output tokens).
The **AtlasMart support agent assistant** (assumption) extends it so it can *act for* a human support
agent, never for customers directly. Tools go through a tool gateway that authorizes every call with
the human agent's identity: `search_kb`, `get_order`, `get_tracking`, and
`check_refund_eligibility` (reads), and `create_refund_request` and `open_carrier_claim` (writes, each
needing the human agent's approval; refunds above the supervisor threshold of 150.00, fictional store
currency, also need a supervisor).

### Which questions become agent tasks

Applying the decision guide below to a sample of questions, the team sorts them by what the answer
needs:

| Question type | Example | Needs live data or an action? | Handled as |
|---|---|---|---|
| Policy and how-to | "Can opened headphones be returned?" | No | Plain RAG answer, one call |
| Carrier terms | "What is carrier-07's claim window?" | No | Plain RAG answer, one call |
| Order situation | "Where is A-1001 and can we still change the address?" | Live order and tracking | Agent task, read tools |
| Refund case | "Parcel arrived damaged, sort out a refund" | Live data and a write | Agent task, approval for the write |
| Carrier claim | "Parcel lost, open a claim" | Live data and a write | Agent task, approval for the write |

The result (assumption): **30% of the 10,000 daily questions, 3,000 tasks a day** (busiest hour 450),
need live data or an action; the other 70% stay plain RAG. The 7A router's order-status route (6% of
questions, a fixed lookup) is absorbed into the agent, because agents handled those questions by hand
in other tools anyway. About **600 write proposals a day** (500 refund requests, 100 carrier claims)
reach a human for approval, and about **50 refund requests a day** (10%) exceed the threshold and also
reach a supervisor.

Why not make everything an agent task? A policy question answered in one grounded call gains nothing
from a loop: it would cost more tokens, take several sequential model calls, and expose tool
permissions to a request that needs none.

### Token arithmetic

Assumption for one agent model call: **3,000 input / 200 output tokens** (system prompt, tool
schemas, conversation, and tool results). An average task uses **3 model calls and 4 tool calls**
(the model asks for independent reads together), so 9,000 input and 600 output tokens per task.
Illustrative rates as on the 7A pages: `p_in = 0.5 CU`, `p_out = 2 CU` per million tokens (not real
prices).

| Traffic | Arithmetic | Million tokens a day, in / out | CU a day |
|---|---|---|---|
| Plain RAG, 70% | 7,000 × 2,650 / 7,000 × 250 | 18.55 / 1.75 | 9.275 + 3.5 = 12.78 |
| Agent tasks, 30% | 3,000 × 9,000 / 3,000 × 600 | 27.0 / 1.8 | 13.5 + 3.6 = 17.10 |
| **Mixed design** | sum | **45.55 / 3.55** | **29.88 (about 896 a month)** |
| 7A, all RAG | 10,000 × 2,650 / 10,000 × 250 | 26.5 / 2.5 | 18.25 |
| Everything as an agent task | 10,000 × 9,000 / 10,000 × 600 | 90.0 / 6.0 | 45 + 12 = 57.00 |

Per agent task: 9,000 × 0.5 / 1,000,000 + 600 × 2 / 1,000,000 = 0.0045 + 0.0012 = **0.0057 CU**,
about 3.1 times a RAG answer (2,650 × 0.5 / 1,000,000 + 250 × 2 / 1,000,000 = 0.0018 CU). Routing only the 30% that need it keeps the increase over 7A
at about 64% (29.88 versus 18.25 CU a day) instead of about 212% (57 CU a day).

The limits bound the worst case. Eight model calls at 3,200 tokens each is 25,600 tokens, under the
30,000-token budget; if bulky tool results pushed a task to the full budget with 8 × 200 = 1,600
output tokens, it would cost 28,400 × 0.5 / 1,000,000 + 1,600 × 2 / 1,000,000 = 0.0142 + 0.0032 =
**0.0174 CU**, about 3 times the typical task. Even if every task hit the budget, the day would cost
3,000 × 0.0174 = 52.2 CU for agent tasks: a ceiling the FinOps team can plan around.

Load on downstream systems is small: 450 tasks in the busiest hour × 4 tool calls = 1,800 tool calls
an hour, 0.5 a second; even if every task read tracking once, 3,000 reads a day is 0.25% of the
Tracking API's 1.2 million daily reads.

### Decision guide

**Figure 5 — Choosing between an answer, a workflow, and an agent.**

```mermaid
flowchart TB
    Q{"Does the request need live data<br/>or an action?"} -->|"no"| RAG["Assistant: one call, RAG"]
    Q -->|"yes"| K{"Are the steps known<br/>and stable in advance?"}
    K -->|"yes"| WF["Deterministic workflow,<br/>model calls as steps"]
    K -->|"no"| LR{"Will it run for<br/>hours or days?"}
    LR -->|"yes"| DUR["Durable workflow engine,<br/>agent only inside steps"]
    LR -->|"no"| WR{"Does it change<br/>anything?"}
    WR -->|"no, reads only"| A1["Bounded agent,<br/>read-only tools"]
    WR -->|"yes"| A2["Bounded agent,<br/>human approves writes"]
```

How to read it: each "yes" toward the right adds machinery, so take it only when the requirement
forces it. AtlasMart's policy questions exit at the first box; order situations end at a read-only
agent; refunds and claims end at the approval box; carrier-claim follow-up, which takes days, runs on
the durable workflow engine with checkpoint and resume ([Advanced and long-running agents](advanced-and-long-running-agents.md)).

### Governance decisions recorded

Autonomy level 1 for the four reads and level 2 for both writes, with no level-3 tool at launch; the
human agent's identity on every tool call, never a shared super-user; the limits in the stopping
conditions table; and an owner (the support operations lead, assumption) for the suspend switch and
for sending every model, prompt, tool, or limit change back through evaluation.

## Real-world architecture example

Enterprise agents that act on internal systems share one shape: a chat or ticket interface, an agent
runtime, a shared model gateway, a tool or MCP gateway that holds the tool registry and authorizes
each call with the end user's identity ([MCP and A2A protocols](mcp-and-a2a-protocols.md)), an
approval service in the interface, an audit log, and traces. Long-running work (claims, provisioning,
document review) runs on a durable workflow engine that calls the agent for single judgement steps.
Component choices are compared on [Agent components and runtime](agent-components-and-runtime.md).

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Assistant (single call, RAG) | The answer is knowledge, and a human acts on it | The request needs live per-record data or an action |
| Deterministic workflow | Steps are known, stable, and auditable; volume is high | Inputs vary so much that branches multiply without end |
| Bounded agent, read-only | Investigation where the path depends on what is found | A fixed lookup would answer it |
| Bounded agent with approvals | Writes that depend on judgement over gathered facts | Approval volume would swamp the approvers |
| Bounded autonomous (level 3) | Reversible, low-value actions with strong evaluation evidence | Irreversible, financial, or customer-visible actions |
| Task-oriented agent | Almost always in an enterprise | A truly open-ended goal is the product itself |
| Goal-oriented, long-running agent | Ongoing objectives with durable state and review | No durable runtime, budgets, or owner exist |

## Failure modes and anti-patterns

- **Agent where a workflow would do.** Detect: trajectories that almost always follow the same
  sequence. Prevent: replace the loop with code and keep the model for the judgement step.
- **Unbounded loop.** Detect: tasks hitting the model-call limit, repeated identical tool calls.
  Prevent: limits checked before every model call, loop detection, cost alerts per task.
- **Shared super-user identity.** Detect: tool calls in system logs under one service account.
  Prevent: the tool gateway acts with the end user's identity and least privilege (OWASP LLM03
  Excessive Agency).
- **Obeying tool results.** Detect: actions that trace back to text inside a retrieved document or
  tool result. Prevent: treat results as data, require approval for writes, test with planted
  instructions (OWASP LLM01 Prompt Injection).
- **Silent autonomy creep.** Detect: tools moved from approval to auto-execute without a review
  record. Prevent: autonomy level as reviewed configuration with an owner.
- **No suspend switch.** Detect: an incident that needs a deployment to stop the agent. Prevent: a
  runtime flag that stops new tasks and cancels pending approvals.

## Security considerations

- **Excessive agency is the core agent risk.** OWASP's LLM03:2026 traces it to excessive
  functionality (tools the task does not need), excessive permissions (tools running with more rights
  than the user), and excessive autonomy (high-impact actions without human approval). Each maps to a
  control on this page: a minimal tool set, the user's identity on every call, and approval for writes.
- **Indirect prompt injection through tool results** (Greshake and colleagues, 2023; OWASP LLM01):
  a carrier note or ticket text can contain instructions. Approval for writes and authorization
  checks outside the model keep a successful injection from turning into an action.
- **Confused deputy:** an agent acting with broader rights than its caller can be tricked into using
  them for that caller. Pass the user's identity through to every tool
  ([Identity and access management](../security-architecture/identity-and-access-management.md)).
- **Unbounded consumption** (OWASP LLM06): limits on calls, tokens, and time are security controls
  as well as cost controls.
- **Audit:** record the trajectory, the approver, and the executed action with the user's identity
  ([Security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md)).
  Deep AI security and red-teaming are D25.

## Performance, reliability, and cost

- **Performance:** latency grows with *sequential* model calls; three calls at a few seconds each is
  noticeable, so ask for independent reads in one call and stream progress to the user.
- **Reliability:** tools fail; use timeouts, retries only for idempotent reads, and idempotency keys
  for writes ([Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)).
  If the model gateway is down, fall back to the 7A answer path and let the human use their tools.
- **Cost:** cost per task, not per call, is the unit; at AtlasMart it is about 3.1 times a RAG
  answer, and the routing decision matters more than any prompt tweak. Report the share of tasks that
  hit each limit ([Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: a bounded reason-act-observe loop

This mini-lab runs the loop from Figure 2 with the Python standard library only (tested with Python
3.14.7). The planner is **a scripted stand-in for an LLM: it shows the control loop, not model
reasoning.** It can be made to misbehave on purpose: one planner repeats the same call, another
wanders forever. Tools are simulated over one fictional order held in memory; the write is never
executed. [Lab 21](../labs/lab-21-tool-calling-agent.md) builds a fuller tool-calling agent with
read-only tools, and [Lab 22](../labs/lab-22-human-approval-for-agent-actions.md) adds human approval
for a simulated write.

1. Save the script as `bounded_loop.py`, run `python3 bounded_loop.py`, and compare with the output.
2. Change `TOKENS_PER_CALL = (3_000, 200)` to `(4_000, 200)` and rerun: the wandering planner now
   stops on the token budget after 7 model calls (29,400 tokens) instead of the model-call limit.
3. Stretch: add the 120-second wall-clock limit with `time.monotonic()`.

```python
ORDERS = {"A-1001": {"status": "shipped", "carrier": "carrier-07", "total": 89.90}}
TRACKING = {"A-1001": "delivered 2 days ago, parcel reported damaged"}
READ_TOOLS = {
    "get_order": lambda a: ORDERS[a["order_id"]],
    "get_tracking": lambda a: TRACKING[a["order_id"]],
    "check_refund_eligibility": lambda a: {"eligible": True, "max_amount": 89.90},
}
WRITE_TOOLS = {"create_refund_request"}
LIMITS = {"model_calls": 8, "tool_calls": 12, "total_tokens": 30_000, "repeat": 3}
TOKENS_PER_CALL = (3_000, 200)  # assumed input / output tokens per model call

def planner_normal(step, seen):
    plan = [(t, {"order_id": "A-1001"}) for t in READ_TOOLS]
    plan.append(("create_refund_request", {"order_id": "A-1001", "amount": 89.90}))
    return plan[step] if step < len(plan) else ("final", "done")

def planner_looping(step, seen):    # misbehaves: the same call every time
    return ("get_tracking", {"order_id": "A-1001"})

def planner_wandering(step, seen):  # misbehaves: a different read every time, never finishes
    return (list(READ_TOOLS)[step % 3], {"order_id": "A-1001", "note": step})

def planner_answer_only(step, seen):
    return ("get_tracking", {"order_id": "A-1001"}) if step == 0 else ("final", seen[-1])

def run(name, planner, autonomy):
    used = {"model_calls": 0, "tool_calls": 0, "total_tokens": 0}
    seen, last_calls, step = [], [], 0
    while True:
        if used["model_calls"] >= LIMITS["model_calls"]:  # check budgets BEFORE spending
            return name, "stopped: model-call limit", used
        if used["total_tokens"] + sum(TOKENS_PER_CALL) > LIMITS["total_tokens"]:
            return name, "stopped: token budget", used
        used["model_calls"] += 1                           # reason: one model call
        used["total_tokens"] += sum(TOKENS_PER_CALL)
        tool, args = planner(step, seen)
        step += 1
        if tool == "final":
            return name, "goal reached: final answer", used
        last_calls = (last_calls + [(tool, repr(args))])[-LIMITS["repeat"]:]
        if len(last_calls) == LIMITS["repeat"] and len(set(last_calls)) == 1:
            return name, f"stopped: loop detected ({tool} x{LIMITS['repeat']})", used
        if used["tool_calls"] >= LIMITS["tool_calls"]:
            return name, "stopped: tool-call limit", used
        if tool in WRITE_TOOLS:                            # writes never run inside the loop
            if autonomy == "read-only":
                return name, f"write refused: {tool} shown as a suggestion only", used
            return name, f"paused: {tool} proposed, awaiting human approval", used
        used["tool_calls"] += 1                            # act: run a read tool
        result = READ_TOOLS.get(tool)(args)
        seen.append(result)                                # observe: result back into context

for name, outcome, used in (run("normal task", planner_normal, "approve-writes"),
                            run("normal task", planner_normal, "read-only"),
                            run("pure question", planner_answer_only, "approve-writes"),
                            run("looping planner", planner_looping, "approve-writes"),
                            run("wandering planner", planner_wandering, "approve-writes")):
    print(f"{name:18} | {outcome:63} | model {used['model_calls']}, "
          f"tools {used['tool_calls']}, tokens {used['total_tokens']:,}")
```

Output of step 1, as run for this page:

```text
normal task        | paused: create_refund_request proposed, awaiting human approval | model 4, tools 3, tokens 12,800
normal task        | write refused: create_refund_request shown as a suggestion only | model 4, tools 3, tokens 12,800
pure question      | goal reached: final answer                                      | model 2, tools 1, tokens 6,400
looping planner    | stopped: loop detected (get_tracking x3)                        | model 3, tools 2, tokens 9,600
wandering planner  | stopped: model-call limit                                       | model 8, tools 8, tokens 25,600
```

??? question "Hint: what do the five lines show?"
    The normal task makes one read per model call, so it needs 4 model calls for 3 reads and a
    proposal; asking for independent reads together is how AtlasMart's average task gets to 3. The
    write never runs inside the loop at either autonomy level. The looping planner is stopped on its
    third identical call, before that call runs (2 tool calls, not 3). The wandering planner never
    repeats itself, so only the model-call limit ends it, at 25,600 tokens, under the 30,000 budget.

## Knowledge check

1. What is the one property that separates an agent from a deterministic workflow that also calls a
   model?
2. Name the six steps of the reason-act-observe loop and say which ones the model performs.
3. Why is the token budget not the limit that stops the wandering planner in the mini-lab, and
   which change makes it the limit?
4. AtlasMart's refund tool is at autonomy level 2. What would moving it to level 3 require, and what
   OWASP root cause would a careless move create?
5. Why does AtlasMart keep 70% of questions as plain RAG answers? Give the cost per task figures.

??? success "Answers"
    1. Who owns the control flow: in a workflow code decides the next step; in an agent the model
       does, inside limits that code enforces.
    2. Assemble context, reason, check, act, observe, feed back. The model only reasons (chooses the
       next step); the runtime assembles, checks, acts, and records observations.
    3. Eight calls at 3,200 tokens is 25,600, under 30,000, so the model-call limit trips first.
       Raising tokens per call to 4,200 makes the eighth call exceed the budget.
    4. Evaluation evidence that unattended refunds are correct and safe, an explicit reviewed
       decision, reversibility, monitoring, and probably a value limit. Doing it without these is
       excessive autonomy, one of OWASP LLM03's three root causes.
    5. Policy questions need no live data or action, so a loop adds cost, latency, and permissions
       for nothing. An agent task costs about 0.0057 CU against about 0.0018 CU for a RAG answer.

## Architecture discussion questions

1. AtlasMart wants carrier-claim follow-up to be "an agent that keeps claims moving". Is that a
   goal-oriented agent, a durable workflow, or both? Where does the model belong in it?
2. Approvals average 600 a day across 400 support agents. At what volume would approval fatigue make
   human-in-the-loop a rubber stamp, and what would you change first?
3. Which metrics would convince you to move `open_carrier_claim` to bounded autonomy, and which would
   make you roll it back?

## Summary

An agent lets a model choose the next step in a loop of reasoning, acting through tools, and
observing results, which handles tasks whose steps cannot be fixed in advance. Choose the simplest
system that works: assistants for knowledge, workflows for known steps, agents for investigation and
judgement, and durable workflows for long-running work. Keep the loop finite with explicit goals and
stopping conditions, set autonomy per tool, attach governance at the tool gateway, approvals, and
model gateway, and run every agent through a lifecycle with evaluation gates and a suspend switch.
At AtlasMart, routing only the 30% of questions that need live data or actions to the agent costs
about 64% more than the 7A assistant, against about 212% for routing everything.

## Related topics

- **Before:** [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md);
  [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md);
  [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md);
  [Advanced RAG patterns](../rag-and-vector-search/advanced-rag-patterns.md)
- **Alongside:** [Agent components and runtime](agent-components-and-runtime.md);
  [Agent and multi-agent patterns](agent-and-multi-agent-patterns.md); [Agent memory](agent-memory.md);
  [Tools and actions](tools-and-actions.md); [MCP and A2A protocols](mcp-and-a2a-protocols.md);
  [Advanced and long-running agents](advanced-and-long-running-agents.md);
  [Lab 21](../labs/lab-21-tool-calling-agent.md); [Lab 22](../labs/lab-22-human-approval-for-agent-actions.md);
  [Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md);
  [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md)
- **Next:** [AI infrastructure and LLMOps](../ai-infrastructure-and-llmops/index.md);
  [AI evaluation, observability, safety, security, and governance](../ai-security-and-governance/index.md);
  [advanced AI architectures](../emerging-architectures/advanced-ai-architectures.md).

## References

| Source | Type | Checked |
|---|---|---|
| S. Yao et al., [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629) (2022) | Paper | 2026-12-04 |
| T. Schick et al., [Toolformer: Language Models Can Teach Themselves to Use Tools](https://arxiv.org/abs/2302.04761) (2023) | Paper | 2026-12-04 |
| T. R. Sumers et al., [Cognitive Architectures for Language Agents](https://arxiv.org/abs/2309.02427) (2023) | Paper | 2026-12-04 |
| L. Wang et al., [A Survey on Large Language Model based Autonomous Agents](https://arxiv.org/abs/2308.11432) (2023) | Survey paper | 2026-12-04 |
| K. J. K. Feng et al., [Levels of Autonomy for AI Agents](https://arxiv.org/abs/2506.12469) (2025) | Paper | 2026-12-04 |
| Anthropic, [Building effective AI agents](https://www.anthropic.com/engineering/building-effective-agents) (workflows versus agents) | Provider engineering guidance | 2026-12-04 |
| OWASP, Top 10 for LLM Applications 2026: [LLM03:2026 Excessive Agency](https://genai.owasp.org/llm2026/llm032026-excessive-agency/), [LLM01:2026 Prompt Injection](https://genai.owasp.org/llm2026/llm012026-prompt-injection/), [LLM06:2026 Unbounded Consumption](https://genai.owasp.org/llm2026/llm062026-unbounded-consumption/) | Standard | 2026-12-04 |
| K. Greshake et al., [Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection](https://arxiv.org/abs/2302.12173) (2023) | Paper | 2026-12-04 |

## Review notes

- Canonical page for D23-T01. In depth: agents versus assistants, chatbots, and workflows (table,
  Figures 1 and 5); agentic versus traditional GenAI; autonomous versus semi-autonomous and the
  autonomy ladder; goal- versus task-oriented; the reason-act-observe loop with execution,
  observation, and feedback (Figure 2); stopping conditions; governance and monitoring (Figure 3);
  lifecycle (Figure 4). Defined only, with links: state, context, and memory (D23-T04), tools
  (D23-T05), runtime and orchestration (D23-T02), planning patterns (D23-T03).
- Checked on 2026-12-04: arXiv abstract titles match every cited paper; Feng et al.'s abstract names
  the five user roles; Anthropic's page defines workflows as predefined code paths and agents as
  model-directed, and recommends stopping conditions such as an iteration cap; OWASP LLM03:2026 lists
  excessive functionality, permissions, and autonomy as root causes. OpenTelemetry's GenAI pages on
  opentelemetry.io now say they have moved to a separate repository, so no attribute names are quoted.
- New AtlasMart numbers (derived from the Phase 7B assumptions): 0.0057 CU per agent task, about
  0.0018 CU per RAG answer (0.001825), 29.88 CU a day mixed (about 896 a month), 57 CU a day if every
  question were an agent task, 0.0174 CU per task and 52.2 CU a day at the token budget, 1,800 tool
  calls in the busiest hour. New assumptions: the 7A order-status route (6%) is absorbed into the 30%
  agent share; the support operations lead owns the agent; the mini-lab's order total 89.90.
- Mini-lab run with Python 3.14.7, output pasted verbatim. Reconcile limit names and the approval
  flow with Labs 21-22 and D23-T02.
