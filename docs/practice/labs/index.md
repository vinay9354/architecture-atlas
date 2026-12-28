---
title: "Hands-on labs"
description: "Local, free experiments that turn architecture theory into measurements and working code."
---

Labs are small experiments you can finish in under an hour on your own machine. They favor free,
local, containerized, or simulated tools. Any lab that needs a cloud account, GPU, paid service, or
API key says so before you start and includes cleanup steps and cost safeguards.

Labs never ask you to expose credentials, grant broad cloud permissions, run destructive commands, or
upload private data. Code lives under `labs/` in the repository and solutions under `labs/solutions/`.

## All labs

| # | Lab | Requirements |
|---|---|---|
| 01 | [Measure latency and throughput for a simple HTTP service](./lab-01-latency-and-throughput.md) | Local, free |
| 02 | [Add a cache and compare hit/miss behavior](./lab-02-cache-hit-and-miss.md) | Local, free |
| 03 | [Simulate a queue with multiple consumers, retries, and a dead-letter queue](./lab-03-queue-retries-and-dead-letter.md) | Local, free |
| 04 | [Demonstrate idempotency and duplicate message handling](./lab-04-idempotency-and-duplicates.md) | Local, free |
| 05 | [Reproduce a race condition and fix it with synchronization](./lab-05-race-condition.md) | Local, free |
| 06 | [Demonstrate database indexing and query plans](./lab-06-indexing-and-query-plans.md) | Local, free |
| 07 | [Compare SQL and NoSQL access patterns with a concrete workload](./lab-07-sql-vs-nosql-access-patterns.md) | Local, free |
| 08 | [Simulate sharding and consistent hashing](./lab-08-sharding-and-consistent-hashing.md) | Local, free |
| 09 | [Demonstrate eventual consistency and replication lag](./lab-09-replication-lag.md) | Local, free |
| 10 | [Build a small REST API with authentication and request validation](./lab-10-rest-api-auth-and-validation.md) | Local, free |
| 11 | [Add distributed tracing and structured logging to two services](./lab-11-tracing-and-structured-logging.md) | Local, free |
| 12 | [Deploy a small application to local Kubernetes](./lab-12-local-kubernetes-deployment.md) | Local, free (Docker and kind) |
| 13 | [Implement a GitOps deployment locally](./lab-13-gitops-reconciliation.md) | Local, free (Git) |
| 14 | [Demonstrate network segmentation with containers or a local lab](./lab-14-network-segmentation.md) | Local, free |
| 15 | [Create an infrastructure module and run static checks](./lab-15-infrastructure-module-and-static-checks.md) | Local, free (Terraform or OpenTofu) |
| 16 | [Build a simple event-driven workflow](./lab-16-event-driven-workflow.md) | Local, free |
| 17 | [Implement a basic RAG pipeline using local documents and a local or optional embedding/model endpoint](./lab-17-basic-rag-pipeline.md) | Local, free |
| 18 | [Compare keyword, vector, and hybrid retrieval on a small dataset](./lab-18-keyword-vector-and-hybrid-retrieval.md) | Local, free |
| 19 | [Visualize chunking and embedding similarity](./lab-19-chunking-and-similarity.md) | Local, free |
| 20 | [Add source citations and access filters to a RAG demo](./lab-20-citations-and-access-filters.md) | Local, free |
| 21 | [Create a tool-calling agent with read-only, simulated tools](./lab-21-tool-calling-agent.md) | Local, free |
| 22 | [Add human approval before an agent performs a simulated write action](./lab-22-human-approval-for-agent-actions.md) | Local, free |
| 23 | [Record agent traces, token use, latency, and estimated cost](./lab-23-agent-traces-tokens-and-cost.md) | Local, free |
| 24 | [Test prompt injection and demonstrate layered defenses in a safe toy application](./lab-24-prompt-injection-defenses.md) | Local, free |
| 25 | [Compare model outputs using a small, versioned evaluation dataset](./lab-25-versioned-evaluation-dataset.md) | Local, free |

## Mini-exercises already available

The first topic pages each include a small practical exercise you can do now:

- [Functional vs non-functional requirements](../../learn/architecture-practice/requirements.md#hands-on-lab-rewrite-vague-requirements) — rewrite vague requirements into testable ones.
- [Quality attributes and trade-offs](../../learn/architecture-practice/quality-attributes-and-trade-offs.md#hands-on-lab-a-trade-off-matrix-for-a-real-decision) — build a trade-off matrix for a real decision.
- [The C4 model](../../learn/architecture-practice/c4-model.md#hands-on-lab-draw-your-system) — draw context and container diagrams for a system you know.
- [Estimating load, throughput, storage, and capacity](../../learn/system-design/capacity-estimation.md#hands-on-lab-size-a-system-in-a-spreadsheet) — size a system with a spreadsheet and check it with Little's Law.
