---
title: Real-time systems
description: "Hard and soft real time, latency budgets and tail latency, WebSocket vs SSE vs long polling, fan-out with backpressure, in-memory state, decision engines, and collaborative editing with OT and CRDTs."
domain: "Advanced and emerging architecture"
level: Advanced
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-17
coverage_ids:
  - D27-T02
prerequisites:
  - Performance fundamentals and Little's Law
  - Transport and application protocols
  - Event streaming and log-based architecture
  - Resilience mechanics, timeouts, retries, and backpressure
tags:
  - emerging-architectures
  - real-time
  - websockets
  - low-latency
  - decision-engines
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Real-time systems

> "Real time" in a requirements document can mean a brake controller that must act within 5
> milliseconds every time, or a stock counter that should look lively. The first is an engineering
> discipline of guaranteed deadlines; the second is a fan-out and freshness problem with a budget.
> This page separates them, then designs AtlasMart's live tracking push and sale-day stock counter
> for 100,000 connected clients, and sketches how collaborative editors merge concurrent typing.

!!! abstract "Page facts"
    **Level:** Advanced (hard, firm, and soft real time and the push protocols: Level 1; latency
    budgets, fan-out and fleet arithmetic, coalescing: Level 2; backpressure policy, durability of
    in-memory state, decision placement, and OT versus CRDT choices: Level 3) · **Status:** Draft ·
    **Time:** 60-75 minutes · **Last verified:** 2026-12-17

## Learning objectives

After this page you should be able to:

- Classify a requirement as hard, firm, or soft real time, and explain why most business "real time"
  is soft and belongs in ordinary distributed systems.
- Build a latency budget from end to end, and reason about tail latency in it.
- Choose between WebSocket, Server-Sent Events, and long polling for a push workload.
- Size a fan-out fleet, and protect it with coalescing, backpressure, and resume-by-sequence.
- Decide what in-memory state may be lost, place a rule or decision engine, and compare operational
  transformation with CRDTs for collaborative editing.

## Prerequisites

- [Performance fundamentals and Little's Law](../performance-and-scalability/performance-fundamentals-and-littles-law.md)
  — percentiles, queueing delay, and tail latency under fan-out.
- [Transport and application protocols](../networking/transport-and-application-protocols.md) —
  TCP, TLS, HTTP/2 and HTTP/3, and where WebSocket sits.
- [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md)
  — partitions, consumer lag, and stateful stream processing.
- [Resilience mechanics: timeouts, retries, and backpressure](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)
  — load shedding and backpressure in request paths.

## The problem this solves

Users expect screens that change by themselves: the parcel moves on the map, the counter ticks down,
a colleague's cursor appears in the document. Built naively, each feature polls an API every few
seconds, which multiplies load by the number of open screens and still feels slow. Built
ambitiously, teams reach for "low-latency" infrastructure the requirement never asked for. The
architect's job is to turn "real time" into a **number with a percentile**, decide which work
happens per event and which per client, and make the system degrade by getting slightly staler
rather than falling over when a sale brings 100,000 screens at once.

## What it is

A **real-time system** is one whose correctness depends on **when** a result is produced, not only
on what it is. The deadline's consequence sets the class (Kopetz and Steiner's textbook gives the
classic treatment):

| Class | Missing the deadline means | Typical examples | Where it runs |
|---|---|---|---|
| **Hard** | Failure, possibly unsafe; every deadline must be met by design | Brake and airbag control, a conveyor's emergency stop, flight control | Dedicated controllers, real-time operating systems, worst-case execution time analysis |
| **Firm** | The late result is worthless, but nothing breaks | A fraud score that arrives after authorization; a parcel divert decision after the parcel has passed | Bounded services with a deadline and a fallback |
| **Soft** | The result is still useful, just less so | Tracking updates, stock counters, chat, dashboards, collaboration | Ordinary distributed systems with percentile targets |

Almost every business requirement called "real time" is **soft**: a target such as "within 60 s for
99% of events" (AtlasMart's NFR-1) tolerates a miss, so it is met with queues, streams, and caches
sized against percentiles, not with deadline proofs. Firm requirements need an explicit deadline and
a **fallback when it passes** ([case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md)
applies a per-merchant-tier fallback after its 150 ms deadline). Hard requirements never cross a WAN
or a shared cloud service: they run on site, one of the reasons for [edge computing](edge-and-distributed-cloud.md).

The **maturity labels** below are this page's judgment as of 2026-12-17: **Established** (widely
used, patterns documented), **Maturing** (production use, support uneven), **Emerging** (early).

| Technology or idea | Maturity | Note |
|---|---|---|
| WebSocket (RFC 6455) | Established | Two-way messages over one long-lived connection |
| Server-Sent Events (WHATWG HTML) | Established | One-way server push over plain HTTP, with built-in resume |
| Long polling | Established | The fallback that works through nearly any proxy |
| WebSocket over HTTP/2 (RFC 8441) and HTTP/3 (RFC 9220) | Maturing | Support varies across browsers, proxies, and load balancers |
| WebTransport | Emerging | W3C Candidate Recommendation Snapshot (July 2026); QUIC-based streams and datagrams |
| Operational transformation for collaborative text | Established | Server-ordered; decades of production use |
| CRDT libraries for collaboration and local-first apps | Maturing | Convergence proven; metadata growth and intent issues still being worked |
| Decision tables and rule engines (DMN, RETE family) | Established | In-memory evaluation; governance is the hard part |

