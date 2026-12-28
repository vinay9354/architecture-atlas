---
title: "Quiz: Messaging, event-driven systems, and streaming"
description: "Twelve self-assessment questions across three levels for messaging and streaming, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Messaging and streaming"
level: mixed
minutes: 25-35
checked: 2026-12-18
---

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use
AtlasMart's Event Queue for carrier scans, the `order.dispatched` integration event, and the
clickstream event log as the [messaging](../../learn/software-and-apis/messaging.md) pages build them; nothing here tests product names, quotas, or
prices you would look up in practice.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** A broker offers deduplication by message ID within a window. Why does that not remove the
need for an idempotent consumer, and where must the consumer record the keys it has processed?

<details>
<summary>Answer</summary>

Broker-side deduplication removes duplicates caused by producer retries, but not redeliveries to
the consumer: if the consumer does its work and the ack is lost, the broker redelivers the same
message. The consumer must detect repeats itself, using an idempotency key that identifies the
operation, recorded in the same transaction as the side effect (a unique constraint in the same
database is simplest); otherwise the gap between the two reintroduces the duplicate.
([Message queues and brokers](../../learn/software-and-apis/message-queues-and-brokers.md))

</details>

**2.** What is the difference between a domain event and an integration event, and why translate
one into the other at the service boundary instead of publishing domain events directly?

<details>
<summary>Answer</summary>

A domain event belongs to one service's internal model (internal identifiers, fields that change
whenever the model changes). An integration event is a deliberate, stable projection for other
teams: public identifiers, a versioned schema, documented semantics. Publishing domain events
couples every consumer to the producer's internals, so any refactoring breaks strangers.
Translating at the boundary (often in the same transaction that writes the outbox row) keeps the
internal model free to change. Domain events may be many and short-lived; integration events
should be few, coarse, and long-lived.
([Event-driven architecture](../../learn/software-and-apis/event-driven-architecture.md))

</details>

**3.** A log consumer can commit its offset before processing, after processing, or in the same
transaction as its output. What guarantee does each give, and when is the third option available?

<details>
<summary>Answer</summary>

Before processing: at-most-once, because a crash after the commit loses the batch. After
processing: at-least-once, because a crash between processing and commit reprocesses the batch,
so the sink must be idempotent. In the same transaction as the output: exactly-once, but only when
the output is the same log (a read-process-write step with transactions) or a store that can hold
the offsets atomically with the data.
([Event streaming and log-based architecture](../../learn/software-and-apis/event-streaming.md))

</details>

**4.** Why does the messaging comparison classify products by delivery model before comparing
features? Name the four models and what a consumer tracks in each.

<details>
<summary>Answer</summary>

The model decides the defaults that are expensive to change later: whether consumed messages
vanish, whether a new consumer can read the past, and who tracks progress. Queue: each message to
one competing consumer, deleted on ack; the broker tracks each message's state. Log: ordered
partitions kept for a retention period; the consumer tracks an offset per partition. Pub/sub
topic: a copy per subscription, each behaving like a queue; per-subscription state. Event bus:
routes events to targets by rules on content; usually nothing tracked. Products borrow each
other's features, so classify by primary model, then check what is borrowed.
([Messaging technologies compared](../../learn/software-and-apis/messaging-technologies-compared.md))

</details>

## Level 2 — Apply

**5.** Size the partition count for AtlasMart's clickstream topic: peak 740 events/s, one consumer
handles 100 events/s, consumers should run at no more than 50% today and 75% in two years when
volume doubles. Why 24 rather than the minimum? Then estimate how long a 1-hour consumer outage at
peak takes to drain with 24 consumers.

<details>
<summary>Answer</summary>

Today: 740 ÷ (100 × 0.50) = 14.8, so 15. In two years: 1,480 ÷ (100 × 0.75) = 19.7, so 20.
24 covers both, avoids adding partitions later (which remaps session keys mid-stream), and divides
evenly by 3 zones and by group sizes 1, 2, 3, 4, 6, 8, 12, and 24. A 1-hour outage leaves
740 × 3,600 = 2,664,000 events; 24 × 100 = 2,400/s against 740/s still arriving drains 1,660/s,
so about 2,664,000 ÷ 1,660 ≈ 1,600 s, roughly 27 minutes (the page's 30-minute case drains in
about 13 minutes).
([Event streaming and log-based architecture](../../learn/software-and-apis/event-streaming.md))

</details>

**6.** A carrier sends a backlog of 50,000 scan events in one minute while the Event Processors
handle 100 events/s. Estimate the peak queue depth and when the backlog clears, and explain why
AtlasMart autoscales on backlog age rather than slowing the Webhook Ingestor.

<details>
<summary>Answer</summary>

In that minute the processors remove about 100 × 60 = 6,000, so depth peaks near 50,000 − 6,000 =
44,000. All 50,000 take 50,000 ÷ 100 = 500 s, about 8 minutes, to process. The queue's job is to
absorb the burst; the design adds processors when the oldest message is older than 30 seconds, up
to a ceiling the database can absorb, and alerts on lag. Slowing the ingestor would make the
carrier retry and amplify the burst. One such backlog a month pushes about 0.35% of events past
NFR-1's 60 seconds, within its 1% allowance.
([Message queues and brokers](../../learn/software-and-apis/message-queues-and-brokers.md))

</details>

**7.** Order Tracking has stored `order_version` 8 for an order after an `order.cancelled` event. A
delayed `order.dispatched` with `order_version` 7 now arrives. What do Order Tracking, the
Notification Worker, and the analytics Bronze ingestion each do, and why do their rules differ?

