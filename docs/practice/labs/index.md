---
title: "Hands-on labs"
description: "Local, free experiments that turn architecture theory into measurements and working code."
---

A lab is a small experiment on your own computer, usually finished in about an hour. All of them are free, and none needs a cloud account, a GPU
or an API key. Most need only Python. The table names the few that need more.

The code is in `labs/local/` in the repository, and the solutions with real output are in `labs/solutions/`.

## All labs

| # | Lab | What you need | Minutes |
|---|---|---|---|
| 01 | [Measure latency and throughput for a simple HTTP service](./lab-01-latency-and-throughput.md) | Python | 45 to 60 |
| 02 | [Add a cache and compare hit/miss behavior](./lab-02-cache-hit-and-miss.md) | Python | 45 to 60 |
| 03 | [Simulate a queue with multiple consumers, retries, and a dead-letter queue](./lab-03-queue-retries-and-dead-letter.md) | Python | 45 to 60 |
| 04 | [Demonstrate idempotency and duplicate message handling](./lab-04-idempotency-and-duplicates.md) | Python | 45 to 60 |
| 05 | [Reproduce a race condition and fix it with synchronization](./lab-05-race-condition.md) | Python | 45 to 60 |
| 06 | [Database indexing and query plans](./lab-06-indexing-and-query-plans.md) | Python | 45 to 60 |
| 07 | [SQL and NoSQL access patterns on one workload](./lab-07-sql-vs-nosql-access-patterns.md) | Python | 60 to 75 |
| 08 | [Sharding and consistent hashing](./lab-08-sharding-and-consistent-hashing.md) | Python | 45 to 60 |
| 09 | [Eventual consistency and replication lag](./lab-09-replication-lag.md) | Python | 45 to 60 |
| 10 | [Build a small REST API with authentication and request validation](./lab-10-rest-api-auth-and-validation.md) | Python | 60 to 90 |
| 11 | [Distributed tracing and structured logging across two services](./lab-11-tracing-and-structured-logging.md) | Python | 60 to 75 |
| 12 | [Deploy a small application to local Kubernetes](./lab-12-local-kubernetes-deployment.md) | Python, Docker, kind, kubectl | 60 to 90 |
| 13 | [GitOps reconciliation with a local Git repository](./lab-13-gitops-reconciliation.md) | Python with PyYAML, Git | 60 to 75 |
| 14 | [Network segmentation with security groups and network ACLs](./lab-14-network-segmentation.md) | Python | 45 to 60 |
| 15 | [Create an infrastructure module and run static checks](./lab-15-infrastructure-module-and-static-checks.md) | Terraform or OpenTofu | 60 to 75 |
| 16 | [Build a simple event-driven workflow](./lab-16-event-driven-workflow.md) | Python | 60 to 75 |
| 17 | [Implement a basic RAG pipeline using local documents](./lab-17-basic-rag-pipeline.md) | Python | 60 to 75 |
| 18 | [Compare keyword, vector, and hybrid retrieval](./lab-18-keyword-vector-and-hybrid-retrieval.md) | Python | 45 to 60 |
| 19 | [Visualize chunking and embedding similarity](./lab-19-chunking-and-similarity.md) | Python | 45 to 60 |
| 20 | [Add source citations and access filters to a RAG demo](./lab-20-citations-and-access-filters.md) | Python | 60 to 75 |
| 21 | [Create a tool-calling agent with read-only, simulated tools](./lab-21-tool-calling-agent.md) | Python | 60 to 75 |
| 22 | [Add human approval before an agent performs a simulated write action](./lab-22-human-approval-for-agent-actions.md) | Python | 60 to 75 |
| 23 | [Record agent traces, token use, latency, and estimated cost](./lab-23-agent-traces-tokens-and-cost.md) | Python | 60 to 75 |
| 24 | [Test prompt injection and demonstrate layered defenses in a safe toy application](./lab-24-prompt-injection-defenses.md) | Python | 60 to 75 |
| 25 | [Compare model outputs using a small, versioned evaluation dataset](./lab-25-versioned-evaluation-dataset.md) | Python | 60 to 75 |
| 26 | [Move a live partition without losing a confirmed write](./lab-26-partition-cutover.md) | Python | 45 to 60 |

## Exercises inside lessons

These lessons end with a task for pen and paper, or a spreadsheet. The possible answer is hidden below each one.

- [Requirements](../../learn/architecture-practice/requirements.mdx#your-turn): rewrite vague sentences so that somebody could test them.
- [Quality attributes and trade-offs](../../learn/architecture-practice/quality-attributes-and-trade-offs.mdx#your-turn): decide how a hospital should copy its data to a second building, and name the price.
- [Draw a system with the C4 model](../../learn/architecture-practice/c4-model.mdx#your-turn): turn a description of an expenses system into two diagrams.
- [Capacity estimation](../../learn/system-design/capacity-estimation.mdx#your-turn): estimate writes, reads and storage for a service that shortens links.
- [Test an architecture with scenarios](../../learn/architecture-practice/evaluating-an-architecture.mdx#your-turn): walk two new scenarios through the decisions of an exam system.
- [Record and review decisions](../../learn/architecture-practice/decisions-and-governance.mdx#your-turn): write the record of a decision you know, in 20 minutes.
- [Working with an error budget](../../learn/architecture-practice/error-budgets.mdx#your-turn): turn "99.9% available" into a better target.
