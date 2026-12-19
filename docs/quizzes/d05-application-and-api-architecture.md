---
title: "Quiz: Application, API, and integration architecture (D05)"
description: "Twelve self-assessment questions across three levels for application, API, and integration architecture, with hidden answers and links back to the pages."
domain: "Application, API, and integration architecture"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - application-and-api-architecture
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Application, API, and integration architecture (D05)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use
AtlasMart's web shop, mobile app, and business portal, the Tracking API, and the carrier integration
from the D05 pages; nothing here tests product names or numbers you would look up in practice.

!!! abstract "Quiz facts"
    **Covers:** D05-T01 to D05-T03 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** What is hydration in server-side rendering, and what problem does ISR-style regeneration solve
that plain static site generation cannot?

??? success "Answer"
    With SSR the server builds HTML per request for a fast, indexable first paint; hydration then
    attaches client behaviour to that HTML in the browser. Static generation builds HTML ahead of time
    and serves it from a CDN almost for free, but fails when there are too many pages to rebuild or
    content changes often. ISR-style regeneration serves the stored page and rebuilds only that page in
    the background when it expires or its data changes (the `stale-while-revalidate` pattern).
    ([Application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md))

**2.** Distinguish safe from idempotent HTTP methods, and explain why a `POST` needs an idempotency key
when a correctly implemented `PUT` does not.

??? success "Answer"
    A safe method (`GET`) changes nothing. An idempotent method has the same effect whether performed
    once or several times: `PUT` and `DELETE` are, by definition, when implemented correctly. `POST` is
    neither, so a client that retries after a timeout can create a duplicate. A client-generated
    idempotency key per logical operation lets the server store the first result and replay it for
    repeats.
    ([API design: REST, GraphQL, gRPC, and async APIs](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md))

**3.** For a message schema, what do backward and forward compatibility mean, and which kinds of change
are usually safe?

??? success "Answer"
    Backward compatible: new consumers can read old data. Forward compatible: old consumers can read
    new data. Additive optional fields are usually safe in both directions; renames and type changes
    are not. The compatibility rule is stated per schema, with each version kept in a schema registry
    or versioned repository, so producers and consumers can check a change before it ships.
    ([Integration architecture](../application-and-api-architecture/integration-architecture.md))

**4.** What does a backend for frontend (BFF) own, and why is the rule "one per experience, not one per
screen"?

??? success "Answer"
    A BFF is a thin server layer owned by one client's team: it shapes domain APIs into what that
    client's screens need, trims payloads for mobile, and, for the web, holds the session cookie so
    tokens never reach browser scripts. One per experience (web shop, mobile app, partner portal)
    matches the real differences in data shape, authentication, and release cadence; one per screen
    multiplies deployables and contracts without adding any.
    ([Application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md))

## Level 2 — Apply

**5.** Search results are server-rendered at 30 ms of CPU each and peak at 420 searches per second on
sale day. Size the search rendering capacity for 70% CPU across three zones that must survive the loss
of one.

??? success "Answer"
    Busy cores at peak = 420 × 0.03 = 12.6. At 70% utilization: 12.6 ÷ 0.7 = 18 cores. With one zone
    lost, the remaining two must carry all 18, so 18 ÷ 2 = 9 cores per zone, and 3 × 9 = 27 cores on
    sale day. Search stays SSR because the long tail of queries cannot be built ahead, unlike product
    pages, which are served statically from the CDN.
    ([Application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md))

**6.** The business portal's busiest hour carries 15% of 50,000 daily uploads, and each takes 4 s to
scan. How many scan workers do you need at 70% utilization? And why does a 2 GB upload at 20 Mbit/s
use 100 MB parts rather than one pre-signed URL that lasts 15 minutes?

??? success "Answer"
    0.15 × 50,000 = 7,500 uploads in the hour, about 7,500 ÷ 3,600 ≈ 2.1 per second. Little's Law:
    2.1 × 4 s ≈ 8.3 jobs in flight, so 8.3 ÷ 0.7 ≈ 12 workers, autoscaled on queue age. One transfer
    takes 2,000 MB × 8 ÷ 20 Mbit/s = 800 s, about 13 minutes, barely inside the URL's life, and a drop
    restarts it all. With 100 MB parts there are 20 part URLs of 100 × 8 ÷ 20 = 40 s each, and a failure
    retries 40 s.
    ([Application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md))

**7.** A customer on a weak connection sends `PUT /v1/shipments/{id}/delivery-schedule` with an
`Idempotency-Key`, times out, and retries with the same key. Then a buggy client reuses that key with
a different date. What should the server do in each case, and what must be atomic?

??? success "Answer"
    The server stores the key with the result of the first execution, in the same transaction as the
    schedule change, so a crash cannot leave one without the other. For the identical retry it replays
    the stored `200` response instead of applying a second change. For the same key with a different
    body it rejects the request (reuse with a different body is an error, not a new operation). If the
    shipment has already departed, the stored or fresh answer is a `409` problem response.
    ([API design: REST, GraphQL, gRPC, and async APIs](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md))

