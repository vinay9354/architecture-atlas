---
title: "Case study 04: E-commerce application with flash-sale traffic"
description: "Brisklow Outfitters sells limited-edition gear drops to crowds 70 times its normal peak: a fair virtual waiting room, admission tokens, never-oversell reservations, bot limits, and a go/no-go runbook."
domain: "End-to-end case studies"
level: "Advanced"
status: Draft
estimated_time: "90-120 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D04-T02
  - D04-T03
  - D04-T04
  - D06-T05
  - D09-T03
  - D12-T04
  - D14-T03
prerequisites:
  - E-commerce architecture
  - Consistency models, CAP, and PACELC
  - Resilience mechanics, timeouts, retries, and backpressure
  - Caching architecture
tags:
  - case-study
  - flash-sale
  - virtual-waiting-room
  - inventory-reservation
  - bot-mitigation
  - load-testing
---

# Case study 04: E-commerce application with flash-sale traffic

> Five thousand jackets, a hundred and twenty thousand people, and a start time announced a week in
> advance. A limited drop is a planned denial-of-service attack by your own customers, joined by
> bots. This case keeps the shop standing by letting people in only as fast as the buying path can
> serve them, makes the order of admission fair, and guarantees that no jacket is sold twice and no
> card is charged twice.

!!! abstract "Case facts"
    **Level:** Advanced (Level 3 throughout) · **Time:** 90-120 minutes · **Status:** Draft ·
    **Last verified:** 2026-12-12

The case follows the [design method](../system-design-exercises/design-method.md) and applies the
everyday reference architecture from [E-commerce architecture](../industry-architectures/e-commerce.md),
[Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md),
[Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md),
[Caching architecture](../databases-and-storage/caching-architecture.md), and
[Capacity estimation](../performance-and-scalability/capacity-estimation.md) without repeating them.
[Case study 10](cs-10-multi-region-disaster-recovery.md) runs a waiting room across two regions for
ticket on-sales; this case stays in one region and goes deeper on admission rate, stock, bots, and
peak operations. Every number is a labelled **Brisklow assumption** (B-1 to B-17) or arithmetic
from one.

## Business context and outcome

Brisklow Outfitters (fictional, `brisklow.example`) sells outdoor clothing and equipment online
across Europe from one warehouse. Its growth comes from **drops**: limited-edition runs (a jacket
made with a mountaineering club, a numbered trail shoe) announced to newsletter subscribers and
released at a fixed time, about twice a month.

The last drop went badly (fictional account). The product page stopped responding within a minute
of the start; the stock counter, held in a cache, let 312 more jackets be sold than existed; a
third of the units went to a handful of resellers' scripts; and the PSP throttled Brisklow's
authorizations, so customers who had waited were declined at the last step and some retried into
double authorizations. Refunds, apology vouchers, and social-media anger followed.

Outcomes agreed with the CEO, the Head of E-commerce, and the Head of Customer Service:

- **O-1:** the shop stays up during a drop, including for customers buying ordinary products.
- **O-2:** no unit is ever sold beyond stock; no customer is charged twice.
- **O-3:** customers present at the start time have an equal chance; after it, earlier arrival means
  earlier admission; customers always know where they stand.
- **O-4:** automated buying is limited enough that drop units reach real customers (NFR-7).
- **O-5:** every drop starts only after a documented go/no-go, and can be paused safely mid-drop.

## Stakeholders and users

| Stakeholder | What they need | Role in decisions |
|---|---|---|
| Drop customers | A fair chance, honest status, a checkout that works when admitted | Users; represented by the Head of E-commerce |
| Ordinary customers | The shop works during a drop | Users |
| Head of E-commerce | Sell-through, fairness, brand reputation | **Decision maker for drop policy** (limits, fairness model) |
| Customer service (20 agents, assumption) | Fewer complaints; tools to explain outcomes | Consulted |
| Platform team (5 engineers, assumption) | An operable design and a runbook | Build and run it |
| Payments lead and the PSP | Authorization rate within contract; no duplicate charges | Veto on PSP load |
| Fraud and trust analyst | Purchase limits that hold; evidence for cancellations | Owns bot policy |
| CTO | Bounded risk and cost | **Decision maker for architecture** |

## Functional requirements

1. **FR-1** Before a drop, show the drop page; from T0 − 10 minutes, place arrivals in a lobby.
2. **FR-2** At T0, give everyone in the lobby a random position; give later arrivals positions in
   arrival order; show each customer their position and an estimate.
3. **FR-3** Admit customers at a controlled rate with a signed, single-use, time-limited admission
   token; let operators change the rate or pause it.
4. **FR-4** An admitted customer presses "Buy now" on one size: the unit is held for 8 minutes while
   they pay; one hold and one order per account per drop.
5. **FR-5** Checkout charges at most once per hold, however often the customer or the network retries.
6. **FR-6** Expired holds return units to stock and the queue admits more customers for them; when no
   units and no holds remain, everyone waiting is told "sold out".
7. **FR-7** Ordinary shopping works throughout, without the queue.
8. **FR-8** After the drop, a report lists units sold per SKU, holds expired, orders cancelled for
   limit violations, and admissions per minute.

## Non-functional requirements (measurable targets)

