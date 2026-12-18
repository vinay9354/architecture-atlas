---
title: "Exercise: design a recommendation engine"
description: "Design AtlasMart's 'customers also bought' and 'recommended for you': candidates, ranking, precomputed lists, streaming freshness, cold start, privacy, fallbacks, and evaluation."
domain: "Architecture problem-solving exercises"
level: Advanced
status: Draft
estimated_time: "75-90 minutes"
last_verified: 2026-11-29
coverage_ids:
  - D29-T03
prerequisites:
  - The architecture design method
  - Classical machine learning
  - ML infrastructure
  - Exercise: design an analytics data lake
tags:
  - system-design-exercises
  - recommendations
  - ml-infrastructure
  - data-privacy
  - level-2-apply
  - level-3-architect
---

# Exercise: design a recommendation engine

> A recommender looks like a machine learning problem and is mostly a data and serving problem. The
> model that picks "customers also bought" can be a few counts and a division; the design work is
> keeping lists fresh when products sell out, answering inside a product page's latency budget,
> giving new products and new visitors something sensible, and making sure the lists never reveal
> what one identifiable person bought.

!!! abstract "Page facts"
    **Level:** Advanced · **Status:** Draft · **Time:** 75-90 minutes (50 minutes to attempt, the
    rest to compare) · **Last verified:** 2026-11-29

## Problem statement

AtlasMart (fictional) is an online retailer: 2,000,000 registered customers, 400,000 daily active
users, 60,000 orders a day, about 50,000 active products, one EU cloud region with three zones, and
the constraint that EU customer data stays in the EU (C-4). Its lakehouse already holds
pseudonymized clickstream and order data in Silver (see the [data lake exercise](data-lake.md)), and
the 24-partition clickstream topic carries about 16,000,000 events a day.

The merchandising director wants two features. **"Customers also bought"** on every product page:
products often bought by people who bought this one. **"Recommended for you"** on the home page:
products picked for the signed-in customer from their history and what they are browsing now. Today
both slots show hand-picked best sellers that change once a week.

The privacy team's conditions: only pseudonymized identifiers in training and serving data, an
opt-out from personalization that works within a day, erasure honoured in features and lists, and no
recommendation that reveals an individual's purchases. The storefront team's condition: the product
page must never be slower or less available because of recommendations.

Design the system: data, candidate generation, ranking, serving, freshness, cold start, privacy,
evaluation, operations, and cost. Three data scientists and two ML engineers own it; the platform
team runs the shared Kubernetes clusters and ML platform pieces (assumption).

## How to use this exercise

1. **Attempt first.** Read the problem statement, requirements, and scale assumptions only.
2. **Time box.** 50 minutes, following the twelve steps of the [design method](design-method.md).
   Produce at least a request-rate and storage estimate, a container diagram, the request path for a
   product page with its timeout and fallback, how lists are built and refreshed, a cold-start plan,
   a privacy plan (pseudonyms, opt-out, erasure, leaks), an evaluation plan offline and online, and a
   cost line per workload.
3. **Use the hints only when stuck,** one at a time; each is stronger than the last.
4. **Then compare** with the reference solution and score yourself against the rubric. Online
   scoring per request instead of precomputed lists is a defensible answer if its latency and cost
   are worked out; a design with no fallback is not.

## Requirements

### Functional requirements

1. **FR-1 Also bought.** Each product page shows up to 10 related products, in stock, chosen from
   what customers who bought the product also bought.
2. **FR-2 Recommended for you.** The home page shows up to 10 products for the signed-in customer,
   reflecting purchase history and products viewed earlier in the current session. Anonymous and new
   visitors see popular products, adjusted by what they viewed in the session.
3. **FR-3 Business rules.** Never show out-of-stock, recalled, or restricted products; at most 2
   products per brand in one list (assumption); products in sensitive categories (defined by the
   privacy team, for example health products) never appear in personalized lists.
4. **FR-4 Opt-out.** A customer who opts out of personalization sees non-personalized lists and their
   events stop feeding personalization.
5. **FR-5 Measurement.** Every response carries a recommendation id so clicks, add-to-baskets, and
   purchases can be attributed to it, and any change can be tested in a controlled experiment.

### Non-functional requirements

