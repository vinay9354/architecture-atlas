---
title: "Learning paths"
description: "Where to start: a beginner path, a faster path for cloud/DevOps engineers, and an AI-architecture path, each in recommended order."
---

Three paths, each a recommended order through the same material. Every step links its page. Each
path ends with design exercises because architecture is learned by deciding, not by reading.

## Where should I start? (beginner path)

You are new to architecture, possibly new to parts of software engineering, and want a solid base.

**Stage 1 — Think like an architect**

1. [What does a Solutions Architect do?](./learn/architecture-practice/the-solutions-architect-role.md)
2. [Functional vs non-functional requirements](./learn/architecture-practice/requirements.md)
3. [Architecture quality attributes and trade-offs](./learn/architecture-practice/quality-attributes-and-trade-offs.md)
4. [The C4 model: how to communicate software architecture](./learn/architecture-practice/c4-model.md),
   then [diagram tools](./learn/architecture-practice/diagram-tools.md)
5. [How to estimate load, throughput, storage, and capacity](./learn/system-design/capacity-estimation.mdx)

**Stage 1b — From business problem to scope**

6. [Stakeholders, business capabilities, and success metrics](./learn/architecture-practice/stakeholders-and-success-metrics.md)
7. [Constraints, assumptions, dependencies, risks, and scope](./learn/architecture-practice/constraints-risks-and-scope.md)
8. [As-Is and To-Be architecture, gap analysis, and build vs buy](./learn/architecture-practice/current-and-target-architecture.md)
9. [SLAs, SLOs, SLIs, error budgets, and recovery objectives](./learn/architecture-practice/service-levels-and-recovery-objectives.md)
10. [Trade-offs, principles, ADRs, and architecture governance](./learn/architecture-practice/decisions-and-governance.md)
11. [Quiz: Architecture fundamentals](./practice/quizzes/architecture-fundamentals.md)

**Stage 2 — Foundations** (see [Foundations](./learn/foundations/index.md))

12. [Computers, operating systems, and Linux for architects](./learn/foundations/computers-and-operating-systems.md)
13. [Programming fundamentals, data structures, and algorithms](./learn/foundations/data-structures-and-algorithms.md)
14. [Programming paradigms and concurrency](./learn/foundations/programming-paradigms-and-concurrency.md)
    with [Lab 05: race condition](./practice/labs/lab-05-race-condition.md); then
    [design principles and clean code](./learn/foundations/software-design-principles.md) and
    [testing types and strategies](./learn/foundations/software-testing.md)
