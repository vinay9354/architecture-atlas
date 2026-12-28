---
title: "Application, API, and integration architecture"
description: "Most of an enterprise system's value flows through its APIs and integrations: web and mobile application shapes, API design, and integration styles."
---

Most of the value in an enterprise system flows through its APIs and integrations. This section covers
how applications are structured (web, mobile, SaaS, multi-tenant), how to design APIs that survive
versioning and abuse (REST, GraphQL, gRPC, WebSockets, webhooks, asynchronous APIs), and how systems
are connected (point-to-point, brokers, ESBs, iPaaS, API-led connectivity, EDI).

Integration is where legacy systems meet new ones, so error handling, replay, and reconciliation get
as much attention as the happy path.

## What you will learn here

- Choose between REST, GraphQL, gRPC, and event-based APIs for a given consumer and workload
- Design pagination, filtering, idempotency keys, versioning, and deprecation into an API from day one
- Secure and rate-limit an API and explain the trade-offs of each quota model
- Select an integration style and explain its failure handling, replay, and reconciliation story
- Structure a multi-tenant SaaS application and its background work

**Prerequisites:** [Architecture fundamentals](../architecture-practice/index.md); [Networking](../networking-and-security/networking.md) for protocols.

## Lessons

- [Application architecture for web, mobile, and SaaS](./web-mobile-and-saas-applications.md): how web, mobile, and SaaS applications are put together: rendering choices, state and sessions, configuration, background jobs and schedulers, uploads, long-running workflows, and tenancy.
- [API design: REST, GraphQL, gRPC, and async APIs](./api-design.md): how to choose an API style, design a contract that survives change, and handle pagination, idempotency, versioning, rate limits, and webhooks without surprising your consumers.
- [Integration architecture](./integration.md): how systems that were never designed together exchange data reliably: integration styles from point-to-point to brokers and API-led layers, plus schemas, error handling, replay, and reconciliation.
