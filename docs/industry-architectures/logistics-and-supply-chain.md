---
title: Logistics and supply chain
description: "WMS, TMS, and OMS boundaries, carrier integration, shipment event models, real-time location and geospatial indexing, route optimization, inventory and ATP, demand forecasts, and analytics."
domain: "Industry-specific solution architecture"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D26-T06
prerequisites:
  - Integration architecture
  - Event-driven architecture
  - "API design: REST, GraphQL, gRPC, and async APIs"
  - Classical machine learning
tags:
  - industry-architectures
  - logistics
  - supply-chain
  - shipment-tracking
  - inventory
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Logistics and supply chain

> A parcel is a promise that moves through other people's systems. The retailer knows what was
> ordered, the warehouse knows where the box is, and twelve carriers each know a part of the journey
> in their own vocabulary. Logistics architecture is the work of drawing clean boundaries between
> those systems, turning their messages into one trustworthy event history, and being honest about
> which problems have answers and which only have good-enough ones.

!!! abstract "Page facts"
    **Level:** Intermediate (system boundaries and inventory terms are Level 1; the shipment event
    model, ATP arithmetic, and geospatial lookup are Level 2; carrier integration choices, timers, and
    the place of optimization and forecasting are Level 3) · **Status:** Draft · **Time:** 60-75
    minutes · **Last verified:** 2026-12-12

## Learning objectives

After this page you should be able to:

- Draw the boundaries between an order management system (OMS), a warehouse management system (WMS),
  and a transport management system (TMS), and say which owns each decision and each fact.
- Design carrier integration with webhooks, files, and EDI, and a canonical shipment event model with
  status mapping, precedence, and absence timers.
- Explain real-time location tracking and geospatial indexing at principle level.
- Treat route optimization as a constrained, heuristic batch problem and state what a solver result
  does and does not promise.
- Compute inventory positions and available to promise (ATP), and place demand forecasting in the
  architecture.

## Prerequisites

- [Integration architecture](../application-and-api-architecture/integration-architecture.md) —
  AtlasMart's carrier integration, reconciliation files, and EDI as a special case.
- [Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md) — event
  contracts, ordering per key, and state precedence.
- [API design](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md) —
  the signed carrier webhook contract this page builds on.
- [Classical machine learning](../ai-ml-foundations/classical-machine-learning.md) — the ETA model,
  whose skeleton demand forecasting shares.

## The problem this solves

Logistics joins companies that do not share a database, a clock, or a vocabulary. A retailer's
"shipped" is a carrier's "manifested"; one carrier's code 23 means "delivered to a neighbour", another's
means "address unknown". Scans arrive late, twice, or out of order, and some never arrive. Stock exists
in three senses at once (on the shelf, promised to a customer, on a truck from a supplier), and each
system counts a different one. Meanwhile the business asks questions with no exact answer at scale:
the shortest route for 120 stops, next month's demand for 50,000 products.

Without an architecture, every system calls every other system, status is guessed from whichever
message came last, overselling happens on sale days, and an optimization vendor's "optimal" is taken
literally. The architecture gives each fact one owner, makes events the integration currency, and
keeps heuristics and forecasts in their place: inputs to decisions, with known error.

## What it is

**Logistics** moves and stores goods; the **supply chain** is the wider network of suppliers,
warehouses, carriers, and customers, with the flows of goods, information, and money between them.
Its software falls into a few system families:

| System | Owns | Typical decisions |
|---|---|---|
| **OMS** (order management) | Customer orders, allocations, delivery promises, order status | Which warehouse fulfils a line; what date to promise; cancel or split |
| **WMS** (warehouse management) | Stock by location inside a warehouse; warehouse tasks | Where to put away; what to pick next; waves; pack and ship confirmation |
| **TMS** (transport management) | Shipments, carrier choice, rates, tenders, freight audit | Which carrier and service; consolidation; routes and loads for own fleets |
| **Inventory / ATP service** | Sellable availability across locations | Can this order line be promised, from where, by when |
| **Supply planning** | Forecasts, replenishment orders, purchase orders | How much to buy, when, for which location |
| **Visibility / tracking** | Shipment events and status from all parties | What is the status; is something late or lost |
| **Fleet telematics** | Vehicle positions and condition | Where is the van; did it enter the geofence |

**Defining non-functional requirements:** **correct counts under concurrency** (no overselling),
**freshness of status** (customers and support see scans within seconds to minutes), **resilience to
partners** (a carrier's outage or bad data must not corrupt your state), **auditability** (who promised
what, which invoice line matches which parcel), **time-zone and clock discipline** across partners,
and **peak elasticity** (sale days and seasonal peaks multiply volumes).

## Mental model

