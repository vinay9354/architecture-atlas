---
title: E-commerce architecture
description: "A reference architecture for online retail: bounded contexts, search versus the catalogue store, price and promotion calculation, inventory reservation, orchestrated checkout, and peak readiness."
domain: "Industry-specific solution architecture"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D26-T01
prerequisites:
  - Microservices architecture
  - Transactions, sagas, and delivery guarantees
  - Consistency models, CAP, and PACELC
  - Caching architecture
tags:
  - industry-architectures
  - e-commerce
  - inventory-reservation
  - pricing-and-promotions
  - checkout
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# E-commerce architecture

> An online shop looks like a website with a database behind it. Underneath are a dozen businesses
> with different rules: a catalogue read millions of times and changed thousands, a price that
> depends on who is buying and what else is in the basket, stock that must never be promised twice,
> and a checkout that crosses four owners of data while the customer waits. This page draws the
> reference architecture and shows where the hard problems sit.

!!! abstract "Page facts"
    **Level:** Intermediate (the capabilities and their owners are Level 1; reservation, pricing
    order, and checkout steps are Level 2; context boundaries, consistency choices per capability,
    and peak readiness are Level 3) · **Status:** Draft · **Time:** 60-75 minutes ·
    **Last verified:** 2026-12-12

## Learning objectives

After this page you should be able to:

- Name the core capabilities of an e-commerce platform, the bounded context that owns each, and the
  non-functional requirements that differ between them.
- Explain why search runs on a separate index fed from the catalogue store, and design the feed.
- Calculate a cart price through an explicit pipeline of prices, promotions, allocation, and tax.
- Choose where and for how long to reserve stock, and defend the choice with numbers.
- Design checkout as an orchestrated workflow with idempotency, and plan a platform's peak readiness.

## Prerequisites

- [Microservices architecture](../software-architecture/microservices-architecture.md) — bounded
  contexts and AtlasMart's order-domain context map, which this page extends to the whole shop.
- [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md)
  — the orchestrated checkout saga, compensations, and idempotency keys.
- [Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md)
  — the linearizable per-SKU decrement used for reservations.
- [Caching architecture](../databases-and-storage/caching-architecture.md) — cache-aside, TTLs, and
  stampedes, which product pages lean on.

## The problem this solves

Most shops start as one application and one relational database. It works until three pressures
meet. Browsing grows far faster than buying (AtlasMart has 400,000 daily active users and 60,000
orders a day), so the database that must commit orders spends its time answering "waterproof
jackets under 100 euros". Teams multiply, and a promotion release waits behind a fraud fix. And sale
days triple traffic and raise checkouts to twenty times their average, exactly when an outage costs
most. The reference architecture splits the shop along business capabilities, gives each the store
and consistency model it needs, and puts most reads on copies (search indexes, caches, a CDN) so that
the few strongly consistent operations, reserving stock and taking payment, keep their capacity.

## What it is

An **e-commerce architecture** is the set of capabilities, data stores, integrations, and runtime
paths that let customers find products, decide, pay, and receive them, and let the business manage
catalogue, prices, stock, and orders. Its defining non-functional requirements differ sharply by
capability, which is why one database and one availability target never fit:

| Capability group | Dominant requirement | Typical consistency | Typical scale shape |
|---|---|---|---|
| Browse: catalogue pages, search, recommendations | Latency and availability; stale by seconds is fine | Eventual | Highest read volume; spiky; cacheable |
| Decide: cart, pricing, promotions | Correct totals; fast recalculation | Strong per cart; price data eventual within minutes | Moderate; every cart change recalculates |
| Buy: checkout, inventory reservation, payment | Never oversell, never double-charge, auditable | Linearizable per SKU; idempotent steps | Lowest volume; most valuable; peaks 20× on sale days |
| After the purchase: orders, fulfilment, notifications, returns | Durability, traceability, eventual completion | Eventual between contexts, strong inside each | Steady; driven by order count |

**Standard integrations:** a payment service provider (PSP) with hosted fields and tokens, carriers,
a warehouse management system (WMS), tax calculation, messaging providers, a product information
management (PIM) system, marketplace feeds, and analytics. Card payments bring PCI DSS (v4.0.1) and,
in the EU, PSD2 strong customer authentication; personal data brings GDPR (see Security).

## Mental model

Picture a department store. The shop floor is browsing, price labels and "3 for 2" signs are
pricing, the basket is the cart (nothing promised), and the till is checkout: the clerk checks the
price, takes the item off the shelf, takes the money, and prints the receipt, in that order.

**Where the analogy breaks:** a basket physically holds the item; online, ten thousand people can put
the last jacket in their cart at once, so the shop must decide when one of them really holds it. And
a real till sees the shelf; an online checkout sees a count that the product page showed seconds ago.

## Key terms