| ID | Requirement | Target |
|---|---|---|
| NFR-1 | Latency (assumption) | Product page server-side p99 budget 300 ms; the storefront calls recommendations in parallel with a 50 ms timeout; recommendation service p99 ≤ 25 ms |
| NFR-2 | Availability (assumption) | Recommendation service 99.5% monthly; the product and home pages render without it (degraded mode, tier 3 in the [multi-region DR exercise](multi-region-disaster-recovery.md)) |
| NFR-3 | Freshness (assumption) | Out-of-stock products disappear within 5 minutes; session views influence the home page within 1 minute; new products eligible within 24 hours of listing; full lists rebuilt nightly |
| NFR-4 | Privacy (assumption) | Pseudonymized ids only; opt-out effective within 24 hours; erasure within 30 days (as in the data lake's NFR-5; the legal deadline depends on jurisdiction, ask counsel); every co-purchase pair shown is supported by at least 20 distinct customers |
| NFR-5 | Residency | Training, serving, stores, and any managed service in the EU (C-4) |
| NFR-6 | Cost (assumption) | At most 2,000 CU a month of compute, excluding the key-value store, priced separately |
| NFR-7 | Experimentation (assumption) | No new candidate source or ranker reaches all users without an A/B test with guardrails on page latency and revenue per session |

### Clarifying questions a good candidate asks

- How fast must the lists react? (Here: stock within minutes and session intent within a minute;
  long-term taste can be a day old.)
- What is the latency budget, and who owns the page? (Here: the storefront team; 300 ms p99 for the
  page, 50 ms for the recommendation call, and the page must render without it.)
- Which signals may be used? (Here: pseudonymized orders and clickstream from Silver; no
  demographic data, no data from partners.)
- Does opting out remove a customer's data from "customers also bought" aggregates too? (Here: the
  privacy team says yes, conservatively; the legal requirement depends on jurisdiction, so ask
  counsel.)
- Is a managed recommendation service acceptable? (Here: allowed if it runs in the EU and passes the
  privacy review; compare it with building.)