Think of a **relay race with a shared logbook**. Each runner (warehouse, carrier, depot, courier)
carries the baton for one leg and writes a line in the logbook when they take it and when they hand it
on. The race official (the tracking system) never runs; it reads the logbook and answers "where is the
baton?". The coach (planning) studies past races to decide how many runners to train (forecast) and
which order of legs is fastest (routing).

**Where the analogy breaks:** in a real relay, entries arrive in order; in logistics they arrive late,
twice, or out of order, each runner writes in its own language, and some forget to write at all. The
official must translate, deduplicate, order, and notice silence.

## Key terms

| Term | Meaning on this page |
|---|---|
| OMS / WMS / TMS | Order, warehouse, and transport management systems (table above) |
| Shipment | One parcel or consignment with its own tracking reference; AtlasMart has one per order |
| Manifest | A list of shipments handed to a carrier, sent at or before handover |
| Advance ship notice (ASN) | A supplier's or shipper's message describing what is on its way, before it arrives |
| EDI | Standardized business documents exchanged between trading partners (glossary term) |
| Canonical status | The retailer's own small set of shipment states that every carrier code maps to |
| Absence timer | A rule that fires when an expected event has not arrived by a deadline |
| Geofence | A geographic boundary whose entry or exit generates an event |
| On hand / allocated / available | Physically present / promised to orders / free to promise |
| ATP (available to promise) | Quantity that can be promised to new orders by date, after commitments and buffers |
| Safety stock | Stock held to absorb demand and supply variability |
| VRP | Vehicle routing problem: routes for a fleet visiting many stops under constraints |

## How it works

### Warehouse and transport systems: OMS, WMS, and TMS boundaries

The most expensive logistics mistakes are boundary mistakes: two systems both deciding stock, or a
carrier choice made in three places. Draw the boundary by **who owns the fact** and **who makes the
decision**, and integrate by events and commands between them.

```mermaid
flowchart TB
    subgraph COM["Commerce"]
        OMS["OMS: orders, promises,<br/>allocation to a location"] ~~~ INV["Inventory / ATP:<br/>sellable availability"]
    end
    subgraph WH["Warehouse"]
        WMS["WMS: stock by bin,<br/>receive, pick, pack, ship"]
    end
    subgraph TR["Transport"]
        TMS["TMS or shipping service:<br/>carrier choice, labels, manifests"] ~~~ CAR["Carriers:<br/>collection to delivery"]
    end
    TRK["Visibility and tracking:<br/>one shipment history"]
    OMS -->|"release order<br/>(command)"| WMS
    WMS -->|"stock adjusted,<br/>shipped (events)"| INV
    WMS -->|"rate and label<br/>request"| TMS
    TMS -->|"manifest"| CAR
    CAR -->|"scan events"| TRK
    WMS -->|"ship confirmed"| TRK
    TRK -->|"status events"| OMS
```

*Figure 1. System boundaries: the OMS decides what to fulfil, the WMS how to execute it inside the
building, the TMS how it travels; tracking owns the combined history and decides nothing.*

Rules of thumb: the **WMS** is the only writer of physical stock by location, and publishes
adjustments; the **inventory service** owns the sellable number and reserves against it; the **OMS**
never reads WMS tables. Packaged WMS and TMS products bring their own data models, so put an
anti-corruption layer (a translating adapter) at their edges ([integration architecture](../application-and-api-architecture/integration-architecture.md)).

### Carrier integration: APIs, webhooks, files, and EDI

Carriers offer some mix of four channels, and a mature integration uses two of them per carrier: a
fast path and a reconciliation path.

| Channel | Use | Watch for |
|---|---|---|
| Carrier API (synchronous) | Rates, labels, pickup booking | Rate limits, outages at label time: keep a fallback carrier |
| Webhooks (push) | Scan events within seconds | At-least-once, can be lost: sign, verify, deduplicate, reconcile |
| Polling the carrier's tracking API | Carriers without webhooks | Cost per call, freshness bounded by the poll interval |
| Files and EDI (batch) | Manifests, invoices, daily event files | Hours of delay; strict formats; partner agreements |

**EDI at principle level.** Electronic Data Interchange exchanges standardized business documents
between trading partners; the two main families are ANSI ASC X12 (common in North America) and
UN/EDIFACT (common in Europe and international trade). X12 names its documents by number, for example
**204** (motor carrier load tender), **214** (transportation carrier shipment status), **210** (freight
details and invoice), and **856** (ship notice/manifest). Documents travel as files over SFTP, AS2, or
a value-added network, with functional acknowledgements. Architecturally, EDI is an **adapter**: a
translator maps each partner's flavour to your canonical events, and the integration is tested per
partner, because "standard" documents carry partner-specific usage.

AtlasMart's fast path (signed webhooks, HMAC over timestamp plus body, a `202` after enqueuing) and
its nightly reconciliation file are designed on the [API design](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md)
and [integration architecture](../application-and-api-architecture/integration-architecture.md)
pages; this page reuses them.

