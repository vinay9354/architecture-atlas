---
title: "Glossary: software design and architecture styles"
description: "32 terms, each with one short definition."
sidebar_label: "Software design and architecture styles"
sidebar_position: 11
---

## Coupling / cohesion

Coupling is how far a change in one module forces changes in another; cohesion is how far a module's parts serve one purpose. Good designs have low coupling and high cohesion.

## Dependency injection / inversion of control

Passing a component its collaborators instead of letting it create them; control over wiring moves to a framework or a composition root.

## Composition root

The single place near program start where concrete implementations are created and wired together.

## Design by contract

Stating each routine's preconditions, postconditions, and invariants explicitly so callers and implementers know who is responsible for what.

## Refactoring

Changing code structure without changing behavior, in small steps each protected by tests.

## Design pattern

A named, reusable arrangement of code elements with a stated intent and known trade-offs.

## Repository / Unit of Work

A Repository is a collection-like interface that loads and saves domain objects without exposing storage. A Unit of Work tracks the changes of one business operation and commits or rolls them back together.

## State machine

A set of states and the only transitions allowed between them, each triggered by a named event.

## Architecture style

A named structure for a whole system, defined by its kinds of components, its connectors, and the rules for combining them.

## Modular monolith

One deployable unit split into modules with enforced public interfaces and their own data.

## Hexagonal architecture (ports and adapters)

The domain defines interfaces (ports) that technology code (adapters) implements, so source-code dependencies point toward the domain. Clean and onion architecture share the same dependency rule.

## Bounded context

A part of the domain inside which one model and vocabulary stay consistent; the usual unit for drawing service boundaries.

## Conway's law

The observation that systems tend to mirror the communication structure of the organizations that build them.

## Blast radius

The share of users or functions affected by a single failure.

## Event-driven architecture

A style in which components announce facts as events and others react, without the sender knowing who listens.

## Microservice

An independently deployable service that owns one bounded context and its data.

## Distributed monolith

Services that deploy separately but must still change, release, or fail together; the costs of distribution without its benefits.

## Temporal coupling

Two components must both be available at the same moment for an operation to succeed, as with a synchronous call chain.

## API gateway

The single public entry point that terminates TLS, checks tokens, applies rate limits, and routes requests to services.

## Backend for frontend (BFF)

A server-side API tailored to one kind of client, owned by that client's team.

## Service mesh

A layer of proxies, beside each instance or on each node, plus a control plane; it handles mutual TLS, retries, timeouts, and telemetry for calls between services.

## Service discovery

Resolving a service name to the addresses of its currently healthy instances.

## CQRS

Command Query Responsibility Segregation: separating the model that changes state from read models shaped for queries.

## Event sourcing

Storing every state change as an event in an append-only log and deriving current state by replaying it.

## Read model (projection)

A copy of data shaped for specific queries, built from the write side's changes and usually eventually consistent with it.

## Strangler fig

Replacing a legacy system piece by piece behind an interception point until nothing routes to the old system.

## Sidecar / ambassador

A sidecar is a helper process deployed beside each application instance and sharing its lifecycle. An ambassador is a sidecar that handles the application's outbound calls.

## Claim check

Storing a large payload elsewhere and passing only a reference to it through the message broker.

## Competing consumers

Several consumers reading one queue so that each message is processed by only one of them.

## Monolith

One program that is released as a whole, usually with a single database. See [Architecture styles](../learn/software-and-apis/architecture-styles.mdx).

## Domain-driven design

Building software around the language of the people who do the work, with a separate model for each area. See [Finding boundaries with event storming](../learn/software-and-apis/finding-service-boundaries.mdx).

## Stateless / stateful

Keeping nothing between two requests, so any copy can answer / owning data, so copies cannot simply be exchanged. See [Choosing how to scale](../learn/distributed-systems/partitioning-and-replication.mdx).