| Term | Meaning on this page |
|---|---|
| SKU (stock keeping unit) | One sellable variant (size and colour of a product), the unit of stock and price |
| Product information management (PIM) | The system of record for product content: titles, attributes, images, categories |
| Cart (basket) | A customer's list of intended purchases, with no stock promise and no price promise |
| Price quote | A priced cart, with the versions of prices and promotions used and an expiry |
| Promotion | A rule that changes a price under conditions (item, threshold, bundle, coupon, customer group) |
| Stock reservation (hold) | A time-limited claim on units, made atomically, released on expiry or converted on order |
| Available to sell (ATS) | On-hand units minus reservations, allocations, and safety stock |
| Checkout orchestrator | The component that runs pricing, reservation, payment, and order creation as one workflow |
| Distributed order management (DOM) | Choosing which location fulfils each order line when stock sits in several places |
| Peak readiness | The planned capacity, tests, freezes, and runbooks that prepare a shop for its busiest days |

## How it works

### The reference architecture and its bounded contexts

Each capability is a bounded context with one owning team and one system of record. Reads flow out
to copies, writes stay with the owner, and contexts talk through events except where a customer waits.

```mermaid
flowchart TB
    subgraph BROWSE["Edge and browse"]
        CDN["CDN, WAF,<br/>API gateway, BFFs"]
        CAT["Catalogue<br/>(from PIM)"]
        SRCH["Search<br/>+ index"]
        REC["Recommendations"]
        CDN ~~~ CAT ~~~ SRCH ~~~ REC
    end
    subgraph BUY["Decide and buy"]
        CART["Cart"]
        PRICE["Pricing and<br/>promotions"]
        CHK["Checkout<br/>orchestrator"]
        INV["Inventory"]
        PAY["Payments<br/>(PSP adapter)"]
        CART ~~~ PRICE ~~~ CHK ~~~ INV ~~~ PAY
    end
    subgraph AFTER["After the purchase"]
        OMS["Order management"]
        FUL["Fulfilment and WMS"]
        CUST["Customers"]
        NTF["Notifications"]
        OMS ~~~ FUL ~~~ CUST ~~~ NTF
    end
    LOG[("Event log: integration events")]
    BROWSE ~~~ BUY
    BUY ~~~ AFTER
    AFTER ~~~ LOG
    CDN --> SRCH
    CDN --> CART
    CART --> PRICE
    CHK --> PRICE
    CHK --> INV
    CHK --> PAY
    CHK -->|"OrderPlaced"| OMS
    OMS --> FUL
    CAT -->|"product and price events"| LOG
    LOG --> SRCH
```

*Figure 1. Reference architecture (C4 container level). Grouped by the customer's journey.*

How to read it: only the checkout orchestrator calls other contexts synchronously, and only for steps
a customer waits on. Browse services are fed by events, so a slow catalogue never slows search, and
a slow search never stops a checkout.

| Context | System of record for | Publishes | Needed for checkout? |
|---|---|---|---|
| Catalogue | Products, SKUs, attributes, categories, media references | `ProductChanged`, `PriceListChanged` | No: checkout uses the price quote |
| Search | Nothing (a derived index) | Query and click logs | No |
| Cart | Carts and their lines | `CartChanged` (analytics) | Yes, read only |
| Pricing and promotions | Price lists, promotion rules, coupons, price history | `PromotionPublished` | Yes |
| Inventory | Stock per SKU and location, reservations | `StockChanged`, `StockLow` | Yes |
| Payments | Payment intents, PSP tokens, authorization and capture state | `PaymentAuthorized`, `PaymentCaptured` | Yes |
| Order management | Orders, lines, status, ownership | `OrderConfirmed`, `OrderShipped`, `OrderCancelled` | Yes (receives the order) |
| Customers | Accounts, addresses, consents, loyalty | `CustomerChanged`, consent events | Only for signed-in checkout |

### Catalogue

The catalogue holds what a product *is*: title, attributes, category, images, and the SKUs it sells
as. Merchandisers edit it in a PIM; the catalogue service validates, versions, and publishes it.
Reads vastly outnumber writes, so it is a **publishing system**: changes produce events and rendered
documents, every reader (search, product pages, marketplace feeds, schema.org `Product` structured
data) works from a copy, and images go to object storage behind the CDN.

### Search

Search answers free-text queries with facets (size, price band), typo tolerance, synonyms, and
ranking. A `LIKE '%jacket%'` query on the catalogue database scans, ignores relevance, and competes
with order writes, so search runs on an **inverted-index engine** (Apache Lucene underlies several
open-source options) as a derived store.

```mermaid
flowchart TB
    PIM["PIM and admin edits"] --> CS[("Catalogue store<br/>system of record")]
    CS -->|"outbox"| EL[("Event log")]
    PR["Pricing and inventory<br/>price and in-stock changes"] --> EL
    EL --> IX["Indexer<br/>denormalize, enrich"]
    IX -->|"partial updates, seconds"| SI[("Live index<br/>behind an alias")]
    CS -->|"nightly full rebuild"| NI[("New index")]
    NI -->|"alias swap after checks"| SI
    SI --> Q["Search API<br/>query, facets, ranking"]
```

*Figure 2. Search as a derived index of the catalogue. The catalogue is the truth; the index can always be rebuilt.*

How to read it: incremental events keep the index fresh within seconds; a periodic rebuild into a new
index, switched by an alias swap, repairs drift and lets mappings change. Price and stock in results
are *hints*: cart and checkout re-read both from their owners.