### Supply-chain event processing and the shipment event model

Supply-chain visibility is event processing over partners' messages. GS1's **EPCIS 2.0** (with its
companion Core Business Vocabulary, ratified June 2022) is the standard reference shape: each event
records **what** (identifiers of the objects), **when** (event time with its time-zone offset),
**where** (read point and business location), and **why** (business step and disposition), and 2.0
adds sensor data for condition monitoring. Even if you never exchange EPCIS documents, design your
canonical event with those dimensions.

A canonical shipment event needs:

- **Identity and deduplication:** `carrier_id` plus the carrier's event identifier (the FR-2 rule).
- **Two times:** carrier event time (with offset) and AtlasMart receive time. Freshness is measured
  between them; ordering uses event time.
- **Raw and canonical status:** keep the carrier's code, map it to a canonical status through a
  versioned **mapping table** per carrier, and route unmapped codes to a review queue instead of
  guessing.
- **Coarse location:** a facility code or region, never a street address (NFR-6).

**Status precedence.** Carriers send events late and out of order, so the current status is not
"the last message received". Canonical statuses have a stage order; an older event that arrives late
is stored in the history but does not move the status backwards. Two exceptions need explicit rules:
terminal states (`DELIVERED`, `RETURNED`) win over anything later at a lower stage, and some loops
are legitimate (a failed delivery attempt returns to `OUT_FOR_DELIVERY` the next day).

```mermaid
stateDiagram-v2
    [*] --> Labelled
    Labelled --> HandedOver: trailer departs (WMS)
    HandedOver --> InTransit: first carrier scan
    InTransit --> InTransit: hub scans
    InTransit --> OutForDelivery
    OutForDelivery --> Delivered
    OutForDelivery --> AttemptFailed
    AttemptFailed --> OutForDelivery: next attempt
    AttemptFailed --> ReturnToSender
    InTransit --> Exception: damage, held, lost
    Exception --> InTransit: resolved
    Delivered --> [*]
    ReturnToSender --> [*]
```

*Figure 2. Canonical shipment states: each carrier's codes map onto these, and transitions not drawn
here (for example Delivered back to InTransit) are stored as history but never change the status.*

**Absence detection** matters as much as presence. Useful rules are timers: "handed over but no first
carrier scan within N hours", "in transit with no scan for M hours", "out for delivery and no outcome by
midnight". Implement them as a **due-time index** (one row per open shipment with its next deadline,
updated on each event, scanned every minute), not as millions of in-memory timers. Aggregations over
the same stream give per-carrier lag and volume (NFR-8).

### Fleet and GPS tracking and real-time location

Where a company runs its own fleet, **telematics** units in vehicles send position (latitude,
longitude, speed, heading, time) every few seconds to a minute over cellular, usually through the
same device path as any IoT fleet ([IoT and industrial](iot-and-industrial.md): per-device identity,
MQTT, store-and-forward when the signal drops). Raw GPS points are noisy, so pipelines **map-match**
them to the road network before computing distance or ETA, and turn positions into business events:
**geofence** entry and exit (arrived at depot, near the customer), stop detection, and route
deviation. Use hysteresis (a minimum dwell time) so a van on a boundary does not flap in and out.

**Geospatial indexing at principle level.** "Which vans are within 2 km of this depot?" cannot be
answered efficiently by comparing coordinates with every vehicle. Indexes map two dimensions to keys:

- **Grid cell systems** encode a point as a cell identifier at a chosen resolution: geohash (nested
  rectangles; a shared prefix means nearby, mostly) or H3 (a hierarchical hexagonal grid whose cells
  have similar neighbour distances). A proximity query covers the circle with a set of cells, fetches
  candidates by key, then filters by exact distance. Cell boundaries are why the neighbours are always
  included.
- **Tree indexes** (R-trees, quadtrees, and the spatial index types of relational and document
  databases) store bounding boxes and prune whole regions at query time.

The latest position per vehicle is a key-value lookup; the trail is a time series; both are
**personal data about the driver**, so purpose, access, and retention need a privacy review (confirm
with counsel). For identity of drivers' handhelds and partner access with zero-trust controls, see
[case study 15](../end-to-end-case-studies/cs-15-zero-trust-application-architecture.md), which
designs them for a different company, Orrinway Freight.

### Route optimization

Routing a fleet is the **vehicle routing problem (VRP)**: choose routes for vehicles from a depot to
visit stops, subject to capacity, delivery time windows (VRPTW), driver hours, and vehicle types, while
minimizing distance, time, or cost. Even its simplest special case, one vehicle visiting every stop
once (the travelling salesperson problem), is NP-hard: no known algorithm finds a guaranteed optimum
quickly as stops grow, and brute force is hopeless beyond about a dozen stops (the lab counts them).