## Mental model

Picture a **radio traffic bulletin**. The station does not phone each driver; it broadcasts, and
anyone tuned in hears the latest state. A driver who missed a bulletin does not need the old one,
just the next. Separately, a driver can ring the traffic desk and ask about one road (the read API).
And in the control room, the signals at a level crossing run on their own wiring, never on the
broadcast (hard real time).

**Where the analogy breaks:** radio costs the same for one listener or a million; every pushed
message costs CPU and bandwidth per client, so slow listeners must be handled. And a radio listener
cannot ask "what did I miss since bulletin 4,812?"; a well-designed client can, by sequence number.

## Key terms

| Term | Meaning on this page |
|---|---|
| Hard / firm / soft real time | A missed deadline is a failure / makes the result worthless / makes it less valuable |
| Latency budget | The end-to-end target split into per-stage allowances (glossary term) |
| Tail latency | The slow end of the latency distribution, p99 and beyond (glossary term) |
| Server-Sent Events (SSE) | A browser API and HTTP response format (`text/event-stream`) for one-way server push |
| Long polling | The client sends a request that the server holds open until there is news or a timeout |
| Fan-out | Delivering one event to many recipients (glossary term) |
| Coalescing | Replacing queued updates of the same item with only the latest value |
| Backpressure | A slow consumer's signal that makes producers slow down, buffer, or drop (glossary term) |
| Resume by sequence | A reconnecting client sends the last sequence number it saw and receives only what it missed |
| Decision engine | A component that evaluates versioned business rules or decision tables against facts |
| Operational transformation (OT) | Rewriting a concurrent edit's position so it applies correctly after other edits |
| Sequence CRDT | A replicated list in which every element has a unique, ordered identifier, so inserts merge without transformation |

## How it works

### Hard, firm, and soft: what changes in the design

| Concern | Hard | Firm | Soft |
|---|---|---|---|
| Target | Worst case, always | Deadline per request, with fallback | Percentile (p95, p99) over a window |
| Evidence | Worst-case execution time analysis, schedulability analysis | Load tests at the deadline, fallback rate | SLOs and error budgets |
| Infrastructure | Dedicated hardware, real-time OS, no shared network in the loop | Dedicated pools, timeouts, admission control | Shared cloud services, queues, caches |
| When overloaded | Not allowed by design | Fall back (default decision) | Get staler, coalesce, shed optional work |

On AtlasMart's distribution-centre floor, the sorter's **safety stop** is hard and lives in the
conveyor's certified controllers. The **divert decision** is firm: if the sort answer arrives after
the parcel passes the diverter, the parcel goes round the recirculation loop. With an illustrative
belt speed of 2 m/s and 1 m between scanner and diverter (assumption RT-10), the deadline is
1 ÷ 2 = 0.5 s, so the decision is made by the on-site sorter controller from a plan downloaded in
advance, never by a call to the cloud. Everything else on this page is soft.

### Latency budgets and tail latency

A **latency budget** splits an end-to-end target into stage allowances so each team owns a number.
Three rules make budgets honest:

1. **Budget at the same percentile as the target.** Summing stage p99s gives a pessimistic but safe
   total; summing averages hides the tail.
