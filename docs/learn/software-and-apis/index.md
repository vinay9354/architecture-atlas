---
title: Software and APIs
description: How to divide a program or a company's software into parts, and how those parts talk to each other.
---

Two questions shape most software: where to draw the lines between parts, and how the parts talk across those lines. The
lessons go from the structure of one application to services, APIs, events and message streams.

## Structure an application

- [Architecture styles](./architecture-styles.mdx): how to describe any system with four separate choices, and how to decide between a monolith, a modular monolith and services.
- [Ports and adapters](./ports-and-adapters.mdx): how to keep business rules independent of the database and the web framework, why hexagonal, clean and onion architecture are one idea, and when it is too much.
- [Design patterns that earn their place](./application-design-patterns.mdx): seven well-known ways to arrange code so that a likely change stays small, when each one is too much, and how the same ideas return between services.
- [CQRS and event sourcing](./cqrs-and-event-sourcing.mdx): two separate ideas that are often confused, a second model for reading and a log as the source of truth, and how to tell when either is worth it.
- [Finding boundaries with event storming](./finding-service-boundaries.mdx): how to find the natural parts of a business with people who know it, using a wall of sticky notes, and how to test the borders before you build them.
- [Microservices](./microservices.mdx): what makes a service independent, how services should share data and talk to each other, what the split costs, and how to notice a distributed monolith.
- [Teams and architecture](./teams-and-architecture.mdx): why a system takes the shape of the organization that builds it, and how to design teams, their load and their cooperation together with the software.
- [When to merge services again](./merging-services.mdx): how to recognize services that should be one, what two well-known projects gained and lost by merging, and how to do it in small steps.
- [Replacing a system piece by piece](./strangler-fig-migration.mdx): how to replace an old system while it keeps running, with a strangler fig migration and an anti-corruption layer, and a way back at each step.

## Web and mobile

- [Where should a web page be built?](./web-rendering-choices.mdx): compare client-side, server-side, static and streaming rendering, and choose one for each kind of page from who sees it and how often it changes.
- [Micro-frontends](./micro-frontends.mdx): learn how several teams can own, build and release parts of one web interface, how the parts come together, and what that independence costs.
- [Offline-first mobile apps](./offline-first-mobile-apps.mdx): design a phone app that keeps working without a network, sends changes later without losing or repeating them, and settles conflicts by rules you chose.
- [Many customers, one system](./saas-tenancy.mdx): how software sold to many companies keeps their data apart, which parts they can share, and how to stop one customer from slowing down the others.

## Interfaces

- [API design](./api-design.mdx): how to design an interface that strangers can use safely, choose between REST, GraphQL and gRPC, page through long lists, and change it without breaking anybody.
- [Long-running operations and webhooks](./long-running-operations.mdx): how an API handles work that takes minutes. Start it, let the caller ask for the status, allow cancelling, and report the end with a signed webhook.
- [Integrating systems](./integration.mdx): how systems that were never made for each other exchange data. Choosing between a call, a message, a file and an event, protecting your own model, and finding what never arrived.

## Messages and events

- [What a message broker does](./message-queues-and-brokers.mdx): how a broker sends one message to the right queues, confirms it to the sender, hands work to many workers fairly, and keeps order where you need it.
- [Event-driven architecture](./event-driven-architecture.mdx): how services announce what happened instead of calling each other, what an event should contain, and how receivers cope with repeats, wrong order and old events.
- [Changing event schemas between teams](./changing-event-schemas.mdx): how to change the form of an event while old and new programs run side by side. Who updates first, what a registry checks, and how to make a breaking change.
- [Event streaming with a log](./event-streaming.mdx): how a partitioned log keeps events in order, how many partitions you need, how long events stay, and when a written event is really safe.
- [Consumer groups and rebalancing](./consumer-groups-and-rebalancing.mdx): how readers of a log share the work, what happens to events when one crashes, restarts or is too slow, and how to keep repeats and pauses small.
- [Messaging technologies compared](./messaging-technologies-compared.mdx): how to get from a requirement to a product. Kafka, Kinesis, SQS, SNS, EventBridge, RabbitMQ, Pulsar, Pub/Sub, Service Bus and Event Hubs, sorted by what they do.
