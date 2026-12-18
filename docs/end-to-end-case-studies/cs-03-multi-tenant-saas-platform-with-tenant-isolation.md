---
title: "Case study 03: Multi-tenant SaaS platform with tenant isolation"
description: "Tessaline Software serves 2,000 small tenants and a few enterprises from one scheduling SaaS: pool, bridge, and silo tiers, tenant context to row-level security, noisy-neighbor controls, and cost per tenant."
domain: "End-to-end case studies"
level: "Advanced"
status: Draft
estimated_time: "90-120 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D12-T02
  - D12-T05
  - D06-T03
  - D04-T04
  - D13-T04
  - D17-T01
  - D15-T01
  - D12-T08
prerequisites:
  - Identity and access management
  - Data security and privacy
  - Advanced database architecture
  - Resilience mechanics, timeouts, retries, and backpressure
tags:
  - case-study
  - multi-tenancy
  - tenant-isolation
  - row-level-security
  - noisy-neighbor
  - cost-allocation
---

# Case study 03: Multi-tenant SaaS platform with tenant isolation

> Two thousand small customers want a cheap, always-on product; six large ones want their own
> servers, their own keys, and their data in their own region. Serving both from one code base means
> deciding, layer by layer, what tenants share, how a request carries its tenant from the token to
> the database row, how one tenant is stopped from starving the rest, and how much each tenant
> really costs.

!!! abstract "Case facts"
    **Level:** Advanced · **Time:** 90-120 minutes · **Status:** Draft · **Last verified:** 2026-12-12
    · **Applies:** [identity and access management](../security-architecture/identity-and-access-management.md),
    [data security and privacy](../security-architecture/data-security-and-privacy.md),
    [advanced database architecture](../databases-and-storage/advanced-database-architecture.md),
    [advanced resilience and failure containment](../reliability-and-disaster-recovery/advanced-resilience-and-failure-containment.md),
    [cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)

The case follows the [design method](../system-design-exercises/design-method.md).
[Application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md)
covers the topic in general; this page covers the tenancy decisions only. Tenant isolation for
**AI workloads** (prompts, vector indexes, model quotas) is the subject of
[case study 25](cs-25-production-ai-platform-with-governance.md) and is not repeated here. Every
number is a labelled **Tessaline assumption** (TS-n) or arithmetic from one; CU is a fictional cost
unit.

## Business context and outcome

Tessaline Software (fictional, `tessaline.example`) sells a field-service scheduling product:
dispatchers plan visits, technicians work from a mobile app, end customers book and track
appointments in a portal, and a route optimizer plans each day. It has three customer tiers:

- **Standard:** about 1,950 small firms (plumbers, cleaners, installers), self-service sign-up,
  monthly card billing.
- **Business:** 44 regional firms with SSO, an integration API, and a higher price per tenant.
- **Enterprise:** 6 national utilities and facilities companies, each with thousands of
  technicians, whose contracts require dedicated infrastructure, a customer-managed encryption key,
  data kept in a named region, and an availability commitment.

Today every tenant shares one database and one cluster in one region, isolated only by a
`tenant_id` filter in application code. Two things forced a redesign: a regression that briefly
returned another tenant's technicians in a search (caught in staging, but only by luck), and a
lost enterprise deal that required EU residency and dedicated resources. **The outcome:** one
product and one pipeline that offers pooled, bridged, and siloed tiers; zero cross-tenant exposure,
tested continuously; no tenant able to degrade another; a known cost per tenant; and the ability to
move a tenant between tiers without changing its URLs.

## Stakeholders and users

| Stakeholder | Needs | Decides |
|---|---|---|
| CEO and head of sales | Win enterprise deals without losing the low-cost Standard tier | Tier definitions and prices |
| VP engineering (sponsor) | One code base, one pipeline, no per-customer forks | Architecture, staffing |
| Security and compliance lead | Provable isolation, key control, audit evidence for customers' questionnaires | Isolation controls, test policy |
| Data protection officer | Residency, processor obligations, deletion on exit | Data placement and transfer rules (with counsel) |
| Platform team (7 engineers, assumption) | Automated cells, onboarding, metering | Cell templates, control plane |
| Product teams (scheduling, mobile, optimizer) | Write features once, safely, without thinking about tiers | Feature design within the tenancy rules |
| Tenant administrators | Manage users, SSO, data exports | Their own tenant's settings |

## Functional requirements

1. **FR-1** A Standard tenant signs up and is working within minutes, without staff involvement.
2. **FR-2** Tenant administrators manage users and roles; Business and Enterprise tenants federate
   their own identity provider.
3. **FR-3** Dispatchers schedule visits, technicians update them from the mobile app, end customers
   book in the portal.
4. **FR-4** The optimizer plans every tenant's routes nightly; Enterprise tenants also re-plan
   intraday.
5. **FR-5** Enterprise tenants choose their home region, hold a customer-managed key, and can
   revoke Tessaline's use of it.
6. **FR-6** Tessaline moves a tenant between tiers without changing its URLs, tokens, or
   integrations.
7. **FR-7** Usage and cost are reported per tenant daily.
8. **FR-8** On exit, a tenant exports its data and Tessaline deletes it, with evidence.

## Non-functional requirements (measurable targets)