The design questions are **freshness** (price and stock within a minute), **relevance** (text match
plus business signals, measured with click and conversion data), and **sizing** (by queries per
second far more than by data). Hybrid keyword and semantic retrieval works as on the
[retrieval page](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md); search
architecture in general is on the [search architecture page](../emerging-architectures/search-architecture.md).

### Cart

A cart is a small document keyed by cart id (and customer id once signed in) with lines of SKU and
quantity; it holds neither price nor stock. A key-value or document store with a TTL of weeks suits
it. **Merging** at sign-in unions the guest and saved carts, taking the larger quantity (an
application-level merge, as on the [consistency page](../distributed-systems/consistency-models-cap-and-pacelc.md)).
Every change and view re-prices the whole cart, so cart volume sets pricing's load.

### Pricing and promotions

Price is computed, not stored. A **pricing pipeline** runs in a fixed, documented order, because the
order changes the total:

1. **Base price** per SKU from the active price list (country, currency, channel).
2. **Customer price** (group, contract, or member price) if one applies.
3. **Item promotions** ("20% off outerwear"), with exclusivity and priority rules.
4. **Cart promotions** on the subtotal *after* item promotions (thresholds, bundles, coupons), with
   stacking limits.
5. **Allocation** of each cart-level discount to lines, pro rata, so a return refunds the right amount.
6. **Shipping** charges and shipping promotions.
7. **Tax**: EU consumer prices are tax-inclusive; the tax part is derived per line by rate and
   destination.
8. **Rounding** per line to the currency's minor unit, with the remainder placed by a fixed rule.

The result is a **price quote**: totals, per-line amounts, the versions of every price and promotion
used, and an expiry. Checkout accepts a quote only if it is unexpired and its versions are current;
otherwise it re-prices and shows the change. The quote becomes the order's **price snapshot**, the
only answer to "why did I pay this?".

Promotions are configured by merchandisers, so they need validation, preview, scheduled activation,
and a kill switch, like any release. And EU law (Article 6a of Directive 98/6/EC, inserted by
Directive (EU) 2019/2161) requires an announced price reduction to state the prior price, in
principle the lowest price in at least the 30 days before it, which makes **price history** a
queryable record per SKU; how the rule applies to a given promotion is for counsel.

### Checkout

Checkout turns a cart into an order across contexts while the customer waits, so it is
**orchestrated**: a checkout orchestrator holds a state machine per session, calls each owner with an
idempotency key, and compensates on failure (step order and compensations are on the
[transactions page](../distributed-systems/transactions-sagas-and-delivery-guarantees.md)).

```mermaid
stateDiagram-v2
    [*] --> Quoted: price cart, quote with expiry
    Quoted --> Quoted: cart changed, re-price
    Quoted --> Reserved: reserve stock for every line
    Reserved --> Authorized: PSP authorizes amount
    Authorized --> Placed: order created (pivot)
    Placed --> [*]
    Quoted --> Expired: quote expiry
    Reserved --> Released: payment declined, timeout, or hold expiry
    Authorized --> Voided: order creation failed before pivot
    Voided --> Released
    Released --> [*]
    Expired --> [*]
```

*Figure 3. Checkout session states. Each transition is one owned step; expiry and failure paths release what was taken.*

How to read it: before the pivot (order creation) every failure undoes itself and the customer is
told nothing was charged; after it, problems are fixed forwards. The quote step adds to the
transactions page's saga: the customer agrees to a price before anything is reserved.

Three properties are non-negotiable: one **idempotency key per checkout** from the client, so a
double-click or retry returns the same order; a **deadline per step** (AtlasMart: 200 ms to reserve,
1.5 s to authorize, on the [microservices page](../software-architecture/microservices-architecture.md));
and a **reconciliation job** that finishes or undoes checkouts stuck between states.

### Inventory

Inventory owns stock per SKU and location. **Available to sell** is on-hand minus reserved,
allocated, and safety stock. The **inventory reservation problem** has three parts:

1. **Atomicity.** Two shoppers must not both take the last unit. A conditional decrement
   (`UPDATE ... SET available = available - 1 WHERE sku = ? AND available >= 1`) is atomic and
   linearizable per SKU; read-then-write in application code is not ([Lab 05](../labs/lab-05-race-condition.md)).
2. **When.** At add-to-cart, most held units are never bought; at payment, two customers can pay for
   one unit; most shops reserve at checkout start.
3. **How long.** Longer than a normal payment (including a 3-D Secure challenge) and not much more,
   because an abandoned hold hides stock from the next customer. The lab measures this.

Product pages show stock as a cached hint ("only 3 left"); the reservation is the only strongly
consistent read. One SKU row serializes its reservations, capping a hot SKU at about the inverse of
the lock time (200 a second at 5 ms, per the consistency page); splitting its stock across rows is
the fix, worked through for a flash sale in [case study 04](../end-to-end-case-studies/cs-04-e-commerce-with-flash-sale-traffic.md).

### Payments

Payments owns payment intents and the PSP conversation. Card details go into **PSP-hosted fields**,
so card numbers never reach the shop and PCI DSS scope shrinks (the hosting pages still count).
The usual sequence is **authorize at checkout, capture at dispatch**, so an unfulfillable order is
voided, not refunded. Every call carries an idempotency key; PSP webhooks are verified and
deduplicated. Payments is its own service because its security scope differs;
[case study 05](../end-to-end-case-studies/cs-05-payment-and-order-saga-with-idempotency.md) goes deep.

