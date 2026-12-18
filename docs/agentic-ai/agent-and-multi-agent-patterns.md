---
title: Agent and multi-agent patterns
description: "ReAct, plan-and-execute, reflection, routers, supervisor-worker, hierarchies, critics, debate, handoff, and human oversight compared on control, model-call cost, and failure modes."
domain: "Agentic AI, multi-agent systems, MCP, and A2A"
level: Intermediate
status: Draft
estimated_time: "45-60 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D23-T03
prerequisites:
  - Agent fundamentals
  - Prompt and context engineering
tags:
  - agentic-ai
  - agent-patterns
  - multi-agent
  - human-in-the-loop
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Agent and multi-agent patterns

> An agent pattern is a reusable answer to "who decides the next step, and how many model calls does
> it take?". Single-agent patterns (ReAct, plan-and-execute, reflection, routing) shape one loop;
> multi-agent patterns (supervisor-worker, hierarchies, critics, debate, handoff) split work across
> several. Every step up in sophistication buys flexibility and costs model calls, latency, and
> places for things to go wrong, so the right pattern is usually the simplest one that passes.

!!! abstract "Page facts"
    **Level:** Intermediate (the pattern definitions are Level 1; choosing a pattern from a task's
    shape is Level 2; model-call budgets, oversight design, and rejecting multi-agent designs at
    AtlasMart's scale are Level 3) · **Status:** Draft · **Time:** 45-60 minutes ·
    **Last verified:** 2026-12-04

## Learning objectives

After this page you should be able to:

- Explain ReAct, plan-and-execute, reflection, and routing, and predict how many model calls each
  spends on the same task.
- Describe supervisor-worker, hierarchical, generator-critic, debate, and handoff topologies and the
  failure modes each adds.
- Choose between human-in-the-loop and human-on-the-loop oversight for each action an agent takes.
- Decide between a deterministic workflow, a single agent, and a multi-agent system, and defend the
  choice with cost arithmetic.

## Prerequisites

- [Agent fundamentals](agent-fundamentals.md) — the reason-act-observe loop, stopping conditions,
  and autonomy levels this page builds on.
- [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md) —
  prompt chaining and tool calling, the building blocks of every pattern.

## The problem this solves

Once a team accepts that a task needs an agent, a second question follows: what shape should the
agent take? Early agent prototypes often grow by accretion: a planner is added because tasks are
long, a critic because answers are wrong, three specialist agents because the prompt got crowded.
Each addition multiplies model calls and makes failures harder to trace, and teams find out at the
first bill or the first incident. Named patterns give architects a vocabulary to compare shapes
before building them, and to ask what each one costs per task.

## What it is

An **agent pattern** is a recurring arrangement of model calls, tool calls, and control decisions.
**Single-agent** patterns use one model role with one tool set and differ in how the loop is
organized. **Multi-agent** patterns use several roles, each with its own prompt, tools, and often its
own model, and differ in how work and authority flow between them. Anthropic's engineering guidance
adds a useful distinction: some of these shapes are **workflows** (code fixes the path: chaining,
routing, parallelization) and some are **agents** (the model chooses the path). The patterns, with
their origins:

| Pattern | Core idea | Origin or reference |
|---|---|---|
| ReAct | Interleave reasoning and actions, observing each result | Yao et al., 2022 |
| Plan-and-execute | Write a plan first, then carry out its steps | Plan-and-Solve (Wang et al., 2023); HuggingGPT's plan, select, execute, respond stages (Shen et al., 2023) |
| Reflection, self-correction | Critique your own output or failed attempt and try again | Self-Refine (Madaan et al., 2023); Reflexion (Shinn et al., 2023) |
| Router | Classify the input and send it to a specialized path | Workflow pattern (Anthropic guidance) |
| Sequential and parallel | Chain steps, or fan out independent steps and merge | Workflow patterns: chaining, sectioning, voting |
| Supervisor-worker (coordinator-worker) | A central agent splits work, delegates, and merges | Orchestrator-workers (Anthropic guidance); AutoGen (Wu et al., 2023) |
| Hierarchical | Supervisors of supervisors | A deeper supervisor-worker tree |
| Generator-critic (review-critique) | One role produces, another evaluates and sends it back | Evaluator-optimizer (Anthropic guidance) |
| Debate | Several agents argue answers over rounds and converge | Du et al., 2023 |
| Handoff | Control of the conversation passes from one agent (or human) to another | Common in agent frameworks |
| Swarm | Peer agents hand work among themselves with no central controller | Decentralized multi-agent designs |
| Human-in / on-the-loop | A human approves before an action / supervises and can intervene | Oversight design |

## Mental model

Think of patterns as **ways to staff a job**. ReAct is one capable person working a ticket step by
step. Plan-and-execute is the same person writing a checklist first. Reflection is them rereading
their work before sending it. A router is the receptionist who sends each visitor to the right desk.
Supervisor-worker is a team lead who splits a job among specialists; a hierarchy is a department with
team leads under a manager. Generator-critic is author and editor; debate is a panel; handoff is
transferring a phone call.

**Where the analogy breaks:** human staff are paid per hour regardless of how much they talk to each
other; agents are paid per token, and every message between them is a model call that re-reads its
whole context. A human editor brings an independent view; a critic built on the same model with the
same context may share the author's blind spots. And human teams carry authority with them (the lead
cannot sign what she may not sign); in software, a worker agent's permissions must be scoped
explicitly, or a supervisor's delegation becomes a confused deputy.

