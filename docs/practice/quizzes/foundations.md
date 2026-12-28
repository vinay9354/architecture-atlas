---
title: "Quiz: Computer science and software engineering foundations"
description: "Twelve self-assessment questions across three levels for the CS and software engineering foundations, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Foundations"
level: mixed
minutes: 25-35
checked: 2026-12-18
---

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use the
AtlasMart Order Tracking System that runs through the [foundations](../../learn/foundations/index.md) pages (the Tracking API, the Event
Processor workers, and the Tracking Event Store); nothing here tests product names or numbers you
would look up in practice.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** Explain the difference between concurrency and parallelism, and say why CPython's global
interpreter lock does not protect a shared counter from lost increments.

<details>
<summary>Answer</summary>

Concurrency is program structure: several activities whose executions overlap in time.
Parallelism is execution: activities running at the same instant on different cores or machines.
Hazards come from concurrency, so they exist without parallelism. The lock lets only one thread
run bytecode at a time, but `count += 1` is a read, an add, and a write; a thread switch between
those steps loses an increment.
([Programming paradigms and concurrency](../../learn/foundations/programming-paradigms-and-concurrency.md))

</details>

**2.** Why does partitioning keys with `hash(key) mod N` become painful when a node is added, and
what does consistent hashing change?

<details>
<summary>Answer</summary>

With `mod N`, changing N changes the bucket of nearly every key, so almost all data moves.
Consistent hashing puts servers and keys on a ring of hash values; a key belongs to the first
server clockwise. Adding or removing a server moves only the keys between it and its neighbour,
roughly 1/S of them. The ring is a sorted array, so a lookup is a binary search.
([Programming fundamentals, data structures, and algorithms](../../learn/foundations/data-structures-and-algorithms.md))

</details>

**3.** In a hexagonal (ports and adapters) design of the Event Processor, which way do source-code
dependencies point, who owns the ports, and what does that buy?

<details>
<summary>Answer</summary>

All source-code dependencies point inward, toward the business logic. The domain defines the ports
(interfaces) it needs; adapters for a specific database, queue, or provider implement them, and a
composition root wires them at startup. Nothing in the core imports a driver, framework, or vendor
SDK, so the rules can be tested with fakes and an adapter can be replaced without touching them.
This is dependency inversion at architecture scale.
([Software design principles and clean code](../../learn/foundations/software-design-principles.md))

</details>

**4.** Why should a load test use an open-loop generator rather than a closed-loop one?

<details>
<summary>Answer</summary>

A closed-loop generator waits for each response before sending the next request, so when the
system slows down it sends less and hides the queueing delay real users would see (coordinated
omission). An open-loop generator sends at a fixed arrival rate regardless of responses, which is
how real traffic behaves, so the measured percentiles are honest.
([Software testing types and strategies](../../learn/foundations/software-testing.md))

</details>

## Level 2 — Apply

**5.** One Tracking API instance has 2 vCPUs and two worker processes, and was measured at 300
requests per second at 70% CPU. Work out the CPU time per request, the theoretical ceiling with both
workers, the ceiling if someone deploys a single worker process, and the CPU use per instance when one
zone is down and each of the remaining instances carries 105 requests per second.

<details>
<summary>Answer</summary>

CPU per request = 2 × 0.70 ÷ 300 ≈ 4.7 ms. Ceiling with both vCPUs busy = 2 ÷ 0.0047 ≈ 430
requests/s (queueing makes latency climb well before that). A single Python worker is held to
about one core: 1 ÷ 0.0047 ≈ 215 requests/s, with the second vCPU idle. One zone down: 105 × 4.7
ms ≈ 0.49 vCPU, about 25% of the instance. Availability, not CPU, sizes this fleet.
([Computers, operating systems, and Linux](../../learn/foundations/computers-and-operating-systems.md))

</details>

**6.** A developer proposes answering "latest status of shipment X" by scanning an unsorted list of
the 300,000 in-transit shipments. Using the page's illustrative 20 ns per step, estimate the CPU cost
at the 210 reads/s design peak and compare it with the Tracking API's per-request CPU budget.

<details>
<summary>Answer</summary>

An average scan touches n/2 = 150,000 entries: 150,000 × 20 ns = 3 ms per lookup. At 210 reads/s
that is 210 × 3 ms ≈ 0.63 CPU-seconds per second, 63% of a core. Against a budget of about 4.7 ms
of CPU per request, it adds about 64%. A hash table (the Status Cache) makes the lookup O(1)
expected; at 300,000 × 4 KB = 1.2 GB, the table is shared rather than copied into each worker.
([Programming fundamentals, data structures, and algorithms](../../learn/foundations/data-structures-and-algorithms.md))

</details>

**7.** Worker A reads shipment 42 at version 1, then pauses for 70 s. Worker B processes the
redelivered hub scan and an out-for-delivery event, each with a successful versioned update. Trace
what happens when Worker A resumes under the optimistic fix, and say why a `SELECT ... FOR UPDATE`
fix behaves worse in this scenario.

<details>
<summary>Answer</summary>

