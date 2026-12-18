---
title: Other industries
description: "Reference sketches for telecom, education, gaming, social media, travel, insurance, government, smart cities, energy, geospatial, research computing, and security platforms."
domain: "Industry-specific solution architecture"
level: Intermediate
status: Draft
estimated_time: "75-90 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D26-T08
prerequisites:
  - Functional vs non-functional requirements
  - Integration architecture
  - Transactions, sagas, and delivery guarantees
  - Capacity estimation
tags:
  - industry-architectures
  - reference-architectures
  - reservations
  - critical-infrastructure
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Other industries

> Twelve industries, one toolbox. A telecom operator, a game studio, an insurer, and a grid operator
> all use queues, caches, ledgers, and identity providers. What differs is which non-functional
> requirement is allowed to win, which external system owns the truth, and which failure ends up in
> the news. This page gives each industry a short reference sketch and names the one problem that
> makes it hard.

!!! abstract "Page facts"
    **Level:** Intermediate (industry vocabulary and NFRs are Level 1; mapping generic patterns onto an
    industry and sizing a hold is Level 2; spotting the industry's hard problem and choosing the
    consistency, isolation, and ownership model is Level 3) · **Status:** Draft · **Time:** 75-90
    minutes · **Last verified:** 2026-12-12

## Learning objectives

After this page you should be able to:

- State the defining NFRs and core capabilities of twelve industries in a sentence or two each.
- Sketch a container-level reference shape for an industry from its capabilities and integrations.
- Name the hard problem unique to each industry and the generic pattern that addresses it.
- Apply the reservation hold across four industries, size it with Little's Law, and find the pages
  and case studies that work these problems out in depth.

## Prerequisites

- [Functional vs non-functional requirements](../architecture-fundamentals/functional-vs-non-functional-requirements.md)
  — every sketch starts from NFRs.
- [Integration architecture](../application-and-api-architecture/integration-architecture.md) — most
  industries are defined by the external systems they must integrate with.
- [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md)
  — holds, confirmations, and compensation.
- [Capacity estimation](../performance-and-scalability/capacity-estimation.md) — Little's Law and
  peak factors.

## The problem this solves

Architects change industries more often than technologies. In a new domain the vocabulary and
regulator are unfamiliar, and the obvious generic design (a cache here, eventual consistency there)
can be wrong for reasons insiders take for granted: a billing record, a policy version, or a grid
command each carries obligations no generic checklist mentions. A short map per industry (what must
not fail, core capabilities, who owns the truth, the hard problem) turns weeks of discovery into good
questions for the first workshop.

## What it is

An **industry reference sketch** here is a compact, generic description of one industry's typical
solution: NFRs, core capabilities, standard integrations, a small container diagram (for seven of the
twelve), the hard problem, and links to pages that treat the patterns in depth. Deeper pages exist for [e-commerce](e-commerce.md), [banking and finance](banking-and-finance.md),
[healthcare](healthcare.md), [media and streaming](media-and-streaming.md),
[IoT and industrial](iot-and-industrial.md), [logistics and supply chain](logistics-and-supply-chain.md),
and [enterprise applications](enterprise-applications.md).

| Industry | NFR that usually wins | Owner of truth outside your system | Hard problem in one phrase |
|---|---|---|---|
| Telecom | Availability and real-time charging | Network functions and the billing system | Order-to-activate across network and IT |
| Education | Peak capacity and accessibility | Student information system | Exam integrity under synchronized load |
| Gaming | Low, stable latency | The authoritative game server | Authoritative real-time state versus cheating |
| Social media | Read scale and feed latency | Social graph and moderation decisions | Fan-out with extreme skew |
| Travel and booking | Correctness of bookings at high look-to-book | Supplier inventory systems | Cached availability versus someone else's inventory |
| Insurance | Auditability over decades | Policy administration system | Product rules that change over a policy's life |
| Government | Inclusion and identity assurance | Registers held by each agency | Proofing identity without excluding people |
| Smart cities | Privacy in public space, interoperability | Many vendors' device platforms | Movement data that re-identifies people |
| Energy and utilities | Safety and reliability of OT | Control systems (SCADA) and meters | IT/OT convergence without exposing control |
| Geospatial | Spatial query and tile performance | Survey and imagery providers | Spatial skew and coordinate correctness |
| Research computing | Throughput and reproducibility | Shared clusters and data archives | Data gravity and reproducible results |
| Cybersecurity platforms | Ingest scale and tamper evidence | The monitored estate | Staying up and affordable during the incident |

## Mental model

Think of a **construction firm** that builds a school, a stadium, a power substation, and a research
lab. The materials (concrete, steel, cabling) and the trades are the same; the **building codes**
differ (fire exits for crowds, blast walls for substations, clean rooms for labs), and so do the
**inspectors**. An experienced builder asks for the code and the inspector before choosing materials.

**Where the analogy breaks:** an industry's "code" is not in one book but spread across regulation,
partner contracts, legacy systems, and unwritten expectations, and these systems change while in use.

## Key terms

