---
title: "Quiz: Architecture problem-solving exercises (D29)"
description: "Twelve self-assessment questions across three levels for the architecture exercise collections, with hidden answers and links back to the pages."
domain: "Architecture problem-solving exercises"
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

# Quiz: Architecture problem-solving exercises (D29)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the exercise collection it draws on.
Questions are small design problems at AtlasMart's scale from the five collections (application,
infrastructure component, data platform, cloud and enterprise platform, and AI platform); Level 3
answers are outlines of a strong answer, not the only acceptable design. Nothing here tests
product names or numbers you would look up.

!!! abstract "Quiz facts"
    **Covers:** D29-T01 to D29-T05 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** Support chat and the live tracking and stock-counter push both keep connections open to
clients. Why are they different design problems, and which decision dominates each?

??? success "Answer"
    Chat is conversational, ordered, and stored: every message matters, so it needs a
    per-conversation sequence number assigned on write, an append-only store, acknowledgements, and
    replay of the gap on reconnect. Real-time messaging is one-to-many push of transient state: only
    the latest value matters, so it needs coalescing, backpressure for slow clients, and a version per
    topic so a reconnecting client gets current state rather than every missed message. Chat is a
    correctness problem; the counter is a fan-out problem.
    ([Application design exercises](../system-design-exercises/application-design-exercises.md))

**2.** A teammate builds a lock for one-at-a-time maintenance jobs as a cache key with a 30-second
expiry. What failure can corrupt the protected resource, and what two pieces does the lock service
exercise add?

