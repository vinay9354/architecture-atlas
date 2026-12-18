---
title: "Case study 06: Real-time notification and event-processing platform"
description: "Cindral Delivery fans order events out to customers, couriers, and restaurants by push, SMS, email, and WebSocket, with priority lanes, idempotent sends, and provider failover."
domain: "End-to-end case studies"
level: "Advanced"
status: Draft
estimated_time: "90-120 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D08-T01
  - D08-T02
  - D08-T03
  - D04-T03
  - D04-T04
  - D09-T02
  - D05-T02
  - D12-T05
prerequisites:
  - Message queues and brokers
  - Event-driven architecture
  - "Resilience mechanics: timeouts, retries, and backpressure"
  - Transport and application protocols
tags:
  - case-study
  - notifications
  - websocket
  - priority-queues
  - idempotency
  - provider-failover
---

# Case study 06: Real-time notification and event-processing platform

> A delivery app lives on its messages: "your courier is outside", "new order", "the restaurant
> cancelled". This case turns a tangle of services that each call push and SMS providers directly
> into one platform that decides who hears what, on which channel, in which order, and how fast,
> so that a safety alert never queues behind a marketing campaign and nobody gets the same text
> fourteen times.

!!! abstract "Case facts"
    **Level:** Advanced (Level 3 throughout) · **Time:** 90-120 minutes · **Status:** Draft ·
    **Last verified:** 2026-12-12

The case follows the [design method](../system-design-exercises/design-method.md) and applies
[Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md),
[Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md),
[Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md),
[Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md),
[Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md),
and [Transport and application protocols](../networking/transport-and-application-protocols.md).
Every number is a labelled **Cindral assumption** (CD-n) or arithmetic from one. Video and voice
are out of scope: real-time media is on [Media and streaming](../industry-architectures/media-and-streaming.md).

## Business context and outcome

Cindral Delivery (fictional, `cindral.example`) runs a food and parcel delivery app in six European
countries. Three apps matter here: the **customer app**, the **courier app** (open for the whole
shift), and the **merchant tablet** in restaurants and shops.

Today every service sends its own messages: the order service calls the push providers, dispatch
sends SMS to couriers, and the marketing tool sends campaigns through the same push credentials.
Last quarter:

- A Friday campaign of 8,000,000 pushes filled the shared sender; "your courier is outside" arrived
  25 minutes late for thousands of customers.
- A retry bug sent one customer the same SMS fourteen times.
- During an SMS provider outage, couriers missed "restaurant closed" and drove to a dark kitchen.
- Customers saw "your courier is on the way" after "delivered", because two services raced.
- An allergen recall from a restaurant reached customers 40 minutes after it was raised.

Outcomes agreed with the COO, the Head of Customer Experience, and the Head of Courier Operations:

- **O-1:** safety and order messages arrive within seconds whatever else is being sent.
- **O-2:** one message per event, per person, per channel, in a sensible order, never stale.
- **O-3:** preferences, quiet hours, and marketing consent honoured in one place.
- **O-4:** no single provider outage stops a safety or order message.
- **O-5:** support can see, for any order, what was sent, when, how, and whether it arrived.
- **O-6:** product teams add a notification by configuration (rule and template), not by code.

## Stakeholders and users

| Stakeholder | What they need | Role in decisions |
|---|---|---|
| Customers | Timely order updates, a live courier map, no spam at night | Users |
| Couriers | Job offers and changes instantly, during the whole shift | Users; represented by Courier Operations |
| Merchants | New orders and courier arrival on the tablet, with a sound | Users; represented by Merchant Success |
| Head of Courier Operations | Safety alerts reach every courier in an area within a minute | **Owns the safety policy (P0)** |
| Marketing | Campaigns within consent rules and windows | Users of the campaign API; lowest priority |
| Customer support (300 agents, assumption) | Per-order message history and receipts | Users of the status view |
| Data protection officer | Consent records, minimal data in messages, retention | Approves C-3 and NFR-9 |
| Notification platform team (7 engineers, assumption) | An operable platform with clear contracts | Build and run it |
| CTO | Design with known costs and residual risks | **Decision maker for architecture** |

## Functional requirements

1. **FR-1** Consume domain events (orders, dispatch, payments, safety) and, by configured rules,
   decide recipients, channels, template, and priority for each.
2. **FR-2** Deliver by mobile push, SMS, email, and in-app messages over WebSocket to the three apps.
3. **FR-3** Apply preferences per category and channel, quiet hours in the recipient's local time,
   marketing consent, and opt-outs (unsubscribe links, SMS stop keywords).
4. **FR-4** Four priority classes: **P0 safety**, **P1 transactional**, **P2 informational**,
   **P3 marketing**, each with its own latency, retry, and fallback policy.
5. **FR-5** Send each notification at most once per channel in normal operation; never send a status
   older than one already sent for the same order.
6. **FR-6** Retry with backoff, park permanent failures in dead-letter queues with a redrive tool,
   fail over between providers, and fall back between channels for P0 and selected P1 messages.
7. **FR-7** Stream live state to open apps: order status, the courier's position for customers
   watching the map, job offers for couriers, new orders for merchants.
8. **FR-8** Record provider acceptance, delivery receipts, client acknowledgements, and opens; show
   them to support per order.