## Key terms

| Term | Meaning on this page |
|---|---|
| ReAct | A loop in which each model call reasons about the state, picks an action, and sees its result before the next call |
| Plan-and-execute | A planner call produces a step list; executors carry out steps; a re-planner revises if results surprise it |
| Reflection | The agent critiques its own output or trajectory and uses the critique in the next attempt |
| Router | A classifier (rules, a small model, or a model call) that sends each input to one specialized path |
| Supervisor-worker | A coordinating agent delegates subtasks to worker agents and merges their results |
| Generator-critic | One role drafts, a second role evaluates against criteria and returns feedback |
| Handoff | Transfer of control of a task or conversation from one agent or human to another, with its context |
| Human-in-the-loop | A human must approve before a specific action executes |
| Human-on-the-loop | The agent acts; a human monitors, samples, and can intervene or stop it |
| Specialization | Giving each agent a narrow role, prompt, tool set, and permission scope |
| Model-call budget | The maximum number of model calls a pattern may spend on one task |

## How it works

### Single-agent loop patterns: ReAct and plan-and-execute

**ReAct** (Yao and colleagues, 2022) produces, in each model call, a short reasoning trace and an
action; the runtime runs the action and appends the observation; the next call continues. The
authors showed that grounding reasoning in observations from an external source reduced the
hallucination and error propagation of reasoning-only prompting. Strengths: it adapts after every
observation and handles surprises. Weaknesses: one model call per round, so latency and tokens grow
with the number of steps, and it can wander or loop without limits. Modern tool-calling APIs let one
call request several independent tools at once, which cuts rounds without changing the pattern.

**Plan-and-execute** separates thinking from doing. Plan-and-Solve prompting (Wang and colleagues,
2023) asks the model to devise a plan of subtasks before carrying them out, to reduce missed steps.
In agent systems a **planner** call writes the plan, **executors** carry out each step (with a model
call per step, or with plain code when the step is a fully specified tool call), and a **re-planner**
revises the plan when results contradict it. Strengths: the plan is inspectable and can be approved
before anything runs; independent steps can run in parallel; executors can use a smaller model.
Weaknesses: a plan made before seeing data is often wrong, and re-planning costs extra calls.

**Figure 1 — ReAct decides after every observation; plan-and-execute decides up front and revises.**

```mermaid
flowchart TB
    subgraph RA["ReAct: decide, act, observe, repeat"]
        direction LR
        R1["Model call:<br/>reason and act"] --> R2["Run tool"] --> R3["Observe result"]
        R3 -->|"not done, within limits"| R1
        R3 -->|"done"| R4["Answer"]
    end
    subgraph PE["Plan-and-execute: plan, run steps, re-plan if needed"]
        direction LR
        P1["Planner call:<br/>step list"] --> P2["Execute steps<br/>(code or executor calls)"] --> P3{"Results<br/>as expected?"}
        P3 -->|"no"| P1
        P3 -->|"yes"| P4["Final call:<br/>answer"]
    end
    RA ~~~ PE
```

How to read it: both loops are bounded by the same limits. ReAct pays a model call per round but
never acts on a stale plan; plan-and-execute pays for planning once and runs steps cheaply, but
returns to the planner whenever reality differs from the plan.

### Reflection and self-correction

**Self-Refine** (Madaan and colleagues, 2023) has one model generate an output, give feedback on it,
and refine it, repeating without extra training. **Reflexion** (Shinn and colleagues, 2023) applies
the idea across attempts: after a failed trial the agent writes a verbal reflection on the feedback
signal and keeps it in memory, so the next trial does better, again without changing weights.
Reflection pays off when there is a real feedback signal (a failing test, a schema error, a tool
error, a policy check) and wastes calls when the critique is the same model's opinion of its own
plausible text. The cheapest self-correction is often not a model call at all: validate the output
against a schema or a business rule and feed the error back as an observation.

### Routing, sequential, and parallel composition