So production routing is a **batch, heuristic** problem:

1. **Build a cost matrix** of travel times between all stops from a road network (time-dependent if
   traffic matters). For `n` stops this is `n²` entries, often the most expensive step.
2. **Construct** a feasible solution quickly (nearest neighbour, savings, insertion).
3. **Improve** it with local search (2-opt, relocate, exchange) and metaheuristics (guided local
   search, simulated annealing) until a **time limit**.
4. **Publish** routes as a plan with its constraints checked, then re-plan or insert intraday for new
   orders and disruptions.

Solvers such as the open-source OR-Tools expose this pattern. The honest contract is "a feasible plan
found within the time limit, with its cost", plus, when a solver can compute a lower bound, the gap to
it. Do not claim optimality for real-size instances, and judge a routing change by measured
kilometres, lateness, and drivers' feedback over weeks, because the model never contains everything a
driver knows.

### Inventory positions and available to promise

Stock has several numbers per SKU and location, and confusing them causes overselling:

| Position | Meaning | Owner |
|---|---|---|
| On hand | Physically in the building and recorded | WMS |
| Unavailable | Damaged, quarantined, or held for count | WMS |
| Allocated (reserved) | Promised to open orders, not yet shipped | Inventory service |
| Available | On hand − unavailable − allocated | Inventory service |
| Scheduled receipts | Purchase orders or ASNs expected, by date | Supply planning |
| Safety stock | Buffer not offered to customers | Planning policy |

**ATP** answers "how much can I promise, by when?": today it is available minus safety stock; for a
later date it adds scheduled receipts that become sellable by then (after receiving and put-away,
the dock-to-stock time) and subtracts commitments due before it. Reservations must be atomic per SKU,
as AtlasMart's conditional decrement on the [consistency page](../distributed-systems/consistency-models-cap-and-pacelc.md)
shows. The WMS and the inventory service drift (miscounts, damage found at pick), so cycle-count
results flow back as adjustment events and a daily reconciliation compares the two.

### Demand forecasts

**Demand forecasting** predicts units per SKU, location, and period, and feeds replenishment,
slotting, and staffing. At reference depth, the architecture has the same skeleton as AtlasMart's
delivery-ETA model ([classical machine learning](../ai-ml-foundations/classical-machine-learning.md),
[ML lifecycle](../ai-ml-foundations/ml-lifecycle.md)): training data from the lakehouse, a scheduled
training job, batch scoring into a table that planners and systems read, and monitoring of error
against actuals ([MLOps](../ai-ml-foundations/mlops.md)). Points specific to forecasting:

- **Baselines first:** a seasonal naive forecast (same weekday last week) is the bar every model must
  beat; Hyndman and Athanasopoulos's open textbook covers the method families.
- **Many short, intermittent series:** most long-tail SKUs sell zero on most days, so aggregate
  (category, week) where decisions allow, and measure error with weighted metrics such as WAPE rather
  than MAPE, which breaks on zeros.
- **Censored demand:** sales are not demand when the item was out of stock; mark those days.
- **Known future inputs:** promotions, prices, and holidays are features; forget them and every sale
  day looks like an anomaly.
- **Forecasts are distributions:** safety stock comes from the error spread, not the point forecast.

### Logistics analytics

Operational events land in the lakehouse ([batch and streaming pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md))
and feed dimensional models ([OLTP vs OLAP](../data-engineering-and-analytics/oltp-vs-olap-dimensional-modeling-and-bi.md)).
Typical measures: on-time delivery rate per carrier and lane, first-scan lag after handover, order
cycle time (order to delivered), dock-to-stock time, inventory accuracy from cycle counts, fill rate,
on time in full (OTIF) for suppliers, forecast error, and freight cost per parcel from audited
invoices. Each measure needs one definition and its event sources; "on time" against the promised date
or the carrier's date are two different metrics.

## Worked example: AtlasMart's distribution centre, carriers, and shipment events

**Context (existing facts).** AtlasMart ships 60,000 one-parcel orders a day (3 lines each) from one
distribution centre running a packaged WMS, moved to the cloud in [case study 09](../end-to-end-case-studies/cs-09-hybrid-migration-with-private-connectivity.md).
Twelve carriers send signed scan webhooks: about 480,000 events a day (8 per parcel), 5.6/s on
average, 70/s at the design peak (NFR-4), with about 300,000 shipments in transit. The order-tracking
service must show scans within 60 s for 99% (NFR-1), keep addresses out of tracking (NFR-6), and
alert when a carrier's p95 lag exceeds 120 s for 5 minutes (NFR-8). New numbers below are **AtlasMart
assumptions LS-n**, collected in the Review notes.

### Step 1 — Assign ownership

