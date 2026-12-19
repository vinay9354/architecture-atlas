---
title: "Quiz: Distributed systems (D04)"
description: "Twelve self-assessment questions across three levels for distributed systems, with hidden answers and links back to the pages."
domain: "Distributed systems"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - distributed-systems
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Distributed systems (D04)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use the
AtlasMart tracking service and checkout saga from the D04 pages (the Tracking API, the Tracking
Event Store, the Status Cache, and the Inventory service); nothing here tests product names or
numbers you would look up in practice.

!!! abstract "Quiz facts"
    **Covers:** D04-T01 to D04-T05 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** What can a Lamport timestamp tell you about two events, what can it not, and what does a
vector clock add?

??? success "Answer"
    If event A happened before B (A could have influenced B), A's Lamport timestamp is smaller. The
    converse does not hold: a smaller number does not prove causation, and two events may be
    concurrent. A vector clock keeps one counter per node, so comparing two vectors tells you
    "before", "after", or "concurrent"; that is what lets a replicated store detect conflicting writes
    instead of silently overwriting one.
    ([Distributed systems fundamentals, time, and coordination](../distributed-systems/distributed-systems-fundamentals-time-and-coordination.md))

**2.** "Consistency" appears in both ACID and CAP. Explain the difference, and say why a serializable
database is not automatically linearizable.

??? success "Answer"
    ACID's C means a transaction preserves the application's invariants and constraints. CAP's C is
    linearizability: each operation appears to take effect at one instant between its start and its
    end, so once anyone reads a value no later read returns an older one. Serializability is about
    concurrent transactions not interfering; it makes no recency promise. The combination,
    serializable and respecting real time, is strict serializability.
    ([Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md))

**3.** Why is exactly-once delivery between independent systems not achievable, and what are the two
ways to get effectively-once processing?

??? success "Answer"
    The acknowledgment that would stop a redelivery can always be lost after the work is done, and the
    sender cannot tell that from the work never happening. Effectively-once is either at-least-once
    delivery plus idempotent processing (an idempotency key recorded atomically with the effect), or
    transactional processing inside one system, where input position, state change, and output commit
    together. Both stop at the system's edge, and deduplication windows are finite.
    ([Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md))

**4.** Rate limiting and load shedding both reject work. Who decides in each, on what basis, and why
does rate limiting not protect a service when total legitimate demand exceeds capacity?

??? success "Answer"
    Rate limiting is a provider policy agreed in advance, applied at the edge per client identity and
    quota, regardless of current health (429 with a retry-after hint). Load shedding is decided by the
    overloaded server itself from its own state (in-flight count, queue age, deadline), rejecting
    cheaply and lowest priority first. Every client can be within its quota while the sum still
    exceeds capacity; only shedding keeps the server at the throughput it can sustain.
    ([Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md))

## Level 2 — Apply

**5.** NFR-1 requires 99% of events visible within 60 s, and the Status Cache uses a 30 s TTL with
invalidation. How much time does the ingestion pipeline have, and why? Separately, if a stock
reservation holds a SKU's row lock for 5 ms, what is the ceiling for that SKU, and what raises it
without giving up linearizable decrements?

??? success "Answer"
    A lost or raced invalidation can leave a stale entry for up to the 30 s TTL, so in the worst case
    the webhook, queue, processor, and commit path has 60 − 30 = 30 s at p99. Hot SKU: one row
    serializes reservations, so 1 ÷ 0.005 s = 200 reservations per second at most. Split the stock into
    several rows and reserve from any row with stock (escrow): each decrement stays linearizable within
    its row and the global "never below zero" invariant holds.
    ([Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md))

**6.** At the 210 reads/s design peak (about 70 per instance, 32 workers and 10 Event Store
connections each), the Event Store slows to 2 s per query. Assume the worst case that every read
reaches it. Show why an unprotected instance runs out of workers, then what a 10-permit bulkhead with
a 250 ms timeout changes.

??? success "Answer"
    Fleet-wide, Little's Law needs 210 × 2 s = 420 calls in flight against 96 workers and 30
    connections. Per instance, 10 connections held for 2 s complete 10 ÷ 2 = 5 queries/s while 70
    arrive, so all 32 workers block in about 32 ÷ 70 ≈ 0.5 s and cache-only requests starve too. With
    the bulkhead, 10 permits held at most 0.25 s complete at most 10 ÷ 0.25 = 40 attempts/s; the other
    ~30 requests/s go straight to the fallback, and only about 12-13 of 32 workers are busy.
    ([Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md))

**7.** In the 50× scenario the Event Store has 8 shard groups and about 7.2 TB per copy. Compare how
much data moves per copy when a ninth group is added under `hash(shipment_id) mod 8` and under the
chosen design of 64 fixed logical partitions with a directory.

??? success "Answer"
    Mod-N on groups moves N ÷ (N + 1) = 8 ÷ 9 ≈ 89% of keys, about 0.89 × 7.2 ≈ 6.4 TB per copy, while
    serving production traffic. With 64 fixed partitions only the partition-to-group map changes:
    64 ÷ 9 ≈ 7.1 partitions per group, so about 7 whole partitions move, 7 ÷ 64 ≈ 11% of the data,
    roughly 0.8 TB per copy. The modulus never changes; only the directory does.
    ([Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md))