A **router** classifies each input and sends it to one specialized path: a rules engine, a small
classifier, or a model call. Routing is a workflow pattern (code owns the paths) and the single most
effective cost control in agent systems, because it keeps expensive patterns for the inputs that need
them. **Sequential** composition chains steps or agents, each consuming the previous output (a
pipeline). **Parallel** composition fans out: *sectioning* splits a task into independent parts run
at once, and *voting* runs the same task several times and aggregates. Parallelism cuts latency, not
cost: every branch is still a model call.

### Multi-agent topologies

**Supervisor-worker** (also coordinator-worker or orchestrator-workers): a supervisor agent breaks
the task down, delegates subtasks to **specialized** workers (each with its own prompt, tools, and
permissions), and merges the results. It fits when subtasks cannot be predicted in advance and each
benefits from a focused context. **Hierarchical** systems put supervisors over supervisors, for tasks
too large for one coordinator; each level adds calls and latency. **Delegation** is the act of
handing a subtask, with scoped authority, to another agent, inside one system or across organizations
through a protocol such as A2A ([MCP and A2A protocols](mcp-and-a2a-protocols.md)).

**Generator-critic** (review-critique, evaluator-optimizer): a generator drafts and a critic checks
the draft against explicit criteria, returning feedback until it passes or a round limit is hit. It
works when criteria are clear and checkable. **Debate** (Du and colleagues, 2023) has several model
instances propose answers and critique each other's reasoning over rounds until they converge; the
authors report better factuality and reasoning on their tasks, at the cost of agents × rounds calls.
**Collaboration** in the AutoGen sense (Wu and colleagues, 2023) is agents (and humans) conversing to
solve a task, with conversation patterns programmed in code or natural language.

**Handoff** transfers control of a task, with its context, from one agent to another or to a human:
triage to a specialist, or an agent back to the person when a stopping condition trips. A **swarm**
is many peer agents handing work among themselves with no central controller; it is flexible and
very hard to bound, trace, or authorize.

**Figure 2 — Four multi-agent topologies.**

```mermaid
flowchart LR
    subgraph SW["Supervisor-worker"]
        S["Supervisor"] --> W1["Worker A"]
        S --> W2["Worker B"]
    end
    subgraph HI["Hierarchical"]
        M["Manager"] --> L1["Lead 1"]
        L1 --> X1["Worker"]
    end
    subgraph GC["Generator-critic"]
        GN["Generator"] -->|"draft"| CR["Critic"]
        CR -->|"feedback"| GN
    end
    subgraph HO["Handoff"]
        T["Triage agent"] -->|"context"| SP["Specialist or human"]
    end
    SW ~~~ HI
    HI ~~~ GC
    GC ~~~ HO
```

How to read it: arrows are delegation or messages, and each arrow costs at least one model call on
the receiving side. Supervisor-worker and hierarchical topologies multiply calls with fan-out and
depth; generator-critic multiplies them by rounds; handoff adds little cost but must carry context
and authority correctly.

### Human-in-the-loop versus human-on-the-loop

**Human-in-the-loop (HITL)** means a specific action cannot execute until a person approves it: the
runtime pauses, shows the proposal with its evidence, and resumes on approval or rejection. It fits
irreversible, financial, customer-visible, or privileged actions, and it fails when volume turns
approval into a rubber stamp. **Human-on-the-loop (HOTL)** means the agent acts, and a person watches
dashboards, samples trajectories, receives alerts, and can stop the agent. It fits high-volume,
low-impact, reversible actions with good evaluation evidence. A third arrangement,
**human-out-of-the-loop**, is review after the fact only. The choice is per action, not per agent: the same agent can
be HOTL for reads and HITL for writes. Approval design (what the approver sees, expiry, separation of
duties) is on [Tools and actions](tools-and-actions.md); the mechanics run in
[Lab 22](../labs/lab-22-human-approval-for-agent-actions.md).

### Deterministic workflow versus autonomous agent

The most important pattern decision is whether the model should own the control flow at all:

| Question | Points to a deterministic workflow | Points to an agent |
|---|---|---|
| Are the steps known in advance? | Yes, the same few paths | No, the path depends on what is found |
| How costly is a wrong step? | High, must be predictable and auditable | Recoverable, with approvals on writes |
| Volume and latency? | High volume, tight latency | Moderate, a person is waiting anyway |
| How is it tested? | Unit tests per branch | Trajectory evaluation over a golden set |
| Duration? | Long-running is fine on a durable engine | Minutes, not days |

A common hybrid is a workflow whose steps include a bounded agent: code fixes the stages and the
approvals, the agent handles the judgement inside one stage. Long-running processes should always be
workflows that call agents, not agents that try to stay alive
([Advanced and long-running agents](advanced-and-long-running-agents.md)).

