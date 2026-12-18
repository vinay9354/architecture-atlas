---
title: Application architecture for web, mobile, and SaaS
description: "How web, mobile, and SaaS applications are put together: rendering choices, state and sessions, configuration, background jobs and schedulers, uploads, long-running workflows, and tenancy."
domain: "Application, API, and integration architecture"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-17
coverage_ids:
  - D05-T01
prerequisites:
  - "API design: REST, GraphQL, gRPC, and async APIs"
  - Caching architecture
  - Identity and access management
  - Message queues and brokers
tags:
  - application-and-api-architecture
  - rendering-strategies
  - sessions
  - background-jobs
  - multi-tenancy
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Application architecture for web, mobile, and SaaS

> Users meet a system through an application: a page in a browser, an app on a phone, a portal a
> business signs into. Behind each sit the same questions. Where is the page built, where does state
> live, how does the server know who is calling, and what runs when nobody is waiting? Answer them
> per page type and per client, not once for the whole product, and most later surprises disappear.

!!! abstract "Page facts"
    **Level:** Intermediate (building blocks: Level 1; rendering, session, and upload arithmetic:
    Level 2; per-page strategy, versioning against app-store lag, run-once scheduling: Level 3) ·
    **Status:** Draft · **Time:** 60-75 minutes · **Last verified:** 2026-12-17

## Learning objectives

After this page you should be able to:

- Explain frontend, backend, full-stack, and BFF responsibilities, and how web, mobile, and SaaS
  applications differ in delivery and failure.
- Choose client-side, server-side, or static rendering per page type, justified by origin load.
- Decide where state and sessions live, and compare a session store with a signed token.
- Design background jobs, schedulers, uploads, and long-running workflows that survive retries,
  crashes, and duplicate triggers.
- Recognize when an application is multi-tenant or real-time, and know which deeper page to use.

## Prerequisites

- [API design](api-design-rest-graphql-grpc-and-async-apis.md) — versioning, deprecation, idempotency keys.
- [Caching architecture](../databases-and-storage/caching-architecture.md) — TTLs and stale content.
- [Identity and access management](../security-architecture/identity-and-access-management.md) — OIDC, PKCE, JWT checks.
- [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md) — what jobs run on.

## The problem this solves

Most teams pick an application shape once ("we are a React shop", "everything is server-rendered")
and apply it everywhere. Then the product page that should come from a CDN is rendered per request,
the account area that holds personal data is cached at the edge, the mobile app breaks when an API
field is renamed because half the users have not updated, a 2 GB upload ties up an application
server for a quarter of an hour, and a nightly job runs twice because two servers have the cron
line. Each is a decision taken in the wrong place or not at all; this page makes them explicitly.

## What it is

**Application architecture**, here, is the structure of a product's user-facing applications and the
server side behind them: how pages are built and delivered, where state lives, how requests are
authenticated, how work outside the request runs, and how one deployment serves many customers.

| Application kind | Delivered as | Updates reach users | Typical constraint |
|---|---|---|---|
| Web application | HTML, scripts, and styles from a server or CDN to a browser | At the next page load | Search engines, first-load speed, browser diversity |
| Mobile application | A signed package from an app store, installed on a device | When the user updates, days to months later | Old versions in the field, offline use, push, store review |
| SaaS application | A web (and often mobile) application run by the vendor for many customer organizations | At the vendor's release | Tenant isolation, per-tenant configuration and cost |

**Maturity of rendering and client techniques** (this page's judgment as of 2026-12-17, using the
labels of the [advanced AI architectures page](../emerging-architectures/advanced-ai-architectures.md)):

| Technique | Maturity | Note |
|---|---|---|
| SSR, SSG, SPAs, and ISR-style regeneration | Established | Well documented; regeneration semantics differ per framework |
| Streaming server rendering and partial hydration ("islands") | Maturing | Supported by several frameworks; debugging and caching patterns still settling |
| Progressive web apps as a replacement for native apps | Maturing | Feature support (install, push, background sync) differs by browser and OS |
| Rendering at CDN edge locations | Maturing | Useful for personalization near users; data access from the edge is the hard part |

## Mental model

Think of a **restaurant group**. Some dishes are made in the morning and served all day (static
pages), some cooked to order (server rendering), some are a kit assembled at the table (client
rendering). Cleaning happens after closing (jobs and the scheduler), and the same menu runs in many
franchises with their own prices (multi-tenant SaaS).

**Where the analogy breaks:** guests cannot order from last month's menu, but mobile users run last
month's app against today's API; and a job that runs twice can send every supplier two invoices.

## Key terms

| Term | Meaning on this page |
|---|---|
| Frontend / backend | The code that runs on the user's device (or renders for it) / the code and data behind the APIs |
| Backend for frontend (BFF) | A server-side layer owned with one client (web, mobile, portal) that shapes APIs for it |
| CSR, SSR, SSG | Client-side rendering, server-side rendering, static site generation: where and when HTML is built |
| SPA | Single-page application: one HTML shell; the client swaps views and fetches data as JSON |
| ISR-style regeneration | Serving a stored static page and rebuilding it in the background on expiry or change |
| PWA | Progressive web app: a web app with a manifest and a service worker, installable and able to work offline |
| Session | The server's memory that a series of requests come from one signed-in user |
| Pre-signed URL | A time-limited URL, signed by the server, that lets a client read or write one object in storage directly |
| Idempotent job | A job whose second run with the same key changes nothing further |
| Lease and fencing token | A time-limited claim on work, and an increasing number that lets storage reject a stale holder |