??? success "Answer"
    A holder can pause (garbage collection, a stalled VM) past its expiry; another client takes the
    lock; the first wakes and writes, so two holders act at once. The exercise adds a consensus-backed
    lease service (grants through one leader, linearizable, expiry decided on the server's clock), and
    a fencing token: a number that only increases with each grant, which the protected resource
    checks, rejecting any write carrying a lower number than it has already seen. A lease alone cannot
    stop the paused holder; fencing at the resource can.
    ([Infrastructure component exercises](../system-design-exercises/infrastructure-component-exercises.md))

**3.** The data platform exercises ask you to "rank the sources twice" and to give every dataset an
owner, a meaning, and an end date. Explain both habits and what goes wrong without them.

??? success "Answer"
    Rank once by bytes and once by sensitivity: the source that dominates storage (clickstream at 95%
    of AtlasMart's daily lake volume) is rarely the one that can carry a delivery address or card
    number into the platform, and each ranking drives different design (compaction and cost versus
    pseudonymization and erasure). Without an owner, a broken table is never fixed; without a defined
    meaning, a column is used three ways; without an end date, data is kept forever and erasure has
    no edge.
    ([Data platform exercises](../system-design-exercises/data-platform-exercises.md))

**4.** The AI platform exercises say "decide access before retrieval and actions before autonomy"
and "define the degraded mode" before choosing technology. Why do AI designs need these habits more
than other designs?

??? success "Answer"
    Anything in a model's context can appear in its answer, so who may see each source must be
    enforced in retrieval before ranking, not hoped for in the prompt; and any tool a model can call
    it may call at the wrong time or under injected instructions, so which actions need a human must
    be fixed before autonomy is granted. Models and providers fail and degrade like any dependency,
    but users cannot tell a degraded answer from a good one, so the fallback (sources only, a human
    queue, an evaluated second provider) must be designed and gated first.
    ([AI platform exercises](../system-design-exercises/ai-platform-exercises.md))

## Level 2 — Apply

**5.** In the task queue brief, long tasks grow from 10% to 20% of the mix (short tasks still
average 1 s, long ones 60 s) at the 200 per second peak. How many tasks are in progress, how many
of them are long, and what does that change in the design?

??? success "Answer"
    Mean duration: 0.8 × 1 + 0.2 × 60 = 12.8 s. Little's Law: 200 × 12.8 = 2,560 tasks in progress,
    of which 200 × 0.2 × 60 = 2,400 (about 94%) are long and only 160 short. Long tasks need their own
    worker pool, or they occupy every slot and starve the quick ones; visibility timeouts per class
    above the p99 duration, with heartbeats for the longest; and autoscaling on the age of the oldest
    task per class, not CPU.
    ([Infrastructure component exercises](../system-design-exercises/infrastructure-component-exercises.md))

**6.** The session backfill (about 3,160 vCPU-hours) must start Saturday at 07:00 and finish
before Monday's 07:00 builds. Is 64 vCPU enough, what size is, and what does the cluster size not
fix?

??? success "Answer"
    The window is 48 hours: 3,160 ÷ 48 ≈ 66 vCPU, so 64 vCPU (3,160 ÷ 64 ≈ 49 hours) misses it.
    128 vCPU takes about 24.7 hours, 256 about 12.3, for the same 3,160 CU, so the deadline, not the
    price, picks the size; run month by month (about 243 vCPU-hours each) with idempotent partition
    overwrites. No cluster size fixes skew: one 5,000,000-event bot session is 5 GB and 2.5
    vCPU-hours on a single task, so cap or filter bots and salt heavy keys before sessionizing.
    ([Data platform exercises](../system-design-exercises/data-platform-exercises.md))

**7.** The 1.2 TB warehouse database must move to the cloud with at most 2 hours of downtime.
Using the hybrid network figures, can it be copied during the window, and what cutover design
follows?

??? success "Answer"
    At 400 Mbit/s effective over the dedicated link: 1.2 × 10¹² B × 8 ÷ 4 × 10⁸ bit/s = 24,000 s ≈
    6.7 hours, about 3.4 times the window; over the VPN at 100 Mbit/s, about 26.7 hours. So the bulk
    copy runs weeks ahead and change capture keeps the copy current. At cutover: freeze writes, drain
    replication, validate with counts and checksums, switch DNS, and keep the old system ready until
    the written rollback point, after which going back needs reverse replication. Rehearse twice on a
    copy.
    ([Cloud and enterprise platform exercises](../system-design-exercises/cloud-and-enterprise-platform-exercises.md))

**8.** In the ChatGPT-like app brief (35,000 messages a day, 400 output tokens each), you cap the
history sent with each message at 1,500 input tokens instead of 2,000. What is the daily cost at
the illustrative rates, and what does the result tell you about further cuts?

??? success "Answer"
    Input: 35,000 × 1,500 = 52.5M tokens × 0.5 = 26.25 CU. Output: 35,000 × 400 = 14M × 2 = 28 CU.
    Total 54.25 CU a day, against 80.5 uncapped and 63 at the page's 2,000-token cap. Output is now
    the larger line, so further cuts to history save less each time and start to cost answer quality;
    the next levers are reply length, routing easy turns to a smaller model, and per-user quotas.
    Validate any cap on the evaluation set before shipping it.
    ([AI platform exercises](../system-design-exercises/ai-platform-exercises.md))

## Level 3 — Architect

**9.** Design "tell me when it is back in stock" for AtlasMart: customers subscribe to a sold-out
product; when it is restocked, subscribers are notified. A popular item can have 200,000
subscribers (assumption) and the restock may be only a few hundred units. Outline a strong answer.

??? success "Answer"
    Decisions: reuse the notification service, sending through the bulk lane with reserved quota so
    parcel updates never wait; at the brief's 556 per second, 200,000 messages take about 6 minutes.
    Notify in waves, re-checking stock between waves and stopping when it sells out, because
    notifying everyone at once turns a small restock into a flash-sale spike on checkout. Idempotent
    notification id (restock event + template + recipient); preferences, consent, and quiet hours
    checked at send time; bounces and unsubscribes fed back. Trade-off: later waves wait. Revisit if
    restocks are large enough to serve everyone.
    ([Application design exercises](../system-design-exercises/application-design-exercises.md))

**10.** The nightly carrier reconciliation must run exactly one copy at a time across three zones,
never be skipped silently, and survive a scheduler node dying mid-run. Outline a strong answer
using the lock service and job scheduler patterns.

??? success "Answer"
    The scheduler dispatches at least once from a durable due-time store; a missed run is caught up
    by an explicit policy, never dropped, and an absence alert fires if no completion is recorded.
    The worker takes a lease (for example 15 s, renewed every 5 s) and receives a fencing token; the
    reconciliation's output store rejects writes with a lower token, so a paused former holder cannot
    write. The handler is idempotent (results keyed by business date), so a retry after a crash
    repeats safely. Trade-off: up to a lease duration of delay after a crash. If the lock service is
    down, the job waits rather than running twice.
    ([Infrastructure component exercises](../system-design-exercises/infrastructure-component-exercises.md))

**11.** AtlasMart's nine teams want new cloud accounts in a day, self-service; security wants
proof that no account administrator can ever delete or silence that account's audit logs. Design
the paved road and the guarantee together.

??? success "Answer"
    Paved road: account vending from the landing zone that creates the account in the right
    organizational unit with the baseline (identity federation, network spoke, tags, budgets) and
    centrally configured audit, flow, and DNS log delivery. Guarantee: preventive guardrails that no
    account administrator can lift stop anyone disabling or redirecting delivery; logs land in a
    log-archive account with object lock in compliance mode, no human write access, and integrity
    digests; silence detection alerts when any account stops sending. Size it: about 300 GB a day,
    110 TB a year, 9 TB hot. Escape hatch: a recorded exception process.
    ([Cloud and enterprise platform exercises](../system-design-exercises/cloud-and-enterprise-platform-exercises.md))

**12.** Purchasing wants an agent that reads supplier emails, drafts replies, and updates delivery
dates on purchase orders in the ERP. Assume 2,000 emails a day at 3,000 input and 300 output
tokens each. Outline a strong answer.

??? success "Answer"
    Tokens first: 6M input × 0.5 + 0.6M output × 2 = 3 + 1.2 = 4.2 CU a day at the illustrative
    rates. Emails are untrusted input that can carry instructions, so they never widen the agent's
    tools. Reads are scoped to the buyer's own suppliers; the date change is a proposal approved by
    a human, bound to the exact order and date, and expiring; writes carry idempotency keys. Name an
    evaluation set with must-pass injection cases and a release gate. Degraded mode: drafts only, or
    a human queue. Trade-off: approval effort; autonomy rises only with evaluation evidence.
    ([AI platform exercises](../system-design-exercises/ai-platform-exercises.md))

## Scoring yourself

- 10-12 explained without opening the answers: attempt a full exercise under time pressure, such
  as the [URL shortener](../system-design-exercises/url-shortener.md) or the
  [AI gateway](../system-design-exercises/ai-gateway.md), and grade it with its rubric.
- 6-9: reread the collection pages linked in the answers you missed, work one guided exercise from
  each before reading its strong answer, and score it with the collection's grading rubric (for
  example, the
  [application rubric](../system-design-exercises/application-design-exercises.md#how-to-grade-your-answer)).
- Under 6: work through the [design method](../system-design-exercises/design-method.md) first, then
  return to the [rate limiter](../system-design-exercises/rate-limiter.md) full exercise and do its
  arithmetic by hand before drawing anything.

## Review notes

- Questions 5-8 depend on brief numbers that may be re-tuned: the task mix (IE-5 changed to 20% in
  the question), the 3,160 vCPU-hour backfill and 2 GB per vCPU-hour rate, the 400 and 100 Mbit/s
  effective copy rates from case study 09, and the ChatGPT-like app token figures. The 1,500-token
  cap in question 8 and the 48-hour window in question 6 are quiz assumptions.
- Questions 9 and 12 introduce scenarios not on the pages (back-in-stock alerts, a supplier-email
  agent), with their volumes stated as assumptions; a reviewer should check the strong-answer
  outlines stay within what the collections teach.
- Avoided conflicts: the search briefs disagree with each other and with the search page. The
  application collection says "400 MB of index" while the search page gives 400 MB raw and 600 MB
  on disk; the data platform search brief uses a ×4 ordinary peak (111/s) where the application
  brief and search page use ×5 (140/s). No question here uses the search briefs' numbers.
- Avoided conflict: the application collection's real-time brief coalesces the counter to one update
  per second (100,000 messages/s) while the real-time systems page coalesces to two (200,000);
  question 1 tests only the distinction between chat and push.
