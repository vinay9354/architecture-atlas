---
title: "Quiz: Performance engineering and scalability (D14)"
description: "Twelve self-assessment questions across three levels for performance and scalability, with hidden answers and links back to the pages."
domain: "Performance engineering and scalability"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - performance-and-scalability
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Performance engineering and scalability (D14)

Twelve questions in three levels. Write your answer before opening the hidden one; every answer links
to the page that covers it. The questions use the AtlasMart order-tracking numbers from the D14
pages: 210 reads/s and 70 events/s at the sale-day design peak, NFR-3 (p95 300 ms, p99 800 ms at the
gateway), and NFR-4's 70% CPU target. Half of the Level 2 answers are arithmetic, so keep a
calculator nearby.

!!! abstract "Quiz facts"
    **Covers:** D14-T01 to D14-T03 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** A load generator sends the next request only after the previous response arrives. Why does
that under-report tail latency, and how should latency tests generate load instead?

??? success "Answer"
    This is coordinated omission: when the system slows down, the generator slows with it and sends
    fewer requests exactly during the slow period, so the worst latencies are never sampled. Send at
    a fixed rate (an open-loop generator) and account for every intended request, including those
    that would have been sent while waiting.
    ([Performance fundamentals and Little's Law](../performance-and-scalability/performance-fundamentals-and-littles-law.md))

**2.** "Headroom is a latency decision." Using the M/M/1 relation W = S ÷ (1 − ρ), explain what
running at 70% instead of 90% utilization buys, and why more variable service times make it worse.

??? success "Answer"
    The multiplier on service time is 1 ÷ 0.3 ≈ 3.3 at 70% and 1 ÷ 0.1 = 10 at 90%, so the last stretch
    of capacity costs far more latency than the first. Real systems bend earlier and harder than the
    model. The more variable the service times (one slow query among many fast ones), the earlier and
    steeper the climb, which is why timeouts on slow paths and separate pools for slow work can help
    more than lowering the average.
    ([Performance fundamentals and Little's Law](../performance-and-scalability/performance-fundamentals-and-littles-law.md))

**3.** When does horizontal scaling of the API tier help, and why can adding API instances in front of
a saturated database make things worse?

??? success "Answer"
    It helps when the bottleneck is in the tier you scale: stateless instances whose CPU or memory is
    full. If the shared database is the saturated resource, more instances add more callers to it,
    and each instance brings its own connection pool, so concurrency at the database rises while its
    capacity does not. The fix belongs at the bottleneck (less work, shorter holds, or more database
    capacity), not in front of it.
    ([Scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md))

**4.** What is a peak factor, and why would sizing AtlasMart's tracking reads to the daily average
fail?

??? success "Answer"
    The peak factor is peak rate ÷ average rate over a period. Tracking reads average about 13.9/s,
    but evening checking gives a daily peak factor of 5 (about 70/s), and the sale-day burst triples
    that to 210/s. A fleet sized for 14/s would fail every evening. Estimates state the peak factor as
    an assumption to verify, because it differs between systems and must be measured.
    ([Capacity estimation](../performance-and-scalability/capacity-estimation.md))

## Level 2 — Apply

**5.** A product page calls 5 services in parallel, each with an independent 1% chance of exceeding
its own p99. What share of page loads wait for at least one p99-or-worse response? What happens at 50
services, and name two mitigations.

??? success "Answer"
    5 calls: 0.99⁵ ≈ 0.951, so about 4.9% of page loads. 50 calls: 0.99⁵⁰ ≈ 0.605, so about 39.5%, and
    the services' p99 becomes close to the page's median. Mitigations: hedged or tied requests to
    another replica for idempotent reads, per-request deadlines, and avoiding fan-out where it is not
    needed.
    ([Performance fundamentals and Little's Law](../performance-and-scalability/performance-fundamentals-and-littles-law.md))

**6.** The Tracking API's cache-miss path costs 15 ms (gateway), 30 ms (API), 40 ms (database), and
10 ms (network) at light load. Using the M/M/1 multiplier on the API and database only, is NFR-3's
p95 of 300 ms met at 80% utilization?

??? success "Answer"
    Multiplier 1 ÷ (1 − 0.8) = 5. API 30 × 5 = 150 ms; database 40 × 5 = 200 ms. Total 15 + 150 + 200
    + 10 = 375 ms, which breaches 300 ms by 75 ms. For comparison, the page's 70% case gives 258 ms
    (met). The model uses means for a percentile target and real queues are worse, so the conclusion
    stands: the 70% CPU target in NFR-4 is part of the latency requirement.
    ([Performance fundamentals and Little's Law](../performance-and-scalability/performance-fundamentals-and-littles-law.md))

**7.** A quieter carrier produces 60,000 events a day, and a job walks them at 100 rows per page.
How many rows does the database read per pass with offset pagination and with keyset pagination, and
what index does keyset need?

??? success "Answer"
    600 pages. Offset: page k skips 100 × k rows, so 100 × (0 + 1 + ... + 599) + 60,000 = 100 × 179,700
    + 60,000 = 18,030,000 rows (the N² ÷ 2p approximation gives 18,000,000). Keyset: about 60,000 rows,
    some 300 times fewer, plus one index descent per page. It needs an index on the carrier and sort
    key with a tie-breaker, as on the page: `(carrier_id, received_at, event_id)`.
    ([Scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md))

**8.** Apply 30% growth to the 210 reads/s design peak. With one instance sustaining 300 req/s at the
70% target, how many Tracking API instances does load require, how many run, and how many requests
are in flight at 50 ms average latency?

??? success "Answer"
    210 × 1.3 ≈ 273, which the page rounds to about 270 reads/s. Instances for load: 270 ÷ (300 × 0.7)
    = 270 ÷ 210 ≈ 1.3, so 2. The fleet still runs at least 3, one per zone, because NFR-2's zone
    survival sets the floor, not load. In flight: L = 270 × 0.05 = 13.5 requests, about 4.5 per
    instance across three, well inside a pool of 32 threads per instance.
    ([Capacity estimation](../performance-and-scalability/capacity-estimation.md))

## Level 3 — Architect

**9.** The sale-season readiness test shows p95 1,240 ms, API CPU 31%, database CPU 88%, and pool
waits of 870 ms. Two engineers propose raising the pool from 10 to 50 and adding API instances.
What does a strong answer recommend instead?

??? success "Answer"
    Decision: reject both and fix the bottleneck. Drivers: API CPU is 31%, so the API is not the
    bottleneck; pool demand (about 33 connections wanted, 30 available) is inflated by deep offset
    scans saturating the database and by holds that span the OMS call. Order: keyset pagination for
    the feed, hold connections only for SQL, then cache the ownership mapping. A pool of 50 means up to
    500 client connections against roughly 16 useful active connections on an 8-core primary.
    What would change it: measured demand near the pool with a database that has spare cores.
    ([Scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md))

**10.** To cut OMS calls, the team caches the order-to-owner mapping for 24 hours. This affects an
authorization check (NFR-5). What does a strong answer say about whether that is acceptable?

??? success "Answer"
    Decision: acceptable because the mapping does not change after the order is placed, so the cache
    holds derived, effectively immutable data. Safeguards: account merges and erasure requests delete
    the key, and a cache miss always falls back to the OMS, so a stale "yes" lasts no longer than the
    deletion path takes. Benefit: with 4 views per order per day, 3 of 4 hit, and OMS calls fall from
    210/s to about 53/s. What would change it: a mapping that can change in normal operation, or an
    invalidation path that is not reliable.
    ([Scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md))

**11.** Before sale season, an architect proposes sharding the Tracking Event Store and adding a
NoSQL store "for scale". Use the capacity estimate to argue the decision.

??? success "Answer"
    Decision: no sharding and no NoSQL now. Drivers: the write peak is about 70 events/s of 500-byte
    rows (tens per second, far from a single primary's ceiling), reads are cacheable at 2.5 : 1 with a
    1.8 GB working set, and the queue absorbs carrier bursts. Sharding adds cross-shard queries,
    rebalancing, and operations, and is among the hardest moves to reverse. Trade-off: a single
    primary with a synchronous standby. What would change it: measured write rates or data size
    approaching a single node's limits after cheaper moves (indexes, partitioning, replicas).
    ([Capacity estimation](../performance-and-scalability/capacity-estimation.md))

**12.** Finance asks to raise the autoscaling CPU target from 70% to 85% to save cost. What does a
strong answer contain?

??? success "Answer"
    Decision: keep 70% for the latency-sensitive Tracking API. Drivers: queueing delay grows
    non-linearly with utilization; the latency budget holds at 70% with about 42 ms spare and fails
    above it (the M/M/1 multiplier rises from about 3.3 to about 6.7 at 85%). The utilization target is
    how NFR-3 is kept. Trade-off accepted: paying for headroom. What would change it: batch or
    background tiers, where high utilization is efficiency, or a load test at the design peak proving
    p95 and p99 still hold at a higher target after service times were reduced.
    ([Performance fundamentals and Little's Law](../performance-and-scalability/performance-fundamentals-and-littles-law.md))

## Scoring yourself

- 10-12 explained without opening the answers: move on to observability and SRE, then size a system
  of your own with the spreadsheet lab on the [capacity estimation](../performance-and-scalability/capacity-estimation.md)
  page.
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 01](../labs/lab-01-latency-and-throughput.md) to watch Little's Law and queueing hold in a
  running system.
- Under 6: start again from
  [Performance fundamentals and Little's Law](../performance-and-scalability/performance-fundamentals-and-littles-law.md),
  then do [Lab 02](../labs/lab-02-cache-hit-and-miss.md) and [Lab 06](../labs/lab-06-indexing-and-query-plans.md).

## Review notes

- Questions 5, 6, 7, and 8 are calculations that vary the pages' worked numbers (5 and 50 services,
  80% utilization, a 60,000-event carrier, year-two growth) so they are not copies of the worked
  examples. Recheck them if the latency-budget hops, the 300 req/s per-instance figure, or the 30%
  growth assumption change.
- Question 12's 85% multiplier (1 ÷ 0.15 ≈ 6.7) is derived here, not stated on the page.
- Avoided conflict: the fundamentals page assumes an 80% cache hit rate and a 40 ms database read,
  while the scaling page uses a 35% SQL share and 10 ms of SQL per read (its review notes explain the
  reconciliation). No question depends on a hit rate. Event Store size is also avoided: the capacity
  page's 430 GB assumes 13-month retention, while the data security page sets 180 days.