### Orders

Order management records the confirmed order: lines, price snapshot, payment references, status, and
ownership. It answers "what did we promise?", so its writes are strongly consistent and its status
history append-only. Checkout is its only writer; it drives fulfilment, capture, notifications, and
tracking through events, and customer order views are read models built from them.

### Distributed orders

"Distributed orders" means two things. Inside the platform, an order *is* a distributed transaction
across checkout, inventory, payments, and order management, handled by the saga above. Across the
supply chain, **distributed order management (DOM)** chooses which warehouse, store, or marketplace
seller fulfils each line: it scores locations by stock, distance, cost, and promised date, may split
shipments, and reallocates when a location cannot pick. Inventory becomes a number per SKU per
location, and the product page's delivery promise becomes a calculation. With one distribution
centre AtlasMart does not need DOM yet; the [logistics page](logistics-and-supply-chain.md) covers
fulfilment networks.

### Customers

The customer context owns accounts, addresses, consents, and loyalty; sign-in follows the
[IAM page](../security-architecture/identity-and-access-management.md). Personal data concentrates
here: other contexts hold a customer id and copy an address only as an order snapshot. Consents
(marketing, personalization) are events every context obeys.

### Recommendations

Recommendations ("also bought", "for you") are a read-mostly service: lists computed offline,
blended with fresh signals (session views, stock) at request time, served from an in-memory store
with a fallback to popular items. The [recommendation engine exercise](../system-design-exercises/recommendation-engine.md)
designs it for AtlasMart. Architecturally it must be optional: a product page renders without it.

### Notifications

Order confirmations, dispatch and delivery notices, refunds, back-in-stock alerts, and cart reminders
are triggered by events. Transactional messages must arrive once and quickly; marketing obeys consent
and frequency caps. The service deduplicates on a deterministic key (order id plus event type);
[case study 06](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md) builds one.

### Flash sales

A **flash sale** or limited drop sells a small, fixed quantity at a set time, so demand arrives in
minutes and exceeds supply many times over. It adds a virtual waiting room that admits shoppers at
the rate the buying path can carry, split stock for hot SKUs reserved at a short "buy now" hold,
admission control in front of checkout and payment, and bots as the main adversary.
[Case study 04](../end-to-end-case-studies/cs-04-e-commerce-with-flash-sale-traffic.md) treats it in
full; this page keeps to the everyday platform.

### High traffic

Ordinary high traffic is handled by Figure 1's shape: the CDN serves pages, images, and scripts;
product pages cache HTML briefly and fetch price and stock hints separately; search and
recommendations scale out; the buying path is sized for its own, much smaller, peak. **Peak
readiness** is a programme: forecast per path, load test with margin, pre-scale what cannot
autoscale fast (databases, search replicas), freeze risky changes, rehearse degraded modes, and staff
a war room with go/no-go criteria (see the [estimation page](../performance-and-scalability/capacity-estimation.md)
and the [resilience page](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)).

## Worked example: AtlasMart's commerce platform on sale day

AtlasMart's order-tracking estate is designed in earlier sections; here the whole shop is placed on
the reference architecture and checked against its sale day. Assumptions new to this page are
numbered E-1 to E-13; others are cited to the page that set them.

| # | Assumption | Value |
|---|---|---|
| E-1 | Share of DAU who create or change a cart; changes per cart | 40% (160,000 carts a day); 4 |
| E-2 | Carts that start checkout; checkout starts that complete | 50% (80,000); 75% (60,000 orders) |
| E-3 | Pricing calls per cart change (the change plus a cart view) | 2 |
| E-4 | Sellable variants per product | 3 (so 150,000 SKUs) |
| E-5 | Indexed document per product | 8 KB |
| E-6 | One search node at 70% CPU (to be load-tested) | 150 queries/s |
| E-7 | Catalogue and price updates: ordinary day; sale-day eve | 10,000; 50,000 |
| E-8 | Active promotion rules on sale day; cart pricing p99 budget | 400; 50 ms |
| E-9 | Doorbuster SKU: units; shoppers in the first two hours; share of sale-day checkout starts | 300; 1,500; 20% |
| E-10 | Illustrative VAT rate in the pricing example | 20% |
| E-11 | Product page HTML TTL at the CDN; hit ratio; stock-hint TTL | 60 s; 90%; 10 s |
| E-12 | Readiness margin: load test at this multiple of the sale-day forecast, CPU below 70% | 1.5× |
| E-13 | Notifications per order (confirmed, payment receipt, dispatched, delivered) | 4 |

### Load per path

Peak factors come from the pages that set them: search ×5 daily and ×3 on sale day
([application design exercises](../system-design-exercises/application-design-exercises.md)),
product views ×4 and ×3 ([recommendation exercise](../system-design-exercises/recommendation-engine.md)),
checkout ×20 the average on sale day ([transactions page](../distributed-systems/transactions-sagas-and-delivery-guarantees.md)).