## How it works

### Frontend, backend, and full-stack

The **frontend** is everything that renders and runs for the user: HTML, styles, scripts, native
screens, client state, and calls to APIs. The **backend** owns business rules, data, integrations,
and the APIs. **Full-stack** describes a person or team that works across both, or a framework that
runs the same language on both sides and blurs the line (server components, server actions).

The line that matters architecturally is **who owns the contract**. A **backend for frontend (BFF)**
is a thin server layer owned by one client's team: it shapes domain APIs into what its screens
need, trims payloads for mobile, and holds web session cookies so tokens never reach browser scripts
([application design patterns](../software-architecture/application-design-patterns.md)). Keep one
BFF per *experience* (web shop, mobile app, partner portal), not per screen.

```mermaid
flowchart TB
    subgraph CLIENTS["Clients"]
        WEB["Web shop<br/>(browser)"]
        APP["Mobile app"]
        PORT["Business portal<br/>(browser)"]
        WEB ~~~ APP ~~~ PORT
    end
    CDN["CDN and WAF<br/>static and cached pages"]
    subgraph BFFS["Backends for frontends"]
        WBFF["Web BFF<br/>SSR, sessions"]
        MBFF["Mobile BFF<br/>versioned API"]
        PBFF["Portal BFF<br/>tenant context"]
        WBFF ~~~ MBFF ~~~ PBFF
    end
    subgraph CORE["Domain services and async work"]
        DOM["Catalogue, search, cart,<br/>orders, customers"]
        Q[("Job queue")]
        WK["Workers"]
        SCH["Scheduler"]
        OBJ[("Object storage")]
        DOM ~~~ Q ~~~ WK ~~~ SCH ~~~ OBJ
    end
    CLIENTS --> CDN
    CDN --> BFFS
    BFFS --> DOM
    PBFF --> Q
    Q --> WK
    SCH --> Q
    PORT -.->|"pre-signed upload"| OBJ
```

