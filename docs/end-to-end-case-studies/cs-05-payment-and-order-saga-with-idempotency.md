---
title: "Case study 05: Payment and order-processing workflow using Saga and idempotency"
description: "Vellacourt Market runs multi-seller grocery orders as an orchestrated saga: authorization, seller acceptance, substitutions, final capture, refunds, unknown outcomes, reconciliation."
domain: "End-to-end case studies"
level: "Advanced"
status: Draft
estimated_time: "90-120 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D04-T03
  - D04-T04
  - D08-T01
  - D08-T02
  - D05-T02
  - D06-T01
prerequisites:
  - Transactions, sagas, and delivery guarantees
  - Event-driven architecture
  - Resilience mechanics, timeouts, retries, and backpressure
  - API design, REST, GraphQL, gRPC, and async APIs
tags:
  - case-study
  - saga
  - idempotency
  - payments
  - transactional-outbox
  - state-machine
---

# Case study 05: Payment and order-processing workflow using Saga and idempotency

> A grocery order is a promise that changes shape before it is kept: shops reject lines, apples
> weigh more than estimated, a sold-out yoghurt becomes another brand. The money has to follow
> exactly, across a payment provider that sometimes does not answer. This case builds an orchestrated
> saga with idempotency keys at every boundary, an explicit state for "we do not know yet", and a
> daily reconciliation that proves no customer was charged twice and no seller paid for nothing.

!!! abstract "Case facts"
    **Level:** Advanced (Level 3 throughout) · **Time:** 90-120 minutes · **Status:** Draft ·
    **Last verified:** 2026-12-12 · **Applies:**
    [transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md),
    [resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md),
    [message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md),
    [event-driven architecture](../messaging-and-streaming/event-driven-architecture.md),
    [API design](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md),
    [relational databases](../databases-and-storage/relational-databases-and-sql-internals.md)

The saga mechanics (compensation, pivot, outbox, inbox) are taught on the
[transactions page](../distributed-systems/transactions-sagas-and-delivery-guarantees.md), whose
AtlasMart checkout is a four-step, single-merchant saga. This case adds what real marketplaces need:
several sellers per order, a final amount that differs from the authorized one, refunds, unknown
payment outcomes, and settlement reconciliation. Double-entry ledgers are taught on
[Banking and finance](../industry-architectures/banking-and-finance.md) and only used here. Every
number is a labelled **Vellacourt assumption** (V-n) or arithmetic from one.

## Business context and outcome

Vellacourt Market (fictional, `vellacourt.example`) is an online grocery marketplace. Customers fill
one basket from several independent local sellers (a greengrocer, a butcher, a bakery, a
delicatessen); seller staff pick their part in store with Vellacourt's picking app, couriers
collect from each seller, and one consolidated delivery arrives in a booked slot. Vellacourt is the
merchant of record: it takes one card payment per order through a payment service provider (PSP)
and pays sellers weekly, minus commission, through the PSP's marketplace payout feature.

Today's checkout charges the estimated total immediately and refunds differences by hand. Last
quarter that produced duplicate charges after mobile retries, refunds keyed twice by agents, and a
month-end difference between what the PSP settled and what finance expected that took a week to
explain.

Outcomes agreed with the CEO, the Head of Payments, and the Finance Controller:

- **O-1:** customers pay exactly for what they receive, once, and are never charged for unavailable
  items.
- **O-2:** no duplicate charge or duplicate refund, whatever retries happen anywhere.
- **O-3:** every order reaches a terminal state, even when the PSP, a seller, or a service fails.
- **O-4:** finance can prove each day that Vellacourt's records match the PSP's settlement.
- **O-5:** card numbers never enter Vellacourt's systems.

## Stakeholders and users

| Stakeholder | What they need | Role in decisions |
|---|---|---|
| Customers | Accurate charges, clear status, quick refunds | Users |
| Sellers (600, assumption V-13) | Orders they can accept or reject, correct weekly payouts | Users of the seller app |
| Head of Payments | Few declines, no duplicate charges, controlled overage cost | **Decides payment policy** (buffer, overage) |
| Finance Controller | Daily reconciliation, auditable payouts | Owns reconciliation and break targets |
| Customer service (40 agents, assumption) | Safe refunds with clear limits | Users of the refund tool |
| Order platform team (7 engineers, assumption) | An operable workflow | Build and run it |
| PSP | Correct use of its API, idempotency keys, and webhooks | External provider |
| Counsel and PCI DSS assessor | Marketplace funds flow and card data scope | Confirm C-4 and NFR-8 |
| CTO | A design the team can run | **Decides architecture** |

## Functional requirements

1. **FR-1** Checkout creates one order with one sub-order per seller, reserves stock and a delivery
   slot, and authorizes the estimated total plus a buffer (V-7).
2. **FR-2** Each seller accepts or rejects its sub-order by a deadline (V-12); a rejected sub-order
   is dropped and the customer told; if every seller rejects, the order is cancelled.