| Path | Daily volume | Average | Sale-day peak | Readiness test (×1.5) |
|---|---|---|---|---|
| Search queries | 400,000 × 6 = 2,400,000 | 28/s | 28 × 5 × 3 ≈ 420/s | 630/s |
| Product page views | 4,000,000 | 46/s | 46 × 4 × 3 ≈ 555/s | 830/s |
| Cart changes | 160,000 × 4 = 640,000 | 7.4/s | 7.4 × 5 × 3 ≈ 111/s | 167/s |
| Pricing calls | 640,000 × 2 = 1,280,000 | 14.8/s | 14.8 × 15 ≈ 222/s | 333/s |
| Checkout starts | 80,000 | 0.93/s | 0.93 × 20 ≈ 19/s | 28/s |
| Orders (checkouts completed) | 60,000 | 0.69/s | ≈ 14/s | 21/s |
| Notifications | 60,000 × 4 = 240,000 | 2.8/s | Queued; not on the request path | — |

What the table says: the browse paths carry about 97% of peak requests (420 + 555 + 222 = 1,197 of
about 1,230/s, with cart changes counted through the pricing calls they trigger), and the buying path
19 + 14 = 33/s. The architecture's job is to keep the first number away from the stores that serve the second.

### Search versus the catalogue store

- **Data:** 50,000 × 8 KB = **400 MB** of index: one shard, a full copy on each node.
- **Queries:** 630/s ÷ 150/s per node = 4.2, so **5 nodes** across three zones; losing a zone leaves
  at least 3 (450/s, above the 420/s peak). An ordinary day (140/s) needs 3, so replicas are added
  the day before: copying an index takes minutes.
- **Freshness:** 50,000 sale-eve updates average 0.6/s; the risk is one bulk publish of 40,000 price
  changes, so the indexer is rate-limited and the nightly rebuild repairs misses.

### Price and promotion calculation

A cart on sale day: a rain jacket at EUR 120.00, three pairs of socks at EUR 8.00, a backpack at
EUR 60.00 (prices include VAT). Active promotions: 20% off outerwear (item level) and EUR 10.00 off
orders of EUR 150.00 or more (cart level). Following the pipeline:

1. Item promotion: jacket 120.00 × 0.8 = **96.00**; socks 24.00; backpack 60.00.
2. Cart promotion on the discounted subtotal: 96.00 + 24.00 + 60.00 = 180.00 ≥ 150.00, so −10.00,
   total **170.00**. (An outerwear-only cart listed between 150.00 and 187.50 qualifies on the list
   subtotal but not on the discounted one: the order is a business rule to write down.)
3. Allocation of the 10.00 pro rata: jacket 96/180 × 10 = 5.33, socks 24/180 × 10 = 1.33, backpack
   60/180 × 10 = 3.33; sum 9.99, so the 0.01 remainder goes to the largest line: jacket **5.34**.
   Line totals: 90.66, 22.67, 56.67 = 170.00. Returning the jacket refunds 90.66, not 96.00.
4. Tax (E-10): 170.00 × 20 ÷ 120 = **28.33** VAT inside the total.
5. Prior price: the product page may say "was 120.00" only if 120.00 was the lowest price of the
   jacket in the previous 30 days, read from price history.

At 222 calls/s and 400 rules (E-8), the engine holds published rules in memory indexed by SKU and
category, so a cart meets tens of candidate rules, not 400, and no call reads a database.

### Inventory reservation

AtlasMart reserves at **checkout start** for **15 minutes** (the transactions page's assumption;
the lab supports both). Load on the inventory primary at sale peak:
19 checkout starts/s × 3 lines = **56 reservations/s**, plus releases from the 25% that abandon,
0.25 × 19 × 3 ≈ **14/s**, about 70 row updates a second across 150,000 SKUs. The doorbuster (E-9)
appears in 20% of checkout starts: 0.2 × 19 ≈ **3.8 reservations/s** on one row, about 2% of the
200/s single-row ceiling. AtlasMart needs no stock splitting; a 50-100× drop would (case study 04).

### Peak readiness plan

| When | Action | Owner |
|---|---|---|
| T−6 weeks | Forecast per path (table above); load test at 1.5× with CPU below 70% (E-12) | Platform and each context team |
| T−2 weeks | Change freeze for checkout, inventory, payments; promotions loaded and previewed | Engineering manager; merchandising |
| T−1 day | Pre-scale search to 5 nodes, recommendation pods to 4, database read replicas warm; PSP told the expected peak | Platform; payments |
| T−1 hour | Go/no-go: error budgets healthy, queues empty, synthetic checkouts green, degraded-mode flags tested | Sale-day incident commander |
| During | Watch the four golden signals per path; shed recommendations first, then search facets, never checkout | War room |
| T+1 day | Scale down; review against forecast; record actual peak factors for next year | Platform |

## Real-world architecture example

A typical mid-size online retailer runs this shape: CDN and web application firewall; BFFs for web
and apps; a headless commerce core (catalogue, cart, pricing, checkout), built or bought, with search
on a separate engine fed by events; inventory and orders integrated with a WMS or ERP; payments
through a PSP with hosted fields; and an event log feeding a lakehouse. Teams align to Figure 1's
contexts, with the strictest change control on checkout, inventory, and payments. A bought platform
moves catalogue, cart, and pricing into the vendor's model; the reservation and checkout rules here
still apply.