9. **FR-9** Campaign API: segment, template, window, and maximum rate; pause and kill switch.

## Non-functional requirements (measurable targets)

| ID | Attribute | Target | How measured |
|---|---|---|---|
| NFR-1 | Send latency (event time to provider acceptance) | P0 p99 ≤ 2 s; P1 p99 ≤ 5 s; P2 p99 ≤ 60 s; P3 within the campaign window | Histogram per lane from event time |
| NFR-2 | Isolation | NFR-1 holds for P0 and P1 while an 8,000,000-recipient campaign runs | Quarterly load test with a synthetic campaign |
| NFR-3 | Duplicates | ≤ 1 duplicate per 100,000 sends per channel; ≤ 5 SMS per person per hour outside P0 | Reconciliation of notification ids against provider message ids |
| NFR-4 | Staleness | Zero status notifications older than one already sent for that order | Per-order audit job |
| NFR-5 | Availability | P0 and P1 pipeline 99.95% monthly; P0 survives one zone and one SMS provider lost | SLI on accepted sends; game days |
| NFR-6 | In-app | Event to connected app p99 ≤ 1 s; 700,000 concurrent connections; one zone's clients reconnected within 60 s | Gateway metrics, client beacons |
| NFR-7 | Preferences | Opt-out effective within 1 minute; quiet hours honoured for 100% of P2 and P3 | Synthetic accounts in every time zone |
| NFR-8 | Traceability | Any notification's status visible to support within 1 minute, for 30 days | Status store freshness probe |
| NFR-9 | Privacy | Rendered message bodies kept ≤ 30 days; phone numbers and emails only in the contact registry | Data classification scan |

## Workload assumptions and capacity estimates

| # | Cindral assumption | Value |
|---|---|---|
| CD-1 | Orders per day (food / parcels) | 900,000 (750,000 / 150,000) |
| CD-2 | Busiest hour's share of daily orders; minute peak over the hour's average | 14%; 1.5× |
| CD-3 | Lifecycle events per order | 10 |
| CD-4 | Deliveries per order: push / in-app / SMS / email | 7 / 15 / 0.15 / 1.1 (23.25 in all) |
| CD-5 | Peak concurrent connections: customers / couriers / merchant tablets | 600,000 / 45,000 / 55,000 |
| CD-6 | Couriers on a job at peak; position update interval | 30,000; every 4 s |
| CD-7 | Active deliveries with the customer watching the map | 50% |
| CD-8 | WebSocket connections per gateway node (4 vCPU, 16 GB), at 60% of the tested maximum | 30,000 |
| CD-9 | Heartbeat interval | 30 s |
| CD-10 | Largest campaign; window; share deferred by quiet hours | 8,000,000; 2 hours; 20% |
| CD-11 | Contracted rate limits: SMS provider A / B; email provider; self-imposed push rate per platform | 150 / 100 / 300 / 3,000 per second |
| CD-12 | Notification record size; hot retention | 1 KB; 30 days |
| CD-13 | Unit costs: push / SMS / email (illustrative) | 0.0005 / 0.05 / 0.001 CU |
| CD-14 | Largest area safety broadcast | 40,000 people within 60 s, 4,000 of them couriers by SMS |

- **Orders:** 900,000 ÷ 86,400 ≈ **10.4/s** average; busiest hour 14% × 900,000 = 126,000 ÷
  3,600 = **35/s**; minute peak 1.5 × 35 = **52.5 orders/s**.
- **Events:** 52.5 × 10 = **525 lifecycle events/s** at minute peak (steady-state flow: orders
  per second times events per order).
- **Sends at peak:** 52.5 × 23.25 ≈ **1,220/s**: push 367, in-app 788, email 58, SMS 8.
- **Campaign:** 80% of 8,000,000 = 6,400,000 in 7,200 s ≈ **889 pushes/s**; the 1,600,000 deferred
  are released next morning over an hour, 1,600,000 ÷ 3,600 ≈ **444/s**. Peak push with a campaign:
  367 + 889 ≈ 1,256/s, inside CD-11's 3,000/s.
- **Safety broadcast:** 40,000 in 60 s ≈ **667 sends/s** in P0; its 4,000 courier SMS take 27 s at
  provider A's 150/s, or 40 s at B's 100/s.
- **Courier positions:** 30,000 ÷ 4 s = **7,500 updates/s** in; 50% watched = **3,750 messages/s**
  out, latest value only.
- **Gateways:** 700,000 ÷ 30,000 ≈ 23.3 → 24 nodes; to survive a zone, two zones must hold 24, so
  12 per zone × 3 = **36 nodes**. Heartbeats: 700,000 ÷ 30 ≈ **23,300 pings/s**, about 650 per node.
- **Reconnect storm:** one zone lost drops 700,000 ÷ 3 ≈ **233,000** clients; reconnecting with
  jitter over 60 s is ≈ **3,900 TLS handshakes and token checks/s**, about 160 per surviving node,
  plus 3,900 inbox resync reads/s.
- **Records:** 900,000 × 23.25 ≈ 20.9M a day; with campaigns (two a week, about 2.3M a day on
  average) ≈ **23M a day** × 1 KB = 23 GB/day; **690 GB** for 30 days. Deduplication keys kept
  48 hours: 46M × 100 B ≈ **4.6 GB** in memory.

## Constraints and assumptions

