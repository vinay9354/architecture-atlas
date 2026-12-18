---
title: "Case study 02: Monolith to modular monolith and then microservices modernization"
description: "Dunmarrow Travel turns a 12-year-old booking monolith into an enforced modular monolith, then extracts only search and payments as services, using the strangler fig, outbox, CDC, and dual-run."
domain: "End-to-end case studies"
level: "Advanced"
status: Draft
estimated_time: "90-120 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D03-T01
  - D03-T02
  - D03-T04
  - D18-T03
  - D06-T03
  - D04-T03
  - D16-T01
prerequisites:
  - Architecture styles
  - Microservices architecture
  - Distributed system patterns
  - Legacy modernization and migration
tags:
  - case-study
  - modernization
  - modular-monolith
  - microservices
  - strangler-fig
  - team-topology
---

# Case study 02: Monolith to modular monolith and then microservices modernization

> A travel company's twelve-year-old monolith is not slow because it is old. It is slow because any
> line of code can call any other line and any module can write any table, so every change needs
> everyone. This case measures that coupling, enforces boundaries inside the monolith first, and only
> then moves two parts out, each for a reason that can be written down and checked. Most of the
> system stays where it is, on purpose.

!!! abstract "Case facts"
    **Level:** Advanced · **Time:** 90-120 minutes · **Status:** Draft · **Last verified:** 2026-12-12
    · **Applies:** [architecture styles](../software-architecture/architecture-styles.md),
    [microservices architecture](../software-architecture/microservices-architecture.md),
    [distributed system patterns](../software-architecture/distributed-system-patterns.md),
    [legacy modernization and migration](../enterprise-architecture/legacy-modernization-and-migration.md),
    [advanced database architecture](../databases-and-storage/advanced-database-architecture.md)