2. **Fan-out multiplies the tail.** If a result waits for N parallel parts, the slowest decides; with
   10 parts, each part's p99 becomes roughly the result's p90 (the arithmetic is on the
   [performance page](../performance-and-scalability/performance-fundamentals-and-littles-law.md#tail-latency-and-fan-out)).
   Dean and Barroso's "The Tail at Scale" describes hedged and tied requests to fight it.
3. **Utilization spends budget.** Queueing delay grows steeply as a stage approaches saturation, so
   each stage's budget assumes a utilization ceiling (AtlasMart's NFR-4 sets CPU below 70%).

Push systems have a second kind of tail: not one slow request, but **one slow client** among
100,000. A design that lets one slow client delay others has turned a soft target into an outage.

### Messaging and events in real-time paths

Real-time features sit at the end of an event pipeline. Producers publish **events** (a scan was
received, stock changed) to a log or broker; consumers update state and publish **notifications**
for clients. Three choices matter here; the mechanics are on the messaging pages:

- **Log or broker.** A partitioned log keeps order per key and lets a recovering consumer replay
  ([event streaming](../messaging-and-streaming/event-streaming-and-log-based-architecture.md));
  a broker with topics routes to gateways ([message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md)).
- **Events versus state.** For transient state (a counter, a position) only the latest value
  matters, so "latest value per key" topics and compaction fit; for business facts (a delivery
  scan) every event matters ([event-driven architecture](../messaging-and-streaming/event-driven-architecture.md)).
- **Where fan-out happens.** The broker delivers one copy per gateway; each gateway fans out to its
  own connections. The expensive multiplication happens at the edge of the fleet.

### Pushing to clients: WebSocket, SSE, and long polling

| | WebSocket | Server-Sent Events | Long polling |
|---|---|---|---|
| Direction | Both ways, any time | Server to client; client sends with ordinary HTTP requests | Server to client, one response per request |
| Wire | HTTP/1.1 upgrade to a framed TCP connection (RFC 6455); over HTTP/2 or HTTP/3 via RFC 8441 or RFC 9220 | A long HTTP response of `text/event-stream`; shares an HTTP/2 or HTTP/3 connection | Repeated HTTP requests |
| Resume after a drop | Application protocol must define it | Built in: the browser reconnects and sends `Last-Event-ID` | Each request carries a cursor |
| Payload | Text or binary frames | UTF-8 text | Anything |
| Infrastructure friction | Long idle timeouts, upgrade support in every proxy | Proxies that buffer responses must be configured not to | Least; every hop understands it |
| Per idle client | One connection plus heartbeats | One stream (multiplexed on HTTP/2) | A request per timeout period |
| Best fit | Chat, games, collaboration, couriers sending positions | Feeds, tracking, counters, notifications | Fallback; low volumes; hostile networks |

Rules of thumb: if the client rarely sends, **SSE** is simpler and resumes for free; if it sends
often or needs binary, **WebSocket**. Over HTTP/1.1, browsers cap connections per host, so many open
SSE tabs can starve other requests; HTTP/2 removes that. Keep long polling as the fallback.
Background mobile apps lose sockets, so native push notifications are the wake-up path, as in
[case study 06](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md),
which builds a 700,000-connection WebSocket fleet with a connection registry, heartbeats, drain on
deploy, and reconnect discipline: this page reuses those patterns rather than repeating them.

### Streaming and high-frequency processing

**Streaming** means processing unbounded input continuously; it says nothing by itself about
latency ([latency spectrum](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md)).
Stateful stream processors keep windows and aggregates in memory with checkpoints, as case study
13's fraud features do. **High-frequency processing** starts where per-event overhead dominates:
hundreds of thousands to millions of events per second per process, as in market data, telemetry,
or ad bidding. The techniques are mechanical rather than architectural:

- **Batching** at every boundary (network writes, disk, broker produce calls) trades microseconds
  of delay for large throughput gains.
- **Single writer per partition:** one thread owns a piece of state, so no locks are needed; scale by
  partitioning on a key. The LMAX architecture (described by Fowler) processes business logic on one
  thread fed by pre-allocated ring buffers.
- **Avoid allocation and pauses** in the hot path, since garbage-collection pauses land in the tail.
- **Measure with histograms**, not averages, at the rates that matter.

AtlasMart's stock counter changes only 10 times a second; its high-frequency part is the fan-out
(up to a million messages a second), which is why coalescing matters more than a faster engine.

### Backpressure and slow consumers

Every push connection has a **send buffer**. A client on a weak mobile network drains it slowly;
the producer does not slow down for one client among 100,000. Four policies exist, and the lab
compares the first three:

1. **Queue everything.** Memory grows without bound and the slow client sees ever older values.
2. **Bounded buffer, drop oldest.** Memory is bounded, but the client still plays through stale
   intermediate values.
3. **Coalesce to the latest value** per key, at most every `g` seconds. Memory is one slot per key;
   the client sees the newest value as soon as it can absorb one. Right for transient state.
4. **Disconnect and resync** when even that fails, so the client reloads a snapshot and resumes.

Policies 3 and 4 suit state; business events that must not be skipped (a delivery confirmation)
use a bounded buffer plus resume by sequence, never silent drops. Between services, backpressure
propagates through bounded queues and flow control (the Reactive Streams specification defines a
standard for it on the JVM), as on the [resilience page](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md).

### In-memory processing and its durability

Real-time services keep hot state in memory because a memory read takes about 100 ns and a round
trip within one zone about 0.1-0.5 ms ([computers and operating systems](../foundations/computers-operating-systems-and-linux-for-architects.md)).
The design question is **what happens to that state on a crash**:

| State kind | AtlasMart example | Durability approach |
|---|---|---|
| Derived and rebuildable | Latest counter value and latest sequence per shipment held in each gateway | None needed: rebuild from the log on start; measure warm-up time |
| Ephemeral session | Connection registry, presence | Short TTLs in an in-memory store; clients re-register after a failure |
| Stream processor state | Windowed aggregates | Checkpoints plus replay from log offsets |
| Authoritative | Stock reservations, order state | Never volatile memory alone: a database, or a write-ahead log with replication |

The last row is where incidents happen: [case study 04](../end-to-end-case-studies/cs-04-e-commerce-with-flash-sale-traffic.md)
describes a flash sale that oversold because the authoritative stock counter lived in a cache. A
displayed counter may be stale; the counter that decides a sale may not.

### Decision engines

A **decision engine** evaluates business rules against facts, in memory, so that a decision costs
microseconds and rules can change without redeploying code. Forms include decision tables (the OMG
Decision Model and Notation, DMN, standardizes them), forward-chaining rule engines (Forgy's RETE
algorithm matches many rules against many facts efficiently), and scoring models with thresholds
(case study 13). E-commerce pricing holds 400 promotion rules in memory for the same reason
([e-commerce page](../industry-architectures/e-commerce.md)). Architectural rules:

- **Evaluate once, fan out the result.** A rule that depends only on the event runs at the producer,
  not per client.
- **Version rules like code:** review, golden test cases, staged release, and a decision log that
  records the rule version used.
- **Define the fallback** for a firm deadline: what the default decision is when facts arrive late.

### Collaboration: operational transformation and CRDTs

In **Inkfield Docs** (fictional), Ana and Ben edit the word `plan` at the same moment. Ana appends
`s` at position 4; Ben inserts `!` at position 4. Applied naively in different orders, replicas end
as `plans!` and `plan!s`: divergence.

- **Operational transformation** (Ellis and Gibbs, 1989, and later server-based variants) sends
  each edit to a server that fixes an order. Ben's edit, arriving second, is transformed against
  Ana's: insert at 4 becomes insert at 5 (ties broken by a site rule), and everyone converges on
  `plans!`. Transformation functions are easy to state and notoriously hard to make correct for every
  combination of operations.
- **Sequence CRDTs** give every character a unique identifier with a total order (for example a
  counter plus a site id), and each insert says "after element X". Both inserts say "after `n`";
  the identifiers order them the same way on every replica, so all converge without a server
  transform. Deletions leave tombstones. Shapiro and colleagues formalized CRDTs in 2011; open-source
  libraries such as Yjs and Automerge implement them.

| | Operational transformation | Sequence CRDT |
|---|---|---|
| Ordering | A central server orders operations | No central order needed; any relay works |
| Long offline editing | Hard: long chains of transformations | Natural: merge whenever replicas meet |
| Metadata | Small (positions) | Identifier per element plus tombstones; needs compaction |
| Typical fit | Server-centric editors with always-on clients | Local-first and peer-to-peer tools, offline-heavy clients |

Either way, **presence** (cursors, "Ben is typing") is soft, ephemeral state: coalesce it and never
persist it. The same CRDT ideas applied to business records are on the
[edge page](edge-and-distributed-cloud.md), where invariants force compensating processes.

## Worked example: AtlasMart's live tracking push and stock counter

**Context.** The [real-time messaging brief](../system-design-exercises/application-design-exercises.md)
asks for 100,000 concurrently connected clients at sale peak (70% mobile web), tracking events at
70/s at peak (NFR-4), each delivered to the few clients watching that shipment, and a sale stock
counter updated 10 times a second, naively 1,000,000 messages a second. Order tracking promises
NFR-1 (status visible within 60 s of receipt for 99% of events) and NFR-3 (Tracking API p95 300 ms,
p99 800 ms). New assumptions are numbered RT-1 to RT-10.

| # | Assumption | Value |
|---|---|---|
| RT-1 | Connected clients on a tracking page at sale peak | 20% (20,000) |
| RT-2 | Connections per watched shipment | At most 2 (phone and laptop) |
| RT-3 | Connections per gateway node at 60% of tested maximum; heartbeat | 30,000 (case study 06's CD-8 value, adopted); every 30 s |
| RT-4 | Messages a gateway node sends per second at 60% CPU | 50,000 (to be load-tested) |
| RT-5 | Bytes on the wire per counter message (payload, framing, TLS) | 100 |
| RT-6 | Coalescing gap for the counter, per client | 0.5 s (at most 2 updates/s) |
| RT-7 | Reconnect spread after a zone loss or deploy (jitter window) | 60 s |
| RT-8 | Send buffer per connection for tracking events | 20 messages, then disconnect and resync |
| RT-9 | Stage p99 budgets for tracking push | Table below |
| RT-10 | Sorter belt speed; scanner-to-diverter distance (illustrative) | 2 m/s; 1 m |

### Protocol choice

Both features push from server to client, and clients send nothing but subscriptions. AtlasMart
chooses **SSE over HTTP/2** for web and app, with the stream's event id carrying the sequence
number so `Last-Event-ID` gives resume for free, and long polling as a fallback. Case study 06 chose
WebSocket because couriers send positions constantly; AtlasMart's clients do not.

**Figure 1 — Push architecture.** Producers publish once; gateways fan out.

```mermaid
flowchart TB
    subgraph PRODUCE["Producers"]
        TRK["Tracking event processor:<br/>ShipmentStatusChanged + seq"]
        INV["Inventory: sale SKU<br/>remaining, up to 10/s"]
        DEC["Counter decision table,<br/>evaluated once per change"]
        TRK ~~~ INV ~~~ DEC
    end
    subgraph BACKBONE["Pub/sub backbone"]
        T1["Topic: tracking,<br/>keyed by shipment"]
        T2["Topic: counter,<br/>latest value only"]
        T1 ~~~ T2
    end
    subgraph EDGE["Gateway fleet: 6 nodes, 3 zones"]
        GW["SSE gateways: latest counter,<br/>latest seq per shipment,<br/>per-connection buffers"]
        REG["Connection registry"]
        GW ~~~ REG
    end
    API["Tracking API (NFR-3)<br/>snapshot reads"]
    CL["100,000 browsers and apps"]
    PRODUCE ~~~ BACKBONE
    BACKBONE ~~~ EDGE
    TRK --> T1
    INV --> DEC --> T2
    T1 --> GW
    T2 --> GW
    GW -->|"SSE events"| CL
    CL -->|"page load, resync"| API
```

*Figure 1. The counter's rule runs once per change at the producer; the only per-client work is in
the gateways.*

### Latency budget for tracking push (NFR-1)

| Stage | p99 budget (RT-9) |
|---|---|
| Ingest: verify carrier signature, validate, deduplicate | 1.0 s |
| Event processor commits to the Event Store, publishes with sequence | 1.0 s |
| Backbone to gateway (consumer lag) | 5.0 s |
| Registry lookup and gateway send buffer | 0.2 s |
| Network to the device | 2.8 s |
| **Total (sum of p99s, a pessimistic bound)** | **10.0 s** |

The total uses 10 of NFR-1's 60 s, leaving 50 s for retries and incidents; an alert fires when
measured receipt-to-send p99 exceeds 15 s for 5 minutes. Push is an accelerator, not the guarantee:
a phone with the app in the background receives nothing until it is opened, and then it reads the
snapshot from the Tracking API, which NFR-3 governs. NFR-1 is met by the read path either way.

### Snapshot, then subscribe

**Figure 2 — No gap and no duplicate between the snapshot and the stream.**

```mermaid
sequenceDiagram
    participant C as Browser
    participant A as Tracking API
    participant G as SSE gateway
    C->>A: GET shipment status
    A-->>C: status IN_TRANSIT, seq 41
    C->>G: subscribe shipment, Last-Event-ID 41
    G->>G: latest seq in memory is 42
    G-->>C: event seq 42, OUT_FOR_DELIVERY
    Note over C,G: connection drops, zone lost
    C->>G: reconnect after jitter, Last-Event-ID 42
    G->>G: latest seq still 42, nothing missed
    G-->>C: stream resumes, no API call
```

*Figure 2. The sequence number joins the snapshot to the stream and makes reconnects cheap.*

### Fan-out sizing

- **Tracking:** at most 70 events/s × 2 connections (RT-2) = **140 messages/s** fleet-wide. Tracking
  is a **routing** problem (find the right connection via the registry), not a volume problem.
- **Counter, every update:** 100,000 × 10 = **1,000,000 messages/s** × 100 B (RT-5) = 100 MB/s =
  **800 Mbit/s**. Nodes for messages: 1,000,000 ÷ 50,000 (RT-4) = 20; for connections: 100,000 ÷
  30,000 (RT-3) = 3.3, so 4. Messages dominate: 20 nodes, and to survive one of three zones any two
  zones must hold 20, so 10 per zone × 3 = **30 nodes**.
- **Counter, coalesced to 2/s (RT-6):** 100,000 × 2 = **200,000 messages/s**, **160 Mbit/s**;
  200,000 ÷ 50,000 = 4 nodes for messages, 4 for connections, so 2 per zone × 3 = **6 nodes**. After
  a zone loss, 4 nodes carry 200,000 ÷ 4 = 50,000 messages/s each: exactly RT-4's planned load.
- **Backbone:** 10 counter updates/s × 6 gateways = **60 messages/s** inside the platform.
- **Heartbeats:** 100,000 ÷ 30 s ≈ **3,300/s**, about 550 per node: small next to the counter.

Coalescing is the decision that sizes the fleet: one parameter cuts 30 nodes to 6. A human cannot
read a counter changing ten times a second anyway; the lab shows what the slow clients see.

### Reconnect storm and resync

Losing one zone drops about 100,000 ÷ 3 ≈ **33,300 clients**. Spread over 60 s (RT-7), that is
about **560 reconnects/s**, roughly 140 per surviving node: TLS handshakes and token checks, well
inside capacity. The risk is the resync. If every tracking viewer re-read its shipment, 20% × 33,300
≈ 6,700 reads in 60 s is about **111 reads/s** on top of the 210 reads/s sale-day design peak
(NFR-4), a 50% overload of the Tracking API at the worst moment.

Resume by sequence avoids it. Each gateway keeps the latest sequence per in-transit shipment in
memory: about 300,000 shipments (the [caching page's](../databases-and-storage/caching-architecture.md)
assumption) × 50 bytes (assumption) ≈ **15 MB**, rebuilt from the compacted tracking topic on start.
During a 60 s gap, 70 × 60 = 4,200 events touch about 4,200 ÷ 300,000 ≈ 1.4% of shipments, so only
about 6,700 × 0.014 ≈ **94 clients** need a read, not 6,700. The counter needs no read at all: the
gateway sends its in-memory latest value on reconnect.

### The counter's decision table

Evaluated once per change by the producer (first matching rule wins):

| Rule | Remaining units | Sale state | Shown to shoppers |
|---|---|---|---|
| R1 | Any | Not started | "Sale starts at 10:00" |
| R2 | 0 | Live | "Sold out" |
| R3 | 1-20 | Live | "Only *n* left" |
| R4 | Over 20 | Live | "In stock" |

The counter is a **hint**: checkout still reserves stock atomically in the inventory service
([e-commerce page](../industry-architectures/e-commerce.md)), so a stale "Only 3 left" can never
oversell. The rule version is logged with every published value, and scarcity claims must reflect
real reservable stock (consumer-protection rules on misleading claims; confirm with counsel).

**What it decides.** SSE with resume by sequence, coalescing at 0.5 s, and decisions at the producer
give a 6-node fleet carrying 200,000 messages/s at 160 Mbit/s, a 10 s p99 push budget inside a 60 s
promise, and a zone-loss resync of about 94 API reads instead of 6,700.

## Real-world architecture example

A common shape for live features in retail, travel, logistics, and sports: producers publish domain
events to a log; small services turn them into client-facing notifications and evaluate display
rules once; a **pub/sub backbone** routes to a **gateway fleet** (WebSocket or SSE) that holds
connections, a registry, latest values, and per-connection buffers; a **snapshot API** serves page
loads and resyncs; **native push** wakes background mobile apps; and observability tracks connected
clients, send-buffer depth, coalescing ratio, and receipt-to-send latency per percentile.
Collaborative products add an OT server or CRDT sync service with document snapshots and compaction.

## Design choices and trade-offs

| Choice | Favour when | Avoid when |
|---|---|---|
| SSE | Server-to-client feeds; resume wanted; HTTP/2 available end to end | Clients send often; binary payloads |
| WebSocket | Two-way, chatty interactions | Proxies on the path break long-lived upgrades and you cannot fix them |
| Long polling | Fallback, low volume, hostile networks | Many clients with frequent updates |
| Coalescing latest value | Transient state: counters, positions, presence | Business events where each one matters |
| Bounded buffer plus resume by sequence | Events that must not be skipped | Unbounded producers with no snapshot to fall back on |
| Decide at the producer | Decision depends only on the event | Decision depends on the viewer (permissions, language: decide at the gateway) |
| OT | Always-online clients with a central server | Long offline periods, peer-to-peer sync |
| Sequence CRDT | Offline-heavy or peer-to-peer collaboration | Tight memory budgets without compaction |
| Hard real-time controller on site | Safety or physical deadlines | Business features with percentile targets |

## Failure modes and anti-patterns

- **Unbounded per-connection queues.** One slow phone grows memory until the gateway dies. Detect:
  send-buffer depth and memory per node. Prevent: coalescing, bounded buffers, disconnect and resync.
- **Polling disguised as real time.** Every open screen polls every few seconds. Prevent: push with a
  snapshot API; count requests per open screen.
- **Synchronized reconnects.** A deploy or zone loss reconnects everyone in the same second.
  Prevent: jittered backoff, drain hints spread over minutes (case study 06), resume by sequence.
- **Per-client rule evaluation.** A million evaluations a second for a value that changes ten times.
  Prevent: evaluate at the producer.
- **Authoritative state in volatile memory.** Prevent: in-memory copies are derived; authority stays
  in a durable store (case study 04).
- **Average-based budgets.** Prevent: budgets and alerts at p99, with utilization ceilings.
- **Hard requirements on soft infrastructure.** A safety stop that depends on a cloud call. Prevent:
  classify deadlines first; hard ones go to controllers on site.

## Security considerations

- **Authenticate the stream, not the URL.** Short-lived tokens in a header or first message;
  tokens in query strings end up in proxy logs (case study 06 follows the same rule).
- **Authorize every subscription:** a client may subscribe only to its own shipments (NFR-5), and
  pushed tracking events carry no addresses (NFR-6).
- **Connection exhaustion** is a denial-of-service vector: per-user and per-IP connection caps,
  idle timeouts, and admission control at the gateway ([application security](../security-architecture/application-security.md)).
- **Collaboration merges accept remote input:** validate operations and enforce document permissions
  on the server, whatever the merge algorithm guarantees about convergence.
- **Rule changes are privileged:** two-person review for decision tables that affect what customers
  are told or charged.

## Performance, reliability, and cost

- **Performance:** measure receipt-to-send latency and per-client staleness as histograms; tail
  latency here is a slow client or a slow gateway, not a slow request.
- **Reliability:** gateways are stateless apart from rebuildable caches; the zone rule sizes them;
  push degrades to the snapshot API, never the reverse.
- **Cost:** gateway count follows messages per second, not clients, once coalescing is chosen; egress
  bandwidth (160 Mbit/s at peak here) is the other cost line ([FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: coalescing and backpressure for the stock counter

This mini-lab simulates one gateway pushing the 10-per-second counter to 1,000 clients that can
absorb 20, 5, or 1 messages a second (80%, 15%, 5%; assumption for the lab), under three policies,
then repeats the fleet arithmetic. Python standard library (Python 3.14.7).

1. Save the script as `counter_push.py` and run `python3 counter_push.py`.
2. Compare the slow clients' p99 age of the displayed value under the three policies.
3. Set `min_gap=0.2` and the coalesced `per_client` to `5`; compare messages and fleet size.

```python
"""One gateway pushing a 10-per-second stock counter to clients of different speeds."""
import random

STEP, SECONDS, SOURCE_HZ = 0.05, 60, 10           # 50 ms ticks; counter changes 10 times a second
CLASSES = [("fast", 0.80, 20.0), ("medium", 0.15, 5.0), ("slow", 0.05, 1.0)]  # share, msgs/s a client absorbs


def simulate(policy, clients=1_000, buffer=20, min_gap=0.5, seed=11):
    rng = random.Random(seed)
    pop = [c for c in CLASSES for _ in range(int(clients * c[1]))]
    state = [{"cls": c[0], "rate": c[2] * rng.uniform(0.8, 1.2), "tokens": 0.0, "queue": [],
              "shown": 0.0, "last_sent": -9.0} for c in pop]
    sent, peak_queue, ages = 0, 0, {c[0]: [] for c in CLASSES}
    latest = 0.0                                   # time stamp of the newest counter value
    for i in range(int(SECONDS / STEP)):
        now = i * STEP
        if i % int(1 / (SOURCE_HZ * STEP)) == 0:
            latest = now
            for s in state:
                if policy in ("queue all", "drop oldest"):
                    s["queue"].append(now)
                    if policy == "drop oldest" and len(s["queue"]) > buffer:
                        s["queue"].pop(0)
        for s in state:
            s["tokens"] = min(s["tokens"] + s["rate"] * STEP, 1.0)
            if s["tokens"] < 1:
                continue
            if policy == "coalesce" and latest > s["shown"] and now - s["last_sent"] >= min_gap:
                s["shown"], s["last_sent"] = latest, now
            elif policy != "coalesce" and s["queue"]:
                s["shown"] = s["queue"].pop(0)
            else:
                continue
            s["tokens"] -= 1
            sent += 1
            peak_queue = max(peak_queue, len(s["queue"]))
        if i % 20 == 0 and now >= 10:              # sample once a second after warm-up
            for s in state:
                ages[s["cls"]].append(now - s["shown"])
    return sent, peak_queue, ages


def p99(xs):
    xs = sorted(xs)
    return xs[int(0.99 * (len(xs) - 1))]


print("policy        msgs/client/s  peak queue  p99 age fast  medium    slow")
for policy in ("queue all", "drop oldest", "coalesce"):
    sent, peak, ages = simulate(policy)
    print(f"{policy:<13} {sent / 1_000 / SECONDS:>13.1f} {peak:>11} "
          + "  ".join(f"{p99(ages[c]):>6.1f} s" for c in ("fast", "medium", "slow")))

print("\nfleet for 100,000 clients (30,000 connections and 50,000 msgs/s per node, 100 B per message)")
for label, per_client in (("every update", 10), ("coalesced", 2)):
    rate = 100_000 * per_client
    need = max(-(-rate // 50_000), -(-100_000 // 30_000))
    per_zone = -(-need // 2)                       # any two of three zones must carry the load
    print(f"{label:<13} {rate:>9,} msgs/s {rate * 100 * 8 / 1e6:>6,.0f} Mbit/s  "
          f"{need:>2} nodes, {per_zone * 3:>2} with the zone rule")
```

Output of step 1, as run for this page:

```text
policy        msgs/client/s  peak queue  p99 age fast  medium    slow
queue all               8.7         552    0.1 s    35.5 s    53.5 s
drop oldest             8.7          19    0.1 s     2.0 s     3.0 s
coalesce                1.9           0    0.4 s     0.3 s     1.1 s

fleet for 100,000 clients (30,000 connections and 50,000 msgs/s per node, 100 B per message)
every update  1,000,000 msgs/s    800 Mbit/s  20 nodes, 30 with the zone rule
coalesced       200,000 msgs/s    160 Mbit/s   4 nodes,  6 with the zone rule
```

??? question "Hint: reading the rows"
    Queueing everything lets one slow client hold 552 stale values, and after a minute its screen is
    53 s behind: a soft target turned into a wrong display. Dropping the oldest bounds memory, but
    slow clients still replay values up to 3 s old. Coalescing sends about 2 messages per client per
    second, a fifth of the others, and keeps every class within about a second of the truth; the
    small differences between classes come from sampling once a second against a 0.5 s gap. The
    fleet table follows from the message rate, not the client count.

## Knowledge check

1. Classify each as hard, firm, or soft real time: a conveyor's emergency stop, AtlasMart's tracking
   push, a fraud score before card authorization, the sorter's divert decision.
2. Why does AtlasMart choose SSE rather than WebSocket, when case study 06 chose WebSocket?
3. Compute the counter's message rate and bandwidth with coalescing at 0.25 s, and the node count
   with the zone rule.
4. Why is summing stage p99s in a latency budget pessimistic, and why is it still used?
5. What makes resume by sequence cheaper than re-reading the snapshot after a zone loss? Give the
   numbers.
6. Which in-memory state in the design may be lost on a crash, and which may not?
7. Ana and Ben insert at the same position in Inkfield Docs. How does OT converge, and how does a
   sequence CRDT converge?

??? success "Answer"
    1. Hard; soft; firm (late score is useless, policy fallback); firm (late means recirculation).
    2. Clients only receive; SSE resumes with `Last-Event-ID` and rides HTTP/2. Case study 06's
       couriers send positions constantly, which favours a two-way protocol.
    3. 100,000 × 4 = 400,000 messages/s × 100 B = 40 MB/s = 320 Mbit/s; 400,000 ÷ 50,000 = 8 nodes,
       so 4 per zone × 3 = 12 nodes.
    4. Stage tails rarely coincide, so the true end-to-end p99 is lower than the sum; the sum is a
       safe upper bound that each team can own without joint distributions.
    5. Gateways know the latest sequence per shipment; only clients whose shipment changed during
       the gap read the API: about 94 instead of about 6,700, avoiding a 111 reads/s spike.
    6. The latest counter value, sequence map, and registry are derived or ephemeral and rebuilt;
       stock reservations and order state are authoritative and must be durable.
    7. OT: the server orders the edits and shifts the later insert's position (4 to 5). CRDT: each
       character has a unique ordered identifier, and both inserts "after n" are ordered by
       identifier identically on every replica, with no transformation.

## Architecture discussion questions

1. Marketing wants the counter on every page of the site, not only the sale product page, during a
   sale with 300,000 connected clients. Re-size the fleet and propose what you would negotiate.
2. AtlasMart wants couriers' live positions on the tracking map. Which of today's choices (SSE,
   coalescing, producer-side decisions) still hold, and what changes?
3. A team proposes a rules engine that evaluates every promotion for every shopper on every page
   view in real time. Where should evaluation happen, what must be versioned and logged, and what
   is the fallback when the engine is slow?

## Summary

Real time is a deadline with a consequence. Hard deadlines belong to dedicated controllers on site;
firm ones need a deadline and a fallback; almost all business "real time" is soft and is met with
percentile budgets on ordinary distributed systems. Push to clients with SSE when traffic is one-way
and WebSocket when it is two-way, keep long polling as the fallback, and join snapshots to streams
with sequence numbers. Size fan-out by messages, not clients, and protect it with coalescing, bounded
buffers, jittered reconnects, and resume by sequence. Keep in-memory state derived, evaluate rules
once at the producer, and pick OT or CRDTs for collaboration by how central and how offline the
clients are. For AtlasMart, coalescing alone turns a 30-node fleet into 6.

## Related topics

- **Before:** [Performance fundamentals and Little's Law](../performance-and-scalability/performance-fundamentals-and-littles-law.md); [Transport and application protocols](../networking/transport-and-application-protocols.md); [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md); [Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)
- **Alongside:** [Case study 06: notification platform](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md); [Case study 13: fraud detection](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md); [Case study 04: flash sale](../end-to-end-case-studies/cs-04-e-commerce-with-flash-sale-traffic.md); [Edge and distributed cloud](edge-and-distributed-cloud.md); [Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md); [Media and streaming](../industry-architectures/media-and-streaming.md) (WebRTC and live video)
- **Next:** [Scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md); [Search architecture](search-architecture.md); [Application design exercises](../system-design-exercises/application-design-exercises.md) (real-time messaging brief)

## References

| Source | Type | Checked |
|---|---|---|
| IETF, [RFC 6455: The WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455) | IETF specification | 2026-12-17 |
| IETF, [RFC 8441: Bootstrapping WebSockets with HTTP/2](https://www.rfc-editor.org/rfc/rfc8441) and [RFC 9220: Bootstrapping WebSockets with HTTP/3](https://www.rfc-editor.org/rfc/rfc9220) | IETF specifications | 2026-12-17 |
| WHATWG, [HTML Living Standard: Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html) | Living standard | 2026-12-17 |
| W3C, [WebTransport](https://www.w3.org/TR/webtransport/) (Candidate Recommendation Snapshot, 30 July 2026) | W3C specification | 2026-12-17 |
| J. Dean and L. A. Barroso, [The Tail at Scale](https://research.google/pubs/the-tail-at-scale/), Communications of the ACM (2013) | Paper | 2026-12-17 |
| H. Kopetz and W. Steiner, [Real-Time Systems](https://doi.org/10.1007/978-3-031-11992-7) (Springer, 2022) | Book (hard and soft real time) | 2026-12-17 |
| C. A. Ellis and S. J. Gibbs, [Concurrency control in groupware systems](https://doi.org/10.1145/67544.66963), SIGMOD 1989 | Paper (operational transformation) | 2026-12-17 |
| M. Shapiro et al., [A comprehensive study of Convergent and Commutative Replicated Data Types](https://inria.hal.science/inria-00609399) (INRIA, 2011) | Paper (CRDTs) | 2026-12-17 |
| C. L. Forgy, "Rete: A fast algorithm for the many pattern/many object pattern match problem", Artificial Intelligence 19 (1982) | Paper (rule engines) | 2026-12-17 |
| M. Fowler, [The LMAX Architecture](https://martinfowler.com/articles/lmax.html) | Article (single-writer, ring buffers) | 2026-12-17 |
| [Reactive Streams](https://www.reactive-streams.org/) (1.0.4) | Specification (backpressure on the JVM) | 2026-12-17 |
| [Yjs](https://yjs.dev/) and [Automerge](https://automerge.org/) | Official project sites (CRDT libraries, not ranked) | 2026-12-17 |

## Review notes

- Canonical page for D27-T02. In depth: hard, firm, and soft real time; latency budgets with the
  tail; SSE versus WebSocket versus long polling; fan-out sizing with coalescing; backpressure
  policies (real-run lab); resume by sequence; durability classes of in-memory state; decision
  placement; OT versus sequence CRDTs (Inkfield Docs sketch). Defined only, with links:
  messaging and events (messaging pages), streaming (case study 13, pipelines page), high-frequency
  techniques (LMAX article), WebSocket fleet operations (case study 06), CRDT mechanics (consistency
  page), WebTransport.
- New AtlasMart assumptions RT-1 to RT-10 (worked-example table), plus 50 bytes per sequence-map
  entry. Derived: 140 tracking messages/s, 1,000,000 vs 200,000 counter messages/s, 800 vs 160
  Mbit/s, 30 vs 6 gateway nodes, 60 backbone messages/s, about 3,300 heartbeats/s, 560 reconnects/s,
  111 reads/s avoided, 15 MB sequence map, about 94 resync reads, 10 s p99 push budget, 0.5 s divert
  deadline. Reused: the brief's 100,000 clients and 10/s counter, NFR-1, NFR-3, NFR-4, NFR-5, NFR-6,
  the caching page's 300,000 in-transit shipments, and case study 06's 30,000 connections per node.
- Checks on 2026-12-17: W3C WebTransport status read from the specification (Candidate
  Recommendation Snapshot dated 30 July 2026); RFC 6455, 8441, and 9220 titles from the RFC Editor;
  `Last-Event-ID` and `text/event-stream` confirmed in the WHATWG text; Reactive Streams site shows
  1.0.4; Kopetz and Steiner (2022), Ellis and Gibbs (1989), and Forgy (1982) metadata confirmed via
  Crossref. The ACM DOI link returned HTTP 403 to automated checks; the OMG DMN site also refused
  automated requests, so DMN is cited by name without a link or version. Other links returned
  HTTP 200. Lab run with `.venv/bin/python` (Python 3.14.7).
