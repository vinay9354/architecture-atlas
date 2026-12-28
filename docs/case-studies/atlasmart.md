---
title: "AtlasMart reference sheet"
description: "One place for the running example's canonical numbers: who AtlasMart is, the order-tracking requirements and capacity basis, and which page owns each figure."
---

**AtlasMart** is a fictional mid-sized online retailer, and the running example on most pages of this
repository. Every number below is an **assumption for teaching**, not data about a real company. This
sheet does not introduce new numbers: it collects the canonical value of each figure that several
pages use and names the page that owns it, where the derivation lives.

**How to use it.** If a page needs an AtlasMart number, reuse the value here and link the owning page.
If a page needs a different value, change the owning page first, then this sheet, then every page that
cites it. A page that deliberately shows an earlier design choice (for example monthly partitions
before the move to weekly) says so in its text.

Case studies 02 to 25 and some industry and emerging-architecture lessons follow other fictional organizations (for example
Dunmarrow Travel, Tessaline Software, Cindral Delivery, Kelderbay Trade Network, Pellmora Foods). Their
numbers are their own and are not listed here.

## The company and the order-tracking problem

| Figure | Value | Owner |
|---|---|---|
| Daily active users | 400,000; 2,000,000 registered customers | [Capacity estimation](../learn/system-design/capacity-estimation.md) |
| Orders | 60,000 a day (15% of DAU), 5-day average transit, 300,000 in transit at any time | Capacity estimation |
| Orders placed on phones | 70%; in phase one all of it mobile web. Once the app exists, 40% of DAU and orders are in the app (AP-1, 160,000 users) and 30% stay on mobile web | [What does a Solutions Architect do?](../learn/architecture-practice/the-solutions-architect-role.md) (70%); [Application architecture](../learn/software-and-apis/web-mobile-and-saas-applications.md) (split) |
| Carriers | 12, reached through one logistics vendor's webhook API (C-1) | [Constraints and assumptions](../learn/architecture-practice/constraints-risks-and-scope.md) |
| Where it runs | One EU region with three zones, existing cloud accounts, standard pipeline (C-2); EU customer data stays in the EU (C-4); PostgreSQL and Redis are the supported stores (C-5) | Constraints and assumptions |
| The problem | 9,000 "where is my order" calls a week, caused by a nightly carrier batch; goal: 40% fewer status contacts in two quarters | What does a Solutions Architect do? |

The order-tracking system has a Tracking API, a Status Cache (Redis), a Tracking Event Store
(PostgreSQL), a Webhook Ingestor, an Event Processor, and a Notification Worker. Its requirements are
FR-1 to FR-5 and NFR-1 to NFR-8 on
[Functional vs non-functional requirements](../learn/architecture-practice/requirements.md):

| NFR | Target |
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

All from [Capacity estimation](../learn/system-design/capacity-estimation.md) unless noted.

| Figure | Value |
|---|---|
| Tracking reads | 1.2 million a day, 13.9/s average, 70/s daily peak, 210/s sale-day design peak |
| Scan events | 8 per order, 480,000 a day, 5.6/s average, 70/s design peak, 500 B each |
| Growth | 30% a year; year-two design peak about 270 reads/s and 90 events/s |
| Tracking API | One instance carries the peak; 3 instances (one per zone) is the floor |
| Status Cache working set | About 1.8 GB; fits one small node |

## Figures that several lessons share

Every lesson uses the value below.

