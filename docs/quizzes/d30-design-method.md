---
title: "Quiz: Architecture design method (D30)"
description: "Twelve self-assessment questions across three levels for the twelve-step design method and AI system design decisions, with hidden answers and links back to the pages."
domain: "Architecture design method"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - system-design-exercises
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Architecture design method (D30)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use
the AtlasMart Order Tracking System traced through all twelve steps and the AtlasMart support agent
assistant's AI decisions; they test how to apply the method, not the order of the list by rote.

!!! abstract "Quiz facts"
    **Covers:** D30-T01 to D30-T02 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** The twelve steps are "a dependency order, not a waterfall". What does the order guarantee,
and why is a design that never loops back to an earlier step a warning sign?

??? success "Answer"
    The order guarantees that no decision is made before its input exists: no store before the
    access patterns and the estimate, no style before the boundaries and data are known. Loops back
    are the method working: the estimate contradicts a requirement, data ownership moves a boundary,
    a cost reopens scope. A design with no loops usually means the later steps (resilience, cost)
    were not taken seriously enough to test the earlier ones.
    ([The architecture design method](../system-design-exercises/design-method.md))

**2.** Why does the method place "select the architecture style" at step 7, after contracts and
data, when many teams start with it?

??? success "Answer"
    The style should be a consequence of the requirements, the numbers, the boundaries, and the data,
    not the first decision. Choosing microservices before knowing the domains and the load leads to
    many services for a small team and a small system. For Order Tracking the earlier steps showed one
    team and small load, so the style became one small service with an event-driven ingest path
    (a queue absorbing carrier bursts), stated with the quality attributes that chose it, usually as
    an ADR.
    ([The architecture design method](../system-design-exercises/design-method.md))

**3.** For an AI system, why does evaluation appear at step 2 and again at step 11, rather than
only as a test before launch?