### Pattern comparison

Model calls are for one AtlasMart refund task (three reads and one write proposal), counted by the
mini-lab below.

| Pattern | Who controls the path | Model calls | Main failure modes | When to use |
|---|---|---|---|---|
| Deterministic workflow | Code | 1 | Breaks on unforeseen cases; branches multiply | Known, stable steps |
| Plan-then-run (code executes the plan) | Planner once, then code | 2 | Stale plan; no recovery without re-planning | Steps predictable after one look |
| ReAct, independent reads together | Model, each round | 3 | Wandering, loops, injection via results | Short investigative tasks |
| ReAct, one tool per call | Model, each round | 4 | As above, slower | Tools that cannot run together |
| ReAct plus LLM critic | Model, plus a reviewer | 4 or more | Critic shares blind spots; endless revision | Clear, checkable quality criteria |
| Plan-and-execute, LLM executors | Planner, executors, re-planner | 6 | Plan drift, re-plan loops | Long tasks with parallel steps |
| Supervisor with three workers | Supervisor and workers | 8 | Lost context, duplicated work, cost, authority confusion | Unpredictable subtasks needing separate contexts or permissions |
| Debate | Peers over rounds | agents × rounds | Cost, false consensus | Offline, high-value reasoning checks |
| Swarm | Nobody centrally | Unbounded without limits | Untraceable, hard to authorize | Research settings, rarely production |

## Worked example: AtlasMart chooses a pattern for the support agent assistant

**Context (assumptions, Phase 7B):** the AtlasMart support agent assistant acts for one of 400 human
support agents. Of 10,000 daily questions, 30% become agent tasks: **3,000 a day**, 450 in the
busiest hour. Six tools sit behind a tool gateway that authorizes every call with the human agent's
identity: four reads (`search_kb`, `get_order`, `get_tracking`, `check_refund_eligibility`) and two
writes (`create_refund_request`, `open_carrier_claim`), each write approved by the human agent and
refunds above 150.00 (fictional store currency) also by a supervisor. Limits: 8 model calls, 12 tool
calls, 30,000 tokens, 120 seconds per task. One model call is assumed at 3,000 input / 200 output
tokens; illustrative rates `p_in = 0.5 CU` and `p_out = 2 CU` per million tokens.

### The choice

**Router, then a single ReAct agent, with human-in-the-loop for writes.**

1. **Router (workflow):** the 7A rules-first router (order-reference patterns plus a small intent
   classifier; assumption: it adds no large-model call) sends 70% of questions to the plain RAG path
   and 30% to the agent. An ambiguous question goes to RAG, and the support agent can press "start an
   agent task".
2. **Single agent, ReAct with independent reads requested together:** about 3 model calls and 4
   tool calls per task.
3. **Human-in-the-loop for both writes:** the runtime pauses on a write proposal; the support agent
   approves in the UI; refunds above the threshold queue for a supervisor; approvals expire after 15
   minutes.
4. **Human-on-the-loop for reads:** supervisors watch task and limit dashboards and can suspend the
   agent.

**Figure 3 — The chosen design for a refund task: router, one agent, approval before the write.**

```mermaid
sequenceDiagram
    participant SA as Support agent
    participant RT as Router
    participant AG as Agent runtime
    participant MG as Model gateway
    participant TG as Tool gateway
    participant AP as Approval service
    SA->>RT: Parcel A-1001 arrived damaged, refund it
    RT->>AG: agent task, with the support agent's identity
    AG->>MG: call 1 with goal and tool schemas
    MG-->>AG: get_order and check_refund_eligibility
    AG->>TG: two reads as the support agent
    TG-->>AG: order lines, eligible up to 89.90
    AG->>MG: call 2 with results
    MG-->>AG: search_kb for the damaged-parcel policy
    AG->>TG: search_kb
    TG-->>AG: policy chunk RET-4
    AG->>MG: call 3 with results
    MG-->>AG: propose create_refund_request 89.90
    AG->>AP: proposal with evidence and idempotency key
    AP->>SA: approve refund of 89.90?
    SA-->>AP: approve
    AP->>TG: execute write as the support agent
    TG-->>SA: refund request created, audit record written
```

How to read it: three model calls, three reads, and one approved write, matching the averages. The
amount is below the 150.00 threshold, so no supervisor is involved. The model never calls the write
directly: the approval service executes it through the tool gateway with the human's identity and an
idempotency key, so a retried approval cannot create two refunds.

### Model-call arithmetic

The mini-lab below counts calls for this task under seven patterns. Per day, for 3,000 tasks:

| Pattern | Calls per task | Tokens per task | Million tokens a day, in / out | CU a day |
|---|---|---|---|---|
| Router plus ReAct (chosen) | 3 | 9,600 | 27.0 / 1.8 | 13.5 + 3.6 = 17.10 |
| ReAct plus LLM critic | 4 | 12,800 | 36.0 / 2.4 | 18.0 + 4.8 = 22.80 |
| Plan-and-execute, LLM executors | 6 | 19,200 | 54.0 / 3.6 | 27.0 + 7.2 = 34.20 |
| Supervisor with three workers | 8 | 25,600 | 72.0 / 4.8 | 36.0 + 9.6 = 45.60 |

The supervisor design costs 45.60 − 17.10 = 28.5 CU a day more, about 855 CU a month (30 days),
2.7 times the chosen design. Running workers in parallel would shorten its critical path to four
sequential stages (supervisor, worker act, worker summary, merge) against three for ReAct, so it is
still slower, and at exactly 8 calls a single retry trips the model-call limit.

### Why multi-agent is not justified here

- **One domain, one identity, few tools.** Six tool schemas fit comfortably in one context, and
  every tool runs as the same human agent. Specialization buys nothing that a focused prompt does not.
- **Short tasks.** Three model calls do not need a planner or coordinator; a supervisor would spend
  more calls coordinating than the task needs to finish.
- **More attack surface.** Each agent-to-agent message is another place where text from a tool
  result can travel and be read as an instruction, and delegated authority must be scoped per worker.
- **Harder operations.** One trajectory per task is easy to trace, evaluate, and explain to an
  approver; a tree of conversations is not.

### Patterns considered and rejected (for now)

- **LLM critic before approval:** +5.7 CU a day (22.80 versus 17.10). The checks that matter are
  deterministic: the tool gateway rejects an amount above the eligible maximum, a missing idempotency
  key, or an order outside the case, and the human approver is the critic. Reflection stays in
  offline evaluation (D25).
- **Plan-then-run for order-situation questions:** 2 calls instead of 3 when the reads are fixed,
  about 5.7 CU a day less if applied to every task. A candidate optimization for the read-only
  order-situation tasks once trajectories show they always use the same reads.
- **Multi-agent** becomes worth revisiting if tasks span teams with separate permissions (for
  example a finance agent owning refunds over the threshold), or tool sets grow too large for one
  context.

### Approval load

600 write proposals a day across 400 support agents is 1.5 approvals per agent per day; in the
busiest hour, 450 tasks × 20% (600 ÷ 3,000) = 90 proposals. Supervisors see about 50 refund approvals
a day. Neither volume threatens approval fatigue, which is why human-in-the-loop is affordable here.

## Real-world architecture example

Enterprise agent platforms usually converge on the AtlasMart shape for operational work: a router in
front, single agents per use case, deterministic checks in a tool gateway, and human approval for
writes, with durable workflows for anything that spans hours. Multi-agent supervisor-worker designs
earn their cost in open-ended research and report drafting, where subtasks are unpredictable,
parallel, and need separate large contexts ([Case study 21](../end-to-end-case-studies/cs-21-multi-agent-research-workflow.md)),
and in cross-organization delegation where each side keeps its own agent and permissions (A2A).
Customer-facing support adds handoff to human agents as a first-class path
([Case study 17](../end-to-end-case-studies/cs-17-customer-support-assistant-with-human-handoff.md)).

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Router in front | Inputs mix cheap and expensive cases | Every input needs the same path |
| ReAct | Short tasks whose path depends on results | Steps are fixed (use a workflow) |
| Plan-and-execute | Long tasks with independent steps, or a plan a human should approve | Data quickly invalidates any plan |
| Reflection on real signals | Tests, schemas, or rules give concrete feedback | The only signal is the model's own opinion |
| Generator-critic | Explicit, checkable criteria | Deterministic validation can do the check |
| Supervisor-worker | Unpredictable subtasks needing separate contexts or permissions | One domain, few tools, short tasks |
| Hierarchical | Very large tasks with clear sub-areas | Anything a single supervisor can coordinate |
| Debate | Offline, high-value reasoning where cost is secondary | Interactive latency budgets |
| Handoff | Clear ownership changes (agent to human, triage to specialist) | Context or authority cannot be transferred safely |
| Human-in-the-loop | Irreversible, financial, privileged, or customer-visible actions | Volume makes approval a rubber stamp |
| Human-on-the-loop | Reversible, low-impact, well-evaluated actions | No monitoring or stop switch exists |

## Failure modes and anti-patterns

- **Multi-agent by default.** Detect: workers whose calls mostly relay or summarize. Prevent: start
  with a single agent and add roles only for a measured need.
- **Infinite critique.** Detect: generator-critic rounds hitting the limit. Prevent: a round cap,
  deterministic checks first, and accepting "good enough" by rule.