## Design choices and trade-offs

| Choice | Favour when | Avoid when |
|---|---|---|
| Separate search index fed by events | Any real catalogue with text search and facets | A few hundred products where database filters suffice |
| Reserve at checkout start | Most retail; many carts never check out | Scarce items where customers expect the cart to hold (use a short "buy now" hold instead) |
| Reserve at add-to-cart | Tickets and seats with a visible countdown | Ordinary retail: abandoned carts hide stock |
| Long reservation TTL | Slow payment journeys (bank transfers, approvals) | Sales and drops: held stock turns customers away |
| Price computed per request with a quote | Promotions, customer prices, frequent changes | Fixed catalogue prices with no promotions (a stored price is simpler) |
| Orchestrated checkout | Four or more steps with compensations and deadlines | A two-step flow where a single service and the PSP suffice |
| Buy a commerce platform | Standard retail model; small engineering team | Differentiating pricing, fulfilment, or marketplace logic |
| Authorize at checkout, capture at dispatch | Physical goods shipped later | Digital goods delivered instantly (capture at once) |

## Failure modes and anti-patterns

- **Search as the system of record.** Checkout takes prices or stock from the index; orders go
  through at outdated prices. Prevent: cart and checkout re-read the owners.
- **Read-then-write stock checks** oversell under concurrency. Prevent: conditional decrement.
- **Holding stock in carts.** Phantom sell-outs while most holds are abandoned (detect: many
  "out of stock" views, few sales, many held units). Prevent: reserve at checkout start.
- **Unordered promotions or no price snapshot.** Totals depend on an order nobody wrote down;
  refunds are recomputed from today's prices. Prevent: the pipeline, golden carts as regression
  tests, the quote stored with the order.
- **Double charge on retry.** Prevent: one idempotency key per checkout, passed to the PSP
  ([Lab 04](../labs/lab-04-idempotency-and-duplicates.md)).
- **Optional services on the critical path.** A product page fails because recommendations time
  out. Prevent: short timeouts and fallbacks.
- **Autoscaling as the peak plan.** Databases and search replicas cannot grow in seconds. Prevent:
  pre-scaling from the forecast, plus admission control.

## Security considerations

- **Card data:** hosted fields and tokens keep card numbers out; the hosting pages stay in scope for
  PCI DSS v4.0.1 payment-page script and change-control requirements. Confirm scope and validation
  type with your acquirer and assessor ([compliance page](../security-architecture/compliance-and-regulatory-frameworks.md)).
- **Strong customer authentication:** EU card payments fall under PSD2's rules, usually met through
  3-D Secure run by the PSP; a successor PSD3 and Payment Services Regulation package was agreed in
  2026. Which rules and exemptions apply on given dates is for counsel and the PSP.
- **Personal data (GDPR):** keep it in the customer and order contexts, identifiers in events, and
  honour erasure in carts, logs, and the lakehouse ([data security page](../security-architecture/data-security-and-privacy.md)).
- **Abuse:** credential stuffing, broken object-level authorization on order and cart ids, price
  scraping, and coupon enumeration ([application security](../security-architecture/application-security.md)).
  Promotion tools are privileged: two-person approval for large discounts, and a kill switch.

## Performance, reliability, and cost

- **Performance:** latency budgets per path; optional calls off the critical path; the CDN first.
- **Reliability:** checkout, inventory, payments, and orders get the highest availability; browse
  degrades gracefully. A checkout that works while search is down beats the reverse.
