---
title: "Case study 14: Enterprise API platform with authentication, quotas, and developer onboarding"
description: "Stellbrook Bank runs partner, open-banking, and internal APIs on one platform: edge gateway, FAPI 2.0 OAuth, consent, plans and quotas, a self-service portal, and contract-first change."
domain: "End-to-end case studies"
level: "Advanced"
status: Draft
estimated_time: "90-120 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D05-T02
  - D05-T03
  - D12-T02
  - D12-T04
  - D12-T08
  - D04-T04
  - D03-T02
  - D16-T05
prerequisites:
  - "API design: REST, GraphQL, gRPC, and async APIs"
  - Identity and access management
  - "Resilience mechanics: timeouts, retries, and backpressure"
  - "Exercise: design a rate limiter"
tags:
  - case-study
  - api-gateway
  - oauth
  - open-banking
  - rate-limiting
  - developer-portal
---

# Case study 14: Enterprise API platform with authentication, quotas, and developer onboarding

> A bank that opens its APIs to outsiders takes on three jobs: proving who is calling and on whose
> behalf, keeping any one caller from hurting the others or the core systems, and changing APIs
> without breaking the businesses built on them. This case builds one platform for all three, then
> breaks its most central component, the gateway, to see what the design really depends on.

!!! abstract "Case facts"
    **Level:** Advanced (Level 3 throughout) · **Time:** 90-120 minutes · **Status:** Draft ·
    **Last verified:** 2026-12-12

The case follows the [design method](../system-design-exercises/design-method.md) and applies
[API design](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md),
[Identity and access management](../security-architecture/identity-and-access-management.md),
the [rate limiter exercise](../system-design-exercises/rate-limiter.md), and
[Lab 10](../labs/lab-10-rest-api-auth-and-validation.md). Every number is a labelled **Stellbrook
assumption** (SB-n) or arithmetic from one. Payments and open-banking regulation stay at principle
level: what a regime requires is for Stellbrook to **confirm with counsel and its regulator**.

## Business context and outcome

Stellbrook Bank (fictional, `stellbrook.example`) is a mid-sized retail and small-business bank
with three kinds of API: **regulated open-banking APIs**, through which licensed third-party
providers (TPPs) read account data and initiate payments with the customer's consent (its
jurisdiction requires a dedicated interface, assumption; the bank cannot pick its users beyond
checking licenses); **partner APIs** sold under contract (accounting software, payroll providers,
an embedded-finance partner); and **internal APIs** of about 140 services (SB-12).

Today three teams run three gateway products, partner onboarding takes nine weeks of email,
partners use static API keys (two leaked in public repositories last year), and one partner's
month-end batch exhausted the account service's connection pool, slowing the bank's own mobile
app for 40 minutes. Nobody has a single list of who may call what, and customers cannot see which
providers hold access to their accounts.

The outcomes agreed with the Chief Digital Officer, the CISO, and the Head of Open Banking:

- **O-1:** sign-up to a working sandbox call in under a day, unaided; production onboarding in
  three weeks instead of nine.
- **O-2:** every external call attributable to a verified client, a product and plan, and, for
  customer data, a live customer consent.
- **O-3:** no external credential that works if copied: no shared secrets, no bearer-only tokens.
- **O-4:** one caller over its allowance cannot degrade other callers or core banking.
- **O-5:** no API change breaks a consumer without published notice and a measured migration.
- **O-6:** the regulated interface meets, and reports, the regime's availability and performance
  obligations (to be confirmed with the regulator).

## Stakeholders and users

| Stakeholder | What they need | Role in decisions |
|---|---|---|
| TPP developers (about 90 registered TPPs, SB-6) | Standard-conformant APIs, predictable limits, outage notice | Users; the regime defines much of what they may expect |
| Partner developers (60 partners, SB-7) | Fast onboarding, a sandbox that behaves like production, stable versions | Users; contracts set plans and support terms |
| Head of Open Banking (also represents customers) | Conformance, reporting, fair treatment of TPPs; customers able to see and revoke every access | **Decision maker for regulated API policy** |
| API platform team (9 engineers, SB-13) | One gateway, one portal, one pipeline they can operate | Build and run the platform |
| Domain teams (accounts, payments, lending, cards) | Publish APIs without becoming gateway experts | Own their API contracts and backends |
| CISO and fraud team | Strong client authentication, abuse detection, audit evidence | **Veto on security baseline** |
| Partnerships and finance | Plans, usage billing, partner reports | Own the commercial catalog |
| CTO | A design the teams can run with known residual risk | **Decision maker for architecture** |

## Functional requirements

1. **FR-1** Publish each API in an **API product** (operations, docs, terms) offered under
   **plans** (rate, burst, quota, price, support level).
2. **FR-2** Self-service sandbox: sign-up, client registration, test certificates and keys,
   synthetic customers and accounts, a try-it console.
3. **FR-3** Production onboarding: TPP license check or partner due diligence, contract or
   regulatory attestation, production client registration.
4. **FR-4** OAuth flows: client credentials for partner-own data; authorization code with PKCE,
   pushed authorization requests, and customer consent for customer data.
5. **FR-5** Consents: create, authorize, view, revoke, expire; customers see and revoke them in
   mobile and web banking.
6. **FR-6** Per-client and per-consent rate limits and per-plan quotas, with `429` and
   `Retry-After`.
7. **FR-7** Register, rotate, and revoke client keys and certificates; a kill switch per client.
8. **FR-8** Every API change passes linting, breaking-change detection, and contract tests;
   deprecations carry `Deprecation` and `Sunset`.
9. **FR-9** Usage analytics per client, product, and operation; partner billing exports.
10. **FR-10** Abuse detection with graded responses, from alert to suspension.

## Non-functional requirements (measurable targets)