- **Stale plans.** Detect: re-plans per task rising, or steps executed after their premise failed.
  Prevent: re-plan triggers on unexpected results and a re-plan cap.
- **Lost context at handoff.** Detect: the receiving agent or human re-asks for facts already found.
  Prevent: a structured handoff summary with the goal, findings, and pending actions.
- **Authority laundering.** Detect: a worker performing an action the requesting user may not.
  Prevent: every worker acts with the end user's identity and scopes no wider than the subtask.
- **Rubber-stamp approvals.** Detect: approval times near zero, approval rate near 100%. Prevent:
  show evidence, sample-audit approvals, and keep HITL only where it matters.
- **Swarm sprawl.** Detect: trajectories with no single owner or end. Prevent: a coordinator, global
  budgets per task, and loop detection across agents.

## Security considerations

- **Excessive agency multiplies with agents** (OWASP LLM03): every worker needs its own minimal tool
  set and the end user's identity; a supervisor must never pass on rights the user lacks.
- **Injection travels between agents** (OWASP LLM01; Greshake and colleagues): an instruction planted
  in a tool result read by one worker can reach the supervisor as "findings". Treat every
  inter-agent message as data, and keep authorization and approval outside the models.
- **Approval integrity:** the approver must see what will actually execute (tool, arguments, amount),
  not the model's description of it; approvals expire and are bound to an idempotency key
  ([Application security](../security-architecture/application-security.md)).
- **Unbounded consumption** (OWASP LLM06): budgets must be per task across all agents, not per agent,
  or a fan-out multiplies them. Deep AI security is D25.

## Performance, reliability, and cost

- **Performance:** latency follows the critical path of sequential model calls; parallel workers
  shorten it but never reduce cost.
- **Reliability:** more agents mean more partial failures; make writes idempotent and resumable, and
  hand long work to a durable workflow engine
  ([Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md)).
- **Cost:** cost scales with model calls per task; at AtlasMart's 3,000 tasks a day each extra call
  is 9 million input and 0.6 million output tokens, 5.7 CU a day. Count calls per pattern before
  building it, and trace them per task ([Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md)).

## Hands-on lab: count model calls per pattern

This mini-lab runs one AtlasMart refund task through seven patterns and counts model and tool calls,
using only the Python standard library (tested with Python 3.14.7). `llm()` is a counter that stands
in for a model call: **a scripted stand-in for an LLM; it shows the control flow, not model
reasoning.** Tools are simulated and the write is only proposed.

1. Save the script as `pattern_calls.py`, run `python3 pattern_calls.py`, and compare.
2. Make the critic reject the first draft (add `r.llm(2)` for a revision and a second review) and see
   the critic line reach 6 calls.
3. Stretch: add a debate pattern with three agents and two rounds and check it against the 8-call
   limit.

```python
READS = ["get_order", "check_refund_eligibility", "search_kb"]
WRITE = "create_refund_request"  # proposed for human approval, never executed here
IN_TOK, OUT_TOK = 3_000, 200     # assumed tokens per model call
P_IN, P_OUT = 0.5, 2.0           # illustrative CU per million tokens
TASKS_PER_DAY, MAX_MODEL_CALLS = 3_000, 8

class Run:
    def __init__(self):
        self.model, self.tools = 0, 0
    def llm(self, n=1):
        self.model += n
    def tool(self, n=1):
        self.tools += n

def deterministic_workflow(r):
    r.tool(3)            # code calls the three reads in a fixed order
    r.llm()              # one model call drafts the explanation
    r.tool()             # code builds the refund proposal from the eligibility result

def react_sequential(r):
    for _ in READS:      # reason -> one tool -> observe, once per read
        r.llm(); r.tool()
    r.llm(); r.tool()    # last call proposes the write

def react_parallel_tools(r):
    r.llm(); r.tool(2)   # call 1 asks for get_order and check_refund_eligibility together
    r.llm(); r.tool()    # call 2 asks for search_kb
    r.llm(); r.tool()    # call 3 proposes the write

def plan_and_execute(r):
    r.llm()              # planner writes a four-step plan
    for _ in READS + [WRITE]:
        r.llm(); r.tool()  # an LLM executor handles each step
    r.llm()              # re-plan check and final summary

def plan_then_run(r):
    r.llm()              # planner emits a small graph of tool calls
    r.tool(3)            # code runs the reads
    r.llm(); r.tool()    # joiner reads the results and proposes the write

def supervisor_workers(r):
    r.llm()              # supervisor splits the task
    for tools in (2, 1, 1):  # orders worker, policy worker, refunds worker
        r.llm(); r.tool(tools)  # worker acts
        r.llm()          # worker summarizes for the supervisor
    r.llm()              # supervisor merges and answers

def react_with_critic(r):
    react_parallel_tools(r)
    r.llm()              # critic checks the proposal (accepted first time)

PATTERNS = [deterministic_workflow, plan_then_run, react_parallel_tools, react_with_critic,
            react_sequential, plan_and_execute, supervisor_workers]

print(f"{'pattern':24} {'model':>5} {'tools':>5}  {'in-cap':6} {'tokens/task':>11} "
      f"{'Mtok/day in/out':>16} {'CU/day':>7}")
for pattern in PATTERNS:
    r = Run()
    pattern(r)
    tin, tout = r.model * IN_TOK, r.model * OUT_TOK
    m_in, m_out = tin * TASKS_PER_DAY / 1e6, tout * TASKS_PER_DAY / 1e6
    cu = m_in * P_IN + m_out * P_OUT
    ok = "yes" if r.model <= MAX_MODEL_CALLS else "NO"
    print(f"{pattern.__name__:24} {r.model:>5} {r.tools:>5}  {ok:6} {tin + tout:>11,} "
          f"{m_in:>8.1f} / {m_out:<5.1f} {cu:>7.2f}")
```

