---
title: "Databases, storage, and caching"
description: "Data outlives applications, so storage decisions are the hardest to reverse: relational internals, NoSQL, advanced database architecture, storage, and caching."
---

Data outlives applications, so storage decisions are the hardest to reverse. This section goes from
relational internals (indexes, query plans, isolation levels, locking) through NoSQL families and their
access-pattern-driven design, to sharding, replication, global databases, block/object/file storage,
and the caching layer that sits in front of all of it.

Every page states the workload under which its advice holds. "NoSQL is faster" is not a sentence you
will find here; "a wide-column store serves this access pattern at this scale because..." is.

## What you will learn here

- Model data relationally and know when to denormalize
- Read a query plan and fix the index, not the query, when that is the right move
- Pick a NoSQL family from the access pattern and design its partition key
- Design replication, failover, backups, and point-in-time recovery
- Choose a caching pattern and defend against stampedes, hot keys, and stale data

**Prerequisites:** [Foundations](../foundations/index.md) (data structures) and [Distributed systems](../distributed-systems/index.md) (consistency).

## Lessons

- [Relational databases and SQL internals](./relational-databases.md): how relational databases organize, index, lock, replicate, and fail over data, and how to design a schema and its indexes from the queries a system actually runs.
- [NoSQL databases](./nosql-databases.md): the NoSQL families compared, the consistency options they expose, and access-pattern-first design with partition keys, sort keys, denormalization, secondary indexes, and hot-partition control.
- [Advanced database architecture](./advanced-databases.md): partitioning, sharding, federation, replication, global and distributed SQL databases, CDC from the transaction log, connection management, backup and PITR, and data lifecycle at the database level.
- [Storage architecture](./storage.md): block, file, and object storage, and the snapshots, replication, tiering, lifecycle, versioning, WORM locks, and gateways that turn raw capacity into durable, affordable, recoverable data.
- [Caching architecture](./caching.md): where caches sit, the four read/write patterns, how to pick a TTL and eviction policy, and how to survive stampedes, hot keys, penetration, poisoning, and a cache outage.