15. [Networking fundamentals: IP, CIDR, routing, and DNS](./learn/networking-and-security/ip-routing-and-dns.md)
16. [Transport and application protocols](./learn/networking-and-security/protocols.md)
17. [Relational databases and SQL internals](./learn/data/relational-databases.md)
18. [Performance fundamentals and Little's Law](./learn/reliability-and-operations/performance-fundamentals.md)
    with [Lab 01: latency and throughput](./practice/labs/lab-01-latency-and-throughput.md)

**Stage 3 — Core application architecture**

19. [Architecture styles](./learn/software-and-apis/architecture-styles.md), then
    [microservices architecture](./learn/software-and-apis/microservices.md) and
    [application design patterns](./learn/software-and-apis/application-design-patterns.md)
20. [Application architecture for web, mobile, and SaaS](./learn/software-and-apis/web-mobile-and-saas-applications.md),
    then [API design: REST, GraphQL, gRPC, and async APIs](./learn/software-and-apis/api-design.md)
21. [Integration architecture](./learn/software-and-apis/integration.md)
22. [Caching architecture](./learn/data/caching.md)
23. [Message queues and brokers](./learn/software-and-apis/message-queues-and-brokers.md)
24. [Distributed systems fundamentals, time, and coordination](./learn/distributed-systems/time-and-coordination.mdx)
25. [Consistency models, CAP, and PACELC](./learn/distributed-systems/consistency-models.mdx)
    with [Lab 09: replication lag](./practice/labs/lab-09-replication-lag.md)
26. [High availability design](./learn/reliability-and-operations/high-availability.md)
27. [Security principles and threat modeling](./learn/networking-and-security/threat-modeling.md),
    then [identity and access management](./learn/networking-and-security/identity-and-access-management.md)
    with [Lab 10: REST API authentication and validation](./practice/labs/lab-10-rest-api-auth-and-validation.md)
28. [Cloud service and deployment models](./learn/cloud-and-platforms/cloud-service-models.md)
    and [containers and images](./learn/cloud-and-platforms/containers-and-images.md)

**Stage 4 — Practice**

29. Read [the architecture design method](./learn/system-design/design-method.mdx), then attempt the
    [URL shortener](./practice/design-exercises/url-shortener.md) and
    [rate limiter](./practice/design-exercises/rate-limiter.md) exercises
30. [Case study 01: Highly available three-tier web application](./case-studies/highly-available-three-tier-web-application.md)

## I already know cloud and DevOps (accelerated path)

You run AWS (or another cloud), Terraform, CI/CD, Docker, and Kubernetes. You want application,
distributed-systems, data, enterprise, and AI architecture depth, and the vocabulary to defend designs.

**Stage 1 — Sharpen the architect's toolkit** (3-4 hours)

Read the same five pages as the beginner path, but focus on the Level 3 sections, the trade-off
tables, and the discussion questions. Do the capacity-estimation lab with a system you operate. Then
read the governance pair:
[SLAs, SLOs, SLIs, and error budgets](./learn/architecture-practice/service-levels-and-recovery-objectives.md)
and [ADRs and architecture governance](./learn/architecture-practice/decisions-and-governance.md).

**Stage 2 — Distributed systems and data**

- [Distributed systems fundamentals, time, and coordination](./learn/distributed-systems/time-and-coordination.mdx)
  → [Consistency models, CAP, and PACELC](./learn/distributed-systems/consistency-models.mdx) →
  [Transactions, sagas, and delivery guarantees](./learn/distributed-systems/transactions-and-sagas.mdx) →
  [Resilience mechanics](./learn/distributed-systems/timeouts-retries-and-backpressure.mdx) →
  [Scaling, partitioning, and replication](./learn/distributed-systems/partitioning-and-replication.mdx),
  with Labs [03](./practice/labs/lab-03-queue-retries-and-dead-letter.md), [04](./practice/labs/lab-04-idempotency-and-duplicates.md),
  [08](./practice/labs/lab-08-sharding-and-consistent-hashing.md), and [09](./practice/labs/lab-09-replication-lag.md)
- [Relational internals](./learn/data/relational-databases.md)
  (with [Lab 06](./practice/labs/lab-06-indexing-and-query-plans.md)) →
  [NoSQL databases](./learn/data/nosql-databases.md)
  (with [Lab 07](./practice/labs/lab-07-sql-vs-nosql-access-patterns.md)) →
  [Advanced database architecture](./learn/data/advanced-databases.md) →
  [Storage architecture](./learn/data/storage.md) →
  [Caching](./learn/data/caching.md) (with [Lab 02](./practice/labs/lab-02-cache-hit-and-miss.md))
- [Message queues and brokers](./learn/software-and-apis/message-queues-and-brokers.md) →
  [Event-driven architecture](./learn/software-and-apis/event-driven-architecture.md)
  (with [Lab 16](./practice/labs/lab-16-event-driven-workflow.md)) →
  [Event streaming](./learn/software-and-apis/event-streaming.md) →
  [Messaging technologies compared](./learn/software-and-apis/messaging-technologies-compared.md)
- [Data modeling and governance](./learn/data/data-modeling-and-governance.md) →
  [Pipelines](./learn/data/data-pipelines.md) →
  [Warehouses, lakes, lakehouses, and data mesh](./learn/data/warehouses-lakes-and-lakehouses.md) →
  [Processing engines and table formats](./learn/data/processing-engines-and-table-formats.md) →
  [OLTP vs OLAP and BI](./learn/data/analytics-and-dimensional-modeling.md)

**Stage 3 — Application and enterprise**

- [Architecture styles](./learn/software-and-apis/architecture-styles.md) →
  [Microservices (and when not)](./learn/software-and-apis/microservices.md) →
  [Distributed system patterns](./learn/software-and-apis/distributed-system-patterns.md)
- [Application architecture for web, mobile, and SaaS](./learn/software-and-apis/web-mobile-and-saas-applications.md) →
  [API design](./learn/software-and-apis/api-design.md) →
  [Integration architecture](./learn/software-and-apis/integration.md)
- [Networking fundamentals](./learn/networking-and-security/ip-routing-and-dns.md) and
  [transport and application protocols](./learn/networking-and-security/protocols.md) as a
  refresher before hybrid connectivity
- [Enterprise architecture practice](./learn/enterprise-and-industry/enterprise-architecture-practice.md) →
  [Enterprise architecture frameworks](./learn/enterprise-and-industry/enterprise-architecture-frameworks.md) →
  [Legacy modernization and migration](./learn/enterprise-and-industry/legacy-modernization.md) →
  [Hybrid and multi-cloud architecture](./learn/enterprise-and-industry/hybrid-and-multi-cloud.md)

**Stage 3b — Cloud, platform, and security**

- [Cloud building blocks and landing zones](./learn/cloud-and-platforms/cloud-building-blocks.md) →
  [Multi-account strategy and infrastructure automation](./learn/cloud-and-platforms/multi-account-strategy.md)
  (with [Lab 15](./practice/labs/lab-15-infrastructure-module-and-static-checks.md)) →
  [Network security, load balancing, and traffic flow](./learn/networking-and-security/load-balancing-and-traffic-flow.md)
  (with [Lab 14](./practice/labs/lab-14-network-segmentation.md)) →
  [Hybrid connectivity and VPNs](./learn/networking-and-security/hybrid-connectivity.md)
- [Kubernetes architecture and workloads](./learn/cloud-and-platforms/kubernetes.md) →
  [Kubernetes networking, storage, and service mesh](./learn/cloud-and-platforms/kubernetes-networking-and-storage.md)
  (with [Lab 12](./practice/labs/lab-12-local-kubernetes-deployment.md)) →
  [Cloud-native ecosystem tools](./learn/cloud-and-platforms/cloud-native-ecosystem-tools.md)
- The [security architecture](./learn/networking-and-security/security.md) section in order: principles and threat
  modeling, IAM, network, application, data, supply chain, operations, compliance

**Stage 4 — Operate at scale**

- [Performance fundamentals](./learn/reliability-and-operations/performance-fundamentals.md)
  (with [Lab 01](./practice/labs/lab-01-latency-and-throughput.md)) →
  [Scaling and optimization techniques](./learn/reliability-and-operations/scaling-techniques.md) →
  [High availability design](./learn/reliability-and-operations/high-availability.md) →
  [Reliability engineering](./learn/reliability-and-operations/reliability-engineering.md) →
  [Disaster recovery strategies](./learn/reliability-and-operations/disaster-recovery.md) →
  [Advanced resilience and failure containment](./learn/reliability-and-operations/failure-containment.md)
- [Observability fundamentals](./learn/reliability-and-operations/logs-metrics-and-traces.md)
  (with [Lab 11](./practice/labs/lab-11-tracing-and-structured-logging.md)) →
  [Monitoring, alerting, and on-call](./learn/reliability-and-operations/monitoring-and-alerting.md) →
  [Incident management and SRE practices](./learn/reliability-and-operations/incidents-and-sre.md)
- [DevOps lifecycle](./learn/cloud-and-platforms/devops-lifecycle-and-source-control.md) →
  [CI/CD and deployment strategies](./learn/cloud-and-platforms/delivery-pipelines.md) →
  [Infrastructure as Code](./learn/cloud-and-platforms/infrastructure-as-code.md) →
  [DevSecOps](./learn/cloud-and-platforms/secure-delivery.md) →
  [Platform engineering](./learn/cloud-and-platforms/platform-engineering.md)
  (with [Lab 13](./practice/labs/lab-13-gitops-reconciliation.md))
- [Cloud cost models and FinOps](./learn/reliability-and-operations/cloud-cost.md) and
  [sustainable architecture](./learn/reliability-and-operations/sustainable-architecture.md);
  then review a system with the [Well-Architected frameworks](./learn/cloud-and-platforms/well-architected-frameworks.md)

**Stage 5 — Practice**

- [Distributed cache](./practice/design-exercises/distributed-cache.md) and
  [job scheduler](./practice/design-exercises/job-scheduler.md) exercises, using the
  [design method](./learn/system-design/design-method.mdx)
- [Multi-account landing zone](./practice/design-exercises/multi-account-landing-zone.md) and
  [zero-trust enterprise](./practice/design-exercises/zero-trust-enterprise.md) exercises; the other
  [cloud and enterprise platform exercises](./practice/design-exercises/cloud-and-enterprise-platform-exercises.md)
  are guided exercises with worked numbers and a grading rubric
- Case studies [08](./case-studies/multi-account-landing-zone-and-hub-and-spoke-network.md),
  [09](./case-studies/hybrid-migration-with-private-connectivity.md),
  [10](./case-studies/multi-region-disaster-recovery.md),
  [11](./case-studies/enterprise-kubernetes-platform-with-gitops.md), and
  [15](./case-studies/zero-trust-application-architecture.md), and the
  [multi-region disaster recovery](./practice/design-exercises/multi-region-disaster-recovery.md) exercise
- Application platforms: case studies
  [02](./case-studies/monolith-to-modular-monolith-and-microservices.md) (modernizing a
  monolith), [03](./case-studies/multi-tenant-saas-platform-with-tenant-isolation.md)
  (multi-tenant SaaS), [04](./case-studies/e-commerce-with-flash-sale-traffic.md)
  (flash sales), [05](./case-studies/payment-and-order-saga-with-idempotency.md)
  (payment saga), [06](./case-studies/real-time-notification-and-event-platform.md)
  (notifications), [07](./case-studies/centralized-logging-and-security-monitoring.md)
  (logging and security monitoring), and [14](./case-studies/enterprise-api-platform.md)
  (API platform)
- Industry context: the [industry architectures](./learn/enterprise-and-industry/industries.md) pages show how
  the same building blocks change under e-commerce, banking, healthcare, media, IoT, logistics, and
  enterprise constraints
- Emerging and cross-cutting: [edge and distributed cloud](./learn/enterprise-and-industry/edge-and-distributed-cloud.md),
  [real-time systems](./learn/enterprise-and-industry/real-time-systems.md),
  [search architecture](./learn/enterprise-and-industry/search-architecture.md),
  [privacy-preserving computing](./learn/enterprise-and-industry/privacy-preserving-computing.md),
  [cyber resilience](./learn/enterprise-and-industry/cyber-resilience.md), and
  [blockchain and Web3](./learn/enterprise-and-industry/blockchain-and-web3.md), with
  [scaling and optimization techniques](./learn/reliability-and-operations/scaling-techniques.md)
  for the performance work every design ends with
- Data: case studies [12](./case-studies/data-lakehouse-with-batch-and-streaming-ingestion.md)
  and [13](./case-studies/real-time-fraud-detection-pipeline.md), and the
  [data lake](./practice/design-exercises/data-lake.md), [CDC pipeline](./practice/design-exercises/cdc-pipeline.md),
  and [real-time analytics](./practice/design-exercises/real-time-analytics.md) exercises

## AI architecture path

For engineers who need to design AI systems responsibly. Assumes the accelerated path's Stage 1.

1. [AI, ML, and learning paradigms](./learn/ai-and-machine-learning/learning-paradigms.md) →
   [Math for machine learning](./learn/ai-and-machine-learning/math-for-machine-learning.md) →
   [Classical machine learning](./learn/ai-and-machine-learning/classical-machine-learning.md) (including evaluation) →
   [Neural networks and deep learning](./learn/ai-and-machine-learning/deep-learning.md)
2. [ML lifecycle](./learn/ai-and-machine-learning/ml-lifecycle.md) → [MLOps](./learn/ai-and-machine-learning/mlops.md) →
   [ML infrastructure](./learn/ai-and-machine-learning/ml-infrastructure.md), then the
   [recommendation engine](./practice/design-exercises/recommendation-engine.md) exercise
3. [LLM fundamentals](./learn/generative-ai/llm-fundamentals.md) →
   [LLM architecture decisions](./learn/generative-ai/llm-architecture-decisions.md) →
   [Prompt and context engineering](./learn/generative-ai/prompt-and-context-engineering.md)
4. [RAG fundamentals](./learn/generative-ai/rag-fundamentals.md) (with [Lab 17](./practice/labs/lab-17-basic-rag-pipeline.md)) →
   [Ingestion and chunking](./learn/generative-ai/document-ingestion-and-chunking.md) (with [Lab 19](./practice/labs/lab-19-chunking-and-similarity.md)) →
   [Embeddings and vector indexes](./learn/generative-ai/embeddings-and-vector-indexes.md) →
   [Retrieval and reranking](./learn/generative-ai/retrieval-and-reranking.md) (with [Lab 18](./practice/labs/lab-18-keyword-vector-and-hybrid-retrieval.md)) →
   [Advanced RAG](./learn/generative-ai/advanced-rag-patterns.md) →
   [RAG platform components](./learn/generative-ai/rag-platform-components.md) (with [Lab 20](./practice/labs/lab-20-citations-and-access-filters.md))
5. [Agent fundamentals](./learn/generative-ai/agent-fundamentals.md) →
   [Components and runtime](./learn/generative-ai/agent-components-and-runtime.md) →
   [Patterns](./learn/generative-ai/agent-and-multi-agent-patterns.md) →
   [Memory](./learn/generative-ai/agent-memory.md) (with [Lab 23](./practice/labs/lab-23-agent-traces-tokens-and-cost.md)) →
   [Tools and actions](./learn/generative-ai/tools-and-actions.md) (with [Lab 21](./practice/labs/lab-21-tool-calling-agent.md) and [Lab 22](./practice/labs/lab-22-human-approval-for-agent-actions.md)) →
   [MCP and A2A](./learn/generative-ai/mcp-and-a2a-protocols.md) →
   [Long-running agents](./learn/generative-ai/advanced-and-long-running-agents.md)
6. [GPU infrastructure and distributed training](./learn/generative-ai/gpus-and-distributed-training.md) →
   [Model serving and inference](./learn/generative-ai/model-serving.md) →
   [Serving technologies compared](./learn/generative-ai/serving-technologies.md) →
   [AI platform and LLMOps](./learn/generative-ai/ai-platform-and-llmops.md)
7. [AI evaluation](./learn/generative-ai/ai-evaluation.md) (with [Lab 25](./practice/labs/lab-25-versioned-evaluation-dataset.md)) →
   [AI observability](./learn/generative-ai/ai-observability.md) →
   [AI safety and security](./learn/generative-ai/ai-safety-and-security.md) (with [Lab 24](./practice/labs/lab-24-prompt-injection-defenses.md)) →
   [NIST AI RMF and OWASP GenAI guidance](./learn/generative-ai/ai-risk-frameworks.md) →
   [Advanced AI architectures](./learn/enterprise-and-industry/advanced-ai-architectures.md)
8. Design exercises: [enterprise RAG](./practice/design-exercises/enterprise-rag.md) and
   [MCP server platform](./practice/design-exercises/mcp-server-platform.md),
   [AI gateway](./practice/design-exercises/ai-gateway.md), and
   [GPU inference cluster](./practice/design-exercises/gpu-inference-cluster.md), with the
   [AI platform exercises](./practice/design-exercises/ai-platform-exercises.md) collection; case studies
   [16](./case-studies/enterprise-document-rag-with-access-control.md),
   [17](./case-studies/customer-support-assistant-with-human-handoff.md),
   [18](./case-studies/multi-model-ai-gateway.md),
   [19](./case-studies/secure-mcp-server-for-enterprise-tools.md),
   [20](./case-studies/cloud-operations-agent-with-least-privilege.md),
   [21](./case-studies/multi-agent-research-workflow.md),
   [22](./case-studies/model-serving-platform-on-kubernetes.md),
   [23](./case-studies/llm-evaluation-and-observability-platform.md),
   [24](./case-studies/multimodal-knowledge-assistant.md), and
   [25](./case-studies/production-ai-platform-with-governance.md)

The
sections, with their topic lists:
[AI and ML foundations](./learn/ai-and-machine-learning/index.md),
[Generative AI and LLMs](./learn/generative-ai/llms.md),
[RAG and vector search](./learn/generative-ai/rag.md),
[Agentic AI](./learn/generative-ai/agents.md),
[AI infrastructure and LLMOps](./learn/generative-ai/ai-platforms.md),
[AI evaluation, security, and governance](./learn/generative-ai/ai-evaluation-and-safety.md).

## How the paths map to the design method

Every path ends in the twelve-step [design method](./learn/system-design/design-method.mdx). The
Stage 1 pages cover steps 1-3 (understand the problem, gather requirements, estimate load) and the
communication skill (C4) you need for every later step.

## Visual overview

**Figure 1 — The three paths share a common first stage and converge on practice.**

```mermaid title="The three paths share a common first stage and converge on practice"
flowchart TB
    S1[Stage 1: Think like an architect<br/>10 pages and a quiz, available now]
    S1 --> B[Beginner path<br/>Foundations → Core architecture]
    S1 --> A[Accelerated path<br/>Distributed systems → Data → Enterprise → Operations]
    S1 --> AI[AI path<br/>ML → LLMs → RAG → Agents → Serving → Governance]
    B --> P[Practice: design exercises and case studies]
    A --> P
    AI --> P
```

Read it top to bottom: everyone starts with the same first stage, branches by background, and ends by
designing systems and defending the decisions.