| Fact or decision | Owner | Assumption |
|---|---|---|
| Order, promise date, order status | OMS | Existing |
| Physical stock by bin; pick, pack, ship confirmation | WMS (packaged, cloud-hosted) | Existing (case study 09) |
| Sellable availability and reservations | Inventory service | Existing (consistency page) |
| Carrier choice, labels, manifests | **Shipping service** (no separate TMS product) | LS-1 |
| Shipment status and history | Order Tracking | Existing |
| Freight invoice audit | Finance, fed by the shipping service | LS-2 |

AtlasMart does not run vehicles, so it needs no fleet TMS: the shipping service chooses a carrier per
parcel by service level, destination region, and each carrier's daily capacity allocation (LS-1), and
calls the carrier's label API. A full TMS would earn its cost only with own fleets, pallets, or
multi-leg freight.

### Step 2 — The event flow from dispatch to delivery

```mermaid
sequenceDiagram
    participant W as WMS
    participant S as Shipping service
    participant C as Carrier
    participant T as Order Tracking
    participant O as OMS
    W->>S: parcel packed, request label
    S->>C: create shipment (carrier API)
    C-->>S: tracking reference and label
    W->>T: shipment.handed-over (trailer departed)
    T->>T: set due time: first scan within 12 h
    S->>C: manifest for the trailer
    C->>T: signed webhook: first hub scan
    T->>T: verify, dedupe, map code, apply precedence
    T->>O: shipment.status-changed (InTransit)
    C->>T: webhook: delivered
    T->>O: shipment.status-changed (Delivered)
```

*Figure 3. Dispatch to delivery: the WMS's handover event starts the absence timer, carrier scans are
mapped to canonical statuses, and the OMS learns status from tracking events.*

### Step 3 — Status mapping and timers

- **Mapping table:** about 40 status codes per carrier (LS-3), so 12 × 40 = 480 rows mapping to the 9
  canonical states of Figure 2. A new or unmapped code goes to a review queue and the shipment keeps
  its previous status; the mapping table is versioned so history can be re-derived.
- **No first scan:** 12 hours after handover (LS-4). Expected volume: 60,000 handovers a day, so the
  due-time index gains 60,000 rows a day; checking it every minute is one indexed range query.
- **Stalled in transit:** no scan for 72 hours (LS-5) opens an exception for support and a carrier
  inquiry. With about 300,000 open shipments, the index holds one row each: a small table.
- **Per-carrier lag (NFR-8):** p95 of `receive time − carrier event time` per carrier in 1-minute
  windows; the 12-hour rule catches a carrier whose webhooks stopped entirely, which a lag metric
  computed only on arriving events cannot.

### Step 4 — Inventory and ATP for one SKU

For a fictional SKU `TENT-2P` (LS-6): on hand 120, damaged 5, allocated to open orders 35, safety
stock 10; a supplier ASN for 200 units arrives on day 3, and dock-to-stock takes 1 day (LS-7).

| Date of promise | Calculation | ATP |
|---|---|---|
| Today, days 1-3 | 120 − 5 − 35 − 10 | **70** |
| Day 4 onwards | 70 + 200 | **270** |

A checkout reserves one line atomically against the inventory service (180,000 reservations a day at
3 lines per order). If the order would take the SKU below safety stock, the OMS can still promise a
later date from day 4 instead of refusing the sale. When the WMS reports a cycle-count shortfall of 6,
the adjustment event lowers on hand to 114 and ATP to 64 within minutes.

### Step 5 — Forecasts and invoices

Demand forecasts run nightly per SKU and day for a 28-day horizon (LS-8): 50,000 × 28 = 1.4 million
values, written to a table that replenishment and slotting read; the forecast service is never in
the checkout path. Four carriers send freight invoices as EDI files over SFTP (LS-9); the shipping
service matches each invoice line to a shipment and its quoted rate, and flags mismatches for finance.

```mermaid
flowchart TB
    subgraph EXT["Partners"]
        CAR["12 carriers"] ~~~ SUP["Suppliers"]
    end
    subgraph ATM["AtlasMart"]
        OMS["OMS"] ~~~ INV["Inventory service<br/>(ATP, reservations)"]
        WMS["WMS (packaged,<br/>cloud-hosted)"] ~~~ SHP["Shipping service:<br/>carrier choice, labels,<br/>manifests, invoice audit"]
        ING["Webhook Ingestor<br/>and Event Queue"] ~~~ PROC["Event Processor:<br/>dedupe, mapping,<br/>precedence, timers"]
        TES[("Tracking Event Store")] ~~~ API["Tracking API"]
        EDI["EDI translator"] ~~~ LH[("Lakehouse:<br/>analytics, ETA,<br/>forecasts")]
    end
    CAR -->|"signed webhooks"| ING
    ING --> PROC
    PROC --> TES
    TES --> API
    SHP -->|"label API, manifests"| CAR
    CAR -->|"invoices, daily files"| EDI
    SUP -->|"ASNs"| EDI
    EDI --> SHP
    EDI --> WMS
    WMS --> INV
    PROC -->|"status events"| OMS
    TES --> LH
```

