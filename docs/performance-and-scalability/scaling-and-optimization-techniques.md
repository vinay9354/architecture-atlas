---
title: Scaling and optimization techniques
description: "Common scaling and optimization techniques, each with when it helps, what it costs, and how to measure it, applied one at a time to AtlasMart order tracking at its design peak."
domain: "Performance engineering and scalability"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-17
coverage_ids:
  - D14-T02
prerequisites:
  - Performance fundamentals and Little's Law
  - How to estimate load, throughput, storage, and capacity
  - Caching architecture
  - Relational databases and SQL internals
tags:
  - performance-and-scalability
  - scaling
  - optimization
  - connection-pooling
  - pagination
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Scaling and optimization techniques

> Most performance techniques have their own page on this site. This page is the toolbox lid: for
> each, when it helps, what it costs, and how you would know it worked. Then it shows the discipline
> that matters more than any technique, taking AtlasMart's order tracking from a failed load test to
> a passing one, one measured change at a time.

!!! abstract "Page facts"
    **Level:** Intermediate (what each technique does is Level 1; the measure-and-fix loop with
    Little's Law and before/after numbers is Level 2; choosing which technique to apply first and
    which to refuse is Level 3) · **Status:** Draft · **Time:** 60-75 minutes ·
    **Last verified:** 2026-12-17

## Learning objectives

After this page you should be able to:

- Describe each common scaling and optimization technique by when it helps, what it costs, and how
  you measure its effect, and find the page that teaches it in depth.
- Run the measure, find-the-bottleneck, change-one-thing loop, and tell a symptom (pool waits) from
  a cause (a saturated database).
- Size a connection pool with Little's Law and explain why a bigger pool is often worse.
- Replace offset pagination with keyset pagination and estimate the work saved.
- Order techniques from cheapest and most reversible to most expensive, and say no to the ones the
  measurements do not support.

## Prerequisites