| ID | Attribute | Target | How measured |
|---|---|---|---|
| NFR-1 | Oversell | Zero: units sold per SKU ≤ units allocated | Post-drop reconciliation of holds, orders, and stock rows |
| NFR-2 | Duplicate charges | Zero authorizations or captures beyond one per order | PSP report joined to orders by idempotency key |
| NFR-3 | Queue availability | ≥ 99.9% of joins and status polls succeed during the drop window | Edge logs |
| NFR-4 | Buying latency for admitted customers | "Buy now" p99 ≤ 500 ms; payment step p99 ≤ 3 s excluding 3-D Secure time | Server histograms |
| NFR-5 | Fairness | Lobby order is a uniform random draw; post-T0 admission order matches arrival order within one poll interval (10 s) | Queue audit log, checked after each drop |
| NFR-6 | Capacity | Edge 36,000 req/s (2× forecast); shop origin 800 req/s with one zone lost | Load test before each drop |
| NFR-7 | Bot share | ≤ 5% of drop units bought by accounts later found to break purchase limits (Brisklow target) | Post-drop trust review |
| NFR-8 | PSP load | Authorization attempts ≤ 50% of the contracted rate | PSP dashboard and Brisklow metrics |
| NFR-9 | Ordinary shopping | Non-drop product page p95 within 20% of a normal day | Real user monitoring |
| NFR-10 | Recovery | Holds and orders: RPO 0, RTO 5 min; no customer loses their queue position | Failover test before each drop |

## Workload assumptions and capacity estimates

