---
title: "Quiz: Software architecture styles and design patterns (D03)"
description: "Twelve self-assessment questions across three levels for software architecture styles and patterns, with hidden answers and links back to the pages."
domain: "Software architecture styles and design patterns"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - software-architecture
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Software architecture styles and design patterns (D03)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use the
AtlasMart order domain (ADR-OD-001 and its services) and the Order Tracking System from the D03
pages; nothing here tests product names or numbers you would look up in practice.

!!! abstract "Quiz facts"
    **Covers:** D03-T01 to D03-T04 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** What is the difference between a layer and a tier, and why should each new tier be justified
by a measured reason?

??? success "Answer"
    Layers are logical: presentation, business logic, and data access arranged in code, each
    depending on the one below. Tiers are physical: separate machines, as in three-tier
    (presentation, application, data). Every tier is a network hop that adds latency, so a tier
    should be added for a measured reason such as separate scaling or a security zone, not for
    symmetry.
    ([Architecture styles](../software-architecture/architecture-styles.md))

**2.** What is temporal coupling between services, and how does publishing an event instead of
making a synchronous call remove it?

??? success "Answer"
    Temporal coupling means two parts must both be available, and fast, at the same moment for an
    operation to succeed; in a synchronous chain latencies add and availabilities multiply. With an
    event, the producer records the message and carries on, and the consumer processes it when it
    can, so a consumer outage becomes a delay instead of a failure. The price is eventual consistency,
    duplicates to handle idempotently, possible reordering, and harder tracing.
    ([Microservices architecture](../software-architecture/microservices-architecture.md))

**3.** Proxy and Decorator have the same shape. What distinguishes them, and what is the
architectural echo of each?

??? success "Answer"
    Both wrap an object behind the same interface; the intent differs. A Proxy controls access to a
    subject (lazy loading, caching, access checks, remote calls); a Decorator adds behaviour such as
    retries or metrics. Proxy's echo is the sidecar or ambassador process that intercepts traffic;
    Decorator's echo is a middleware chain or mesh policy wrapped around a service. Both proxies share
    a danger: they make a network call look local, so timeouts must be explicit.
    ([Application design patterns](../software-architecture/application-design-patterns.md))

**4.** Why does an event-sourced write side almost always come with CQRS, while CQRS does not need
event sourcing?

??? success "Answer"
    An event-sourced write side stores only the event log, with no current-state columns to filter
    on, so queries need projections built from the events: that is CQRS. CQRS only separates the write
    model from read models; a conventional current-state write model can feed read models through an
    outbox or change data capture. They are separate decisions that happen to appear together.
    ([Distributed system patterns](../software-architecture/distributed-system-patterns.md))

## Level 2 — Apply

**5.** In the order-domain comparison, Option A scored 340, B 355, and C 375 with weights of 20 for
independent delivery and 20 for operating load. Recompute A, B, and C with 10 and 30 instead
(scores: delivery A 1, B 3, C 5; operating load A 5, B 4, C 3) and say what the result means.

??? success "Answer"
    Each total changes by 10 × (operating-load score − delivery score). A: 340 + 10 × (5 − 1) = 380.
    B: 355 + 10 × (4 − 3) = 365. C: 375 + 10 × (3 − 5) = 355. The monolith now wins. Option C is
    preferred only because AtlasMart judged release coupling and checkout isolation worth paying for,
    and its margin over B is small; that is why the ADR records B as the migration path to C.
    ([Architecture styles](../software-architecture/architecture-styles.md))

**6.** Place-order crosses three synchronous services (Checkout, Inventory, Payments) and three
internal hops at an assumed 5 ms p95 each. Work out the chain's availability if each service targets
99.95%, the availability at 99.99% each, and the share of the 300 ms p95 budget the hops consume.

??? success "Answer"
    0.9995³ ≈ 0.9985, about 99.85%, below the 99.95% checkout target before counting the gateway.
    0.9999³ ≈ 0.9997, about 99.97%, which clears it; otherwise the path needs a degraded mode. Hops:
    3 × 5 ms = 15 ms, and 15 ÷ 300 = 5% of the budget. Latency is acceptable; the payment provider
    allowance (170 ms) decides whether NFR-3 is met, and it is the same in both designs.
    ([Microservices architecture](../software-architecture/microservices-architecture.md))

**7.** A notification send is wrapped in `RetryingChannel` (3 attempts), the HTTP client also retries
3 times, and the platform sidecar retries 3 times. How many attempts can one logical send make during
a provider outage, and what do you change? Separately, what does `MeteredChannel(RetryingChannel(sms))`
measure that the reverse order does not?

??? success "Answer"
    3 × 3 × 3 = 27 attempts per logical send, multiplying load on a struggling provider. Keep retries
    in one layer per hop, preferably the one that knows the call is idempotent, and remove the others.
    With the metering decorator outside, the metric measures the whole retried call; with it inside,
    it measures each attempt. The order is a design decision, written down at the composition root.
    ([Application design patterns](../software-architecture/application-design-patterns.md))

