---
title: System design
description: How to turn a vague problem into a design you can defend, the building blocks most systems share, and what changes when a system grows.
---

"Design a service that shortens links." There is no single right answer, but there are good and bad ways to reach one.
This area teaches a way of working, and the parts that most designs are made of.

**Start with the method.** [The design method](./design-method.mdx) takes you from the problem to a design, and
[capacity estimation](./capacity-estimation.mdx) tells you how big it has to be. [Failure
analysis](./failure-analysis.mdx) finds the weak points, and [presenting a design](./presenting-a-design.mdx) helps you
compare options and explain your choice, also in an interview. Once people can try a change, [test whether it actually helped](./trustworthy-experiments.mdx).

**Then learn the building blocks**, in any order. Each lesson covers one part, such as a
[load balancer](./load-balancing.mdx), a [queue](./queues-and-logs.mdx) or a [search index](./search-index.mdx): what it
does, when to use it, and how it fails.

**Last, see what growth does.** [Growing a design](./growing-a-design.mdx) follows one service from 1,000 to 100 million
users. The lessons after it explain each step, from [partitioning](./partitioning-and-hot-partitions.mdx) and
[moving a partition while people use it](./moving-a-live-partition.mdx) to [several regions](./multi-region-reads-and-writes.mdx).

Two areas go deeper: [distributed systems](../distributed-systems/index.md) and [data](../data/index.md).

## Practice

Take a [design exercise](../../practice/design-exercises/index.md), work on it for 45 minutes, and only then read the
answer. The [case studies](../../case-studies/index.md) show complete designs.