*Figure 1. One product, three clients (AtlasMart's shape): each client reaches its own BFF through
the CDN; only uploads bypass it, going to object storage with a URL the BFF signed.*

### Web and mobile clients

A **web** client is fetched on every visit, so a fix reaches everyone at the next page load; its
constraints are first-load speed, search indexing, and accessibility. A **mobile** client is a signed
package users update when they choose, so **several versions are always in use**; it can work
offline, receive push, and use device features, and each release passes store review.
Cross-platform frameworks share code between platforms; they change build and team structure, not
the server-side contract problem. Three mobile rules follow: **version the API and support old
versions** for a stated window ([API design](api-design-rest-graphql-grpc-and-async-apis.md));
**ship a remote configuration endpoint** that can switch features off and set a minimum supported
version without waiting for the store; and **make every write safe to retry**, because mobile
networks drop responses after the server has committed.

### Rendering strategies: CSR and SPAs, SSR, SSG

Where and when HTML is built decides first-load speed, search visibility, cacheability, and server
load. Most products need more than one strategy.

- **Client-side rendering (CSR).** The server sends an HTML shell and scripts; the browser fetches
  JSON and builds the page. A **single-page application (SPA)** is CSR for a whole site with
  client-side routing: instant navigation after a slower first load, invisible to crawlers that do
  not run scripts. Fits signed-in, interactive areas.
- **Server-side rendering (SSR).** The server builds HTML per request, then **hydration** attaches
  client behaviour to it. Fast first paint and indexable, at server CPU per request. Fits pages that
  differ per query or user and must be indexable.
- **Static site generation (SSG).** HTML is built ahead of time and served from a CDN; serving cost
  is close to zero. It fails when there are too many pages to rebuild or content changes often,
  which **ISR-style regeneration** fixes: serve the stored page, rebuild one page in the background
  when it expires or its data changes (the HTTP pattern is `stale-while-revalidate`, RFC 5861; the
  name comes from the Next.js framework).

```mermaid
flowchart TB
    A{"Must search engines<br/>or link previews read it?"} -->|"no, signed-in area"| CSR["CSR inside an SPA shell,<br/>data from the BFF"]
    A -->|"yes"| B{"Is the HTML the same<br/>for every visitor?"}
    B -->|"no: per query or user"| SSR["SSR per request,<br/>short or no CDN cache"]
    B -->|"yes"| C{"Can every page be<br/>rebuilt on each change?"}
    C -->|"yes: few pages, rare changes"| SSG["SSG at build time"]
    C -->|"no: many pages or frequent changes"| ISR["Static page from the CDN,<br/>regenerated on change or expiry"]
```

*Figure 2. Choosing a rendering strategy per page type.*

How to read it: visibility first, then who sees the same HTML, then how often it changes. A product
page answers "yes, same, too many": static, regenerated. Personal or fast-changing fragments (basket
count, stock hint) are fetched by the client after load, so they never spoil the cached page.

### Progressive web apps

A **progressive web app (PWA)** is a web application with a **web app manifest** (name, icons,
display mode, so it can be installed) and a **service worker** (a script between the page and the
network that caches assets and data and enables offline use, background sync, and web push). As
checked on 2026-12-17, Service Workers is a W3C Candidate Recommendation Draft and the Web
Application Manifest and Push API are W3C Working Drafts; support differs by browser and OS. Treat a
PWA as a strong mobile *web* experience; check platform support before it replaces a native app.

### State management

State lives in five places, and most bugs come from keeping one fact in two of them.

| Where | Holds | Lifetime | Rule |
|---|---|---|---|
| URL | Which page, filters, sort, page number | Shareable, bookmarkable | Anything a user might share or reload belongs here |
| Client UI state | Open panels, form drafts, unsent input | Until the tab or app closes | Keep local; never the source of truth for business data |
| Client cache of server data | Fetched lists, profile, cart copy | Until invalidated or stale | One fetching layer with stale times and invalidation |
| Server session | Who is signed in, CSRF token, step in a flow | Minutes to days | Small; in a shared store, not in one server's memory |
| Domain stores | Orders, carts, stock, documents | Durable | The only truth; everything above is a copy |

**Stateless application servers** keep no user state in memory between requests, so any instance
can serve any request. Client state libraries are implementation choices; the architectural
decision is which of the five places owns each fact.

### Sessions: server-side store or signed token

A **session** links requests to a signed-in user. Two families:

- **Server-side session store.** The browser holds an opaque random id in a cookie; the server looks
  it up in a shared store with a TTL. Revocation is one delete, the cookie is tiny, and every
  request costs a lookup.
- **Signed token.** The client holds signed claims (user, expiry, scopes), for example a JSON Web
  Token (RFC 7519). Services verify it locally, but it cannot be revoked before expiry without a
  deny-list (a lookup again), so tokens live minutes and pair with a refresh token that *is* checked
  server-side (RFC 8725 lists JWT pitfalls).

Browsers should hold credentials only in cookies marked `HttpOnly`, `Secure`, and `SameSite` (RFC
6265; its revision, draft-ietf-httpbis-rfc6265bis, was in the RFC Editor queue when checked on
2026-12-17), never in script-readable storage. A common split: a BFF session cookie for the web,
identity-provider tokens for mobile apps (authorization code flow with PKCE, on the
[IAM page](../security-architecture/identity-and-access-management.md)), short-lived signed tokens
between services. Regenerate the session id at sign-in, set idle and absolute timeouts, and offer
"sign out everywhere" (the OWASP session management cheat sheet lists the controls).

### Application configuration

Configuration is whatever differs between deployments or changes without a code change. Four kinds,
four homes: **deploy settings** (endpoints, pool sizes) in environment variables or mounted files,
versioned with the infrastructure code (the twelve-factor rule); **secrets** in a secrets manager,
never in the repository or a client bundle; **dynamic configuration and feature flags** from a
configuration service, schema-validated, rolled out gradually, and audited
([feature flag lifecycle](../devops-and-platform-engineering/devops-lifecycle-and-source-control.md));
and **tenant and user settings** in the domain store, as business data with owners. Mobile apps add
**remote configuration**: a signed document fetched at start, with a cached default for offline
starts. Every configuration change is a release: reviewed, staged, reversible.

### Background jobs

A **background job** is work moved off the request path because the user need not wait (a receipt,
an upload scan) or because it is slow (a report). The request writes the job to a durable queue,
with an **outbox** so the job exists if and only if the business change committed, and returns
`202 Accepted` with a status URL. Workers retry with backoff and park persistent failures in a
dead-letter queue ([Lab 03](../labs/lab-03-queue-retries-and-dead-letter.md)). Queues deliver at
least once, so every job is **idempotent** on a key such as the upload id
([Lab 04](../labs/lab-04-idempotency-and-duplicates.md)). Separate queues per priority stop a
backfill delaying receipts; worker count follows Little's Law (arrivals per second × seconds per job).

### Schedulers and cron

A **scheduler** starts jobs at times rather than on events: nightly statements, monthly invoices.
The classic tool is **cron** (POSIX `crontab`), one daemon on one machine. Put the line on every
server and the job runs once per server; put it on one and the job silently stops with that server.
Orchestrators do not promise exactly once either: Kubernetes' CronJob documentation says two jobs or
none may occasionally be created, so jobs should be idempotent (checked 2026-12-17). A run-once
design has four layers, each closing what the previous leaves open (the mini-lab runs all of them):

1. **A run key** per job and business date (`supplier-statements / 2026-12-16`) claimed atomically,
   so only one node starts the run.
2. **A lease** on the claim, renewed while working, so a crashed holder's run is taken over.
3. **Idempotent items**: each unit of output keyed (supplier plus business date), so a takeover that
   redoes work writes nothing twice.
4. **A fencing token** that increases on every takeover and that storage checks, so a holder that
   was paused and wakes up cannot write after its lease was taken.

```mermaid
stateDiagram-v2
    [*] --> Claimed: node inserts run key, token 1
    Claimed --> Running: lease renewed per batch
    Running --> Running: batch written with token
    Running --> Done: last batch, done flag set
    Running --> Expired: holder silent past lease
    Expired --> Claimed: another node claims, token + 1
    Done --> [*]
```

*Figure 3. States of one scheduled run: Done once; a silent holder loses the run to a higher token.*

Also decide **time zones** (a 02:00 schedule in a zone with daylight saving runs twice or never on
changeover nights; use UTC or a zone-aware scheduler), **missed runs** (catch up or skip), and
**overlap** (no run while the previous one is going). The
[job scheduler exercise](../system-design-exercises/job-scheduler.md) designs a scheduler at scale.

### File upload and download

Large files should not pass through application servers, where each upload holds a connection,
memory, and a thread for minutes. The client sends bytes straight to object storage:

```mermaid
sequenceDiagram
    participant U as Portal user
    participant B as Portal BFF
    participant S as Object storage
    participant W as Scan worker
    U->>B: request upload of invoice.pdf, 40 MB
    B->>B: authorize, create upload record, status pending
    B-->>U: pre-signed PUT URL, 15 minutes, size and type bound
    U->>S: PUT file directly
    S-->>B: object-created event
    B->>W: enqueue scan job keyed by upload id
    W->>S: read object in quarantine
    W-->>B: clean, status available
    U->>B: download request
    B-->>U: pre-signed GET URL, 5 minutes
```

*Figure 4. Upload with a pre-signed URL, then a background scan; the BFF authorizes and records.*

How to read it: the server signs a URL for one object, one method, and a short time, binding size
and type where the store allows; the object stays in **quarantine** until the scan job marks it
available; downloads get their own short-lived URL after authorization. Large files use **multipart
upload**, one pre-signed URL per part, so a dropped connection retries one part. Major object stores
offer this natively (presigned URLs, signed URLs, shared access signatures).

### Long-running workflows

Some processes outlive any request or job: supplier onboarding (documents, checks, a human approval,
a contract) takes days. Model them as a **workflow**: a persisted state machine per instance, steps
run as idempotent jobs, timers ("remind after three days"), and compensations. A few fit in a table
and a scheduler; many justify a **durable workflow engine** that persists every step and resumes
after crashes ([transactions page](../distributed-systems/transactions-sagas-and-delivery-guarantees.md),
[event-driven architecture](../messaging-and-streaming/event-driven-architecture.md)). The user sees
a status page, not a spinner.

### Multi-tenant applications and SaaS

**Software as a service (SaaS)** is software run by its vendor for many customer organizations
(**tenants**) from one code base and one release; a **multi-tenant application** shares
infrastructure between tenants while isolating their data, configuration, and performance. The
recurring decisions: the tenancy model (**pool**, shared everything with a tenant id on every row;
**bridge**, separate schemas or databases; **silo**, dedicated stacks), tenant context from the
verified token (never a request parameter), row-level security behind application checks,
per-tenant limits against noisy neighbours, and cost per tenant.
[Case study 03](../end-to-end-case-studies/cs-03-multi-tenant-saas-platform-with-tenant-isolation.md)
works them through. Portals used by many partner organizations, like AtlasMart's, share the shape.

### Real-time applications

A **real-time application** pushes changes as they happen: live tracking, chat, a stock counter. The
browser keeps a connection open (WebSocket, RFC 6455, or server-sent events in the HTML standard);
mobile apps are woken by platform push services. The questions are fan-out, ordering, reconnection
with missed updates, and degrading to polling rather than to an error. See the
[real-time systems page](../emerging-architectures/real-time-systems.md) and
[case study 06](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md).

## Worked example: AtlasMart's web shop, mobile app, and business portal

AtlasMart ([e-commerce page](../industry-architectures/e-commerce.md)) has a **web shop**, a **mobile
app**, and a **business portal** for suppliers and business customers. Reused facts: 400,000 DAU;
555 product views/s and 420 searches/s at sale-day peak; product HTML cached 60 s with a 90% CDN hit
ratio (E-11); 60,000 orders and 4 notifications per order (E-13); 50,000 products; the portal's
20,000 users and 50,000 uploads a day at 2 MB, 2 GB maximum
([application design exercises](../system-design-exercises/application-design-exercises.md)).

| # | New assumption | Value |
|---|---|---|
| AP-1 | Share of DAU, and of orders, in the mobile app | 40% (160,000 users) |
| AP-2 | Server CPU to render one product page | 20 ms |
| AP-3 | Server CPU to render one search results page (SSR) | 30 ms |
| AP-4 | Account-area visits per day; API calls per visit | 40,000; 8 |
| AP-5 | Mobile release cadence; supported API window after a newer version ships | Every 2 weeks; 12 months |
| AP-6 | Pre-signed URL lifetime: upload; download | 15 min; 5 min |
| AP-7 | Multipart part size; slow business upload speed | 100 MB; 20 Mbit/s |
| AP-8 | Scan and thumbnail time per upload; uploads in the busiest hour | 4 s; 15% of the day |
| AP-9 | Suppliers receiving a nightly statement | 1,200 |
| AP-10 | Statement generation pace | 100 statements per 5 s |
| AP-11 | Run lease; idle nodes re-check every | 60 s; 30 s |
| AP-12 | Statement schedule | 02:00 UTC, business date = previous day |

### Web shop: rendering per page type

| Page type | Strategy | Why |
|---|---|---|
| Home, category, product pages | Static HTML from the CDN, regenerated per page on catalogue or price change and on 60 s expiry | Same for every visitor, must be indexable, 50,000 pages change about 10,000 times a day |
| Search results | SSR, not cached at the CDN (or for seconds for the top queries) | Indexable landing pages, but the long tail of queries cannot be built ahead |
| Cart, checkout | SSR shell, client-side data, never cached | Per user; prices re-read from their owners |
| Account area (orders, addresses, returns) | CSR inside an SPA shell, data from the web BFF | Signed in, personal data, not indexed |

- **Product pages.** At sale-day peak, 555 views/s with a 90% CDN hit ratio send `555 × 0.1 =
  55.5` requests/s to the origin, `55.5 × 0.02 = 1.1` cores of rendering (AP-2). Rendered per
  request instead, `555 × 0.02 = 11.1` cores, ten times as many. Full SSG would rebuild 50,000 pages
  in `50,000 × 0.02 = 1,000 s ≈ 17 min` of CPU per build, too slow to follow 10,000 changes a day;
  regenerating only changed pages costs `10,000 × 0.02 = 200 s` of CPU a day (1,000 s on sale-day
  eve). Price and stock on the page are hints within the 60 s TTL; the cart re-prices.
- **Search.** `420 × 0.03 = 12.6` cores busy at peak (AP-3); at 70% CPU, `12.6 ÷ 0.7 = 18` cores.
  Across three zones, surviving a zone loss needs `18 ÷ 2 = 9` per zone, so 27 cores on sale day.
- **Account area.** `40,000 × 8 = 320,000` API calls a day (AP-4), about 3.7/s: small. The SPA shell
  is static and cached; JSON responses carry `Cache-Control: private, no-store`, so no personal data
  is stored at the CDN. Sessions are an opaque `HttpOnly` cookie held by the web BFF.

### Mobile app: offline cart, versions, and push

- **Offline cart.** The app keeps the cart locally and records each change as an operation with an
  id. On reconnect the cart service applies each operation once (idempotency key = operation id) and
  merges with web changes by the larger quantity (the e-commerce page's rule). Prices and stock are
  never trusted from the device: checkout needs a connection and re-prices.
- **API versions against app-store lag.** At a release every 2 weeks and a 12-month window (AP-5), up
  to `52 ÷ 2 = 26` app versions may call the mobile BFF. So changes are additive, a contract test
  suite runs per supported version, responses carry `Deprecation` and `Sunset` headers, traffic is
  measured per version, and remote configuration sets a minimum supported version, used only for
  security fixes or after the window ends.
- **Push.** `60,000 × 0.4 × 4 = 96,000` pushes a day (AP-1, E-13) through the notification service,
  which owns device tokens, preferences, quiet hours, and provider failover (case study 06). A push
  carries an order id and short text, never an address. The app signs in with the authorization code
  flow with PKCE and keeps its refresh token in the platform's secure storage.

### Business portal: uploads, jobs, and the nightly run

- **Uploads.** `50,000 × 2 MB = 100 GB` a day is only `100,000 MB ÷ 86,400 s ≈ 1.2 MB/s`; the problem
  is duration: a 2 GB file at 20 Mbit/s (AP-7) takes `2,000 × 8 ÷ 20 = 800 s ≈ 13 min`, barely inside
  one 15-minute URL. With 100 MB parts, `2,000 ÷ 100 = 20` part URLs of `100 × 8 ÷ 20 = 40 s` each,
  and a failure retries 40 s, not 13 minutes. Each supplier is a tenant: the portal BFF takes the
  organization id from the token, and storage keys start with it.
- **Background jobs.** The busiest hour carries `0.15 × 50,000 = 7,500` uploads (AP-8), about
  `2.1/s`; at 4 s each, Little's Law gives `2.1 × 4 ≈ 8.3` jobs in flight, so `8.3 ÷ 0.7 ≈ 12`
  workers at 70% utilization, autoscaled on queue age.
- **Nightly scheduler.** Statements for 1,200 suppliers (AP-9) take `1,200 ÷ 100 × 5 = 60 s` (AP-10).
  Three scheduler replicas run for availability; a run key per business date, a 60 s lease,
  statements keyed by supplier and date, and a fencing token make the run happen once (mini-lab
  below). The UTC schedule (AP-12) neither skips nor repeats on daylight-saving nights.
- **Supplier onboarding** is a long-running workflow (days, with a human approval): a persisted
  state machine whose steps are idempotent jobs.

## Real-world architecture example

A common shape for a consumer product with a business side: a CDN in front; a server-rendering
framework for public pages with static regeneration, and an SPA area for signed-in users; one BFF per
experience; a managed queue with workers; a scheduler that only enqueues jobs, with run keys in the
database; object storage with pre-signed URLs and quarantine-then-scan; a remote configuration and
feature-flag service; and a notification service owning push, email, and SMS. Native apps release
every one to four weeks against a fixed window of supported versions.

## Design choices and trade-offs

| Choice | Favour when | Avoid when |
|---|---|---|
| SSR | Indexable pages that differ per request; slow client devices | Pages identical for everyone (cache static instead) |
| Static with regeneration | Many indexable pages, identical per visitor, changing hourly or daily | Content must be correct to the second (fetch that fragment live) |
| SPA (CSR) | Signed-in, highly interactive areas | Public landing pages that must load fast and be indexed |
| PWA instead of a native app | Mobile web reach, occasional users, no store dependency | Heavy device features or push and background work on platforms that limit them |
| One BFF per client experience | Clients differ in data shape, auth, or release cadence | One client, or BFFs multiplying per screen |
| Server-side session store | Browsers; immediate revocation; small cookies | Many services must authenticate without a shared store |
| Short-lived signed tokens | Service-to-service and mobile APIs; local verification | Long lifetimes without a revocation path |
| Pre-signed direct upload | Files above a few megabytes; mobile and slow links | Tiny payloads where an extra round trip dominates |
| Durable workflow engine | Many long, multi-step processes with timers and compensation | One or two simple flows (a state table and a scheduler suffice) |

## Failure modes and anti-patterns

- **One rendering strategy everywhere.** SSR for product pages burns ten times the CPU; CSR for
  product pages hides them from search. Prevent: choose per page type (Figure 2).
- **Personal data in a shared cache.** An account page cached at the CDN shows one user's orders to
  another. Detect: responses with personal data lacking `private` or `no-store`. Prevent: a
  cache-policy test per route.
- **Breaking the mobile app with a "small" API change.** Prevent: contract tests per supported app
  version, additive changes, usage per version before removal.
- **Tokens in script-readable storage.** One injected script steals sessions. Prevent: `HttpOnly`
  cookies through a BFF.
- **Cron on every node (or on one).** Duplicates or silent gaps. Prevent: the four run-once layers.
- **Uploads through application servers, or served before scanning.** Thread exhaustion; malware
  shared. Prevent: pre-signed multipart uploads and quarantine until scanned.
- **Workflow state in memory.** A deployment restarts every onboarding. Prevent: persisted state.
- **Tenant id from the request.** Prevent: derive it from the verified token; enforce it again in
  the database (case study 03).

## Security considerations

- **Browser and sessions:** a content security policy, output encoding, cookie flags, CSRF protection
  for cookie-authenticated writes ([application security](../security-architecture/application-security.md));
  new session id at sign-in, timeouts, revocation, refresh-token rotation for apps.
- **Mobile:** the app binary is public, so it holds no secrets and its requests are untrusted.
- **Pre-signed URLs:** short expiry, one object, one method, size and type bound, keys prefixed by
  tenant, URLs never logged in full; downloads only after authorization and scanning
  ([storage architecture](../databases-and-storage/storage-architecture.md)).
- **Configuration and jobs:** secrets in a secrets manager; flag changes audited; jobs run with
  their own least-privilege identity, and payloads carry ids, not personal data.

## Performance, reliability, and cost

- **Performance:** cached pages first; measure paint and interaction latency on real devices; ship
  less script to public pages ([scaling and optimization](../performance-and-scalability/scaling-and-optimization-techniques.md)).
- **Reliability:** public pages survive an origin outage from the CDN (serve stale on error); jobs and
  runs survive crashes through leases and idempotency.
- **Cost:** origin CPU follows the CDN miss ratio (1.1 against 11.1 cores above); direct uploads
  remove server bandwidth; each supported app version costs test time, so the window has a price.

## Hands-on lab: a nightly job that must run once

This mini-lab runs AtlasMart's supplier-statement job (AP-9 to AP-11) on three scheduler nodes with
the same 02:00 schedule, with `sqlite3` from the Python standard library as the shared database. It
compares five designs, including a crash of node A after 400 statements and a pause in which A
freezes (as in a long garbage-collection pause) and wakes after B has taken over.

1. Save the script as `nightly_once.py` and run `python3 nightly_once.py` (Python 3.10 or later).
2. For each row, explain which layer fixed the previous row's problem.
3. Change scenario 4 so the job also *sends* an email per statement. What do the 8 accepted zombie
   batches now cost, and which row prevents it?

```python
"""A nightly job that must run once: cron on every node, run keys, leases, idempotency, fencing."""
import sqlite3

JOB, DAY = "supplier-statements", "2026-12-16"
SUPPLIERS, BATCH, TICK = 1_200, 100, 5      # assumptions AP-9, AP-10: 100 statements per 5 s
LEASE, RETRY = 60, 30                       # assumption AP-11: lease; idle nodes re-check
KEY = (JOB, DAY)


def token_now(db):
    row = db.execute("SELECT token FROM runs WHERE job = ? AND day = ?", KEY).fetchone()
    return row and row[0]


def claim(db, now, lease):
    """Atomically take the run if it is new or its lease has expired; return a fencing token."""
    with db:
        if db.execute("INSERT OR IGNORE INTO runs VALUES (?, ?, 1, ?, 0)",
                      (*KEY, now + lease)).rowcount:
            return 1
        if db.execute("UPDATE runs SET token = token + 1, lease_until = ? WHERE job = ?"
                      " AND day = ? AND done = 0 AND lease_until <= ?",
                      (now + lease, *KEY, now)).rowcount:
            return token_now(db)
    return None


def write_batch(db, first, token, now, lease, fenced):
    """Write one batch and renew the lease; with fencing, refuse if a newer token exists."""
    with db:
        if fenced and token_now(db) not in (None, token):
            return False
        db.executemany("INSERT OR IGNORE INTO statements VALUES (?, ?, ?)",
                       [(s, DAY, token) for s in range(first, min(first + BATCH, SUPPLIERS))])
        db.execute("UPDATE runs SET lease_until = ?, done = ? WHERE token = ?",
                   (now + lease, int(first + BATCH >= SUPPLIERS), token))
    return True


def run(coordinate, lease, unique, fenced, failure):
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE runs (job, day, token, lease_until, done, PRIMARY KEY (job, day))")
    db.execute("CREATE TABLE statements (supplier, day, token"
               + (", PRIMARY KEY (supplier, day))" if unique else ")"))
    nodes = {n: {"token": None, "next": 0, "state": "idle"} for n in "ABC"}
    starts = stale_ok = fenced_off = 0
    for now in range(0, 400, TICK):
        for name, n in nodes.items():
            if n["state"] == "idle" and (now == 0 or (coordinate and now % RETRY == 0)):
                token = claim(db, now, lease) if coordinate else 0
                if token is not None:
                    n.update(token=token, next=0, state="running")
                    starts += 1
            if name == "A" and failure and n["state"] == "running" and n["next"] == 400:
                n["state"] = "crashed" if failure == "crash" else "paused"
            if name == "A" and n["state"] == "paused" and now == 120:
                n["state"] = "running"              # wakes up, still believing it owns the run
            if n["state"] == "running":
                if not write_batch(db, n["next"], n["token"], now, lease, fenced):
                    n["state"], fenced_off = "stopped", fenced_off + 1
                    continue
                stale_ok += coordinate and token_now(db) != n["token"]   # zombie write accepted
                n["next"] += BATCH
                if n["next"] >= SUPPLIERS:
                    n["state"] = "finished"
    rows, distinct = db.execute("SELECT COUNT(*), COUNT(DISTINCT supplier) FROM statements").fetchone()
    return starts, rows, rows - distinct, SUPPLIERS - distinct, stale_ok, fenced_off


print(f"{SUPPLIERS:,} supplier statements for {DAY}; nodes A, B, C all have the 02:00 schedule")
print("scenario                                   starts  rows  dupes  missing  zombie ok  fenced")
for label, args in [
    ("1 cron on every node, no coordination", (False, 0, False, False, None)),
    ("2 run key, no lease; A crashes at 400", (True, float("inf"), False, False, "crash")),
    ("3 run key + 60 s lease; A crashes", (True, LEASE, False, False, "crash")),
    ("4 lease + idempotent writes; A pauses", (True, LEASE, True, False, "pause")),
    ("5 lease + idempotent + fencing; A pauses", (True, LEASE, True, True, "pause")),
]:
    s, rows, dup, miss, ok, off = run(*args)
    print(f"{label:<42} {s:>6} {rows:>5} {dup:>6} {miss:>8} {ok:>10} {off:>7}")
```

Output of step 1, as run for this page (Python 3.14.7):

```text
1,200 supplier statements for 2026-12-16; nodes A, B, C all have the 02:00 schedule
scenario                                   starts  rows  dupes  missing  zombie ok  fenced
1 cron on every node, no coordination           3  3600   2400        0          0       0
2 run key, no lease; A crashes at 400           1   400      0      800          0       0
3 run key + 60 s lease; A crashes               2  1600    400        0          0       0
4 lease + idempotent writes; A pauses           2  1200      0        0          8       0
5 lease + idempotent + fencing; A pauses        2  1200      0        0          0       1
```

??? question "Hint: reading the rows"
    Row 1 sends every supplier three statements. Row 2 starts once, but nobody finishes the crashed
    run: 800 suppliers get nothing. Row 3's lease lets B take over at its first check after A's lease
    ran out (90 s), but B starts again and 400 suppliers get two statements. Row 4's keyed writes
    make B's redo harmless, yet A wakes at 120 s and has 8 batches accepted: harmless for a table,
    not for emails or payments. Row 5's fencing token rejects A's first stale batch and A stops. The
    fencing check and the write must be one transaction or one conditional statement, as here.

## Knowledge check

1. Which rendering strategy fits AtlasMart's product pages, search results, and account area, and why?
2. How many cores render product pages at sale-day peak with the CDN, and without it?
3. Name the five places application state can live, and which one is the source of truth.
4. Compare a session store and a short-lived signed token on revocation, cost, and fit.
5. Why can the mobile BFF not simply remove a field, and what three mechanisms manage that?
6. Why does a 2 GB upload go to object storage in parts, and what stops unscanned downloads?
7. Name the four layers that make a scheduled run happen once, and the failure each handles.

??? success "Answers"
    1. Static, regenerated on change and expiry (same for all, indexable, many); SSR (per query,
       indexable, cannot be built ahead); CSR in an SPA (signed in, personal, not indexed).
    2. `555 × 0.1 × 0.02 ≈ 1.1` cores with a 90% hit ratio; `555 × 0.02 = 11.1` cores without.
    3. URL, client UI state, client cache of server data, server session, domain stores (the truth).
    4. Store: instant revocation, a lookup per request, ideal for browsers behind a BFF. Token: local
       verification but no early revocation without a deny-list, so short lifetimes plus a checked
       refresh token; fits mobile and service-to-service calls.
    5. Old versions stay installed for months (up to 26 in the window). Contract tests per supported
       version, `Deprecation` and `Sunset` headers with usage measurement, a remote minimum version.
    6. One 13-minute transfer would hold a server and fail as a whole; 20 parts of 40 s retry
       independently. Quarantine until scanned, then authorized, short-lived download URLs.
    7. Run key (one node starts), lease (a crashed holder is replaced), idempotent items (a takeover
       does not duplicate output), fencing token (a paused holder cannot write after losing the lease).

## Architecture discussion questions

1. Marketing wants live stock counts on every product page. How do you keep the 60 s CDN cache?
2. AtlasMart considers replacing its native app with a PWA. Which facts would you collect, and what
   would make you say no?
3. The business portal is to be sold to other retailers as SaaS. Using case study 03, which tenancy
   model would you start with, and what changes in the upload and scheduler designs?

## Summary

Application architecture is small decisions made per page, per client, and per job. Render static
what is the same for everyone, on the server what differs per request and must be found, and in the
client what is personal. Keep one truth per piece of state and stateless servers; opaque cookies for
browsers, short-lived tokens for apps and services. Move slow work to idempotent jobs, large files to
pre-signed uploads, multi-day processes to persisted workflows, and scheduled work to run keys with
leases and fencing. Mobile adds version support across app-store lag; SaaS adds tenancy. For
AtlasMart, static product pages cut origin CPU tenfold and multipart uploads turn a 13-minute failure
into a 40-second retry.

## Related topics

- **Before:** [API design](api-design-rest-graphql-grpc-and-async-apis.md); [Caching architecture](../databases-and-storage/caching-architecture.md); [Identity and access management](../security-architecture/identity-and-access-management.md); [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md)
- **Alongside:** [E-commerce architecture](../industry-architectures/e-commerce.md); [Case study 03: multi-tenant SaaS](../end-to-end-case-studies/cs-03-multi-tenant-saas-platform-with-tenant-isolation.md); [Case study 06: notifications](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md); [Real-time systems](../emerging-architectures/real-time-systems.md); [Application design patterns](../software-architecture/application-design-patterns.md); [Job scheduler exercise](../system-design-exercises/job-scheduler.md); [Application security](../security-architecture/application-security.md)
- **Next:** [Integration architecture](integration-architecture.md); [Scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md); [Edge and distributed cloud](../emerging-architectures/edge-and-distributed-cloud.md)

## References

| Source | Type | Checked |
|---|---|---|
| web.dev, [Rendering on the Web](https://web.dev/articles/rendering-on-the-web) | Article (rendering strategies) | 2026-12-17 |
| Next.js, [Incremental Static Regeneration](https://nextjs.org/docs/app/guides/incremental-static-regeneration) | Framework documentation (origin of the ISR term) | 2026-12-17 |
| IETF, [RFC 5861: HTTP Cache-Control Extensions for Stale Content](https://www.rfc-editor.org/rfc/rfc5861) and [RFC 9111: HTTP Caching](https://www.rfc-editor.org/rfc/rfc9111) | Standards | 2026-12-17 |
| W3C, [Service Workers](https://www.w3.org/TR/service-workers/), [Web Application Manifest](https://www.w3.org/TR/appmanifest/), [Push API](https://www.w3.org/TR/push-api/) | Specifications (CRD; WD; WD) | 2026-12-17 |
| IETF, [RFC 6265: HTTP State Management Mechanism](https://www.rfc-editor.org/rfc/rfc6265), [draft-ietf-httpbis-rfc6265bis](https://datatracker.ietf.org/doc/draft-ietf-httpbis-rfc6265bis/), [RFC 7519: JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519), [RFC 8725: JWT Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725) | Standards and a draft (cookies, tokens) | 2026-12-17 |
| OWASP, [Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) | Community guidance | 2026-12-17 |
| [The Twelve-Factor App: Config](https://12factor.net/config) | Methodology | 2026-12-17 |
| The Open Group, [POSIX `crontab`](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/crontab.html) and Kubernetes, [CronJob](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/) | Standard; official documentation | 2026-12-17 |
| Martin Kleppmann, [How to do distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html) | Article (leases and fencing tokens) | 2026-12-17 |
| [Amazon S3 presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html), [Google Cloud Storage signed URLs](https://cloud.google.com/storage/docs/access-control/signed-urls), [Azure Storage shared access signatures](https://learn.microsoft.com/en-us/azure/storage/common/storage-sas-overview) | Official documentation | 2026-12-17 |
| IETF, [RFC 6455: The WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455) and WHATWG, [Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html) | Standards | 2026-12-17 |

## Review notes

- Canonical page for D05-T01. In depth: rendering per page type with AtlasMart arithmetic, sessions
  (store versus signed token), run-once scheduling (real-run mini-lab), pre-signed multipart uploads,
  and mobile API versioning against app-store lag. Shorter: frontend, backend, full-stack and BFFs,
  web and mobile, PWAs, state, configuration, background jobs, long-running workflows. Defined and
  linked: multi-tenant applications and SaaS (case study 03), real-time (real-time systems page,
  case study 06).
- New AtlasMart assumptions AP-1 to AP-12. Derived: 55.5 origin requests/s and 1.1 cores for product
  pages against 11.1 uncached; 17 min of CPU per full static build, 200 s a day per-page; 18 search
  cores at 70% CPU, 27 with zone loss; 320,000 account API calls a day; up to 26 app versions; 96,000
  pushes a day; 13 min for a 2 GB upload, 20 parts of 40 s; about 12 scan workers; a 60 s run.
- Maturity labels are this page's judgment as of 2026-12-17, not a cited ranking.
- Checks on 2026-12-17: W3C Service Workers is a Candidate Recommendation Draft (11 December 2026),
  Web Application Manifest a Working Draft (4 December 2026), Push API a Working Draft (21 November
  2026); draft-ietf-httpbis-rfc6265bis-22 is in the RFC Editor queue (IETF datatracker), so RFC 6265
  is still the published cookie standard; the Kubernetes CronJob page says two jobs or none may be
  created and jobs should be idempotent; the AWS presigned URL page title confirmed (no soft 404).
  All external links returned HTTP 200. Lab run with `.venv/bin/python` (Python 3.14.7).
- Links to real-time systems, edge and distributed cloud, and scaling and optimization techniques
  (batch 8B) resolve; the content validator checks them.