| Term | Meaning on this page |
|---|---|
| OSS / BSS | Operations support systems (network inventory, provisioning, assurance) / business support systems (catalog, ordering, charging, billing) in telecom |
| Online charging | Deciding in real time whether a session may continue, based on balance or allowance |
| Authoritative server | A game server whose state is the truth; clients send inputs and render predictions |
| Fan-out on write / read | Pushing a new post into each follower's timeline / assembling timelines at read time |
| Look-to-book ratio | Searches per completed booking in travel; high ratios push availability into caches |
| Reservation hold | A temporary, expiring claim on a scarce unit (seat, room, slot, capacity) before confirmation |
| Policy administration system (PAS) | The insurance system of record for products, policies, endorsements, and renewals |
| Bitemporal data | Data that records both when a fact was true in the world and when the system learned it |
| AMI / MDM | Advanced metering infrastructure / meter data management in utilities |
| OT | Operational technology: systems that monitor and control physical processes |

## How it works

Each sketch below follows the same order: **NFRs**, **capabilities**, **sketch** (a diagram for seven
industries), **hard problem**, and **apply** (links to pages that work the pattern out).

### Telecom

- **NFRs:** very high availability for network functions and emergency calling; online charging within
  tight latency; very high usage-record volumes; lawful intercept and data-retention duties set by
  national law (confirm with counsel).
- **Capabilities:** OSS (inventory, provisioning, service assurance, orchestration), BSS (product
  catalog, order management, charging, billing, CRM), cloud-native network functions specified by
  3GPP, and partner APIs (TM Forum publishes widely used Open API specifications).

```mermaid
flowchart TB
    SUB["Subscribers and devices"] --> NF["Network functions<br/>(radio, core)"]
    NF --> CHG["Online charging<br/>balance decisions"]
    NF --> MED["Mediation of<br/>usage records"]
    MED --> BILL["Rating and billing<br/>(BSS)"]
    ORD["Order management<br/>(BSS)"] --> ORCH["Service orchestration<br/>(OSS)"]
    ORCH --> NF
```

*Figure 1. Telecom: orders flow down through orchestration to network functions; usage flows up
through charging and mediation to billing.*

- **Hard problem:** **order-to-activate.** One customer order ("add a line with a new plan") becomes a
  long-running workflow across catalog, inventory, network provisioning, charging, and billing, with
  partial failures. It needs an orchestrator with compensation and a reconciliation job, not a chain of
  synchronous calls. Charging adds money correctness under real-time latency.
