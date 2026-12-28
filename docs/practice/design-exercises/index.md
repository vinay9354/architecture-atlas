---
title: "System design exercises and the design method"
description: "Reading about architecture is not the same as doing it: the twelve-step design method and graded design exercises with reference solutions and rubrics."
---

Reading about architecture is not the same as doing it. This section holds the twelve-step design
method used throughout the repository and a graded set of exercises: from a URL shortener and a rate
limiter, through data lakes and fraud detection, to landing zones, multi-tenant SaaS, enterprise RAG,
MCP server platforms, and GPU inference clusters. Each exercise states scale, asks for decisions, and
provides a reference solution with alternatives.

## What you will learn here

- Apply the twelve-step design method to any problem statement
- Estimate capacity, choose storage and messaging, and defend the choices
- Produce context, container, and deployment diagrams for a design
- For AI systems, decide model hosting, RAG versus fine-tuning, autonomy, and guardrails

**Prerequisites:** The core learning path in [Start here](../../paths.md).

## Lessons

- [Application design exercises](./application-design-exercises.md): ten end-user application design exercises, from a URL shortener to video streaming: brief, scale, dominating decisions, worked numbers, a strong answer, and a grading rubric.
- [Infrastructure component exercises](./infrastructure-component-exercises.md): ten design exercises for the building blocks other systems stand on, from caches and locks to gateways and multi-region, with worked numbers, strong answers, and a grading rubric.
- [Data platform exercises](./data-platform-exercises.md): ten design exercises for data platforms: data lake, warehouse, real-time analytics, log aggregation, ingestion, CDC, fraud detection, recommendations, search, and big-data processing.
- [Cloud and enterprise platform exercises](./cloud-and-enterprise-platform-exercises.md): thirteen design exercises for the platforms an enterprise runs on: landing zones, logging, DR, hybrid networks, Kubernetes, SaaS tenancy, identity, secrets, migration, monitoring, payments, CI/CD, zero trust.
- [AI platform exercises](./ai-platform-exercises.md): eighteen design exercises for AI systems: RAG and assistants, agents, MCP and gateway platforms, evaluation, model hosting, GPU inference, multi-model AI, and AI observability.
- [The architecture design method](../../learn/system-design/design-method.md): a twelve-step method that turns a problem statement into a defensible architecture, plus the extra decisions AI systems need, time budgets per step, and a copyable checklist.
