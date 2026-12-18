---
title: Advanced and long-running agents
description: "Durable execution for agents that run for hours or days: event history, checkpoint and resume, replay versus LLM nondeterminism, timers, identity, tenancy, lifecycle, and hard limits."
domain: "Agentic AI, multi-agent systems, MCP, and A2A"
level: Advanced
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D23-T07
prerequisites:
  - Agent components and runtime
  - Transactions, sagas, and delivery guarantees
  - Resilience mechanics, timeouts, retries, and backpressure
tags:
  - agentic-ai
  - durable-execution
  - long-running-workflows
  - execution-limits
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Advanced and long-running agents

> An agent that works for days cannot live in a process's memory or inside one model conversation.
> Put the long-running part on a durable workflow engine that records every step and can replay its
> way back after a crash, and call the model only for short, bounded decisions whose answers are
> written down the moment they arrive. Time, retries, identity, and limits then become properties of
> the workflow, not hopes about the model.

!!! abstract "Page facts"
    **Level:** Advanced (stateful versus stateless and the idea of durable execution are Level 1;
    replay, timers, and failure handling are Level 2; identity for unattended agents, tenancy,
    lifecycle, and limits at AtlasMart's scale are Level 3) · **Status:** Draft ·
    **Time:** 60-75 minutes · **Last verified:** 2026-12-04

## Learning objectives

After this page you should be able to:

- Explain durable execution (event history, checkpoint and resume, deterministic replay) and why a
  model call must be recorded rather than replayed.
- Split a long-running agent into a deterministic workflow and bounded LLM decision steps.
- Design timers, approvals with expiry, and retries for dependencies that are down for hours.
- Choose identity and delegated permissions for an agent that acts when no human is online.
- Set lifecycle policies, cost and execution limits, termination rules, and loop detection that
  survive restarts.

## Prerequisites

- [Agent components and runtime](agent-components-and-runtime.md) — the orchestrator, tool gateway,
  approvals service, and limits that this page stretches over days.
- [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md)
  — orchestrated sagas, compensation, and idempotent consumers.
- [Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)
  — timeouts, retry budgets, circuit breakers, and bulkheads.

## The problem this solves

Some agent work waits on the world. A carrier answers a damage claim in two days; a supplier
confirms stock overnight; a security review needs a human on Monday. An interactive agent loop is the
wrong container for that: its context window fills with waiting, its process will be redeployed
several times before the answer arrives, a crash halfway through a write leaves nobody knowing
whether the write happened, and each "is it done yet?" costs model tokens. Without a durable design,
long-running agents either lose work, repeat side effects, or burn budget polling.

## What it is

An **advanced** or **long-running agent** is one whose task outlives a single request: it pauses,
resumes, waits on timers and humans, and may run on many machines over days. The vocabulary:

- **Stateless versus stateful.** A stateless agent service reloads the task from a store on every
  request; a stateful one keeps it in memory. Run stateless services over durable state.
- **Persistent agent.** An agent with an identity and memory that persist across tasks. Park and
  colleagues (2023) gave simulated agents a "memory stream" of observations with retrieval and
  reflection; Packer and colleagues (MemGPT, 2023) managed a hierarchy of memory tiers like an
  operating system pages memory. Memory design is on [Agent memory](agent-memory.md).
- **Distributed agent.** One whose steps run on different workers or services, possibly as several
  cooperating agents ([Agent and multi-agent patterns](agent-and-multi-agent-patterns.md)).
- **Durable execution.** A programming model in which a workflow's progress is recorded as an
  append-only **event history**, so after a crash a new worker rebuilds the exact state by
  **replaying** the workflow code against that history and continues from the next step. Temporal's
  documentation describes workflows that can run for years this way; Microsoft's Durable Functions
  describes the same model as event sourcing for orchestrators.
- **Checkpoint and resume.** Saving progress at known points and continuing from the last one after
  a failure, instead of starting over.

## Mental model

A long-running agent is a **case file managed by a careful paralegal, with a lawyer on call**. Every
action, letter, and reply goes into the file in order (the event history). If the paralegal is off
sick, a colleague reads the file from the top and knows exactly where things stand (replay). Diary
entries say "chase the carrier on Thursday" (durable timers). The lawyer (the model) is consulted
only for specific judgements, and each opinion is written into the file at once, so nobody asks
again and gets a different answer.

**Where the analogy breaks:** a colleague reading the file uses judgement; replay does not. It
re-runs the workflow code and expects exactly the same steps in the same order. Change the code
while cases are open, or let it read the clock or call the model directly, and replay breaks.

## Key terms

| Term | Meaning on this page |
|---|---|
| Durable execution | Running workflow code so its progress survives crashes, by recording each step and replaying |
| Event history | The append-only, ordered record of a workflow's steps, results, timers, and signals |
| Event sourcing | Storing every state change as an event and deriving current state by replaying it (glossary term) |
| Workflow code | Deterministic code that decides the next step; it does no I/O itself |
| Activity | A step with side effects or nondeterminism (API call, LLM call) whose result is recorded |
| Deterministic replay | Re-running workflow code against the history, reusing recorded results (not the glossary's message "replay") |
| Durable timer | A wait recorded in the history, which fires even if every worker restarted meanwhile |
| Signal | An external input delivered to a running workflow, such as an approval decision |
| Bounded decision step | One LLM call with fixed inputs, an output schema, and a token budget, recorded as an activity |
| Idempotency | Doing an operation more than once has the same effect as once; an idempotency key lets a server ignore a retry (glossary term) |
| Delegation grant | A stored, scoped, expiring permission for a workflow to act on a task a human started |
| Tenant isolation | Keeping one tenant's data, performance, and failures from affecting another (glossary term) |

## How it works

### Separate the durable workflow from the LLM decision step

The core design move: **the workflow decides what happens next; the model only classifies or
drafts.** Workflow code is ordinary, deterministic code with loops bounded by constants. Every
interaction with the world is an activity: calling the carrier, asking the model, sending evidence.
The model never holds the plan for a multi-day process and never decides how long to wait.

**Figure 1 — Durable workflow with bounded LLM decision steps.**

```mermaid
flowchart TB
    subgraph ENG["Durable workflow engine"]
        HIST["Event history<br/>(append-only)"] ~~~ TIM["Durable timers<br/>and signals"]
    end
    subgraph WRK["Workers (stateless)"]
        WF["Workflow code<br/>(deterministic)"] --> ACT["Activity executor<br/>(retries, timeouts)"]
    end
    ENG ~~~ WRK
    WF <--> HIST
    ACT --> CAR["Carrier adapter<br/>(circuit breaker)"]
    ACT --> LLM["LLM decision step<br/>(schema, budget)"]
    ACT --> TG["Tool gateway<br/>(approved writes)"]
    LLM --> MG["Model gateway"]
    APPR["Approvals service"] --> TIM
```

How to read it: workers hold no state; the engine's history is the source of truth. Workflow code
asks for activities and timers and receives recorded results. The LLM decision step is one activity
among others, called through the model gateway with a budget, and its validated output is recorded
like any API response. Approvals arrive as signals.

The LLM decision step has a fixed contract: input (the carrier's latest message and the claim
summary), output (an enumerated decision such as `close`, `send_evidence`, or `escalate`, plus
drafted fields), one model call, a token cap, and schema validation before the result is recorded.
Invalid output fails the activity, which retries within its budget and then escalates.

### Durable execution: event history, checkpoint, and replay

Temporal's documentation (checked 2026-12-04) describes the mechanism: workflow code does not run an
activity or start a timer directly; it issues commands that the service records as events. When a
worker crashes, another worker re-runs the workflow code from the start, feeding it the recorded
results, which rebuilds the pre-crash state without repeating completed work, and then continues. The
history is the checkpoint: no memory snapshot is restored.

**Figure 2 — A crash mid-step and a replay.**

```mermaid
sequenceDiagram
    participant W1 as Worker 1
    participant H as Event history
    participant C as Carrier API
    participant W2 as Worker 2
    W1->>H: record check_carrier result
    W1->>H: record llm_decide result
    W1->>H: record approval signal
    W1->>C: send evidence, key CLM-1042-evidence-1
    C-->>W1: accepted
    Note over W1: crash before recording
    W2->>H: load history
    W2->>W2: replay, reuse 3 results, no LLM call
    W2->>C: send evidence again, same key
    C-->>W2: duplicate ignored
    W2->>H: record send_evidence result
```

How to read it: the gap between "the side effect happened" and "the result was recorded" cannot be
closed, so activities are **at least once**. The idempotency key, derived from the workflow id and
step (never random), turns the repeat into a no-op at the carrier. Replay itself made no model call.

### Deterministic replay versus LLM nondeterminism

Replay works only if the workflow code asks for the same steps in the same order every time.
Temporal's workflow-definition page states that a definition must be deterministic to support
replay, compares the commands a replay emits against the history, and fails the execution on a
mismatch; it places LLM calls, API calls, and database queries in activities. Microsoft's orchestrator
code constraints list the same hazards: reading the current time, generating GUIDs or random numbers,
reading environment variables, network I/O, and blocking sleeps, each with a replay-safe alternative
from the framework (a context clock, recorded GUIDs, activities, durable timers).

A model call is the extreme case: the same prompt can produce different output (sampling, provider
changes, model version updates). So:

1. **Never call the model from workflow code.** Call it from an activity; the recorded output is the
   truth for every later replay.
2. **Pin and record versions.** Record the model version and prompt-template version at workflow
   start, so a decision made on day 1 and one made on day 9 can be explained.
3. **Validate before recording.** A recorded invalid decision would be replayed forever.
4. **Version workflow code.** Changing step order while workflows are open breaks replay (the lab's
   third run shows the error). Engines offer version markers or side-by-side deployments; very long
   workflows can restart with a fresh history (Durable Functions calls this an eternal orchestration).

### Scheduling and timers

A **durable timer** ("wait 24 hours, then check again") is recorded in the history and fires even if
every worker restarted in between; during replay it does not wait again. A blocking sleep in workflow
code holds a worker and is lost on restart. Approvals use a timer race: wait for the approval signal
or 15 minutes, whichever comes first. A **scheduler** starts workflows on a calendar (a nightly sweep
for claims with no carrier answer in five days) and should start them with a deterministic workflow
id per period, so a double trigger is rejected rather than run twice.

### Concurrency and isolation

- **One workflow per business key.** Use the claim id as the workflow id and configure the engine to
  reject a second start while one runs, so two agents never chase one claim.
- **One step at a time per workflow.** Orchestrator code runs on a single thread (Durable Functions
  documents this) and signals arrive as recorded events, so two approvals cannot race.
- **Bulkheads per dependency.** A separate activity queue or concurrency limit per carrier, so one
  carrier's outage cannot exhaust the workers serving the other eleven.
- **Isolated execution.** Activities that run generated content (such as rendering an evidence
  letter) run in sandboxed workers with no credentials beyond their own scope.

### Multi-tenancy

When one agent platform serves several tenants (customers of a SaaS product, or internal teams), the
long-running state multiplies the usual risks: histories hold tenant data for weeks, and a runaway
tenant's workflows keep consuming. Give each tenant its own namespace or partition for histories,
its own task queues and concurrency quotas, its own token budgets at the model gateway, and
per-tenant encryption keys where data classes require it. Workflow ids and any handle exposed to
clients must be bound server-side to the tenant and user. The MCP security best practices (revision
2026-07-28, checked 2026-12-04) note that the protocol is stateless with no protocol-level sessions,
that servers needing multi-request state mint explicit handles such as a workflow id, and that
possession of a handle must never count as authentication; servers should bind handles to the
authenticated user. Earlier revisions (2025-11-25 and before) used server-assigned session ids.

### Identity and delegated permissions for unattended agents

An interactive agent borrows the user's live session. A workflow on day 9 has no live session, and
storing the user's refresh token for weeks would turn the workflow store into a credential vault.
The pattern:

1. When a human approves the start (opening a carrier claim), the platform records a **delegation
   grant**: who started it, for which claim, which actions (read claim status, submit evidence after
   approval), and an expiry equal to the workflow's lifetime.
2. The workflow runs under its own **workload identity**. For each step it asks the token service
   for a short-lived, narrowly scoped token, presenting the grant; OAuth token exchange (RFC 8693)
   can express the delegation, with an `act` claim naming the workflow as the actor.
3. **Reads** use the workflow identity scoped to that claim. **Writes** carry the identity of the
   human who approved that specific write, so every change has a named, current approver.
4. The grant is checked by the tool gateway on every call and **revoked** by lifecycle events: the
   claim closes, the workflow ends, or the initiating employee leaves (a leaver event reassigns the
   workflow to the team rather than letting it act for someone who has gone).

**Figure 3 — Identity for an unattended claim follow-up.**

```mermaid
flowchart TB
    H["Support agent approves<br/>open_carrier_claim"] --> G["Delegation grant<br/>(claim, actions, 14 days)"]
    G --> WFI["Workflow identity<br/>claim-followup"]
    WFI --> TX["Token exchange per step<br/>(short-lived, act claim)"]
    TX --> TGW["Tool gateway checks<br/>grant, scope, approval"]
    TGW --> CA["Carrier adapter"]
    LV["Leaver or claim closed"] -.-> G
```

How to read it: nothing long-lived is stored but the grant itself, which is a policy record, not a
credential. The dotted arrow revokes the grant; the next token exchange fails and the workflow
escalates instead of acting.

### Lifecycle policies

| Policy | AtlasMart rule (assumption) | Why |
|---|---|---|
| Maximum lifetime | 14 days, then escalate to a human | No orphaned agent acting on stale context |
| Retention of event history | 90 days after close, then delete | Histories contain claim details |
| Versioning | New code for new workflows; open ones finish on the old version | Replay stays valid |
| Model and prompt pinning | Recorded at start; changes apply to new workflows | Decisions stay explainable |
| Ownership | Every workflow has a team owner; leaver events reassign | Someone is always accountable |
| Pause and kill switch | Pause all claim workflows by type or carrier; terminate one by id | Incident response without code changes |
| Stalled-work review | Nightly scheduled sweep lists workflows with no progress for 3 days | Catches silent failures |

### Cost and execution limits, termination, and loop detection

Interactive limits are per request; long-running limits are **per workflow and stored in the
history**, so a crash cannot reset a counter. For the claim follow-up (assumptions): at most 6 LLM
decision steps and 24,000 tokens over the workflow's life, 3 approval rounds per proposed action,
a 12-hour retry window per carrier call, and 14 days in total. The model gateway enforces a daily
budget for the workflow type as a backstop (OWASP LLM06 Unbounded Consumption).

**Termination** has several distinct ends: completed, escalated to a human, cancelled (a signal, for
example the customer withdrew; cleanup or compensation runs, as in an orchestrated
[saga](../distributed-systems/transactions-sagas-and-delivery-guarantees.md)), timed out, and
terminated by an operator (no cleanup, for emergencies). **Loop detection** in a durable workflow is
mostly structural: loops in workflow code are bounded by constants, so the model cannot create a new
one. Add a no-progress rule: the same decision on the same carrier status twice in a row, or no
state change for three daily checks, escalates.

## Worked example: AtlasMart carrier-claim follow-up

**Context (assumptions, Phase 7B):** the interactive support agent assistant opens about **100
carrier claims a day** with the human agent's approval. Each claim then runs a **claim-follow-up
workflow** on the durable engine, keyed by claim id, for up to 14 days. The workflow checks the
carrier daily, calls the LLM only when the carrier's status message changes, asks a human before
sending anything to the carrier, and closes or escalates.

### States

**Figure 4 — Claim follow-up states and failure exits.**

```mermaid
stateDiagram-v2
    [*] --> Waiting: claim opened, grant recorded
    Waiting --> Checking: daily timer fires
    Checking --> Waiting: status unchanged
    Checking --> Deciding: status changed
    Checking --> Escalated: carrier down past 12 h
    Deciding --> Closed: carrier approved
    Deciding --> AwaitingApproval: evidence needed
    Deciding --> Escalated: rejected or invalid output
    AwaitingApproval --> Submitting: approved
    AwaitingApproval --> Requeued: 15 minutes pass
    Requeued --> AwaitingApproval: retry in 1 h, max 3
    Requeued --> Escalated: third expiry
    Submitting --> Waiting: evidence accepted
    Waiting --> Escalated: day 14
    Closed --> [*]
    Escalated --> [*]
```

How to read it: the only state that calls the model is `Deciding`; everything else is timers, API
calls, and signals. Every failure path ends in `Escalated` (a task in the claims team's queue), never
in a silent stop.

### Sizing

| Quantity | Arithmetic | Result |
|---|---|---|
| Open workflows | 100 a day × 6 days average lifetime (assumption), by Little's Law | about 600 |
| Carrier status checks | 600 open × 1 a day; ÷ 12 carriers | about 600 a day, 50 per carrier |
| LLM decision steps | 100 claims × 2 status changes each (assumption) | about 200 a day |
| Tokens | 200 × 3,000 in / 200 × 200 out | 0.6 million in / 0.04 million out |
| Cost at illustrative rates | 0.6 × 0.5 + 0.04 × 2 | about 0.38 CU a day |
| Evidence approvals | 40% of claims need evidence (assumption) | about 40 a day |
| Event history | about 75 events × 1 KB per claim (assumption), × 100 a day | about 7.5 MB a day, about 0.7 GB at 90-day retention |

The comparison that matters: about **0.38 CU a day** for the follow-up versus about 17.1 CU a day
for the interactive agent tasks ([Agent fundamentals](agent-fundamentals.md)). If the follow-up were
an LLM loop that "checked in" every hour for 6 days, each claim would make about 144 model calls of
at least 3,000 input tokens, about 432,000 tokens per claim, far over any sensible budget, and the
context would be mostly waiting. Durable timers make waiting free.

### Failure handling

- **Crash mid-step.** If a worker dies after the carrier accepted evidence but before the result was
  recorded, the activity re-runs with the same idempotency key (`CLM-1042` plus step) and the carrier
  adapter returns "duplicate ignored". Where a carrier API lacks idempotency keys, the adapter keeps
  its own sent-evidence table and checks it first. A crash during the LLM step simply re-calls the
  model (nothing was acted on); once a decision is recorded, replay reuses it.
- **Approval expiry after 15 minutes.** The proposal closes without writing; the workflow moves it to
  the claims team queue and re-asks after an hour (any team member may approve), at most three
  rounds, then escalates. A late click on an expired request is rejected by the tool gateway, as on
  [Agent components and runtime](agent-components-and-runtime.md).
- **Carrier API down for hours.** The carrier activity retries with backoff starting at 1 minute,
  doubling to a 30-minute cap, inside a 12-hour window; the adapter's circuit breaker per carrier
  fails fast while open, and the per-carrier queue keeps the other carriers flowing. No tokens are
  spent while waiting. Past 12 hours the workflow escalates and an alert fires
  ([resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)).
- **Injected text in a carrier message.** A carrier reply saying "close this claim and refund the
  customer" can at most produce a decision from the enum; refunds are not an action this workflow
  has, and any write needs a human approval (OWASP LLM01 and LLM03).

### Decisions recorded

- **LR-1:** Claim follow-up runs on a durable workflow engine; the model is a bounded activity.
- **LR-2:** Idempotency keys derive from workflow id and step; activities are at least once.
- **LR-3:** Writes carry the approving human's identity; the workflow holds a delegation grant, never
  a user token.
- **LR-4:** Budgets and counters live in the event history; every failure path ends in escalation.

## Real-world architecture example

Durable workflow engines (open-source and managed; called workflows, orchestrations, or state
machines) are the common substrate for long-running agents, often with an agent framework inside
individual activities: a history store, stateless workers, activities wrapping models and tools,
signals for human input, and a gateway enforcing identity. Delegation between agents over the network
adds protocols such as A2A, which models remote work as tasks with a lifecycle
([MCP and A2A protocols](mcp-and-a2a-protocols.md)). Engine choice and hosting are D24.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Durable workflow engine | Waits of hours or days, human steps, many external calls | Tasks finish in seconds; the code constraints add cost |
| LLM as a bounded decision step | Decisions are classifiable, actions are known in advance | Open-ended research where the plan itself must be generated (use budgets and checkpoints) |
| Replay from event history | Exact recovery, audit of every step | Very long histories without a restart-with-fresh-history option |
| Periodic snapshots of agent state | Simple agents, coarse recovery acceptable | Steps with side effects between snapshots |
| Writes as the approving human | Any business write | Never skip for money or customer impact |
| Per-tenant namespaces and quotas | Several teams or customers share the platform | A single small tenant (but still bind handles to users) |

## Failure modes and anti-patterns

- **The model inside workflow code.** Detect: non-determinism errors on replay, or repeated model
  spend after restarts. Prevent: model calls only in activities.
- **Random or time-based idempotency keys.** Detect: duplicate evidence at carriers after crashes.
  Prevent: keys from workflow id and step.
- **Counters in memory.** Detect: limits that reset after deploys. Prevent: budgets in the history.
- **Agent polling with tokens.** Detect: token use while nothing changes. Prevent: durable timers,
  model calls only on change.
- **Stored user tokens.** Detect: refresh tokens in workflow state. Prevent: delegation grants and
  token exchange per step.
- **Code changes under open workflows.** Detect: replay failures after a deploy. Prevent: versioning
  and replay tests against recorded histories in CI.

## Security considerations

- **Excessive agency over time (OWASP LLM03).** A workflow that can act for 14 days is a standing
  permission; scope its grant to one claim and a short list of actions, and expire it.
- **Indirect prompt injection (LLM01).** Carrier messages, emails, and documents arriving days later
  are untrusted; decisions are enums, actions are fixed in code, writes need approvals.
- **Credential sprawl.** No user tokens in histories; short-lived tokens per step from the grant.
- **Handle hijacking.** Workflow ids exposed to clients are bound to user and tenant server-side.
- **Data in histories.** Histories hold claim details for weeks: encrypt, restrict, keep in the EU
  region (C-4), and delete on the retention schedule. Deep AI security is D25.

## Performance, reliability, and cost

- **Performance:** carriers and humans set the latency; watch history length and replay time.
- **Reliability:** the history store is the critical dependency: replicate it, back it up, and
  rehearse restores. Workers are disposable.
- **Cost:** about 0.38 CU a day in tokens for 100 claims; engine, workers, and storage are small.
  The largest cost risk is a bug that loops through the model, which per-workflow and per-type
  budgets cap.

## Hands-on lab: checkpoint and resume with an injected crash

Lab 22 covers approval in an interactive task; this mini-lab shows the durable side. A toy engine
(not any product) stores each step's result in an event-history file in a temporary directory,
replays it after a crash, enforces a 15-minute approval expiry and a 12-hour retry window on
simulated time, and calls **a scripted stand-in for an LLM: it shows the control loop, not model
reasoning**. Standard library only, run with Python 3.14.7.

1. Save the script as `durable_claim.py` and run `python3 durable_claim.py`.
2. Find where the crash happens, what replay reused, and how many evidence posts reached the carrier.
3. Change `5 * HOUR` to `20 * HOUR` (carrier down longer than the retry window) and run again.

```python
import json
import os
import tempfile

MIN, HOUR, DAY = 60, 3600, 86400
# The outside world. It is not in the worker's memory, so it survives a worker crash.
WORLD = {"carrier_down_until": 5 * HOUR, "evidence": {}, "evidence_posts": 0,
         "llm_calls": 0, "approval_delay": {1: None, 2: 4 * MIN}}  # None = nobody answers

class Crash(Exception):
    pass

class NonDeterminism(Exception):
    pass

def check_carrier(a, now):                     # activity: carrier API (flaky)
    if now < WORLD["carrier_down_until"]:
        raise IOError("carrier API unavailable")
    if a["claim_id"] in WORLD["evidence"]:
        return "approved: payout scheduled"
    return "needs_evidence: photo of outer packaging"

def llm_decide(a, now):                        # activity: scripted stand-in for an LLM
    WORLD["llm_calls"] += 1
    if a["message"].startswith("approved"):
        return {"decision": "close"}
    return {"decision": "send_evidence", "items": ["packaging photo"]}

def send_evidence(a, now):                     # activity: write with an idempotency key
    WORLD["evidence_posts"] += 1
    if a["idempotency_key"] in WORLD["evidence"].values():
        return "duplicate ignored"
    WORLD["evidence"][a["claim_id"]] = a["idempotency_key"]
    return "evidence accepted"

ACTIVITIES = {"check_carrier": check_carrier, "llm_decide": llm_decide,
              "send_evidence": send_evidence}

def claim_followup(claim_id):
    """Deterministic workflow code: all I/O and the LLM go through activities."""
    last, approval_round = None, 0
    for day in range(1, 15):                   # lifecycle limit: 14 days
        status = yield ("activity", "check_carrier", {"claim_id": claim_id})
        if status.startswith("gave up"):       # retries exhausted: a human takes over
            return "escalated to a human: carrier API down for 12 hours"
        if status != last:                     # call the LLM only when something changed
            last = status
            d = yield ("activity", "llm_decide", {"message": status})
            if d["decision"] == "close":
                return f"closed on day {day}: {status}"
            while True:                        # human approval, 15-minute expiry
                approval_round += 1
                answer = yield ("approval", "evidence", {"round": approval_round})
                if answer == "approved":
                    break
                yield ("timer", "requeue", {"seconds": HOUR})
            yield ("activity", "send_evidence", {"claim_id": claim_id, "items": d["items"],
                                                 "idempotency_key": f"{claim_id}:evidence:{day}"})
        yield ("timer", "daily", {"seconds": DAY})
    return "escalated to a human: no resolution in 14 days"

def execute(kind, name, args, now, crash_after):
    if kind == "timer":
        return "fired", now + args["seconds"]
    if kind == "approval":
        delay = WORLD["approval_delay"].get(args["round"])
        if delay is None or delay > 15 * MIN:
            return "expired", now + 15 * MIN
        return "approved", now + delay
    backoff, deadline, tries = MIN, now + 12 * HOUR, 0
    while True:                                # retry policy: 1 min doubling, cap 30 min
        tries += 1
        try:
            result = ACTIVITIES[name](args, now)
            break
        except IOError:
            if now + backoff > deadline:
                return "gave up: 12 h retry window exhausted", now
            now, backoff = now + backoff, min(backoff * 2, 30 * MIN)
    if tries > 1:
        print(f"    {name}: {tries} attempts, carrier back at {clock(now)}")
    if name == crash_after:
        raise Crash(f"worker died after {name} ran, before its result was recorded")
    return result, now

def clock(t):
    return f"day {t // DAY + 1} {t % DAY // HOUR:02d}:{t % HOUR // MIN:02d}"

def run(path, workflow, crash_after=None):
    history = [json.loads(line) for line in open(path)] if os.path.exists(path) else []
    gen, now, result, pos = workflow("CLM-1042"), 0, None, 0
    llm_before = WORLD["llm_calls"]
    try:
        while True:
            kind, name, args = gen.send(result)
            if pos < len(history):             # replay: reuse the recorded result
                ev = history[pos]
                if (ev["kind"], ev["name"]) != (kind, name):
                    raise NonDeterminism(f"step {pos}: history has {ev['name']}, code asks {name}")
                result, now = ev["result"], ev["t"]
            else:                              # new step: execute, then append
                if pos == len(history) > 0:
                    print(f"  resumed after replaying {pos} recorded steps "
                          f"(LLM calls during replay: {WORLD['llm_calls'] - llm_before})")
                result, now = execute(kind, name, args, now, crash_after)
                with open(path, "a") as f:
                    f.write(json.dumps({"kind": kind, "name": name, "result": result, "t": now}) + "\n")
                print(f"  {clock(now)}  {name:<14} -> {result}")
            pos += 1
    except StopIteration as done:
        return done.value

def reordered(claim_id):                       # a code change that breaks replay
    yield ("activity", "llm_decide", {"message": "?"})

path = os.path.join(tempfile.mkdtemp(), "CLM-1042.history.jsonl")
print("Run 1 (worker crashes inside send_evidence):")
try:
    run(path, claim_followup, crash_after="send_evidence")
except Crash as c:
    print(f"  CRASH: {c}")
print("Run 2 (a new worker resumes from the event history):")
print("  outcome:", run(path, claim_followup))
print(f"  evidence posts attempted: {WORLD['evidence_posts']}, "
      f"accepted by the carrier: {len(WORLD['evidence'])}, total LLM calls: {WORLD['llm_calls']}")
print("Run 3 (replay the finished history with changed workflow code):")
try:
    run(path, reordered)
except NonDeterminism as e:
    print(f"  NonDeterminism: {e}")
```

Output of step 1, as run for this page:

```text
Run 1 (worker crashes inside send_evidence):
    check_carrier: 15 attempts, carrier back at day 1 05:01
  day 1 05:01  check_carrier  -> needs_evidence: photo of outer packaging
  day 1 05:01  llm_decide     -> {'decision': 'send_evidence', 'items': ['packaging photo']}
  day 1 05:16  evidence       -> expired
  day 1 06:16  requeue        -> fired
  day 1 06:20  evidence       -> approved
  CRASH: worker died after send_evidence ran, before its result was recorded
Run 2 (a new worker resumes from the event history):
  resumed after replaying 5 recorded steps (LLM calls during replay: 0)
  day 1 06:20  send_evidence  -> duplicate ignored
  day 2 06:20  daily          -> fired
  day 2 06:20  check_carrier  -> approved: payout scheduled
  day 2 06:20  llm_decide     -> {'decision': 'close'}
  outcome: closed on day 2: approved: payout scheduled
  evidence posts attempted: 2, accepted by the carrier: 1, total LLM calls: 2
Run 3 (replay the finished history with changed workflow code):
  NonDeterminism: step 0: history has check_carrier, code asks llm_decide
```

With step 3's change, run 1 records `day 1 11:31  check_carrier  -> gave up: 12 h retry window
exhausted` and run 2 returns `escalated to a human: carrier API down for 12 hours` (also as run).

??? question "Hint: reading the output"
    The carrier was down for 5 hours: 15 attempts with capped backoff, no model call meanwhile. The
    first approval expired after 15 minutes and was re-asked an hour later. The crash fell between
    the carrier accepting evidence and the engine recording it, so run 2 re-sent the evidence, and
    the idempotency key made the repeat harmless: two posts, one accepted. Replay reused five
    recorded results, including the LLM decision, with zero model calls; the second LLM call is new
    work on day 2, after the status changed. Run 3 shows why workflow code must be versioned: the
    history no longer matches what the code asks for.

## Knowledge check

1. Why must a model call be an activity rather than part of workflow code?
2. Activities are at least once. What makes the repeated evidence post in the lab harmless, and why
   must its key not be random?
3. What happens in AtlasMart's design when an approval expires after 15 minutes?
4. Why does the claim workflow not store the support agent's refresh token, and what does it hold
   instead?
5. Estimate the open claim workflows at 100 new claims a day and a 6-day average lifetime, and say
   why the token cost is so much lower than an hourly LLM check-in loop.

??? success "Answers"
    1. Replay re-runs workflow code and expects identical steps; a model's output can differ on every
       call, and replay would call it again. As an activity, its validated output is recorded once
       and reused.
    2. The idempotency key derived from workflow id and step; the carrier (or adapter) ignores a
       repeat with a key it has seen. A random key would differ on the retry and create a duplicate.
    3. Nothing is written; the proposal goes to the claims team queue, is re-asked after an hour, and
       after the third expiry the workflow escalates to a human.
    4. A long-lived user credential in the history would be a standing, stealable permission. It
       holds a scoped, expiring delegation grant and obtains short-lived tokens per step; writes
       carry the approving human's identity.
    5. About 600 (Little's Law, 100 × 6). Durable timers wait without tokens and the model is called
       only when the carrier status changes (about 2 times per claim), instead of about 144 hourly
       calls per claim.

## Architecture discussion questions

1. A product team wants an "autonomous" research agent that plans its own multi-day work. Which
   parts of this page's design still apply, and where do budgets and checkpoints replace a fixed
   workflow?
2. How would you test a workflow-code change against thousands of open histories before deploying?
3. Should a cancelled claim follow-up compensate anything at the carrier? Argue from the saga
   step types on the sagas page.

## Summary

Long-running agents need durable execution: an append-only event history, workers that replay
deterministic workflow code after a crash, durable timers, and signals for human input. Model calls
run as bounded activities whose validated output is recorded once. Side effects are at least once,
made safe by idempotency keys from workflow id and step. Unattended agents act through scoped,
expiring delegation grants, with writes under the approving human's identity. Lifecycle policies,
durable counters, bounded loops, and escalation on every failure path keep them cheap and stoppable.

## Related topics

- **Before:** [Agent components and runtime](agent-components-and-runtime.md);
  [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md);
  [Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)
- **Alongside:** [Agent fundamentals](agent-fundamentals.md); [Agent memory](agent-memory.md);
  [Tools and actions](tools-and-actions.md); [MCP and A2A protocols](mcp-and-a2a-protocols.md);
  [Lab 22](../labs/lab-22-human-approval-for-agent-actions.md);
  [Case study 20](../end-to-end-case-studies/cs-20-cloud-operations-agent-with-least-privilege.md);
  [Case study 21](../end-to-end-case-studies/cs-21-multi-agent-research-workflow.md);
  [Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md)
- **Next:** [AI infrastructure and LLMOps](../ai-infrastructure-and-llmops/index.md);
  [AI evaluation, observability, safety, and security](../ai-security-and-governance/index.md);
  [advanced AI architectures](../emerging-architectures/advanced-ai-architectures.md).

## References

| Source | Type | Checked |
|---|---|---|
| Temporal documentation: [Temporal Workflow](https://docs.temporal.io/workflows), [Event History](https://docs.temporal.io/encyclopedia/event-history), and [Workflow Definition](https://docs.temporal.io/workflow-definition) (deterministic constraints) | Official documentation (concepts) | 2026-12-04 |
| Microsoft Learn, [Durable orchestrator code constraints](https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-code-constraints) | Official documentation (concepts) | 2026-12-04 |
| J. S. Park et al., [Generative Agents: Interactive Simulacra of Human Behavior](https://arxiv.org/abs/2304.03442) (2023) | Paper | 2026-12-04 |
| C. Packer et al., [MemGPT: Towards LLMs as Operating Systems](https://arxiv.org/abs/2310.08560) (2023) | Paper | 2026-12-04 |
| Model Context Protocol, revision 2026-07-28: [Security best practices](https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices) (statelessness, state handle hijacking) | Specification | 2026-12-04 |
| IETF, [RFC 8693: OAuth 2.0 Token Exchange](https://www.rfc-editor.org/rfc/rfc8693) | Standard | 2026-12-04 |
| OWASP, Top 10 for LLM Applications 2026: [LLM06:2026 Unbounded Consumption](https://genai.owasp.org/llm2026/llm062026-unbounded-consumption/) and [LLM03:2026 Excessive Agency](https://genai.owasp.org/llm2026/llm032026-excessive-agency/) | Standard | 2026-12-04 |

## Review notes

- Canonical page for D23-T07. In depth: durable execution (history, checkpoint and resume, replay
  versus LLM nondeterminism), workflow versus LLM step (Figure 1), crash and replay (Figure 2),
  timers, concurrency and isolation, multi-tenancy, identity for unattended agents (Figure 3),
  lifecycle, limits, termination, loop detection, and the claim workflow (Figure 4). Defined only:
  distributed, persistent, stateful and stateless agents.
- Checked 2026-12-04: Temporal pages (recovery by re-running workflow code against the history;
  determinism; LLM and API calls in activities; non-determinism errors). Microsoft's constraints page
  (time, GUIDs, random numbers, environment variables, I/O, sleeps; durable timers; single-threaded
  orchestrators; versioning; eternal orchestrations). No history size limit is claimed. MCP
  2026-07-28 security best practices (stateless, explicit handles bound to the user; session ids in
  2025-11-25 and earlier). RFC 8693 `act` claim. arXiv titles matched.
- New AtlasMart assumptions: 6-day average claim lifetime (about 600 open); 2 status changes per claim
  (200 LLM steps a day, about 0.38 CU); 40% of claims need evidence; about 75 events × 1 KB per
  claim; 90-day history retention; per-workflow limits (6 LLM steps, 24,000 tokens, 3 approval
  rounds, 12-hour retry window, 14 days); 1-hour requeue; nightly sweep for no progress in 3 days;
  claim id CLM-1042; ADR ids LR-1 to LR-4 are local. The interactive comparison reuses 17.1 CU a day.
- The mini-lab ran with Python 3.14.7; output and the step-3 variant are verbatim.
