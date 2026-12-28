---
title: "Performance engineering and scalability"
description: "Performance is measured, not assumed: latency and throughput fundamentals, Little's Law, scaling techniques, and capacity estimation."
---

Performance is measured, not assumed. This section teaches latency and throughput fundamentals
(percentiles, tail latency, Little's Law), the techniques that remove bottlenecks, and the capacity
planning method that turns a user count into request rates, storage, bandwidth, and instance counts
with the arithmetic shown.

## What you will learn here

- Read P50/P95/P99 and explain why averages hide problems
- Apply Little's Law and bottleneck analysis to size a system
- Pick scaling and optimization techniques with their costs
- Run load, stress, spike, and soak tests and interpret the results

**Prerequisites:** [Architecture fundamentals](../architecture-practice/index.md).

## Lessons

- [Performance fundamentals and Little's Law](./performance-fundamentals.md): latency, throughput, concurrency, utilization, and percentiles: the vocabulary and the three or four relationships that explain most performance behavior in production systems.
- [Scaling and optimization techniques](./scaling-techniques.md): common scaling and optimization techniques, each with when it helps, what it costs, and how to measure it, applied one at a time to AtlasMart order tracking at its design peak.
- [How to estimate load, throughput, storage, and capacity](../system-design/capacity-estimation.mdx): a repeatable back-of-the-envelope method that turns users and behavior into requests per second, storage, bandwidth, and instance counts, checked with Little's Law.
