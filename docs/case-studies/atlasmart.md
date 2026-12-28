---
title: AtlasMart, the example shop
description: The fictional online shop that many exercises and labs use, with its numbers, requirements and conventions in one place.
---

**AtlasMart** is an online shop that does not exist. Exercises, labs and some lessons use it, so that you do not have to
learn a new company each time. Look here when a page mentions one of its numbers.

All numbers are assumptions made for teaching. The [case studies](./index.md) follow other fictional companies, each with
its own numbers.

## The company and the order-tracking problem

| Figure | Value |
|---|---|
| Daily active users | 400,000; 2,000,000 registered customers |
| Orders | 60,000 a day (15% of DAU), 5-day average transit, 300,000 in transit at any time |
| Orders placed on phones | 70%; in phase one all of it mobile web. Once the app exists, 40% of DAU and orders are in the app (160,000 users) and 30% stay on mobile web |
| Carriers | 12, reached through one logistics vendor's webhook API (C-1) |
| Where it runs | One EU region with three zones, existing cloud accounts, standard pipeline (C-2); EU customer data stays in the EU (C-4); PostgreSQL and Redis are the supported stores (C-5) |
| Deadline and budget | Launch before the peak season, 20 weeks after the start (C-3); sign-in through the existing identity provider (C-6); fixed build budget (C-7) |
| The problem | 9,000 "where is my order" calls a week, caused by a nightly carrier batch; goal: 40% fewer status contacts in two quarters |

The order-tracking system has a Tracking API, a Status Cache (Redis), a Tracking Event Store
(PostgreSQL), a Webhook Ingestor, an Event Processor, and a Notification Worker. Other pages refer to its requirements by
these numbers ([how to write requirements](../learn/architecture-practice/requirements.mdx)):

| What it does | |
|---|---|
| FR-1 Track | A signed-in customer sees the status and the time of the last scan for each shipment of an order |
| FR-2 Record | Every scan of a carrier is stored with its time and place |
| FR-3 Notify | Email, and a text message if the customer wants it, when a shipment is out for delivery and when it is delivered |
| FR-4 Reschedule | A customer changes the delivery date while the shipment has not left the regional hub |
| FR-5 Help | Support agents see the same timeline for any order |

| How well | Target |
|---|---|
| NFR-1 Freshness | Scan visible within 60 s for 99% of events |
| NFR-2 Availability | 99.9% per calendar month |
| NFR-3 Latency | p95 300 ms, p99 800 ms at the API gateway, at peak |
| NFR-4 Scale | 210 reads/s and 70 scan events/s (sale-day design peak), CPU under 70% |
| NFR-5 Security | Owner-only visibility, signed webhooks, agent access logged and kept 13 months |
| NFR-6 Privacy | No delivery addresses in the tracking service |
| NFR-7 Durability | No acknowledged event lost; RPO 5 minutes, RTO 1 hour |
| NFR-8 Operability | Per-carrier lag and errors on one dashboard; alert at p95 lag over 120 s for 5 minutes |

## Capacity basis

[Capacity estimation](../learn/system-design/capacity-estimation.mdx) explains how such numbers are calculated.

| Figure | Value |
|---|---|
| Tracking reads | 1.2 million a day, 13.9/s average, 70/s daily peak, 210/s sale-day design peak |
| Scan events | 8 per order, 480,000 a day, 5.6/s average, 70/s design peak, 500 B each |
| Growth | 30% a year; year-two design peak about 270 reads/s and 90 events/s |
| Tracking API | One instance carries the peak; 3 instances (one per zone) is the floor |
| Status Cache working set | About 1.8 GB; fits one small node |

## More figures

| Figure | Value |
|---|---|
| Status Cache hit rate | Low per shipment on average traffic (30 s TTL, reads hours apart); the cache protects bursts and hot keys, about 60% in Lab 02's sale-day model. The Event Store and connection pools are sized as if every read misses (210 reads/s) |
| Tracking Event Store size | 430 GB at 13 months is the total across three copies (primary, synchronous standby, backups): about 143 GB per copy; about 600 GB (200 GB per copy) by the end of year two. It is the provisioned ceiling; restores, seeds, and single volumes use 143 GB |
| Tracking-event retention and partitions | 180 days after delivery, in weekly range partitions on `occurred_at` (longest stay 201 days; the move from monthly was forward-only). The 13 months in NFR-5 is for the agent access log |
| Tracking API container port | 8080; the Webhook Ingestor also listens on 8080 in its own Pods. Probes: `/healthz` and `/readyz` |
| Cloud accounts | 32: 9 teams (8 product teams and the platform team) × dev, staging, prod = 27 workload accounts, plus 5 platform accounts (management, log archive, security tooling, network hub, shared services). The shared Kubernetes clusters run in platform-dev, platform-staging, and platform-prod |
| CI runners | 200 builds a day × 10 minutes = 2,000 build-minutes; 10-hour build day, 3.3 builds on average, 8.3 in the busy hour; up to 10 ephemeral 2-vCPU runners; 66.7 CU a day |
| Notifications | 4 per order across the shop (confirmed, payment receipt, out for delivery, delivered), 240,000 a day. Order Tracking sends the last two (FR-3), about 120,000 a day |
| ETA model serving | Nightly batch at 05:30 after the Gold tables publish (about 05:00), plus online re-scoring on new scans. Both publish `eta-updated` records; the Event Processor applies one only if its `as_of` (the time its inputs were valid) is newer. A stale ETA falls back to the carrier's promised date |
| ETA carrier fallback | A carrier reverts to its promised date when the model's 7-day MAE is not better than the promise, and returns when a retrained model beats it at the gate. Retirement: no carrier at least 10% better on 4-week MAE for 8 weeks |
| Support assistant RAG | Hybrid BM25 and vector search, filtered before ranking; 50 candidates to a cross-encoder reranker; top 5 chunks of 400 tokens in the prompt; 50-token questions; 2,650 input tokens per answer. The first release uses exact vector search and moves to HNSW when p95 retrieval exceeds 100 ms. (The employee-wide assistant in the [enterprise RAG exercise](../practice/design-exercises/enterprise-rag.md) is a separate system: 8 chunks, 50 candidates) |
| Order Tracking monthly cost | 11,982.69 CU in production (86% of a 14,000 CU budget); 0.146 CU per 1,000 reads; 6.66 CU per 1,000 orders; loaded cluster rate 1.13 CU per requested vCPU-hour |

## Conventions shared by all pages

| Convention | Value |
|---|---|
| Cost unit | 1 vCPU-hour = 1 CU (illustrative, not a provider price) |
| Hours in a month | 730 (8,760 ÷ 12) for always-on resources; 30 days for daily volumes. Error budgets are counted over 30 days (720 hours) |
