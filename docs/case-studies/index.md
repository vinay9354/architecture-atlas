---
title: Case studies
description: Complete designs of fictional systems, from the business problem to the bill, with alternatives and a failure to walk through.
---

A case study shows how all the parts fit together. Each one follows a fictional organization from a business problem to a
running system: requirements, load, architecture, data, networks, security, failures, operation, cost and trade-offs.

Do not only read them. Stop after the requirements, sketch your own design with the [design
method](../learn/system-design/design-method.mdx), and compare. Where you disagree, look for the requirement that decides.
New here? Begin with the URL shortener.

## Products that many people use

| Case study | The question behind it |
| --- | --- |
| [URL shortener](./url-shortener.mdx) | How much design does a small service need? |
| [Online shop with flash sales](./e-commerce-with-flash-sale-traffic.mdx) | How do you sell 5,000 items to many more people, once each? |
| [Payment processing platform](./payment-processing-platform.mdx) | What do you do when a bank does not answer? |
| [Social media platform](./social-media-platform.mdx) | How does a post reach millions of people, and disappear again? |
| [Video streaming platform](./video-streaming-platform.mdx) | Why is traffic, not computing, the bill? |
| [Chat application](./chat-application.mdx) | How do messages survive phones that are mostly offline? |
| [Notification platform](./real-time-notification-and-event-platform.mdx) | How does a login code overtake a campaign to millions? |
| [Search engine with its own crawler](./search-engine-with-crawler.mdx) | How do you visit two billion pages without hurting anybody? |
| [Application in several regions](./multi-region-application.mdx) | Who owns a record when a region is slow, not gone? |

## Platforms for other teams

| Case study | The question behind it |
| --- | --- |
| [Distributed cache as a shared service](./distributed-cache.mdx) | What does a shared service owe to each of its teams? |
| [Real-time analytics platform](./real-time-analytics-platform.mdx) | How fresh do numbers have to be, and what does that cost? |
| [SaaS platform for many customers](./multi-tenant-saas-platform-with-tenant-isolation.mdx) | How do many customers share a system without seeing each other? |
| [Enterprise cloud landing zone](./multi-account-landing-zone-and-hub-and-spoke-network.mdx) | How do hundreds of teams use the cloud safely? |
| [Internal platform on Kubernetes](./enterprise-kubernetes-platform-with-gitops.mdx) | When is a platform of your own worth its price? |

## AI systems

| Case study | The question behind it |
| --- | --- |
| [Enterprise RAG platform](./enterprise-document-rag-with-access-control.mdx) | How does each person get only answers they may see? |
| [AI developer assistant](./ai-developer-assistant.mdx) | How far may a program go with your code? |
| [Multi-agent platform](./multi-agent-research-workflow.mdx) | When are several agents better than one? |
| [GPU inference platform](./model-serving-platform-on-kubernetes.mdx) | When does owning GPUs pay? |

## More designs

These look at one part of a system, or at one change. They are longer and more technical.

- [Highly available three-tier web application](./highly-available-three-tier-web-application.md)
- [Monolith to modular monolith and microservices](./monolith-to-modular-monolith-and-microservices.md)
- [Payment and order saga with idempotency](./payment-and-order-saga-with-idempotency.md)
- [Centralized logging and security monitoring](./centralized-logging-and-security-monitoring.md)
- [Hybrid migration with private connectivity](./hybrid-migration-with-private-connectivity.md)
- [Multi-region disaster recovery](./multi-region-disaster-recovery.md)
- [Data lakehouse with batch and streaming ingestion](./data-lakehouse-with-batch-and-streaming-ingestion.md)
- [Real-time fraud detection pipeline](./real-time-fraud-detection-pipeline.md)
- [Enterprise API platform](./enterprise-api-platform.md)
- [Zero-trust application architecture](./zero-trust-application-architecture.md)
- [Customer-support assistant with human handoff](./customer-support-assistant-with-human-handoff.md)
- [Multi-model AI gateway](./multi-model-ai-gateway.md)
- [Secure MCP server for enterprise tools](./secure-mcp-server-for-enterprise-tools.md)
- [Cloud operations agent with least privilege](./cloud-operations-agent-with-least-privilege.md)
- [LLM evaluation and observability platform](./llm-evaluation-and-observability-platform.md)
- [Multimodal knowledge assistant](./multimodal-knowledge-assistant.md)
- [Production AI platform with governance](./production-ai-platform-with-governance.md)

Many exercises and labs use a smaller example, the shop [AtlasMart](./atlasmart.md).