| ID | Attribute | Target | How measured |
|---|---|---|---|
| NFR-1 | Edge availability | 99.95% monthly for production external APIs | Synthetic calls per product from two external locations; gateway SLI |
| NFR-2 | Gateway overhead | p99 ≤ 15 ms added by the gateway, excluding backend time | Gateway spans: total minus upstream time |
| NFR-3 | Regulated API performance | Account reads p95 ≤ 500 ms end to end; no slower than the same data in mobile banking (parity, assumption SB-15) | Per-operation histograms, compared daily with channel metrics |
| NFR-4 | Capacity | 3,200 requests/s at NFR-2 with one zone lost | Quarterly load test with recorded top-of-hour traffic shape |
| NFR-5 | Revocation | Consent revocation or client suspension effective at the gateway within 60 s | Synthetic revoke-then-call probe every 5 minutes |
| NFR-6 | Isolation | A client at 10× its plan raises other clients' p99 by ≤ 10% | Load test with one abusive client |
| NFR-7 | Onboarding | Sandbox credentials within 10 minutes of sign-up; first sandbox call p50 under 1 day | Portal funnel analytics |
| NFR-8 | Credentials | Zero shared secrets for external clients; certificates valid ≤ 12 months | Client registry report |
| NFR-9 | Change safety | Zero unannounced breaking changes; partner major versions supported ≥ 12 months after successor | Breaking-change gate results; version usage dashboard |
| NFR-10 | Audit | 100% of external calls logged with client, consent, plan, outcome; retained 5 years (SB-16, confirm with counsel) | Daily reconciliation of gateway logs against billing counts |

## Workload assumptions and capacity estimates

| # | Stellbrook assumption | Value |
|---|---|---|
| SB-1 | Retail customers | 1,800,000 |
| SB-2 | Share of customers with at least one open-banking consent | 15% |
| SB-3 | Active consents per consenting customer | 1.6 |
| SB-4 | Unattended refreshes per consent per day (the regime caps background access; check the real cap) | 4 |
| SB-5 | Calls per refresh (accounts, balances, transactions) | 3 |
| SB-6 | Registered TPPs / customer-present open-banking calls per day | 90 / 1,000,000 |
| SB-7 | Partners; partner calls per day | 60; 3,000,000 |
| SB-8 | Payment initiations per day; calls per initiation (consent, authorize, submit, status) | 40,000; 5 |
| SB-9 | Share of daily calls in the busiest hour | 12% |
| SB-10 | Top-of-hour factor: first minute of the busiest hour against that hour's average | 5× |
| SB-11 | Gateway CPU per request (local token check, policy, limits) / per full mTLS handshake; share of requests with a new handshake | 1.5 ms / 4 ms; 10% |
| SB-12 / SB-13 | Internal services / platform team | 140 / 9 engineers |
| SB-14 / SB-16 | Audit record per call / retention for sizing | 1.5 KB / 5 years |
| SB-15 | Parity and reporting obligations exist for the regulated interface | Confirm with regulator |

- **Consents:** 1,800,000 × 15% = 270,000 customers × 1.6 = **432,000 active consents**.
- **Unattended open-banking calls:** 432,000 × 4 × 3 = **5,184,000/day**.
- **External calls per day:** 5,184,000 + 1,000,000 + (40,000 × 5 = 200,000) + 3,000,000 =
  **9,384,000**, an average of 9,384,000 ÷ 86,400 ≈ **109/s**.
- **Busiest hour:** 12% × 9,384,000 = 1,126,080 ÷ 3,600 ≈ **313/s**.
- **Top-of-hour minute:** TPPs schedule refreshes on the hour, so 5 × 313 ≈ **1,564/s**. Design
  at 2× that: **3,128/s, rounded to 3,200/s** (NFR-4), about 30 times the daily average, created
  by clients' cron jobs rather than customers.
- **Gateway CPU:** 1.5 + 10% × 4 = **1.9 ms** per request; 3,200 × 1.9 ms = **6.1 vCPU busy**;
  ÷ 50% target utilization = 12.2 vCPU, carried by two zones if one is lost: **8 vCPU per zone**
  (two 4-vCPU instances) × 3 = 24 vCPU.
