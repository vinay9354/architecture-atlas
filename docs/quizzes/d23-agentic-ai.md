---
title: "Quiz: Agentic AI, multi-agent systems, MCP, and A2A (D23)"
description: "Twelve self-assessment questions across three levels for agentic AI, with hidden answers and links back to the pages."
domain: "Agentic AI, multi-agent systems, MCP, and A2A"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - agentic-ai
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Agentic AI, multi-agent systems, MCP, and A2A (D23)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use the
AtlasMart support agent assistant that runs through the D23 pages (3,000 agent tasks a day, six
tools, approvals for writes); nothing here tests framework names or protocol trivia.

!!! abstract "Quiz facts"
    **Covers:** D23-T01 to D23-T07 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** A team calls its ticket system "an agent" because it classifies each ticket with a language
model and then routes it to a queue. Is it an agent? Say what property decides, and why autonomy is
described as a design choice rather than a property of the model.

??? success "Answer"
    No: it is a deterministic workflow with a model call as one step. The deciding property is who
    owns the control flow: in a workflow, code fixes what runs next; in an agent, the model chooses
    the next tool call in a loop, inside limits that code enforces. Autonomy (how much the agent may
    do without a human decision inside the loop) is set per tool by the system around the model, so
    the same model can sit behind a suggestion-only assistant or a bounded autonomous agent.
    ([Agent fundamentals](../agentic-ai/agent-fundamentals.md))

**2.** Distinguish episodic, semantic, and procedural memory, and explain why AtlasMart deliberately
does not build episodic memory into its support agent assistant.

??? success "Answer"
    Episodic memory records experiences (what happened in past tasks); semantic memory holds facts
    about the world or a person (a support agent's preferred answer format); procedural memory holds
    how to act (the system prompt, tool policies, reviewed team notes). AtlasMart skips episodic agent
    memory because the audit log and trace store already hold what happened, under their own
    retention, and evaluation reads them there; domain facts belong in the versioned knowledge base.
    ([Agent memory](../agentic-ai/agent-memory.md))

**3.** What does MCP connect, what does A2A connect, and what is the unit of work in each? When should
a capability on "the other side" be treated as a tool rather than as a remote agent?

??? success "Answer"
    MCP connects an AI application to tools, data, and prompt templates; the unit of work is one
    request (a tool call or resource read) against a published schema. A2A connects an agent to another
    agent as peers; the unit is a task with a lifecycle, possibly long-running, and the other side is
    opaque. If the other side is a deterministic function (no planning, no questions back), expose it
    as an MCP tool or plain API; an "agent" that never plans is the A2A anti-pattern.
    ([MCP and A2A protocols](../agentic-ai/mcp-and-a2a-protocols.md))

**4.** Name the three tool risk classes the pages use, and explain why AtlasMart puts its reads under
human-on-the-loop oversight but its writes under human-in-the-loop.

??? success "Answer"
    Read (no state change, safe to retry), write (changes state but can be compensated, such as
    cancelling a pending refund request), and irreversible (money paid out, a message sent, data
    deleted without a backup). Reads are low impact and reversible, so supervisors watch dashboards
    and can suspend the agent. `create_refund_request` and `open_carrier_claim` are financial or
    external commitments, so a human approves each before it runs, plus a supervisor above 150.00.
    ([Tools and actions](../agentic-ai/tools-and-actions.md) and
    [Agent and multi-agent patterns](../agentic-ai/agent-and-multi-agent-patterns.md))

## Level 2 — Apply

**5.** Someone proposes removing the router and sending all 10,000 daily questions through the agent
"for consistency". Using the pages' token assumptions (agent task 9,000 input and 600 output tokens;
RAG answer 2,650 and 250; `p_in = 0.5 CU`, `p_out = 2 CU` per million), compare the daily model cost
with the mixed design.