??? success "Answer"
    Model behaviour is probabilistic, so "good enough" must be a requirement written as a number
    before anything is built (for example accuracy on a fixed set, plus must-pass safety cases);
    otherwise every later choice is judged against "works in the demo". At step 11 the same
    criteria become a pipeline gate run on every model, prompt, or route change, because quality can
    regress without a code change. AtlasMart agreed its gate rule before any run.
    ([The architecture design method](../system-design-exercises/design-method.md#additional-decisions-for-ai-systems))

**4.** AtlasMart chose retrieval-augmented generation over fine-tuning for its support assistants.
Explain the distinction the decision rests on.

??? success "Answer"
    RAG fetches documents at request time, which suits facts that change and answers that must cite
    sources; fine-tuning adjusts weights on examples, which suits style, format, or a narrow task.
    AtlasMart's gap was in facts, not behaviour: policies change, answers must cite the 6,000 support
    documents, and readers differ by access label, which retrieval can filter before ranking and
    weights cannot. The two are often combined; here fine-tuning had nothing to fix.
    ([The architecture design method](../system-design-exercises/design-method.md#additional-decisions-for-ai-systems))

## Level 2 — Apply

**5.** In a 45-minute design interview you reach the end of step 2 at minute 12. Using the page's
time budget, how far behind are you, and how do you recover?

??? success "Answer"
    Steps 1 and 2 were budgeted at 3 + 5 = 8 minutes, so you are 4 minutes over. Steps 3 to 12 need
    4 + 3 + 4 + 7 + 2 + 3 + 3 + 6 + 2 + 3 = 37 minutes, and 33 remain. Keep data (7) and resilience
    (6), where interviewers probe; trim the estimate to rates, storage, and cache size, compress
    contracts and style, and give steps 8 to 12 a one-minute sketch each rather than leaving any
    blank, because breadth is scored before depth. Next time, cap requirements at five FRs and three
    NFRs and say the rest aloud as assumed.
    ([The architecture design method](../system-design-exercises/design-method.md))

**6.** Show from the Order Tracking step-3 numbers why sharding and a distributed NoSQL store were
dropped before anyone drew them.

??? success "Answer"
    Writes: 480,000 scan events a day ÷ 86,400 ≈ 5.6/s, about 70/s at peak. Reads: 1.2 million a day
    ≈ 13.9/s, 210/s at the sale-day design peak, a read:write ratio of 2.5 : 1. Storage is about
    430 GB at 13 months and the cache working set 1.8 GB. Tens of writes per second and a hot set
    that fits in memory are well within one PostgreSQL primary with a synchronous standby plus a
    Redis cache with a 30 s TTL. Step 3 shrank step 6: one of the method's loops back.
    ([The architecture design method](../system-design-exercises/design-method.md))

**7.** Compute the support assistants' busiest-hour load (15% of the day's 19,000 calls and 53.5M
input plus 4.3M output tokens), and say what it decides about inference capacity.

??? success "Answer"
    Calls: 0.15 × 19,000 = 2,850 in the hour ≈ 0.79/s. Tokens: (53.5M + 4.3M) × 0.15 ≈ 8.67M in the
    hour ÷ 3,600 ≈ 2,408 tokens/s. Agent tasks alone: 450 × 3 × 3,000 ÷ 60 = 67,500 input tokens a
    minute. That is a provider quota to reserve through the gateway, not a GPU fleet: two GPUs for
    availability would cost 2 × 24 × 40 = 1,920 CU a day against 35.35 CU hosted. Capacity is a
    quota number at step 3, and the hosting choice at step 8 follows from it.
    ([The architecture design method](../system-design-exercises/design-method.md#additional-decisions-for-ai-systems))

**8.** The agent assistant's per-task limits are 8 model calls and 30,000 tokens. Check them against
a typical task (3 calls at 3,000 input and 200 output tokens) and explain what the limits are for.

??? success "Answer"
    A typical task uses 3 × (3,000 + 200) = 9,600 tokens, so the cap allows about 3.1 times that,
    and 8 calls allow about 2.7 times the usual 3. Typical cost is 0.0057 CU a task, 17.1 CU a day for
    3,000 tasks. The limits are not for typical tasks: they stop a looping or manipulated agent from
    spending without bound, turn runaway behaviour into a visible failure, and give each task a
    worst-case cost the budget can plan for. They are AI cost controls attached at step 12 and
    enforced outside the model.
    ([The architecture design method](../system-design-exercises/design-method.md#additional-decisions-for-ai-systems))

## Level 3 — Architect

**9.** The tracking team now builds FR-4 (customers reschedule delivery). Apply the method to the
change: which steps do you reopen, what does each produce, and what do you write against the rest?

??? success "Answer"
    Reopen only the steps the change touches. Step 2: FR-4 with acceptance criteria and its risk (the
    hub-departure signal the vendor may not deliver, which ranked it "Could"). Step 5: the reschedule
    operation with an idempotency key and error cases. Step 9: ownership checked on every request
    (NFR-5). Step 11: an SLI and alert for the new path. Step 12: an ADR or risk entry for the vendor
    dependency. Write "unchanged" against the others so a reviewer knows they were considered, not
    forgotten. Revisit step 3 if reschedule volume turns out material.
    ([The architecture design method](../system-design-exercises/design-method.md))

**10.** You are asked to design AtlasMart's live shopping video, where a single event can reach
100,000 viewers at 3 Mbit/s each. Breadth first or depth first? Give the decision, the driver, and
what would change it.

??? success "Answer"
    Decision: a thin breadth-first pass through all twelve steps, then go deep where it shows the
    risk. Step 3 makes the risk obvious: 100,000 × 3 Mbit/s = 300 Gbit/s, which only a CDN can carry,
    so delivery (steps 8 and 10: CDNs, origin shielding, failure of an edge mid-event) and the buy-path
    spike get most of the time. A reference architecture (the media page) is a fair start if its
    assumptions are checked. Trade-off: shallower treatment of low-risk steps. Go depth first from
    the start only when the dominating number is known before you begin.
    ([The architecture design method](../system-design-exercises/design-method.md))

**11.** The support team wants the agent assistant to issue refunds under 20.00 without human
approval. Which AI decisions does this reopen, and what does a strong answer require before
agreeing?

??? success "Answer"
    It moves a write from proposals only to bounded autonomy, reopening autonomy and approvals, tool
    permissions, evaluation, and cost controls. Today every write is human-approved (about 600
    proposals a day). Require evidence first: approval history showing how often agents change or
    reject small refunds, new must-pass cases (injection asking for a refund), a canary. Then bound
    it: per-day spend limit, idempotency keys, identity of the acting human recorded, kill switch.
    Trade-off: fewer clicks against an unreviewed loss. A rising override rate reverses it.
    ([The architecture design method](../system-design-exercises/design-method.md#additional-decisions-for-ai-systems))

**12.** A new constraint arrives: no prompt may leave AtlasMart's own infrastructure. Walk the
change through the method. What changes, and what does a strong answer record?

??? success "Answer"
    It enters at step 2 as a constraint and flips managed versus self-hosted at step 8: open-weight
    models on AtlasMart's own GPUs. Model selection reopens (re-run golden set v3 and the gate on the
    candidate); inference capacity becomes hardware sized from about 2,408 tokens/s at the busiest
    hour against measured per-GPU throughput; fallback can no longer be a second provider, so it
    becomes a second self-hosted deployment, then sources only or the human queue. Cost at step 12
    rises from 35.35 to at least 1,920 CU a day before staff, accepted because the constraint
    forces it, and recorded in ADRs that supersede the hosted-API decisions.
    ([The architecture design method](../system-design-exercises/design-method.md))

## Scoring yourself

- 10-12 explained without opening the answers: run the page's timed rehearsal on a full exercise,
  the [URL shortener](../system-design-exercises/url-shortener.md) or the
  [rate limiter](../system-design-exercises/rate-limiter.md).
- 6-9: reread the [design method](../system-design-exercises/design-method.md), copy its one-page
  checklist, and use it on one guided exercise from the
  [application design exercises](../system-design-exercises/application-design-exercises.md);
  for AI questions you missed, work one brief from the
  [AI platform exercises](../system-design-exercises/ai-platform-exercises.md).
- Under 6: go back to the pages steps 2 and 3 apply,
  [functional vs non-functional requirements](../architecture-fundamentals/functional-vs-non-functional-requirements.md)
  and [capacity estimation](../performance-and-scalability/capacity-estimation.md), then return.

## Review notes

- Questions 5-8 depend on numbers that may be re-tuned: the interview minutes per step (the page
  calls them guidance, not measurements), the Order Tracking estimate, the 19,000 calls and
  53.5M/4.3M tokens, the 40 CU per GPU-hour illustrative rate, and the per-task limits.
- Avoided conflict: the AI decisions table attaches model selection to steps "6-8" and agent
  autonomy to "4, 9", while Figure 3 shows them at steps 8 and 9 only. No question asks which step
  a decision belongs to except evaluation (steps 2 and 11), where table and text agree.
- Avoided conflict: the design method page puts one evaluation gate run (current plus candidate) at
  3.72 CU, while the AI platform exercises put one golden set v3 run at 1.12 CU; no question uses
  either figure.
- Question 11 (refunds under 20.00) and question 12 (a no-external-prompts constraint) are
  hypothetical changes; the strong answers reuse page facts only.
