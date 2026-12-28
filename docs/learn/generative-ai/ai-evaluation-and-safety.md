---
title: "AI evaluation, observability, security, safety, and governance"
description: "AI systems need evidence that they work and controls that keep them safe: evaluation, observability, safety and security testing, and governance frameworks such as the NIST AI RMF."
---

AI systems need evidence that they work and controls that keep them safe. This section covers
evaluation (offline/online, golden datasets, RAG and agent metrics), observability (tokens, latency,
traces, cost, quality dashboards), AI security and safety (prompt injection, jailbreaks, poisoning,
excessive agency, tool abuse, supply chain), and governance against current NIST AI RMF and OWASP
guidance, with versions and dates recorded.

## What you will learn here

- Build an evaluation pipeline with golden sets, regression gates, and human review
- Trace and cost an LLM or agent request end to end
- Threat-model an AI application and apply layered defenses
- Map controls to NIST AI RMF and OWASP LLM/GenAI guidance

**Prerequisites:** [Security architecture](../networking-and-security/security.md) and [Agentic AI](./agents.md).

## Lessons

- [AI evaluation](./ai-evaluation.md): how to measure LLM, RAG, and agent quality: golden datasets, offline and online evaluation, text, RAG, and agent metrics, LLM-as-a-judge, regression gates, and honest statistics on small sets.
- [AI observability](./ai-observability.md): observing LLM, RAG, and agent systems: GenAI traces, token and cost attribution, time to first token, context use, retrieval and agent traces, quality signals, AI SLOs, and private prompt logging.
- [AI safety and security](./ai-safety-and-security.md): threat-model LLM and agent applications and defend them in layers: prompt injection, data leakage, poisoning, excessive agency, output handling, supply chain, privacy attacks, and responsible AI.
- [NIST AI RMF and OWASP GenAI guidance](./ai-risk-frameworks.md): how to use the NIST AI RMF, its Generative AI Profile, and the OWASP Top 10 for LLM Applications 2026 in architecture work: risk registers, design reviews, and control maps, with versions recorded.