**8.** AtlasMart adds a third Event Processor worker reading the same queue. What keeps one
shipment's events in order, what still protects status when redelivery reorders events, and what
eventually limits throughput?

??? success "Answer"
    Competing consumers lose ordering unless partitioned, so the workers consume with a partition or
    message-group key of shipment ID: one shipment's events go to one consumer at a time while other
    shipments proceed in parallel. Redelivery can still reorder events, so the status state machine
    (only legal transitions change status) remains the guard. Throughput scales with workers until the
    queue or the database saturates.
    ([Distributed system patterns](../software-architecture/distributed-system-patterns.md))

## Level 3 — Architect

**9.** An enthusiastic team proposes Option D for the order domain: 12-15 fine-grained services such
as cart, pricing snapshot, refunds, and reservations. Make the case for or against.

??? success "Answer"
    A strong answer rejects D (it scored 250, last) and keeps team-aligned services. Drivers: features
    would span several services owned by one team, so delivery gains little; more synchronous hops hurt
    place-order latency; more cross-service consistency means more sagas; and the operating load
    (pipelines, on-call, tracing) is heavy for a 40-engineer organization. Rule: start coarse, one
    service per bounded context, and split only for a measured need. Trade-off accepted: larger
    services. What would change it: a part with its own scaling, runtime, or security scope.
    ([Architecture styles](../software-architecture/architecture-styles.md),
    [Microservices](../software-architecture/microservices-architecture.md))

**10.** Order Management must rename a field in `OrderShipped`, which Tracking, Payments, and
Inventory consume. Design the rollout so that no release has to be coordinated.

??? success "Answer"
    A strong answer uses expand and contract: publish the new field alongside the old one; consumers
    are tolerant readers and migrate one at a time; consumer-driven contract tests and the event
    catalogue show who still reads the old field; remove it after a published deprecation date. The
    event carries a version field; a new event type with N and N-1 side by side is the last resort.
    Success measure: the share of releases needing a coordinated release stays near zero. Trade-off
    accepted: carrying both forms for a while. What would change it: a consumer released with its
    producer anyway.
    ([Microservices architecture](../software-architecture/microservices-architecture.md))

**11.** AtlasMart integrates two carriers. A developer proposes an Abstract Factory per carrier, a
Template Method base class for imports, and a Builder for `ScanEvent`. What do you keep, and why?

??? success "Answer"
    A strong answer keeps an Adapter per carrier behind one interface plus a registry keyed by carrier
    ID: a new carrier is one class and one registry line. Adapters map vocabulary only and raise on
    unknown codes so they dead-letter. Reject the rest for now: a pattern earns its indirection only
    when the change it absorbs is likely; a frozen dataclass makes a Builder unnecessary; Template
    Method couples variants through inheritance. What would change it: each carrier needing its own
    signature scheme and file parser, the trigger for Abstract Factory.
    ([Application design patterns](../software-architecture/application-design-patterns.md))

**12.** The customer order page combines the order from Order Management with shipment status from
Tracking. When do you serve it by API composition, and when do you switch to a read model?

??? success "Answer"
    A strong answer starts with API composition: two services and low volume. Its drivers and limits:
    availability is the product of the called services', latency is the slowest call, and partial
    failure must be decided (fail, or return clearly marked partial data). Switch to an event-fed read
    model when volume, latency budgets, fan-out, or composition chains grow. Trade-off accepted then:
    read lag, a projector to run, and "as of" labels, with a direct read of one entity for
    read-your-latest.
    ([Distributed system patterns](../software-architecture/distributed-system-patterns.md))

## Scoring yourself

- 10-12 explained without opening the answers: you are ready for the
  [distributed systems](../distributed-systems/distributed-systems-fundamentals-time-and-coordination.md)
  and [application and API architecture](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md)
  pages.
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 03: queue retries and dead letters](../labs/lab-03-queue-retries-and-dead-letter.md) to see
  competing consumers and retries in practice.
- Under 6: start again from [Architecture styles](../software-architecture/architecture-styles.md),
  do its fitness-function lab, and then
  [Lab 04: idempotency and duplicates](../labs/lab-04-idempotency-and-duplicates.md) rather than
  reading only.

## Review notes

- Questions 5, 6, and 7 depend on illustrative numbers that may be re-tuned: the weighted scores and
  the reweighting (A 380, B 365, C 355), 5 ms p95 per hop and the 170 ms provider allowance, and the
  retry count of 3.
- Question 6 counts three internal hops as the microservices page does (gateway to BFF, Checkout to
  Inventory, Checkout to Payments). The architecture styles page's ADR-OD-001 says "two
  service-to-service hops (three with a new BFF)"; the counts agree, but a reviewer should keep the
  wording aligned if either page changes.
- Question 9 cites "a 40-engineer organization", the weighting criterion's wording; the same page
  says "roughly 40" engineers.