- **Apply:** [sagas](../distributed-systems/transactions-sagas-and-delivery-guarantees.md);
  [event streaming](../messaging-and-streaming/event-streaming-and-log-based-architecture.md);
  [case study 17](../end-to-end-case-studies/cs-17-customer-support-assistant-with-human-handoff.md)
  (a mobile operator's assistant changing plans only through approved actions).

### Education

- **NFRs:** sharp seasonal peaks (enrollment, results day, exam weeks); accessibility (WCAG 2.2 is the
  current W3C Recommendation); student-record privacy under laws that differ by country (confirm with
  counsel); tight budgets.
- **Capabilities:** student information system (SIS) as record of enrollment and grades, learning
  management system (LMS), content and assessment, federation of identities across institutions, tool
  integration with LTI (1EdTech), and learning analytics.
- **Hard problem:** **exam integrity under synchronized load.** Thousands start a timed exam in the same
  minute; answers must never be lost, a crash mid-exam is an academic incident, and the clock must be
  fair. Use autosave with idempotent submits, server-side timing with recorded extensions, capacity
  tested at the start-of-exam spike, and an incident policy agreed with the institution.
- **Apply:** [case study 1](../end-to-end-case-studies/cs-01-highly-available-three-tier-web-application.md)
  (a course site that failed in exam week);
  [case study 3](../end-to-end-case-studies/cs-03-multi-tenant-saas-platform-with-tenant-isolation.md)
  (multi-tenant SaaS isolation); [Capacity estimation](../performance-and-scalability/capacity-estimation.md).

### Gaming

- **NFRs:** low and, above all, stable latency (jitter is felt); servers placed near players; launch-day
  bursts; cheat resistance; frequent content releases; integrity of the in-game economy.
- **Capabilities:** accounts and identity, matchmaking, session-based authoritative game servers running
  a fixed tick loop, player state and inventory, leaderboards, telemetry, and live configuration.

```mermaid
flowchart TB
    PL["Players"] --> MM["Matchmaking<br/>(skill, region, latency)"]
    MM --> ALLOC["Fleet allocator<br/>per region"]
    ALLOC --> GS["Authoritative game server<br/>(tick loop, one match)"]
    PL <-->|"inputs and state updates"| GS
    GS --> INV["Inventory and economy<br/>ledger"]
    GS --> TEL["Telemetry and<br/>anti-cheat signals"]
```

*Figure 2. Gaming: matchmaking places a match on a regional server, which owns match state; durable
items go to a ledger, not to client claims.*

- **Hard problem:** **authoritative state at low latency.** Trusting the client invites cheating;
  trusting only the server adds round-trip delay, so clients predict and the server corrects. Durable
  items need ledger-style, idempotent writes, or a retried trade duplicates a rare item.
- **Apply:** [Caching architecture](../databases-and-storage/caching-architecture.md);
  [Rate limiter exercise](../system-design-exercises/rate-limiter.md);
  [Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md);
  the ledger discussion in [banking and finance](banking-and-finance.md);
  [real-time systems](../emerging-architectures/real-time-systems.md).

### Social media

- **NFRs:** reads far outnumber writes; feed latency; global availability; eventual consistency is
  acceptable for counts and feeds but not for privacy settings, blocks, or takedowns; trust-and-safety
  duties (for example the EU Digital Services Act for platforms in scope; confirm with counsel).
- **Capabilities:** social graph, posting, feed assembly and ranking, notifications, media pipeline and
  CDN, search, moderation (automated and human), and advertising.

```mermaid
flowchart TB
    W["New post"] --> PS["Post service<br/>(store, event)"]
    PS --> FO["Fan-out workers:<br/>push to followers' timelines"]
    PS --> MOD["Moderation pipeline<br/>(classify, queue, act)"]
    FO --> TL["Timeline cache<br/>per user"]
    R["Reader"] --> FD["Feed service: merge cached timeline<br/>+ pull from high-follower accounts"]
    TL --> FD
    FD --> PF["Filter at read:<br/>blocks, takedowns, privacy"]
```

*Figure 3. Social media: hybrid fan-out, with visibility rules re-checked at read time so a block or
takedown applies to already cached timelines.*

- **Hard problem:** **fan-out with extreme skew.** Pushing one post from an account with millions of
  followers costs millions of writes; pulling for every reader is slow. The usual answer is hybrid:
  push for ordinary accounts, pull for high-follower accounts, merge at read. Visibility (block,
  delete, takedown) must win over caches, so it is enforced at read time.
- **Apply:** social feed in [Application design exercises](../system-design-exercises/application-design-exercises.md);
  [Recommendation engine](../system-design-exercises/recommendation-engine.md);
  [case study 6](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md);
  [media and streaming](media-and-streaming.md).

### Travel and booking

- **NFRs:** a high look-to-book ratio, so availability is cached and can be stale; bookings must be
  correct against inventory that suppliers own; multi-part trips (flight, hotel, car, payment);
  disruption handling at scale (weather, strikes).
- **Capabilities:** search and shopping, pricing, hold and booking, payment, ticketing or fulfilment,
  servicing (changes, refunds), disruption rebooking, loyalty; integration with distribution systems
  and airline offer and order APIs such as IATA's NDC standard.

```mermaid
flowchart TB
    CH["Web, app, agencies"] --> SRCH["Search and pricing<br/>(cached availability)"]
    SRCH --> BK["Booking service:<br/>hold, confirm, cancel"]
    BK --> SUP["Supplier inventory<br/>(airline, hotel systems)"]
    BK --> PAY["Payment<br/>(authorize, capture)"]
    BK --> FUL["Ticketing and<br/>servicing"]
```

*Figure 4. Travel: the cache answers searches; only the booking service talks to supplier inventory,
which remains the owner of truth.*

- **Hard problem:** **cached availability against someone else's inventory.** The search result is a
  guess; the supplier's hold is the fact, with its own expiry. A trip of several parts is a saga:
  hold each part, take payment, confirm each part, and compensate (release or cancel) on failure.
- **Apply:** the worked example below;
  [case study 2](../end-to-end-case-studies/cs-02-monolith-to-modular-monolith-and-microservices.md)
  (a travel-booking platform);
  [case study 5](../end-to-end-case-studies/cs-05-payment-and-order-saga-with-idempotency.md);
  [Caching architecture](../databases-and-storage/caching-architecture.md).

### Insurance

- **NFRs:** auditability of pricing and decisions; records kept for decades (claims can arrive long
  after a policy ends; retention per counsel); heavy batch cycles (renewals, regulatory reporting);
  documents everywhere; fairness and explainability of automated decisions.
- **Capabilities:** product definition, rating and quoting, underwriting, policy administration (PAS),
  billing, claims (first notice of loss, assessment, payment), fraud detection, reinsurance, and
  actuarial analytics; ACORD publishes industry data standards.

```mermaid
flowchart TB
    CH["Brokers, web, partners"] --> QR["Quote and rating<br/>(versioned rules)"]
    QR --> UW["Underwriting"]
    UW --> PAS["Policy administration<br/>(bitemporal history)"]
    PAS --> CL["Claims"]
    CL --> FR["Fraud scoring"]
    PAS --> DW["Actuarial and<br/>regulatory reporting"]
```

*Figure 5. Insurance: every step reads product rules as they were on the relevant date, from a PAS
that keeps full history.*

- **Hard problem:** **rules that change over a policy's life.** A claim filed today against a policy
  sold years ago is assessed under the product version, endorsements, and rates in force at the loss
  date, possibly corrected later. That needs **bitemporal** policy data and versioned rules, and makes
  replacing a legacy PAS a long, migration-heavy program.
- **Apply:** [case study 8](../end-to-end-case-studies/cs-08-multi-account-landing-zone-and-hub-and-spoke-network.md)
  (an insurer's landing zone);
  [case study 18](../end-to-end-case-studies/cs-18-multi-model-ai-gateway.md) (Veridane Insurance's AI
  gateway); [case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md)
  (fraud scoring pattern); [Legacy modernization](../enterprise-architecture/legacy-modernization-and-migration.md).

### Government

- **NFRs:** accessibility and inclusion (assisted and offline channels as well as digital); identity
  assurance appropriate to the service; data residency and sovereignty; transparency and audit;
  procurement and accreditation constraints; deadline peaks (tax returns, benefit renewals).
- **Capabilities:** citizen identity and proofing, case management, payments and benefits, registers
  and records, inter-agency data exchange (often under a "tell us once" or once-only principle),
  notifications, and open data.
- **Hard problem:** **identity proofing without exclusion.** Strong proofing reduces fraud but locks out
  people without documents or devices; the design needs several proofing routes, assisted channels,
  and delegated access for carers, each with its own risk controls. Cross-agency sharing needs a legal
  basis per exchange (confirm with counsel).
- **Apply:** [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)
  (including FedRAMP); [Hybrid and multi-cloud architecture](../enterprise-architecture/hybrid-and-multi-cloud-architecture.md);
  [Zero trust enterprise exercise](../system-design-exercises/zero-trust-enterprise.md).

### Smart cities

- **NFRs:** devices from many vendors with long lifetimes; privacy in public space; open data
  obligations; several owners (city departments, operators, utilities); resilience of public services.
- **Capabilities:** sensor and camera ingestion, a context data platform (ETSI's NGSI-LD is one
  standard API for context information), mobility, parking, lighting, environmental monitoring,
  digital twins for planning, and open data portals.
- **Hard problem:** **movement data re-identifies people.** A handful of trip end points can single out
  a person, so raw trips stay with the operator, and the city receives aggregates with minimum group
  sizes and coarse time and space. Lock-in across twenty-year assets is the second problem: insist on
  open APIs and data export in contracts.
- **Apply:** [case study 12](../end-to-end-case-studies/cs-12-data-lakehouse-with-batch-and-streaming-ingestion.md)
  (Corvina Mobility's monthly city reports from scooter trips); [IoT and industrial](iot-and-industrial.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md).

### Energy and utilities

- **NFRs:** safety and reliability of operational technology; strict IT/OT segmentation; critical
  infrastructure regulation (for example NIS2 in the EU; confirm scope with counsel); large interval
  meter data volumes; accurate regulated billing; assets that last decades.
- **Capabilities:** SCADA and distribution or energy management systems (OT), smart metering (AMI head
  end and MDM), customer information and billing, outage management, field workforce, distributed
  energy and demand response (OpenADR is one standard), market and trading, and asset management.

```mermaid
flowchart TB
    subgraph OT["OT zones (IEC 62443 zones and conduits)"]
        SC["SCADA / ADMS"] ~~~ RTU["Substations and<br/>field devices"]
    end
    subgraph IT["IT zones"]
        MDM["Meter data management"] ~~~ CIS["Customer information<br/>and billing"] ~~~ OMS["Outage management"]
    end
    MTR["Smart meters"] --> HE["AMI head end"]
    HE --> MDM
    MDM --> CIS
    SC -->|"one-way, brokered data"| DMZ["Industrial DMZ"]
    DMZ --> OMS
```

*Figure 6. Utilities: OT and IT are separate zones; data leaves OT through a brokered DMZ, and nothing
in IT can issue control commands directly.*

- **Hard problem:** **IT/OT convergence without exposing control.** Analytics and outage management
  want OT data in near real time, but a path from IT to control systems is a safety risk. The answer is
  zones and conduits (IEC 62443), one-way or brokered flows out of OT, separate identities, and
  monitoring designed for both sides.
- **Apply:** [case study 7](../end-to-end-case-studies/cs-07-centralized-logging-and-security-monitoring.md)
  (Wexmoor Utilities' security monitoring); [IoT and industrial](iot-and-industrial.md);
  [Network security architecture](../security-architecture/network-security-architecture.md).

### Geospatial

- **NFRs:** fast spatial queries (within a box, nearest, along a route); very large raster and vector
  data; correct coordinate handling; map tiles delivered at scale; freshness for moving objects.
- **Capabilities:** ingestion of surveys, imagery, and GPS tracks; a spatial database with spatial
  indexes; tile generation and CDN delivery; geocoding and routing; standard APIs such as OGC API -
  Features and the GeoJSON format (RFC 7946, which fixes WGS 84 coordinates in longitude, latitude
  order).
- **Hard problem:** **spatial skew and coordinate correctness.** Data is dense in cities and sparse
  elsewhere, so partitioning by fixed grid creates hot partitions; adaptive cells or space-filling
  curves help. Swapped latitude and longitude, or mixed coordinate reference systems (CRSs), produce silently wrong maps; validate
  CRS at ingestion.
- **Apply:** [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md);
  [logistics and supply chain](logistics-and-supply-chain.md) (live location);
  [case study 12](../end-to-end-case-studies/cs-12-data-lakehouse-with-batch-and-streaming-ingestion.md).

### Scientific and research computing

- **NFRs:** throughput over latency; reproducibility; very large datasets; fair sharing of scarce
  compute (CPU and GPU); long-term preservation; collaboration across institutions; grant-bounded cost.
- **Capabilities:** HPC clusters with a batch scheduler (Slurm is a widely used open-source one),
  parallel file systems, workflow managers, data transfer and cataloguing, notebooks, provenance
  capture, GPU pools, and cloud bursting; data stewardship guided by the FAIR principles (findable,
  accessible, interoperable, reusable).
- **Hard problem:** **data gravity and reproducibility.** Moving petabytes is slow and costly, so bring
  compute to the data; and a result must be re-runnable years later, so record code versions, container
  images, parameters, input data versions, and random seeds with every output.
- **Apply:** [GPU infrastructure and distributed training](../ai-infrastructure-and-llmops/gpu-infrastructure-and-distributed-training.md);
  [Job scheduler exercise](../system-design-exercises/job-scheduler.md);
  [Storage architecture](../databases-and-storage/storage-architecture.md);
  [case study 21](../end-to-end-case-studies/cs-21-multi-agent-research-workflow.md).

### Cybersecurity platforms

- **NFRs:** ingest very high and spiky event volumes (they spike during incidents); detection latency;
  tamper-evident storage; long retention; tenant isolation for managed providers; the platform is
  itself a prime target.
- **Capabilities:** collection agents and log forwarders, normalization to a common schema (OCSF is one
  open schema), enrichment, streaming detection, hot and cold storage, search, case management,
  automated response (SOAR), and threat-intelligence exchange (STIX 2.1 and TAXII, OASIS standards).

```mermaid
flowchart TB
    SRC["Endpoints, cloud logs,<br/>network, identity"] --> COL["Collectors and<br/>forwarders"]
    COL --> NORM["Normalize and enrich<br/>(common schema, intel)"]
    NORM --> DET["Streaming detection"]
    NORM --> STO["Hot search tier +<br/>immutable cold archive"]
    DET --> CASE["Cases and<br/>response playbooks"]
    TI["Threat intelligence<br/>(STIX/TAXII)"] --> NORM
```

*Figure 7. Security platforms: detection runs on the stream; storage is tiered so retention is
affordable and the archive cannot be altered by the monitored estate.*

- **Hard problem:** **staying up and affordable during the incident.** Volume peaks exactly when the
  platform matters most, and retention costs grow with every source. Tier storage, filter at the edge
  with care, keep the platform's identity and control plane independent of the monitored estate, and
  test ingestion at incident-level rates.
- **Apply:** [Security operations](../security-architecture/security-operations.md);
  [case study 7](../end-to-end-case-studies/cs-07-centralized-logging-and-security-monitoring.md);
  [Real-time analytics exercise](../system-design-exercises/real-time-analytics.md).

## Worked example: one reservation hold, four industries

A **reservation hold** is the same pattern in many industries: claim a scarce unit for a limited time,
let the customer confirm (usually by paying or accepting), and release it automatically if they do
not. The comparison shows what changes.

| Aspect | Travel (seat or room) | Event ticketing | Healthcare appointment | Cloud capacity |
|---|---|---|---|---|
| Unit held | Seat on a flight, room-night | Specific seat or general-admission slot | Clinician time slot | Instances of a type in a zone |
| Owner of truth | Supplier's inventory system | Your seat ledger | Scheduling module of the EHR | Provider's capacity system |
| Contention | Moderate, rising before departure | Extreme at on-sale | Low, but some slots scarce | Low, except scarce accelerators |
| Typical hold length | Minutes, set by the supplier | Minutes (8 in case study 10) | Minutes while a patient confirms | Hours to indefinite, often billed |
| Overbooking | Sometimes deliberate, by supplier policy | Never for assigned seats | Policy-driven for no-show-prone clinics | Provider-defined |
| Expiry action | Release at supplier; your copy must follow | Return seat to sale | Release slot; notify waiting list | Release capacity, stop billing |
| Hard part | Your hold and the supplier's expire separately | Double-sell under failover | Clinical priority over first-come | Holding costs money while unused |

**Sizing with Little's Law.** The number of holds open at once is `L = λ × W` (arrival rate times hold
duration), an upper bound when every hold runs to expiry:

- **Ticketing** (case study 10 facts): 1,000 holds/s at on-sale, 8-minute holds:
  `1,000 × 480 s = 480,000` holds open at most, which sizes the ledger's hold table and expiry sweep.
- **Travel** (assumptions OI-1: 20 holds/s at a booking site's peak; OI-2: 15-minute supplier holds):
  `20 × 900 s = 18,000` open holds, each mirrored at a supplier with its own clock.
- **Healthcare appointments** (assumptions OI-3: 5 holds/s across a regional network's app; OI-4:
  5-minute holds): `5 × 300 s = 1,500` open holds, small enough for one database table.
- **Cloud capacity** (assumption OI-5: 2 reservations/hour, held a median 72 hours): about
  `2 × 72 = 144` open reservations; the issue is not volume but the cost of capacity held unused.

**Figure 8 — The generic hold lifecycle with a fenced confirm.**

```mermaid
sequenceDiagram
    participant C as Customer channel
    participant B as Booking service
    participant L as Inventory ledger
    participant P as Payment
    C->>B: hold unit U
    B->>L: conditional write U free to held, hold id H, expires T
    L-->>B: ok, hold H
    B-->>C: held until T
    C->>B: confirm H with payment
    B->>P: authorize
    P-->>B: authorized
    B->>L: conditional write U held by H to sold
    alt hold H still current
        L-->>B: sold
        B-->>C: confirmed
    else H expired or replaced
        L-->>B: rejected
        B->>P: void authorization
        B-->>C: hold expired, offer alternatives
    end
```

*Figure 8. Both writes are conditional: the hold only on a free unit, the confirmation only if hold H
is still the current one. A late payment is voided rather than selling the unit twice.*

**Decisions that differ by industry:**

1. **Where the clock lives.** In ticketing it is your ledger; in travel the supplier's clock decides,
   so set your hold shorter than the supplier's and confirm with the supplier before charging.
2. **Overbooking** is a business policy implemented as a capacity number, never a side effect of races.
3. **Priority.** Healthcare slots may be released to a waiting list ordered by clinical priority set by
   clinicians, not by arrival time; the hold mechanism is the same.
4. **Cost of holding.** Cloud capacity reservations cost money while held, so expiry is also a FinOps
   control ([Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Real-world architecture example

A common shape recurs: **channels** behind an **API gateway**; **domain services** around a **system
of record** often packaged or owned by someone else (BSS, PAS, SIS, supplier inventory, SCADA);
**anti-corruption adapters**; an **event stream** for notifications, analytics, and audit; a governed
**data platform**; and shared **identity, observability, and security monitoring**. Industries add
overlays (an OT zone, bitemporal storage, a regional game-server fleet, a moderation pipeline, tiered
immutable storage). Write the overlay down first: which NFR wins, who owns the truth, who sets rules.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Single-writer ledger for scarce units | Assigned seats, slots, or items that must never be double-sold | Units are fungible and overbooking is allowed by policy |
| Cached availability for search | High look-to-book ratios; supplier APIs are slow or rate-limited | The cache is used to confirm, not just to search |
| Hybrid fan-out | Skewed follower counts; read latency matters | Small, even graphs where pull is cheap enough |
| Bitemporal records | Decisions must be replayed as of a past date (insurance, government) | Short-lived records with no retroactive corrections |
| One-way data flow out of a protected zone | Safety-critical control systems (OT) | Data must flow both ways; then broker and authorize every command |
| Bring compute to data | Petabyte-scale datasets; egress costs | Small data shared widely |
| Tiered, immutable security storage | Long retention, evidence needs, attacker-resistant logs | Short-lived debug logs |

## Failure modes and anti-patterns

- **Confirming from a cache.** Detect: oversold units. Prevent: confirm against the owner of truth.
- **Holds that never expire.** Detect: stuck "held" inventory. Prevent: expiry, a sweeper, age alerts.
- **Synchronous OSS/BSS chains.** Detect: partial activations. Prevent: orchestration with compensation.
- **Overwriting history.** Detect: an old premium cannot be explained. Prevent: bitemporal records.
- **IT reaching into OT.** Detect: inbound flows to control zones. Prevent: zones, conduits, brokers.
- **"Anonymous" trip data.** Detect: small groups in aggregates. Prevent: minimum group sizes.
- **Security platform in the attacker's blast radius.** Detect: its admins in the monitored directory.
  Prevent: separate identity and control plane, immutable archive.

## Security considerations

- **Identity:** customer and workforce identity are separate; government and healthcare need assurance
  levels and delegation ([Identity and access management](../security-architecture/identity-and-access-management.md)).
- **Fraud and abuse** shape telecom (subscription fraud), gaming (cheats, item duplication), social
  media (bots), insurance (claims fraud), and booking (bots hoarding holds: rate-limit holds per identity).
- **Critical infrastructure:** telecom and energy face sector rules and state-level threats; segment,
  monitor, and rehearse recovery ([Security operations](../security-architecture/security-operations.md)).
- **Privacy:** location (smart cities, geospatial), minors' data (education, gaming), and special
  categories (health, government) need minimization and legal review (confirm with counsel).

## Performance, reliability, and cost

- **Performance:** budget the one latency that matters most first (gaming ticks, charging decisions,
  on-sale hold writes, an exam's first page).
- **Reliability:** synchronized peaks (exams, on-sales, deadlines, launches, incidents) dominate
  capacity; rehearse them ([Reliability engineering](../reliability-and-disaster-recovery/reliability-engineering.md)).
- **Cost:** retention, egress, and idle reservations are the usual surprises
  ([Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: seat holds with expiry across two booking channels

This standard-library simulation runs 120 hold attempts over 10 minutes against 20 seats from two
channels: a web channel that reads the ledger directly, and a partner channel that sees availability
refreshed every 30 seconds. Holds last 120 s (web) or 300 s (partner); 60% of holders try to pay after
20-400 s (assumptions). It compares check-then-act on stale views with conditional writes plus a
fenced confirmation. Run `python3 seat_hold.py`.

```python
import random

SEATS = 20
TTL = {"web": 120, "partner": 300}   # hold lifetime in seconds per channel (assumption)
SNAPSHOT_EVERY = 30                  # partner channel sees availability refreshed every 30 s

def simulate(safe, seed=7):
    rnd = random.Random(seed)
    ledger = {s: {"state": "free", "hold": None, "until": 0} for s in range(SEATS)}
    snapshot, snap_at = {s: "free" for s in range(SEATS)}, 0
    events, sold_to, stats = [], {}, dict(held=0, rejected=0, expired=0, sold=0, late=0, double=0)
    for i in range(120):             # 120 hold attempts over 10 minutes, two channels
        events.append((rnd.uniform(0, 600), "hold", i, rnd.choice(["web", "partner"])))
    events.sort()
    hid = 0                          # hold ids double as fencing tokens
    while events:
        t, kind, ref, chan = events.pop(0)
        for s, row in ledger.items():  # lazy expiry before every action
            if row["state"] == "held" and row["until"] <= t:
                row.update(state="free", hold=None)
                stats["expired"] += 1
        if t - snap_at >= SNAPSHOT_EVERY:
            snapshot, snap_at = {s: r["state"] for s, r in ledger.items()}, t
        if kind == "hold":
            view = {s: r["state"] for s, r in ledger.items()} if chan == "web" else snapshot
            free = [s for s, st in view.items() if st == "free"]
            if not free:
                stats["rejected"] += 1
                continue
            seat = rnd.choice(free)
            if safe and ledger[seat]["state"] != "free":    # conditional write on the ledger
                stats["rejected"] += 1
                continue
            hid += 1
            ledger[seat].update(state="held", hold=hid, until=t + TTL[chan])
            stats["held"] += 1
            if rnd.random() < 0.6:                          # 60% try to pay (assumption)
                events.append((t + rnd.uniform(20, 400), "confirm", (seat, hid), chan))
                events.sort()
        else:
            seat, h = ref
            if safe and ledger[seat]["hold"] != h:          # hold expired or replaced: fence it
                stats["late"] += 1
                continue
            if seat in sold_to:
                stats["double"] += 1
            sold_to[seat] = h
            ledger[seat].update(state="sold", hold=h)
            stats["sold"] += 1
    return stats

for safe in (False, True):
    label = "conditional writes + fenced confirm" if safe else "check-then-act on stale views"
    print(f"{label:38}", simulate(safe))
```

Output, as run for this page (Python 3.14.7):

```text
check-then-act on stale views          {'held': 67, 'rejected': 53, 'expired': 18, 'sold': 41, 'late': 0, 'double': 21}
conditional writes + fenced confirm    {'held': 53, 'rejected': 67, 'expired': 36, 'sold': 17, 'late': 17, 'double': 0}
```

How to read it: check-then-act records 41 "sales" of 20 seats, 21 of them on seats already sold. With
conditional writes and a fenced confirm nothing is double-sold; 17 late payers are refused (void their
authorizations) and 3 seats stay unsold. Try next: set the partner TTL to 60 s; refresh the partner
snapshot every 5 s (is the unsafe mode now safe?); add a per-channel seat quota.

??? question "Hint: why does a fresher snapshot not fix the unsafe mode?"
    Staleness only makes collisions more frequent. Even with a perfect view, two requests can read the
    same free seat before either writes, and a late confirmation can still overwrite a newer hold. Only
    the conditional write and the hold-id fence close those races.

## Knowledge check

1. Name the NFR that usually wins in telecom, gaming, and insurance, and one capability unique to each.
2. Why is order-to-activate in telecom a saga rather than a chain of synchronous calls?
3. What does hybrid fan-out do, and why must blocks be enforced at read time?
4. In travel, why should your hold be shorter than the supplier's, and what does the cache never do?
5. What is bitemporal data, and why does insurance need it?
6. Give two controls that keep IT from reaching into OT in a utility.
7. Using Little's Law, how many holds can be open at once at 1,000 holds/s with 8-minute holds?
8. In the mini-lab, which two mechanisms remove double sales, and what does each prevent?

??? success "Answer"
    1. Telecom: availability and real-time charging (OSS/BSS). Gaming: stable low latency
       (authoritative tick servers). Insurance: auditability over decades (PAS with history).
    2. It spans many systems and takes minutes to days, with partial failures; an orchestrator with
       idempotent steps, compensation, and reconciliation can recover, synchronous chains cannot.
    3. Push for ordinary accounts, pull for high-follower accounts at read time. Cached timelines may
       hold posts a reader must no longer see, so visibility is re-checked at read.
    4. So you never take payment on a unit the supplier has released. The cache only serves search.
    5. Data recording when a fact was true and when it was recorded; claims are assessed under rules
       in force at the loss date, even after later corrections.
    6. Zones and conduits with brokered, one-way flows out of OT; separate identities and no direct
       command path from IT.
    7. `1,000 × 480 s = 480,000` holds at most.
    8. The conditional write (a hold succeeds only on a free seat) prevents two live holds on one seat;
       the hold-id fence (a confirmation succeeds only for the current hold) prevents a late payment
       from selling a seat that was released and re-held.

## Architecture discussion questions

1. A partner can receive availability only every 30 seconds. Design its integration so it never
   oversells, and say what the partner's customers will experience.
2. A city asks your mobility company for raw trip data to plan bike lanes. What would you offer
   instead, and how would you show that it meets the city's planning need?
3. An insurer wants to move rating to an event-driven microservice while the legacy PAS stays the
   system of record for five more years. Where would you put the anti-corruption layer, and how would
   you keep rates reproducible as of any past date?

## Summary

Industries share building blocks but disagree about which NFR wins and who owns the truth: telecom
orchestrates order-to-activate and charges in real time; education survives exam peaks; gaming keeps
authoritative low-latency state; social media fans out under skew and enforces visibility at read
time; travel books against suppliers' inventory; insurance keeps bitemporal history; government proves
identity without exclusion; smart cities aggregate movement data; utilities separate IT from OT;
geospatial fights skew and CRS errors; research computing brings compute to data; security platforms
stay up during the incident. The reservation hold shows the method: one mechanism, different owner of
truth, clock, and cost of holding.

## Related topics

- **Before:** [Functional vs non-functional requirements](../architecture-fundamentals/functional-vs-non-functional-requirements.md);
  [Integration architecture](../application-and-api-architecture/integration-architecture.md);
  [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md)
- **Alongside:** the other industry pages linked under "What it is";
  [case study 10](../end-to-end-case-studies/cs-10-multi-region-disaster-recovery.md) (seat ledger,
  fenced failover); [Lab 05](../labs/lab-05-race-condition.md) (race conditions)
- **Next:** [real-time systems](../emerging-architectures/real-time-systems.md);
  [search architecture](../emerging-architectures/search-architecture.md);
  [privacy-preserving computing](../emerging-architectures/privacy-preserving-computing.md);
  [cyber resilience for critical infrastructure](../emerging-architectures/cyber-resilience.md).

## References

| Source | Type | Checked |
|---|---|---|
| [3GPP](https://www.3gpp.org/) — 3rd Generation Partnership Project | Standards body (mobile network specifications) | 2026-12-12 |
| [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/) — W3C (Recommendation, 12 December 2024) | Standard | 2026-12-12 |
| [Learning Tools Interoperability (LTI)](https://www.1edtech.org/standards/lti) — 1EdTech | Standard | 2026-12-12 |
| [Regulation (EU) 2022/2065 (Digital Services Act)](https://eur-lex.europa.eu/eli/reg/2022/2065/oj) — EUR-Lex | Regulation | 2026-12-12 |
| [New Distribution Capability (NDC)](https://www.iata.org/en/programs/airline-distribution/retailing/ndc/) — IATA | Industry standard | 2026-12-12 |
| [ACORD standards architecture](https://www.acord.org/standards-architecture) — ACORD | Industry data standards | 2026-12-12 |
| [ISA/IEC 62443 series](https://www.isa.org/standards-and-publications/isa-standards/isa-iec-62443-series-of-standards) — ISA | Standard (industrial automation security) | 2026-12-12 |
| [OpenADR](https://www.openadr.org/) — OpenADR Alliance | Standard (demand response) | 2026-12-12 |
| [OGC API - Features](https://ogcapi.ogc.org/features/) — Open Geospatial Consortium | Standard | 2026-12-12 |
| [RFC 7946: The GeoJSON Format](https://www.rfc-editor.org/rfc/rfc7946) — IETF | Standard | 2026-12-12 |
| M. D. Wilkinson et al., [The FAIR Guiding Principles for scientific data management and stewardship](https://www.nature.com/articles/sdata201618), *Scientific Data* (2016) | Paper | 2026-12-12 |
| [Slurm documentation](https://slurm.schedmd.com/documentation.html) — SchedMD | Official documentation | 2026-12-12 |
| [STIX Version 2.1](https://docs.oasis-open.org/cti/stix/v2.1/stix-v2.1.html) — OASIS | Standard | 2026-12-12 |
| [Open Cybersecurity Schema Framework (OCSF)](https://ocsf.io/) — OCSF project | Open schema | 2026-12-12 |

## Review notes

- Canonical page for D26-T08. Each of the twelve industries gets NFRs, capabilities, a hard problem,
  and links; seven get a container sketch (telecom, gaming, social media, travel, insurance, energy,
  cybersecurity). In depth: the reservation hold across four industries with Little's Law arithmetic
  and a real-run mini-lab. Defined only: industry standards (3GPP, TM Forum Open APIs, LTI, NDC, ACORD,
  NGSI-LD, IEC 62443, OpenADR, OGC API, GeoJSON, FAIR, OCSF, STIX/TAXII) and regulations (DSA, NIS2,
  student-privacy laws) at principle level with "confirm with counsel".
- New assumptions: OI-1 (20 holds/s travel peak), OI-2 (15-minute supplier holds), OI-3 (5 holds/s,
  healthcare app), OI-4 (5-minute appointment holds), OI-5 (2 capacity reservations/hour, median 72 h);
  lab parameters as stated. Ticketing figures (1,000 holds/s, 8 minutes) come from case study 10.
- Checked 2026-12-12: WCAG 2.2 Recommendation of 12 December 2024 (W3C page); RFC 7946 sections 3.1.1
  and 4 (longitude, latitude order; WGS 84); STIX 2.1 OASIS Standard. No versions claimed for OCSF,
  OpenADR, LTI, NDC, ACORD. TM Forum (403) and ETSI pages unreachable by script: named without links.
  Links returned 200 except EUR-Lex (200 earlier, 202 scripted challenge on the final run; kept).
- The mini-lab was run with `.venv/bin/python` (Python 3.14.7); the output shown is real.