- [Performance fundamentals and Little's Law](performance-fundamentals-and-littles-law.md) —
  percentiles, utilization, queueing, and L = λ × W, used throughout.
- [How to estimate load, throughput, storage, and capacity](capacity-estimation.md) — where the
  NFR-4 design peak (210 reads/s, 70 events/s) comes from.
- [Caching architecture](../databases-and-storage/caching-architecture.md) and
  [Relational databases and SQL internals](../databases-and-storage/relational-databases-and-sql-internals.md)
  — the Status Cache and Tracking Event Store this page tunes.

## The problem this solves

When a system is slow, teams reach for the technique they know best: instances, a cache, a
replica, shards. Often that moves the bottleneck, adds a component that fails in new ways, and
raises the bill, while the real cause (a query that grows with every page, a connection held across
a network call) stays put. What is scarce is the habit of measuring first, changing one thing, and
measuring again, plus a clear view of each technique's cost, so the cheapest effective one wins.

## What it is

**Scaling** adds capacity: more machines (horizontal) or bigger ones (vertical). **Optimization**
makes each unit of work cheaper or avoids it. Both serve a target, here a latency percentile at a
load (NFR-3 at the NFR-4 peak), and both are judged by measurement against that target.

The techniques fall into four moves, in the order an architect should usually try them:

| Move | Techniques | Typical effect |
|---|---|---|
| **Do less work** | Caching, CDN, static content, indexing, query optimization, pagination, lazy loading, compression | Removes work or bytes; often the largest and cheapest gains |
| **Do work more cheaply** | Connection pooling and reuse, batching, garbage collection and memory tuning, CPU profiling and code fixes | Same work, less overhead per unit |
| **Move work** | Async work, replicas, network optimization (move work closer or off the request path) | Latency off the critical path; reads off the primary |
| **Add capacity** | Horizontal and vertical scaling, load balancing, partitioning, sharding | More throughput; more components and cost |

Nearly all of these are long established; the maturity question is about specific newer variants.
As this page's judgment on 2026-12-17: newer HTTP content codings such as Zstandard (RFC 8878) and
continuous profiling in production are **Maturing** (check client and runtime support before
relying on them); the rest are **Established**.

## Mental model

Think of a restaurant kitchen at the Saturday rush. You can hire more cooks (horizontal), buy a
bigger stove (vertical), prepare sauces in advance (caching), plate desserts in batches, and send
bread out before the order is cooked (async work). A good head chef first stands at the pass with
a stopwatch and finds the station where plates pile up: a bigger stove does not help a slow dishwasher.

**Where the analogy breaks:** in a kitchen the pile-up is visible; in software it hides in pool
wait times, lock waits, and garbage-collection pauses that only instruments show. And a kitchen
does not have one regular who orders the whole menu at once (a deep pagination query) while
everyone else waits.

## Key terms

| Term | Meaning on this page |
|---|---|
| Bottleneck | The resource whose saturation limits throughput or sets latency at the target load |
| Baseline | Measurements (latency percentiles, throughput, utilization) at a known load, before a change |
| Connection pool | A set of open connections reused across requests; its size caps concurrent use |
| Hold time | How long a request keeps a pooled connection; with arrival rate it sets pool demand (λ × W) |
| Offset pagination | Fetching page *n* by skipping *n* × page size rows (`LIMIT ... OFFSET ...`) |
| Keyset pagination | Fetching the next page by continuing after the last row's sort key (also cursor or seek pagination) |
| Batching | Grouping many small operations into one request, statement, or transaction |
| Lazy loading | Fetching a resource only when needed (an image near the viewport, a related object on access) |
| Profiling | Sampling where a program spends CPU time or memory, usually shown as a flame graph |
| Coordinated omission | A load-test error where a slowed system also slows the generator, hiding the worst latencies |

## How it works

### The method: measure, find the bottleneck, change one thing

```mermaid
flowchart TB
    T["Target: percentile at a load<br/>(NFR-3 at the NFR-4 peak)"] --> M["Measure: load test at the target,<br/>traces, RED per route, USE per resource"]
    M --> B["Find the bottleneck: the saturated<br/>resource, and what saturates it"]
    B --> C["Change one thing, the cheapest<br/>that removes the cause"]
    C --> R["Re-measure at the same load<br/>and compare with the baseline"]
    R -->|"target missed"| B
    R -->|"target met with margin"| K["Keep the new baseline,<br/>add an alert, stop"]
```

*Figure 1. The optimization loop. One change per iteration, so each number can be attributed.*

How to read it: the loop starts from a target, not from a technique. **RED** (rate, errors,
duration per route) finds *where* time goes; the **USE method** (for every resource, check
utilization, saturation, and errors) finds *which resource* is full. Traces split one slow request
into hops; profiles split one hop into functions. The rules that keep the loop honest: test at the
design peak with the target utilization (the [fundamentals page](performance-fundamentals-and-littles-law.md#utilization-drives-queueing-delay-non-linearly)
shows why latency explodes near saturation), change one variable at a time, and remember that a
fix can save at most the share of time the fixed part takes.

Each technique below gets the same card: **when it helps, what it costs, how you measure it**, and
where it is taught in depth.

### Scaling out and up, and load balancing

| Technique | When it helps | What it costs | How you measure it | Go deeper |
|---|---|---|---|---|
| Horizontal scaling | Stateless tiers whose CPU or memory is the bottleneck; also for availability | More instances, more connections to shared stores, state must live elsewhere | Throughput per instance stays flat as instances grow; CPU per instance falls | [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md#stateless-and-stateful-scaling); [compute autoscaling](../cloud-architecture/compute-options-and-sizing.md#instance-groups-and-autoscaling) |
| Vertical scaling | Stateful stores (a database primary) and single-threaded hot spots; quick relief | Cost rises faster than capacity at the top sizes; a ceiling; often a restart | Utilization of the bottleneck resource drops; latency at the same load drops | [Compute options and sizing](../cloud-architecture/compute-options-and-sizing.md) |
| Load balancing | Spreading requests across instances and zones; removing failed instances | A component to run; health-check design; sticky sessions undo the spread | Requests and CPU per instance are even; error rate during instance failure | [Load balancing](../networking/network-security-load-balancing-and-traffic-flow.md#l4-and-l7-load-balancing-reverse-and-forward-proxies) |

Horizontal scaling helps only when the bottleneck is in the tier you scale. Adding API instances in
front of a saturated database adds callers to the saturated resource, and each instance brings its
own connection pool.

### Doing less work: caching, CDN, and static content

| Technique | When it helps | What it costs | How you measure it | Go deeper |
|---|---|---|---|---|
| Caching | Repeated reads of data that changes slowly or tolerates staleness; hot keys | Staleness, invalidation logic, stampedes, a component that can fail | Hit ratio per key class; origin load and latency with and without the cache | [Caching architecture](../databases-and-storage/caching-architecture.md); [Lab 02](../labs/lab-02-cache-hit-and-miss.md) |
| CDN | Public, cacheable content read from many places; TLS and TCP set-up near users | Cache-control discipline; purge workflow; a risk of caching private responses | Edge hit ratio, origin requests per second, time to first byte by region | [CDN and HTTP caching](../databases-and-storage/caching-architecture.md#cdn-and-http-caching); [edge termination](../networking/transport-and-application-protocols.md) |
| Static content | Assets that do not depend on the user: scripts, styles, images, pre-rendered pages | A build step; versioned file names for safe long caching | Share of requests served as static files; origin CPU per page view | [E-commerce architecture](../industry-architectures/e-commerce.md#high-traffic) |

A cache is an optimization, not a capacity plan: the origin must survive a cold cache, a flushed
cache, or a cache outage at the load it will then see.

### Database access: indexing, query optimization, and pagination

| Technique | When it helps | What it costs | How you measure it | Go deeper |
|---|---|---|---|---|
| Indexing | Selective predicates and sorts on hot queries | Write cost and storage per index; wrong column order helps nobody | Query plan (index scan, no sort step); rows read per row returned | [Indexes and the B-tree](../databases-and-storage/relational-databases-and-sql-internals.md#indexes-and-the-b-tree); [Lab 06](../labs/lab-06-indexing-and-query-plans.md) |
| Query optimization | Queries that read far more than they return: missing predicates, N+1 access, functions on indexed columns | Engineering time; plans can change with data and versions | Top queries by total time (rate × mean time); plan before and after | [Query execution and plans](../databases-and-storage/relational-databases-and-sql-internals.md#query-execution-and-plans) |
| Pagination | Large result sets; deep scrolling or batch jobs walking a collection | Keyset pagination cannot jump to page 57 and needs an index on the sort key | Latency by page depth; rows read per page | [API pagination](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md#step-4-pagination-filtering-and-sorting); this page's lab |

Offset pagination looks free and is not. PostgreSQL's documentation notes that rows skipped by
`OFFSET` must still be computed inside the server, so page *n* costs work proportional to *n*.
Walking a whole collection of *N* rows with page size *p* by offset reads about *N*² ÷ (2*p*) rows;
by keyset, about *N*. Keyset pagination asks "rows after the last one I saw" with
`WHERE (sort_key, id) > (?, ?) ORDER BY sort_key, id LIMIT p`, which an index on `(sort_key, id)`
answers by descending once and reading forward. It also stays correct when rows are inserted
between pages.

### Connections: pooling and reuse

| Technique | When it helps | What it costs | How you measure it | Go deeper |
|---|---|---|---|---|
| Database connection pooling | Every service that talks to a database; essential when connection set-up (TLS, authentication, a server process) is costly | Pool waits when undersized; idle server connections and reconnect storms when oversized | Pool in-use, wait time, and timeouts; Little's Law: demand = query rate × hold time | [Connection pooling](../databases-and-storage/relational-databases-and-sql-internals.md#connection-pooling); [connection management](../databases-and-storage/advanced-database-architecture.md#connection-management) |
| Connection reuse (HTTP keep-alive, HTTP/2 multiplexing, TLS session resumption) | Service-to-service calls and clients on high-latency links | Long-lived connections pin load to one backend; idle-timeout mismatches cause resets | New connections per request; handshake time in traces | [Transport and application protocols](../networking/transport-and-application-protocols.md#http11-http2-and-http3) |

Two sizing facts drive most pool decisions. First, **demand is rate × hold time**, and hold time is
how long code keeps the connection, not how long the SQL runs: an ORM that opens a session at the
start of a request and closes it at the end holds the connection through every network call in
between. Second, a database's useful concurrency is bounded by its cores and storage; the
PostgreSQL wiki's long-standing starting point for active connections is about twice the core
count plus the effective number of disks (zero when the data is cached). Beyond that, a larger pool
moves the queue from the application into the database, where it is harder to see.

### Moving and grouping work: async work and batching

| Technique | When it helps | What it costs | How you measure it | Go deeper |
|---|---|---|---|---|
| Async work | Work the caller need not wait for: notifications, exports, enrichment, absorbing bursts | Eventual completion, retries, idempotency, dead-letter handling, a queue to run | Request latency without the work; queue depth, age of oldest message, drain time | [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md); [Lab 03](../labs/lab-03-queue-retries-and-dead-letter.md) |
| Batching | Many small writes or calls with a fixed cost each (commit, round trip, request header) | Added latency while a batch fills; partial-failure handling; bigger blast radius per batch | Operations per commit or call; throughput and p99 at the batch size chosen | This page's lab; [backpressure](../messaging-and-streaming/message-queues-and-brokers.md#backpressure-and-flow-control) |

Batching trades a little latency for a lot of throughput: the lab shows per-event cost falling
roughly in proportion to the number of commits saved. Bound the batch by size *and* time, so that a
quiet period does not hold a half-full batch forever.

### Fewer bytes, later: compression, lazy loading, and the network

| Technique | When it helps | What it costs | How you measure it | Go deeper |
|---|---|---|---|---|
| Compression | Text responses (JSON, HTML, scripts) over slow or metered links; large payloads between regions | CPU on both ends; no gain on small or already compressed data; side-channel risk (see Security) | Bytes on the wire per response; CPU per request; transfer time on a slow profile | RFC 9110 content coding; Brotli (RFC 7932) |
| Lazy loading | Pages with content below the fold; object graphs where related data is rarely used | Layout shift if sizes are not reserved; in ORMs, hidden N+1 queries | Initial page weight and time to interactive; queries per request | [HTML `loading` attribute](https://html.spec.whatwg.org/multipage/urls-and-fetching.html#lazy-loading-attributes) |
| Network optimization | Chatty calls across zones or regions; many round trips per page | Co-location trades resilience; aggregation endpoints add coupling | Round trips per request; cross-zone bytes; time spent in network hops in traces | [Round trips](../networking/transport-and-application-protocols.md#round-trips-where-the-time-goes) |

Lazy loading has two meanings with opposite reputations. In browsers, `loading="lazy"` on images and
iframes defers what the user may never see. In object-relational mappers, lazy loading of related
objects turns one list query into one query per row (the **N+1 pattern**); the fix is to fetch the
related rows in one query or in a batch.

### Splitting data: partitioning, sharding, and replicas

| Technique | When it helps | What it costs | How you measure it | Go deeper |
|---|---|---|---|---|
| Partitioning (inside one database) | Very large tables with time-based retention or queries that touch one range | Partition key in queries; planning and maintenance | Partitions pruned per query; time to drop old data | [Declarative partitioning](../databases-and-storage/advanced-database-architecture.md#declarative-partitioning-inside-one-server) |
| Sharding (across databases) | Write throughput or data size beyond one primary, after cheaper options | Cross-shard queries and transactions, rebalancing, hot shards, operations | Per-shard load spread; cross-shard query share | [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md); [Lab 08](../labs/lab-08-sharding-and-consistent-hashing.md) |
| Read replicas | Read-heavy loads and reports that can tolerate seconds of lag | Replication lag and read-your-writes surprises; more servers | Replica lag; primary read share before and after | [Replication topologies](../distributed-systems/scaling-partitioning-and-replication.md#replication-topologies); [Lab 09](../labs/lab-09-replication-lag.md) |

These are the most expensive moves to reverse. The [scaling page's worked example](../distributed-systems/scaling-partitioning-and-replication.md#worked-example-when-does-atlasmart-partition-the-tracking-event-store)
shows AtlasMart's Event Store staying on one primary for years.

### Runtime: garbage collection, memory, and CPU profiling

| Technique | When it helps | What it costs | How you measure it | Go deeper |
|---|---|---|---|---|
| Garbage collection and memory optimization | Tail latency from collection pauses; containers killed at memory limits; allocation-heavy hot paths | Runtime-specific tuning that changes between versions; memory headroom | Pause times and frequency against p99; resident memory against the limit; allocation rate | [Memory management](../foundations/programming-paradigms-and-concurrency.md#memory-management); [where an instance saturates](../foundations/computers-operating-systems-and-linux-for-architects.md#worked-example-where-one-atlasmart-tracking-api-instance-saturates) |
| CPU profiling | CPU is the bottleneck (USE says so) and you do not know which code burns it | Sampling overhead; profiling endpoints must be protected | Flame graph share per function before and after; CPU per request | [Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md); Python's `cProfile` |

Profile before optimizing code. A flame graph shows the share of samples per call stack; the
widest frames are the candidates, and they are rarely the ones a team would have guessed.

## Worked example: AtlasMart order tracking misses NFR-3 at the NFR-4 peak

AtlasMart runs its 2027 sale-season readiness test on the order-tracking service. Numbers from
earlier pages are cited; new ones are numbered SO-1 to SO-9 and are assumptions. Measured values
are **illustrative test results**, to be replaced by a real test.

| # | Assumption | Value |
|---|---|---|
| SO-1 | Test profile: NFR-4 design peak on today's fleet | 210 reads/s + 70 events/s; 3 API instances, pool 10 each ([relational page](../databases-and-storage/relational-databases-and-sql-internals.md#connection-pool)) |
| SO-2 | New since the 2026 estimate: a carrier reconciliation feed, `GET /v1/carriers/{id}/events?offset=&limit=100`, walked by a job with 4 workers scheduled every 5 minutes | Offset pagination on the primary |
| SO-3 | The API's data-access layer opens a session per request, holding a connection for the whole request | Including the Order Management System (OMS) ownership check |
| SO-4 | Per-request time at light load: API work 30 ms, OMS check 25 ms, SQL statements 10 ms | Hold time 65 ms under SO-3 |
| SO-5 | Sale-day scan events per carrier per 24 hours | 480,000 × 3 ÷ 12 = 120,000 |
| SO-6 | Feed page time on the primary: offset at mean depth (60,000 rows); keyset | 450 ms; 6 ms |
| SO-7 | Reads that run SQL once the cache is in front (status misses plus timelines) | 35%; mean hold 8 ms, p99 40 ms |
| SO-8 | Primary database size | 8 vCPU, working set cached |
| SO-9 | Order-to-owner mappings cached for 24 hours; views per in-transit order per day | 4 ([capacity page](capacity-estimation.md#step-1-workload)), so 3 of 4 hit |

### Step 1 — Measure

At 210 reads/s the test reports (illustrative): **p95 1,240 ms and p99 3,100 ms** at the gateway
against NFR-3's 300 ms and 800 ms. API CPU **31%** (NFR-4 allows 70%), database CPU **88%**,
pool wait p95 **870 ms**, and the reconciliation feed query at **71%** of total database time. A
trace of a slow request shows 870 ms waiting for a connection, then about 160 ms of work.

The tempting fixes are visible in those numbers. "Pool waits are high, so raise the pool to 50."
"Latency is high, so add API instances." Neither matches the evidence: the API is at 31% CPU, and
the pool waits for a reason the next step finds.

### Step 2 — Find the bottleneck with Little's Law

Pool demand is arrival rate × hold time, summed over everything that holds a connection:

- **Tracking reads (SO-3, SO-4):** the SQL part runs on a database at 88% CPU, so with the
  fundamentals page's multiplier 1 ÷ (1 − 0.88) ≈ 8.3 its 10 ms becomes about 83 ms. Hold time ≈
  30 + 25 + 83 = **138 ms**, and demand = 210 × 0.138 ≈ **29.0 connections**.
- **Reconciliation feed (SO-2, SO-6):** one pass walks 120,000 ÷ 100 = 1,200 pages; at 450 ms each
  a pass takes 540 s, longer than the 300 s schedule, so the 4 workers never idle: **4.0
  connections** (Little's Law for a closed loop: L equals the number of workers).
- **Total:** about **33 connections wanted, 30 available**. Demand above capacity means the wait
  queue only grows until requests time out.

```mermaid
sequenceDiagram
    participant API as Tracking API
    participant P as Connection pool
    participant OMS as Order Management System
    participant DB as Event Store primary
    API->>P: acquire at request start (session per request)
    P-->>API: connection, after waiting for a free slot
    API->>OMS: ownership check, connection still held
    OMS-->>API: owner confirmed
    API->>DB: status and timeline SQL, slowed by 88% CPU
    DB-->>API: rows
    API->>P: release at request end
```

*Figure 2. Why the pool is full. Each read holds a connection through the OMS call and through
queueing at a busy database, so hold time, not query count, drives demand.*

The diagnosis: pool waits are the **symptom**; the **cause** is database CPU, driven by deep offset
scans, with session-per-request **amplifying** it by holding connections through unrelated work.
Raising the pool to 50 would admit more concurrent queries into an 88%-busy database and lengthen
every hold. Order of fixes: remove the work that saturates the database, then shorten holds.

### Step 3 — Fix 1: keyset pagination for the feed

Rows the database reads per pass, page size 100, 1,200 pages:

- **Offset:** page *k* skips 100 × *k* rows, so 100 × (0 + 1 + ... + 1,199) + 120,000 =
  100 × 719,400 + 120,000 = **72,060,000 rows**.
- **Keyset:** each page continues after the previous page's last `(received_at, event_id)`:
  **120,000 rows**, about 600 times fewer, plus one index descent per page.

The change adds an index on `(carrier_id, received_at, event_id)` and an opaque cursor in the API.
A pass now takes 1,200 × 6 ms = 7.2 s, so the feed holds 4 × 7.2 ÷ 300 ≈ **0.1 connections**. Re-run
(illustrative): database CPU **34%**; the SQL multiplier falls to 1 ÷ 0.66 ≈ 1.5, so holds are
30 + 25 + 15 = 70 ms and read demand is 210 × 0.070 = **14.7 connections**. Latency: p95 **410
ms**, p99 **1,050 ms**. Better, still failing; the trace now shows the OMS check (p95 140 ms) and
bursts of pool waiting.

### Step 4 — Fix 2: hold connections only for SQL, and size the pool

The data-access code acquires a connection around the SQL statements and releases it before any
remote call. Now only reads that run SQL hold a connection, and only for the SQL (SO-7):

- **Fleet average:** 210 × 0.35 × 0.008 = **0.59 connections** busy, down from 14.7.
- **Pool sizing per instance, one zone lost** (2 instances carry 210 reads/s, 105 each): SQL rate
  105 × 0.35 = 36.75/s; mean busy 36.75 × 0.008 = **0.29**; a burst check at twice the rate with
  p99 holds, 73.5 × 0.040 = **2.9**. A pool of 10 covers the burst 3.4 times over, so it stays at 10
  (the advanced database page's pooler keeps the server side at 20 connections).
- **The proposal to raise the pool to 50:** at the worst case of 10 pods (HPA maximum 9 plus a
  rollout surge) that is 500 client connections, against a primary whose useful concurrency is roughly 2 × 8 cores + 0 = **16**
  active connections (PostgreSQL wiki heuristic, SO-8). Rejected.

Re-run (illustrative): pool wait disappears from traces; p95 **275 ms**, p99 **720 ms**. NFR-3 is
met, by 25 ms at p95: too thin for a sale day.

### Step 5 — Fix 3: cache the ownership mapping

Every read still calls the OMS to confirm that the order belongs to the caller (NFR-5). The
mapping from order to owner does not change after the order is placed, so the API caches it in
the Status Cache for 24 hours (SO-9): with 4 views per order per day, 3 of 4 hit, and OMS calls
fall from 210/s to 210 × 0.25 ≈ **53/s**. Account merges and erasure requests delete the key, and
a cache miss always falls back to the OMS, so authorization never depends on a stale "yes" for
longer than the deletion path takes. Re-run (illustrative): p95 **205 ms**, p99 **560 ms**.

| Step | Change | p95 | p99 | Database CPU | Pool demand of 30 | NFR-3 |
|---|---|---|---|---|---|---|
| 0 | Baseline | 1,240 ms | 3,100 ms | 88% | ≈ 33 | Missed |
| 1 | Keyset pagination on the feed | 410 ms | 1,050 ms | 34% | ≈ 14.8 | Missed |
| 2 | Connections held only for SQL | 275 ms | 720 ms | 33% | ≈ 0.6 | Met, thin margin |
| 3 | Ownership mapping cached | 205 ms | 560 ms | 33% | ≈ 0.6 | Met, 95 ms margin at p95 |

### What the team did not do, and why

- **More API instances:** API CPU was 31%; the bottleneck was elsewhere.
- **A bigger database:** 88% CPU came from one access pattern; a larger instance would have hidden
  it for one season at a higher monthly cost.
- **Sharding or a CDN:** the Event Store is small ([scaling page](../distributed-systems/scaling-partitioning-and-replication.md#part-1-today-a-single-primary-is-fine-for-years)),
  and tracking responses are private per customer (NFR-5), so not CDN-cacheable.
- **Kept for later:** moving the reconciliation feed to the read replica (seconds of lag are fine
  for reconciliation), and micro-batching the Event Processor's writes (up to 20 events or 50 ms
  per transaction would cut peak commits from 70/s to about 4/s at a freshness cost of at most
  50 ms against NFR-1's 60 s). Neither is needed for NFR-3; both are year-two headroom.

## Real-world architecture example

A common shape for performance work in a product organization: per-route latency SLOs at the
gateway; RED dashboards per service and USE dashboards per resource; traces with database and pool
spans; a continuous or on-demand profiler; a load-test environment and a standard profile per
service (design peak, spike, soak) run before every peak season and after risky changes; and a
performance review in design reviews asking three questions of any proposed technique: which
measurement says this is the bottleneck, what does it cost to run and to undo, and how will we know
it worked? Case studies [01](../end-to-end-case-studies/cs-01-highly-available-three-tier-web-application.md)
and [04](../end-to-end-case-studies/cs-04-e-commerce-with-flash-sale-traffic.md) apply many of these
techniques end to end.

## Design choices and trade-offs

| Choice | Favour when | Avoid when |
|---|---|---|
| Optimize before scaling | A measured bottleneck has a cheap fix (index, pagination, hold time) | The service is already efficient and simply busier; then scale |
| Scale out the stateless tier | API CPU or memory is the bottleneck | The shared store behind it is the bottleneck |
| Scale up the database | Short-term relief while a structural fix is built | It postpones a query problem at a rising cost |
| Keyset pagination | Feeds, exports, infinite scroll, batch jobs | Users need to jump to an arbitrary page number |
| Larger connection pool | Measured demand (λ × hold) approaches the pool and the database has spare cores | The database is busy, or holds are long because of non-database work |
| Cache derived or immutable data | Reads dominate and staleness is bounded by design | Correctness needs the latest value and invalidation is unreliable |
| Batch writes | Many small writes with a fixed per-commit cost | Each write must be individually durable before replying |
| Shard | One primary cannot carry the write rate or data after cheaper moves | Before indexes, pagination, partitioning, and replicas have been tried |

## Failure modes and anti-patterns

- **Optimizing without a target or a baseline.** Prevent: write the percentile and load first.
- **Fixing the symptom.** Raising pools, timeouts, or instance counts because waits are high.
  Detect: utilization of the shared resource. Prevent: Little's Law on hold times.
- **A cache over a slow query.** The query still runs on every miss and on every cold start.
  Prevent: fix the query, then cache; protect against stampedes.
- **Offset pagination in batch jobs.** Cost grows with the square of the collection. Detect: page
  latency rising with depth. Prevent: keyset cursors.
- **Lazy-loading N+1.** One list page issues hundreds of queries. Detect: queries per request.
- **Sharding first.** Prevent: the cheaper moves above, measured.
- **Benchmark theatre.** A laptop, a warm cache, a closed-loop generator that slows with the system
  (coordinated omission), several changes at once. Prevent: production-like data, open-loop load at
  the design peak, one change per run.
- **Copied runtime flags.** GC or memory settings from a blog post for another version. Prevent:
  measure pauses first; read the runtime's current documentation.

## Security considerations

- **Caches and CDNs must not cross users.** Private responses carry `Cache-Control: private` (RFC
  9111 semantics); cache keys include the identity when content depends on it; the ownership cache
  in the worked example stores a fact, not a response, and is deleted on account changes.
- **Cursors are input.** A keyset cursor is opaque to clients but must be validated or signed, and
  authorization runs on every page; never trust a cursor to encode "allowed" rows.
- **Compression side channels.** Compressing a response that mixes a secret with
  attacker-controlled text can leak the secret through response length (the BREACH class of
  issues). Do not compress such responses, or separate secrets from reflected input.
- **Profilers and debug endpoints** expose memory and code paths: authenticate them and keep them
  off the public network.
- **Bounds against abuse.** Maximum page sizes, batch sizes, and per-client rate limits stop one
  caller from turning an optimization into a denial of service; separate pools (bulkheads) stop one
  slow dependency from taking every connection.

## Performance, reliability, and cost

- **Performance:** most large wins come from doing less work; most capacity additions buy linear
  gains at linear cost. Re-baseline after every change.
- **Reliability:** each technique adds a failure mode: caches go cold, replicas lag, CDNs serve
  stale or wrong content, batches fail as a unit, queues back up. Plan the degraded mode with the
  optimization ([resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)).
- **Cost:** compare cost per request before and after. In the worked example the three fixes added
  one index and one cache key family; the rejected options (a bigger database, more instances)
  would each have added a monthly cost without meeting the target
  ([FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: batching and keyset pagination in SQLite

This mini-lab uses only the Python standard library (Python 3.14.7, SQLite 3.53.4 as bundled) to
measure two techniques from the worked example on your machine: per-row versus batched commits, and
offset versus keyset pagination over one carrier's 120,000 sale-day events (SO-5). Absolute times
depend on the machine and disk; compare the ratios.

1. Save the script as `batch_and_page.py` and run `python3 batch_and_page.py` (about 10 seconds;
   the database lives in a temporary directory and is deleted afterwards).
2. In Part 1, find how per-event cost changes with batch size. In Part 2, find how offset latency
   grows with page depth and compare the full walks.
3. On macOS, set `FULLFSYNC = True` and rerun Part 1. What does a commit cost when it must reach
   the drive's stable storage, and what does that mean for the Event Processor?

```python
"""Per-row versus batched inserts, and offset versus keyset pagination, in SQLite (standard library)."""
import os
import sqlite3
import statistics
import tempfile
import time

EVENTS, PAGE = 1_440_000, 100   # 12 carriers x 120,000 events (sale-day assumption SO-5)
FULLFSYNC = False                # macOS only: True makes each commit flush the drive cache


def connect(path):
    db = sqlite3.connect(path, isolation_level=None)      # autocommit unless we BEGIN
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("PRAGMA synchronous=FULL")                 # every commit waits for the disk
    db.execute(f"PRAGMA fullfsync={'ON' if FULLFSYNC else 'OFF'}")
    db.execute("""CREATE TABLE IF NOT EXISTS scan_events (
                    event_id INTEGER PRIMARY KEY, carrier_id INTEGER, received_at INTEGER,
                    status TEXT, location_text TEXT)""")
    return db


def rows(start, n):
    return [(start + i, i % 12, 1_000_000 + start + i, "IN_TRANSIT", "hub " + str(i % 40))
            for i in range(n)]


def insert_rows(db, data, batch):
    sql = "INSERT INTO scan_events VALUES (?, ?, ?, ?, ?)"
    t0 = time.perf_counter()
    for i in range(0, len(data), batch):
        db.execute("BEGIN")
        db.executemany(sql, data[i:i + batch])
        db.execute("COMMIT")
    return time.perf_counter() - t0


def median_ms(fn, repeat=7):
    times = []
    for _ in range(repeat):
        t0 = time.perf_counter()
        fn()
        times.append((time.perf_counter() - t0) * 1000)
    return statistics.median(times)


with tempfile.TemporaryDirectory() as tmp:
    db = connect(os.path.join(tmp, "tracking.db"))
    print(f"SQLite {sqlite3.sqlite_version}, WAL, synchronous=FULL, fullfsync={FULLFSYNC}")
    print("Part 1: insert 2,000 scan events")
    print("batch size   commits   seconds   events/s   ms per event")
    next_id = 0
    for batch in (1, 10, 100, 2_000):
        data = rows(next_id, 2_000)
        next_id += 2_000
        secs = insert_rows(db, data, batch)
        print(f"{batch:>10,} {2_000 // batch:>9,} {secs:>9.3f} {2_000 / secs:>10,.0f} "
              f"{secs / 2_000 * 1000:>13.3f}")

    db.execute("DELETE FROM scan_events")
    insert_rows(db, rows(0, EVENTS), 100_000)
    db.execute("CREATE INDEX ix_carrier_time ON scan_events (carrier_id, received_at, event_id)")
    db.execute("ANALYZE")
    per_carrier = db.execute("SELECT COUNT(*) FROM scan_events WHERE carrier_id = 3").fetchone()[0]
    pages = per_carrier // PAGE
    print(f"\nPart 2: one carrier's feed, {per_carrier:,} events, {PAGE} per page "
          f"({pages:,} pages), index on (carrier_id, received_at, event_id)")

    def offset_page(n):
        return db.execute("""SELECT event_id, received_at, status FROM scan_events
                             WHERE carrier_id = 3 ORDER BY received_at, event_id
                             LIMIT ? OFFSET ?""", (PAGE, n * PAGE)).fetchall()

    def keyset_page(after):
        return db.execute("""SELECT event_id, received_at, status FROM scan_events
                             WHERE carrier_id = 3 AND (received_at, event_id) > (?, ?)
                             ORDER BY received_at, event_id LIMIT ?""",
                          (after[0], after[1], PAGE)).fetchall()

    # the keyset cursor for page n is the last row of page n-1
    print("page number   offset ms   keyset ms   same rows?")
    for n in (0, pages // 10, pages // 2, pages - 1):
        prev = offset_page(n - 1)[-1] if n else None
        cursor = (prev[1], prev[0]) if prev else (-1, -1)
        same = offset_page(n) == keyset_page(cursor)
        print(f"{n:>11,} {median_ms(lambda: offset_page(n)):>11.3f} "
              f"{median_ms(lambda: keyset_page(cursor)):>11.3f}   {same}")

    def walk(kind):
        cursor, total = (-1, -1), 0
        for n in range(pages):
            page = offset_page(n) if kind == "offset" else keyset_page(cursor)
            cursor, total = (page[-1][1], page[-1][0]), total + len(page)
        return total

    for kind in ("offset", "keyset"):
        t0 = time.perf_counter()
        total = walk(kind)
        print(f"full walk, {kind}: {total:,} rows in {time.perf_counter() - t0:.3f} s")
    base = ("EXPLAIN QUERY PLAN SELECT event_id, received_at, status FROM scan_events "
            "WHERE carrier_id = 3 {} ORDER BY received_at, event_id LIMIT 100 {}")
    for kind, extra in (("offset", ("", "OFFSET 60000")),
                        ("keyset", ("AND (received_at, event_id) > (1, 1)", ""))):
        print(f"{kind} plan:", db.execute(base.format(*extra)).fetchall()[0][-1])
    db.close()
```

Output of step 1, as run for this page (Apple M1, local SSD):

```text
SQLite 3.53.4, WAL, synchronous=FULL, fullfsync=False
Part 1: insert 2,000 scan events
batch size   commits   seconds   events/s   ms per event
         1     2,000     0.123     16,225         0.062
        10       200     0.012    169,516         0.006
       100        20     0.003    607,118         0.002
     2,000         1     0.002    949,780         0.001

Part 2: one carrier's feed, 120,000 events, 100 per page (1,200 pages), index on (carrier_id, received_at, event_id)
page number   offset ms   keyset ms   same rows?
          0       0.110       0.116   True
        120       0.612       0.113   True
        600       2.625       0.113   True
      1,199       5.587       0.114   True
full walk, offset: 120,000 rows in 3.233 s
full walk, keyset: 120,000 rows in 0.173 s
offset plan: SEARCH scan_events USING INDEX ix_carrier_time (carrier_id=?)
keyset plan: SEARCH scan_events USING INDEX ix_carrier_time (carrier_id=? AND received_at>?)
```

??? question "Hint: reading the numbers"
    Part 1: ten events per commit cut per-event cost about tenfold; beyond 100 the commit is no
    longer the main cost. With `FULLFSYNC = True` on the same machine, one event per commit took
    3.922 ms (255 events/s) and 2,000 per commit 307,448 events/s: when each commit must reach
    stable storage, batching is worth over a thousandfold. SQLite's FAQ makes the same point: it
    can do many inserts per second but only a limited number of transactions. Part 2: offset latency
    grows linearly with depth (about 50 times slower at the last page) while keyset stays flat, and
    both return the same rows. The plans show why: both use the index, but offset can only seek to
    the carrier and must step over every skipped row; keyset seeks straight to the cursor. The full
    walk is 19 times slower by offset here; the ratio grows with collection size, because offset's
    total work grows with the square of the row count.

## Knowledge check

1. Name the four moves into which this page groups techniques, and the order to try them in.

    ??? success "Answer"
        Do less work, do work more cheaply, move work, add capacity. Cheapest and most reversible
        first; sharding and other structural changes last, and only when measurements demand them.

2. In Step 1, pool waits were 870 ms at p95. Why was raising the pool the wrong fix?

    ??? success "Answer"
        Pool waits were a symptom. Demand (≈ 33 connections against 30) was inflated by database CPU
        at 88% and by holds that spanned the OMS call. A bigger pool would admit more concurrent
        queries into the busy database and make every hold longer.

3. Compute the rows read to walk 120,000 rows at 100 per page by offset and by keyset.

    ??? success "Answer"
        Offset: 100 × (0 + ... + 1,199) + 120,000 = 72,060,000. Keyset: 120,000, about 600 times
        fewer. In general offset reads about N² ÷ (2p).

4. After Fix 2, size the per-instance pool for 105 reads/s, 35% running SQL, 8 ms mean and 40 ms
   p99 hold. What does the PostgreSQL wiki heuristic add?

    ??? success "Answer"
        Mean busy 105 × 0.35 × 0.008 ≈ 0.29; burst check 73.5 × 0.040 ≈ 2.9; a pool of 10 is ample.
        The heuristic (about 2 × cores + effective disks, so about 16 for 8 cores and a cached
        working set) caps useful active connections at the database, whatever the client pools add up to.

5. Give one case where batching is the wrong choice.

    ??? success "Answer"
        When each operation must be durable before the caller gets a reply and the added wait would
        break the latency target, or when one bad item would fail a whole batch that cannot be
        retried item by item.

6. What are the two meanings of lazy loading, and which one causes N+1 queries?

    ??? success "Answer"
        Deferring off-screen resources in the browser (`loading="lazy"`), which saves bytes; and
        loading related objects on access in an ORM, which can issue one query per row (N+1).

7. Why was a CDN rejected for the tracking API, and what security rule backs that up?

    ??? success "Answer"
        Responses are private per customer (NFR-5), so a shared cache could serve one customer's
        order to another. Private responses carry `Cache-Control: private` and must not be stored by
        shared caches.

## Architecture discussion questions

1. The business portal wants a "download all my shipments" export for large customers. Which
   techniques from this page apply (pagination, async work, batching, compression, replicas), in
   what order, and what would you measure?
2. A teammate proposes sharding the Event Store "before the sale, to be safe". Using the worked
   example and the scaling page, argue for or against, and name the evidence that would change your
   mind.
3. The ownership cache made authorization depend on cached data. Which events must delete a key,
   what happens if a deletion is lost, and is a 24-hour lifetime acceptable for NFR-5?

## Summary

Scaling adds capacity; optimization removes or cheapens work. Each technique has a time to use it,
a price, and a measurement that proves it worked, and most are taught in depth elsewhere on this
site. The discipline matters more than the toolbox: set a target, measure at the design peak, find
the saturated resource and what saturates it, change one thing, and measure again. In the AtlasMart
example pool waits were the symptom; deep offset scans and connections held across a network call
were the causes. Keyset pagination, shorter connection holds sized with Little's Law, and a cached
ownership mapping took p95 from 1,240 ms to 205 ms without one new server.

## Related topics

- **Before:** [Performance fundamentals and Little's Law](performance-fundamentals-and-littles-law.md);
  [Capacity estimation](capacity-estimation.md);
  [Caching architecture](../databases-and-storage/caching-architecture.md);
  [Relational databases and SQL internals](../databases-and-storage/relational-databases-and-sql-internals.md)
- **Alongside:** [Advanced database architecture](../databases-and-storage/advanced-database-architecture.md);
  [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md);
  [Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md);
  [API design](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md);
  [Lab 01: latency and throughput](../labs/lab-01-latency-and-throughput.md);
  [Lab 06: indexing and query plans](../labs/lab-06-indexing-and-query-plans.md)
- **Next:** [Search architecture](../emerging-architectures/search-architecture.md);
  [Real-time systems](../emerging-architectures/real-time-systems.md);
  [Application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md)

## References

| Source | Type | Checked |
|---|---|---|
| PostgreSQL wiki, [Number Of Database Connections](https://wiki.postgresql.org/wiki/Number_Of_Database_Connections) | Community documentation (pool-size heuristic) | 2026-12-17 |
| PostgreSQL documentation, [LIMIT and OFFSET](https://www.postgresql.org/docs/current/queries-limit.html) and [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html) | Official documentation | 2026-12-17 |
| M. Winand, [We need tool support for keyset pagination](https://use-the-index-luke.com/no-offset) (Use The Index, Luke) | Article (keyset pagination) | 2026-12-17 |
| SQLite, [Frequently Asked Questions](https://www.sqlite.org/faq.html) (question 19), [PRAGMA statements](https://www.sqlite.org/pragma.html), and [Python `sqlite3`](https://docs.python.org/3/library/sqlite3.html) | Official documentation | 2026-12-17 |
| IETF, [RFC 9110 HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110) and [RFC 9111 HTTP Caching](https://www.rfc-editor.org/rfc/rfc9111) | Standards | 2026-12-17 |
| IETF, [RFC 7932 Brotli](https://www.rfc-editor.org/rfc/rfc7932) and [RFC 8878 Zstandard](https://www.rfc-editor.org/rfc/rfc8878) | Standards (compression formats) | 2026-12-17 |
| WHATWG HTML, [lazy loading attributes](https://html.spec.whatwg.org/multipage/urls-and-fetching.html#lazy-loading-attributes); MDN, [Lazy loading](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Lazy_loading) | Standard and documentation | 2026-12-17 |
| B. Gregg, [The USE Method](https://www.brendangregg.com/usemethod.html) and [Flame Graphs](https://www.brendangregg.com/flamegraphs.html) | Articles (method and visualization) | 2026-12-17 |
| Python documentation, [The Python Profilers](https://docs.python.org/3/library/profile.html) | Official documentation | 2026-12-17 |

## Review notes

- Canonical page for D14-T02. Every inventory item has a card (when it helps, what it costs, how to
  measure) linking its in-depth page; in depth here: the optimization loop, pool sizing with
  Little's Law and hold time, offset versus keyset pagination, and batching (both measured in the
  lab). Defined only: compression, network optimization, garbage collection, CPU profiling, static
  content, lazy loading.
- New AtlasMart assumptions SO-1 to SO-9 (table). Illustrative test results, to be replaced by a real
  test: baseline p95 1,240 / p99 3,100 ms, API CPU 31%, database CPU 88% then 34% then 33%, pool
  wait p95 870 ms, feed at 71% of database time, OMS check p95 140 ms; after the three fixes p95 410,
  275, 205 ms and p99 1,050, 720, 560 ms. Derived: pool demand ≈ 33, 14.8, 0.6; 72,060,000 versus
  120,000 rows per pass; 53 OMS calls/s. Reused: 3 instances and pool 10 (capacity and relational
  pages), 10-pod worst case and the 20-connection pooler (advanced database page), the M/M/1
  multiplier (fundamentals page), 4 views per order per day (capacity page).
- Reconcile: SO-4's 10 ms of SQL per read sits between the fundamentals page's 40 ms miss path and
  the relational page's 5 ms status read; the caching page doubts an 80% hit ratio, so SO-7 states
  its own 35% SQL share instead of a hit ratio.
- Checks on 2026-12-17: PostgreSQL's LIMIT/OFFSET page states that rows skipped by OFFSET are still
  computed in the server; the PostgreSQL wiki heuristic wording; SQLite FAQ 19 and the `fullfsync`
  pragma (macOS only, default off); MDN and WHATWG `loading` attribute; USE method definition. All
  external links returned HTTP 200. Lab run with `.venv/bin/python` (Python 3.14.7, SQLite 3.53.4,
  Apple M1); the `FULLFSYNC = True` figures in the hint come from a second run on the same machine.