- **Cost:** browse scales with traffic, buying with orders; sale-day capacity is temporary, so
  measure cost per order ([FinOps page](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: where and how long to hold stock

This mini-lab simulates AtlasMart's sale-day doorbuster (E-9) with the Python standard library
(Python 3.14.7). Shoppers arrive over two hours; of those who add the item to the cart, 37.5% buy,
50% abandon in the cart, and 12.5% abandon during checkout (the shares E-1 and E-2 imply). It
compares reserving at add-to-cart with reserving at checkout start, for several hold durations.

1. Save the script as `reservation_ttl.py` and run `python3 reservation_ttl.py`.
2. Find the row that sells the most units while turning away the fewest shoppers whose unit was
   only held by someone else.
3. Explain why the 3-minute hold loses paying customers.

```python
"""Where and how long to hold stock: a seeded simulation of one sale-day doorbuster."""
import heapq
import random

UNITS, SHOPPERS, WINDOW = 300, 1_500, 120   # assumption E-9; arrivals over 120 minutes
P_BUY, P_CART = 0.375, 0.50   # buy; abandon in the cart; the rest abandon during checkout


def run(reserve_at, ttl, seed=7):
    rng, events = random.Random(seed), []
    for who in range(SHOPPERS):
        add, r = rng.uniform(0, WINDOW), rng.random()
        kind = "buy" if r < P_BUY else ("cart" if r < P_BUY + P_CART else "checkout")
        start = add + rng.uniform(1, 25)          # minutes from cart to starting checkout
        done = start + rng.uniform(1, 5)          # minutes to finish payment
        events.append((add, who, "add"))
        if kind != "cart":
            events.append((start, who, "start"))
        if kind == "buy":
            events.append((done, who, "pay"))
    heapq.heapify(events)
    available, holds, gave_up = UNITS, {}, set()
    sold = away = phantom = late = 0
    first_out = None

    def reserve(t, who):
        nonlocal available, first_out
        if available == 0:
            return False
        available -= 1
        holds[who] = True
        heapq.heappush(events, (t + ttl, who, "expire"))
        first_out = t if available == 0 and first_out is None else first_out
        return True

    while events:
        t, who, action = heapq.heappop(events)
        if action == "expire" and holds.get(who):
            holds[who], available = False, available + 1
        elif action == ("add" if reserve_at == "cart" else "start") and who not in gave_up:
            if not reserve(t, who):
                gave_up.add(who)
                away += 1
                phantom += any(holds.values())    # units exist but others hold them
        elif action == "pay" and who not in gave_up:
            if holds.get(who) or reserve(t, who):  # an expired hold tries once more
                holds[who], sold = False, sold + 1
            else:
                late += 1
    return sold, away, phantom, late, first_out


print(f"{UNITS} units, {SHOPPERS:,} shoppers over {WINDOW} min: buy {P_BUY:.1%}, "
      f"abandon in cart {P_CART:.0%}, abandon in checkout {1 - P_BUY - P_CART:.1%}")
print("reserve at  TTL(min)  sold  unsold  turned away  ...while held  lost at payment  first sold out")
for reserve_at, ttl in [("cart", 60), ("cart", 30), ("cart", 15),
                        ("checkout", 30), ("checkout", 15), ("checkout", 5), ("checkout", 3)]:
    sold, away, ph, late, out = run(reserve_at, ttl)
    print(f"{reserve_at:<10} {ttl:>8} {sold:>5} {UNITS - sold:>7} {away:>12} {ph:>14} "
          f"{late:>16} {out:>10.1f} min")
```

Output of step 1, as run for this page:

```text
300 units, 1,500 shoppers over 120 min: buy 37.5%, abandon in cart 50%, abandon in checkout 12.5%
reserve at  TTL(min)  sold  unsold  turned away  ...while held  lost at payment  first sold out
cart             60   185     115         1017           1017                0       23.2 min
cart             30   254      46          844            844                0       23.2 min
cart             15   282      18          631            631               68       42.4 min
checkout         30   297       3          380            380                0       60.7 min
checkout         15   300       0          382            175                0       65.1 min
checkout          5   300       0          372             75                0       67.4 min
checkout          3   300       0          362             79                8       68.0 min
```

??? question "Hint: reading the rows"
    Holding at add-to-cart for 60 minutes sells only 185 of 300 units and turns away 1,017 shoppers,
    every one of them while units sat in abandoned carts; 115 units come back after the demand has
    gone. Holding at checkout start sells out with fewer than half as many refusals. Shorter holds
    cut refusals made while stock is merely held from 380 to about 75, until the hold is shorter
    than payment (up to 5 minutes here): at 3 minutes, 8 paying customers lose their unit at the
    last step. AtlasMart keeps 15 minutes because real payments include 3-D Secure challenges.

## Knowledge check

1. Why is search a separate index rather than queries on the catalogue database, and what must
   checkout do about prices shown in search results?
2. Name the pricing pipeline's eight steps in order. Why are cart promotions evaluated after item
   promotions?
3. In the worked example, why is the EUR 10.00 discount allocated to lines, and what does returning
   the jacket refund?
4. What makes a stock reservation correct under concurrency, and what makes it fair to the next
   customer?
5. Which checkout step is the pivot, and how does failure handling differ before and after it?
6. AtlasMart's doorbuster takes about 3.8 reservations a second. When would its row need splitting?
7. What does distributed order management add to inventory, and why does AtlasMart not need it yet?

??? success "Answers"
    1. Relevance, typo tolerance, and facets need an inverted index; database queries would scan and
       compete with writes. Results are hints: checkout re-reads price and stock from their owners
       and shows any change before payment.
    2. Base price, customer price, item promotions, cart promotions, allocation, shipping, tax,
       rounding. Thresholds should apply to what the customer actually pays for the items; whichever
       order is chosen must be fixed, because it changes totals.
    3. So partial returns refund what was paid per line: the jacket refunds 90.66, not 96.00.
    4. Correctness: an atomic conditional decrement in the owner's store. Fairness: reserving late
       (checkout start) and briefly (just longer than a normal payment).
    5. Order creation. Before it, failures compensate (release stock, void authorization) and nobody
       is charged; after it, problems are fixed forwards.
    6. Near the single-row ceiling, about 200 a second at a 5 ms lock: a flash sale with tens of times
       more checkouts, as in case study 04.
    7. Stock per location and a sourcing decision per line, possibly splitting shipments. AtlasMart
       ships everything from one distribution centre, so there is nothing to choose.

## Architecture discussion questions

1. Merchandising wants carts to hold stock "so customers are not disappointed at checkout". Using
   the lab's output, argue the case and propose what you would offer instead.
2. AtlasMart is considering selling marketplace sellers' products. Which contexts in Figure 1
   change, and where does distributed order management enter?
3. A vendor commerce platform would replace catalogue, cart, pricing, and checkout. Which decisions
   on this page would you insist on keeping, and how would you check the vendor meets them?

## Summary

An e-commerce platform is several businesses: browsing needs scale and tolerates staleness; buying
needs correctness and idempotency at a fraction of the volume. The reference architecture gives each
capability a bounded context, feeds search from catalogue events, computes prices through an explicit
pipeline into a quote that becomes the order's price snapshot, reserves stock atomically at checkout
start for a short time, and orchestrates checkout with a pivot at order creation. Peak readiness is a
forecast per path, a load test with margin, pre-scaling, freezes, and rehearsed degraded modes. For
AtlasMart, about 97% of sale-day requests are browsing; the design keeps them away from the stores
that take orders.

## Related topics

- **Before:** [Microservices architecture](../software-architecture/microservices-architecture.md); [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md); [Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md); [Caching architecture](../databases-and-storage/caching-architecture.md)
- **Alongside:** [Case study 04: flash-sale traffic](../end-to-end-case-studies/cs-04-e-commerce-with-flash-sale-traffic.md); [Case study 05: payment and order saga](../end-to-end-case-studies/cs-05-payment-and-order-saga-with-idempotency.md); [Case study 06: notification platform](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md); [Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md); [Recommendation engine exercise](../system-design-exercises/recommendation-engine.md); [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md); [Capacity estimation](../performance-and-scalability/capacity-estimation.md); [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md); [Logistics and supply chain](logistics-and-supply-chain.md); [Banking and finance](banking-and-finance.md)
- **Next:** [search architecture](../emerging-architectures/search-architecture.md);
  [application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md);
  [scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md).

## References

| Source | Type | Checked |
|---|---|---|
| PCI Security Standards Council, [PCI DSS](https://www.pcisecuritystandards.org/standards/pci-dss/) and [Document library](https://www.pcisecuritystandards.org/document_library/) | Standard publisher (PCI DSS v4.0.1) | 2026-12-12 |
| [Directive (EU) 2019/2161](https://eur-lex.europa.eu/eli/dir/2019/2161/oj) (inserts Article 6a, prior price, into Directive 98/6/EC) — EUR-Lex | EU law | 2026-12-12 |
| [Directive (EU) 2015/2366 (PSD2)](https://eur-lex.europa.eu/eli/dir/2015/2366/oj) — EUR-Lex | EU law (strong customer authentication) | 2026-12-12 |
| [Regulation (EU) 2016/679 (GDPR)](https://eur-lex.europa.eu/eli/reg/2016/679/oj) — EUR-Lex | EU law | 2026-12-12 |
| Martin Fowler, [Bounded Context](https://martinfowler.com/bliki/BoundedContext.html) | Article (domain-driven design) | 2026-12-12 |
| Chris Richardson, [Pattern: Saga](https://microservices.io/patterns/data/saga.html) | Pattern description | 2026-12-12 |
| [Apache Lucene](https://lucene.apache.org/core/) and [OpenSearch documentation](https://docs.opensearch.org/latest/) | Official documentation (inverted-index search engines) | 2026-12-12 |
| [schema.org `Product`](https://schema.org/Product) | Vocabulary (product structured data) | 2026-12-12 |
| Eric Evans, *Domain-Driven Design* (Addison-Wesley, 2003) | Book (bounded contexts, context maps) | 2026-12-12 |

## Review notes

- Canonical page for D26-T01. In depth: reference architecture and context ownership, search versus
  the catalogue store, the pricing pipeline with allocation and prior-price history, inventory
  reservation (atomicity, when, how long, with a real-run lab), checkout with a quote step, and peak
  readiness with AtlasMart arithmetic. Shorter: catalogue, cart, payments, orders, distributed orders,
  customers, recommendations, notifications. Flash sales point to case study 04 (waiting room,
  admission tokens, bots, drop runbook); payments depth to case study 05.
- New AtlasMart assumptions E-1 to E-13 (worked-example table). Derived: 420/s searches, 555/s product
  views, 222/s pricing calls, 19 checkout starts/s and 14 orders/s at sale peak, 400 MB index, 5
  search nodes, about 70 reservation updates/s, 3.8/s on the doorbuster row, pricing total 170.00 with
  28.33 VAT. Reused: 6 searches per DAU and ×5/×3 (application design exercises), 4,000,000 product
  views and ×4/×3 (recommendation exercise), 20× checkout and the 15-minute hold (transactions page),
  200 ms / 1.5 s timeouts (microservices page), 200/s row ceiling (consistency page).
- Conflict to reconcile: the search brief in application design exercises assumes 1,000,000 products;
  the AtlasMart facts fix 50,000, used here.
- Checks on 2026-12-12: the PCI SSC document library lists PCI DSS v4.0.1 as current; Article 6a of
  Directive 98/6/EC confirmed on EUR-Lex as inserted by Directive (EU) 2019/2161; PSD3/PSR final texts
  agreed in April 2026 per secondary sources, Official Journal publication not confirmed, so the page
  says only "agreed in 2026". External links returned HTTP 200. Lab run with `.venv/bin/python`
  (Python 3.14.7). Links to batch-8A pages resolve; the content validator checks them.