| # | Brisklow assumption | Value |
|---|---|---|
| B-1 | Sessions on an ordinary day; share in the busiest hour | 200,000; 10% |
| B-2 | Edge requests per session; share reaching the origin | 45; 20% |
| B-3 | Ordinary orders per day | 3,000 |
| B-4 | Drop units; SKUs; top SKU's share of units and demand | 5,000; 12 (3 colours × 4 sizes); 15% |
| B-5 | Drop visitors from T0 − 10 min to T0 + 5 min; arriving in the 2 minutes around T0 | 120,000; 60,000 |
| B-6 | Waiting-page load; status poll interval | 8 edge requests; 10 s |
| B-7 | Automated traffic on top of human traffic before mitigation (last drop's logs) | +30% |
| B-8 | Per admitted customer: dynamic requests over 4 minutes; share pressing "Buy now" | 12; 60% |
| B-9 | Holds that expire unpaid; card declines; retries after a decline | 15%; 8%; 1 |
| B-10 | Hold duration; admission token lifetime | 8 min; 10 min |
| B-11 | PSP contracted authorization rate (confirm in the contract) | 100/s |
| B-12 | Row-lock time per conditional decrement (as on the consistency page) | 5 ms |
| B-13 | One shop instance (2 vCPU) at 70% CPU (load-test it) | 100 dynamic req/s |
| B-14 | One queue-service instance (2 vCPU) at 70% CPU | 1,000 joins/s |
| B-15 | Illustrative rates: compute; CDN requests | 1 vCPU-hour = 1 CU; 0.5 CU per million |
| B-16 | Drops per month; scale-up window per drop | 2; 3 hours |
| B-17 | Polls served from a CDN-cached "now serving" document, TTL | 2 s |

**Normal peak.** 200,000 × 10% = 20,000 sessions in the busiest hour × 45 ÷ 3,600 = **250 edge
req/s**, of which 20% = **50 origin req/s**. Orders: 3,000 × 10% ÷ 3,600 ≈ 0.08/s.

**The drop at the edge.** Arrivals peak at 60,000 ÷ 120 s = **500/s**; each loads the waiting page:
500 × 8 = **4,000 req/s**. At most about 100,000 people wait at once (120,000 arrivals less roughly
15,000 admitted and some who leave), polling every 10 s: **10,000 req/s**. Adding the two peaks as an
upper bound, 14,000 req/s × 1.3 (B-7) ≈ **18,000 req/s**, which is 18,000 ÷ 250 = **72× the normal
edge peak**. NFR-6 doubles it to 36,000 for headroom: a CDN's job, not the shop's.

**Without a queue (Option A).** If the 60,000 people at T0 refreshed the product page every 5 s, each
refresh costing 3 origin calls (stock, cart, price): 60,000 × 3 ÷ 5 × 1.3 ≈ **47,000 origin req/s**,
940 times the normal 50. If 10% of refreshes tried to buy, the top SKU would see 60,000 ÷ 5 × 0.1 ×
0.15 × 1.3 ≈ **234 hold attempts/s**, beyond the single-row ceiling of 1 ÷ 5 ms = **200/s** (B-12).
No affordable autoscaling closes a 940× gap in a minute.

**The admission rate** is the smallest rate every downstream constraint allows, with margin:

| Constraint | Arithmetic | Admission ceiling |
|---|---|---|
| Shop origin with one zone lost | 12 instances, 8 survive: 800 req/s − 50 normal = 750; each admitted customer makes 12 requests, so request rate = 12 × admission rate | 750 ÷ 12 ≈ **62/s** |
| PSP at 50% of contract (NFR-8) | Attempts per admitted customer: 0.6 × 0.85 × 1.08 ≈ 0.55; 50 ÷ 0.55 | ≈ 91/s |
| Top SKU row at 50% of its ceiling | Holds on it per admitted customer: 0.6 × 0.15 = 0.09; 100 ÷ 0.09 | ≈ 1,100/s |

The origin binds. With 20% margin: 0.8 × 62 ≈ **50 admissions/s** (3,000 a minute).

**At 50/s.** Customers mid-purchase (Little's Law): 50 × 240 s = **12,000**; origin load 50 × 12 =
**600 req/s** + 50 normal = 650, needing 650 ÷ 100 = 6.5 → 7 instances, and 7 must survive a zone
loss, so **4 per zone × 3 = 12 instances**. Holds: 50 × 0.6 = **30/s**, of which 4.5/s on the top
SKU (2% of its row ceiling). Authorizations: 50 × 0.55 ≈ **28/s**, 28% of the PSP contract. Queue
joins at the origin: 500 × 1.3 = **650/s**, within one queue instance (B-14); three run, one per
zone, so any two carry 2,000/s.

**Sell-through.** 5,000 units ÷ 30 holds/s ≈ **167 s** to hold every unit, after about 50 × 167 ≈
8,350 admissions. Expired holds (15%, 750 units) return over the next 8 minutes and admit about
750 ÷ 0.6 = 1,250 more. About **9,600 of 120,000** visitors (8%) get to try; demand is 24 times
supply. That ratio, not technology, is why the lottery alternative exists.

## Constraints and assumptions

- **C-1** One cloud region, three zones; a CDN with edge compute (token checks, routing) in front.
- **C-2** The shop is a modular monolith on containers with a managed relational database (primary
  plus synchronous standby); inventory is a module with its own schema.
- **C-3** The PSP supports hosted payment fields, idempotency keys, authorization then capture, and
  voids; its sandbox has rate limits, and load testing against it needs the PSP's agreement.
- **C-4** Joining a drop needs a verified Brisklow account, registered by T0 − 1 hour. Consumer-law
  questions (cancellations, limits, lottery rules) go to counsel. **C-5** Eight weeks, 5 engineers.

## Architecture options considered

| Option | Summary | Strengths | Weaknesses |
|---|---|---|---|
| A. Scale up and hope | Pre-scale everything, autoscale the rest | No new components | 940× origin gap; oversell risk stays; bots win on speed |
| B. Edge waiting room with signed admission tokens, reserve at "Buy now" (**chosen**) | Admit at the rate the buying path can carry; atomic holds | Bounded origin load; fairness defined; small new code | New critical component at T0; queue time annoys customers |
| C. Lottery (raffle) | Register during a window, draw winners, give them a purchase link | No spike at all; strongest against bots | No immediacy; slower; discussed under alternatives |
| D. Buy a hosted waiting room | A vendor's queue in front of the shop | Fast to adopt | Fairness and token rules are the vendor's; discussed under ADR-01 |
| E. Stock counter in an in-memory store | Atomic decrement in memory, orders written later | Very high decrement rate | Failover can lose or replay decrements; the last drop's oversell came from a cache counter |

## Chosen architecture and rationale

Option B. The rule in one sentence: **the queue decides how many people are buying at once, the
database decides who gets each unit, and the PSP is never asked for more than half its limit.**

```mermaid
flowchart TB
    C["Drop customers<br/>and ordinary shoppers"]
    B["Bots and scripts"]
    OPS["Drop operators<br/>(war room)"]
    BR["Brisklow Outfitters shop<br/>brisklow.example"]
    PSP["Payment service provider"]
    WH["Warehouse<br/>(existing WMS)"]
    C -->|"browse, queue, buy"| BR
    B -->|"same endpoints"| BR
    OPS -->|"admission rate, pause"| BR
    BR -->|"authorize, capture, void"| PSP
    BR -->|"orders to pick"| WH
```

*Figure 1. System context. Brisklow, its users, and its external systems.*

How to read it: bots use exactly the customers' endpoints, so no box separates them; telling them
apart is a set of controls inside the shop (Security, below).

```mermaid
flowchart TB
    subgraph EDGE["CDN and edge compute"]
        PG["Cached pages<br/>drop page, waiting page"]
        NS["Now-serving document<br/>TTL 2 s"]
        GATE["Edge gate<br/>verifies admission tokens"]
        PG ~~~ NS ~~~ GATE
    end
    subgraph ORIGIN["Origin, three zones"]
        Q["Queue service<br/>tickets, positions, tokens"]
        SHOP["Shop modules<br/>catalogue, cart, checkout"]
        INV["Inventory module<br/>conditional decrements"]
        PAYM["Payments module<br/>bulkhead to PSP"]
        Q ~~~ SHOP ~~~ INV ~~~ PAYM
    end
    subgraph DATA["Data"]
        KV[("In-memory store<br/>queue counters")]
        DB[("Relational database<br/>holds, orders, admissions")]
        AC["Admission controller<br/>rate from live signals"]
        KV ~~~ DB ~~~ AC
    end
    EDGE ~~~ ORIGIN
    ORIGIN ~~~ DATA
    GATE -->|"admitted only"| SHOP
    PG -->|"join"| Q
    Q --> KV
    Q -->|"admission log"| DB
    SHOP --> INV
    SHOP --> PAYM
    INV --> DB
    AC -->|"rate"| Q
    AC -->|"publishes"| NS
```

*Figure 2. Containers. The edge absorbs the crowd; the origin sees admitted customers only.*

How to read it: waiting customers poll the cached now-serving document, never the origin. Only
joins (650/s at peak) and admitted traffic (650 req/s) reach it.

- **Queue service.** Issues **queue tickets** (signed: drop id, ticket id, account hash, lobby draw
  or arrival sequence, expiry). In the lobby, a ticket holds a random draw; at T0 the service ranks
  the draws and each lobby client fetches its position once, with 0-30 s of client jitter. After
  T0, position = lobby size + arrival sequence from an atomic counter.
- **Admission controller.** Each second, raises "now serving" by the admission rate, but only while
  stock or active holds remain, and lowers the rate automatically if checkout p99, PSP errors, or
  database CPU cross thresholds (Figure 5). Operators can set or pause the rate.
- **Admission token.** When "now serving" passes a client's position, the client exchanges its
  ticket for an **admission token** (signed: ticket id, account, session binding, expiry 10 minutes,
  nonce). The edge gate verifies the signature statelessly on every drop request; the inventory
  module enforces single use when it creates a hold.
- **Inventory and payments modules** are the everyday shop's, with drop-specific rules: holds at
  "Buy now", one per token and account, and a concurrency limit on PSP calls.

```mermaid
flowchart TB
    U["Customers and bots"] --> CDN["CDN, WAF, edge compute<br/>36,000 req/s design"]
    CDN --> LB["Regional load balancer"]
    subgraph ZA["Zone A"]
        QA["Queue x1"]
        SA["Shop x4"]
        QA ~~~ SA
    end
    subgraph ZB["Zone B"]
        QB["Queue x1"]
        SB["Shop x4"]
        QB ~~~ SB
    end
    subgraph ZC["Zone C"]
        QC["Queue x1"]
        SC["Shop x4"]
        QC ~~~ SC
    end
    LB --> ZA
    LB --> ZB
    LB --> ZC
    ZA ~~~ DBP[("DB primary, zone A<br/>sync standby, zone B")]
    ZB ~~~ KVS[("In-memory store<br/>replica in zone C")]
```

*Figure 3. Deployment. Scaled for the drop window only.*

How to read it: shop instances scale from 3 to 12 at T0 − 1 hour (scheduled, not reactive) and back
at T0 + 2 hours. The database is sized for the ordinary shop; drop writes (about 60/s) do not move it.

## Request and data flow walkthrough

### Happy path: from the lobby to an order

```mermaid
sequenceDiagram
    participant C as Customer browser
    participant E as CDN and edge gate
    participant Q as Queue service
    participant S as Shop (checkout)
    participant I as Inventory module
    participant P as PSP
    C->>E: open drop page at T0 minus 4 min
    E->>Q: join (WAF and bot signals checked)
    Q-->>C: signed ticket with lobby draw
    Note over Q: T0, lobby draws ranked
    C->>Q: fetch position (jitter 0 to 30 s)
    Q-->>C: position 14,212
    C->>E: poll now-serving every 10 s (cache hit)
    E-->>C: now serving 14,250
    C->>Q: exchange ticket
    Q-->>C: admission token, 10 min
    C->>E: Buy now, size M, token
    E->>S: token verified at edge
    S->>I: hold, key = token nonce
    I-->>S: hold id, expires in 8 min
    C->>S: pay with hosted fields, key = hold id
    S->>P: authorize, idempotency key = hold id
    P-->>S: authorized
    S->>I: convert hold to sale
    S-->>C: order confirmed
```

*Figure 4. A customer present at T0 buys a jacket.*

How to read it: the customer talks to the origin four times before buying (join, position,
exchange, buy), each cheap; every wait is spent polling a cached document. The hold and the
authorization are keyed so a retried click finds the existing hold and authorization.

### Failure path: the PSP slows down mid-drop

At T0 + 90 s the PSP's authorization latency rises from 800 ms to 6 s. Without protection,
checkout threads fill, "Buy now" slows, customers retry, and holds expire mid-payment.

```mermaid
sequenceDiagram
    participant C as Customer
    participant S as Shop (checkout)
    participant B as PSP bulkhead (60 slots)
    participant P as PSP
    participant A as Admission controller
    participant I as Inventory module
    C->>S: pay, key = hold id
    S->>B: acquire slot
    B->>P: authorize (timeout 10 s)
    Note over P: latency 6 s, slots fill
    C->>S: pay again (double click), same key
    S-->>C: in progress, same payment
    A->>A: PSP p99 above 3 s for 30 s
    A->>A: admission rate 50 to 20 per s
    P-->>B: authorized after 6 s
    B-->>S: authorized
    S-->>C: order confirmed
    Note over I: hold extended once by 4 min while payment in flight
    A->>A: PSP p99 normal for 2 min, rate back to 50 per s
```

*Figure 5. Slow PSP, bulkhead, and automatic admission slowdown.*

How to read it: at 800 ms the PSP needs 28 × 0.8 ≈ 22 concurrent calls; at 6 s it would need
28 × 6 ≈ 170, but the 60-slot bulkhead passes only 60 ÷ 6 = 10/s. Cutting admissions to 20/s brings
attempts to 20 × 0.55 = 11/s, close to that, so a downstream slowdown becomes a longer queue instead
of failed payments. The second click reuses the hold id, so it
cannot create a second authorization (NFR-2). A hold with a payment in flight is extended once, so
the PSP's slowness does not cost the customer their unit.

## Data model and storage decisions

```mermaid
erDiagram
    DROP ||--o{ DROP_SKU : offers
    DROP ||--o{ ADMISSION : admits
    ADMISSION ||--o| HOLD : "used for"
    DROP_SKU ||--o{ HOLD : "held from"
    HOLD ||--o| ORDER : "converted to"
    DROP_SKU {
        string drop_id PK
        string sku PK
        int allocated
        int available
    }
    ADMISSION {
        string token_nonce PK
        string drop_id
        string account_id
        int position
        timestamp admitted_at
    }
    HOLD {
        string hold_id PK
        string token_nonce UK
        string drop_id
        string account_id
        string sku
        string status
        timestamp expires_at
    }
    ORDER {
        string order_id PK
        string hold_id UK
        string payment_ref
        string status
    }
```

*Figure 6. Drop data model. Unique constraints do the work that locks and caches cannot.*

How to read it: `UNIQUE(token_nonce)` on holds makes a token single-use; `UNIQUE(drop_id,
account_id)` on holds (not drawn) enforces one per account; `UNIQUE(hold_id)` on orders makes one
order per hold, which with the PSP idempotency key gives NFR-2.

**Creating a hold** is one transaction: insert the hold row (the unique constraints reject a reused
token or a second hold for the account), then
`UPDATE drop_sku SET available = available - 1 WHERE drop_id = ? AND sku = ? AND available >= 1`.
If no row is updated, the transaction rolls back and the customer sees "size sold out". The
decrement is linearizable per SKU on the primary ([consistency page](../distributed-systems/consistency-models-cap-and-pacelc.md)),
and failover goes only to the synchronous standby, so no acknowledged hold is lost (NFR-10).
**Expiry** is a job every 5 s: `UPDATE hold SET status = 'expired' ... WHERE expires_at < now() AND
status = 'held' RETURNING sku`, then increments `available` for each returned SKU in the same
transaction. Conversion and expiry both require `status = 'held'`, so a payment completing at the
instant of expiry cannot both sell and return the unit.

```mermaid
stateDiagram-v2
    [*] --> Held: Buy now, unit decremented
    Held --> Sold: payment authorized
    Held --> Held: extended once, payment in flight
    Held --> Expired: 8 min passed, unit returned
    Held --> Released: customer cancels, unit returned
    Sold --> Cancelled: limit violation found, void, unit not resold
    Expired --> [*]
    Released --> [*]
    Sold --> [*]
    Cancelled --> [*]
```

*Figure 7. Hold lifecycle.*

**Queue state** lives in the in-memory store: the arrival counter, lobby draws, and "now serving".
It is rebuildable: tickets carry their own position, and the admission log in the database records
the highest position admitted, so a lost store restarts from the log without customers losing
their place (NFR-10).

## API and integration contracts

| Contract | Semantics | Notes |
|---|---|---|
| `POST /drops/{id}/queue` | Returns a signed ticket | One active ticket per account; repeat calls return the same ticket |
| `GET /drops/{id}/now-serving` | `{now_serving, status, units_hint}` | CDN-cached 2 s with `stale-while-revalidate`; identical for everyone |
| `POST /drops/{id}/admission` | Ticket in, admission token out, once `now_serving ≥ position` | Idempotent per ticket; `429` with `Retry-After` if early |
| `POST /drops/{id}/holds` | Token and SKU in; hold id and expiry out | Idempotent on token nonce; `409` if sold out |
| `POST /checkout/{hold_id}/pay` | Hosted-field payment reference in; order out | Idempotency key = hold id, also sent to the PSP |
| Events `drop.hold.*`, `order.placed` | To fulfilment, analytics, trust review | From the outbox, at least once |

`Retry-After` and `429` follow HTTP semantics (RFC 9110, RFC 6585); the `Idempotency-Key` request
header is an IETF Internet-Draft, so Brisklow names it in its own API contract.

## Security and trust boundaries

Bot mitigation is layered, and each layer is designed to be partly defeated (principle level; see
OWASP's automated threats OAT-005 Scalping and OAT-021 Denial of Inventory):

- **Identity cost:** a verified account registered before T0 − 1 hour, one ticket per account.
  Accounts created in bulk shortly before a drop get extra scrutiny.
- **Edge controls:** WAF rules, per-IP and per-network rate limits on joins, and bot-detection
  signals at join; suspicious joins get a challenge or a lower lobby weight, never a silent
  advantage to anyone.
- **Binding:** tickets and tokens are bound to account and session, short-lived, single-use, and
  verified at the edge, so a token cannot be shared or replayed.
- **Purchase limits:** one unit per account, and per delivery address and payment instrument (the
  PSP's card fingerprint), checked at checkout.
- **After the drop:** authorize now, capture at dispatch, so the trust review can void orders that
  share addresses or cards beyond the limits before anything ships ([application security](../security-architecture/application-security.md)).

Denial of inventory is bounded by one hold per account and the 8-minute expiry. Card data stays in
PSP-hosted fields, and the pages hosting them are change-controlled for PCI DSS v4.0.1 (scope
confirmed with the acquirer; [compliance page](../security-architecture/compliance-and-regulatory-frameworks.md)).
Token signing keys sit in a key management service, rotated between drops; the queue audit log keeps
pseudonymous account ids only.

## Reliability, failover, and disaster recovery

| Failure | Detection | What happens | Customer impact |
|---|---|---|---|
| Shop instance or zone lost | Health checks | 8 of 12 instances carry 750 req/s; admission controller trims if p99 rises | Slower queue briefly |
| Database primary fails | Managed failover | Synchronous standby promoted (RTO within 5 min); admission paused until writes succeed | Queue waits; holds and orders kept (RPO 0) |
| In-memory store lost | Queue errors | Rebuilt from the admission log; tickets keep positions | A minute of "please wait" |
| PSP slow or failing | p99, error rate | Figure 5; if errors exceed 20%, pause admissions and extend holds | Longer wait; nobody double-charged |
| CDN or edge problem | Synthetic probes | Second CDN configuration on standby (assumption); otherwise pause the drop | Drop delayed, announced |
| Region lost | Provider status | Drop postponed; ordinary shop follows its DR plan ([case study 10](cs-10-multi-region-disaster-recovery.md) shows a two-region queue) | Rescheduled drop |

## Scaling and performance strategy

- **Absorb at the edge:** static pages, the waiting page, and the now-serving document are CDN hits;
  cache keys ignore cookies on these paths; request coalescing at the CDN sends at most one origin
  fetch per edge location per TTL ([caching architecture](../databases-and-storage/caching-architecture.md)).
- **Admit, do not autoscale, at T0:** origin capacity is pre-scaled to 12 instances and the
  admission rate keeps load under it ([resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)).
- **At 10× the crowd** (1,200,000 visitors) the edge carries about 180,000 req/s (a CDN contract
  question) and joins 6,500/s (7 queue instances); the origin is unchanged: the queue gets longer.
- **At 10× the stock**, admission could rise to 62/s before the origin binds; beyond that, add shop
  instances, then check the PSP (91/s) and the top SKU's row; split the row into buckets only if
  holds on it exceed 100/s.

## Observability and operations

- **War-room dashboard:** arrivals, waiting, now serving, admission rate, holds per second, units
  available and held per SKU, checkout p99, PSP p99 and error rate, database CPU, edge error rate,
  bot-signal rate at join ([monitoring page](../observability-and-sre/monitoring-alerting-and-on-call.md)).
- **Automatic controller thresholds** (Brisklow assumptions): checkout p99 > 2 s, PSP p99 > 3 s or
  errors > 5%, database CPU > 70%, each for 30 s, cut admissions by 60%; normal for 2 minutes
  restores them.

### Load testing

Before each drop (and fully before the first redesigned one), in a production-like environment:

1. **Spike test:** 1.5× B-5, 180,000 synthetic clients (750 arrivals/s), polling, with bot-like
   clients at 30%: edge error rate, join latency, and that polls stay cache hits.
2. **Admission test:** admit at 50/s and at 62/s with the full buying journey against a **PSP stub**
   with recorded latency; confirm NFR-4 and that 12 instances stay under 70% CPU.
3. **Correctness test:** 2,000 concurrent holds on a 100-unit SKU with duplicate clicks and retries:
   zero oversell, zero duplicate orders (NFR-1, NFR-2).
4. **Failure tests:** database failover, losing a zone, PSP stub at 6 s, in-memory store wiped.
5. **Integration check:** a few real sandbox authorizations at a rate the PSP has agreed to.

Synthetic users must use test accounts, and the CDN provider usually needs notice of a load test.
See [capacity estimation](../performance-and-scalability/capacity-estimation.md) and
[testing strategies](../foundations/software-testing-types-and-strategies.md).

### Go/no-go runbook

| When | Check | Go if | Owner |
|---|---|---|---|
| T − 7 days | Load and failure tests for this drop's numbers | All NFRs met; report filed | Platform lead |
| T − 24 h | Stock loaded per SKU and reconciled with the warehouse; limits configured; PSP told the drop time | Counts match; PSP acknowledged | Head of E-commerce; payments lead |
| T − 1 h | Scale-up done; tokens and keys valid; synthetic purchase end to end; change freeze in force | Synthetic purchase green | Incident commander |
| T − 10 min | Lobby open; dashboards live; war room staffed (platform, payments, trust, customer service) | No alert firing | Incident commander |
| During | Pause if PSP errors > 20%, database failover, or oversell alarm; resume after checks | Named person decides | Incident commander |
| T + 2 h | Reconciliation (NFR-1, NFR-2), trust review starts, scale down | Zero oversell, zero duplicates | Platform lead; trust analyst |

A **no-go** postpones the drop with an announcement; a **pause** stops admissions while waiting
customers keep their positions, and holds in progress are extended. Both are rehearsed
([incident management](../observability-and-sre/incident-management-and-sre-practices.md)).

## Deployment and release strategy

Code reaches production through the usual pipeline with canaries
([CI/CD page](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md)),
but a **change freeze** runs from T − 24 h to T + 2 h for the queue, shop, inventory, and payments.
Drop configuration (stock, limits, T0, admission rate) is versioned data, reviewed by two people,
loaded at T − 24 h. The queue gate is a feature flag that can route everyone to a static "drop
postponed" page; the first redesigned drop runs at half the usual stock.

## Cost model

Rates are B-15's illustrative units; quantities follow the estimates.

| Line | Arithmetic | CU per month |
|---|---|---|
| Ordinary shop origin | 3 instances × 2 vCPU × 730 h | 4,380 |
| Drop scale-up | 9 extra instances × 2 vCPU × 3 h × 2 drops | 108 |
| Queue service (drop windows only) | 3 × 2 vCPU × 3 h × 2 drops | 36 |
| CDN, ordinary traffic | 200,000 × 45 × 30 = 270M requests × 0.5 per million | 135 |
| CDN, drops | About 9,000 req/s average × 900 s ≈ 8.1M per drop × 2 × 0.5 per million | 8 |
| Load test generators | 40 vCPU × 2 h, one full test a month | 80 |
| **Total** | | **≈ 4,747** |

The drop-specific lines add 108 + 36 + 8 + 80 = **232 CU, about 5%** of the month. The expensive
parts are people: a staffed war room twice a month and the trust review. The cost the design avoids
is the last drop's: 312 oversold units refunded with vouchers, PSP fees on duplicate authorizations,
and lost trust.

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Bots farm verified accounts | High | Medium | Account-age and bulk-creation signals; post-drop voids; lottery for the most hyped drops |
| Queue service is the new single point of failure at T0 | Medium | High | Three zones, rebuildable state, pause and postpone runbook, CDN-served status |
| Admission rate mis-set by an operator | Medium | Medium | Controller caps at the computed ceiling (62/s); changes logged |
| Customers perceive the lobby draw as unfair | Medium | Medium | Published rules; NFR-5 audit; counsel reviews wording |
| PSP changes its rate limit | Low | High | Contract term; NFR-8 margin; controller reads PSP errors |

## Architecture Decision Records

### ADR-01: Edge waiting room with signed admission tokens, rate set by downstream limits

- **Context.** Drop crowds reach 72× the normal edge peak and, unqueued, 940× the origin's; autoscaling
  cannot follow and still breaks the PSP and the stock row.
- **Decision.** Build a small queue service with CDN-served status and edge-verified tokens; the
  admission rate is the minimum of the origin, PSP, and stock-row ceilings with 20% margin (50/s),
  lowered automatically on live signals. A hosted waiting room was considered and kept as plan B.
- **Consequences.** A new critical component at T0, rehearsed each drop. Customers wait minutes;
  the shop never falls over.

### ADR-02: Random order for the lobby, arrival order afterwards, one ticket per verified account

- **Context.** "First come" at T0 rewards the fastest scripts and refresh fingers by milliseconds.
- **Decision.** Everyone in the lobby before T0 gets a uniform random draw; later arrivals queue in
  arrival order behind them. Registration closes at T0 − 1 hour.
- **Consequences.** Arriving early is enough; speed at T0 buys nothing. Draws are logged for audit.

### ADR-03: Hold at "Buy now" by conditional decrement in the relational store, 8-minute expiry

- **Context.** The last oversell came from a cache counter; holds must survive failover.
- **Decision.** One transaction inserts the hold (unique per token and account) and decrements
  `available` conditionally on the primary; failover only to the synchronous standby; an 8-minute
  hold with one extension while payment is in flight.
- **Consequences.** About 30 holds/s, far under the row ceiling; the same design as the everyday shop
  ([e-commerce page](../industry-architectures/e-commerce.md)), only earlier and shorter.

### ADR-04: Idempotent checkout and a protected PSP

- **Context.** Retries during a slow PSP caused double authorizations; the PSP throttled Brisklow.
- **Decision.** Idempotency key = hold id from the browser to the PSP; one order per hold; a
  60-slot bulkhead with a 10 s timeout; no automatic retry of declines; authorize now, capture at
  dispatch.
- **Consequences.** NFR-2 holds even with double clicks and timeouts; a slow PSP lengthens the
  queue rather than failing payments.

### ADR-05: Static-first drop pages served by the CDN

- **Context.** Every personalized byte on a drop page is an origin request multiplied by the crowd.
- **Decision.** Drop and waiting pages are static, cookie-free in the cache key, warmed at T − 1 h;
  the only changing data is the 2 s now-serving document with a coarse stock hint, served with
  `stale-while-revalidate` (RFC 5861).
- **Consequences.** The stock hint can be 2 s old; the hold is the truth. Personalization waits
  until after admission.

## Alternative designs and why they were rejected

**Option C: lottery (raffle) allocation.** Customers enter during a window (say 24 hours); entries
are deduplicated and checked; at the close, a random draw picks as many winners as units (plus a
reserve list); winners get a personal purchase link valid for a few hours, and unclaimed units go
to the reserve list.

It was rejected for regular drops: Brisklow's marketing depends on the moment of release, its demand
is 24 times supply rather than hundreds, and the queue already gives present customers an equal
chance. But a lottery wins when:

- **Demand dwarfs supply** (hundreds of entries per unit): a queue makes almost everyone wait only
  to be told "sold out"; a lottery tells them by email.
- **Bot pressure is extreme:** a long entry window allows identity checks, address verification,
  and deduplication that no one-minute queue can afford.
- **Fairness must be provable:** a single audited draw is easier to explain (and to regulators, with
  counsel's review of local promotion rules) than minute-level queue logs.
- **The infrastructure must not spike:** entries trickle in over a day, purchases over hours.

Brisklow keeps the lottery for its rare, most-hyped collaborations, run on the same hold, checkout,
and limit machinery.

## Questions for the learner

1. The PSP lowers Brisklow's limit to 40 authorizations/s. Recompute the admission ceilings; which
   constraint now binds, and what rate would you set?
2. Marketing wants holds at "add to bag" for 20 minutes. Using the e-commerce page's lab and this
   case's numbers, describe what happens to sell-through and to denial of inventory.
3. Show how `UNIQUE(token_nonce)` and the conditional decrement together prevent both a replayed
   token and an oversell, with two concurrent requests on the last unit.
4. Why do polls go to a CDN-cached document instead of the queue service, and what would 10,000
   polls a second cost if they did not?
5. Design the trust review's rules for voiding orders after a drop, and explain why capture at
   dispatch makes them cheap to apply.

## Related topics

- **Before:** [E-commerce architecture](../industry-architectures/e-commerce.md); [Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md); [Resilience mechanics: timeouts, retries, and backpressure](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md); [Caching architecture](../databases-and-storage/caching-architecture.md).
- **Alongside:** [Case study 10: multi-region disaster recovery](cs-10-multi-region-disaster-recovery.md) (a two-region waiting room); [Case study 05: payment and order saga](cs-05-payment-and-order-saga-with-idempotency.md); [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md); [Network security, load balancing, and traffic flow](../networking/network-security-load-balancing-and-traffic-flow.md); [Exercise: design a rate limiter](../system-design-exercises/rate-limiter.md); [Exercise: design a distributed cache](../system-design-exercises/distributed-cache.md); [Lab 04: idempotency and duplicates](../labs/lab-04-idempotency-and-duplicates.md); [Lab 05: race condition](../labs/lab-05-race-condition.md); [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md).
- **Next:** [scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md);
  [edge and distributed cloud](../emerging-architectures/edge-and-distributed-cloud.md).

## References

| Source | Type | Checked |
|---|---|---|
| OWASP, [Automated Threats to Web Applications](https://owasp.org/www-project-automated-threats-to-web-applications/): [OAT-005 Scalping](https://owasp.org/www-project-automated-threats-to-web-applications/assets/oats/EN/OAT-005_Scalping.html), [OAT-021 Denial of Inventory](https://owasp.org/www-project-automated-threats-to-web-applications/assets/oats/EN/OAT-021_Denial_of_Inventory.html) | Threat ontology | 2026-12-12 |
| OWASP Cheat Sheet Series, [Bot Management and Anti-Automation](https://cheatsheetseries.owasp.org/cheatsheets/Bot_Management_and_Anti-Automation_Cheat_Sheet.html) | Guidance | 2026-12-12 |
| Google SRE book, [Handling Overload](https://sre.google/sre-book/handling-overload/) and [Addressing Cascading Failures](https://sre.google/sre-book/addressing-cascading-failures/) | Book chapters (load shedding, retries) | 2026-12-12 |
| IETF, [RFC 9111 HTTP Caching](https://www.rfc-editor.org/rfc/rfc9111) and [RFC 5861 Cache-Control extensions for stale content](https://www.rfc-editor.org/rfc/rfc5861) | Standards | 2026-12-12 |
| IETF, [RFC 9110 HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110) and [RFC 6585 (429 Too Many Requests)](https://www.rfc-editor.org/rfc/rfc6585) | Standards | 2026-12-12 |
| IETF HTTPAPI working group, [The Idempotency-Key HTTP Header Field](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/) | Internet-Draft (not an RFC) | 2026-12-12 |
| PCI Security Standards Council, [Document library](https://www.pcisecuritystandards.org/document_library/) | Standard publisher (PCI DSS v4.0.1) | 2026-12-12 |

## Review notes

- Seven Mermaid figures (context, containers, deployment, two sequences, ER, hold states); check
  Figures 2 and 3 (stacked subgraphs) at phone width.
- Every number is a Brisklow assumption (B-1 to B-17, plus inline: 20 agents, 5 engineers, 60-slot
  bulkhead, controller thresholds, 24-hour lottery window, standby CDN configuration) or arithmetic
  from one. Recheck: 250 and 50 req/s normal; 500 arrivals/s; 4,000 + 10,000 → 18,000 edge req/s
  (72×); 47,000 origin req/s and 234 holds/s without a queue; ceilings 62 / 91 / 1,100 per s;
  50/s admission; 12,000 in flight; 650 req/s; 12 instances; 30 holds/s; 28 authorizations/s;
  167 s; 9,600 admitted; 232 of 4,747 CU.
- Complements the e-commerce page (D26-T01), which keeps flash sales to one subsection; this case
  owns the waiting room, admission tokens, fairness, bots, load testing, and the runbook, and reuses
  the e-commerce page's reservation rule (hold late and briefly). Case study 10 covers the two-region
  queue; this case links to it rather than repeating it.
- Checks on 2026-12-12: PCI SSC document library lists PCI DSS v4.0.1 as current; OAT-005 Scalping
  and OAT-021 Denial of Inventory IDs confirmed on owasp.org (one third-party cheat-sheet copy
  numbers Denial of Inventory differently); the Idempotency-Key header is an active Internet-Draft
  (revision 09 on the datatracker), not an RFC. All external links returned HTTP 200. Lottery and
  purchase-limit rules are consumer-law questions for counsel. Bot controls are principle level only.