**8.** Zone C loses connectivity to zones A and B for six minutes but stays reachable from the
internet. The Event Store primary is in A and the lease service has one node per zone. What should
the Tracking API instance, the Status Cache node, and the Notification Worker holding the scheduler
lease in zone C each do?

??? success "Answer"
    Tracking API in C: serve cache hits, fail cache misses fast with a retryable error rather than
    hanging, and let the load balancer drain traffic to A and B. Cache node in C: it gets no
    invalidations, so it serves stale data until the 30 s TTL expires, which is acceptable only
    because the TTL is short. Notification Worker in C: it cannot renew, so the lease lapses after 15 s;
    a worker in A or B acquires it with a higher fencing token, and C's worker is fenced when it
    returns. The majority side keeps the primary and keeps making progress.
    ([Distributed systems fundamentals, time, and coordination](../distributed-systems/distributed-systems-fundamentals-time-and-coordination.md))

## Level 3 — Architect

**9.** Product wants the checkout saga to also award loyalty points and send an order-confirmation
email. Where do these steps go relative to the pivot, and how do you make them safe?

??? success "Answer"
    A strong answer places both after the pivot (create order) as retriable steps: they are not
    business reasons to undo a confirmed order, and awarding points after the pivot is the "pessimistic
    view" countermeasure (others never read points that a compensation later removes). Each is sent
    through the orchestrator's outbox, with a business idempotency key (order ID plus step) passed to
    the email provider and recorded by the loyalty service's inbox. No automatic compensation after the
    pivot; failures retry, then alert. Trade-off: points and email may lag the order. What would change
    it: points that must be spent in the same checkout.
    ([Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md))

**10.** A new tracking endpoint also calls a delivery-estimate service before responding, inside the
Tracking API's 650 ms request deadline. Design its resilience policy.

??? success "Answer"
    A strong answer gives a per-dependency row: a timeout above the estimate service's measured
    p99.9 that still fits the remaining deadline, so inner timeouts fire first; retries in one layer
    only, with full jitter and a retry budget, and only if the deadline leaves room; a circuit breaker
    that counts timeouts and slow calls; its own bulkhead so it cannot take Event Store or cache
    workers; and a designed fallback that returns the status without the estimate, labelled. Readiness
    never checks the shared service. Trade-off: some responses lack the estimate. What would change it:
    an estimate that gates an action.
    ([Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md))

**11.** Agents get read-your-writes today by reading the Event Store primary and bypassing the cache.
Agent traffic grows until that load matters. Redesign the guarantee.

??? success "Answer"
    A strong answer switches to version tokens: an override returns the shipment's new sequence
    number, the next read carries "at least this version", and the API serves the cached entry only if
    it is at least that new, otherwise it reads the primary. Reads from the synchronous standby would
    need commits to wait for apply, which costs commit latency. Tokens are client input, so validate or
    sign them and cap waits. Trade-off: token plumbing in the console and the API. What would change it:
    a need for recency across all users, which is linearizability, not a session guarantee.
    ([Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md))

**12.** A team proposes sharding the Tracking Event Store by customer ID across four servers now, "to
be ready for growth". Respond.

??? success "Answer"
    A strong answer declines on the numbers: about 70 events/s at peak and about 143 GB per copy fit
    one primary for years (10× takes about 8.8 years at 30% growth), and read growth has cheaper levers
    (cache, read replica). Customer ID is also the wrong key: a large seller makes a hot partition and
    the hottest patterns (one shipment's view and ordered appends) want shipment ID. Record triggers
    instead: write rate near measured primary capacity, restore time near the 1-hour RTO, multi-region
    writes. Keep the plan ready: shipment ID with 64 fixed partitions. Trade-off: one larger primary.
    ([Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md))

## Scoring yourself

- 10-12 explained without opening the answers: you are ready for the
  [databases and storage](../databases-and-storage/relational-databases-and-sql-internals.md) and
  [messaging](../messaging-and-streaming/message-queues-and-brokers.md) pages.
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 04: idempotency and duplicates](../labs/lab-04-idempotency-and-duplicates.md) and
  [Lab 09: replication lag](../labs/lab-09-replication-lag.md).
- Under 6: start again from
  [Distributed systems fundamentals, time, and coordination](../distributed-systems/distributed-systems-fundamentals-time-and-coordination.md),
  and do [Lab 03: queue retries and dead letters](../labs/lab-03-queue-retries-and-dead-letter.md) and
  [Lab 08: sharding and consistent hashing](../labs/lab-08-sharding-and-consistent-hashing.md) rather
  than reading only.

## Review notes

- Questions 5, 6, 7, 8, and 12 depend on numbers that may be re-tuned: the 30 s TTL, the 5 ms
  row-lock hold, 32 workers and 10 connections per instance, the 250 ms attempt timeout, the 50×
  scenario (8 groups, 64 partitions, 7.2 TB per copy), the 15 s lease, and the 143 GB per copy.
- Question 6 deliberately uses the resilience page's worst case (every read reaches the Event Store).
  The latency budget page assumes about 80% cache hits while the caching page finds hit rates low for
  a 30 s TTL; the resilience page flags this, and the quiz avoids depending on either figure.
- Question 12 avoids the Event Store's internal retention partition size: the scaling page's example
  uses monthly range partitions but notes that AtlasMart later chose weekly partitions on the advanced
  database architecture page.
- The consistency page says there are four session guarantees, but its table lists three
  (monotonic writes has no row); no question depends on it.