**8.** An estate has six systems (shop, orders, warehouse, ERP, CRM, carrier), each integrated
point-to-point with every other. How many links is that, how many after a seventh system joins, and
what do a broker and an API layer each reduce?

??? success "Answer"
    N × (N − 1) ÷ 2 = 6 × 5 ÷ 2 = 15 links; with seven systems, 7 × 6 ÷ 2 = 21, so the new system
    adds six private contracts. A broker reduces transport to one connection per system (six, then
    seven). An API layer reduces the number of distinct contracts by giving each system one owned
    interface that others reuse. Either way, a catalog of flows with owners comes first.
    ([Integration architecture](../application-and-api-architecture/integration-architecture.md))

## Level 3 — Architect

**9.** The mobile team needs to change the shape of the cart response from the mobile BFF. Releases go
out every two weeks and old versions are supported for 12 months. Design how the change ships.

??? success "Answer"
    A strong answer starts from the fact that up to 52 ÷ 2 = 26 app versions may be calling the BFF.
    The change is additive (new fields or a new endpoint alongside the old shape); a contract test
    suite runs per supported version; the old shape carries `Deprecation` and `Sunset` headers; traffic
    is measured per version before removal; remote configuration can set a minimum version, used only
    for security fixes or after the window. Trade-off accepted: carrying both shapes and the test time
    per version. What would change it: a shorter support window.
    ([Application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md))

**10.** Support agents want the shipment timeline to update on screen as scans arrive, instead of
reloading. Choose the mechanism and design its behaviour under failure.

??? success "Answer"
    A strong answer picks Server-Sent Events: the updates are one-directional, server to client, over
    plain HTTP that is easy to proxy and reconnect. WebSockets only if agents must send a high volume of
    messages back. Design points: reconnection that resumes from the last event seen (a cursor or
    sequence number) so missed updates are fetched, ordering by sequence, fan-out cost per open
    connection, authorization on connect, and degrading to polling rather than to an error. Trade-off:
    long-lived connections to run. What would change it: rare updates, where polling suffices.
    ([API design: REST, GraphQL, gRPC, and async APIs](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md))

**11.** AtlasMart adopts a third-party returns SaaS that needs order and customer data and sends back
return decisions. Design the integration.

??? success "Answer"
    A strong answer classifies each flow by the four questions (latency, volume and shape, ownership,
    failure behaviour). It integrates through the vendor's supported API and webhooks, never tables,
    behind a translation layer (anti-corruption) so a vendor change is one change. It pins vendor
    versions and follows their change notices, verifies inbound webhook signatures, makes receivers
    idempotent, and adds retries, a DLQ with an owning team, and a reconciliation control. It decides
    which system owns each field, minimizes personal data, and records the flow in the catalog.
    Trade-off: a translation layer to maintain.
    ([Integration architecture](../application-and-api-architecture/integration-architecture.md))

**12.** Partner retailers ask AtlasMart to push "shipment delivered" events to their servers. Design
the outbound webhook contract, using what the inbound carrier contract taught.

??? success "Answer"
    A strong answer mirrors the inbound contract: a documented JSON body with a unique event ID, a
    timestamp and HMAC signature with a per-partner secret rotated with overlap, and at-least-once
    delivery on a published retry schedule, so partners deduplicate on the ID and acknowledge fast.
    It adds per-partner queues so one slow partner cannot delay others, a dead-letter path, additive
    changes only, and no delivery addresses (NFR-6). Trade-off: per-partner retries to operate. What
    would change it: partners without a public endpoint (polling instead).
    ([API design](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md),
    [Integration](../application-and-api-architecture/integration-architecture.md))

## Scoring yourself

- 10-12 explained without opening the answers: you are ready for the
  [databases and storage](../databases-and-storage/relational-databases-and-sql-internals.md) and
  [messaging and streaming](../messaging-and-streaming/message-queues-and-brokers.md) pages.
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 10: REST API auth and validation](../labs/lab-10-rest-api-auth-and-validation.md).
- Under 6: start again from
  [Application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md),
  run its run-once mini-lab, and do
  [Lab 04: idempotency and duplicates](../labs/lab-04-idempotency-and-duplicates.md) rather than
  reading only.

## Review notes

- Questions 5, 6, and 9 depend on the application page's assumptions AP-3, AP-5, AP-7, and AP-8 and
  on the reused 420 searches/s and 50,000 uploads a day; recheck them if those are re-tuned.
- Two figures differ between pages and are avoided. The application page assumes 40% of DAU and
  orders in the mobile app (AP-1), while the API design page's decisions table says "Mobile networks
  (70% of orders)"; these may measure different things (app versus mobile web), but a reviewer should
  confirm. The application page uses 4 notifications per order (E-13), while the integration page
  derives about 120,000 tracking notifications a day (two per delivered order); the scopes differ.
- Question 7's rejection of a reused key with a different body follows the API page's Step 5 wording;
  the page does not name a status code for it, so the answer does not either.