| Figure | Canonical value | Owner |
|---|---|---|
| Status Cache hit rate | Low per shipment on average traffic (30 s TTL, reads hours apart); the cache protects bursts and hot keys, about 60% in Lab 02's sale-day model. The Event Store and connection pools are sized as if every read misses (210 reads/s) | [Caching architecture](../learn/data/caching.md); model in [Lab 02](../practice/labs/lab-02-cache-hit-and-miss.md) |
| Tracking Event Store size | 430 GB at 13 months is the total across three copies (primary, synchronous standby, backups): about 143 GB per copy; about 600 GB (200 GB per copy) by the end of year two. It is the provisioned ceiling; restores, seeds, and single volumes use 143 GB | Capacity estimation |
| Tracking-event retention and partitions | 180 days after delivery, in weekly range partitions on `occurred_at` (longest stay 201 days; the move from monthly was forward-only). The 13 months in NFR-5 is for the agent access log | [Data security and privacy](../learn/networking-and-security/data-security-and-privacy.md) (period); [Advanced database architecture](../learn/data/advanced-databases.md) (partitions) |
| Tracking API container port | 8080; the Webhook Ingestor also listens on 8080 in its own Pods. Probes: `/healthz` and `/readyz` | [Containers and images](../learn/cloud-and-platforms/containers-and-images.md); [Lab 12](../practice/labs/lab-12-local-kubernetes-deployment.md) |
| Cloud accounts | 32: 9 teams (8 product teams and the platform team) × dev, staging, prod = 27 workload accounts, plus 5 platform accounts (management, log archive, security tooling, network hub, shared services). The shared Kubernetes clusters run in platform-dev, platform-staging, and platform-prod | [Cloud building blocks and landing zones](../learn/cloud-and-platforms/cloud-building-blocks.md) (Step 1) |
| CI runners | 200 builds a day × 10 minutes = 2,000 build-minutes; 10-hour build day, 3.3 builds on average, 8.3 in the busy hour; up to 10 ephemeral 2-vCPU runners; 66.7 CU a day | [CI/CD pipeline design](../learn/cloud-and-platforms/delivery-pipelines.md) |
| Notifications | 4 per order across the shop (confirmed, payment receipt, out for delivery, delivered; E-13), 240,000 a day. Order Tracking sends the last two (FR-3), about 120,000 a day | [E-commerce](../learn/enterprise-and-industry/e-commerce.md) (E-13); [Integration architecture](../learn/software-and-apis/integration.md) (FR-3 volume) |
| ETA model serving | Nightly batch at 05:30 after the Gold tables publish (about 05:00), plus online re-scoring on new scans. Both publish `eta-updated` records; the Event Processor applies one only if its `as_of` (the time its inputs were valid) is newer. A stale ETA falls back to the carrier's promised date | [ML lifecycle](../learn/ai-and-machine-learning/ml-lifecycle.md) |
| ETA carrier fallback | A carrier reverts to its promised date when the model's 7-day MAE is not better than the promise, and returns when a retrained model beats it at the gate. Retirement: no carrier at least 10% better on 4-week MAE for 8 weeks | [MLOps](../learn/ai-and-machine-learning/mlops.md) (fallback); ML lifecycle (retirement) |
| Support assistant RAG | Hybrid BM25 and vector search, filtered before ranking; 50 candidates to a cross-encoder reranker; top 5 chunks of 400 tokens in the prompt; 50-token questions; 2,650 input tokens per answer. The first release uses exact vector search and moves to HNSW when p95 retrieval exceeds 100 ms. (The employee-wide assistant in the [enterprise RAG exercise](../practice/design-exercises/enterprise-rag.md) is a separate system: 8 chunks, 50 candidates) | [LLM fundamentals](../learn/generative-ai/llm-fundamentals.md) (prompt); [Retrieval and reranking](../learn/generative-ai/retrieval-and-reranking.md) (candidates); [Embeddings and vector indexes](../learn/generative-ai/embeddings-and-vector-indexes.md) (exact search) |
| Order Tracking monthly cost | 11,982.69 CU in production (86% of a 14,000 CU budget); 0.146 CU per 1,000 reads; 6.66 CU per 1,000 orders; loaded cluster rate 1.13 CU per requested vCPU-hour | [Cloud cost models and FinOps](../learn/reliability-and-operations/cloud-cost.md) |

## Conventions shared by all pages

| Convention | Value | Owner |
|---|---|---|
| Cost unit | 1 vCPU-hour = 1 CU (illustrative, not a provider price) | Cloud cost models and FinOps |
| Hours in a month | 730 (8,760 ÷ 12) for always-on resources; 30 days for daily volumes. SLO and error-budget pages keep 30-day (720-hour) windows on purpose | Cloud cost models and FinOps |
| AI decisions in the design method | Evaluation at step 2 (and 11), inference capacity 3 (and 8), RAG and retrieval permissions 6 (and 9), model selection and hosting 8, autonomy, tools, and guardrails 9, fallback 10, cost controls 12 | [Design method](../learn/system-design/design-method.md) (Figure 3) |
| Maturity labels (emerging architectures) | Established (widely used, patterns documented), Maturing (in production, practices settling), Emerging (early or research); each page's own dated judgment | [Edge and distributed cloud](../learn/enterprise-and-industry/edge-and-distributed-cloud.md) |

## Assumptions owned by other pages

Pages that extend AtlasMart number their new assumptions with a prefix. Reuse the ID when you reuse
the number.

| Prefix | Area | Page |
|---|---|---|
| A, C, D, R | Order-tracking assumptions, constraints, dependencies, risks | [Constraints and assumptions](../learn/architecture-practice/constraints-risks-and-scope.md) |
| E-1 to E-13 | Online shop (carts, checkout, search load, notifications) | [E-commerce](../learn/enterprise-and-industry/e-commerce.md) |
| LS-1 to LS-9 | Logistics (shipment states, no separate TMS) | [Logistics and supply chain](../learn/enterprise-and-industry/logistics-and-supply-chain.md) |
| BO-1 to BO-13 | Back office (ERP, CRM, SaaS estate, identities) | [Enterprise applications](../learn/enterprise-and-industry/enterprise-applications.md) |
| AP-1 to AP-12 | Web and mobile applications | [Application architecture](../learn/software-and-apis/web-mobile-and-saas-applications.md) |
| SO-1 to SO-9 | Scaling and optimization | [Scaling and optimization techniques](../learn/reliability-and-operations/scaling-techniques.md) |
| S-1 to S-9 | Product search | [Search architecture](../learn/enterprise-and-industry/search-architecture.md) |
| ED-1 to ED-8 | Edge stores and outages | [Edge and distributed cloud](../learn/enterprise-and-industry/edge-and-distributed-cloud.md) |
| RT-1 to RT-10 | Real-time connections | [Real-time systems](../learn/enterprise-and-industry/real-time-systems.md) |
| CR-1 to CR-11 | Cyber resilience and restores | [Cyber resilience](../learn/enterprise-and-industry/cyber-resilience.md) |
| M-1 to M-10 | AI platform governance | [Case study 25](./production-ai-platform-with-governance.md) |

## Known open points

- The support assistant's reranker is priced per token as a hosted service on the retrieval page but
  sized as CPU replicas on the RAG platform page; at 50 candidates the CPU model cannot meet the
  retrieval page's 150 ms reranking budget on one vCPU. An author decision is needed (hosted reranker
  or more cores per replica).
