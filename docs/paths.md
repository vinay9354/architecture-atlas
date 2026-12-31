---
title: Learning paths
description: Five routes through the lessons, for beginners, software engineers, cloud engineers, future AI architects and people with an interview soon.
---

A path is a selection in a sensible order. You do not have to read everything: skip a lesson if you can already do what its first lines promise.

| If you are … | Take |
| --- | --- |
| new to all of this | [Beginner to solutions architect](#beginner-to-solutions-architect) |
| a software engineer | [Software engineer to system designer](#software-engineer-to-system-designer) |
| a cloud or DevOps engineer | [Cloud or DevOps engineer to architect](#cloud-or-devops-engineer-to-architect) |
| going to build AI systems | [AI architect](#ai-architect) |
| preparing for an interview | [System design interview](#system-design-interview) |

Do the labs and quizzes where they stand in the list. They show you what you only think you understood.

## Beginner to solutions architect

You have used computers and perhaps written some code, but you have never designed a system. Start here, and take the stages in order. The quizzes cover more than one path. At each checkpoint, do the numbered questions listed here; you do not need a score on the whole quiz to continue.

**1. How a computer and a network work.** You can follow a request from the browser to a disk and back.

- [How a computer runs your program](./learn/foundations/computers-and-operating-systems.mdx)
- [Processes, threads and waiting](./learn/foundations/processes-and-threads.mdx)
- [How cost grows with your data](./learn/foundations/data-structures-and-algorithms.mdx)
- [What happens when you open a web page](./learn/networking-and-security/opening-a-web-page.mdx)
- [IP addresses, subnets and routes](./learn/networking-and-security/ip-routing-and-dns.mdx)
- [How TCP works](./learn/networking-and-security/how-tcp-works.mdx)
- [Choosing a protocol](./learn/networking-and-security/protocols.mdx)
- [Relational databases: tables, keys and joins](./learn/data/relational-databases.mdx)
- [Lab 01: Measure latency and throughput for a simple HTTP service](./practice/labs/lab-01-latency-and-throughput.md)
- [Foundations checkpoint](./practice/quizzes/foundations.md): questions **1, 4, 5 and 6** on threads, saving to disk, requests in flight and the cost of scanning a list. Leave the other questions for stage 3.

**2. Think like an architect.** You turn a vague wish into requirements, and you can explain a decision.

- [What does a solutions architect do?](./learn/architecture-practice/the-solutions-architect-role.mdx)
- [Stakeholders and success metrics](./learn/architecture-practice/stakeholders-and-success-metrics.mdx)
- [Requirements](./learn/architecture-practice/requirements.mdx)
- [Quality attributes and trade-offs](./learn/architecture-practice/quality-attributes-and-trade-offs.mdx)
- [Constraints, risks and scope](./learn/architecture-practice/constraints-risks-and-scope.mdx)
- [Draw a system with the C4 model](./learn/architecture-practice/c4-model.mdx)
- [Record and review decisions](./learn/architecture-practice/decisions-and-governance.mdx)
- [Architecture checkpoint](./practice/quizzes/architecture-fundamentals.md): questions **1, 2, 4, 5, 8, 9 and 10** on requirements, diagrams, assumptions, measures and decisions. Save the recovery questions for stage 4.

**3. Build one application well.** You know the parts of a normal web application and when to split it.

- [Architecture styles](./learn/software-and-apis/architecture-styles.mdx)
- [API design](./learn/software-and-apis/api-design.mdx)
- [What to test, and at which level](./learn/foundations/software-testing.mdx)
- [Indexes and query plans](./learn/data/indexes-and-query-plans.mdx)
- [Caching](./learn/data/caching.mdx)
- [What a message broker does](./learn/software-and-apis/message-queues-and-brokers.mdx)
- [Microservices](./learn/software-and-apis/microservices.mdx)
- [Lab 02: Add a cache and compare hit/miss behavior](./practice/labs/lab-02-cache-hit-and-miss.md)
- [Lab 03: Simulate a queue with multiple consumers, retries, and a dead-letter queue](./practice/labs/lab-03-queue-retries-and-dead-letter.md)
- [Application and API checkpoint](./practice/quizzes/application-and-api-architecture.md): questions **2 and 3** on repeating a request and changing a public API.
- Return to the [Foundations quiz](./practice/quizzes/foundations.md) for **8 and 10** on flaky tests and caches. Before **2 and 3**, read [Trees, heaps and graphs](./learn/foundations/trees-heaps-and-graphs.mdx) and [Coupling and cohesion](./learn/foundations/software-design-principles.mdx).
- To finish the Foundations quiz, read [Race conditions, locks and deadlocks](./learn/foundations/programming-paradigms-and-concurrency.mdx) before **7, 9 and 11**, and [Contract tests](./learn/foundations/contract-tests.mdx) before **12**.

**4. Run it safely.** You can say what happens when a part fails, and who can get in.

- [Who does what in the cloud](./learn/cloud-and-platforms/cloud-service-models.mdx)
- [What a container really is](./learn/cloud-and-platforms/containers-and-images.mdx)
- [Delivery pipelines](./learn/cloud-and-platforms/delivery-pipelines.mdx)
- [Service levels and recovery objectives](./learn/architecture-practice/service-levels-and-recovery-objectives.mdx)
- [High availability in numbers](./learn/reliability-and-operations/high-availability.mdx)
- [Backups that can be restored](./learn/reliability-and-operations/backups.mdx)
- [Monitoring and alerting](./learn/reliability-and-operations/monitoring-and-alerting.mdx)
- [Principles of secure design](./learn/networking-and-security/secure-design-principles.mdx)
- [Identity and access management](./learn/networking-and-security/identity-and-access-management.mdx)
- [Threat modeling](./learn/networking-and-security/threat-modeling.mdx)
- [Lab 10: Build a small REST API with authentication and request validation](./practice/labs/lab-10-rest-api-auth-and-validation.md)
- [Cloud checkpoint](./practice/quizzes/cloud-architecture.md): questions **1 and 2** on who operates a service and what switching providers costs. Return to the [architecture quiz](./practice/quizzes/architecture-fundamentals.md) for **3 and 7** on service targets and recovery.

**5. Design whole systems.** You design a system from an empty page and defend the result.

- [The design method](./learn/system-design/design-method.mdx)
- [Capacity estimation](./learn/system-design/capacity-estimation.mdx)
- [Growing a design from 1,000 to 100 million users](./learn/system-design/growing-a-design.mdx)
- [Choosing a data store](./learn/system-design/choosing-a-data-store.mdx)
- [Load balancing](./learn/system-design/load-balancing.mdx)
- [Timeouts and retries](./learn/distributed-systems/timeouts-retries-and-backpressure.mdx)
- [Walk a design through its failures](./learn/system-design/failure-analysis.mdx)
- [What drives a cloud bill](./learn/reliability-and-operations/cloud-cost.mdx)
- [Compare options and explain your design](./learn/system-design/presenting-a-design.mdx)

**6. Show it.** Three designs of your own are a portfolio.

- Exercise: [Exercise: design a URL shortener](./practice/design-exercises/url-shortener.md)
- Exercise: [Exercise: design a rate limiter](./practice/design-exercises/rate-limiter.md)
- Third design: **save a student's answers during an exam**. Assume 12,000 students save once every 30 seconds. Estimate writes per second, draw what happens if a reply is lost, and decide when the screen may say “saved” if one zone fails. Make your own design before comparing it with the three-tier case below.
- Case study: [URL shortener](./case-studies/url-shortener.mdx)
- Case study: [Highly available three-tier web application](./case-studies/highly-available-three-tier-web-application.md)
- Case study: [Payment processing platform](./case-studies/payment-processing-platform.mdx)

## Software engineer to system designer

You write software for a living and want to design systems that many people use at once.

**1. What changes with several machines.** You know which guarantees disappear, and how to get back the ones you need.

- [What makes a distributed system different](./learn/distributed-systems/time-and-coordination.mdx)
- [Choosing how to scale](./learn/distributed-systems/partitioning-and-replication.mdx)
- [Consistency models](./learn/distributed-systems/consistency-models.mdx)
- [Network partitions and CAP](./learn/distributed-systems/network-partitions-and-cap.mdx)
- [Idempotency and delivery guarantees](./learn/distributed-systems/idempotency-and-delivery.mdx)
- [Outbox and inbox](./learn/distributed-systems/outbox-and-inbox.mdx)
- [Transactions across services](./learn/distributed-systems/transactions-and-sagas.mdx)
- [Workflows that survive a crash](./learn/distributed-systems/workflows-that-survive-a-crash.mdx)
- [Consensus with Raft](./learn/distributed-systems/consensus-with-raft.mdx)
- [Lab 04: Demonstrate idempotency and duplicate message handling](./practice/labs/lab-04-idempotency-and-duplicates.md)
- [Lab 09: Eventual consistency and replication lag](./practice/labs/lab-09-replication-lag.md)
- [Quiz: Distributed systems](./practice/quizzes/distributed-systems.md)

**2. Data under load.** You choose a store by its access patterns, not by its name.

- [How databases store data on disk](./learn/data/storage-engines.mdx)
- [Transaction isolation and row versions](./learn/data/isolation-and-mvcc.mdx)
- [Modeling by access pattern](./learn/data/modeling-by-access-pattern.mdx)
- [Choosing a data store](./learn/system-design/choosing-a-data-store.mdx)
- [Partitioning and hot partitions](./learn/system-design/partitioning-and-hot-partitions.mdx)
- [Consistent hashing](./learn/system-design/consistent-hashing.mdx)
- [Moving a partition while people are writing to it](./learn/system-design/moving-a-live-partition.mdx)
- [Cache tiers and hot keys](./learn/system-design/cache-tiers-and-hot-keys.mdx)
- [Lab 08: Sharding and consistent hashing](./practice/labs/lab-08-sharding-and-consistent-hashing.md)
- [Lab 26: Move a live partition without losing a confirmed write](./practice/labs/lab-26-partition-cutover.md)
- [Quiz: Database, storage, and caching architecture](./practice/quizzes/databases-and-storage.md)

**3. The building blocks.** You know what each block does, and what it costs you.

- [The design method](./learn/system-design/design-method.mdx)
- [Load balancing](./learn/system-design/load-balancing.mdx)
- [The front door, reverse proxy and API gateway](./learn/system-design/reverse-proxy-and-api-gateway.mdx)
- [Content delivery network](./learn/system-design/content-delivery-network.mdx)
- [Queues and logs](./learn/system-design/queues-and-logs.mdx)
- [Rate limiting](./learn/system-design/rate-limiting.mdx)
- [Unique IDs](./learn/system-design/unique-ids.mdx)
- [Real-time connections](./learn/system-design/real-time-connections.mdx)
- [How a search index works](./learn/system-design/search-index.mdx)
- [Locks and leases](./learn/system-design/locks-and-leases.mdx)

**4. Growth and failure.** Your design survives a bad day.

- [Scaling laws and queues](./learn/reliability-and-operations/scaling-laws-and-queues.mdx)
- [Tail latency](./learn/reliability-and-operations/tail-latency.mdx)
- [Load shedding and backpressure](./learn/system-design/load-shedding-and-backpressure.mdx)
- [Circuit breakers and bulkheads](./learn/distributed-systems/circuit-breakers-and-bulkheads.mdx)
- [Cell-based architecture](./learn/system-design/cell-based-architecture.mdx)
- [Reads and writes in several regions](./learn/system-design/multi-region-reads-and-writes.mdx)
- [Walk a design through its failures](./learn/system-design/failure-analysis.mdx)
- [Quiz: Performance engineering and scalability](./practice/quizzes/performance-and-scalability.md)

**5. Full designs.** Design each one yourself before you read the solution.

- Exercise: [Exercise: design a URL shortener](./practice/design-exercises/url-shortener.md)
- Exercise: [Exercise: design a distributed cache](./practice/design-exercises/distributed-cache.md)
- Case study: [Distributed cache as a shared service](./case-studies/distributed-cache.mdx)
- Case study: [Chat application](./case-studies/chat-application.mdx)
- Case study: [Social media platform](./case-studies/social-media-platform.mdx)
- Case study: [Video streaming platform](./case-studies/video-streaming-platform.mdx)

## Cloud or DevOps engineer to architect

You run systems already. This path adds the reasons behind them: requirements, structure, money and trade-offs.

**1. From tasks to decisions.** You start from the business problem and write decisions down.

- [What does a solutions architect do?](./learn/architecture-practice/the-solutions-architect-role.mdx)
- [Requirements](./learn/architecture-practice/requirements.mdx)
- [Quality attributes and trade-offs](./learn/architecture-practice/quality-attributes-and-trade-offs.mdx)
- [Record and review decisions](./learn/architecture-practice/decisions-and-governance.mdx)
- [Test an architecture with scenarios](./learn/architecture-practice/evaluating-an-architecture.mdx)
- [Architecture styles](./learn/software-and-apis/architecture-styles.mdx)
- [Finding boundaries with event storming](./learn/software-and-apis/finding-service-boundaries.mdx)

**2. The ground everything stands on.** You plan accounts, networks and access for a whole company.

- [Reading another cloud: AWS, Azure and Google Cloud side by side](./learn/cloud-and-platforms/choosing-cloud-services.mdx)
- [Landing zones: a new account that is safe from the first day](./learn/cloud-and-platforms/landing-zones.mdx)
- [One cloud account is not enough](./learn/cloud-and-platforms/multi-account-strategy.mdx)
- [Planning a cloud network](./learn/networking-and-security/cloud-network-plan.mdx)
- [Connecting many networks](./learn/networking-and-security/connecting-many-networks.mdx)
- [Connecting an office to the cloud](./learn/networking-and-security/hybrid-connectivity.mdx)
- [Zero trust networks](./learn/networking-and-security/zero-trust-networks.mdx)
- [Infrastructure as code](./learn/cloud-and-platforms/infrastructure-as-code.mdx)
- [Lab 14: Network segmentation with security groups and network ACLs](./practice/labs/lab-14-network-segmentation.md)
- [Quiz: Networking and hybrid connectivity](./practice/quizzes/networking.md)

**3. Platforms and delivery.** You make the safe way the easy way for other teams.

- [Kubernetes: pod, deployment, service](./learn/cloud-and-platforms/kubernetes.mdx)
- [How Kubernetes chooses a node](./learn/cloud-and-platforms/kubernetes-scheduling.mdx)
- [Autoscaling, and why it is always late](./learn/cloud-and-platforms/autoscaling.mdx)
- [GitOps](./learn/cloud-and-platforms/gitops.mdx)
- [Rolling, blue-green and canary releases](./learn/cloud-and-platforms/releasing-safely.mdx)
- [Secure delivery](./learn/cloud-and-platforms/secure-delivery.mdx)
- [Platform engineering](./learn/cloud-and-platforms/platform-engineering.mdx)
- [Sharing one Kubernetes cluster](./learn/cloud-and-platforms/sharing-a-cluster.mdx)
- [Lab 13: GitOps reconciliation with a local Git repository](./practice/labs/lab-13-gitops-reconciliation.md)
- [Quiz: DevOps, DevSecOps, CI/CD, IaC, and platform engineering](./practice/quizzes/devops-and-platform-engineering.md)

**4. Reliability and money.** You can put a number on both.

- [Working with an error budget](./learn/architecture-practice/error-budgets.mdx)
- [Chaos experiments and game days](./learn/reliability-and-operations/reliability-engineering.mdx)
- [Failover](./learn/reliability-and-operations/failover.mdx)
- [Disaster recovery](./learn/reliability-and-operations/disaster-recovery.mdx)
- [Telemetry that you can afford](./learn/reliability-and-operations/opentelemetry-and-telemetry-cost.mdx)
- [Learning from incidents](./learn/reliability-and-operations/incident-reviews.mdx)
- [What drives a cloud bill](./learn/reliability-and-operations/cloud-cost.mdx)
- [Who spends what, and is it worth it?](./learn/reliability-and-operations/unit-cost-and-allocation.mdx)
- [Quiz: High availability, reliability, resilience, and DR](./practice/quizzes/reliability-and-disaster-recovery.md)

**5. Full designs.** Two designs in which the platform is the product.

- Exercise: [Exercise: design a multi-account landing zone](./practice/design-exercises/multi-account-landing-zone.md)
- Exercise: [Exercise: multi-region disaster recovery for a retail platform](./practice/design-exercises/multi-region-disaster-recovery.md)
- Case study: [Application in several regions](./case-studies/multi-region-application.mdx)
- Case study: [Enterprise cloud landing zone](./case-studies/multi-account-landing-zone-and-hub-and-spoke-network.mdx)
- Case study: [Internal platform on Kubernetes](./case-studies/enterprise-kubernetes-platform-with-gitops.mdx)

## AI architect

You want to build systems around models. You need some experience with software. The mathematics is explained on the way.

**1. How models learn.** You can tell whether a model is good, and when it stops being good.

- [When a computer should learn from examples](./learn/ai-and-machine-learning/learning-paradigms.mdx)
- [The mathematics behind machine learning](./learn/ai-and-machine-learning/math-for-machine-learning.mdx)
- [Testing a model honestly](./learn/ai-and-machine-learning/testing-a-model.mdx)
- [Precision, recall and the threshold](./learn/ai-and-machine-learning/precision-and-recall.mdx)
- [How neural networks learn](./learn/ai-and-machine-learning/deep-learning.mdx)
- [From a business question to a model in use](./learn/ai-and-machine-learning/ml-lifecycle.mdx)
- [When a model gets worse](./learn/ai-and-machine-learning/model-drift.mdx)
- [Quiz: AI and machine learning foundations](./practice/quizzes/ai-ml-foundations.md)

**2. Language models.** You know what a model does with your text, and what that costs.

- [How a language model works](./learn/generative-ai/llm-fundamentals.mdx)
- [Attention and transformers](./learn/generative-ai/attention-and-transformers.mdx)
- [Prompt and context engineering](./learn/generative-ai/prompt-and-context-engineering.mdx)
- [Choosing a language model and where it runs](./learn/generative-ai/llm-architecture-decisions.mdx)
- [Adapting a model to your task](./learn/generative-ai/adapting-a-model.mdx)
- [What belongs in training data](./learn/generative-ai/what-belongs-in-training-data.mdx)
- [Model serving](./learn/generative-ai/model-serving.mdx)
- [The model gateway](./learn/generative-ai/model-gateway.mdx)
- [Quiz: Generative AI, LLMs, prompt engineering, and context engineering](./practice/quizzes/generative-ai-and-llms.md)

**3. Answers from your own documents.** You build retrieval and measure it apart from the answers.

- [Retrieval-augmented generation (RAG)](./learn/generative-ai/rag-fundamentals.mdx)
- [Ingestion and chunking](./learn/generative-ai/document-ingestion-and-chunking.mdx)
- [Embeddings and vector search](./learn/generative-ai/embeddings-and-vector-indexes.mdx)
- [Retrieval and reranking](./learn/generative-ai/retrieval-and-reranking.mdx)
- [Measuring retrieval](./learn/generative-ai/measuring-retrieval.mdx)
- [Access rights and cost in a RAG system](./learn/generative-ai/rag-platform-components.mdx)
- [Lab 17: Implement a basic RAG pipeline using local documents](./practice/labs/lab-17-basic-rag-pipeline.md)
- [Lab 20: Add source citations and access filters to a RAG demo](./practice/labs/lab-20-citations-and-access-filters.md)
- [Quiz: Retrieval-Augmented Generation and vector search](./practice/quizzes/rag-and-vector-search.md)

**4. Agents.** You decide how much a program may do alone.

- [What an AI agent is](./learn/generative-ai/agent-fundamentals.mdx)
- [Designing tools for an agent](./learn/generative-ai/tools-and-actions.mdx)
- [Identity and approvals for agents](./learn/generative-ai/agent-identity-and-approvals.mdx)
- [The agent runtime](./learn/generative-ai/agent-components-and-runtime.mdx)
- [MCP and A2A](./learn/generative-ai/mcp-and-a2a-protocols.mdx)
- [Securing MCP servers](./learn/generative-ai/mcp-security.mdx)
- [Lab 21: Create a tool-calling agent with read-only, simulated tools](./practice/labs/lab-21-tool-calling-agent.md)
- [Lab 22: Add human approval before an agent performs a simulated write action](./practice/labs/lab-22-human-approval-for-agent-actions.md)
- [Quiz: Agentic AI, multi-agent systems, MCP, and A2A](./practice/quizzes/agentic-ai.md)

**5. Quality, safety and law.** You can show that the system is good enough, and prove it later.

- [AI evaluation](./learn/generative-ai/ai-evaluation.mdx)
- [Can you trust the result of an A/B test?](./learn/system-design/trustworthy-experiments.mdx)
- [Evaluating agents](./learn/generative-ai/evaluating-agents.mdx)
- [AI observability](./learn/generative-ai/ai-observability.mdx)
- [AI safety and security](./learn/generative-ai/ai-safety-and-security.mdx)
- [Managing AI risk](./learn/generative-ai/ai-risk-frameworks.mdx)
- [The EU AI Act for architects](./learn/generative-ai/eu-ai-act.mdx)
- [Lab 25: Compare model outputs using a small, versioned evaluation dataset](./practice/labs/lab-25-versioned-evaluation-dataset.md)
- [Quiz: AI evaluation, observability, security, safety, and governance](./practice/quizzes/ai-security-and-governance.md)

**6. Full designs.** One system for people who ask, one for the models behind it.

- Exercise: [Exercise: design an enterprise RAG knowledge assistant](./practice/design-exercises/enterprise-rag.md)
- Exercise: [Exercise: design a GPU inference cluster](./practice/design-exercises/gpu-inference-cluster.md)
- Case study: [AI developer assistant](./case-studies/ai-developer-assistant.mdx)
- Case study: [Multi-agent platform](./case-studies/multi-agent-research-workflow.mdx)
- Case study: [Enterprise RAG platform](./case-studies/enterprise-document-rag-with-access-control.mdx)
- Case study: [GPU inference platform](./case-studies/model-serving-platform-on-kubernetes.mdx)

## System design interview

You have an interview soon. Practice speaking while you design: reading alone does not help here.

**1. The method.** You always know what to do next.

- [The design method](./learn/system-design/design-method.mdx)
- [Capacity estimation](./learn/system-design/capacity-estimation.mdx)
- [Growing a design from 1,000 to 100 million users](./learn/system-design/growing-a-design.mdx)
- [Walk a design through its failures](./learn/system-design/failure-analysis.mdx)
- [Compare options and explain your design](./learn/system-design/presenting-a-design.mdx)

**2. The blocks that come up again and again.** You can explain each one in two minutes, with its weakness.

- [Load balancing](./learn/system-design/load-balancing.mdx)
- [Choosing a data store](./learn/system-design/choosing-a-data-store.mdx)
- [Choosing how to replicate data](./learn/system-design/choosing-replication.mdx)
- [Consistent hashing](./learn/system-design/consistent-hashing.mdx)
- [Cache tiers and hot keys](./learn/system-design/cache-tiers-and-hot-keys.mdx)
- [Queues and logs](./learn/system-design/queues-and-logs.mdx)
- [Rate limiting](./learn/system-design/rate-limiting.mdx)
- [Unique IDs](./learn/system-design/unique-ids.mdx)
- [Fan-out on write or on read](./learn/system-design/fan-out-on-write-or-read.mdx)
- [Real-time connections](./learn/system-design/real-time-connections.mdx)

**3. Timed designs.** Take 45 minutes, an empty page and a clock. Then compare.

- Exercise: [Exercise: design a URL shortener](./practice/design-exercises/url-shortener.md)
- Exercise: [Exercise: design a rate limiter](./practice/design-exercises/rate-limiter.md)
- Exercise: [Exercise: design a distributed job scheduler](./practice/design-exercises/job-scheduler.md)
- Case study: [Chat application](./case-studies/chat-application.mdx)
- Case study: [Social media platform](./case-studies/social-media-platform.mdx)
- Case study: [Payment processing platform](./case-studies/payment-processing-platform.mdx)