??? success "Answer"
    Everything as an agent task: 10,000 × 9,000 = 90 million input and 10,000 × 600 = 6 million output
    tokens, so 90 × 0.5 + 6 × 2 = 45 + 12 = 57 CU a day. Mixed design: 70% RAG (7,000 × 2,650 =
    18.55M in, 1.75M out, 12.78 CU) plus 30% agent (27M in, 1.8M out, 17.10 CU) = 29.88 CU a day.
    Against the 7A all-RAG baseline of 18.25 CU, that is about +212% versus +64%, and the extra spend
    buys nothing for policy questions, which also gain latency and tool permissions they do not need.
    ([Agent fundamentals](../agentic-ai/agent-fundamentals.md))

**6.** The runtime has 3 replicas with 20 asynchronous slots each. The busiest hour brings 450 tasks.
Is that enough if every task ran to its 120-second limit and one replica failed? Why do pending
approvals not change the answer?

??? success "Answer"
    Arrival rate 450 ÷ 3,600 = 0.125 tasks a second. Little's Law at the 120-second limit:
    0.125 × 120 = 15 tasks in flight (about 1.9 at the typical 15 seconds). Losing a replica leaves
    2 × 20 = 40 slots, well above 15. Approvals are parked in the approvals service and session state,
    not in a worker: even if all 90 busiest-hour proposals ran to the 15-minute expiry,
    0.025 × 900 = 22.5 would be open, and none holds a slot.
    ([Agent components and runtime](../agentic-ai/agent-components-and-runtime.md))

**7.** Each of the six tool definitions takes about 150 tokens and is sent on every model call. How
many input tokens and CU a day do the schemas cost, what share of input is that, and what two levers
reduce it?

??? success "Answer"
    6 × 150 = 900 tokens per call; 900 × 3 calls × 3,000 tasks = 8.1 million input tokens a day,
    8.1 × 0.5 = 4.05 CU a day, which is 900 of the 3,000 input tokens per call, about 30%. Levers:
    expose only the tools a task needs (no write tools for a pure tracking question, which is also a
    security control), and keep `tools/list` in a deterministic order so the stable prompt prefix can
    be cached.
    ([Tools and actions](../agentic-ai/tools-and-actions.md) and
    [MCP and A2A protocols](../agentic-ai/mcp-and-a2a-protocols.md))

**8.** A colleague wants carrier-claim follow-up to be an agent loop that checks in every hour instead
of a durable workflow. With about 600 claims open at once and 3,000 input tokens per model call,
estimate the daily input tokens of the hourly loop and compare with the durable design.

??? success "Answer"
    Hourly loop: 600 open × 24 checks × 3,000 = 43.2 million input tokens a day, 43.2 × 0.5 = 21.6 CU
    before output tokens (about 432,000 input tokens per claim over a 6-day life). Durable design: the
    model runs only when the carrier status changes, about 2 times per claim, so 200 calls a day,
    0.6M in and 0.04M out, 0.6 × 0.5 + 0.04 × 2 = about 0.38 CU a day. Durable timers make waiting
    free; the loop's context would be mostly waiting.
    ([Advanced and long-running agents](../agentic-ai/advanced-and-long-running-agents.md))

## Level 3 — Architect

**9.** Finance wants to own refunds above the 150.00 threshold with its own agent, its own tools, and
its own release cycle. Should AtlasMart move to a supervisor-worker design? What does a strong answer
contain?

??? success "Answer"
    Decision: keep the router plus single ReAct agent for the support domain, and delegate only the
    over-threshold refund to finance's agent (an A2A delegation if it is an independent agent), rather
    than wrapping everything in a supervisor. Drivers: this is the case the page names for revisiting
    multi-agent (separate team, separate permissions); a full supervisor costs 45.60 versus 17.10 CU a
    day and adds attack surface. Trade-off accepted: another trust boundary, so the delegated work must
    carry the end user's identity and narrow scopes (no authority laundering) plus a structured handoff
    summary. Would change: if finance exposed plain functions, model them as tools instead.
    ([Agent and multi-agent patterns](../agentic-ai/agent-and-multi-agent-patterns.md))