Output of step 1, as run for this page:

```text
pattern                  model tools  in-cap tokens/task  Mtok/day in/out  CU/day
deterministic_workflow       1     4  yes          3,200      9.0 / 0.6      5.70
plan_then_run                2     4  yes          6,400     18.0 / 1.2     11.40
react_parallel_tools         3     4  yes          9,600     27.0 / 1.8     17.10
react_with_critic            4     4  yes         12,800     36.0 / 2.4     22.80
react_sequential             4     4  yes         12,800     36.0 / 2.4     22.80
plan_and_execute             6     4  yes         19,200     54.0 / 3.6     34.20
supervisor_workers           8     4  yes         25,600     72.0 / 4.8     45.60
```

??? question "Hint: what does the table show?"
    Every pattern does the same four tool calls; only the model calls differ, and cost follows them
    exactly (5.7 CU a day per call per task at 3,000 tasks). The deterministic workflow is cheapest
    but only works if every refund follows the same path. The supervisor design sits exactly on the
    8-call limit, so any retry or re-plan would trip it. In step 2 the critic line becomes 6 calls,
    34.20 CU a day, the same as plan-and-execute.

## Knowledge check

1. What does ReAct feed back into each model call, and why does that reduce errors compared with
   reasoning alone?
2. When does plan-and-execute beat ReAct, and when does its plan become a liability?
3. Why is a router a workflow pattern rather than an agent pattern, and why is it the strongest cost
   control?
4. Give two reasons a supervisor-worker design is not justified for AtlasMart's support agent, with
   the cost difference per day.
5. For each AtlasMart tool, would you use human-in-the-loop or human-on-the-loop, and why?

??? success "Answers"
    1. The observation from each action (a tool result). Reasoning grounded in real results does not
       drift on its own invented facts, and errors are visible at the step where they happen.
    2. When tasks are long with independent steps, or the plan should be approved before anything
       runs. It becomes a liability when early results invalidate it, forcing re-planning calls.
    3. Code owns the set of paths; the classifier only picks one. It keeps expensive patterns for the
       inputs that need them: at AtlasMart, 70% of questions never reach the agent.
    4. One domain with six tools and one identity, and tasks of three calls; multi-agent adds
       attack surface and tracing cost. 45.60 versus 17.10 CU a day: 28.5 CU more.
    5. Human-on-the-loop for the four reads (low impact, reversible, monitored); human-in-the-loop for
       `create_refund_request` and `open_carrier_claim` (financial or external commitments), with a
       supervisor above 150.00.

## Architecture discussion questions

1. AtlasMart's finance team wants its own agent to own refunds above the threshold. Would you add it
   as a worker under the support agent, a handoff target, or a separate agent reached by delegation?
   What changes in identity and audit?
2. Trajectory logs show 85% of order-situation tasks use exactly the same two reads. What pattern
   would you move them to, and what would you measure before and after?
3. Under what evidence would you replace the human approval of carrier claims with an LLM critic plus
   human-on-the-loop monitoring?

## Summary

Single-agent patterns differ in how the loop is organized: ReAct decides after every observation,
plan-and-execute plans up front and re-plans on surprises, reflection critiques and retries, and a
router sends each input to the right path. Multi-agent patterns (supervisor-worker, hierarchies,
generator-critic, debate, handoff, swarms) split work across roles and multiply model calls, attack
surface, and tracing effort. Oversight is chosen per action: human-in-the-loop for consequential
writes, human-on-the-loop for reversible, monitored actions. AtlasMart uses a router, one ReAct agent
at about 3 calls per task, and human approval for writes, at 17.1 CU a day for agent tasks against
45.6 for a supervisor-worker design that would add nothing the task needs.