| ID | Attribute | Target | How measured |
|---|---|---|---|
| NFR-1 | Cross-tenant exposure | **0** reads or writes of another tenant's data | Leak test suite on every build; canary probes every 15 min in every cell |
| NFR-2 | Noisy-neighbor protection | A tenant sending 10× its rate limit raises other tenants' p95 latency by ≤ 20% | Load test on the canary cell every release |
| NFR-3 | Availability per tenant | Standard and Business 99.9%; Enterprise 99.95% monthly | Synthetic transactions per tenant tier and cell |
| NFR-4 | API latency | p95 ≤ 300 ms, p99 ≤ 800 ms at peak, per tenant | Gateway histograms with tenant tier label |
| NFR-5 | Onboarding | Standard ≤ 2 min self-service; Enterprise cell automation ≤ 2 h | Control-plane workflow timestamps |
| NFR-6 | Residency | 0 tenant content stored or processed outside the home geography | Placement checks per release; egress logs |
| NFR-7 | Cost attribution | ≥ 95% of monthly platform cost attributed to tenants | Unattributed share in the allocation report |
| NFR-8 | Tier migration | Tenant write pause ≤ 2 min; 0 data differences after move | Migration workflow records; checksum report |
| NFR-9 | Key revocation | Enterprise key disabled → tenant data unreadable by Tessaline ≤ 15 min | Quarterly revocation drill with a test tenant |
| NFR-10 | Tenant visibility | Per-tenant error and latency SLIs for 100% of tenants | Metrics inventory |

## Workload assumptions and capacity estimates

| ID | Tessaline assumption | Value |
|---|---|---|
| TS-1 | Tenants × average users | Standard 1,950 × 12; Business 44 × 150; Enterprise 6 × 3,000 |
| TS-2 | API requests per user per working day; working day; peak factor | 400; 10 h (36,000 s); 2.5 |
| TS-3 | CPU per API request | 20 ms |
| TS-4 | Target CPU utilization; minimum app footprint per cell | 50%; 3 zones × 2 vCPU = 6 vCPU |
| TS-5 | Visits per tenant per day; optimizer runs per day | Standard 120, Business 1,500, Enterprise 15,000; 1, 1, 5 |
| TS-6 | Optimizer CPU | 0.5 vCPU-s per visit per run |
| TS-7 | Rates | Compute 1 CU per vCPU-hour; managed database 2 CU per vCPU-hour; 730 h a month |
| TS-8 | Pool cell: tenants, app, database, other | ≤ 500 Standard tenants; 8 vCPU; 4 + 4 vCPU (primary, standby); 1,000 CU/month |
| TS-9 | Bridge cell (one per region): app, shared database server, other | 8 vCPU; 4 + 4 vCPU hosting one database per tenant; 2,000 CU/month |
| TS-10 | Silo cell: app, database, other | 6 vCPU; 4 + 4 vCPU; 1,500 CU/month |
| TS-11 | Control plane (identity, catalog, onboarding, metering, billing, pipelines, telemetry backend) | 25,000 CU/month, allocated per user |
| TS-12 | Fictional list prices per user per month | Standard 25 CU; Business 22 CU; Enterprise 18 CU + 15,000 CU per tenant for dedicated infrastructure |
| TS-13 | Region split | 55% EU, 45% US; Enterprise 4 EU, 2 US |
| TS-14 | Pool cell job workers | 16 × 1 vCPU |

**Users and requests.** Users: 23,400 + 6,600 + 18,000 = **48,000**. Enterprise is 0.3% of
tenants and 37.5% of users: the skew that drives the whole design. Requests: 48,000 × 400 =
19,200,000 a working day ÷ 36,000 s ≈ **533/s**, × 2.5 ≈ **1,333/s** at peak, split as Standard
650/s, Business 183/s, and about 83/s per Enterprise tenant (500/s for six).

**Compute per tier at peak.**

- **Standard:** 650 × 0.02 s = 13 vCPU busy ÷ 50% = 26 vCPU. EU has 0.55 × 1,950 ≈ 1,073 Standard
  tenants (3 pool cells), US 877 (2 cells): **5 pool cells** × 8 vCPU = 40 vCPU. The busiest cell
  (US, about 439 tenants, 5,268 users) peaks near 146 requests/s, 2.9 vCPU busy, under 6 at 50%.
- **Business:** 183 × 0.02 = 3.7 vCPU busy, 7.3 at 50%, inside two bridge cells of 8 vCPU.
- **Enterprise:** 83 × 0.02 ≈ 1.7 vCPU busy per tenant, but a silo cell cannot go below TS-4's 6
  vCPU, so it peaks at about **28% utilization**. Dedicated resources are paid for in idle capacity.

**Optimizer.** Standard 1,950 × 120 × 0.5 = 117,000 vCPU-s a day; Business 44 × 1,500 × 0.5 =
33,000; Enterprise 6 × 15,000 × 0.5 × 5 = 225,000 (37,500 each). One Enterprise tenant's day is a
third of all Standard tenants' together, which is why jobs need fair queuing (ADR-03).

## Constraints and assumptions

- **C-1** One code base and one release pipeline for all tiers; no customer-specific branches.
- **C-2** PostgreSQL is the operational database; row-level security behaves as documented for the
  current major version (19, checked 2026-12-12).