*Figure 4. AtlasMart logistics containers (C4-style): the existing tracking path in the middle, the
shipping service as AtlasMart's light TMS, and EDI as an adapter for invoices and supplier ASNs.*

## Real-world architecture example

A common reference shape for a retailer or shipper: an OMS with distributed order routing across
warehouses and stores; a WMS per site (often packaged); a TMS or shipping service with a carrier
abstraction (rates, labels, tracking) and an EDI gateway; a visibility platform that normalizes
partner events into canonical statuses with absence timers; an inventory service that owns ATP across
locations; planning systems for forecasts and replenishment fed from the lakehouse; and, for own
fleets, telematics with geospatial indexing and a routing engine run in nightly and intraday batches.
Device and fleet telemetry follow the IoT pattern on [IoT and industrial](iot-and-industrial.md).

## Design choices and trade-offs

| Choice | Favour when | Avoid when |
|---|---|---|
| Packaged WMS or TMS | Standard processes; vendor support for scanners, printers, carriers | Your process is the differentiator and the package forces workarounds |
| Shipping service instead of a TMS | Parcel only, no own fleet, few legs | Pallets, consolidation, multi-leg freight, own vehicles |
| Webhooks plus daily reconciliation | Carriers offer push; freshness matters | A carrier offers only files: set expectations, poll if allowed |
| Polling carrier tracking APIs | No webhooks; small volumes | Large volumes against rate limits and per-call fees |
| EDI through a translator | Partners require it; high document volume | A partner offers a modern API with the same contract strength |
| Geohash or H3 cells | Proximity and aggregation at scale in key-value or stream stores | Exact polygon logic is the main need: use a spatial database index |
| Heuristic routing with a time limit | Real fleets, tens to thousands of stops | Never promise optimality for those sizes |
| SKU × day forecasts | Replenishment needs daily granularity | Sparse long-tail SKUs: aggregate and allocate |

## Failure modes and anti-patterns

- **Two writers of stock.** The OMS decrements, the WMS overwrites. Prevent: one owner per number,
  adjustments as events, daily reconciliation.
- **Last message wins.** A late "in transit" scan overwrites "delivered". Prevent: event time, stage
  precedence, terminal states.
- **Guessing unmapped codes.** A new carrier code shown as "delivered". Prevent: review queue,
  versioned mapping, keep the raw code.
- **Silence is not monitored.** A carrier's webhooks stop; lag metrics look fine because nothing
  arrives. Prevent: absence timers and per-carrier volume against expectation.
- **Addresses leaking into events.** Prevent: coarse locations only (NFR-6), validation at ingest.
- **"Optimal" routes.** Prevent: report feasibility, cost, and gap; measure in the field.
- **Forecast as a single number.** Safety stock set from the point forecast. Prevent: error
  distributions, censored-demand handling.
- **One timer per shipment in memory.** Lost on restart. Prevent: a due-time index in the store.

## Security considerations

- **Partner authentication:** per-carrier webhook secrets or mutual TLS, rotated; signature checked
  before parsing; timestamp window against replay; per-carrier rate limits.
- **EDI and file channels:** per-partner credentials, encrypted transport, malware scanning, and
  schema validation before translation; files are untrusted input.
- **Personal data:** addresses stay in the OMS and carrier label flows, never in tracking (NFR-6);
  driver locations are personal data with purpose and retention limits (confirm with counsel).
- **Zero trust for staff, handhelds, and partners:** per-request identity and device posture, as in
  [case study 15](../end-to-end-case-studies/cs-15-zero-trust-application-architecture.md).
- **Fraud and integrity:** delivery scans trigger refunds and payouts; reconcile against carrier
  files and investigate patterns before money moves.

## Performance, reliability, and cost

- **Performance:** tracking freshness is measured carrier time to visible status; ATP checks are
  single-row atomic operations on the hot path; forecasts and routes are batch, outside it.
- **Reliability:** queues absorb carrier bursts; reconciliation recovers lost events; the WMS keeps
  working through a cloud-link loss with its outage pack (case study 09).
- **Cost:** carrier API calls and EDI networks may charge per message; cost matrices for routing grow
  with `n²`; forecasts at SKU × day scale with catalogue size, so aggregate where decisions allow.

## Hands-on lab: heuristics versus the optimum on a small route

This standard-library mini-lab (Python 3.14.7) compares a nearest-neighbour route and its 2-opt
improvement with the brute-force optimum for nine stops, then counts why brute force cannot scale.

1. Save the script as `route_heuristics.py` and run `python3 route_heuristics.py`.
2. Which seed shows the largest nearest-neighbour gap, and did 2-opt always reach the optimum?
3. Change the stop count to 11 and time the run; extrapolate to 15 stops.