The case follows the [design method](../system-design-exercises/design-method.md). It does not
re-teach the styles: the [monolith, modular monolith, and microservices comparison](../software-architecture/architecture-styles.md#monolith-modular-monolith-and-microservices),
the [strangler fig and anti-corruption layer](../software-architecture/distributed-system-patterns.md#step-3-strangler-fig-and-the-anti-corruption-layer),
and [cutover and parallel run](../enterprise-architecture/legacy-modernization-and-migration.md#cutover-validation-rollback-and-parallel-run)
are explained on their own pages. This page is about sequencing, evidence, and the decisions in
between. Every number is a labelled **Dunmarrow assumption** (DM-n) or arithmetic from one.

## Business context and outcome

Dunmarrow Travel (fictional, `dunmarrow.example`) sells flights, hotels, and packages to
consumers through a website and mobile apps. Everything runs on **Dunmarrow Core**, a monolith
started twelve years ago: one deployable built from one repository, one relational database with
one schema, and a fortnightly release train that 90 engineers in 11 teams all ride.

The pain is visible in three places:

- **Delivery.** A one-line change to hotel cancellation text waits for the next train and for a
  full regression run; a failed release is rolled back as a whole, taking everyone's changes with it.
- **Incidents.** When a flight supplier slows down, search requests hold threads and database
  connections, and **booking and payment pages fail too**, because they share the same processes.
- **Compliance.** Card numbers are typed into a Dunmarrow form and pass through the monolith to the
  payment service provider (PSP), so the whole monolith and its database are in PCI DSS scope.

The board was offered a rewrite in "microservices". The CTO asked instead for a plan that improves
delivery within a year, keeps selling throughout, and moves code out of the monolith only where
there is a measured reason. **The outcome:** within 26 months, teams deploy their own parts daily,
a supplier failure cannot stop a booking, the card data environment shrinks to one small service,
and the monolith that remains is one the teams are happy to keep.

## Stakeholders and users

| Stakeholder | Needs | Decides |
|---|---|---|
| CTO (sponsor) | Measurable delivery improvement, no big-bang risk | Stage go/no-go, extraction approvals |
| Chief commercial officer | Search and booking never stop, especially in sale weeks | Migration freeze windows |
| 11 engineering teams | Fewer merge conflicts, own release timing, clear ownership | Module design inside their area |
| Platform team (created in stage 1) | One paved path for build, deploy, observe | Pipeline, gateway, event log, CDC tooling |
| Finance and reconciliation | Bookings, payments, and supplier settlements always reconcile | Sign-off on every data move touching money |
| Head of security and the PCI DSS assessor (QSA) | A smaller, well-defined card data environment | Scope confirmation (stage 3) |
| Customers | Fast search, correct prices, bookings that are confirmed once | Nothing formally; conversion decides |

## Functional requirements

1. **FR-1** Customers search availability and prices for flights, hotels, and packages.
2. **FR-2** Customers book an offer at the price shown (or are told clearly that it changed) and
   receive one confirmation per booking.
3. **FR-3** Customers pay by card; Dunmarrow captures the payment once per booking.
4. **FR-4** Agents and customers change, cancel, and refund bookings (after-sales).
5. **FR-5** Finance reconciles bookings, payments, and supplier invoices daily.
6. **FR-6** The modernization never requires a planned outage longer than 15 minutes.
7. **FR-7** Every data move can be verified against the old system before it becomes authoritative.

## Non-functional requirements (measurable targets)

Delivery targets use DORA's five software delivery metrics, measured **per deployable**, as DORA's
guidance recommends (see [DORA metrics](../devops-and-platform-engineering/devops-lifecycle-and-source-control.md#measuring-the-delivery-system-dora-metrics)).
Targets are Dunmarrow assumptions set by the CTO.

| ID | Attribute | Baseline (DM-8) | Target | How measured |
|---|---|---|---|---|
| NFR-1 | Deployment frequency | 16 in 6 months for everything | ≥ 1 a working day per deployable | Pipeline records |
| NFR-2 | Change lead time | Median 24 days | Median ≤ 3 days | Commit time to production time |
| NFR-3 | Change fail rate | 25% | ≤ 10% | Deployments needing rollback or hotfix ÷ all |
| NFR-4 | Failed deployment recovery time | Median 5 h | ≤ 1 h | Incident records |
| NFR-5 | Deployment rework rate | 25% | ≤ 8% | Incident-driven deployments ÷ all |
| NFR-6 | Booking availability | Shared fate with search | 99.95% monthly, unaffected by search or supplier failures | Booking SLI; chaos test of supplier slowness |
| NFR-7 | Search latency | p95 4.1 s at ordinary peak (DM-14) | p95 ≤ 2.5 s at design capacity | Edge histogram |
| NFR-8 | Data correctness | Not measured | 0 unexplained differences at cutover; dual-run mismatch < 0.01% for 14 days | Reconciliation jobs (Figure 7) |
| NFR-9 | Boundary integrity | 140 multi-writer tables | 0 new boundary violations per build; 0 multi-writer tables by stage 1 exit | Fitness functions in CI |
| NFR-10 | Card data scope | Monolith and its database | Payments service only (QSA to confirm) | Data-flow inventory, DLP scans |

## Workload assumptions and capacity estimates

| ID | Dunmarrow assumption | Value |
|---|---|---|
| DM-1 | Engineers and teams | 90 engineers, 11 teams |
| DM-2 | Monolith | 1.4M lines, one deployable, one database schema with 880 tables |
| DM-3 | Searches and bookings per ordinary day | 2,500,000 searches; 10,000 bookings (look-to-book 250:1) |
| DM-4 | Busiest hour share of daily traffic | 10% |
| DM-5 | Seasonal peak (sale weeks); design headroom | 3× ordinary peak; 1.5× seasonal |
| DM-6 | Supplier calls per search; availability cache hit ratio | 6; 60% |
| DM-7 | Monolith instance; instances at ordinary peak; search share of CPU | 8 vCPU, 32 GB; 24; 70% |
| DM-8 | Last 6 months (pipeline and incident records) | 12 train releases + 4 hotfixes = 16 deployments; 4 needed intervention, each fixed by one hotfix |
| DM-9 | Severity-1 incidents last year; started in search or suppliers and degraded booking | 14; 9 |
| DM-10 | Modernization capacity | 20% of engineering for 26 months |
| DM-11 | Illustrative rates | Monolith instance 10 CU/h; search instance (4 vCPU, 8 GB) 4 CU/h |
| DM-12 | Platform additions (gateway, event log, CDC connectors, tracing) | 30 CU/h always on |
| DM-13 | Stage 0 analysis results (change coupling, hotspots, table access) | Illustrative values in the stage 0 table |
| DM-14 | Search latency today at ordinary peak | p95 4.1 s |

**Traffic.**

- **Search:** 2,500,000 ÷ 86,400 ≈ **29/s** average; busiest hour 250,000 ÷ 3,600 ≈ **69/s**;
  seasonal 3 × 69 ≈ **208/s**; design 1.5 × 208 ≈ **312/s**.
- **Supplier calls at design:** 312 × 6 = 1,872/s, of which 40% miss the cache: **749/s** leave
  Dunmarrow, each taking up to seconds. This is where threads pile up.
- **Bookings:** 1,000 in the busiest hour ≈ **0.28/s**; seasonal **0.83/s**; design **1.25/s**.
  Search carries 250 times the request rate of booking with a completely different shape.

**Compute at seasonal peak (3× ordinary).** Ordinary peak uses 24 × 8 = 192 vCPU: search
0.7 × 192 ≈ 134.4, the rest 57.6. At 3×, search needs 403.2 vCPU and the rest 172.8.

| Layout | Instances | Memory | CU per peak hour |
|---|---|---|---|
| Monolith scales as a whole | 576 ÷ 8 = 72 | 72 × 32 = 2,304 GB | 72 × 10 = 720 |
| Search separate | Monolith 172.8 ÷ 8 → 22; search 403.2 ÷ 4 → 101 | 704 + 808 = 1,512 GB | 220 + 404 = 624 |

The split saves 13% at peak, and at ordinary peak 240 versus 8 × 10 + 34 × 4 = 216 CU/h. Held for a
month, that is (240 − 216) × 730 = 17,520 CU, against DM-12's 30 × 730 = **21,900 CU** of new
platform. **The infrastructure bill is a wash.** The case for extraction rests on fault isolation
(DM-9) and delivery speed, not on hosting cost; anyone who promises savings here should show the
arithmetic.

## Constraints and assumptions

- **C-1** No freeze on features: modernization gets 20% of capacity (DM-10), the rest ships product.
- **C-2** No migration step in the two sale weeks of January and the summer peak (assumption).
- **C-3** One database engine stays in use; the team knows it well, and its logical replication
  supports CDC.
- **C-4** PCI DSS v4.0.1 is the current version in the PCI SSC library (checked 2026-12-12); what is
  in scope is the QSA's judgment, not this design's.
- **C-5** Supplier contracts limit availability calls per minute per supplier (assumption), so search
  traffic cannot simply be doubled for comparison.

## Architecture options considered

| Option | Summary | Strengths | Weaknesses |
|---|---|---|---|
| A. Keep the monolith, improve the pipeline | Trunk-based development, faster tests, more instances | Cheapest; no new runtime | Shared fate (DM-9) and PCI scope unchanged; coupling keeps growing |
| B. Big-bang rewrite as microservices | New system built beside the old, switched in one cutover | Clean slate | Years without benefit; must re-learn 12 years of rules; one enormous cutover |
| C. Extract services directly from the monolith | Pick contexts and move them out now | Visible progress | Cuts along boundaries nobody has tested; shared tables become distributed transactions |
| D. **Modular monolith first, then extract only what earns it (chosen)** | Stage 1 enforces boundaries and schema ownership in-process; stages 2-3 extract search and payments | Benefit within a year; seams proven before they become network calls; reversible steps | Needs discipline to enforce rules; two runtimes during extraction |

Option C fails for a specific reason: until each table has one owner, any extracted service either
shares the database (a distributed monolith) or needs every other writer rewritten first. Option D
does that rewrite inside one process, where a mistake is a compile error or a failed test instead of
an outage.

## Chosen architecture and rationale

**Stage 0: measure the pain before naming services.** Three analyses, two months:

1. **DORA baseline** from pipeline and incident records (DM-8): the NFR baseline column.
2. **Change coupling** from 18 months of version history: for each pair of top-level packages,
   commits that touched both divided by commits that touched the smaller one (from `git log
   --name-only`, grouped by commit). High coupling **inside** a candidate context is fine; high
   coupling **across** a candidate boundary means the cut is wrong.
3. **Table access matrix** from database audit logs and SQL in the code: which module reads and
   writes each table.

| Finding (illustrative, DM-13) | Value | Consequence |
|---|---|---|
| Booking ↔ pricing co-change | 41% | Same deployable; never split by a network call |
| Customer ↔ loyalty co-change | 47% | Merge into one module |
| Search ↔ supplier availability adapters | 52% | Extract together |
| Search ↔ booking; payments ↔ booking | 6%; 9% | Good seams |
| Hotspots: three classes (booking manager, price calculator, reservation data access) | Changed in 70% of releases | Split first inside the monolith |
| Tables written by more than one module | 140 of 880; the `booking` table: 6 writers, 14 readers | Stage 1 work list |

**Bounded contexts.** Event-storming workshops with each team, checked against the coupling data,
produced the context map: Search and Availability, Pricing and Offers, Booking, After-sales,
Customer and Loyalty, Payments, Supplier Booking (book and ticket with suppliers), Content (hotel
descriptions, images), Finance, and Notifications.

**Figure 1 — The roadmap.** Stages overlap; each has an exit criterion, not a date.

```mermaid
flowchart TB
    S0["Stage 0, months 0-2<br/>measure: DORA baseline, change coupling,<br/>table access matrix, context map"]
    S1["Stage 1, months 2-14<br/>modular monolith: module APIs,<br/>schema per module, DB role per module,<br/>outbox, team per module"]
    S2["Stage 2, months 10-20<br/>extract Search and Availability<br/>strangler at the edge, events from outbox"]
    S3["Stage 3, months 16-26<br/>extract Payments<br/>hosted fields, backfill, CDC, dual-run"]
    S4["Stage 4, month 26 onward<br/>review: extract more only<br/>with a measured driver"]
    S0 -->|"exit: baseline agreed, module map signed"| S1
    S1 -->|"exit: 0 multi-writer tables for search inputs"| S2
    S1 -->|"exit: payments schema owned by one module"| S3
    S2 -->|"exit: 100% traffic 8 weeks, legacy search deleted"| S4
    S3 -->|"exit: QSA confirms scope, legacy tables archived"| S4
```

*Figure 1. Dunmarrow's modernization roadmap with exit criteria between stages.*

**Figure 2 — System context (C4 level 1), unchanged by the programme.**

```mermaid
flowchart TB
    CU["Customers<br/>web and mobile"]
    AG["Service agents"]
    DT["Dunmarrow Travel<br/>dunmarrow.example"]
    SUP["Suppliers<br/>flight distribution systems, hotel chains"]
    PSP["Payment service provider"]
    FIN["Finance systems<br/>ledger, bank files"]
    CU -->|"search, book, pay, manage"| DT
    AG -->|"changes, refunds"| DT
    DT -->|"availability, book, ticket"| SUP
    DT -->|"authorize, capture, refund"| PSP
    DT -->|"daily postings"| FIN
```

*Figure 2. The outside view stays the same; only the inside changes.*

**Figure 3 — Containers before (C4 level 2).** Everything shares processes and tables.

```mermaid
flowchart TB
    WEB["Web and mobile clients"] --> LB["Load balancer"]
    subgraph CORE["Dunmarrow Core, 24 identical instances"]
        ALL["Search, pricing, booking, after-sales,<br/>payments, customer, content, finance code<br/>one thread pool, one connection pool"]
    end
    subgraph DATA["One database"]
        DB[("880 tables, one schema<br/>140 with several writers")]
        REP[("Read replica<br/>reports query it directly")]
    end
    LB --> ALL
    ALL --> DB
    DB --> REP
    ALL -->|"card numbers"| PSPX["PSP"]
    ALL -->|"availability, booking"| SUPX["Suppliers"]
    CORE ~~~ DATA
```

*Figure 3. Before: one process type and one schema, so a slow supplier and a card number reach everything.*

**Stage 1: the modular monolith.** Still one deployable and one database, but:

- **Module APIs.** Each context becomes a module with a public interface package; everything else
  is internal. Build rules plus an import-dependency test (a fitness function) fail the build on a
  new cross-module import of internals. Existing violations go on a baseline list that may only
  shrink (NFR-9).
- **Schema ownership inside one database.** Each module gets its own schema and its **own database
  role and connection pool**: the booking role can write only `booking.*`. During transition, other
  modules read through the owner's API or through a **published read view** the owner maintains;
  direct grants on another module's tables are removed table by table. The database now enforces
  what code review used to hope for.
- **Cross-module consistency.** Synchronous calls go through module APIs in-process; facts other
  modules react to ("booking confirmed") go through an **outbox table** written in the owner's
  transaction and relayed to the event log, the same contract services will use later.
- **Ownership.** Each module has a code-owners entry naming one team, its own test suite, and
  per-module metrics (module name on every span). The pipeline runs only the suites a change can
  affect, using the module dependency graph.

**Figure 4 — Containers after stage 3 (C4 level 2).** Two services out, eight modules in.

```mermaid
flowchart TB
    CL["Web and mobile clients"] --> EDGE["Edge router and API gateway<br/>strangler interception point"]
    subgraph SVC["Extracted services"]
        SRCH["Search and Availability<br/>stateless, autoscaled"]
        SIDX[("Search store<br/>offers index, availability cache")]
        PAY["Payments<br/>card data environment"]
        PDB[("Payments database")]
    end
    subgraph MM["Dunmarrow Core, modular monolith"]
        MODS["Booking, Pricing and Offers, After-sales,<br/>Customer and Loyalty, Supplier Booking,<br/>Content, Finance, Notifications"]
        ACL["Anti-corruption layer<br/>offer model to legacy quote"]
    end
    subgraph DATA["Shared infrastructure"]
        MDB[("One database<br/>schema and role per module")]
        LOG[("Event log<br/>outbox relays, CDC topics")]
    end
    EDGE -->|"/search"| SRCH
    EDGE -->|"/pay hosted fields"| PAY
    EDGE -->|"everything else"| MODS
    SRCH --> SIDX
    PAY --> PDB
    MODS --> ACL
    MODS --> MDB
    MDB -->|"outbox relay"| LOG
    LOG -->|"prices, content, allotments"| SRCH
    MODS -->|"capture, refund API"| PAY
    PAY -->|"payment events"| LOG
    SVC ~~~ MM
    MM ~~~ DATA
```

*Figure 4. After: search scales and fails on its own, card data stays inside Payments, and the rest
remains one deployable with enforced modules.*

**Why these two, and nothing else (ADR-02).**

| Context | Independent scaling | Fault isolation | Compliance scope | Change coupling to the rest | Decision |
|---|---|---|---|---|---|
| Search and Availability | 250× booking's rate, 3× seasonal swings | 9 of 14 Sev-1s started here | None | Low (6%) | **Extract (stage 2)** |
| Payments | Low | Medium | Card data | Low (9%) | **Extract (stage 3)** |
| Booking, Pricing, After-sales | Low (≈ 1 booking/s) | Covered once search leaves | None | High (41%, 38%) | Stay: splitting creates distributed transactions |
| Customer and Loyalty, Content, Finance, Notifications | Low | Low | Personal data, handled in-module | Medium | Stay; Notifications is on a watch list |

**Team topology (Conway's law).** Conway observed that systems mirror the communication structure
of the organizations that build them, so Dunmarrow changes the teams in stage 1, before the
modules harden, rather than hoping the code will drag the organization along.

| Before (by layer) | After (by stream of change) |
|---|---|
| 3 front-end teams, 5 back-end teams, a DBA team, a QA team, a release team | Stream-aligned teams: Search and Availability (2), Booking and After-sales (2), Pricing and Offers, Customer and Loyalty, Payments, Supplier Booking, Finance and Content |
| Every feature needs 3-4 teams and the release team | Each module or service has one owning team; most features need one |
| DBA team owns all 880 tables | Each team owns its schema; DBAs join the platform team as database specialists |
| Release team runs the train | Platform team (6, from the release and DBA teams) runs the paved path; a temporary enabling team (3 architects) coaches module work and disbands at month 18 |

## Request and data flow walkthrough

### Happy path: search on the new service, booking in the monolith

**Figure 5 — A hotel search and booking after stage 2.** The anti-corruption layer keeps the new
offer model out of legacy booking code.

```mermaid
sequenceDiagram
    participant C as Customer
    participant E as Edge router
    participant S as Search service
    participant X as Search store
    participant U as Suppliers
    participant B as Booking module
    participant A as Anti-corruption layer
    participant P as Pricing module
    C->>E: GET /search hotel, dates, guests
    E->>S: route, search share 100%
    S->>X: cached availability and indexed content
    X-->>S: 60% of rooms cached
    S->>U: availability for the rest, 1.5 s deadline
    U-->>S: rooms and net rates
    S-->>C: offers with offer id, price, price version
    C->>E: POST /bookings offer id
    E->>B: create booking
    B->>A: translate offer to legacy quote
    A->>P: reprice, authoritative rules
    P-->>A: price matches within tolerance
    A-->>B: legacy quote record
    B->>B: hold room with supplier, write booking and outbox row
    B-->>C: booking pending payment
```

*Figure 5. Search answers from its own store; Pricing remains the authority at booking time.*

Search prices are a **projection** of Pricing's rules, fed by events. The booking path always
reprices in the module that owns the rules, so a stale projection can cost a conversion, never a
wrong charge.

### Failure path: a stale projection during the stage 2 rollout

In week 3 of the rollout the edge router sends 25% of searches to the new service. A markup rule
change in Pricing is published through CDC on the legacy `markup_rule` table (the outbox for this
table is not built yet); a schema change on that table stalls the CDC connector for 40 minutes.

**Figure 6 — Price mismatch detected, rollout paused automatically.**

```mermaid
sequenceDiagram
    participant P as Pricing module
    participant D as CDC connector
    participant S as Search service
    participant B as Booking and ACL
    participant M as Mismatch monitor
    participant E as Edge router
    P->>P: markup rule changed, column added
    D->>D: unknown column, connector paused
    Note over S: markups 40 min stale
    S-->>B: offer at old price
    B->>B: reprice differs by 3%
    B-->>S: price changed, show new price to customer
    B->>M: mismatch event, offer id, both prices
    M->>M: new-path mismatch 2.1% over 10 min, threshold 0.5%
    M->>E: set search share for new path to 0%
    Note over E: all searches on legacy path
    D->>D: schema mapping fixed, connector resumes
    M->>E: after 2 h clean shadow comparison, restore 25%
```

*Figure 6. The rollout guard turns a data-pipeline fault into a short reversion, not a pricing incident.*

Two lessons went into the plan: CDC lag and connector state became release gates (NFR-8), and the
Pricing team moved `markup_rule` changes to an outbox event in the next sprint, so the contract no
longer depends on the physical table (ADR-04).

## Data model and storage decisions

### Ownership rules

1. Every table has exactly one owning module; only that module's role may write it.
2. Other modules refer to its rows **by identifier only** and read through the owner's API, a
   published view, or events. No cross-schema foreign keys: integrity across modules is checked by
   reconciliation jobs, because it will be across databases later.
3. Facts other contexts need are published through the owner's **outbox**, with a versioned schema.
4. **CDC on legacy tables is a temporary bridge**, used only where the writing code cannot yet emit
   outbox events; each such feed has an owner and a removal date.

### Data-ownership migration for payments (stage 3)

Payments is the hard move: money, a new card data environment, and finance reports that read the
legacy tables. Stage 1 already put `payment`, `payment_attempt`, and `refund` into a `payments`
schema written only by the Payments module. Stage 3 moves that ownership to a new database.

**Figure 7 — Moving the payments tables from module schema to service database.**

```mermaid
sequenceDiagram
    participant M as Payments module, monolith
    participant L as Legacy payments schema
    participant C as CDC and backfill
    participant N as Payments service
    participant R as Reconciliation job
    participant F as Finance module
    Note over M,N: Step 1, copy. Legacy is authoritative
    C->>L: snapshot 7 years of rows, then stream changes
    C->>N: idempotent upserts keyed by payment id
    R->>L: daily counts, sums per currency, row checksums
    R->>N: same queries
    R-->>R: differences explained, 14 days at 0
    Note over M,N: Step 2, dual-run by share. Each payment has one owner
    M->>N: 5%, then 25%, then 100% of new payments
    N->>N: hosted fields, authorize, capture, outbox event
    N-->>L: reverse feed of new rows for legacy readers
    R->>R: compare both stores with PSP settlement file
    Note over M,N: Step 3, switch ownership
    F->>N: read via payments API and events
    M->>M: payments code becomes a thin client
    Note over M,N: Step 4, contract after 90 days
    L->>L: archive and drop legacy tables
```

*Figure 7. Copy, dual-run, switch, contract: every step can be reversed until the legacy tables are dropped.*

Key points:

- **One writer per payment, always.** Dual-run splits payments by share instead of running every
  payment twice; a payment is either the module's or the service's, recorded in the row. Running a
  card charge twice for comparison is not an option (only one system may cause a side effect).
- **The PSP's settlement file is the referee.** Reconciliation compares both stores with what the
  PSP says happened: counts, amounts per currency, and every individual mismatch explained.
- **Reverse feed until readers move.** The Finance module and a few reports still read the legacy
  tables, so new rows flow back to them; once Finance reads the payments API, the reverse feed stops.
- **Rollback point.** Until step 3, setting the share to 0% returns all new payments to the module;
  their rows are already in both stores. After step 3, rollback means re-enabling the module path
  with the reverse feed running: rehearsed twice before the switch.

For search the pattern is simpler: the search store is a projection, rebuildable from events and
content snapshots, so its "migration" is a replay, verified by **shadow comparison** (the edge copies
a sample of legacy searches to the new service and compares the top 20 offers and prices).

## API and integration contracts

| Contract | Semantics | Notes |
|---|---|---|
| `GET /v2/search` (edge to search) | Offers with `offer_id`, price, `price_version`, expiry | Edge route by share, market, or customer cohort |
| `POST /v1/bookings` (monolith) | Accepts `offer_id`; reprices through the ACL | Idempotent on a client-supplied key |
| Payments API: `authorize`, `capture`, `refund` | Called by Booking and After-sales | Idempotent on `payment_id`; amounts in minor units |
| `pricing.rules.v1`, `content.hotels.v1`, `allotments.v1` events | Outbox-published facts for search | Additive schema changes; consumers ignore unknown fields |
| `payments.v1` events | Authorized, captured, refunded, failed | Finance and Booking consume; dedupe on event id |
| Legacy CDC topics (`legacy.markup_rule`, …) | Row-change events, transitional | Translated by an ACL consumer; each has a removal date |

The ACL in front of Booking translates the new offer model (supplier-neutral, with price version)
into the legacy quote record; an outbound translator turns new payment events into the legacy row
shape for unchanged readers. Neither direction lets legacy names leak into new code.

## Security and trust boundaries

- **Card data scope.** The Payments service serves the PSP's hosted payment fields, so card numbers
  go from the browser to the PSP and the service receives only a PSP token. The monolith stops
  seeing card numbers; whether it then leaves scope, and what "connected-to" status the service's
  neighbors have, is for the QSA (C-4; see [compliance frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)).
- **Database roles per module** are also a security control: a SQL injection in Content cannot
  write Booking tables. Migration and CDC roles are separate and read-only where possible.
- **Service-to-service calls** use workload identity and mutual TLS; Booking may call capture and
  refund, Search may call nothing in Payments.
- **CDC streams carry personal data** (customer names in bookings): topics are access-controlled per
  consumer, and transitional topics are deleted with their feeds.

## Reliability, failover, and disaster recovery

| Failure | Before | After |
|---|---|---|
| A supplier slows to 20 s responses | Threads and connections fill, booking and payment pages fail | Search's 1.5 s supplier deadline and per-supplier bulkheads return partial results; booking unaffected (NFR-6) |
| Search service down | n/a | Edge serves a degraded "search unavailable" page; existing bookings, after-sales, and payment work |
| Payments service down | n/a | Bookings stay pending (supplier hold, 20 minutes, assumption); customer retries; no double capture thanks to idempotency |
| Event log down | n/a | Outbox rows accumulate in the database; search prices age, booking reprices (Figure 6 logic) |
| Bad module release | Whole train rolled back | Daily small releases; feature flags off; one commit reverted |

Recovery objectives stay as they were for the monolith (RPO 5 minutes, RTO 1 hour, assumption);
each new database gets the same backup policy, and the search store is rebuilt by replay instead of
restored.

## Scaling and performance strategy

- **Search** autoscales on concurrency, not CPU (waiting on suppliers uses no CPU); its availability
  cache absorbs 60% of supplier calls (DM-6). At 10× design load the binding limit is supplier quotas
  (C-5), not Dunmarrow compute, so the levers are cache TTLs and fewer suppliers per query.
- **The monolith** now scales for about 58 vCPU of non-search work at ordinary peak, so its instance
  count falls from 24 to 8 and its warm-up time matters far less.
- **Database:** removing search's read load from the shared database frees an estimated 60% of read
  IOPS (assumption) and lets the remaining modules share one well-understood server for years.

## Observability and operations

- **Delivery dashboard:** the five DORA metrics per deployable and per module (module tags on
  pipeline runs), shown to the owning team, never as a ranking.
- **Boundary dashboard:** violations baseline (must fall), multi-writer tables (140 → 0), cross-module
  calls per request.
- **Migration dashboard:** CDC connector state and lag (p99 ≤ 5 s target), outbox relay lag, shadow
  comparison match rate, dual-run reconciliation results, legacy-path traffic share.
- **Tracing:** one trace from edge through search or monolith modules to Payments, with module name
  as a span attribute so in-process hops are visible.
- **On-call:** each stream-aligned team carries the pager for its module or service; the platform
  team for the gateway, event log, and CDC.

## Deployment and release strategy

- **Stage 1 changes how the monolith ships before anything is extracted:** trunk-based development,
  feature flags, and one deployment per working day, with each module's suite gating its own changes
  (the transition is the one described in [the AtlasMart trunk-based example](../devops-and-platform-engineering/devops-lifecycle-and-source-control.md#worked-example-atlasmart-moves-from-release-branches-to-trunk-based-development)).
- **Strangler routing at the edge:** search moves by share (1%, 5%, 25%, 50%, 100%) and by market;
  the router config is versioned and its change is the rollback.
- **Services deploy independently** with canaries; the payments service additionally requires a
  second approver and a change record (PCI DSS change control).
- **Deletion is a deliverable:** stage 2 is done only when legacy search code is removed, stage 3 when
  legacy payment tables are dropped. A strangler that stops at 80% leaves two systems to run.

## Cost model

| Line | Arithmetic | Result |
|---|---|---|
| Hosting change | 17,520 CU saved − 21,900 CU of platform (Workload section) | About **+4,380 CU a month** |
| Programme effort | 20% × 90 engineers × 26 months (DM-10) | **468 engineer-months**, about 39 engineer-years |
| Transitional double running | Legacy search instances and CDC kept for 8 weeks after 100% | Small, time-boxed |

People dominate. The return is measured in NFR-1 to NFR-5 and in booking minutes no longer lost to
search incidents: 9 of the last 14 Sev-1 incidents (DM-9) would now be search-only.

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Migration stalls at 80%, two systems forever | High | High | Exit criteria include deletion; stage 4 review |
| A "distributed monolith": services that must deploy together | Medium | High | Extract only low-coupling contexts (DM-13); contract tests; no shared tables |
| Data divergence during dual-run | Medium | High | One writer per record; PSP-refereed reconciliation; 14 clean days before switch |
| CDC breaks on legacy schema changes | High | Medium | Connector state is a release gate; replace CDC feeds by outbox events with removal dates |
| Team reorganization resisted | Medium | Medium | Teams redesigned with engineers; enabling team; ownership visible in code-owners files |
| Boundary rules erode under deadline pressure | Medium | Medium | Fitness functions fail the build; baseline may only shrink |

## Architecture Decision Records

### ADR-01: Modular monolith first, with schema ownership enforced by database roles

- **Context.** Coupling and shared tables (140 multi-writers) make any direct extraction a
  distributed transaction; teams need faster delivery within a year.
- **Decision.** Stage 1 creates modules with public APIs, import-dependency tests, a schema and
  database role per module, and an outbox, all in one deployable and one database.
- **Consequences.** Boundary mistakes are found in CI, not in production. Delivery improves before
  any service exists. Fault isolation does not, which is why stage 2 exists.

### ADR-02: Extract a context only with a measured driver; Search and Payments qualify

- **Context.** Every service adds network failure modes, a pipeline, and on-call.
- **Decision.** A context leaves the monolith only when it shows at least one of: an independent
  scaling profile, a fault-isolation need backed by incident data, or a compliance boundary, **and**
  low change coupling to what stays. Search and Payments qualify; nothing else does today.
- **Consequences.** Eight modules stay in one deployable. The rule is re-run at stage 4 and yearly.

### ADR-03: Strangler fig at the edge with an anti-corruption layer in front of Booking

- **Context.** Search must move gradually and reversibly; the new offer model must not inherit the
  legacy quote model.
- **Decision.** The edge router owns the traffic share; an ACL translates offers to legacy quotes
  and new payment events to legacy rows.
- **Consequences.** Rollback is a routing change. The ACL is code to own until the legacy model is
  retired, and is deleted with it.

### ADR-04: Outbox events are the long-term contract; CDC is a time-boxed bridge

- **Context.** Search and Payments need data written by legacy code that cannot all change at once;
  CDC exposes physical tables and breaks on schema changes (Figure 6).
- **Decision.** Owners publish versioned outbox events; CDC is allowed only on legacy tables with a
  named owner and removal date, behind an ACL consumer.
- **Consequences.** Two feed types for a while; schema changes to bridged tables need a connector
  check in the pipeline. See the [CDC exercise](../system-design-exercises/cdc-pipeline.md#long-term-the-outbox-as-the-better-contract).

### ADR-05: Reorganize into stream-aligned teams before module boundaries harden

- **Context.** Layer teams would recreate layer coupling in any module structure (Conway's law).
- **Decision.** One team owns each module or service, end to end; a platform team runs the paved
  path; an enabling team is temporary.
- **Consequences.** Team changes are disruptive in stage 1; ownership becomes visible and on-call
  follows code.

## Alternative designs and why they were rejected

**Full rewrite (Option B).** A new system is built beside Dunmarrow Core and switched over when it
does everything. It was rejected because Dunmarrow's value is in twelve years of fare rules,
supplier quirks, and after-sales cases that no specification lists; a rewrite would deliver nothing
for years and end in one high-risk cutover. A rewrite wins when:

- the system is **small** enough to rewrite in months, and its rules are well documented or tested;
- the **platform is end of life** with no supported path forward (an unsupported runtime or database);
- the **business model has changed** so much that the old rules are mostly obsolete;
- the legacy can be **frozen** during the rewrite.

**Stay a modular monolith (stop after stage 1).** This was a serious contender and remains the
default for the eight modules that stay. It would have won for Dunmarrow as a whole if:

- stage 1 had met the delivery NFRs **and** the search incidents could be contained in-process,
  for example with separate instance pools for search routes behind the same deployable plus
  per-supplier bulkheads (cheaper than a service, weaker isolation);
- there were **no PCI DSS driver**: hosted fields alone would cut card data from the monolith, but
  payments would then not need its own database;
- the organization were **smaller** (a handful of teams), where the cost of running services
  outweighs independent deployment.

## Questions for the learner

1. Recompute the seasonal-peak table if search uses 50% of CPU instead of 70%. Is extraction still
   justified, and by which criterion of ADR-02?
2. Booking and Pricing co-change in 41% of commits. Design the module API between them so that the
   number falls; what would you measure after three months?
3. In Figure 7 a finance report still joins `booking` to the legacy `payment` table. List two ways
   to keep it working through step 3 and the risk of each.
4. Notifications is on the watch list. Write the measured driver that would justify extracting it,
   and the data that would prove it.
5. Separate instance pools for search inside the monolith were rejected. Compare them with the
   extracted service on fault isolation, deployment independence, and cost.

## Related topics

- **Before:** [Architecture styles](../software-architecture/architecture-styles.md); [Microservices architecture](../software-architecture/microservices-architecture.md); [Distributed system patterns](../software-architecture/distributed-system-patterns.md); [Legacy modernization and migration](../enterprise-architecture/legacy-modernization-and-migration.md).
- **Alongside:** [Advanced database architecture](../databases-and-storage/advanced-database-architecture.md#transaction-logs-and-change-data-capture); [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md); [DevOps lifecycle and source control](../devops-and-platform-engineering/devops-lifecycle-and-source-control.md); [Platform engineering](../devops-and-platform-engineering/platform-engineering.md); [Exercise: CDC pipeline](../system-design-exercises/cdc-pipeline.md); [Trade-offs, principles, ADRs, and governance](../architecture-fundamentals/trade-offs-principles-adrs-and-architecture-governance.md); [Case study 05: payment and order saga with idempotency](cs-05-payment-and-order-saga-with-idempotency.md); [Case study 03: multi-tenant SaaS with tenant isolation](cs-03-multi-tenant-saas-platform-with-tenant-isolation.md); [Case study 09: hybrid migration](cs-09-hybrid-migration-with-private-connectivity.md).
- **Next:** [application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md);
  [scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md).

## References

| Source | Type | Checked |
|---|---|---|
| Martin Fowler, [Strangler Fig Application](https://martinfowler.com/bliki/StranglerFigApplication.html), [Monolith First](https://martinfowler.com/bliki/MonolithFirst.html), [Branch By Abstraction](https://martinfowler.com/bliki/BranchByAbstraction.html) | Practitioner articles | 2026-12-12 |
| Microsoft Azure Architecture Center, [Anti-corruption Layer pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/anti-corruption-layer) and [Strangler Fig pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig) | Official documentation | 2026-12-12 |
| Eric Evans, [Domain-Driven Design Reference](https://www.domainlanguage.com/ddd/reference/) | Reference (bounded contexts, context maps) | 2026-12-12 |
| Melvin E. Conway, [How Do Committees Invent?](https://www.melconway.com/Home/Committees_Paper.html) (1968) | Paper (Conway's law) | 2026-12-12 |
| Team Topologies, [Key concepts](https://teamtopologies.com/key-concepts) | Practitioner reference (team types, interaction modes) | 2026-12-12 |
| DORA, [DORA's software delivery performance metrics](https://dora.dev/guides/dora-metrics/) | Research program guide (five metrics) | 2026-12-12 |
| Chris Richardson, [Pattern: Transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html) | Pattern catalog | 2026-12-12 |
| Debezium, [Reference documentation](https://debezium.io/documentation/reference/stable/index.html) | Official documentation (open-source CDC) | 2026-12-12 |
| Git, [git-log documentation](https://git-scm.com/docs/git-log) | Official documentation (history extraction for change coupling) | 2026-12-12 |
| PCI Security Standards Council, [Document library](https://www.pcisecuritystandards.org/document_library/) | Standard publisher (PCI DSS v4.0.1) | 2026-12-12 |

## Review notes

- Template H2s in order, then Related topics, References, Review notes. Seven Mermaid figures:
  roadmap, context, containers before, containers after, search happy path, stale-projection
  failure path, payments data-ownership migration. Team topology is a table, not a figure. Check
  Figures 3 and 4 (stacked subgraphs) at phone width.
- All numbers are Dunmarrow assumptions DM-1 to DM-14 or inline (20-minute supplier hold, 60% read
  IOPS, RPO/RTO, 40-minute stall, rollout thresholds). Coupling percentages (DM-13) are illustrative
  outputs, not data from any real codebase. Recheck: 29/69/208/312 searches/s, 749 supplier
  calls/s, 0.28/0.83/1.25 bookings/s, 576 vCPU, 72 versus 22 + 101 instances, 2,304 versus 1,512 GB,
  720 versus 624 CU, 240 versus 216 CU, 17,520 versus 21,900 CU, 468 engineer-months.
- Checks on 2026-12-12: dora.dev metrics guide lists five metrics (change lead time, deployment
  frequency, failed deployment recovery time, change fail rate, deployment rework rate); PCI SSC
  document library lists PCI DSS v4.0.1 as current. PCI scope statements are left to the QSA.
- Covered in depth: staging and exit criteria, change coupling, schema ownership in one database,
  extraction criteria, data-ownership migration with dual-run. Defined only: event storming, DDD
  context mapping, hosted payment fields. Payment saga details are left to case study 05.
- Links to case study 03 and 05 resolve; the content validator checks them.