- **C-3** EU personal data rules (GDPR) apply to EU tenants' data, with Tessaline as processor; which
  transfers and support-access patterns are lawful is for counsel, not this design.
- **C-4** Enterprise contracts define "dedicated" as compute, database, and keys not shared with
  other customers; identity, onboarding, and the pipeline may be shared (the SaaS Lens's point that a
  silo still runs on shared identity, onboarding, and operations).
- **C-5** Nine months to deliver, with the platform team plus one engineer from each product team.

## Architecture options considered

| Option | Summary | Strengths | Weaknesses |
|---|---|---|---|
| A. Pool everything | All tenants share compute and tables, `tenant_id` plus row-level security | Cheapest; simplest operations | Fails C-4 for Enterprise; one cell is the blast radius for everyone |
| B. Silo everything | A cell per tenant | Strongest isolation; per-tenant upgrades possible | Cost floor far above Standard prices (see alternatives); 2,000 stacks to operate |
| C. Database per tenant for everyone | Shared compute, a database per tenant | Easy per-tenant restore and move | 2,000 databases to migrate on each schema change; connection and cost floor |
| D. **Tiered mix (chosen)** | Pool for Standard, bridge for Business, silo cells for Enterprise, one control plane | Price follows isolation; one code base | Three placement types to test; tier migration must be built |

The SaaS Lens describes **silo** (dedicated resources), **pool** (shared resources), and **bridge**
(some layers siloed, some pooled). Option D applies all three, chosen per tier and per layer.

## Chosen architecture and rationale

**Figure 1 — System context (C4 level 1).**

```mermaid
flowchart TB
    DSP["Dispatchers and tenant admins<br/>web console"]
    TEC["Technicians<br/>mobile app"]
    ENDC["End customers<br/>booking portal"]
    TS["Tessaline platform<br/>tessaline.example"]
    IDP["Tenants' identity providers<br/>Business and Enterprise SSO"]
    KMS["Key management service<br/>per region"]
    MAP["Maps and routing data provider"]
    PAYP["Billing and card provider"]
    DSP --> TS
    TEC --> TS
    ENDC --> TS
    TS -->|"federated sign-in"| IDP
    TS -->|"wrap and unwrap data keys"| KMS
    TS -->|"travel times"| MAP
    TS -->|"subscriptions"| PAYP
```

*Figure 1. Three user groups per tenant; tenants' own identity providers and keys sit outside Tessaline.*

**Figure 2 — Containers: one control plane, cells of three kinds (C4 level 2).**

```mermaid
flowchart TB
    subgraph CP["Control plane, shared by all tiers"]
        CAT[("Tenant catalog<br/>tier, region, cell, status, key ref")]
        ONB["Onboarding and migration<br/>orchestrator"]
        IDS["Identity service<br/>tokens with tenant claim"]
        MET["Metering and cost allocation"]
    end
    subgraph EDGE["Regional edge"]
        GW["API gateway<br/>token check, tenant routing,<br/>per-tenant rate limits"]
    end
    subgraph POOL["Pool cell x5, Standard"]
        PAPP["Scheduling, mobile, portal APIs"]
        PDB[("Shared tables<br/>tenant_id + RLS")]
        PJQ["Job queue<br/>per-tenant fair queuing"]
    end
    subgraph BRIDGE["Bridge cell x2, Business"]
        BAPP["Same APIs, pooled compute"]
        BDB[("Database per tenant<br/>on a shared server")]
    end
    subgraph SILO["Silo cell x6, Enterprise"]
        SAPP["Same APIs, dedicated compute"]
        SDB[("Dedicated database<br/>customer-managed key")]
    end
    CP ~~~ EDGE
    EDGE ~~~ POOL
    POOL ~~~ BRIDGE
    BRIDGE ~~~ SILO
    GW --> PAPP
    GW --> BAPP
    GW --> SAPP
    PAPP --> PDB
    PAPP --> PJQ
    BAPP --> BDB
    SAPP --> SDB
    GW -->|"cached lookup"| CAT
    ONB --> CAT
```

*Figure 2. Every cell runs the same build; only placement, sizing, and keys differ.*

| Layer | Standard (pool) | Business (bridge) | Enterprise (silo) |
|---|---|---|---|
| Compute | Shared pool cell | Shared bridge cell | Dedicated cell, own account and network |
| Database | Shared tables, `tenant_id` leading every key, RLS | Database per tenant on a shared server | Dedicated cluster |
| Jobs | Shared workers, fair queuing | Shared workers, higher weight | Dedicated workers |
| Keys | Platform key per cell | Platform key per cell | Customer-managed key per tenant |
| Region | Chosen at sign-up (EU or US) | Chosen | Contracted |
| Releases | Cell waves | Cell waves | Wave last, inside the customer's maintenance window |

**Figure 3 — Deployment by region.** Cells never span geographies; the control plane holds no
tenant content.

```mermaid
flowchart TB
    DISC["Global tenant discovery and release pipeline<br/>slug to region, no user data"]
    subgraph EU["EU region, three zones"]
        EUC["Gateway, regional catalog replica, identity, metering<br/>pool cells 1-3, bridge cell EU, silo cells E1-E4"]
    end
    subgraph US["US region, three zones"]
        USC["Gateway, regional catalog replica, identity, metering<br/>pool cells 4-5, bridge cell US, silo cells E5-E6"]
    end
    DISC --> EUC
    DISC --> USC
```