<details>
<summary>Answer</summary>

Order Tracking applies its version guard: 7 is not higher than the stored 8, so the event is
ignored (its inbox row on `(source, id)` also absorbs any redelivery). The Notification Worker
applies state precedence: a cancellation with a higher version was seen, so the "on its way"
message is suppressed. Bronze appends the event as received, with log position and ingestion time;
Silver later deduplicates on `(source, id)` and orders by `(order_id, order_version)`. The rules
differ because the side effects differ: a database row, a message to a person, an append-only file.
([Event-driven architecture](../../learn/software-and-apis/event-driven-architecture.md))

</details>

**8.** AtlasMart has three needs: carrier scans processed once each with retries and a dead-letter
queue; clickstream read by a lakehouse loader, a live aggregator, and next year a fraud model that
must train on last week's clicks; and OMS change data capture into the lakehouse. Which model fits
each, and why did the ADR reject moving tracking onto the new log as well?

<details>
<summary>Answer</summary>

Scans: a queue, because each message is a task for one worker with per-message retry, a receive
limit, and a DLQ. Clickstream and CDC: a log, because several independent groups read the same
history and a new consumer must replay retained events, which a queue cannot do once it has
deleted them. Moving tracking onto the log would rebuild per-message retries, receive limits, and
a DLQ on top of offsets, a poison scan would block its partition, and a working system would be
rewritten for no requirement.
([Messaging technologies compared](../../learn/software-and-apis/messaging-technologies-compared.md))

</details>

## Level 3 — Architect

**9.** AtlasMart has three queues: carrier scan events, marketing email sends, and live price updates
for the storefront cache. Choose a backpressure approach for each and justify it.

<details>
<summary>Answer</summary>

A strong answer decides per queue from what a delayed or dropped message costs. Scans: no expiry
(an old scan is still a fact, guarded by timestamp), autoscale consumers on backlog age up to the
database's limit, alert on the oldest message, never slow the ingestor. Price updates: bounded
length with expiry, because a newer price supersedes an older one. Email sends: producer rate
limiting and prioritization, with load shedding of low-value sends under a large backlog and a DLQ
for failures. Trade-off accepted: some loss or delay where it is cheap. What would change it: the
downstream becoming the bottleneck, where scaling consumers only moves the pile-up.
([Message queues and brokers](../../learn/software-and-apis/message-queues-and-brokers.md))

</details>

**10.** AtlasMart is designing a returns flow with five steps (create return label, carrier pickup,
warehouse inspection, refund, restock), each owned by a different team, with deadlines and a
compensation if inspection fails. Choreography or orchestration? Defend the choice.

<details>
<summary>Answer</summary>

Orchestration for the core flow: five steps, deadlines, and a compensation are where a central
state machine earns its cost, because it enforces a deadline per step, makes compensation
explicit, and answers "where is return 123?". Choreography would spread the flow over five teams'
subscriptions, so a missing compensation is easy to miss and stuck returns need tracing to find.
Trade-off accepted: an orchestrator to build and run, and services that receive commands. Keep
choreography for fan-out: the orchestrator publishes integration events (return completed) that
other teams consume. Revisit if the flow shrinks to two or three independent steps.
([Event-driven architecture](../../learn/software-and-apis/event-driven-architecture.md))

</details>

**11.** A team enables log transactions on the clickstream live aggregator and declares the pipeline
"exactly-once". Its outputs go to an output topic, a lakehouse table, and an alert email when views
drop. Review the claim and say what the design needs.

<details>
<summary>Answer</summary>

A strong answer places the boundary: transactions make the read-process-write step into the
output topic atomic, with input offsets committed in the same transaction, and only for consumers
at `read_committed`. They do not remove duplicates created before the log (a browser resending a
click becomes two records), so the collector must set an event ID and downstream must deduplicate
on it. The lakehouse write is outside the transaction: make it an upsert keyed by event ID or store
offsets atomically with the rows. The email is a side effect: emit a record and send from a
consumer that deduplicates on an idempotency key. Cost accepted: commit interval adds latency.
([Event streaming and log-based architecture](../../learn/software-and-apis/event-streaming.md))

</details>

**12.** A year from now, an engineer proposes self-running Kafka on the platform's managed
Kubernetes to save money. What would a strong recommendation contain?

<details>
<summary>Answer</summary>

The decision: stay on the managed Kafka-compatible log unless the evidence changes. Drivers: a
4-person data platform team, for whom broker patching, rebalancing, storage, upgrades, and recovery
drills would consume a large share of capacity; staff time is usually the largest cost term; the
Kafka protocol already keeps clients and connectors portable. Trade-off accepted: the provider's
quotas and any features in preview. What would change the decision: managed quotas or features
blocking a requirement, dedicated platform staff, or a large steady volume with a cost case made
in the team's own numbers. Record it as a new ADR.
([Messaging technologies compared](../../learn/software-and-apis/messaging-technologies-compared.md))

</details>

## Scoring yourself

- 10-12 explained without opening the answers: move on to the networking pages, or apply these ideas
  in [case study 13](../../case-studies/real-time-fraud-detection-pipeline.md).
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 03](../labs/lab-03-queue-retries-and-dead-letter.md) (queue with retries and a dead-letter
  queue) and [Lab 04](../labs/lab-04-idempotency-and-duplicates.md) (idempotency and duplicates).
- Under 6: start again from [Message queues and brokers](../../learn/software-and-apis/message-queues-and-brokers.md)
  and build the choreographed saga in [Lab 16](../labs/lab-16-event-driven-workflow.md) rather than
  reading only.
