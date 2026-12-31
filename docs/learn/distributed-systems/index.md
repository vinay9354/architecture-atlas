---
title: Distributed systems
description: What changes when a system runs on more than one machine, from lost messages and unreliable clocks to agreement, transactions and copies of data.
---

As soon as a system runs on two machines, one of them can fail while the other keeps working. Messages get lost, arrive
twice or arrive late, and no two clocks agree. These lessons explain what can go wrong, and the ideas that keep a system
correct anyway.

Read the first group in order. After that, choose what you need. You should know [how one computer calls
another](../networking-and-security/opening-a-web-page.mdx).

## Understand the problem, then agree

- [What makes a distributed system different](./time-and-coordination.mdx): why a program on several machines can fail halfway, why no answer is not the same as "no", and which tool solves which part of the problem.
- [Network partitions and CAP](./network-partitions-and-cap.mdx): what a system can still promise when its servers cannot reach each other, why you must choose between errors and conflicts, and what CAP and PACELC really say.
- [Consistency models](./consistency-models.mdx): what a reader may see when data has several copies, from "always the newest value" to "sooner or later", and how to choose the weakest promise that is still correct.
- [Failure detection and membership](./failure-detection-and-membership.mdx): how servers decide that another server is gone when silence proves nothing, how to choose a timeout, and how gossip keeps a list of members up to date.
- [Logical and hybrid clocks](./logical-and-hybrid-clocks.mdx): why the time of day cannot order events on different servers, and how Lamport clocks, vector clocks and hybrid logical clocks do it with simple counters.
- [Consensus with Raft](./consensus-with-raft.mdx): how a group of servers agrees on one order of changes, keeps working when some of them fail, and never loses a confirmed write.

## Do an operation once, across several services

- [Idempotency and delivery guarantees](./idempotency-and-delivery.mdx): how to make a repeated request or message harmless, where to store the key that recognizes a repeat, and what "exactly once" can honestly mean.
- [Transactions across services](./transactions-and-sagas.mdx): what to do when one business step touches several databases, why asking everyone to commit together can block them all, and how a saga cleans up after itself.
- [Outbox and inbox](./outbox-and-inbox.mdx): how a service saves a change and tells others about it without losing or inventing messages, using one extra table on each side.
- [Workflows that survive a crash](./workflows-that-survive-a-crash.mdx): what a restarted worker may take from its records, what it must ask again, and how to avoid paying twice when an answer gets lost.

## Survive a slow or broken neighbor

- [Timeouts and retries](./timeouts-retries-and-backpressure.mdx): how long to wait for another service, when to ask again, and how to keep friendly retries from turning a short problem into a long outage.
- [Circuit breakers and bulkheads](./circuit-breakers-and-bulkheads.mdx): how to keep one slow service from taking down everything that calls it, by stopping calls for a while, limiting what each one may use, and having a second-best answer.

## Spread and copy data

- [Choosing how to scale](./partitioning-and-replication.mdx): how to find out what is really full, which of five ways of scaling removes that limit, and how to decide with numbers whether you need to split your data at all.
- [Leaderless replication](./leaderless-replication.mdx): how a store without a leader stays correct enough with quorums, how it repairs copies that missed a write, and what a quorum does not promise.
- [Write conflicts](./write-conflicts.mdx): what happens when two places change the same record at once, worked through step by step, and five ways to settle it, from avoiding conflicts to CRDTs.