- **C-1** One EU cloud region with three zones; customer data stays in the EU (assumption).
- **C-2** Mobile push goes through the platform services (APNs for iOS, FCM for Android); there is
  no second provider for a platform. APNs keeps only one pending notification per app for an
  offline device, usually the latest, so push is not a queue.
- **C-3** Marketing consent, SMS sender rules, and quiet-hour obligations differ by country; the
  data protection officer and counsel confirm the rule set before launch.
- **C-4** Seven engineers, six months; the event log, outbox relays, and Kubernetes platform exist.
- **C-5** Domain services already publish integration events through transactional outboxes
  (see [the outbox](../messaging-and-streaming/event-driven-architecture.md#step-9-publishing-reliably-cdc-and-the-transactional-outbox)).

## Architecture options considered

| Option | Summary | Strengths | Weaknesses |
|---|---|---|---|
| A. Status quo plus a shared library | Each service sends directly, using a common client with retries | Little new infrastructure | No shared limits, priorities, preferences, or dedup across services; the incidents remain |
| B. Central platform with priority lanes and a WebSocket fleet (**chosen**) | Orchestrator on the event log; per-priority, per-channel queues; senders with provider limits; gateway fleet for in-app | Meets O-1 to O-6; isolation is structural | Most components; the team runs a connection fleet |
| C. Central platform with one priority queue | Same, but one queue per channel with a priority field | Fewer queues | Head-of-line blocking and shared consumers: a slow P3 batch still delays P0; brokers order priorities only roughly |
| D. Managed notification service for everything | A hosted service handles channels, templates, and preferences | Fast start | Discussed under alternatives |
| E. Polling instead of WebSocket | Apps poll a status API | Simplest client and server | Discussed under alternatives |

## Chosen architecture and rationale

Option B. The rule in one sentence: **decide once, per event, in order; deliver many times, per
channel, in isolation.** Ordering, deduplication, and preferences are decided in one partitioned
consumer; delivery fans out to lanes that cannot block each other.

**Figure 1 — System context (C4 level 1).** Who sends events, who receives messages, and through
which external services.

```mermaid
flowchart TB
    DS["Cindral domain services<br/>orders, dispatch, payments, safety"]
    MK["Marketing team<br/>campaign API"]
    NP["Cindral notification platform<br/>cindral.example"]
    PS["Push services<br/>APNs, FCM"]
    SP["SMS providers A and B"]
    EP["Email providers A and B"]
    AP["Customer, courier,<br/>and merchant apps"]
    DS -->|"domain events"| NP
    MK -->|"campaigns"| NP
    NP -->|"push requests"| PS
    NP -->|"SMS, email"| SP
    NP --> EP
    PS -->|"device notification"| AP
    NP -->|"WebSocket frames"| AP
    SP -->|"delivery receipts"| NP
```

*Figure 1. The platform is the only system that talks to message providers or holds app connections.*

**Figure 2 — Containers (C4 level 2).** Grouped by job: decide, deliver, stay connected, learn.

```mermaid
flowchart TB
    subgraph DEC["Decide, in order per order"]
        LOG[("Event log<br/>key = order id")] --> ORC["Orchestrator<br/>rules, stage guard, dedup"]
        ORC --> PREF[("Preferences and consent<br/>cached")]
        ORC --> ST[("Status store<br/>notification records")]
    end
    subgraph DEL["Deliver, isolated per lane"]
        LANES[("Lane queues<br/>P0-P3 per channel, DLQs")] --> SND["Channel senders<br/>token buckets, breakers"]
        SND --> CR[("Contact registry<br/>tokens, phones, emails")]
    end
    subgraph RT["Stay connected"]
        RTR["Real-time router"] --> REG[("Connection registry<br/>user to gateway")]
        RTR --> GW["WebSocket gateways<br/>36 nodes"]
        RTR --> INB[("Inbox<br/>per-user sequence")]
    end
    subgraph FB["Learn"]
        RCP["Receipt ingestor<br/>webhooks, app acks"] --> AN[("Lakehouse<br/>analytics")]
    end
    DEC ~~~ DEL
    DEL ~~~ RT
    RT ~~~ FB
    ORC --> LANES
    ORC --> RTR
    RCP --> ST
```

*Figure 2. Only the orchestrator decides; senders and gateways only deliver what they are given.*

- **Orchestrator** consumes order, dispatch, payment, and safety topics, all keyed by order id (or
  area id for safety), evaluates **notification rules** (event type to recipients, channels,
  template, priority, time-to-live), checks the per-order stage, preferences, and quiet hours,
  writes a notification record, and enqueues one message per channel.
- **Lane queues**: one queue per priority and channel (`p0-sms`, `p1-push`, `p3-email`, and so on),
  each with a dead-letter queue. P2 and P3 messages deferred by quiet hours wait in a delay store.
- **Channel senders**: separate consumer pools per lane, drawing from one **token bucket per
  provider** with reserved shares (ADR-01); circuit breakers and failover per provider (ADR-05).
- **Real-time router and gateways**: the router appends in-app messages to the recipient's inbox
  with a sequence number and forwards them to the gateway holding the connection (ADR-04).
- **Courier positions bypass the lanes**: a position stream keyed by courier goes straight to the
  router, which forwards only the latest position to watching customers. A position is state (only
  the latest matters); a notification is an event (each one matters).
- **Receipt ingestor**: provider webhooks and app acknowledgements update the status store and flow
  to the lakehouse.

**Figure 3 — Deployment in one region, three zones.**

```mermaid
flowchart TB
    APPS["Apps"] --> LB["L4 load balancer<br/>long idle timeout, TLS"]
    subgraph Z1["Zone 1"]
        G1["Gateways x12"] ~~~ O1["Orchestrator, senders,<br/>router replicas"]
    end
    subgraph Z2["Zone 2"]
        G2["Gateways x12"] ~~~ O2["Orchestrator, senders,<br/>router replicas"]
    end
    subgraph Z3["Zone 3"]
        G3["Gateways x12"] ~~~ O3["Orchestrator, senders,<br/>router replicas"]
    end
    subgraph SH["Regional managed services, replicated across zones"]
        EL[("Event log<br/>48 partitions")] ~~~ KV[("Registry, dedup,<br/>in-memory KV")]
        SS[("Status store and inbox<br/>wide-column")] ~~~ QS[("Lane queues")]
    end
    LB --> G1
    LB --> G2
    LB --> G3
    Z1 ~~~ Z2
    Z2 ~~~ Z3
    Z3 ~~~ SH
```

*Figure 3. Each zone holds half of the peak gateway need, so two zones carry 700,000 connections.*

How to read it: the gateways sit behind a layer-4 load balancer because connections last hours;
everything stateful is a managed, zone-replicated service, so losing a zone loses connections
(which come back) but no messages.

## Request and data flow walkthrough

### Priority lanes

**Figure 4 — From event to provider.** Decisions happen once; lanes never share consumers.

```mermaid
flowchart TB
    EV["Domain event<br/>order 7731, stage 60"] --> SG{"Stage newer than<br/>last sent?"}
    SG -->|"no"| DROP["Suppress as stale<br/>count it"]
    SG -->|"yes"| PR{"Preferences, consent,<br/>quiet hours"}
    PR -->|"P2 or P3 in quiet hours"| DEF["Delay store<br/>release at 08:00 local + jitter"]
    PR -->|"allowed"| ID{"Insert notification id<br/>if absent"}
    ID -->|"exists"| DUP["Skip duplicate event"]
    ID -->|"new"| Q0["P0 lanes"]
    ID -->|"new"| Q1["P1 lanes"]
    ID -->|"new"| Q3["P2 and P3 lanes"]
    Q0 --> TB["Provider token buckets<br/>strict priority, P3 capped at 20%"]
    Q1 --> TB
    Q3 --> TB
```

*Figure 4. The stage guard, preferences, and idempotency run before any queue.*

| Lane | Retry policy | Time-to-live | Fallback | Quiet hours |
|---|---|---|---|---|
| P0 safety | Every 1-2 s with jitter until TTL | 10 min | All channels at once (push, in-app, SMS to couriers) | Ignored |
| P1 transactional | Exponential, 1 s doubling to 30 s, full jitter, 6 attempts | Per template (courier arriving: 5 min) | Push, then SMS if no app acknowledgement in 60 s, for flagged templates | Ignored during an active order |
| P2 informational | Exponential to 5 min, 4 attempts | 6 h | None | Deferred |
| P3 marketing | 3 attempts over 1 h | Campaign window | None; never resent on an ambiguous outcome | Deferred or dropped per campaign |

Permanent errors (invalid token, number opted out, hard email bounce) are never retried: the
record is closed and the contact registry updated. Transient failures past the attempt limit go to
the lane's dead-letter queue, with a redrive tool for operators. The mechanics, including why
retries need jitter and why the receive limit is a business decision, are in
[Lab 03](../labs/lab-03-queue-retries-and-dead-letter.md) and on the
[queues page](../messaging-and-streaming/message-queues-and-brokers.md#retries-backoff-and-dead-letter-queues).

### Happy path: the courier picks up the order

**Figure 5 — Order 7731 is picked up while the customer has the app open.**

```mermaid
sequenceDiagram
    participant D as Dispatch service
    participant L as Event log
    participant O as Orchestrator
    participant S as Status store
    participant R as Real-time router
    participant G as Gateway g-07
    participant A as Customer app
    D->>L: picked_up, order 7731, stage 60, event e-9
    L->>O: partition 14, key 7731
    O->>O: last stage 50, accept, P1, prefs cached
    O->>S: insert notification id hash(e-9, customer, in-app)
    O->>R: in-app status, user sequence 412
    R->>R: registry, user on g-07, app in foreground
    R->>G: deliver to connection c-55
    G->>A: frame, sequence 412
    A-->>G: ack 412
    G-)S: ack receipt via the ingestor, 180 ms
    Note over O,A: foreground app, so the push rule is skipped
```

*Figure 5. One event, one decision, one in-app frame; the push is not needed.*

If the app had been in the background, the orchestrator would also have enqueued a P1 push with a
**collapse identifier** of `order-7731-status` (APNs `apns-collapse-id`, FCM collapse key), so a
phone that was offline shows only the latest status, and an expiry equal to the template's TTL.

### Failure path: a safety broadcast during an SMS provider outage

A storm warning pauses deliveries in one city: 40,000 people must hear within a minute, including
4,000 couriers by SMS. Provider A starts timing out.

**Figure 6 — Breaker, failover, ambiguous outcome, and dead letter.**

```mermaid
sequenceDiagram
    participant O as Orchestrator
    participant Q as P0 SMS lane
    participant X as SMS sender
    participant A as SMS provider A
    participant B as SMS provider B
    participant H as Receipt ingestor
    participant Z as P0 SMS dead letters
    O->>Q: 4,000 courier SMS, TTL 10 min
    X->>A: send n-1, client reference n-1
    Note over X,A: no reply in 3 s, outcome unknown
    X->>X: P0 policy, resend allowed
    X->>A: retry n-1
    A-->>X: 503 unavailable
    X->>X: breaker A opens, 50% errors in 10 s
    X->>B: n-1 to n-4000 at 100 per s
    B-->>X: accepted, provider ids
    B-)H: delivery receipts
    H->>H: n-17 failed, number not in service
    H->>Z: n-17 permanent, no retry
    Note over X: 4,000 at 100 per s is 40 s, inside the TTL
```

*Figure 6. P0 accepts a possible duplicate from the ambiguous first attempt; P3 would not.*

How to read it: the ambiguous first attempt may have reached the courier, so the courier might get
two storm warnings; for P0 that is acceptable, for a marketing SMS it is not (ADR-02). The breaker
probes A every 30 s; P1 SMS also moves to B, and P3 SMS is paused while B carries the load. Push and
in-app for the same broadcast run in their own lanes and are unaffected.

## Data model and storage decisions

**Figure 7 — Life of a notification record.**

```mermaid
stateDiagram-v2
    [*] --> Decided
    Decided --> Suppressed: stale stage, opted out
    Decided --> Deferred: quiet hours
    Deferred --> Queued: release time
    Decided --> Queued
    Queued --> Sending: lease taken
    Sending --> Accepted: provider accepted
    Sending --> Unknown: timeout
    Unknown --> Sending: P0 or P1 retry
    Unknown --> Closed: P2 or P3
    Sending --> Retrying: transient error
    Retrying --> Sending: backoff elapsed
    Retrying --> DeadLettered: attempts or TTL exhausted
    Accepted --> Delivered: receipt or app ack
    Accepted --> Failed: bounce, invalid
    Delivered --> [*]
```

*Figure 7. `Unknown` is the state that decides whether duplicates or losses are possible.*

| Store | Key and contents | Retention | Why this store |
|---|---|---|---|
| Status store | `notification_id` → event id, order id, recipient, channel, template version, priority, state, provider, provider message id, attempts; indexes by order and recipient | 30 days, then aggregates only | Wide-column: 23M writes a day, reads by order for support |
| Per-order state | `order_id` → last stage sent, terminal flag | 7 days after terminal | In the orchestrator's keyed state, checkpointed with offsets |
| Dedup leases | `notification_id` → sender lease, 48 h TTL | 48 h | In-memory KV with set-if-absent |
| Inbox | `user_id`, sequence → in-app message | 7 days | Resync after reconnect |
| Connection registry | `user_id` → gateway, connection id, app state; TTL 90 s refreshed by heartbeats | Ephemeral | In-memory KV |
| Preferences and consent | `user_id` → categories × channels, quiet hours, time zone, consent records with time and source | Account lifetime; consent history per counsel | Relational; cached by the orchestrator, invalidated by events |
| Contact registry | `user_id` → device tokens, phone, email | Account lifetime | Holds all contact data, so senders resolve contacts at send time |

**The notification id is the idempotency key:** `hash(event_id, recipient_id, channel,
template_id)`. A redelivered event computes the same id and the conditional insert skips it; a
sender that crashes after taking a lease leaves it to expire. The one window no key closes is
**after the provider accepts and before the record says so**: a retry then sends twice. Where a
provider accepts a client reference or idempotency key, Cindral passes the notification id; where
it does not, the lane decides (ADR-02). This is the at-least-once trade-off from the
[delivery guarantees page](../distributed-systems/transactions-sagas-and-delivery-guarantees.md#step-5-delivery-guarantees-and-the-truth-about-exactly-once),
with the duplicate landing on a phone rather than in a table.

**Ordering per order.** The topic is keyed by order id, so one orchestrator task sees an order's
events in log order; but dispatch and the order service publish independently, so log order is not
causal order. Every status event carries a **stage** (placed 10, accepted 20, ... picked up 60,
delivered 90, cancelled 99, terminal); the orchestrator drops any status event whose stage is not
above the last sent, and senders re-check the stage before calling a provider, so a queued
"on the way" is dropped once "delivered" has gone. Collapse identifiers and in-app sequence numbers
make the device show the latest state even if frames or pushes arrive out of order (see
[ordering](../messaging-and-streaming/event-driven-architecture.md#step-5-ordering)).

## API and integration contracts

| Contract | Semantics | Notes |
|---|---|---|
| Domain events (`orders.v3`, `dispatch.v2`, `safety.v1`) | CloudEvents envelope; `id`, `type`, `order_id` or `area_id`, `stage`, `occurred_at` | Additive changes only; `id` + `source` is the dedup key |
| Notification rules and templates | Versioned configuration: event type → recipients, channels, priority, TTL, collapse key, template per locale | Reviewed in a pull request; P0 rules need Courier Operations approval |
| `POST /v1/campaigns` | Segment, template, window, maximum rate, client key | Idempotent on client key; always P3; pausable |
| WebSocket `wss://rt.cindral.example/v1` | First frame authenticates with a short-lived token; server frames carry `seq`; client sends `ack` and, on reconnect, `resume` with its last `seq` | Tokens never in the URL, which proxies log |
| `GET /v1/inbox?after_seq=` | Missed in-app messages since a sequence | Used after reconnect and on app open |
| `POST /v1/receipts/{provider}` | Provider delivery reports | Signature verified; idempotent on provider message id + status |

## Security and trust boundaries

- **Contact data stays in one place.** Senders resolve phone numbers, emails, and device tokens
  from the contact registry at send time; queues and logs carry only user ids
  (see [Data security and privacy](../security-architecture/data-security-and-privacy.md)).
- **Lock screens are public.** Push and SMS bodies carry no addresses, item lists, or health
  hints (an allergen recall names the restaurant and the order, not the condition).
- **Who may send what.** Rules bind event types from specific producers to templates; a service
  cannot ask for an arbitrary message. The campaign API is the only bulk path, with two-person
  approval for audiences above 100,000 (assumption).
- **A per-recipient limit** (≤ 5 SMS an hour outside P0, NFR-3) is the last defence against the
  next retry bug.
- **Webhooks** from providers are signature-checked; WebSocket tokens are short-lived and scoped to
  one user and app; gateways enforce frame size and rate limits per connection.
- **Consent and opt-outs**: one-click unsubscribe headers for marketing email, stop keywords for
  SMS, consent records with source and time; which rules apply per country is for counsel (C-3).

## Reliability, failover, and disaster recovery

| Failure | Detection | What happens | Meets |
|---|---|---|---|
| SMS provider A degraded | Error rate, latency, receipt success | Breaker opens, traffic to B; P3 SMS paused (Figure 6) | NFR-5 |
| Push service slow for one platform | Acceptance latency | P1 push queues age; flagged P1 templates fall back to SMS after 60 s without app ack | NFR-1 for in-app; P1 push degraded |
| Gateway zone lost | Connection count, health checks | Clients reconnect with jitter to surviving zones, resume by sequence | NFR-6 |
| Campaign floods push | P1 queue age | Strict priority holds; campaign paused automatically if P1 p99 nears 5 s | NFR-2 |
| Orchestrator crash | Consumer lag | Partition reassigned; replay from checkpoint; dedup ids absorb repeats | NFR-3 |
| Event log unavailable | Producer errors | Outboxes hold events in domain databases; nothing lost, all lanes delayed | RPO 0 for events |
| Region lost | Regional failover runbook | Warm standby region (assumption): log mirrored; connections and P2/P3 backlogs rebuilt; P0 runbook allows a direct broadcast from the standby | RTO 1 h (assumption) |

## Scaling and performance strategy

- **Scale by lane, not by system.** Each lane's consumer pool autoscales on the age of its oldest
  message, not queue depth; a 20-minute-old P3 message is fine, a 3-second-old P0 is not.
- **Gateways**: connection counts per node are capped; deployments drain a node by sending a
  "reconnect" hint to its clients spread over 10 minutes, so no deploy causes a storm.
- **Reconnect discipline in the apps**: exponential backoff with full jitter, resume by sequence,
  and a server-provided delay when the fleet is busy.
- **Slow clients**: each connection has a small send buffer; position updates are coalesced (latest
  only); a client that cannot keep up loses positions first, then is disconnected and resyncs.
- **At 10×** (9,000,000 orders a day): 12,200 sends/s and 7,000,000 connections (about 350
  gateway nodes with the zone rule) scale horizontally; the first hard limits are the SMS contracts
  and push rates, which is why SMS stays a fallback, not a default.

## Observability and operations

- **SLIs per lane**: event time to provider acceptance (NFR-1), oldest message age, DLQ arrivals,
  stale-suppressed and duplicate-skipped counts, provider error and receipt rates.
- **Connection fleet**: connections per node, connects and disconnects per second, resume misses
  (inbox gaps), send-buffer overflows.
- **Paging alerts** (assumptions, tuned after launch): P0 p99 > 2 s for 2 minutes; P1 oldest
  message > 30 s; any P0 dead letter; duplicate SMS for one recipient; reconnects > 10,000/s.
- **Support view**: per order, every notification's state history from Figure 7, with provider
  ids, so "the customer says they got nothing" takes one search (see
  [Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md)).

## Deployment and release strategy

- **Code**: canary per zone with rollback on lane SLO burn (see
  [CI/CD pipeline design](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md)).
- **Rules and templates**: versioned data, validated against replayed events in a dry-run mode
  that records what would have been sent; P0 rule changes need two approvals.
- **Gateways**: drained in small batches; client protocol versions negotiated at connect.
- **Migration**: services move one event type at a time from direct sends to the platform, with
  the old path disabled by a flag once the record counts match for a week.

## Cost model

Illustrative rate 1 vCPU-hour = 1 CU, 730 hours a month; vCPU counts are Cindral assumptions.

| Line | Sizing | vCPU |
|---|---|---|
| WebSocket gateways | 36 nodes × 4 vCPU (CD-8) | 144 |
| Orchestrator | 6 instances × 4 vCPU | 24 |
| Channel senders and router | 12 instances × 2 vCPU | 24 |
| Status store, inbox, registry, dedup KV (vCPU-equivalent) | 9 nodes × 4 vCPU | 36 |
| Receipt ingestor, campaign service, ops console | | 12 |
| **Total** | | **240** |

- **Compute:** 240 × 730 = **175,200 CU a month** (5,840 CU a day).
- **Providers, per day:** SMS 0.15 × 900,000 = 135,000 × 0.05 = **6,750 CU**; push 7 × 900,000 =
  6,300,000 × 0.0005 = **3,150 CU**; email 990,000 × 0.001 = **990 CU**; total 10,890 CU a day, plus
  4,000 CU per large campaign.
- **SMS is 0.6% of transactional sends and 62% of their provider cost**: 0.01 fewer SMS per order
  saves 450 CU a day. Push-first with SMS only on missing acknowledgement is a cost decision as much
  as a reliability one.
- **Gateways are 60% of compute**: the price of sub-second in-app delivery (compare polling below).

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Duplicate sends from ambiguous provider outcomes | Medium | Medium | Client references where supported; per-lane policy; per-recipient SMS limit |
| Reconnect storm after a deploy or zone loss | Medium | High | Drain hints, jittered backoff, capacity for two zones, server-provided retry delay |
| Push silently undelivered (device offline, OS throttling) | High | Medium | In-app inbox, app acks, SMS fallback for flagged P1 and P0 |
| A rule change spams many users | Low | High | Dry-run replay, approvals, per-recipient limits, kill switch |
| Consent rules misapplied in one country | Medium | High | Counsel-approved rule set, synthetic accounts per country, audit of consent records |

## Architecture Decision Records

### ADR-01: Priority lanes with separate queues, consumer pools, and reserved provider capacity

- **Context.** A campaign delayed transactional messages by 25 minutes; one queue with a priority
  field still shares consumers and suffers head-of-line blocking (Option C).
- **Decision.** One queue per priority and channel; separate consumer pools; per-provider token
  buckets drawn in strict priority order, with P3 capped at 20% of each provider's rate.
- **Consequences.** More queues to monitor (16), each with its own SLO; isolation is structural, so
  NFR-2 does not depend on tuning. Marketing campaigns take longer when transactional load is high.

### ADR-02: Notification id as idempotency key; ambiguous outcomes resolved by priority

- **Context.** At-least-once events and retries must not become repeated SMS (NFR-3), but a lost
  safety message is worse than a duplicate.
- **Decision.** `hash(event, recipient, channel, template)` with conditional insert and sender
  leases; providers get it as a client reference where supported; on an unknown outcome P0 and P1
  resend, P2 and P3 close the record.
- **Consequences.** Rare P0/P1 duplicates are accepted and counted; rare P3 losses are accepted.

### ADR-03: Per-order ordering by partition key plus a stage guard; positions as a latest-value stream

- **Context.** Two producers race, so customers saw stale statuses (NFR-4); positions are frequent
  and only the latest matters.
- **Decision.** Key topics by order id; monotonic stages checked at decision and at send; collapse
  ids on push; sequences in-app. Courier positions skip the lanes and are coalesced per watcher.
- **Consequences.** Non-status messages (chat from a courier) bypass the stage guard by type;
  positions are best effort by design.

### ADR-04: WebSocket gateway fleet with a connection registry; push is the wake-up path

- **Context.** 700,000 open apps need sub-second updates (NFR-6); mobile operating systems close
  background sockets, so a connection cannot be the only path.
- **Decision.** Stateless gateways behind a layer-4 load balancer; a registry maps users to
  gateways (TTL refreshed by heartbeats); the router forwards to that gateway's channel; inbox
  sequences for resync; push when the app is not in the foreground.
- **Consequences.** 36 nodes and a reconnect discipline in every app; routing is one registry
  lookup, not 700,000 broker subscriptions.

### ADR-05: Two providers for SMS and email with health-based failover; channel fallback for push

- **Context.** An SMS outage stranded couriers (O-4); push has no second provider (C-2).
- **Decision.** Active SMS and email providers A and B behind breakers, with contracts sized so B
  carries P0 and P1 alone; for push failures, fall back by channel (in-app, then SMS) for P0 and
  flagged P1 templates.
- **Consequences.** Two contracts, two sets of receipts to normalize, and a quarterly failover game
  day.

## Alternative designs and why they were rejected

**Option D: a managed notification service.** A hosted service would take events or API calls and
handle templates, preferences, channel providers, and receipts. It lost because Cindral needs strict
lane isolation with reserved provider capacity, a per-order stage guard, its own idempotency
semantics, and EU-only contact data, and its volume makes per-message fees significant. It
**wins when**: the team is small or has no on-call capacity for a delivery pipeline; volumes are
modest (thousands, not millions, a day); priorities are coarse (transactional versus marketing is
enough); or time to market matters more than control. A common middle path: buy SMS and email
aggregation, keep the orchestrator and lanes in-house.

**Option E: polling instead of WebSocket.** Apps ask `GET /v1/orders/{id}/status` every few
seconds. With 600,000 open customer apps polling every 10 s that is **60,000 requests/s**, almost
all answering "no change", and an average staleness of 5 s (half the interval) that fails NFR-6's
1 s; at 2 ms of CPU each, 120 vCPU busy, about 200 at 60% utilization, more than the gateways'
144. Polling **wins when**: clients are few or updates rare (a merchant back-office dashboard
refreshing every minute); networks or proxies break long-lived connections; or the product is
early and a 10-30 s delay is acceptable. Server-Sent Events are a middle path for server-to-client
streams over plain HTTP, as the [protocols page](../networking/transport-and-application-protocols.md#the-other-protocols-an-architect-meets)
notes.

## Questions for the learner

1. The campaign window shrinks to 30 minutes. Recompute the P3 push rate and check it against
   CD-11 and ADR-01's 20% cap. What gives?
2. Show the exact sequence of crashes and retries that sends one SMS twice despite the notification
   id. Which lane policy prevents it, and what does that policy lose?
3. A third producer (payments) emits "refunded" for cancelled orders. Where does it fit in the stage
   model, and what must the stage guard not suppress?
4. Couriers' phones drop to 2G in a car park. Which messages should the gateway drop first, and how
   does the courier app learn what it missed?
5. Using the cost model, at what SMS share per order would a managed service at 0.04 CU per SMS
   (assumption) beat Cindral's own contracts plus compute? What else would you compare?

## Related topics

- **Before:** [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md); [Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md); [Resilience mechanics: timeouts, retries, and backpressure](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md); [Transport and application protocols](../networking/transport-and-application-protocols.md).
- **Alongside:** [Lab 03: queue retries and dead letters](../labs/lab-03-queue-retries-and-dead-letter.md); [Lab 04: idempotency and duplicates](../labs/lab-04-idempotency-and-duplicates.md); [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md); [Messaging technologies compared](../messaging-and-streaming/messaging-technologies-compared.md); [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md); [Rate limiter exercise](../system-design-exercises/rate-limiter.md); [Application design exercises](../system-design-exercises/application-design-exercises.md#notification-service) (notification service and real-time messaging briefs); [Media and streaming](../industry-architectures/media-and-streaming.md) (WebRTC and real-time media); [Case study 13](cs-13-real-time-fraud-detection-pipeline.md); [Data security and privacy](../security-architecture/data-security-and-privacy.md).
- **Next:** [real-time systems](../emerging-architectures/real-time-systems.md);
  [application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md).

## References

| Source | Type | Checked |
|---|---|---|
| Apple Developer, [Sending notification requests to APNs](https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns) | Official documentation (`apns-priority`, `apns-collapse-id`, `apns-expiration`, one stored notification per app) | 2026-12-12 |
| Firebase, [Setting the priority of a message](https://firebase.google.com/docs/cloud-messaging/android/message-priority) | Official documentation (normal and high priority, deprioritization) | 2026-12-12 |
| [RFC 6455: The WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455) | IETF specification | 2026-12-12 |
| [RFC 8030: Generic Event Delivery Using HTTP Push](https://www.rfc-editor.org/rfc/rfc8030) | IETF specification (Web Push; urgency and TTL headers) | 2026-12-12 |
| [RFC 8058: Signaling One-Click Functionality for List Email Headers](https://www.rfc-editor.org/rfc/rfc8058) | IETF specification (one-click unsubscribe) | 2026-12-12 |
| [Regulation (EU) 2016/679 (GDPR)](https://eur-lex.europa.eu/eli/reg/2016/679/oj) | Regulation (consent and lawful basis, principle level only) | 2026-12-12 |
| Marc Brooker, [Exponential Backoff And Jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/) | Engineering article (full jitter) | 2026-12-12 |
| Martin Kleppmann, *Designing Data-Intensive Applications* (O'Reilly, 2017), chapter 11 | Book (logs, ordering, idempotence) | 2026-12-12 |

## Review notes

- Template H2s in order as in case study 13, then Related topics, References, Review notes. Seven
  Mermaid figures: context, containers, deployment, lane flowchart, happy and failure sequences,
  notification state diagram. Check Figures 2 and 3 (stacked subgraphs) at phone width.
- Every number is a Cindral assumption (CD-1 to CD-14, plus inline: 300 support agents, seven
  engineers, 16 lane queues, 20% P3 cap, TTLs and retry schedules, a 100,000-audience approval
  threshold, a warm standby region with a 1 h RTO, vCPU counts) or arithmetic from one. Recheck:
  52.5 orders/s, 525 events/s, 1,220 sends/s, 889 and 444 pushes/s, 667 P0 sends/s, 7,500 and
  3,750 position messages/s, 36 gateways, 23,300 pings/s, 3,900 handshakes/s, 690 GB, 4.6 GB,
  175,200 CU a month, 10,890 CU a day, 62% SMS share, 60,000 polling requests/s.
- Facts checked 2026-12-12 against Apple's APNs page: `apns-priority` defaults to 10, values 5 and 1
  may be grouped or throttled; `apns-collapse-id` merges notifications and is limited to 64 bytes;
  APNs stores one notification per app bundle for an offline device, usually the latest. Firebase:
  normal and high priority; high-priority messages that do not lead to user-visible notifications
  may be deprioritized. Consent, SMS sender, and quiet-hour rules are left to counsel (C-3).
- Complements [Media and streaming](../industry-architectures/media-and-streaming.md): this case
  covers small-message fan-out and WebSocket fleets; that page covers media delivery and WebRTC.