- How will success be judged? (Here: add-to-basket and revenue per session in an A/B test against
  today's hand-picked best sellers, without hurting page latency.)

## Scale assumptions

### Stated assumptions

Values from earlier pages are cited; new ones are **exercise assumptions**.

| Id | Assumption | Value |
|---|---|---|
| R1 | Requests ([data platform brief](data-platform-exercises.md#recommendation-engine)) | 400,000 DAU × 10 = 4,000,000 a day, peak 4× average |
| R2 | Request mix (assumption) | 80% product page (also bought), 20% home page |
| R3 | Active products ([data lake](data-lake.md) A10) | 50,000 |
| R4 | Precomputed lists (brief) | Top 20 per customer, 8 B per product id |
| R5 | Store overhead (assumption; measure) | 3× the raw id bytes for keys and structures |
| R6 | Product-view events (assumption) | 25% of the 16,000,000 clickstream events = 4,000,000 a day |
| R7 | Sessions (assumption) | 1.5 per DAU = 600,000 a day |
| R8 | Candidates ranked per customer (assumption) | 200 |
| R9 | Ranking CPU (assumption; measure) | 20 µs per candidate with gradient-boosted trees |
| R10 | Serving CPU (assumption; measure) | 2 ms per request: lookups, filters, response |
| R11 | Co-view window and pair row size (assumptions) | 30 days; 16 B per pair row |
| R12 | Sale-day factor (assumption, as for Order Tracking) | 3× the normal peak |
| R13 | Order lines ([data lake](data-lake.md) A3) | 180,000 a day, 3 per order |
| R14 | Cost rate (illustrative) | 1 vCPU-hour = 1 CU |

### The estimate

- **Request rate:** 4,000,000 ÷ 86,400 ≈ **46/s** on average; × 4 ≈ **185/s** at peak; × 3 on a
  sale day ≈ **555/s**. Product pages are 80%: about 37/s average and 148/s peak; home pages about
  9/s and 37/s.
- **Personalized lists:** 2,000,000 × 20 × 8 B = **320 MB** of ids; × 3 overhead ≈ **960 MB**.
  Keeping yesterday's version during the nightly swap doubles it to about **1.9 GB**.
- **Item lists:** 50,000 × 20 × 8 B = **8 MB**; trivial, and the 50,000 keys are hot enough to
  cache in each service pod.
- **Session state:** 600,000 sessions × last 20 viewed products × 8 B = **96 MB**, expiring after
  24 hours. Everything fits comfortably in a small in-memory key-value store with one replica.
- **Store operations at peak:** about 3 reads per request (list, session, stock flags fetched in one
  batch) × 185/s ≈ **555 reads/s**, plus product-view writes at 4,000,000 ÷ 86,400 ≈ 46/s average
  and about 185/s at peak.
- **Co-purchase pairs:** an order of 3 lines has 3 × 2 ÷ 2 = 3 pairs, so 60,000 × 3 = 180,000 pair
  increments a day and 180,000 × 365 ≈ **65.7 million** a year, about 65.7M × 16 B ≈ **1 GB**.
- **Co-view pairs:** 4,000,000 views ÷ 600,000 sessions ≈ 6.7 views per session ≈ 6.7 × 5.7 ÷ 2 ≈
  19 pairs per session (using the average undercounts long sessions; cap sessions at 50 views to
  bound bots); 600,000 × 19 ≈ 11.4 million a day; × 30 days ≈ **342 million** rows × 16 B ≈
  **5.5 GB**.
- **Nightly batch:** co-view counting 5.5 GB at the data lake's illustrative 2 GB per vCPU-hour ≈
  2.7 vCPU-hours; co-purchase ≈ 0.5; candidates and features 4 (assumption); ranking
  2,000,000 × 200 × 20 µs = 8,000 vCPU-seconds ≈ 2.2; export to the store 1 (assumption). Total
  ≈ **10.4 vCPU-hours a night**.
- **Serving compute:** 185 × 2 ms = 0.37 vCPU busy at peak; with 0.5 vCPU pods at a 70% target,
  ceil(0.37 ÷ 0.35) = **2 pods**; on a sale day 555 × 2 ms = 1.11 vCPU, ceil(1.11 ÷ 0.35) =
  **4 pods**.
- **Streaming updater:** product views at about 185/s peak (46/s average) × 1 ms (assumption) ≈
  0.19 vCPU; one 0.5 vCPU pod.

## Hints

??? question "Hint 1: what has to be computed per request, and what does not?"
    List what changes between two requests for the same product page a minute apart. The related
    products do not; stock may; the visitor's session may. Which of these must be computed at
    request time, and which can be computed once a night and looked up?

??? question "Hint 2: why not just count which products are bought together?"
    Work out the raw co-purchase count between a niche product and a best seller that is in a
    quarter of all baskets. What happens to every list if you sort by raw count, and what happens
    to new products? What normalization, threshold, and fallback would you add?

??? question "Hint 3: the shape of a good answer"
    A nightly batch over pseudonymized Silver builds candidates (normalized co-purchase and co-view
    neighbours, content neighbours for new products, popular items), ranks them with a small
    gradient-boosted model, applies business and privacy rules, and writes the top 20 per product
    and per customer to an in-memory key-value store as a new version. A streaming job keeps
    session views and stock flags current. A stateless service merges, filters, and returns 10 ids
    within 25 ms; the storefront falls back to cached best sellers on timeout. Offline precision and
    recall at k gate a release; an A/B test decides it.

## Reference solution

### The twelve steps, briefly

| Step | Decision |
|---|---|
| 1 Problem | Relevant, in-stock, privacy-safe recommendations on two page slots without harming the page |
| 2 Requirements | FR-1 to FR-5; NFR-1 (latency and fallback), NFR-3 (freshness), and NFR-4 (privacy) shape the design more than volume |
| 3 Estimate | 46/s average, 185/s peak, 555/s on sale days; 320 MB of ids (about 1.9 GB with overhead and two versions); 10.4 vCPU-hours a night |
| 4 Boundaries | The recommendations team owns the pipeline, model, store, and service; the storefront owns the page and fallback; inventory owns stock events; the privacy team owns sensitive categories |
| 5 Contracts | `GET /recommendations?slot=also-bought&product=...` and `slot=for-you`, returning ids and a recommendation id; stock-change and product-view events with schemas |
| 6 Data | Silver orders and clicks (pseudonymized) for training; versioned lists, session state, and stock flags in an in-memory key-value store |
| 7 Style | Batch precomputation plus streaming updates (a Lambda-style split); serving is a lookup and filter, not online model scoring |
| 8 Deployment | Spark jobs and the service on the existing EU Kubernetes clusters; a managed in-memory key-value store with a replica in a second zone |
| 9 Security | Pseudonymized keys, a MAC-only key permission for the service, opt-out and erasure paths, a 20-customer support threshold, sensitive-category exclusions |
| 10 Resilience | Storefront timeout and fallback; yesterday's list version retained; the service degrades to item lists and best sellers |
| 11 Operations | Pipeline freshness and coverage checks, offline gates, A/B guardrails, popularity-bias monitoring |
| 12 Decisions | ADR-sized choices in the alternatives table; about 1,440 CU a month of compute |

### Containers

**Figure 1 — Container diagram for AtlasMart recommendations.** Three paths: online serving (top),
streaming freshness (middle), and nightly batch (bottom); cylinders are data stores.

```mermaid
flowchart TB
    subgraph ONL["Online path"]
        SF["Storefront backend<br/>product and home pages"]
        API["Recommendations API<br/>2-6 pods"]
        KV[("Key-value store<br/>lists, sessions, stock flags")]
        PREF["Preferences service<br/>opt-out flag"]
        KMS["Secrets service<br/>MAC-only key use"]
    end
    subgraph STR["Streaming path"]
        CS["clickstream.v1 topic<br/>product views"]
        INV["Stock-change events"]
        SU["Session and stock updater"]
    end
    subgraph BAT["Nightly batch path"]
        SV[("Silver orders and clicks<br/>pseudonymized")]
        SP["Spark: pairs, candidates,<br/>ranking, rules"]
        REG[("Model registry<br/>ranker")]
        EXP["List exporter<br/>versioned swap"]
    end
    SF --> API --> KV
    API --> PREF
    API --> KMS
    CS --> SU
    INV --> SU
    SU --> KV
    SV --> SP
    REG --> SP
    SP --> EXP --> KV
```

How to read it: every path ends in the key-value store, and only the online path is in a user's
request. The batch writes a complete new version of the lists, the streaming path keeps the
fast-changing facts (session views, stock) current, and the API combines them at request time.

### Candidate generation: normalized co-occurrence

The simplest useful signal for "customers also bought" is **item-to-item co-occurrence**: how often
two products appear in the same customer's orders (co-purchase) or the same session (co-view). Raw
counts are dominated by best sellers, so they must be normalized. A worked example with invented
numbers over 12 months:

| Pair with product A (a camera, in 1,000 orders) | Orders with the other product | Orders with both | Raw rank | Normalized score | New rank |
|---|---|---|---|---|---|
| A and B, a lens cap | 800 | 200 | 2 | 200 ÷ √(1,000 × 800) = 200 ÷ 894 ≈ 0.224 | 1 |
| A and C, batteries (a best seller) | 20,000 | 300 | 1 | 300 ÷ √(1,000 × 20,000) = 300 ÷ 4,472 ≈ 0.067 | 2 |

The normalized score is the **cosine similarity** of the two products' purchase vectors (see
[Math for machine learning](../ai-ml-foundations/math-for-machine-learning.md)): `score(A, B) =
both(A, B) ÷ √(count(A) × count(B))`. Batteries co-occur with nearly everything, so their raw count
is high but says little about cameras; the normalization asks "more often than popularity alone
explains?". Item-based collaborative filtering in this form goes back to Sarwar et al. (WWW 2001).

The nightly job builds candidates from four sources and keeps up to 200 per customer (R8):

1. **Co-purchase neighbours** (12 months of orders) of the customer's recent purchases.
2. **Co-view neighbours** (30 days of sessions), which cover products with few sales.
3. **Content neighbours**: products sharing category, brand, and price band, the only signal for a
   product listed yesterday.
4. **Popular in the customer's categories**, a safe filler.

**Embeddings** are the main alternative: learn a vector per product (for example item2vec, Barkan
and Koenigstein, 2016, which treats sessions like sentences) or a two-tower model for customers and
products, and take nearest neighbours. They capture similarity beyond direct co-occurrence but need
training infrastructure (optionally a GPU for weekly training, an optional extension, not in the
base cost) and a neighbour index; brute-force search at request time is costly, as the
[math page's](../ai-ml-foundations/math-for-machine-learning.md) 3.2 million multiply-adds per query
illustrates, so neighbours are precomputed here too.

### Ranking, rules, and the funnel

**Figure 2 — From 50,000 products to 10 on the page.** Candidate sources feed a ranker; rules and
the stock filter cut the list down at the end.

```mermaid
flowchart LR
    CP["Co-purchase<br/>neighbours"] --> C["Up to 200<br/>candidates"]
    CV["Co-view<br/>neighbours"] --> C
    CN["Content<br/>neighbours"] --> C
    PO["Popular in<br/>category"] --> C
    C --> RK["Ranker<br/>gradient-boosted trees"]
    RK --> RU["Rules: sensitive,<br/>restricted, brand cap"]
    RU --> T20[("Top 20 stored")]
    T20 --> ST["Serve time: stock<br/>filter, session merge"]
    ST --> T10["10 shown"]
```

How to read it: everything left of "Top 20 stored" runs nightly; only the last two steps run per
request. Storing 20 instead of 10 leaves room to drop out-of-stock items at serve time without
recomputing.

The **ranker** is a gradient-boosted tree model (see
[Classical machine learning](../ai-ml-foundations/classical-machine-learning.md)) predicting the
probability that a customer adds a candidate to the basket, from features such as each candidate
source's score, category affinity, price band relative to the customer's history, product
popularity and age, and whether the customer already bought it (consumables may repeat; a camera
should not). It is trained weekly on logged impressions and outcomes (8 vCPU-hours, assumption),
registered, and promoted through the [ML lifecycle](../ai-ml-foundations/ml-lifecycle.md) and
[MLOps](../ai-ml-foundations/mlops.md) process. Training on logged impressions matters: what the
model learns from is what it was shown, which is the root of the feedback loop discussed below.
The two-stage shape (cheap candidate generation, then a more expensive ranker on a few hundred
items) is the standard recommender architecture described in Google's recommendation systems
course and in Covington et al. (RecSys 2016).

### Serving: precomputed lists, merged at request time

**Figure 3 — A product page request.** The storefront never waits more than 50 ms and always has a
fallback.

```mermaid
sequenceDiagram
    participant SF as Storefront backend
    participant R as Recommendations API
    participant K as Key-value store
    SF->>R: also-bought for product P, 50 ms timeout
    R->>K: list for P and stock flags for its 20 items
    K-->>R: 20 product ids, 3 marked out of stock
    R->>R: drop out of stock, cap brands, keep 10
    R-->>SF: 10 ids and a recommendation id
    alt timeout or error
        SF->>SF: render cached best sellers for the category
    end
```

How to read it: the service does one batched read and some filtering; no model runs in the request
path. The alternative branch is the storefront's own fallback, so the page's availability does not
depend on NFR-2.

For "recommended for you" the API reads the customer's personalized list and the session's recent
views, takes the item lists of the last 3 viewed products, and interleaves them with the
personalized list (session items first, assumption), so a visitor browsing tents sees tents within
a minute (NFR-3) even though the personalized list is a day old. Anonymous visitors get the session
merge over category best sellers.

**Why precompute?** 2,000,000 × 200 candidates scored nightly is 2.2 vCPU-hours. Scoring 200
candidates per request online would be 185 × 200 × 20 µs ≈ 0.74 vCPU busy at peak, affordable in
compute, but it would put a model, a feature lookup per candidate, and their tail latency inside the
25 ms budget for a gain only in freshness, which the session merge already provides. Online scoring
becomes worth it when context available only at request time (the basket, a search query) must
drive the ranking; it is an extension below.

**Versioned swap.** The exporter writes the new night's lists under a new version prefix, checks
counts and a sample, then flips a single "current version" key. Yesterday's version is kept for one
day, so a bad run is undone by flipping back (this is why the estimate doubles the list memory).

### Freshness: nightly batch plus streaming updates

- **Nightly:** pairs, candidates, ranking, and export run after the lakehouse's Silver build
  (10.4 vCPU-hours, finishing well before the morning peak). New products listed today become
  content-neighbour candidates in tonight's run, meeting the 24-hour target.
- **Streaming:** the updater consumes product-view events from the clickstream topic (keyed by
  session) and appends to session state; it consumes stock-change events and sets stock flags. Both
  are idempotent writes (set membership and absolute flags), so redelivery is harmless.
- **Stock-outs:** the stock filter runs at serve time, so an item that sells out disappears within
  the updater's lag, well inside 5 minutes; lists keep 20 entries so 10 survive filtering. If fewer
  than 5 remain, the API fills from category best sellers (assumption).

### Cold start

| Case | Problem | Treatment |
|---|---|---|
| New product | No co-purchases or views yet | Content neighbours (category, brand, price band) until it reaches 20 distinct co-purchasing customers; one of 10 slots on product pages reserved for exploration among new products (assumption) |
| New or anonymous visitor | No history | Session-based: item lists of products viewed in this session, then popular in those categories |
| New customer with one order | Thin history | Item lists of that order's products blended with popular in category |
| New category | No products with history | Merchandising-curated list until data accumulates |

### Privacy

- **Pseudonymized keys.** Training reads only Silver, where customer ids are keyed-hash pseudonyms
  ([data lake exercise](data-lake.md)). Personalized lists are stored under the same pseudonym. At
  request time the API needs the pseudonym of the signed-in customer: it asks the secrets service to
  compute the MAC with a key it can use but never read (a MAC-only permission), once per session
  (600,000 sessions ≈ 7/s on average), and caches it in the session. The store therefore never holds
  a raw customer id; it is still personal data (pseudonymized data stays personal data under GDPR),
  so access is restricted and its contents never reach logs.
- **Opt-out.** The API checks the preference flag (cached per session) and serves only item lists
  and best sellers to opted-out customers. The nightly run excludes their events from personalized
  training and from co-occurrence counts, and deletes their personalized list, within 24 hours.
- **Erasure.** The nightly run filters the data lake's erasure ledger, so tomorrow's counts and lists
  exclude the customer; the API deletes their list and session entries at once. The ranker learns
  from erased data until its next weekly retrain, within the 30-day target.
- **Leaks through recommendations.** A list can reveal what someone bought: a pair seen in two
  orders, on a niche product, tells a curious colleague who knows one buyer what the other bought.
  Every co-purchase pair must be supported by at least 20 distinct customers (NFR-4) before it can
  appear; sensitive categories never appear in personalized lists, which also protects customers on
  shared devices.

### Evaluation: offline gates, online decisions

**Offline**, on a time-based split (train on data up to day D, test on purchases in D+1 to D+7):

- **Precision@k** = relevant items in the top k ÷ k; **recall@k** = relevant items in the top k ÷
  all relevant items. Worked example: a customer's top-5 list contains 2 of the 4 products they
  bought in the test week: precision@5 = 2 ÷ 5 = 0.4, recall@5 = 2 ÷ 4 = 0.5. Average over
  customers, and compare against the best-seller baseline.
- **Coverage**: the share of the 50,000 products that appear in at least one list; a falling number
  is an early sign of popularity bias.

Offline metrics only replay what customers did when shown the old lists, so they are biased toward
the old system. They **gate** a release (no worse than the current model); the decision comes from
an **A/B test** (Kohavi, Tang, and Xu): customers randomly split by pseudonym, primary metric
add-to-basket from the slot per session, with guardrails on page p99 latency, revenue per session,
and opt-out rate. Shadow runs of a new ranker (computing its lists without serving them) catch
errors before any customer sees them, as in
[CI/CD deployment strategies](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md).

### Cost

| Line | Arithmetic | CU per month |
|---|---|---|
| Nightly batch | 10.4 × 30 | 312 |
| Recommendations API floor | 2 pods × 0.5 vCPU × 730 | 730 |
| Streaming updater | 1 × 0.5 × 730 | 365 |
| Weekly ranker training | 8 × 52 ÷ 12 | 35 |
| **Total** | | **≈ 1,442** |

That is 72% of NFR-6's 2,000 CU. As in the [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md)
ETA example, the always-on floor (API and updater, 1,095 CU, 76%) outweighs all the machine learning.
The key-value store (about 2 GB of memory with a replica) is priced with the provider's calculator
(see [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).
No GPU is in the base design; optional GPU training for embeddings would add its own line.

## Alternatives and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Precomputed lists in a key-value store (reference) | Inputs are history-based; tight latency budget; small team | Ranking must use request-time context (basket, query) |
| Online scoring per request | Basket- or query-aware ranking; very fast-changing catalogue | The latency budget is tight and the gain is only freshness |
| Normalized co-occurrence (reference) | Explainable, cheap, strong baseline for "also bought" | Sparse data across a very large catalogue |
| Matrix factorization (for example Spark MLlib ALS) | Personalized taste from implicit feedback at scale | Product and customer turnover is high; cold start dominates |
| Embeddings with precomputed neighbours | Similarity beyond direct co-occurrence; text or image features | No capacity to train and evaluate a neural model |
| Pure content-based | New catalogue, little behaviour data; strong privacy stance | You want discovery beyond "more of the same" |
| Managed recommender (Amazon Personalize; recommendation models in Google Cloud's AI Commerce Search) | Small team, standard retail use cases, speed to market | It cannot run in the EU or pass the privacy review; you need custom rules or evaluation control |
| Popularity only | Day one, or as the fallback | As the main design: no personalization, strong rich-get-richer effect |

## Failure modes and how the design handles them

- **Feedback loops and popularity bias.** Recommended items get clicks, clicks create co-occurrence,
  and the same items get recommended more. Detect: catalogue coverage and the share of impressions
  going to the top 1% of products, tracked weekly; Chaney, Stewart, and Engelhardt (2018) show in
  simulation how such loops make recommendations more homogeneous. Prevent: normalized scores,
  the exploration slot, a small holdout of sessions served popularity-only lists to collect
  less-biased data (assumption: 1%), and training that records which items were shown.
- **Cold start.** New products never get shown, so they never get data. Handle: content neighbours,
  the exploration slot, the 24-hour eligibility target, and a coverage alert for products older
  than 14 days with no impressions (assumption).
- **Stale lists after stock-outs.** A sale empties stock faster than the nightly run. Handle: stock
  flags applied at serve time, 20 stored to show 10, best-seller fill below 5; alert if the stock
  updater's lag exceeds 2 minutes.
- **Privacy leaks via recommendations.** A niche pair reveals one person's purchase, or a sensitive
  product appears on a shared screen. Prevent: the 20-customer support threshold, sensitive-category
  exclusions, no raw ids anywhere, and a privacy review of new candidate sources.
- **Nightly run fails or produces bad lists.** Detect: list counts, coverage, and a sample check
  before the version flip. Handle: keep serving yesterday's version; flip back if a bad version was
  published.
- **Store or service down.** Handle: the storefront's timeout and best-seller fallback; the store
  has a replica in another zone; tier 3 recovery in a regional disaster.
- **Bots and manipulation.** Scripted sessions inflate co-views to push a product. Prevent: bot
  filtering before Silver, session caps (50 views), co-purchase weighted above co-view.
- **Training/serving skew.** Features computed differently nightly and at serve time. Prevent: the
  ranker runs only in the batch, so serving computes no model features; session merge is a rule,
  not a model.

## Evaluation rubric

| Area | Weak answer | Strong answer |
|---|---|---|
| Requirements | "Use machine learning" | Asks about latency budget, freshness per signal, fallback, opt-out, sensitive categories, success metric |
| Estimation | No numbers | 46/s and 185/s, 320 MB and the overhead, pair counts, nightly vCPU-hours, pods |
| Candidates and ranking | One model over all 50,000 products per request | Two stages; normalized co-occurrence with a worked number; content neighbours for new items |
| Serving | Model in the page's request path with no timeout | Precomputed lists, serve-time stock filter, session merge, timeout and fallback in the storefront |
| Freshness | Rebuild everything every few minutes | Nightly for taste, streaming for stock and session, with targets per signal |
| Cold start | Not mentioned | New product, new visitor, thin history each handled, with exploration |
| Privacy | "Data is anonymized" | Pseudonymized keys, MAC-only key use, opt-out and erasure paths, support threshold, sensitive categories |
| Evaluation | Accuracy on a random split | Time-based precision@k and recall@k as gates, A/B with guardrails, coverage and bias monitoring |
| Cost and operations | Ignored | CU per workload, the always-on floor as the driver, versioned swaps, freshness and coverage alerts |

## Extensions

1. **Basket-aware recommendations.** Rank add-ons from the current basket at checkout. What moves
   to online scoring, what is the latency budget, and how is the model kept out of checkout's
   critical path?
2. **Embeddings and a GPU.** Replace co-view neighbours with item embeddings trained weekly on a GPU
   node pool (optional). What do queueing, scale-to-zero, and evaluation look like, and when does
   an approximate nearest-neighbour index pay off (see
   [embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md))?
3. **Email recommendations.** Send a weekly "picked for you" email. How do opt-out, sensitive
   categories, and stale stock change when the list is read days later?
4. **Sale-day surge.** Traffic triples and stock changes ten times faster. Which component saturates
   first, and how do the fallback and the exploration slot behave?
5. **Fairness to sellers.** Marketplace sellers complain that new sellers are never recommended.
   What would you measure, and which levers (exploration share, coverage targets) would you offer?

## Related topics

- [The architecture design method](design-method.md) — the twelve steps used above.
- [Data lake exercise](data-lake.md) — Silver, pseudonymization, and the erasure ledger this design
  builds on; [Data platform exercises](data-platform-exercises.md) — the brief this exercise expands.
- [Classical machine learning](../ai-ml-foundations/classical-machine-learning.md) — collaborative
  filtering, content-based methods, gradient-boosted trees, offline versus online evaluation;
  [Math for machine learning](../ai-ml-foundations/math-for-machine-learning.md) — cosine similarity.
- [ML lifecycle](../ai-ml-foundations/ml-lifecycle.md), [MLOps](../ai-ml-foundations/mlops.md), and
  [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md) — training, registry, release,
  batch versus online inference, and sizing.
- [Caching architecture](../databases-and-storage/caching-architecture.md) — the key-value store
  and in-pod caches; [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md)
  — the clickstream topic.
- [Data security and privacy](../security-architecture/data-security-and-privacy.md) —
  pseudonymization and keyed hashing.
- [Multi-region DR exercise](multi-region-disaster-recovery.md) — degraded mode for
  recommendations.
- **Next:** [retrieval, vector search, and approximate nearest neighbours](../rag-and-vector-search/index.md);
  [AI evaluation, observability, security, and governance](../ai-security-and-governance/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| [Recommendation systems](https://developers.google.com/machine-learning/recommendation) — Google for Developers, Machine Learning course | Course (candidate generation, scoring, re-ranking, collaborative and content-based filtering) | 2026-11-29 |
| Badrul Sarwar, George Karypis, Joseph Konstan, and John Riedl, [Item-based Collaborative Filtering Recommendation Algorithms](https://files.grouplens.org/papers/www10_sarwar.pdf), WWW 2001 | Paper (authors' group copy; item-to-item similarity, cosine) | 2026-11-29 |
| Paul Covington, Jay Adams, and Emre Sargin, [Deep Neural Networks for YouTube Recommendations](https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/), RecSys 2016 | Paper (two-stage candidate generation and ranking) | 2026-11-29 |
| Oren Barkan and Noam Koenigstein, [Item2Vec: Neural Item Embedding for Collaborative Filtering](https://arxiv.org/abs/1603.04259), arXiv:1603.04259, 2016 | Paper (item embeddings from co-occurrence) | 2026-11-29 |
| Allison Chaney, Brandon Stewart, and Barbara Engelhardt, [How Algorithmic Confounding in Recommendation Systems Increases Homogeneity and Decreases Utility](https://arxiv.org/abs/1710.11214), arXiv:1710.11214 (RecSys 2018) | Paper (feedback loops, homogenization) | 2026-11-29 |
| [What is Amazon Personalize?](https://docs.aws.amazon.com/personalize/latest/dg/what-is-personalize.html) — Amazon Personalize documentation | Vendor documentation (managed recommender) | 2026-11-29 |
| [About recommendation models](https://cloud.google.com/retail/docs/models) — Google Cloud, AI Commerce Search documentation | Vendor documentation (managed recommendation model types) | 2026-11-29 |
| Ron Kohavi, Diane Tang, and Ya Xu, *Trustworthy Online Controlled Experiments* (Cambridge University Press, 2020) | Book (A/B testing, guardrail metrics) | 2026-11-29 |

## Review notes

- Full exercise for the D29-T03 "Recommendation engine" item; H2s follow the data lake and URL
  shortener exemplars. Three Mermaid figures (containers with three subgraphs and 12 nodes, the
  candidate funnel, the product-page sequence); check Figure 1 at phone width.
- Agrees with the data platform brief: 4,000,000 requests a day, 46/s, 185/s, 50,000 products,
  top-20 lists × 2,000,000 × 8 B = 320 MB. Reused: 16,000,000 clickstream events, 180,000 order
  lines, the 24-partition clickstream topic, Silver pseudonymization and erasure ledger, 30-day
  erasure target, 2 GB per vCPU-hour (data lake A8, applied loosely to pair counting), tier 3
  degraded mode, 1 vCPU-hour = 1 CU.
- New exercise assumptions: R2 (80/20 mix), R5 (3× overhead), R6 (4,000,000 product views a day),
  R7 (1.5 sessions per DAU), R8 (200 candidates), R9 (20 µs per candidate), R10 (2 ms per request),
  R11 (30-day co-view window, 16 B pair rows), R12 (3× sale day); NFR-1's 300 ms / 50 ms / 25 ms;
  NFR-2's 99.5%; NFR-3's 5 minutes / 1 minute / 24 hours; the 20-customer support threshold; the
  2-per-brand cap; one exploration slot; 1% popularity-only holdout; 4 vCPU-hours for candidates and
  features, 1 for export, 8 for weekly ranker training; 1 ms per streaming event; the 2,000 CU
  budget; fill below 5 items; 14-day no-impression alert; 50-view session cap. Reviewer: recheck
  555/s, 960 MB and 1.9 GB, 8 MB, 96 MB, 555 reads/s, 65.7 million and 1 GB, 19 pairs and 342
  million and 5.5 GB, 10.4 vCPU-hours, 2 and 4 pods, 0.74 vCPU for online scoring, 1,442 CU (72%),
  1,095 CU (76%), and the cosine example (0.224 and 0.067).
- Managed services: Amazon Personalize (title "What is Amazon Personalize? - Amazon Personalize")
  and Google Cloud's recommendation models, now documented under "AI Commerce Search in Gemini
  Enterprise for Customer Experience" (model types include Others You May Like, Frequently Bought
  Together, and Recommended for You). Neither is recommended; EU availability must be checked in
  each provider's current regional documentation. Azure's former personalization service is not
  named because its status could not be confirmed. Spark MLlib ALS checked on spark.apache.org.
- GDPR is mentioned only for the principle that pseudonymized data remains personal data (cited on
  the data lake exercise via the EDPB guidelines); opt-out scope and erasure timing are planning
  assumptions, with "ask counsel".
- Covington et al. is cited only for the two-stage architecture, not as an example company; the
  worked numbers are invented.