- **In flight (Little's Law):** 3,200/s × 0.25 s average time (assumption) ≈ **800** requests;
  six instances capped at 400 each (assumption) hold 2,400.
- **Token endpoint:** 432,000 × 4 refreshes + 250,000 customer-present authorizations
  (assumption) ≈ 1,978,000/day; × 12% ÷ 3,600 × 5 ≈ **330 token requests/s** at the top of the hour.
- **Limiter:** two buckets (client, consent) and a quota counter per call: **9,600 operations/s**.
- **Audit:** 9,384,000 × 1.5 KB ≈ **14.1 GB/day**, 25.7 TB raw over SB-16, about 5.1 TB at 5:1
  columnar compression (assumption).

## Constraints and assumptions

- **C-1** One region, three zones; a warm standby region (RTO 1 h, RPO 5 min, assumption).
- **C-2** The regime (assumption) names an API standard and expects a FAPI profile. Which version,
  which directory or certificate scheme identifies TPPs, and what must be reported are **for
  counsel and the regulator to confirm**.
- **C-3** Core banking has a fixed budget of 600 concurrent sessions (assumption) for all callers.
- **C-4** The existing customer IdP handles customer sign-in and step-up; no second login.
- **C-5** Twelve months to retire the old gateways; static-key partners get six months' notice.
- **C-6** Customer data stays in-country (assumption); sandbox data is synthetic, never masked
  production data.

## Architecture options considered

| Option | Summary | Strengths | Weaknesses |
|---|---|---|---|
| A. Keep three gateways, standardize policies on paper | Each team keeps its product, a shared standard for auth and limits | No migration | Three onboarding paths, three audit formats; O-2 and O-4 depend on discipline |
| B. Central edge gateway for third-party traffic, mesh for east-west, one control plane (**chosen**) | One external entry point; domain teams own contracts; the platform generates gateway config from them | One place for FAPI, consent checks, limits, audit; mesh handles internal mTLS and retries | The gateway is a shared critical dependency (see the outage); central team can become a bottleneck |
| C. Per-team gateways under shared tooling | Each domain runs its own gateway instance, platform supplies templates | Team autonomy; small blast radius per domain | Discussed under alternatives |
| D. Service mesh only, no API gateway | Expose services through the mesh ingress with mesh policies | Fewest components | No products, plans, portal, consent, or OAuth client model; see alternatives |
| E. A second, internal gateway between domains | All cross-domain calls through a central gateway | Uniform internal quotas | Extra hop and shared failure point for 140 services; the mesh already gives identity and retries |

## Chosen architecture and rationale

Option B. The rule in one sentence: **the gateway enforces what can be decided from the request
and fast local state** (who the client is, whether the token is valid and bound, which plan
applies, whether the consent is live, whether a limit is exceeded), **and nothing that needs a
backend's data** (whether this account belongs to this consent's customer is checked by the
accounts service, as in Lab 10's owner check).

**Figure 1 — System context (C4 level 1).** Stellbrook's API platform, its callers, and its neighbors.

```mermaid
flowchart TB
    TPP["Licensed TPPs<br/>account info, payment initiation"]
    PTN["Partners<br/>accounting, payroll, embedded finance"]
    DEV["Developers<br/>sandbox and portal"]
    CUS["Customers<br/>consent, revocation"]
    SB["Stellbrook API platform<br/>stellbrook.example"]
    REG["Regulator and TPP directory<br/>license status, reports"]
    CORE["Core banking and domain services"]
    TPP -->|"FAPI-profiled OAuth, APIs"| SB
    PTN -->|"OAuth, APIs, webhooks"| SB
    DEV -->|"sign-up, sandbox"| SB
    CUS -->|"authorize and revoke consent"| SB
    SB -->|"license checks, reports"| REG
    SB -->|"routed calls"| CORE
```

*Figure 1. The platform sits between three outside audiences and the bank's own services; the
regulator's directory is the source of truth for which TPPs may connect.*

**Figure 2 — Containers (C4 level 2).** Grouped by request path, identity, and developer experience.

```mermaid
flowchart TB
    subgraph EDGE["Edge (DMZ)"]
        LB["L4 load balancer<br/>TLS passthrough"]
        GW["Edge API gateway<br/>mTLS, token check, limits, audit"]
        RL[("Limiter store<br/>in-memory, replicated")]
    end
    subgraph IDN["Identity and consent"]
        AS["Authorization server<br/>PAR, token, revocation"]
        CS["Consent service<br/>consent records, customer view"]
        CIDP["Customer IdP<br/>sign-in, step-up"]
    end
    subgraph DX["Developer experience and control plane"]
        PORTAL["Developer portal + sandbox<br/>catalog, docs, keys, mocks"]
        CP["Control plane<br/>spec pipeline, gateway config"]
    end
    subgraph DOM["Domain services (mesh) and analytics"]
        ACC["Accounts and payments APIs"]
        CORE[("Core banking")]
        EV[("Usage events<br/>analytics, billing, abuse")]
    end
    EDGE ~~~ IDN
    IDN ~~~ DX
    DX ~~~ DOM
    LB --> GW
    GW --> RL
    GW -->|"mesh mTLS"| ACC
    ACC --> CORE
    AS --> CIDP
    AS --> CS
    CS -->|"revocation events"| GW
    CP -->|"signed config bundles"| GW
    PORTAL --> AS
    GW -->|"one event per call"| EV
    EV -->|"suspend or tighten"| CP
```

*Figure 2. The gateway reads only local state and pushed updates in the request path; consent
and configuration reach it as events, and usage leaves it as events.*

- **Edge API gateway** terminates client TLS (so it sees the certificate), validates
  sender-constrained tokens locally, maps client to plan, enforces limits, checks the consent
  against a pushed revocation set, routes into the mesh, and emits a usage event. Envoy-based
  gateways, Kong, or Apache APISIX can all do this; the product is not the design.
- **Authorization server (AS)** serves PAR, authorize, token, revocation, and registration;
  the **consent service** owns consents (Figure 6) and publishes revocations; the **control
  plane** turns approved OpenAPI documents and plans into signed gateway bundles (ADR-05).
- **Developer portal and sandbox** are a separate deployment with their own AS and certificate
  authority; nothing in the sandbox can reach production data (C-6).

**Figure 3 — Deployment in one region, three zones.** Trust zones match network segments.

```mermaid
flowchart TB
    DDOS["Internet via network DDoS protection<br/>L3 and L4 only"] --> LB1["L4 load balancer<br/>TLS passthrough, 3 zones"]
    subgraph DMZ["DMZ segment"]
        G1["Gateways<br/>2 per zone, zones a b c"]
        R1[("Limiter store<br/>primary + 2 replicas")]
    end
    subgraph IDS["Identity segment"]
        A1["AS + consent<br/>2 per zone"]
        D1[("Consent and client DB<br/>sync standby in second zone")]
    end
    S1["Domain services, mesh<br/>application segment, 3 zones"]
    LB1 --> G1
    G1 --> R1
    G1 --> S1
    A1 --> D1
    DMZ ~~~ IDS
```

*Figure 3. The L4 balancer passes TLS through untouched so the gateway sees client certificates;
a layer-7 CDN or WAF in front would have to forward the certificate in a trusted header, which is
weaker and is why DPoP is also offered (ADR-02).*

## Request and data flow walkthrough

### Happy path: a TPP reads balances with customer consent

**Figure 4 — Consent, authorization, and a balance read.** FAPI 2.0-style: PAR, PKCE,
private-key client authentication, certificate-bound tokens.

```mermaid
sequenceDiagram
    participant T as TPP backend
    participant C as Customer browser
    participant A as Authorization server
    participant K as Consent service
    participant I as Customer IdP
    participant G as Edge gateway
    participant B as Accounts API
    T->>A: create consent over mTLS, then PAR with consent id, PKCE challenge, client assertion
    A->>K: store consent, awaiting authorization
    A-->>T: request_uri, valid 60 s
    T-->>C: redirect with client id and request_uri
    C->>A: authorize request_uri
    A->>I: strong customer authentication
    I-->>A: customer id, authentication level
    C->>A: review TPP, data, duration, approve two accounts
    A->>K: consent authorized, accounts bound
    A-->>C: redirect with code, single use
    C-->>T: code
    T->>A: token request, code, PKCE verifier, mTLS
    A-->>T: access token 5 min bound to cert, refresh token bound to cert
    T->>G: GET balances, access token, same client cert
    G->>G: verify signature, cert thumbprint, scope, consent live, limits
    G->>B: request with client id, consent id, customer id
    B-->>G: balances, after checking account is in the consent
    G-->>T: 200, RateLimit fields
```

*Figure 4. The gateway proves the token and its binding; the accounts service proves that the
account is inside the consent. Neither check can be skipped because the other exists.*

How to read it: the authorization request never passes through the browser in editable form
(PAR), the code is useless without the verifier (PKCE), and the token is useless without the
TPP's private key (binding). The 5-minute lifetime (assumption) bounds how long a revoked consent
works if a revocation event is lost (ADR-03). Background refreshes use a refresh token bound to
the same certificate; FAPI 2.0 relies on that binding rather than on refresh-token rotation.

### Partner path: client credentials

A payroll partner calling `POST /partner/payments/v1/bulk-payments` under a business customer's
mandate (held by the payments service) uses **client credentials**: it authenticates with a
signed JWT assertion (`private_key_jwt`) or its certificate, gets a 5-minute token scoped to its
subscribed product, and calls over mTLS or with a DPoP proof. No customer consent flow is needed.

### Failure path: the gateway degrades at the top of the hour

**The trigger.** At 06:00 the limiter store's primary fails; its replica is promoted after about
20 s (assumption). The gateway's limiter client, at its library default (assumption), waits up to
2 s per call, and the limiter is called **before** routing.

**The arithmetic.** Top-of-hour traffic is about **1,564/s**; at 0.25 s per request, about **391**
are in flight. Waiting 2 s more each, Little's Law gives 1,564 × 2.25 ≈ **3,519** in flight,
above the **2,400** the six instances accept. Connections queue; the health endpoint shares the
request listener, so health checks time out; the balancer ejects two instances, raising each
survivor's load from 1,564 ÷ 6 ≈ 261/s to 1,564 ÷ 4 ≈ 391/s, and they fail next. A dependency
holding no customer data took down every external API: a classic cascading failure.

**Figure 5 — The degradation and the designed response.** Before and after ADR-04's changes.

```mermaid
sequenceDiagram
    participant T as Clients
    participant G as Edge gateway
    participant R as Limiter store
    participant B as Domain services
    Note over R: 06:00 primary fails, promotion takes about 20 s
    T->>G: 1,564 requests per second via the balancer
    G->>R: take token, client and consent
    Note over G,R: old design waits up to 2 s, in-flight 3,519 above cap 2,400
    Note over G: health checks share listener, instances ejected, cascade
    Note over G: new design, limiter deadline 5 ms
    G->>R: take token
    R--xG: no answer within 5 ms
    G->>G: breaker opens, switch to local buckets at rate divided by 6
    G->>B: route admitted requests, priority classes P0 to P2
    G-->>T: 200 for admitted, 429 or 503 with Retry-After for shed
    G->>R: probe every 2 s
    R-->>G: new primary answers in 1 ms
    G->>G: breaker closes, resume shared buckets
```

*Figure 5. With a 5 ms deadline and local fallback buckets, a limiter outage costs some precision
in limits for 20 s instead of the whole external API estate.*

**The designed behavior (ADR-04):**

- **Deadline and breaker.** A 5 ms limiter deadline out of NFR-2's 15 ms; at 20% failures in
  5 s the breaker opens and the gateway stops calling the store.
- **Fail local, not open or closed.** Each instance enforces `rate ÷ 6` and `burst ÷ 6` from its
  own memory; with connections spread, totals stay near the plan, and a client pinned to one
  instance is under-served briefly (see
  [fail open or fail closed](../system-design-exercises/rate-limiter.md#when-the-limiter-store-is-down-fail-open-or-fail-closed)).
- **Health checks independent of dependencies.** Liveness on a separate admin listener;
  readiness fails only on this instance's own saturation, so a shared cause never ejects all.
- **Priority shedding** above 80% of the concurrency cap: **P0** customer-present and payment
  calls, **P1** other production calls, **P2** unattended refreshes (`503` with `Retry-After`).
  Whether shedding TPP refreshes before the bank's own channels fits the regime's
  non-discrimination rules is for the Head of Open Banking to **confirm with the regulator**.

As designed, breakers open within a second and close at the first probe after the 06:00:20
promotion; the regulated availability SLI is unaffected. If **the whole gateway tier** fails (a
bad bundle past ADR-05's staged rollout), mobile and web banking keep working on their own edge;
external APIs are down until rollback (target 10 minutes, assumption), and contingency and
TPP-notification duties are a SB-15 question for the regulator.

## Data model and storage decisions

**Figure 6 — Consent lifecycle.** Every state change is an event the gateway and customer UI consume.

```mermaid
stateDiagram-v2
    [*] --> AwaitingAuthorization: TPP creates consent
    AwaitingAuthorization --> Authorized: customer approves
    AwaitingAuthorization --> Rejected: customer declines
    AwaitingAuthorization --> Expired: not authorized in 30 min
    Authorized --> Revoked: customer or TPP revokes
    Authorized --> Expired: end date reached
    Authorized --> Suspended: fraud or abuse hold
    Suspended --> Authorized: hold released
    Suspended --> Revoked: hold confirmed
    Rejected --> [*]
    Revoked --> [*]
    Expired --> [*]
```

*Figure 6. Only `Authorized` lets calls through; `Suspended` exists so the fraud team can stop
access without destroying the customer's grant while it investigates.*

- **Client registry and consents:** a relational database (organization, client, credential,
  subscription, plan, product, consent, consented account) with a synchronous standby; few
  writes, strong consistency, audit history, never queried in the request path. A client may hold
  several credentials at once, which is what makes rotation without downtime possible.
- **Pushed gateway state:** signed config bundles and a **revocation set** of revoked or suspended
  consents and clients, whose entries expire 10 minutes after insertion (token lifetime plus
  margin): at 10,000 revocations a day (assumption), 10,000 × 10 ÷ 1,440 ≈ 70 live entries.
- **Limiter store:** two numbers per bucket keyed by client or consent; 432,000 consent buckets ×
  64 bytes ≈ 28 MB. Daily quotas are counted from the usage stream and pushed as "over quota"
  flags, not decremented per call (ADR-04).

## API and integration contracts

| Contract | Semantics | Notes |
|---|---|---|
| `POST /par`, `GET /authorize`, `POST /token`, `POST /revoke` | OAuth endpoints per RFC 9126, RFC 6749, RFC 7009 profiles | Client authentication: `private_key_jwt` or mTLS only |
| `POST /register` | Dynamic client registration (RFC 7591) with a signed software statement | Production TPPs: statement checked against the regime's directory (confirm scheme) |
| `/open-banking/v1/...` | The regime's standard API, versioned on its timetable | No commercial plans; protective limits only |
| `/partner/accounts/v1/...`, `/partner/payments/v1/...` | Partner products, URL major versions | `Idempotency-Key` required on every `POST` |
| Rate-limit responses | `429` (RFC 6585) with `Retry-After` and `RateLimit-Policy` / `RateLimit` fields | Fields from an IETF draft (draft 12 checked), not yet an RFC |
| Errors; deprecation | Problem details (RFC 9457); `Deprecation: @<epoch>` (RFC 9745), `Sunset: <HTTP-date>` (RFC 8594), `Link` to migration guide | Linted (ADR-05); Sunset never earlier than Deprecation |
| Usage events | One per call: client, product, plan, operation, consent, status, latency, bytes | Schema-registered, additive changes only |

### Plans, token buckets, and quotas

| Plan | Rate (sustained) | Burst (bucket capacity) | Daily quota | Who |
|---|---|---|---|---|
| Sandbox | 5/s | 10 | 1,000 | Everyone, free |
| Partner Standard | 50/s | 100 | 1,000,000 | 45 partners (assumption) |
| Partner Premium | 200/s | 400 | 5,000,000 | 15 partners (assumption) |
| Open banking, per TPP | 100/s | 300 | None commercially; per-consent rules below | Every licensed TPP equally |
| Open banking, per consent | 5/s customer-present, burst 20; 4 unattended refreshes a day | | | Mirrors SB-4; confirm the regime's real cap |

**Burst versus sustained, worked.** A Standard partner's job sends 300 requests at once, then
80/s. The bucket (100 tokens, refill 50/s) admits 100 of the 300 and rejects 200 with `429`; then
50/s are admitted and 30/s rejected. Had the job started at a steady 80/s on a full bucket, the
bucket would drain at 80 − 50 = 30 tokens/s, lasting 100 ÷ 30 ≈ **3.3 s**. In any T seconds at
most burst + rate × T pass: **3,100** a minute. The daily quota binds separately: 1,000,000 ÷ 50/s
= 20,000 s, so a client at full rate **exhausts its quota in about 5.6 hours**. Rate protects the
backend second by second; quota is the commercial allowance.

**Per-client limits do not protect the backend.** Plans sum to 45 × 50 + 15 × 200 = **5,250/s**
against a 1,500/s partner budget on the accounts service (assumption): oversold **3.5×**, normal
because partners rarely peak together. C-3 is protected by an **adaptive concurrency limit** per
backend route at the gateway, shedding by priority class as backend latency rises (see
[resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)).

## Security and trust boundaries

**FAPI 2.0 as the baseline (ADR-02).** The OpenID Foundation's FAPI 2.0 Security Profile is a
**Final** specification, dated 22 February 2025 (checked on openid.net 2026-12-12). In principle it
asks for confidential clients only, PAR for every authorization request, PKCE with S256, client
authentication by mTLS or `private_key_jwt`, **sender-constrained access tokens** by certificate
binding (RFC 8705) or DPoP (RFC 9449), short code lifetimes, and restricted signing algorithms.
Stellbrook applies it to partner APIs touching customer data too: one security model to operate.
Whether the regime mandates FAPI 1.0 Advanced, FAPI 2.0, or its own profile is C-2's question.

- **mTLS binding versus DPoP.** mTLS binds the token to the TLS client certificate: simple and
  strong when TLS ends at the gateway. DPoP binds it to a key proven per request in a signed proof
  header, so it survives TLS-terminating intermediaries (partners' egress proxies); the gateway
  must then check the proof's method and URL and reject replayed proof ids.
- **Token validation** follows [the IAM page's JWT steps](../security-architecture/identity-and-access-management.md#step-6-validating-a-jwt-at-the-resource-server)
  plus the binding: the token's `cnf` claim must match the certificate thumbprint or DPoP key.
- **Object-level authorization** stays in the domain service. Broken object-level authorization
  tops the OWASP API Security Top 10 (2023); every contract suite tests it, and
  [Lab 10](../labs/lab-10-rest-api-auth-and-validation.md) shows the 401 / 403 / 404 distinction.
- **Credential lifecycle.** No shared secrets (NFR-8); clients publish a JWKS URL or register
  certificates, rotate by add-new, switch, remove-old, and are warned 30 and 7 days before expiry.
  The **kill switch** suspends a client in the control plane; the revocation set reaches every
  gateway in seconds and the AS refuses new tokens (NFR-5). Sandbox and production have different
  trust anchors, so sandbox certificates fail in production by construction.
- **Consent screens** show the TPP's registered name, plain-language scope, duration, and accounts;
  the customer's consent dashboard is the main defense against forgotten access. Rich
  Authorization Requests (RFC 9396) is one standard carrier for fine-grained consent detail.
- **Abuse detection** (FR-10) reads the usage stream: volume shifts, rising 403/404 rates
  (enumeration), DPoP replays, certificates used from new networks, consent-creation spikes, and
  payment patterns shared with the fraud team ([Case study 13](cs-13-real-time-fraud-detection-pipeline.md)).
  Responses are graded: alert, tighten plan, require step-up, suspend. Suspending a **licensed
  TPP** may carry regulatory duties: **confirm with counsel**.
- **Audit:** usage and AS events go to object-locked storage with pseudonymous customer references.

## Reliability, failover, and disaster recovery

| Failure | Detection | What happens | External impact | Meets |
|---|---|---|---|---|
| Limiter store primary lost | Limiter error rate | Figure 5: deadline, breaker, local buckets | Approximate limits for about 20 s | NFR-1, NFR-6 approximately |
| One gateway zone lost | Balancer health | Two zones carry design load (sized for it) | None at design load | NFR-1, NFR-4 |
| Authorization server down | Token error rate | Existing tokens valid up to 5 min; new authorizations and refreshes fail with `503` | Background refreshes deferred; new consents impossible | NFR-1 breached for token endpoint |
| Consent service down | Event lag, API errors | Gateway keeps last revocation set; revocations stall, so the AS stops issuing tokens for affected flows after 5 min of event lag (fail closed for new tokens) | New consents fail; reads continue up to token expiry | NFR-5 breached, noted |
| Backend slow (core banking) | Route latency | Adaptive concurrency at the gateway sheds P2 first | Background refreshes delayed | NFR-3 for P0 |
| Bad configuration bundle | Canary error rate | Staged rollout stops at first zone; automatic rollback | One zone's traffic for under 5 min | NFR-1 if caught in canary |
| Region loss | Regional health | Warm region: gateway and AS scaled up, consent DB promoted from replica | External APIs down up to 1 h (C-1) | RTO and RPO per C-1 |

AS signing keys live in an HSM-backed key service in both regions; the JWKS endpoint publishes
each next key before it signs anything, so no verifier meets an unknown `kid` after rotation.

## Scaling and performance strategy

- **Stateless gateways scale out**: no database call in the hot path, one 5 ms limiter call.
- **Connection reuse** keeps handshakes near 10% (SB-11); a connection per request costs 5.5 ms.
- **At 10×** (32,000/s): about 61 busy gateway vCPU, 96,000 limiter operations/s (shard by client
  id), and about 3,300 token requests/s, the first hard limit, since each is a signature and a write.

## Observability and operations

- **Per product and client:** rate, errors by status, gateway overhead versus upstream time,
  `429`/`503` counts, quota use, version in use; regulated reports (SB-15) from the same SLIs.
- **Paging alerts** (assumptions): overhead p99 > 15 ms for 10 minutes; a limiter breaker open
  over 60 s; revocation probe failing twice; token errors > 1% for 5 minutes; bundle rollout
  halted ([Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md)).
  A partner status page is part of the product; outage notices to TPPs may be a duty (SB-15).

## Deployment and release strategy

**OpenAPI-first pipeline (ADR-05).** A team changes an API by editing its OpenAPI document
(3.2 is current, 3.2.1 the latest patch, checked 2026-12-12):

1. **Lint** with a rule-based linter (Spectral is one open-source example): naming, RFC 9457
   errors, `401`/`403`/`429` declared, a security scheme on every operation, no personal data in
   paths or query strings, examples present.
2. **Breaking-change detection** against the last published version (removed fields, new required
   inputs, narrowed enums, changed types) fails the build unless the major version changes.
3. **Contract tests** replay the spec's examples against the service; internal consumers add
   consumer-driven contracts ([API design, Step 8](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md)).
4. **Generate and release** sandbox mocks, portal docs, changelog, and gateway routes and scopes;
   the control plane signs the bundle and rolls it out zone by zone with canary analysis.

**Versioning and deprecation policy.** Partner APIs use URL major versions, additive changes
within one ([API design, Step 6](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md#step-6-version-keep-compatibility-deprecate)).
When `v2` ships, `v1` responses carry, for example:

```http
Deprecation: @1798761599
Sunset: Fri, 31 Dec 2027 23:59:59 GMT
Link: <https://developer.stellbrook.example/migrate/accounts-v2>; rel="deprecation"
```

`Deprecation` is a structured-field date (epoch seconds, here 31 December 2026); `Sunset` is an
HTTP date at least 12 months later (NFR-9). The usage dashboard lists every client still on `v1`
for outreach at 6, 3, and 1 months. Regulated APIs follow the standard's and regulator's timetable.

## Cost model

Illustrative rate **1 vCPU-hour = 1 CU**, 730 hours a month; vCPU counts are assumptions.

| Line | Sizing arithmetic | vCPU |
|---|---|---|
| Edge gateways | Capacity section: 8 per zone × 3 | 24 |
| Authorization server | 330 token requests/s × 6 ms (assumption) ≈ 2 busy; ÷ 50% = 4, so 2 per zone for two surviving zones; doubled for PAR, authorize, and registration → 4 per zone × 3 | 12 |
| Consent service | 2 per zone × 3 | 6 |
| Limiter store | 3 nodes × 2 vCPU | 6 |
| Developer portal and sandbox (separate AS, mocks) | | 12 |
| Usage event log and analytics | | 16 |
| Abuse detection | | 8 |
| Control plane and spec pipeline runners | | 4 |
| **Always-on total** | | **88** |

- **Compute:** 88 × 730 = **64,240 CU a month**; 9,384,000 × 30 = 281,520,000 calls a month, so
  64,240 ÷ 281,520 ≈ **0.23 CU per 1,000 calls**. Storage: 14.1 GB/day, about 5.1 TB compressed
  over five years (price with the provider's calculator).

**What drives the number:** the top-of-hour minute (30 times the daily average), the handshake
rate, and, at scale, token signing. **Monetization** at principle level: usage events are rated
by plan into monthly billing exports and partner reports, reconciled daily with the audit trail
(NFR-10). Partner plans carry the platform cost; whether a bank may **charge TPPs for regulated
access** is set by the regime: **confirm with counsel and the regulator** (see
[Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| The gateway becomes a shared point of failure | Medium | High | Figure 5 design, zone sizing, staged config rollout, first-party channels on a separate edge |
| Central platform team becomes a bottleneck for 140 services | High | Medium | Spec-generated config, self-service publishing, platform reviews only for new products |
| Lost revocation event leaves a revoked consent usable | Low | High | 5-minute tokens, revocation probe (NFR-5), AS refuses refresh for revoked consents |
| Regulator interprets shedding or suspension as discrimination | Medium | High | Policies approved by the Head of Open Banking and confirmed with the regulator before use |
| Object-level authorization gap in a domain service | Medium | High | BOLA tests in every contract suite, gateway passes consent and customer ids as signed context |

## Architecture Decision Records

### ADR-01: One edge gateway for all third-party traffic; east-west through the mesh

- **Context.** Three gateways meant three security models; O-2 and O-4 need one point where
  client, consent, plan, and limits meet. The mesh already gives internal calls identity and retries.
- **Decision.** One platform-owned edge gateway tier for every external API; no internal gateway
  hop; gateway config generated from domain teams' contracts.
- **Consequences.** A heavily engineered critical dependency (Figure 5). Internal APIs are listed
  in the portal but enforced by mesh policy; first-party channels keep their own edge.

### ADR-02: FAPI 2.0 Security Profile for every external API touching customer data

- **Context.** Static keys leaked (O-3); the regime expects a FAPI profile (C-2).
- **Decision.** PAR, PKCE S256, `private_key_jwt` or mTLS client authentication; mTLS-bound tokens
  by default, DPoP for clients behind TLS-terminating proxies.
- **Consequences.** More partner integration effort, eased by client libraries and a
  conformance-tested sandbox; the gateway validates two bindings and tracks DPoP replays.

### ADR-03: Short-lived self-contained access tokens plus a pushed revocation set

- **Context.** Introspecting every call adds 3,200 AS calls/s to the hot path; long-lived JWTs
  cannot be revoked (NFR-5).
- **Decision.** 5-minute JWT access tokens (RFC 9068) validated locally; revocations pushed to
  gateways; payment submission also checks consent status in the payments service.
- **Consequences.** Revocation in seconds normally, 5 minutes worst case; 330 refreshes/s at peak.

### ADR-04: Layered limits with local fallback and priority shedding

- **Context.** Shared limiter state must not be able to take the gateway down, and per-client
  limits do not protect core banking (C-3).
- **Decision.** Per-client and per-consent token buckets in a replicated store with a 5 ms
  deadline and local `rate ÷ N` fallback; quotas from the usage stream; adaptive concurrency per
  backend route with P0-P2 shedding.
- **Consequences.** Approximate limits during store incidents; the shedding order for regulated
  traffic needs regulatory confirmation.

### ADR-05: OpenAPI-first, generated gateway configuration, published deprecation policy

- **Context.** O-5 forbids surprise breakage; hand-written gateway config drifts from services.
- **Decision.** The OpenAPI document generates docs, mocks, contract tests, and gateway config;
  lint and breaking-change gates block merges; RFC 9745 and RFC 8594 headers, 12 months to sunset.
- **Consequences.** Specs must stay accurate (contract tests enforce it); the platform runs the
  lint ruleset as a product.

## Alternative designs and why they were rejected

**Option C: per-team gateways under shared tooling.** Each domain runs its own gateway from a
platform template, with shared identity and a portal that aggregates catalogs. Rejected because
the regulated APIs need one consent check, one audit trail, and one availability report, and
nine platform engineers cannot support several fleets on different upgrade schedules. It
**wins** when domains are separate legal or regulated entities (an insurance arm, a separately
licensed payments subsidiary) with their own perimeters and auditors; when traffic profiles differ
sharply (a high-volume market-data API would dominate a shared fleet); or when teams are mature
enough to run gateways and the organization values blast-radius isolation over uniformity. The
common middle path is **one control plane with per-domain data planes**.

**Option D: service mesh only.** Expose services through the mesh ingress with mesh mTLS and
authorization policy. Rejected because the mesh has no OAuth clients, consents, plans, quotas,
portal, or deprecation headers, and outside clients are not mesh workloads. It **wins** for purely
internal platforms whose callers all have mesh identities and whose "products" are contracts
governed in code review (see [service mesh](../containers-and-kubernetes/kubernetes-networking-storage-and-service-mesh.md)).

**A managed API management service** is an implementation of Option B, not another design, judged
on FAPI conformance, mTLS passthrough, residency (C-6), and exit cost (see
[build vs buy](../architecture-fundamentals/as-is-and-to-be-architecture-gap-analysis-and-build-vs-buy.md)).

## Questions for the learner

1. TPPs move from 4 refreshes a day to 6 (SB-4). Recompute daily calls, the top-of-hour minute,
   and gateway vCPU. Does NFR-4 still hold?
2. A Premium partner sends 1,000 requests at once and then 150/s for ten minutes. How many are
   admitted in the first second, the first minute, and the ten minutes, and when does it hit its
   daily quota at that rate?
3. Argue for and against introspecting every call instead of ADR-03, using NFR-2 and NFR-5.
4. Stellbrook wants a layer-7 WAF in front of the gateway. What happens to mTLS-bound tokens, and
   what are the two ways to keep sender constraint?
5. In Figure 5, why is "fail local" better than fail open or fail closed, and when would you
   choose fail closed instead?

## Related topics

- **Before:** [API design: REST, GraphQL, gRPC, and async APIs](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md); [Identity and access management](../security-architecture/identity-and-access-management.md); [Exercise: design a rate limiter](../system-design-exercises/rate-limiter.md); [Lab 10: REST API authentication and validation](../labs/lab-10-rest-api-auth-and-validation.md); [Resilience mechanics: timeouts, retries, and backpressure](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md).
- **Alongside:** [Integration architecture](../application-and-api-architecture/integration-architecture.md); [Application security](../security-architecture/application-security.md); [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md); [Microservices architecture](../software-architecture/microservices-architecture.md); [Platform engineering](../devops-and-platform-engineering/platform-engineering.md); [Banking and finance architecture](../industry-architectures/banking-and-finance.md); [Case study 13: real-time fraud detection pipeline](cs-13-real-time-fraud-detection-pipeline.md); [Case study 15: zero-trust application architecture](cs-15-zero-trust-application-architecture.md); [Case study 18: multi-model AI gateway](cs-18-multi-model-ai-gateway.md); [Capacity estimation](../performance-and-scalability/capacity-estimation.md).
- **Next:** [application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md);
  [scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md);
  [cyber resilience](../emerging-architectures/cyber-resilience.md).

## References

| Source | Type | Checked |
|---|---|---|
| OpenID Foundation, [FAPI 2.0 Security Profile (Final)](https://openid.net/specs/fapi-security-profile-2_0-final.html) and [FAPI specifications list](https://openid.net/wg/fapi/specifications/) | Standard (status of FAPI 2.0 and 1.0 documents) | 2026-12-12 |
| IETF, [RFC 6749 OAuth 2.0](https://www.rfc-editor.org/rfc/rfc6749), [RFC 7636 PKCE](https://www.rfc-editor.org/rfc/rfc7636), [RFC 9700 OAuth 2.0 Security BCP](https://www.rfc-editor.org/rfc/rfc9700), [RFC 8705 mTLS client authentication and certificate-bound tokens](https://www.rfc-editor.org/rfc/rfc8705), [RFC 9449 DPoP](https://www.rfc-editor.org/rfc/rfc9449) | Standards (OAuth, sender-constrained tokens) | 2026-12-12 |
| IETF, [RFC 9126 PAR](https://www.rfc-editor.org/rfc/rfc9126), [RFC 7009 Token Revocation](https://www.rfc-editor.org/rfc/rfc7009), [RFC 9396 Rich Authorization Requests](https://www.rfc-editor.org/rfc/rfc9396), [RFC 7591 Dynamic Client Registration](https://www.rfc-editor.org/rfc/rfc7591), [RFC 9068 JWT access tokens](https://www.rfc-editor.org/rfc/rfc9068) | Standards | 2026-12-12 |
| IETF, [RFC 9745 Deprecation header](https://www.rfc-editor.org/rfc/rfc9745) (Standards Track, March 2025), [RFC 8594 Sunset header](https://www.rfc-editor.org/rfc/rfc8594) (Informational, May 2019) | Standards | 2026-12-12 |
| IETF, [RFC 6585 (429)](https://www.rfc-editor.org/rfc/rfc6585), [RFC 9457 Problem Details](https://www.rfc-editor.org/rfc/rfc9457), [RateLimit header fields draft](https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/) (draft 12, not an RFC) | Standards and Internet-Draft | 2026-12-12 |
| OpenAPI Initiative, [OpenAPI Specification v3.2](https://spec.openapis.org/oas/v3.2.0.html) | Specification | 2026-12-12 |
| OWASP, [API Security Top 10 (2023)](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) | Community security guidance | 2026-12-12 |

## Review notes

- Template H2s in order, then Related topics, References, Review notes. Six Mermaid figures:
  context, containers, deployment, happy and failure sequences, consent state diagram. Check
  Figures 2 and 3 (stacked subgraphs) at phone width.
- Every number is a Stellbrook assumption (SB-n, C-n, or labelled inline) or arithmetic from one.
  Recheck: 432,000 consents; 9,384,000 calls/day (109, 313, 1,564, 3,200/s); 24 gateway vCPU;
  330 token requests/s; 3,519 versus 2,400 in flight; 3.3 s, 3,100/min, 5.6 h; 3.5× oversold;
  88 vCPU, 64,240 CU, 0.23 CU per 1,000 calls; 14.1 GB/day, 5.1 TB.
- Verified today: FAPI 2.0 Security Profile (Final, 22 February 2025), Attacker Model, and
  Message Signing are Final; Grant Management and FAPI CIBA are Implementer's Drafts. RFC 9745
  (Standards Track) and RFC 8594 (Informational); RateLimit fields at draft 12; OpenAPI 3.2.1.
  All RFC numbers cited checked on rfc-editor.org.
- Open banking is generic: no jurisdiction's standard, refresh cap, parity, fee, or reporting rule
  is asserted; each is marked for counsel or the regulator. In depth: gateway placement, OAuth and
  sender constraint, limits, the gateway outage. Defined only: monetization, abuse models, RAR.