*Figure 3. Thirteen cells in two regions: a cell failure touches at most one cell's tenants.*

### Tenant context: from token to row

1. **Identity.** The identity service issues an access token whose `tenant_id` claim comes from the
   user's membership record, never from anything the client sends. Federated users are mapped to a
   tenant by the IdP connection they signed in through.
2. **Edge.** The gateway validates the token, looks up the tenant in a cached catalog copy (tier,
   cell, status, limits), applies the tenant's rate limit, and routes to the cell. A tenant id in
   the URL or body must equal the claim, or the request is rejected.
3. **Service.** Middleware builds an immutable tenant context from the verified claim; data access
   code receives it explicitly, and there is no API to change it mid-request.
4. **Database.** Each transaction starts with `set_config('app.tenant_id', <id>, true)`
   (transaction-local, so a pooled connection cannot carry it to the next borrower). Pool tables
   carry a policy:

```sql
ALTER TABLE visit ENABLE ROW LEVEL SECURITY;
ALTER TABLE visit FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON visit
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);
```

The application role does not own the tables and lacks `BYPASSRLS`; migrations run under a
separate owner role. With no tenant set, a query returns no rows or fails: it never returns another
tenant's rows. Repository code still adds `tenant_id` to every query, so RLS is the second wall,
not the only one (ADR-02).

5. **Asynchronous work.** Messages carry `tenant_id` in the envelope, set by the producing service
   from its context; workers set the database context from it and refuse messages whose tenant is
   not placed in their cell.
6. **Everything else keyed by tenant.** Cache keys and object-storage prefixes start with the
   tenant id; exports and search indexes are per tenant; telemetry takes `tenant_id` from the
   context, never from inbound trace baggage, which callers control.

## Request and data flow walkthrough

### Happy path: a dispatcher loads today's board

**Figure 4 — From token to RLS-filtered rows.**

```mermaid
sequenceDiagram
    participant D as Dispatcher
    participant G as Gateway
    participant C as Catalog cache
    participant A as Scheduling API, pool cell 2
    participant P as Pool database
    D->>G: GET /v1/board?date=today, bearer token
    G->>G: verify signature, expiry, audience
    G->>C: tenant t-0412
    C-->>G: Standard, cell pool-2, active, 10 req/s
    G->>G: tenant bucket has tokens
    G->>A: request + verified claims
    A->>A: build tenant context t-0412
    A->>P: begin, set_config tenant t-0412, select visits for date
    P-->>A: 37 rows, RLS applied
    A-->>D: board, 140 ms
```

*Figure 4. The tenant comes from the token; the database enforces it again.*

### Failure path: a cross-tenant read attempt

A user of tenant t-0412 replays a request with a visit id copied from a shared screenshot of
another firm (t-0977), the classic broken object-level authorization case.

**Figure 5 — An object from another tenant is requested.**

```mermaid
sequenceDiagram
    participant U as User of t-0412
    participant G as Gateway
    participant A as Scheduling API
    participant P as Pool database
    participant S as Security events
    U->>G: GET /v1/visits/v-88213
    G->>A: claims tenant t-0412
    A->>P: select visit v-88213 where tenant t-0412
    P-->>A: 0 rows, RLS also filters
    A-->>U: 404 not found
    A->>S: object not found for tenant, id pattern
    S->>S: 30 misses from one user in 5 min
    S-->>S: alert, throttle user, open case
```

*Figure 5. The answer is 404, not 403: confirming that an object exists elsewhere leaks information.*

### Noisy neighbors: three layers

| Layer | Control | Arithmetic |
|---|---|---|
| 1. Gateway | Token bucket per tenant: Standard 10 req/s, burst 50; Business 50 req/s, burst 200; daily API quota per tier | A Standard tenant's own peak is 12 × 400 ÷ 36,000 × 2.5 ≈ 0.33 req/s, so 10 req/s leaves 30× room for integrations |
| 2. Cell admission | Concurrency limit per cell; above 80% of it, each tenant is capped at its fair share of in-flight requests, and tenants over their share get 429 first | A pool cell serves 8 ÷ 0.02 = 400 req/s at full CPU; 390 tenants × 10 req/s = 3,900 req/s allowed, so **limits are about 10× oversubscribed** and 40 busy tenants could fill a cell without layer 2 |
| 3. Jobs | Per-tenant sub-queues, weighted deficit round robin (Standard 1, Business 4), at most 2 workers per tenant while others wait; quotas on optimizer seconds per day | See below |

**Fair queuing in numbers.** A pool cell's nightly optimizer work is about 390 × 120 × 0.5 = 23,400
vCPU-s, 24 minutes on 16 workers. One tenant imports 50,000 historic visits and re-plans them:
25,000 vCPU-s. In a FIFO queue, if the import is first, it holds all 16 workers for 25,000 ÷ 16 ≈ 1,563
s (26 minutes) before anyone else starts. With the 2-worker cap, everyone else shares 14 workers and
finishes after 23,400 ÷ 14 ≈ 1,671 s (28 minutes instead of 24); the importer then expands to all 16
workers and finishes after about 50 minutes in total. The scheduler is work-conserving: the cap
binds only while others wait.

## Data model and storage decisions

**Figure 6 — Tenant catalog and a tenant-scoped table.**

