---
title: "Distributed systems"
description: "Any system that spans more than one machine is a distributed system, and distributed systems fail in partial, surprising ways. Time, consistency, transactions, and resilience."
---

Any system that spans more than one machine is a distributed system, and distributed systems fail in
ways single machines never do: partial failure, network partitions, clocks that disagree, messages
delivered twice or not at all. This section teaches the theory that explains those failures and the
mechanisms that contain them.

The sequence matters. Consistency models and the CAP/PACELC trade-offs come first because every later
pattern (sagas, retries, leader election, replication) is a response to them.

## What you will learn here

- Explain partial failure, partitions, and why distributed time is hard
- Place a system on the consistency spectrum and justify the choice
- Design transactions across services with sagas, outboxes, and idempotent consumers
- Use timeouts, retries, backoff, circuit breakers, and backpressure without creating retry storms
- Scale with sharding, replication, and consistent hashing while managing hot keys

**Prerequisites:** [Networking fundamentals](../networking-and-security/networking.md) and [Software architecture](../software-and-apis/software-architecture.md).

## Lessons

- [Distributed systems fundamentals, time, and coordination](./time-and-coordination.md): why many machines behave differently from one: partial failure, unreliable clocks, logical time, leases and fencing, quorums, consensus, and what a network partition does to a real system.
- [Consistency models, CAP, and PACELC](./consistency-models.md): what a read is allowed to return when data has copies: the consistency models from linearizable to eventual, CAP stated correctly, PACELC, quorums, conflicts, and CRDTs.
- [Transactions, sagas, and delivery guarantees](./transactions-and-sagas.md): how to keep a business operation correct across services: ACID and its limits, two- and three-phase commit, sagas with compensation, the transactional outbox and inbox, and honest exactly-once.
- [Resilience mechanics: timeouts, retries, and backpressure](./timeouts-retries-and-backpressure.md): how timeouts, retries with backoff and jitter, circuit breakers, bulkheads, load shedding, and health checks keep one slow dependency from taking a whole system down.
- [Scaling, partitioning, and replication](./partitioning-and-replication.md): how systems grow past one machine: stateless and stateful scaling, partitioning strategies and keys, rebalancing with consistent and rendezvous hashing, hot keys, and replication topologies.
- [Logical and hybrid clocks](./logical-and-hybrid-clocks.mdx): how to order events when no two clocks agree.
- [Failure detection and membership](./failure-detection-and-membership.mdx): how servers find out who is still there.
- [Network partitions and CAP](./network-partitions-and-cap.mdx): refuse or answer when the network is split.
- [Consensus with Raft](./consensus-with-raft.mdx): how servers agree on one order of changes.
- [Leaderless replication](./leaderless-replication.mdx): quorums, and how copies that missed a write catch up.
- [Write conflicts](./write-conflicts.mdx): what to do when two places change the same thing.
