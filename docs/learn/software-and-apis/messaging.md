---
title: "Messaging, event-driven systems, and streaming"
description: "Queues and event streams decouple producers from consumers in time and in failure: brokers, event-driven architecture, streaming, and technology choices."
---

Queues and event streams decouple producers from consumers in time and in failure. This section
explains brokers and their delivery semantics, event-driven architecture (events versus commands,
choreography versus orchestration, event sourcing), and log-based streaming (partitions, offsets,
consumer lag, windows, watermarks). Technologies such as Kafka, Kinesis, SQS/SNS, EventBridge,
RabbitMQ, Pulsar, Pub/Sub, and Service Bus are compared conceptually, not as feature lists.

## What you will learn here

- Choose between queues, pub-sub, and streams for a workload
- Explain at-most-once, at-least-once, and why exactly-once has limits
- Design event schemas, versioning, dead-letter handling, and replay
- Reason about ordering, partitions, consumer groups, and lag
- Map a requirement to a broker technology without confusing similarly named services

**Prerequisites:** [Distributed systems](../distributed-systems/index.md), especially delivery guarantees and idempotency.

## Lessons

- [Message queues and brokers](./message-queues-and-brokers.md): how queues and brokers decouple producers from consumers, what delivery guarantees really mean, and how to design acknowledgments, retries, ordering, dead-letter queues, and backpressure.
- [Event-driven architecture](./event-driven-architecture.md): how services announce facts as events: events vs commands, contracts and versioning, routing, ordering, replay, event sourcing, choreography vs orchestration, CDC, and the outbox.
- [Event streaming and log-based architecture](./event-streaming.md): how a partitioned, replicated log becomes a system's source of truth: keys, retention, offsets, consumer lag, replication, windows, joins, watermarks, and honest exactly-once.
- [Messaging technologies compared](./messaging-technologies-compared.md): kafka, Kinesis, SQS, SNS, EventBridge, RabbitMQ, Pulsar, Google Pub/Sub, Azure Service Bus, and Event Hubs compared by model, ordering, delivery, replay, routing, protocol, and operations.
