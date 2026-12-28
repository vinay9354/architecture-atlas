---
title: "Interactive visualizations"
description: "Small, tested, in-browser models for ideas that are easier to understand by changing a number and watching the result."
---

Some architecture ideas only click when you change an input and watch the effect: fan-out turning a
rare slow call into a common slow request, a small cache absorbing most of the reads, a read landing
on a replica that has not caught up yet. Each visualization here is a small model of one such idea,
built to support specific topic pages.

All of them follow the same rules:

- **Simulated data only.** Defaults come from the AtlasMart examples on the linked pages and are
  labelled as assumptions.
- **Nothing leaves your browser.** No accounts, no network calls, no storage, no tracking.
- **Keyboard and screen-reader friendly.** Native controls with labels; results are announced; colour
  never carries meaning on its own; nothing moves unless you ask.
- **Works without JavaScript.** Every page has a static worked example computed from the defaults,
  the formulas, and a list of what the model simplifies.
- **Tested numbers.** Each model's calculations are checked by automated tests.

| Visualization | Question it answers | Supports |
|---|---|---|
| [Latency budget calculator](./latency-budget-calculator.mdx) | Will this request path meet its latency target, and what does fan-out do to the tail? | [Performance fundamentals](../learn/reliability-and-operations/performance-fundamentals.md), [timeouts and retries](../learn/distributed-systems/timeouts-retries-and-backpressure.md) |
| [Cache hit/miss explorer](./cache-hit-miss-explorer.mdx) | How do key skew, cache size, and TTL change hit ratio, latency, and database load? | [Caching architecture](../learn/data/caching.md) |
| [Consistency timeline](./consistency-timeline.mdx) | Which reads see the latest write, and what happens in a partition? | [Consistency models, CAP, and PACELC](../learn/distributed-systems/consistency-models.md) |
| [RAG pipeline explorer](./rag-pipeline-explorer.mdx) | How do chunking and retrieval settings change the context that reaches the model? | [RAG fundamentals](../learn/generative-ai/rag-fundamentals.md), [chunking](../learn/generative-ai/document-ingestion-and-chunking.md) |
| [Agent trace viewer](./agent-trace-viewer.mdx) | What actually happened inside an agent run, and where did the time, tokens, and cost go? | [Agent components and runtime](../learn/generative-ai/agent-components-and-runtime.md), [AI observability](../learn/generative-ai/ai-observability.md) |
| [Raft simulator](../learn/distributed-systems/consensus-with-raft.mdx) | Can a cluster still accept writes after a failure? | [Consensus with Raft](../learn/distributed-systems/consensus-with-raft.mdx) |

Each is a model, not a benchmark: use it to build intuition, then measure your own system. The
[labs](../practice/labs/index.md) do the measuring.