```python
import itertools
import math
import random


def length(tour, pts):
    return sum(math.dist(pts[a], pts[b]) for a, b in zip(tour, tour[1:]))


def nearest_neighbour(pts):
    tour, left = [0], set(range(1, len(pts)))
    while left:
        nxt = min(left, key=lambda j: math.dist(pts[tour[-1]], pts[j]))
        tour.append(nxt)
        left.remove(nxt)
    return tour + [0]                      # back to the depot


def two_opt(tour, pts):
    best, improved = tour[:], True
    while improved:
        improved = False
        for i in range(1, len(best) - 2):
            for k in range(i + 1, len(best) - 1):
                cand = best[:i] + best[i:k + 1][::-1] + best[k + 1:]
                if length(cand, pts) < length(best, pts) - 1e-9:
                    best, improved = cand, True
    return best


def optimum(pts):                          # brute force: fine for 9 stops, hopeless for 30
    stops = range(1, len(pts))
    return min(([0, *p, 0] for p in itertools.permutations(stops)),
               key=lambda t: length(t, pts))


print("seed  NN km  2-opt km  optimum km  NN gap  2-opt gap")
for seed in range(1, 6):
    rng = random.Random(seed)
    pts = [(0.0, 0.0)] + [(rng.uniform(-10, 10), rng.uniform(-10, 10)) for _ in range(9)]
    nn = nearest_neighbour(pts)
    opt = length(optimum(pts), pts)
    a, b = length(nn, pts), length(two_opt(nn, pts), pts)
    print(f"{seed:>4} {a:>6.1f} {b:>9.1f} {opt:>11.1f} {a / opt - 1:>7.1%} {b / opt - 1:>10.1%}")

for n in (9, 15, 30, 60):
    print(f"{n} stops: {math.factorial(n) // 2:.3e} distinct round trips to check by brute force")
```

Output of step 1, as run for this page (straight-line kilometres on random points):

```text
seed  NN km  2-opt km  optimum km  NN gap  2-opt gap
   1   70.7      66.0        66.0    7.2%       0.0%
   2   77.3      58.8        58.8   31.4%       0.0%
   3   69.4      64.6        64.6    7.5%       0.1%
   4   64.0      62.5        62.5    2.4%       0.0%
   5   60.8      60.8        60.8    0.0%       0.0%
9 stops: 1.814e+05 distinct round trips to check by brute force
15 stops: 6.538e+11 distinct round trips to check by brute force
30 stops: 1.326e+32 distinct round trips to check by brute force
60 stops: 4.160e+81 distinct round trips to check by brute force
```

??? question "Hint: what the table does and does not show"
    Nearest neighbour can be 31% worse than the best route; 2-opt closed most of the gap here but
    missed the optimum on seed 3. On nine stops you can check; on sixty you cannot, so real solvers
    report a cost, a time limit, and a bound when they have one. Time windows and capacities, absent
    here, make the problem harder still.

## Knowledge check

1. Which system owns physical stock by bin, and which owns the sellable number? Why separate them?
2. Name the two paths AtlasMart uses per carrier, and what each one catches that the other cannot.
3. A late `InTransit` scan arrives after `Delivered`. What does the Event Processor do, and why?
4. Why is "no first scan within 12 hours" a better alarm for a silent carrier than the NFR-8 lag
   metric?
5. Explain how a grid-cell index answers "vans within 2 km", and why neighbouring cells are fetched.
6. What may a routing vendor honestly claim about a 120-stop plan with time windows?
7. Recompute `TENT-2P`'s ATP for day 4 after a cycle-count shortfall of 6 units.

??? success "Answers"
    1. The WMS owns stock by bin; the inventory service owns sellable availability and reservations.
       One writer per number avoids lost updates and lets checkout scale without touching the WMS.
    2. Signed webhooks (seconds-fresh status) and the nightly reconciliation file (events the webhook
       path lost). Replay recovers events AtlasMart received but mishandled; only reconciliation finds
       events never sent.
    3. Stores it in the history with its event time, but leaves status `Delivered`: terminal states win
       and statuses never move back a stage because of a late event.
    4. Lag is computed from events that arrive; if a carrier sends nothing, there is no lag to measure.
       An absence timer fires because the expected event did not come.
    5. Cover the circle with cells at a suitable resolution, fetch vehicles keyed by those cells, then
       filter by exact distance. Points near a cell edge can be close to points in the next cell.
    6. A feasible plan meeting the stated constraints, its cost, the time limit used, and a gap to a
       lower bound if computed; not that it is optimal.
    7. On hand 114: 114 − 5 − 35 − 10 = 64 today; 64 + 200 = **264** from day 4.

## Architecture discussion questions