```mermaid
erDiagram
    TENANT ||--o{ PLACEMENT : "placed by"
    CELL ||--o{ PLACEMENT : "hosts"
    TENANT ||--o{ IDP_CONNECTION : "signs in through"
    TENANT ||--|| QUOTA_PLAN : "limited by"
    TENANT ||--o{ VISIT : "owns"
    TENANT {
        uuid tenant_id PK
        string slug
        string tier
        string home_region
        string status
        string key_ref
    }
    PLACEMENT {
        uuid tenant_id FK
        string cell_id FK
        timestamp valid_from
        timestamp valid_to
    }
    VISIT {
        uuid tenant_id PK
        uuid visit_id PK
        uuid technician_id
        timestamp window_start
        string status
    }
```

*Figure 6. The catalog lives in the control plane; VISIT lives in whichever cell holds the tenant.*

- **Keys lead with the tenant.** Pool tables use `(tenant_id, …)` primary keys and indexes, so every
  query is a range scan inside one tenant and a tenant's rows can be copied out by key range.
- **Same schema everywhere.** Pool, bridge, and silo databases run the same migrations (the bridge
  and silo copies simply contain one tenant), so code never branches on tier.
- **Schema changes** roll out by cell wave. Bridge cells hold one database per tenant, so a
  migration runs 44 times; the orchestrator tracks each database's version.