**10.** Design the write path for shared procedural memory ("carrier-07 claims need the tracking
number first") so that it helps every support agent without becoming a persistent-injection channel.

??? success "Answer"
    A strong answer: no automatic writes to shared memory; any agent or the assistant may propose, a
    supervisor who is not the proposer approves; proposals carry provenance and are rejected if they
    hold customer data, ids, or instruction-like text from tool results; unreviewed proposals expire
    (14 days), approved notes expire or are re-approved (12 months, 90-day review); reads filter by
    scope inside the store before ranking, using the human's identity; policy such as thresholds is
    enforced in services, never by memory. Trade-off: review effort and slower learning. Would change:
    high-volume, low-risk personal preferences can be self-edited without review.
    ([Agent memory](../agentic-ai/agent-memory.md))

**11.** Support operations asks for refunds under 20.00 to run without approval to cut approval load.
How do you respond, and what would you require before agreeing?

??? success "Answer"
    First, test the premise: 600 proposals across 400 agents is 1.5 approvals per agent a day, which
    the pages judge no threat of approval fatigue. If the move still makes sense, it is a reviewed
    change from autonomy level 2 to level 3 for that tool, requiring evaluation evidence that unattended
    refunds are correct, a value limit enforced in the tool gateway, idempotency keys, a compensation
    path, sampling review and monitoring, and the suspend switch. Approvals that remain stay bound to an
    argument hash with expiry. Without this it is excessive autonomy (OWASP LLM03). Would change:
    irreversible or customer-visible effects keep human-in-the-loop regardless of amount.
    ([Agent fundamentals](../agentic-ai/agent-fundamentals.md) and
    [Agent components and runtime](../agentic-ai/agent-components-and-runtime.md))

**12.** A product manager wants a goal-oriented, persistent agent that pursues "keep carrier claims
under five days old" with its own memory, replacing the claim-follow-up workflow. Evaluate the
proposal.

??? success "Answer"
    Decision: keep a task-oriented durable workflow with the model as a bounded activity (the
    `Deciding` step), and report claim age as a metric. Drivers: goal-oriented agents are far harder to
    bound, test, and govern; replay needs deterministic workflow code, so model calls live in
    activities; idempotency keys come from workflow id and step; budgets live in the event history;
    the workflow holds a delegation grant, never a stored user token; every failure path escalates.
    Trade-off: less adaptivity. Would change: open-ended work whose plan must be generated, with
    budgets, checkpoints, an owner, and review in place.
    ([Advanced and long-running agents](../agentic-ai/advanced-and-long-running-agents.md) and
    [Agent fundamentals](../agentic-ai/agent-fundamentals.md))

## Scoring yourself

- 10-12 explained without opening the answers: move on to AI infrastructure and evaluation, then try
  [Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md) to see the cost numbers in traces.
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 22](../labs/lab-22-human-approval-for-agent-actions.md) to make approval binding concrete.
- Under 6: start again from [Agent fundamentals](../agentic-ai/agent-fundamentals.md) and build the
  loop yourself in [Lab 21](../labs/lab-21-tool-calling-agent.md) rather than only reading.

## Review notes

- Questions 5, 6, 7, and 8 depend on Phase 7B assumptions (3,000 tasks a day, 450 in the busiest hour,
  15 s active time, 150 tokens per tool, 6-day claim life, 2 status changes per claim, illustrative CU
  rates). Re-check them if those assumptions are re-tuned.
- Question 8's hourly-loop daily figure (43.2 million tokens, 21.6 CU) is derived here from the page's
  600 open claims and 3,000 tokens per call; the page itself states only the per-claim 432,000 tokens.
- Question 9 extends the patterns page's "revisit multi-agent" condition with A2A delegation, which
  the MCP and A2A page supports for an independent agent with its own owner and release cycle.