Worker B's two writes move the row to version 3. Worker A's
`UPDATE ... WHERE shipment_id = 42 AND version = 1` matches zero rows, so it re-reads
`out_for_delivery`, re-runs the pure `next_status` function, finds nothing to change, and stops;
no update is lost. With a row lock, the paused Worker A would hold the lock and a connection for
the whole pause, stalling that shipment unless a lock timeout is set. The optimistic check holds
nothing while paused.
([Programming paradigms and concurrency](../../learn/foundations/programming-paradigms-and-concurrency.md))

</details>

**8.** The spike test replays a carrier backlog of 50,000 events in 60 seconds while the Event
Processor drains about 100 events per second. What is the arrival rate, roughly how long does the
queue take to drain, and what must the test check besides latency?

<details>
<summary>Answer</summary>

Arrival rate = 50,000 ÷ 60 ≈ 833 events/s, more than eight times the processing rate, so a
backlog builds. Drain time ≈ 50,000 ÷ 100 = 500 s, about 8 minutes. Pass criteria besides latency:
the event-lag alert fires (NFR-1 freshness and NFR-8 per-carrier lag are breached for a while and
must be visible), and no event is lost (NFR-7).
([Software testing types and strategies](../../learn/foundations/software-testing.md))

</details>

## Level 3 — Architect

**9.** You inherit the Event Processor prototype in which one function verifies the signature,
parses, deduplicates with `SELECT` then `INSERT`, calls the notification provider, and updates the
status. The team cannot freeze feature work. Outline the refactoring plan.

<details>
<summary>Answer</summary>

A strong answer contains: characterization tests first, because refactoring without them is
rewriting; small, behaviour-preserving steps merged continuously, not a long branch; an order that
starts with the parts that have no dependencies (extract `parse_scan_event`, then a pure `decide`),
moves signature verification to the Webhook Ingestor trust boundary, then introduces ports and
injects adapters at a composition root. Correctness fixes: dedupe by a unique constraint, a
versioned status update, and notifications written to an outbox in the same transaction. Trade-off
accepted: more units and indirection. What would change it: code about to be retired.
([Software design principles and clean code](../../learn/foundations/software-design-principles.md))

</details>

**10.** To save database reads, a developer adds an in-process dictionary of every in-transit
shipment status to each Tracking API worker. Each instance has a 1 GiB memory limit and two workers.
Do you accept the change? Justify it.

<details>
<summary>Answer</summary>

A strong answer rejects the unbounded version: 300,000 × 4 KB = 1.2 GB per worker exceeds the 1 GiB
limit on its own, so the OOM killer ends the worker, it restarts cold, and the cycle repeats.
Memory fails at a line, unlike CPU, which degrades. Drivers: the container limit, two copies per
instance, and an existing shared Status Cache. Acceptable alternative: keep the shared cache, or
add only a small, size-bounded in-process cache with headroom over measured peak resident memory.
What would change it: a small hot set or a much larger limit, confirmed in a long load test.
([Computers, operating systems, and Linux](../../learn/foundations/computers-and-operating-systems.md))

</details>

**11.** A sister team is building a flash-sale reservation in which hundreds of buyers compete for
the last units of one item within seconds. They plan to copy the Event Processor's optimistic version
check. What do you advise?

<details>
<summary>Answer</summary>

A strong answer notes that optimistic compare-and-set suits AtlasMart tracking because conflicts
are rare (one shipment's events are hours apart). Here conflicts are constant, so most attempts fail
and retry, wasting work. Better: a short pessimistic lock that never spans a network call, or a
single writer per item (a partition or actor), with the invariant enforced atomically in the
database (a conditional decrement or constraint), not by check-then-act in code. Trade-off
accepted: serialized throughput per item. What would change it: low contention per item.
([Programming paradigms and concurrency](../../learn/foundations/programming-paradigms-and-concurrency.md))

</details>

**12.** A new AtlasMart returns-lookup service is mostly SQL and HTTP glue with little business
logic, and it has two independently deployed consumers. Design its test strategy and say how you keep
pull-request feedback near 15 minutes.

<details>
<summary>Answer</summary>

A strong answer lets the shape follow the risk: a trophy-like suite, with static checks free at the
base, few unit tests, the bulk in integration tests against a real PostgreSQL container of the
production major version, consumer-driven contract tests with a can-i-deploy gate for the two
consumers, a thin end-to-end top, and a smoke test per deploy. Speed: one container per session,
transactional isolation, parallel runs, and slow load or soak tests on a schedule. Trade-off: less
precise failure location than unit tests. What would change it: a rule-heavy core (more unit tests).
([Software testing types and strategies](../../learn/foundations/software-testing.md))

</details>

## Scoring yourself

- 10-12 explained without opening the answers: you are ready for the
  [software architecture styles](../../learn/software-and-apis/architecture-styles.md) and
  [distributed systems](../../learn/distributed-systems/time-and-coordination.md)
  pages.
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 05: reproduce a race condition](../labs/lab-05-race-condition.md) to make the concurrency
  questions concrete.
- Under 6: start again from
  [Computers, operating systems, and Linux for architects](../../learn/foundations/computers-and-operating-systems.md),
  and do [Lab 01: latency and throughput](../labs/lab-01-latency-and-throughput.md) and
  [Lab 08: sharding and consistent hashing](../labs/lab-08-sharding-and-consistent-hashing.md)
  rather than reading only.