3. **FR-3** Picking records actual weights, substitutions (within the customer's preferences), and
   unavailable lines.
4. **FR-4** After all sub-orders are picked, capture the final amount once, never above the
   authorized amount; the rest of the authorization is released.
5. **FR-5** Customers may cancel until picking starts; completed steps are compensated.
6. **FR-6** Customer service issues full or partial refunds after delivery, never exceeding the
   captured amount, with approval above an agent limit.
7. **FR-7** The customer sees the order's state at every step, including "confirming payment".
8. **FR-8** Each day, PSP settlement lines are reconciled with internal payment operations; seller
   payouts are computed only from reconciled captures and refunds.

## Non-functional requirements (measurable targets)

| ID | Attribute | Target | How measured |
|---|---|---|---|
| NFR-1 | Duplicate money movements | 0 duplicate captures or refunds | Database constraints; daily reconciliation |
| NFR-2 | Checkout latency | p95 ≤ 1.5 s, p99 ≤ 3 s, excluding a customer authentication challenge | Histogram at the order API |
| NFR-3 | Availability | Checkout 99.9% monthly; in-flight orders resume within 15 min of a zone failure | Checkout SLI; age-in-state of orders |
| NFR-4 | Unknown payment outcomes | 99% resolved automatically within 30 min; 100% within 24 h | Payment operations in `UNKNOWN`, by age |
| NFR-5 | Reconciliation | All settlement lines matched or in the break queue by 10:00 next day; no break older than 3 business days | Reconciliation job and break queue |
| NFR-6 | Amount correctness | Capture ≤ authorized and ≤ picked value; 0 charges for unavailable lines | Per-order check at capture; sampled audit |
| NFR-7 | Recovery | RPO 0 for order and payment state; RTO 30 min | Synchronous replica; failover drill |
| NFR-8 | Card data | 0 card numbers in Vellacourt systems | PSP-hosted fields; DLP scans |
| NFR-9 | Capacity | 4.8 orders/s and 150 messages/s at design peak, CPU < 60% | Quarterly load test |

## Workload assumptions and capacity estimates

| # | Vellacourt assumption | Value |
|---|---|---|
| V-1 | Orders on an ordinary day | 40,000 |
| V-2 | Sellers per order, average (maximum) | 2.2 (5) |
| V-3 | Lines per order | 35 |
| V-4 | Busiest-hour share; peak-day factor (pre-holiday); design headroom | 12%; 1.8×; 2× |
| V-5 | Average estimated basket | 84.00 EUR |
| V-6 | Lines weight-priced / substituted / unavailable with no substitute | 20% / 8% / 3% |
| V-7 | Authorization buffer above the estimate (check PSP and card network rules) | 10% |
| V-8 | Orders whose final total exceeds the authorized amount; average excess | 0.4%; 1.80 EUR |
| V-9 | Orders with a post-delivery refund | 6% |
| V-10 | PSP call timeout; share of PSP calls ending with no answer | 8 s; 0.05% |
| V-11 | Latest delivery slot; authorization validity for the card mix (check PSP docs) | 5 days; 7 days |
| V-12 | Seller acceptance deadline | 30 min |
| V-13 | Sellers | 600 |
| V-14 | Messages per order (commands, replies, events); message size; outbox retention | 27; 1 KB; 7 days |

- **Order rate:** average 40,000 ÷ 86,400 ≈ **0.46/s**; busiest hour 12% × 40,000 = 4,800 ÷ 3,600 ≈
  **1.33/s**; peak day 1.8 × 1.33 ≈ 2.4/s; **design 4.8/s**.
- **Messages (V-14):** for 2.2 sellers, reserve 2 × 2.2 + authorize 2 + accept 2 × 2.2 + pick
  2 × 2.2 + capture 2 + delivery 2 ≈ 19 commands and replies, plus about 8 published events ≈ 27.
  Design peak 4.8 × 27 ≈ **130 messages/s** (NFR-9 allows 150); average 0.46 × 27 ≈ 12/s.
- **PSP calls per day:** 40,000 authorizations + 40,000 captures + 6% × 40,000 = 2,400 refunds +
  about 400 re-authorizations (1%, assumption) ≈ **82,800**. At V-10's 0.05%, about **41 unknown
  outcomes a day**: far too many for people, so resolution must be automatic (NFR-4).
- **Storage:** order lines 35 × 40,000 = 1.4M rows/day; saga step log about 15 rows per order =
  600,000 rows/day; outbox 27 × 40,000 × 1 KB ≈ 1.1 GB/day, about 7.6 GB over V-14's 7 days.
- **Money:** a basket estimated at 84.30 is authorized at 84.30 × 1.10 = 92.73; after weights and
  substitutions it comes to 87.12; capture 87.12 and the remaining 5.61 is released. V-8's overage:
  0.4% × 40,000 = 160 orders/day × 1.80 = **288 EUR/day** (about 8,640 EUR a month) absorbed by
  Vellacourt (ADR-02). A 15% buffer would cut that but hold more of every customer's money.

## Constraints and assumptions

- **C-1** One cloud region, three zones; PostgreSQL and a managed message broker are already run by
  the platform team.
- **C-2** One PSP, whose API supports authorization, partial capture that releases the remainder,
  void, partial refund, idempotency keys, signed webhooks, query by merchant reference, and a daily
  settlement file. Its exact semantics are read from its documentation, not assumed.
- **C-3** Card networks and the PSP set authorization validity and amount tolerances (V-7, V-11):
  confirm with the PSP before launch.
- **C-4** Whether a marketplace that collects money for sellers needs a payment licence, or must use
  the PSP's segregated marketplace product, is a legal question: Vellacourt uses the PSP product and
  asks counsel to confirm.
- **C-5** Seven engineers, six months to launch; card entry stays in PSP-hosted fields.

## Architecture options considered

| Option | Summary | Strengths | Weaknesses |
|---|---|---|---|
| A. Capture at checkout, refund differences | Today's design, automated | Simple; money in hand early | Customers charged for unavailable items, then refunded; refund fees and complaints; fails O-1 |
| B. Choreographed saga | Services react to each other's events, as in [Lab 16](../labs/lab-16-event-driven-workflow.md) | No central component; loose coupling | Seven steps, per-seller branches, and timers spread across services; nobody can answer "where is order X?" |
| C. Orchestrated saga in an Order Orchestrator service on PostgreSQL (**chosen**) | A durable state machine per order sends commands and handles replies, deadlines, and compensations | Workflow visible in one place; timers and per-seller branches natural; uses existing skills | The orchestrator must not absorb business logic; its own durability is our job |
| D. Orchestrated saga on a durable execution engine | Workflow code run by an engine that persists every step | Retries, timers, and history built in | A new platform to run and learn for one workflow type; see the alternatives section |
| E. Distributed transaction (two-phase commit) | One atomic commit across services and the PSP | Atomicity on paper | The PSP and sellers cannot take part; holds locks for minutes; rejected outright |

## Chosen architecture and rationale

Option C. The rule in one sentence: **the orchestrator owns the order's state and the next step;
each participant owns its own data and makes every command idempotent; every boundary carries a key
derived from the business operation.** Choreography stays at the edges: notifications, analytics,
and seller dashboards subscribe to the orchestrator's published events.

```mermaid
flowchart TB
    CU["Customer app"] -->|"checkout, status"| VM["Vellacourt Market<br/>vellacourt.example"]
    SE["Seller staff<br/>(seller app)"] -->|"accept, pick results"| VM
    CS["Customer service<br/>(refund tool)"] -->|"refunds"| VM
    VM -->|"authorize, capture,<br/>void, refund"| PSP["Payment service provider"]
    PSP -->|"signed webhooks,<br/>daily settlement file"| VM
    VM -->|"collection and delivery jobs"| CO["Courier platform"]
```

*Figure 1. System context (C4 level 1). The PSP is the only party that moves money, and it reports
back twice: by webhook within seconds and by settlement file the next day.*

```mermaid
flowchart TB
    subgraph EDGE["Edge"]
        API["Order API<br/>checkout, status"] ~~~ SAPI["Seller API"] ~~~ RT["Refund tool"]
    end
    subgraph WF["Workflow"]
        ORC["Order Orchestrator<br/>state machine, timers"] --> ODB[("Orders DB<br/>orders, saga state,<br/>outbox, inbox")]
    end
    subgraph PART["Participants"]
        INV["Inventory and slots"] ~~~ PAY["Payment service"] ~~~ PICK["Picking service"]
        PDB[("Payments DB<br/>operations, keys,<br/>outbox, inbox")]
    end
    subgraph ASYNC["Messaging and back office"]
        BR["Message broker<br/>commands, replies, events"] ~~~ REC["Reconciliation job"] ~~~ LED[("Finance ledger<br/>seller payables")]
    end
    EDGE ~~~ WF
    WF ~~~ PART
    PART ~~~ ASYNC
    API --> ORC
    SAPI --> ORC
    RT --> PAY
    PAY --> PDB
    ORC -->|"outbox relay"| BR
    BR --> INV
    BR --> PAY
    BR --> PICK
    REC --> PDB
    REC --> LED
```

*Figure 2. Containers (C4 level 2). The orchestrator and the payment service each write state,
outbox, and inbox rows in one local transaction; the broker delivers at least once.*

- **Order API** accepts checkout with an `Idempotency-Key` header, creates the order and the saga's
  first command in one transaction, and returns `202 Accepted` with a status URL.
- **Order Orchestrator** stores one saga row per order (state, version, deadline), sends commands
  through its outbox, consumes replies through its inbox, and runs a timer sweep for deadlines.
- **Payment service** is the only caller of the PSP. It stores every operation with its key and
  status before calling, verifies and deduplicates webhooks, and owns the unknown-outcome logic.
- **Inventory and slots, Picking service, Seller API** are ordinary participants with inboxes.
- **Reconciliation job** loads the PSP settlement file daily, matches it, and posts reconciled
  amounts to the finance ledger, from which seller payouts are computed.

## Request and data flow walkthrough

### The order state machine

```mermaid
stateDiagram-v2
    [*] --> Reserving
    Reserving --> Rejected: no stock or slot
    Reserving --> Authorizing: reserved
    Authorizing --> PaymentUnknown: PSP timeout
    PaymentUnknown --> Authorizing: resolved, retry same key
    Authorizing --> Compensating: declined
    Authorizing --> AwaitingSellers: authorized
    AwaitingSellers --> Compensating: all sellers reject or customer cancels
    AwaitingSellers --> Confirmed: at least one seller accepts
    Confirmed --> Picking
    Picking --> Capturing: all sub-orders picked
    Capturing --> Captured: captured
    Captured --> Delivered
    Delivered --> Closed: refund window ends
    Compensating --> Cancelled: void and release done
    Rejected --> [*]
    Cancelled --> [*]
    Closed --> [*]
```

*Figure 3. Order state machine. `Confirmed` is the pivot: before it, failures compensate; after it,
the order only moves forward. Refunds are a separate entity and do not change the order's state.*

| # | Step (participant) | Type | Compensation | Idempotency key |
|---|---|---|---|---|
| T1 | Reserve stock per seller and the delivery slot (Inventory) | Compensatable | Release (expires after 45 min anyway, assumption) | `order:reserve:seller` |
| T2 | Authorize estimate + 10% (Payment) | Compensatable | Void the authorization | `order:auth:n` (n = attempt series, below) |
| T3 | Seller acceptance, per seller in parallel (Seller API) | Compensatable per seller | Drop that sub-order and release its stock | `order:accept:seller` |
| T4 | Confirm order (Orchestrator) | **Pivot** | None automatic; customer cancellation is a separate flow | `order:confirm` |
| T5 | Picking with substitutions (Picking) | Retriable | — | `order:pick:seller` |
| T6 | Capture final amount (Payment) | Retriable | Refund only through FR-6 | `order:capture` |

**Why this order.** Stock and slots fail most often and cost nothing to release, so they go first.
Authorization must happen while the customer is present (they may need to complete an
authentication challenge in the PSP's component), so it precedes the minutes-long seller step.
Confirmation is the first promise the customer relies on. **The deadlines nest:** the 45-minute
reservation outlives authorization plus the 30-minute acceptance (V-12), and a saga stuck in
`PaymentUnknown` extends it once by 30 minutes (assumption); the 7-day authorization validity
(V-11) outlives the latest 5-day slot plus picking, or capture would fail.

**Multi-seller partial outcomes.** If a seller rejects, only its sub-order is compensated: its
reservation is released, its lines leave the order, and the customer is notified and may cancel the
whole order until picking starts. The authorization stays as it is; the lower final capture
releases the difference (where the PSP supports reducing an authorization, the payment service may
do so early). If the remaining basket falls below the 25.00 EUR minimum order (assumption), the
order is compensated entirely.

### Happy path

```mermaid
sequenceDiagram
    participant C as Customer app
    participant A as Order API
    participant O as Orchestrator
    participant I as Inventory
    participant P as Payment service
    participant X as PSP
    participant S as Seller API
    C->>A: POST /v1/checkouts, Idempotency-Key ck-77
    A->>O: order O-1 plus first command, one transaction
    A-->>C: 202 Accepted, status URL
    O->>I: reserve, key O-1:reserve:S1 and S2
    I-->>O: reserved
    O->>P: authorize 92.73, key O-1:auth:1
    P->>X: authorize, Idempotency-Key O-1:auth:1
    X-->>P: authorized, ref psp-981
    P-->>O: authorized
    O->>S: accept requests, deadline 30 min
    S-->>O: S1 accepted, S2 accepted
    Note over O: pivot, state Confirmed
    O->>S: pick lists
    S-->>O: picked, final 87.12 with substitutions
    O->>P: capture 87.12, key O-1:capture
    P->>X: final capture 87.12
    X-->>P: captured, remainder released
    P-->>O: captured
    O-)C: receipt with the final amount
```

*Figure 4. Happy path. Every arrow between services is a message through an outbox and an inbox;
only the payment service talks to the PSP, always with the key of the operation.*

If the PSP asks for customer authentication, the authorize reply is `action required`; the app
completes the challenge in the PSP's component, and the PSP's webhook resumes the saga.

### Failure path: the authorization times out

```mermaid
sequenceDiagram
    participant O as Orchestrator
    participant P as Payment service
    participant X as PSP
    O->>P: authorize 92.73, command O-1:auth:1
    P->>P: insert operation PENDING with key O-1:auth:1
    P->>X: authorize, Idempotency-Key O-1:auth:1
    Note over P,X: no reply within 8 s
    P->>P: mark UNKNOWN, never FAILED
    P-->>O: outcome unknown
    O->>O: state PaymentUnknown, app shows confirming payment
    P->>X: retry after backoff, same key
    X-->>P: stored result replayed, authorized psp-981
    X-)P: webhook authorization succeeded
    P->>P: inbox drops the duplicate webhook
    P-->>O: authorized
    O->>O: state AwaitingSellers
    Note over P,X: if still unknown after 15 min, query by merchant reference
```

*Figure 5. Payment timeout. The request may or may not have reached the PSP; the same key makes
asking again safe, and no step treats silence as a decline.*

The resolution ladder for an `UNKNOWN` operation, each rung automatic:

1. **Retry with the same key** at 2, 4, 8, and 16 s with jitter: the PSP either processes it once or
   replays its stored result (see [Lab 04](../labs/lab-04-idempotency-and-duplicates.md)).
2. **Accept a webhook** for that operation, verified and deduplicated by the PSP's event id.
3. **Query by merchant reference** after 15 minutes: found means adopt its status; "not found" from
   an authoritative query means the request never arrived, so mark `FAILED_NOT_RECEIVED` and let the
   orchestrator compensate or ask the customer to pay again with a **new** key `O-1:auth:2`.
4. **Reconciliation backstop:** an authorization or capture that appears in the PSP's records but
   not as succeeded in ours is an orphan; orphan authorizations are voided, orphan captures
   refunded, both through the same keyed operations.

The customer's app retrying checkout reuses `ck-77`, so it gets the same order and status, never a
second order. **A new key is issued only after the old operation is known to have failed.**

### Refunds

A refund request from the tool gets an id when the agent opens the form (`refund:R-5531`), so
double-clicks and tool retries post one refund. The payment service, in one transaction, locks the
payment row, checks that captured minus succeeded and pending refunds covers the amount, inserts the
operation, and writes the outbox row; then it calls the PSP with that key. Agents may refund up to
50.00 EUR per order; above that a supervisor approves (assumption).

## Data model and storage decisions

```mermaid
erDiagram
    ORDER ||--|{ SUB_ORDER : "split by seller"
    SUB_ORDER ||--|{ ORDER_LINE : contains
    ORDER ||--|| SAGA_STATE : "driven by"
    ORDER ||--|| PAYMENT : "paid by"
    PAYMENT ||--o{ PAYMENT_OPERATION : "authorize, capture, void, refund"
    PAYMENT_OPERATION |o--o{ SETTLEMENT_LINE : "matched to"
    SAGA_STATE {
        string order_id PK
        string state
        int machine_version
        timestamp deadline
    }
    PAYMENT_OPERATION {
        string operation_id PK
        string payment_id FK
        string kind
        string idempotency_key UK
        bigint amount_minor
        string status
        string psp_reference
    }
    SETTLEMENT_LINE {
        string file_id
        int line_no
        string psp_reference
        string type
        bigint amount_minor
        string match_status
    }
```

*Figure 6. Orders and payments. Amounts are integer minor units with a currency on the payment;
operations are never updated except for status, and every money movement is one operation row.*

The database, not application code, enforces the money rules (PostgreSQL syntax):

```sql
-- One live capture per payment, and keys are unique per operation.
CREATE UNIQUE INDEX one_capture ON payment_operation (payment_id)
  WHERE kind = 'capture' AND status IN ('pending', 'unknown', 'succeeded');
ALTER TABLE payment_operation ADD CONSTRAINT key_unique UNIQUE (idempotency_key);
ALTER TABLE payment_operation ADD CONSTRAINT positive CHECK (amount_minor > 0);
-- Refund check runs under SELECT ... FOR UPDATE on the payment row, in the same transaction:
-- captured - (refunds succeeded + pending + unknown) >= requested amount.
```

Unknown and pending refunds count against the refundable amount, so a refund whose outcome is not
yet known cannot be "made up" by a second one. Saga state and orders share one database so a state
change, its outbox command, and its inbox record commit together; payments have their own database
because their security scope and owners differ. Orders, operations, and settlement lines are kept
for the retention period finance and counsel set; outbox rows for 7 days (V-14).

## API and integration contracts

| Contract | Semantics | Notes |
|---|---|---|
| `POST /v1/checkouts` | `Idempotency-Key` header (client UUID per checkout attempt); 202 with order id and status URL | Same key, same body: stored response; same key, different body: 422 (pattern of the IETF Idempotency-Key draft) |
| `GET /v1/orders/{id}` | Current state, lines, estimate, final amount | Customer sees only their orders (object-level authorization) |
| Commands (`inventory.reserve`, `payments.authorize`, `payments.capture`, ...) | Envelope: command id = idempotency key, order id, saga version, deadline | Participants dedupe in their inbox and reply with the stored result |
| Replies and events (`order.confirmed`, `payment.captured`, `refund.succeeded`, ...) | Published through outboxes, key = order id | At least once; consumers dedupe on event id |
| PSP API | Authorize, capture, void, refund with `Idempotency-Key`; query by merchant reference | Merchant reference = operation id |
| PSP webhooks | Signed; verified, stored in the inbox by PSP event id, then processed | Out-of-order delivery expected: status only moves forward |
| PSP settlement file | Daily; captures, refunds, chargebacks, fees, payouts per batch | Loaded idempotently by file id; control totals checked |

### Reconciliation against the settlement file

```mermaid
flowchart TB
    F["PSP settlement file<br/>file id, control totals"] --> L["Load lines idempotently"]
    L --> M["Match on PSP reference,<br/>then merchant reference"]
    OPS[("Payment operations<br/>succeeded, unknown")] --> M
    M -->|"matched"| POST["Post to finance ledger:<br/>receivable, fees, seller payables"]
    M -->|"in file, not ours"| ORPH["Orphan: void or refund<br/>with a keyed operation"]
    M -->|"ours, not in file"| TIME["Timing: carry forward 2 days,<br/>then break"]
    M -->|"amount differs"| BRK["Break queue,<br/>owner and age"]
    POST --> PAYO["Weekly seller payouts<br/>from reconciled amounts only"]
```

*Figure 7. Daily reconciliation. Only reconciled captures and refunds reach seller payables, so a
payout never depends on a capture the PSP did not settle.*

Matched lines become double-entry postings in the finance ledger (PSP receivable, fee expense,
seller payables, commission income), designed as on [Banking and finance](../industry-architectures/banking-and-finance.md).
Chargebacks arrive in the same file and open a case; a lost chargeback debits the seller's payable
or Vellacourt's loss account by policy.

## Security and trust boundaries

- **Card data:** card entry in PSP-hosted fields; Vellacourt stores only PSP tokens and references.
  The checkout pages can still affect payment security, so the PCI DSS assessor confirms scope
  ([Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)).
- **Webhooks:** signature verified with the PSP's current key, timestamp within 5 minutes
  (assumption), then stored in the inbox before processing; unsigned calls are dropped and counted.
- **Only the payment service holds PSP credentials,** in the secrets manager, rotated; the refund
  tool calls the payment service, never the PSP.
- **Refund abuse:** per-agent limits, supervisor approval above 50.00 EUR, daily refund reports per
  agent; refunds above the captured amount are impossible by constraint.
- **Sellers** see only their sub-orders; seller API checks ownership on every object (BOLA).
- **Idempotency keys are not secrets** but are scoped per client account, so one client's key cannot
  replay another's response.

## Reliability, failover, and disaster recovery

| Failure | Detection | What happens | Customer impact |
|---|---|---|---|
| PSP slow or down | Timeouts, `UNKNOWN` count | Resolution ladder; circuit breaker opens; new checkouts get "payment unavailable, try again shortly" | Checkout paused; in-flight orders wait in `PaymentUnknown` |
| Broker unavailable | Relay errors | Outbox rows accumulate in each database; relays drain them later | Slower progress, nothing lost |
| Orchestrator crash | Health checks | New instance reads saga rows and re-sends the current step's command with the same key | Seconds of delay |
| Seller misses the deadline | Timer sweep | Reminder at 20 min; at 30 min the sub-order is rejected and compensated | Customer told, may cancel |
| Capture fails: authorization expired | PSP response | Merchant-initiated re-authorization with the stored payment token (where the customer agreed at checkout), key `O-1:auth:2`; else ask the customer | Rare; payment link by message |
| Zone failure | Database failover | Synchronous replica promoted (RPO 0); services restart in other zones | Up to NFR-3's 15 min pause |

On regional disaster, orders resume from the restored database; the reconciliation of that day
detects any PSP operation whose result was lost in flight (see
[Case study 10](cs-10-multi-region-disaster-recovery.md) for the regional pattern).

## Scaling and performance strategy

- At 4.8 orders/s and 130 messages/s, one PostgreSQL primary per database and one broker cluster
  are far from limits; the orchestrator scales horizontally by partitioning sagas by order id across
  consumers, and the timer sweep claims due rows with `FOR UPDATE SKIP LOCKED`.
- Checkout latency is dominated by the first synchronous steps (reservation and authorization,
  NFR-2); seller acceptance and picking are asynchronous and never on the request path.
- At 10× (48 orders/s, 1,300 messages/s), the first pressure is the PSP's rate limit per merchant
  account and the outbox relay; partitioned relays and the PSP's higher tier are the levers.

## Observability and operations

- **Dashboards:** orders per state and age in state; compensation rate by cause; `UNKNOWN` operations
  by age; webhook lag; reconciliation matched share, breaks by type and age; overage cost per day.
- **Alerts** (assumptions): any order past its state deadline by 10 minutes; more than 20 `UNKNOWN`
  operations older than 15 minutes; any break older than 2 business days; capture success below 99%
  in an hour.
- **Tracing:** the order id and the operation key are trace attributes on every command, reply, PSP
  call, and webhook, so one search shows an order's whole saga
  ([Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md)).
- **Runbooks** map each stuck state to an action; staff can **resume** or **compensate** a saga from
  an admin tool, never edit its row.

## Deployment and release strategy

- Each saga row records the **state machine version** it started with. A release that adds or
  reorders steps runs new orders on the new version while in-flight orders finish on the old one;
  old versions are removed only when no saga uses them.
- Commands and events evolve additively; participants accept both versions during a release.
- Payment changes ship behind flags, first in the PSP's test environment with its test cards, then
  to 5% of orders; the reconciliation break rate is a release gate.

## Cost model

Illustrative rate: **1 vCPU-hour = 1 CU**, 730 hours a month; sizes are assumptions.

| Line | Sizing | vCPU |
|---|---|---|
| Order API, orchestrator, seller API | 3 zones × (4 + 2 + 2) | 24 |
| Payment service, inventory, picking | 3 zones × (2 + 2 + 2) | 18 |
| Orders DB and payments DB (primary + synchronous replica each) | 2 × 2 × 4 | 16 |
| Managed broker (vCPU-equivalent) | 3 × 2 | 6 |
| **Always-on total** | | **64** |

- **Always-on:** 64 × 730 = **46,720 CU a month**; reconciliation 4 vCPU × 1 h × 30 = 120 CU;
  total ≈ **46,840 CU**, or 46,840 ÷ 1,200,000 orders ≈ **0.039 CU per order**.
- **What really costs money:** PSP fees (contract-specific, not modelled), the 8,640 EUR a month of
  absorbed overage (V-8), refunds caused by picking errors, and staff time on breaks. A 1-point
  change in the overage rate is worth more than the whole compute bill's tuning.

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| A code path treats a timeout as a decline and re-authorizes with a new key | Medium | High | `UNKNOWN` state; new key only after definite failure; tests with injected timeouts |
| PSP changes idempotency semantics (key retention period) | Low | High | Read and pin the documented window; resolution ladder does not depend on it beyond 24 h |
| Overage rate grows with a new seller category | Medium | Medium | Per-category buffers; daily overage dashboard |
| Orchestrator absorbs business rules (pricing, substitution policy) | Medium | Medium | Rules stay in participants; review of orchestrator changes |
| Seller payouts on unsettled captures | Low | High | Payouts only from reconciled lines (Figure 7) |
| Counsel rules the funds flow needs a licence | Low | High | PSP marketplace product from day one (C-4) |

## Architecture Decision Records

### ADR-01: Orchestrated saga with a durable state machine on PostgreSQL

- **Context.** Seven steps, parallel per-seller branches, deadlines from 8 s to 7 days, and
  compensations; support must answer "where is order X?" instantly.
- **Decision.** An Order Orchestrator owns each order's state machine, commands, timers, and
  compensations, with outbox and inbox in its database. Other consumers subscribe to its events.
- **Consequences.** One place to see and operate each order; the orchestrator is a critical
  component that must stay thin. Choreography remains for edge consumers.

### ADR-02: Authorize estimate plus 10%, capture the final amount once, absorb overage

- **Context.** Final amounts differ from estimates (V-6); charging at checkout fails O-1.
- **Decision.** Authorize at checkout for estimate × 1.10; capture once after picking, at most the
  authorized amount; any excess (V-8) is absorbed. The Head of Payments owns the buffer.
- **Consequences.** About 288 EUR a day of absorbed overage; customers see a larger pending amount
  than their final charge, explained in the app.

### ADR-03: Idempotency keys from business identity at every boundary

- **Context.** Retries happen at the app, broker, orchestrator, and PSP call (O-2).
- **Decision.** Keys are derived from the operation (`order:step:seller`, `order:auth:n`,
  `refund:id`), stored under unique constraints in the same transaction as the effect, and passed to
  the PSP. Transport message ids are never used as keys.
- **Consequences.** Duplicates return the original result everywhere; key formats are a contract.

### ADR-04: An unknown payment outcome is a state, resolved by evidence

- **Context.** About 41 PSP calls a day end without an answer (V-10).
- **Decision.** `UNKNOWN` is stored and shown; the resolution ladder (same-key retry, webhook,
  query, reconciliation) decides; a new key is issued only after a definite failure.
- **Consequences.** Some customers wait minutes for "confirming payment"; no double charges.

### ADR-05: Transactional outbox and inbox in every service, PSP webhooks included

- **Context.** Dual writes between databases and the broker lose or invent messages.
- **Decision.** State changes and outgoing messages commit together; consumers record message ids
  in an inbox in the same transaction as their effect; webhooks enter the same inbox.
- **Consequences.** At-least-once delivery with effectively-once effects, as practised in
  [Lab 16](../labs/lab-16-event-driven-workflow.md); relays need monitoring for lag.

## Alternative designs and why they were rejected

**Option D: a durable execution engine.** Workflow code (for example, using an open-source engine
such as Temporal) runs as ordinary functions while the engine persists every step, retry, and timer,
so a crash resumes exactly where it stopped. It was rejected for now: Vellacourt has one workflow
type at under 5 sagas per second, the team knows PostgreSQL, and a new stateful platform would
need its own operations, upgrades, and on-call skills within C-5's six months.

It wins when **several workflow types** (returns, seller onboarding, payouts) would each need the
same timer, retry, and versioning machinery; when **timers span weeks** and versioning in-flight
workflows by hand becomes error-prone; or when **a platform team already runs it**. The design is
kept portable: participants, keys, outbox, and inbox do not change if the orchestrator does.

**Option B: choreography** wins for a short, stable flow with no timers, such as a single-seller
shop with authorize-then-ship, which is what [Lab 16](../labs/lab-16-event-driven-workflow.md)
builds. **Option A: capture at checkout** wins when prices are fixed and fulfilment is immediate
(digital goods), or when the authorization validity is shorter than the lead time.

## Questions for the learner

1. The PSP shortens its idempotency-key retention to 24 hours. Which rung of the resolution ladder
   now matters most, and what changes for an operation still `UNKNOWN` at 23 hours?
2. Recompute daily overage cost for a 5% buffer if the share of orders over the authorization rises
   to 2% with the same average excess. Would you change ADR-02?
3. A seller accepts after its 30-minute deadline, when the sub-order is already compensated. What
   does the orchestrator do with the late reply, and which mechanism makes that safe?
4. Draw the state transitions for a customer who cancels while the order is in `PaymentUnknown`.
5. Finance wants seller payouts daily instead of weekly. What must be true of reconciliation first?

## Related topics

- **Before:** [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md);
  [Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md);
  [Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md);
  [API design](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md)
- **Alongside:** [Lab 04: idempotency and duplicates](../labs/lab-04-idempotency-and-duplicates.md);
  [Lab 16: event-driven workflow](../labs/lab-16-event-driven-workflow.md);
  [Banking and finance](../industry-architectures/banking-and-finance.md);
  [E-commerce](../industry-architectures/e-commerce.md);
  [Case study 04](cs-04-e-commerce-with-flash-sale-traffic.md); [Case study 13](cs-13-real-time-fraud-detection-pipeline.md);
  [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md)
- **Next:** [application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md).

## References

| Source | Type | Checked |
|---|---|---|
| H. Garcia-Molina and K. Salem, [Sagas](https://www.cs.cornell.edu/andru/cs711/2002fa/reading/sagas.pdf) (SIGMOD 1987) | Research paper | 2026-12-12 |
| IETF HTTPAPI WG, [The Idempotency-Key HTTP Header Field](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/) (draft-09) | Internet-Draft (work in progress) | 2026-12-12 |
| IETF, [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html), section on idempotent methods | Standard | 2026-12-12 |
| Chris Richardson, [Pattern: Saga](https://microservices.io/patterns/data/saga.html) and [Pattern: Transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html) | Pattern descriptions | 2026-12-12 |
| PCI Security Standards Council, [Document library](https://www.pcisecuritystandards.org/document_library/) | Standard publisher (PCI DSS v4.0.1) | 2026-12-12 |
| Martin Kleppmann, *Designing Data-Intensive Applications* (O'Reilly, 2017), chapters 9 and 12 | Book (consistency, end-to-end argument, idempotence) | 2026-12-12 |

## Review notes

- Template H2s in order, then Related topics, References, Review notes. Seven Mermaid figures:
  context, containers, state machine, happy and timeout sequences, ER diagram, reconciliation data
  flow. Five ADRs; alternatives D, B, and A with the conditions under which each wins.
- Complements the [banking page](../industry-architectures/banking-and-finance.md): that page owns
  the ledger, rails, and bank-side unknown outcomes; this case owns the merchant-side saga, the PSP
  boundary, and settlement-file reconciliation. It extends, and does not repeat, the AtlasMart
  checkout saga on the transactions page.
- Every number is a Vellacourt assumption (V-1 to V-14 and those labelled inline: 45-minute
  reservation, 30-minute extension, 25.00 EUR minimum, 50.00 EUR agent limit, 5-minute webhook
  tolerance, 1% re-authorizations, alert thresholds, vCPU sizes). Recheck: 0.46/1.33/2.4/4.8 orders/s,
  27 and 130 messages/s, 82,800 PSP calls and 41 unknowns a day, 92.73/87.12/5.61, 288 EUR/day,
  1.1 GB/day and 7.6 GB outbox, 46,840 CU and 0.039 CU per order.
- PSP behaviour (partial capture releasing the remainder, key retention, query by reference,
  authorization validity, amount tolerance) is stated as a requirement on the PSP (C-2, C-3), not as
  any provider's documented behaviour. The IETF Idempotency-Key draft was draft-09, an active
  Internet-Draft dated 2026-11-21, when checked. Licensing of marketplace funds is left to counsel.
