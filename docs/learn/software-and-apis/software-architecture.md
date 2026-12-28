---
title: "Software architecture styles and design patterns"
description: "Architecture styles, microservices, and the application and distributed-system patterns that turn requirements into a structure teams can build and change."
---

Architecture styles (monolith, modular monolith, microservices, event-driven, serverless, hexagonal,
and others) are reusable shapes for a whole system. Design patterns are reusable shapes for a part of
it. This section teaches both, with the emphasis on *when each one is the wrong choice*.

The microservices material deserves special care: it is the most over-applied style of the last decade.
You will learn decomposition by domain boundaries, the costs of distribution, and how to recognize the
distributed monolith anti-pattern before it costs you a year.

## What you will learn here

- Compare architecture styles on coupling, deployability, scalability, and operational cost
- Decompose a system into bounded contexts and justify service boundaries
- Apply application patterns (Repository, Strategy, Observer, and more) where they reduce complexity
- Apply distributed patterns (CQRS, Saga, Outbox, Circuit Breaker, Strangler Fig) with their failure modes
- Recognize anti-patterns such as the distributed monolith and the shared database

**Prerequisites:** [Architecture fundamentals](../architecture-practice/index.md) and the concurrency pages in [Foundations](../foundations/index.md).

## Lessons

- [Architecture styles](./architecture-styles.md): a comparison of 26 architecture styles, from monolith to cell-based, with deep dives on the ones architects choose between most and a weighted style decision for AtlasMart's order domain.
- [Microservices architecture](./microservices.md): how to decompose a system into independently deployable services by bounded context, what the split costs in latency, availability, and operations, and when not to do it at all.
- [Application design patterns](./application-design-patterns.md): the classic object-level patterns for service code (UI, data access, creational, structural, behavioural, dependency injection) and the distributed architecture each one echoes.
- [Distributed system patterns](./distributed-system-patterns.md): a catalogue of 28 distributed patterns with problem, solution, and cost, and a deep treatment of CQRS, event sourcing, strangler fig, composition, messaging, and runtime patterns.