- **Residency.** A tenant's database, objects, backups, logs with content, and search indexes stay
  in its home geography; backups replicate to a second region in the same geography (assumption)
  (see [residency and deletion](../security-architecture/data-security-and-privacy.md#step-8-privacy-by-design-residency-retention-and-deletion)).

### Per-tenant keys for the Enterprise tier

Silo cells use envelope encryption (see the [KMS step](../security-architecture/data-security-and-privacy.md#step-3-envelope-encryption-with-a-kms)):
the cell's database storage, backups, and object bucket use data keys wrapped by **the tenant's
customer-managed key** in the tenant's region. The key policy grants the cell's workload identity
use of the key and the tenant's administrators control over it. If the tenant disables the key,
data keys cannot be unwrapped once cached ones expire (15-minute cache, NFR-9), and the cell stops
serving: a deliberate, contracted outage that the tenant controls. At exit, after export and the
retention period, the key is scheduled for deletion, which also renders backups unreadable
(crypto-shredding). Pool and bridge cells use a platform key per cell.

### Tenant lifecycle and tier migration

**Figure 7 — Tenant lifecycle.**

```mermaid
stateDiagram-v2
    [*] --> Requested
    Requested --> Provisioning: placement chosen
    Provisioning --> Active: smoke tests pass
    Active --> Migrating: tier or cell change
    Migrating --> Active: routing flipped, verified
    Active --> Suspended: unpaid or security hold
    Suspended --> Active: resolved
    Active --> Offboarding: contract ends
    Suspended --> Offboarding: retention expired
    Offboarding --> Deleted: export done, data and key destroyed
    Deleted --> [*]
```

*Figure 7. Every state change is a control-plane workflow with an audit record.*

**Onboarding.** Standard: the sign-up form creates a catalog entry, chooses the least-loaded pool
cell in the chosen region, inserts tenant rows and an admin user, sets default quotas, and registers
billing and metering labels, all in under two minutes. Enterprise: the same workflow calls the cell
template (infrastructure as code) to create an account, network, cluster namespace, database, and
key, then federates the customer's IdP; the automation takes about two hours (NFR-5), the contract
work takes longer.

**Moving a tenant from pool to bridge.** A Standard tenant that grows past 100 users moves to the
Business tier. Its rows are spread through shared tables, so the copy is filtered by tenant.

**Figure 8 — Pool-to-bridge tenant migration.**

```mermaid
sequenceDiagram
    participant O as Migration orchestrator
    participant S as Pool database
    participant T as New tenant database
    participant Q as Cell job queue
    participant G as Gateway and catalog
    O->>T: create database, run migrations to same version
    O->>S: consistent snapshot of rows where tenant t-0412
    S-->>T: bulk copy, then change stream filtered by tenant
    O->>O: per-table counts and checksums match, lag under 1 s
    O->>G: tenant t-0412 writes paused, reads allowed
    O->>Q: drain t-0412 jobs
    O->>O: final lag 0, final checksums match
    O->>G: placement t-0412 to bridge-eu, resume writes
    Note over G: pause lasted 70 s
    O->>S: mark source rows read-only, delete after 14 days
    O->>O: verify deletion, tenant row count in pool is 0
```

*Figure 8. Snapshot, stream, verify, pause, flip, delete: the URL and tokens never change.*

Business to Enterprise copies a whole database into a newly provisioned silo cell, encrypted under
the tenant's key; a move down needs the tenant's written agreement, as contracted isolation changes.

## API and integration contracts

| Contract | Semantics | Notes |
|---|---|---|
| Access token claims | `sub`, `tenant_id`, `roles`, `tier`, `aud` | Tenant never accepted from headers or bodies |
| Tenant-scoped REST API `/v1/...` | Tenant implied by the token; ids are opaque UUIDs | 404 for objects outside the tenant |
| `429` responses | `Retry-After` and a `limit-scope` field (`tenant`, `user`, or `cell`) | Clients can tell their own limit from platform protection |
| Control-plane API | Create, migrate, suspend, offboard tenant | Workflow ids; idempotent on request id |
| Metering events | Tenant, meter (`api_call`, `job_cpu_seconds`, `storage_gb_day`), quantity, cell | At least once; deduplicated by event id |
| Job envelope | `tenant_id`, `job_type`, `priority_class`, idempotency key | Workers reject tenants not placed in their cell |

## Security and trust boundaries

- **Tenant boundary inside a cell** is enforced three times: gateway (claim versus path), service
  (tenant context in every repository call), and database (RLS). Bridge and silo add physical walls.
- **Staff access** to tenant data is just-in-time, ticket-linked, and logged; for Enterprise, the
  customer approves it. Support tools take the tenant from the ticket and set the same context, so
  RLS applies to staff too.
- **Silo cells** run in separate cloud accounts and networks; only the control plane's deploy role
  and telemetry export cross the boundary.

**Cross-tenant leak test strategy (NFR-1).**

| Layer | Test | When |
|---|---|---|
| Static | Build rule: data access only through tenant-scoped repositories; raw SQL without `tenant_id` fails review tooling | Every build |
| Database | Every pool table has RLS enabled and forced (catalog query); app role lacks `BYPASSRLS`; query without context returns 0 rows | Every build and every migration |
| API | Generated from the API specification: for every endpoint, tenant A's token with tenant B's ids must return 404, and list endpoints must return only A's rows | Every build, two-tenant fixture |
| Async and caches | Job with a mismatched tenant is rejected; cache keys and object paths carry the tenant prefix | Every build |
| Production | Canary tenants with unique marker records in every cell, probing each other every 15 minutes (the same idea as case study 25's canary documents) | Continuous; any hit pages security |
| People | Authorization-focused penetration test; bug bounty scope includes tenant isolation | Twice a year |

## Reliability, failover, and disaster recovery

| Failure | Blast radius | Behavior |
|---|---|---|
| Pool cell database primary lost | ≤ 500 Standard tenants | Standby promoted, about 1-2 min of errors; other cells unaffected |
| Control plane down | No tenant traffic affected | Gateways use cached catalog and token keys (static stability); sign-ups and migrations wait |
| Bad release | Canary cell first | Waves stop on SLO burn; each cell rolls back independently |
| Enterprise key disabled | One tenant | Cell reports "key unavailable", tenant admins notified; by design |
| Region lost | That region's tenants | Restore cells in the same geography's second region from replicated backups |

Recovery objectives per tier (assumptions): Standard and Business RPO 15 minutes, RTO 4 hours;
Enterprise RPO 5 minutes, RTO 1 hour, written into contracts. Restoring **one** tenant from a pool
backup is a filtered copy of its rows (the Figure 8 tooling), not a cell restore.

## Scaling and performance strategy

- **Scale out by adding cells**, not by growing one: a new pool cell opens when existing ones reach
  80% of TS-8's tenant or CPU limits; placement fills the least-loaded cell.
- **Rebalance** by tier-migration tooling: a tenant that outgrows its cell moves cell or tier.
- **At 10× tenants** the control plane, metering, and the number of bridge databases (440 schema
  migrations per release) become the limits; options are more bridge servers or moving Business to
  pool tables with dedicated compute.

## Observability and operations

- **Tenant on every signal:** logs and spans carry `tenant_id`, `tier`, and `cell` from the tenant
  context (see [metrics and cardinality](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md#step-4-metrics-aggregation-and-cardinality)).
- **Cardinality budget.** Per-tenant labels on every endpoint metric would be 2,000 tenants × 30
  endpoints × 12 latency buckets × 3 status classes = 2,160,000 series. Instead, per-tenant metrics
  are limited to requests, errors, and an 8-bucket latency histogram (10 series × 2,000 = 20,000);
  endpoint detail is kept without the tenant label; drill-down per tenant uses logs and traces.
- **Dashboards:** top tenants by requests, CPU, job seconds, and 429s per cell; per-tenant SLOs for
  Enterprise; alert when any tenant's error rate exceeds 2% for 10 minutes (assumption).
- **Cost attribution (NFR-7).** Silo cells are attributed directly by account. Shared cells use
  metered drivers: app cost by CPU-seconds per tenant from traces, database cost by statement time
  per tenant (logged by the data access layer), storage by rows × average row size, jobs exactly
  from the job runner, control plane by users. The unattributed remainder is reported, not hidden.

## Deployment and release strategy

- **One artifact, cell waves:** internal canary cell (Tessaline's own tenants and volunteers) → one
  pool cell → remaining pool cells → bridge cells → silo cells inside each customer's maintenance
  window. Each wave waits for SLO and leak-canary results.
- **Database migrations** are expand-then-contract, so code at version N and N+1 both work during a
  wave (see [deployment strategies](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md)).

## Cost model

Monthly arithmetic from TS-5 to TS-12 (30 optimizer days a month).

| Tier | Infrastructure | Control plane (0.52 CU per user) | Per tenant | Price per tenant | Cost ÷ price |
|---|---|---|---|---|---|
| Standard | 5 × (5,840 + 11,680 + 1,000) = 92,600, optimizer 975 → 93,575 ÷ 1,950 ≈ 48 | 12 × 0.52 ≈ 6 | **≈ 54 CU** | 12 × 25 = 300 | 18% |
| Business | 2 × (5,840 + 11,680 + 2,000) = 39,040, optimizer 275 → 39,315 ÷ 44 ≈ 894 | 150 × 0.52 = 78 | **≈ 972 CU** | 150 × 22 = 3,300 | 29% |
| Enterprise | 4,380 + 11,680 + 1,500 = 17,560, optimizer 313 → 17,873 | 3,000 × 0.52 ≈ 1,563 | **≈ 19,435 CU** | 3,000 × 18 + 15,000 = 69,000 | 28% |

Control plane: 25,000 ÷ 48,000 users ≈ 0.52 CU per user. Total about **265,125 CU a month** against
1,144,200 CU of list revenue (23%).

**Tenants are not average.** In pool cell 2, one tenant used 1.2% of the cell's app CPU-seconds,
0.8% of its database time, and 0.5% of its storage: 0.012 × 5,840 + 0.008 × 11,680 + 0.005 × 1,000 ≈
70 + 93 + 5 = **168 CU**, three and a half times the Standard average of 48, for the same 300 CU price. Per-tenant cost
is what turns "move this tenant to Business" from a guess into a pricing conversation.

**Where a silo pays for itself.** The smallest silo Tessaline would run (2 vCPU app, 1 + 1 vCPU
database, 300 CU other) costs 1,460 + 2,920 + 300 = 4,680 CU a month. At the Standard price and a
25% cost-to-price target it needs 4,680 ÷ 0.25 = 18,720 CU of revenue, about **750 users**: the
reason silo is offered only to Enterprise.

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| A code path forgets the tenant filter | Medium | Very high | RLS forced on all pool tables; generated cross-tenant API tests; canaries |
| Tenant context leaks across pooled connections | Low | Very high | Transaction-local setting only; test that a fresh transaction has no tenant |
| One tenant saturates a pool cell | Medium | High | Three-layer noisy-neighbor controls; move heavy tenants (Figure 8) |
| Enterprise key revoked by mistake | Low | High | Key change alerts to both parties; runbook; contract defines the outage |
| Residency drift (a log or backup leaves the geography) | Low | High | Placement checks in the pipeline; egress monitoring; DPO review of new data flows |

## Architecture Decision Records

### ADR-01: Tiered tenancy: pool for Standard, bridge for Business, silo cells for Enterprise

- **Context.** Revenue per tenant differs about 230-fold between tiers (300 versus 69,000 CU), and Enterprise contracts require
  dedicated resources (C-4); one code base is mandatory (C-1).
- **Decision.** Option D, with cells as the unit of placement and one control plane for identity,
  onboarding, metering, and deployment.
- **Consequences.** Isolation follows price. Three placement types must be tested on every release;
  tier migration becomes a product capability.

### ADR-02: Tenant context comes only from the verified token and is enforced again by RLS

- **Context.** Application-only filtering already failed once.
- **Decision.** The tenant claim is set by the identity service; services carry an immutable tenant
  context; pool tables have forced RLS with a transaction-local setting; repository code also
  filters.
- **Consequences.** Two independent walls; a missing context fails closed. Analytics and staff
  tools must also set context or use governed exports.

### ADR-03: Noisy-neighbor control in three layers

- **Context.** Per-tenant limits are oversubscribed about 10× in a pool cell; jobs vary 125-fold
  between tenants (120 versus 15,000 visits).
- **Decision.** Gateway token buckets per tenant, cell admission control by fair share, and weighted
  fair queuing with a per-tenant worker cap for jobs.
- **Consequences.** Heavy tenants slow themselves first; 429s name their scope; the 2-worker cap is
  tuned per cell from metering data.

### ADR-04: Customer-managed keys for Enterprise only; platform keys per cell otherwise

- **Context.** Enterprise customers want to control access to their data; per-tenant keys inside
  shared tables would mean application-level encryption of every field.
- **Decision.** Customer-managed key per Enterprise tenant for its silo cell's storage, backups, and
  objects; platform key per pool and bridge cell; crypto-shredding at exit.
- **Consequences.** Key revocation is a real outage the tenant can cause; drills and contract terms
  cover it. Standard tenants' deletion relies on row deletion plus backup expiry.

### ADR-05: A tenant catalog owns placement; routing hides the cell from clients

- **Context.** Tenants must move between cells and tiers without client changes (FR-6).
- **Decision.** Gateways route by the catalog's placement record; URLs and tokens contain no cell.
- **Consequences.** The catalog is a critical dependency, so gateways cache it and keep serving if
  the control plane is down.

## Alternative designs and why they were rejected

**Silo per tenant for everyone (Option B).** Every tenant gets a cell. It gives the strongest
isolation, per-tenant maintenance windows, and trivial cost attribution. It was rejected because
the cost floor is far above Standard prices: 1,950 × 4,680 = 9,126,000 CU a month of infrastructure
against 585,000 CU of Standard revenue, plus 2,000 stacks to patch, monitor, and migrate. It wins
when:

- **tenants are few and large**, roughly above Tessaline's 750-user break-even, as in many
  enterprise-only or government products;
- **regulation or contracts demand physical separation for every customer**;
- **customers need different versions or extensions** and pay for that operational cost;
- **scale-to-zero compute and databases** make an idle silo nearly free, which lowers the cost
  floor but not the operational load of thousands of stacks.

**Pool everything, including Enterprise (Option A)** would be the cheapest and is what many early
SaaS products run. It would win if Enterprise customers accepted logical isolation with strong
evidence (RLS, tests, audits) in place of dedicated resources; at Tessaline the contracts did not.

## Questions for the learner

1. An Enterprise tenant asks for a dedicated database but shared compute. Which tier and which ADRs
   change, and what does the cost table become?
2. Recompute the noisy-neighbor oversubscription for a pool cell of 500 tenants. What fair-share
   cap would you set at the cell admission layer?
3. A data analyst wants a cross-tenant usage report from the pool databases. Design it without
   giving any role `BYPASSRLS`.
4. During Figure 8's write pause, a technician's phone is offline and syncs 20 minutes later. What
   happens to its writes, and what must the mobile API do?
5. Which three signals would tell you, before customers do, that a pool cell's tenant mix has
   become unhealthy?

## Related topics

- **Before:** [Identity and access management](../security-architecture/identity-and-access-management.md); [Data security and privacy](../security-architecture/data-security-and-privacy.md); [Advanced database architecture](../databases-and-storage/advanced-database-architecture.md); [Resilience mechanics: timeouts, retries, and backpressure](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md).
- **Alongside:** [Advanced resilience and failure containment](../reliability-and-disaster-recovery/advanced-resilience-and-failure-containment.md#step-2-bound-the-blast-radius-zones-cells-and-shuffle-sharding); [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md); [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md); [Platform engineering](../devops-and-platform-engineering/platform-engineering.md); [Exercise: rate limiter](../system-design-exercises/rate-limiter.md); [Case study 25: production AI platform with tenant isolation](cs-25-production-ai-platform-with-governance.md); [Case study 14: enterprise API platform](cs-14-enterprise-api-platform.md); [Case study 02: monolith to modular monolith and microservices](cs-02-monolith-to-modular-monolith-and-microservices.md).
- **Next:** [application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md);
  [scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md).

## References

| Source | Type | Checked |
|---|---|---|
| AWS Well-Architected, [SaaS Lens](https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/saas-lens.html) and [Silo, Pool, and Bridge Models](https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/silo-pool-and-bridge-models.html) | Official guidance (tenancy models) | 2026-12-12 |
| Microsoft Azure Architecture Center, [Architect multitenant solutions](https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/overview) and [Tenancy models](https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/tenancy-models) | Official guidance | 2026-12-12 |
| Microsoft Azure Architecture Center, [Noisy Neighbor antipattern](https://learn.microsoft.com/en-us/azure/architecture/antipatterns/noisy-neighbor/noisy-neighbor) | Official guidance | 2026-12-12 |
| PostgreSQL, [Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) (version 19 docs) and [Versioning policy](https://www.postgresql.org/support/versioning/) | Official documentation | 2026-12-12 |
| Kubernetes, [API Priority and Fairness](https://kubernetes.io/docs/concepts/cluster-administration/flow-control/) | Official documentation (fair queuing per flow, shuffle sharding) | 2026-12-12 |
| OWASP, [API1:2023 Broken Object Level Authorization](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/) | Industry guidance | 2026-12-12 |
| OpenTelemetry, [Baggage](https://opentelemetry.io/docs/concepts/signals/baggage/) | Official documentation (why inbound context is untrusted) | 2026-12-12 |
| FinOps Foundation, [Allocation capability](https://www.finops.org/framework/capabilities/allocation/) | Practitioner framework (shared-cost allocation) | 2026-12-12 |
| EUR-Lex, [Regulation (EU) 2016/679 (GDPR)](https://eur-lex.europa.eu/eli/reg/2016/679/oj) | Regulation (official text) | 2026-12-12 |

## Review notes

- Template H2s in order, then Related topics, References, Review notes. Eight Mermaid figures:
  context, containers, regional deployment, happy path, cross-tenant failure path, tenant catalog
  ER diagram, lifecycle state diagram, pool-to-bridge migration. Check Figures 2 and 3 (stacked
  subgraphs) at phone width.
- All numbers are Tessaline assumptions TS-1 to TS-14 or inline (rate limits, 80% thresholds,
  2-worker cap, 15-minute key cache, RPO/RTO, 2% alert, 100-user migration trigger, 70 s pause,
  14-day retention of source rows). Recheck: 48,000 users, 1,333/s, 26 vCPU, 28% silo utilization,
  375,000 optimizer vCPU-s a day, 3,900 versus 400 req/s, 1,563/1,671 s, 2,160,000 versus 20,000
  series, 54/972/19,435 CU per tenant, 265,125 CU total, 168 CU tenant, 750-user break-even,
  9,126,000 CU silo-for-all.
- Checks on 2026-12-12: PostgreSQL versioning page lists 19.0 (released November 19, 2026) as the
  newest major; RLS page served as version 19 docs. SaaS Lens silo/pool/bridge definitions
  paraphrased. GDPR stays at principle level; transfer and processor questions go to counsel (C-3).
- Covered in depth: tiered tenancy, tenant context to RLS, noisy-neighbor layers with arithmetic,
  tier migration, leak tests, cost per tenant. Defined only: cells, envelope encryption,
  crypto-shredding. AI tenant isolation is deferred to case study 25; module decomposition to case
  study 02. Link to case study 14 depends on a parallel writer.