## Related topics

- **Before:** [Agent fundamentals](agent-fundamentals.md);
  [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md);
  [Advanced RAG patterns](../rag-and-vector-search/advanced-rag-patterns.md)
- **Alongside:** [Agent components and runtime](agent-components-and-runtime.md);
  [Agent memory](agent-memory.md); [Tools and actions](tools-and-actions.md);
  [MCP and A2A protocols](mcp-and-a2a-protocols.md);
  [Advanced and long-running agents](advanced-and-long-running-agents.md);
  [Lab 22](../labs/lab-22-human-approval-for-agent-actions.md);
  [Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md);
  [Case study 17](../end-to-end-case-studies/cs-17-customer-support-assistant-with-human-handoff.md);
  [Case study 21](../end-to-end-case-studies/cs-21-multi-agent-research-workflow.md);
  [Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md)
- **Next:** [AI evaluation, observability, safety, and security, including trajectory evaluation](../ai-security-and-governance/index.md);
  [advanced AI architectures and multi-agent collaboration](../emerging-architectures/advanced-ai-architectures.md).

## References

| Source | Type | Checked |
|---|---|---|
| S. Yao et al., [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629) (2022) | Paper | 2026-12-04 |
| L. Wang et al., [Plan-and-Solve Prompting: Improving Zero-Shot Chain-of-Thought Reasoning by Large Language Models](https://arxiv.org/abs/2305.04091) (2023); Y. Shen et al., [HuggingGPT: Solving AI Tasks with ChatGPT and its Friends in Hugging Face](https://arxiv.org/abs/2303.17580) (2023) | Papers | 2026-12-04 |
| A. Madaan et al., [Self-Refine: Iterative Refinement with Self-Feedback](https://arxiv.org/abs/2303.17651) (2023); N. Shinn et al., [Reflexion: Language Agents with Verbal Reinforcement Learning](https://arxiv.org/abs/2303.11366) (2023) | Papers | 2026-12-04 |
| Y. Du et al., [Improving Factuality and Reasoning in Language Models through Multiagent Debate](https://arxiv.org/abs/2305.14325) (2023) | Paper | 2026-12-04 |
| Q. Wu et al., [AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation](https://arxiv.org/abs/2308.08155) (2023) | Paper | 2026-12-04 |
| Anthropic, [Building effective AI agents](https://www.anthropic.com/engineering/building-effective-agents) (routing, parallelization, orchestrator-workers, evaluator-optimizer) | Provider engineering guidance | 2026-12-04 |
| OWASP, Top 10 for LLM Applications 2026: [LLM03:2026 Excessive Agency](https://genai.owasp.org/llm2026/llm032026-excessive-agency/) and [LLM01:2026 Prompt Injection](https://genai.owasp.org/llm2026/llm012026-prompt-injection/) | Standard | 2026-12-04 |
| K. Greshake et al., [Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection](https://arxiv.org/abs/2302.12173) (2023) | Paper | 2026-12-04 |

## Review notes

- Canonical page for D23-T03. Covered in depth: ReAct and plan-and-execute (Figure 1), reflection
  and self-correction, routing, supervisor-worker and hierarchical, generator-critic, handoff
  (Figure 2), human-in versus human-on-the-loop, deterministic workflow versus autonomous agent, and
  the comparison table. Defined only: single versus multi-agent, sequential and parallel composition,
  coordinator-worker (treated as a synonym of supervisor-worker), review-critique (synonym of
  generator-critic), swarm, delegation, debate, collaboration, specialization.
- Checked on 2026-12-04: arXiv abstract titles match every cited paper; Anthropic's page names
  routing, parallelization (sectioning and voting), orchestrator-workers, and evaluator-optimizer as
  workflow patterns and distinguishes workflows from agents. Claims about paper results are kept
  qualitative; no benchmark numbers are quoted.
- New AtlasMart numbers (assumptions, labelled on the page): the 7A router adds no large-model call;
  the refund task in Figure 3 and the mini-lab (order A-1001, eligible up to 89.90, policy chunk
  RET-4); 90 write proposals in the busiest hour (450 × 20%); 1.5 approvals per support agent per
  day; per-pattern costs 17.10, 22.80, 34.20, 45.60 CU a day; 5.7 CU a day per extra model call per
  task; supervisor design 28.5 CU a day (about 855 a month) more.
- The mini-lab was run with Python 3.14.7 and its output pasted verbatim. Step 2's 6 calls and 34.20
  CU follow from the same arithmetic (6 × 3,200 tokens); it was run as a variant. Reconcile the
  approval flow with Lab 22 and D23-T05, and the pattern names with case study 21.
