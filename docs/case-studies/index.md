---
title: Case studies
description: Complete designs of fictional systems, from the business problem to the bill, with alternatives and a failure to walk through.
---

A case study shows how all the parts fit together. Each one follows a fictional organization from a business problem to a
running system: requirements, load, architecture, data, networks, security, failures, operation, cost and trade-offs.

Do not only read them. Stop after the requirements, sketch your own design with the [design
method](../learn/system-design/design-method.mdx), and compare. Where you disagree, look for the requirement that decides.

## Large systems

| Case study | The question behind it |
| --- | --- |
| [Payment processing platform](./payment-processing-platform.mdx) | What do you do when a bank does not answer? |
| [Social media platform](./social-media-platform.mdx) | How does a post reach millions of people, and disappear again? |
| [Video streaming platform](./video-streaming-platform.mdx) | Why is traffic, not computing, the bill? |
| [Chat application](./chat-application.mdx) | How do messages survive phones that are mostly offline? |
| [Search engine with its own crawler](./search-engine-with-crawler.mdx) | How do you visit two billion pages without hurting anybody? |

## Business systems and platforms

- [Highly available three-tier web application](./highly-available-three-tier-web-application.md)
- [Monolith to modular monolith and then microservices modernization](./monolith-to-modular-monolith-and-microservices.md)
- [Multi-tenant SaaS platform with tenant isolation](./multi-tenant-saas-platform-with-tenant-isolation.md)
- [E-commerce application with flash-sale traffic](./e-commerce-with-flash-sale-traffic.md)
- [Payment and order-processing workflow using Saga and idempotency](./payment-and-order-saga-with-idempotency.md)
- [Real-time notification and event-processing platform](./real-time-notification-and-event-platform.md)
- [Centralized enterprise logging and security monitoring platform](./centralized-logging-and-security-monitoring.md)
- [Multi-account cloud landing zone and hub-and-spoke network](./multi-account-landing-zone-and-hub-and-spoke-network.md)
- [Hybrid on-premises/cloud migration with private connectivity](./hybrid-migration-with-private-connectivity.md)
- [Multi-region active-passive and active-active disaster recovery](./multi-region-disaster-recovery.md)
- [Enterprise Kubernetes platform with GitOps and policy controls](./enterprise-kubernetes-platform-with-gitops.md)
- [Data lakehouse with batch and streaming ingestion](./data-lakehouse-with-batch-and-streaming-ingestion.md)
- [Real-time fraud detection pipeline](./real-time-fraud-detection-pipeline.md)
- [Enterprise API platform with authentication, quotas, and developer onboarding](./enterprise-api-platform.md)
- [Zero-trust application architecture](./zero-trust-application-architecture.md)

## AI systems

- [Enterprise document RAG assistant with document-level access control](./enterprise-document-rag-with-access-control.md)
- [Customer-support assistant with human handoff and auditable actions](./customer-support-assistant-with-human-handoff.md)
- [Multi-model AI gateway with routing, fallback, quotas, and cost controls](./multi-model-ai-gateway.md)
- [Secure MCP server exposing read-only enterprise tools](./secure-mcp-server-for-enterprise-tools.md)
- [Agent that performs approved cloud operations with least privilege and rollback](./cloud-operations-agent-with-least-privilege.md)
- [Multi-agent research/workflow system with bounded autonomy](./multi-agent-research-workflow.md)
- [Model-serving platform on Kubernetes with GPU scheduling and autoscaling](./model-serving-platform-on-kubernetes.md)
- [LLM evaluation and observability platform](./llm-evaluation-and-observability-platform.md)
- [Multimodal knowledge assistant using text, documents, and images](./multimodal-knowledge-assistant.md)
- [Production AI platform with governance, security, tenant isolation, and audit trails](./production-ai-platform-with-governance.md)

Many exercises and labs use a smaller example, the shop [AtlasMart](./atlasmart.md).