1. AtlasMart opens a second distribution centre. What changes in OMS allocation, ATP, the shipping
   service, and tracking, and which of today's single-site assumptions break?
2. A carrier offers only a twice-daily EDI status file. Can its parcels meet NFR-1? What do you tell
   the business, and what do you show customers?
3. The operations team wants to buy a full TMS. What would have to be true of AtlasMart's transport
   for it to earn its cost, compared with the shipping service?

## Summary

Logistics software is a set of owners: the OMS decides what to fulfil and promise, the WMS how to
execute in the building, a TMS or shipping service how goods travel, the inventory service what can be
promised, and tracking what happened. Carriers integrate through a fast path (webhooks or APIs) and a
reconciliation path (files and EDI through a translator). A canonical shipment event carries identity,
two times, raw and mapped status, and coarse location; precedence and absence timers turn messy
partner streams into a trustworthy status. Location tracking uses map matching, geofences, and grid or
tree indexes, and is personal data. Routing is a heuristic batch problem with no optimality claims.
ATP subtracts commitments and buffers and adds timed receipts; forecasts are batch inputs with error
distributions, sharing the ETA model's skeleton.

## Related topics

- **Before:** [Integration architecture](../application-and-api-architecture/integration-architecture.md);
  [Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md);
  [API design](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md)
- **Alongside:** [Case study 09](../end-to-end-case-studies/cs-09-hybrid-migration-with-private-connectivity.md)
  (the WMS move); [Consistency models](../distributed-systems/consistency-models-cap-and-pacelc.md)
  (reservations); [ML lifecycle](../ai-ml-foundations/ml-lifecycle.md) (ETA model);
  [IoT and industrial](iot-and-industrial.md); [Case study 15](../end-to-end-case-studies/cs-15-zero-trust-application-architecture.md)
  (zero trust)
- **Next:** [edge and distributed cloud](../emerging-architectures/edge-and-distributed-cloud.md);
  [real-time systems](../emerging-architectures/real-time-systems.md);
  [search architecture for geospatial and catalogue search](../emerging-architectures/search-architecture.md).

## References

| Source | Type | Checked |
|---|---|---|
| [EPCIS and CBV](https://www.gs1.org/standards/epcis), GS1 (EPCIS / CBV 2.0, June 2022) | Standard | 2026-12-12 |
| [X12 transaction sets](https://x12.org/products/transaction-sets), ASC X12 (204, 210, 214, 856) | Standard catalogue | 2026-12-12 |
| [H3 hexagonal hierarchical geospatial index](https://h3geo.org/) | Open-source project documentation | 2026-12-12 |
| [Vehicle Routing Problem](https://developers.google.com/optimization/routing/vrp), OR-Tools documentation | Open-source solver documentation | 2026-12-12 |
| R. J. Hyndman and G. Athanasopoulos, [Forecasting: Principles and Practice](https://otexts.com/fpp3/), 3rd edition | Open textbook | 2026-12-12 |

## Review notes

- Canonical page for D26-T06. In depth: OMS/WMS/TMS boundaries, carrier integration channels, the
  canonical shipment event with mapping, precedence, and absence timers, inventory positions and ATP,
  and the AtlasMart worked example. Principle level: EDI (X12 and UN/EDIFACT), EPCIS 2.0, fleet
  telematics, map matching, geofences, geospatial indexing, and route optimization. Reference depth:
  demand forecasting and logistics analytics, linked to the Phase 6 ETA pages.
- New AtlasMart assumptions: LS-1 a shipping service (no TMS product) choosing carriers by service
  level, region, and daily capacity allocation; LS-2 finance audits invoices fed by it; LS-3 about 40
  status codes per carrier (480 mapping rows) onto 9 canonical states; LS-4 a 12-hour first-scan
  timer; LS-5 a 72-hour stalled rule; LS-6 the `TENT-2P` figures (on hand 120, damaged 5, allocated
  35, safety stock 10, ASN 200 on day 3); LS-7 a 1-day dock-to-stock time; LS-8 nightly SKU × day
  forecasts with a 28-day horizon; LS-9 four carriers sending EDI invoices over SFTP. Derived: 180,000
  reservations a day; 1.4 million forecast values a night.
- The Phase 6 ETA model's 4 "origin hubs" are the one distribution centre plus three carrier
  injection hubs (reconciled on the AI and ML paradigms page, 2026-12-12); this page does not use them.
- Checks on 2026-12-12: GS1's EPCIS page lists EPCIS / CBV 2.0 (June 2022) as the latest standards;
  x12.org lists 204, 210, 214, and 856 with the names used here; H3's site describes a hierarchical
  hexagonal grid. unece.org returned 403 to scripted requests, so UN/EDIFACT is named without a link.
  All reference URLs returned HTTP 200. The lab ran with `.venv/bin/python` (Python 3.14.7).
