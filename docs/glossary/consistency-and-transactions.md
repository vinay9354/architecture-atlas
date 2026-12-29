---
title: "Glossary: consistency and transactions"
description: "17 terms, each with one short definition."
sidebar_label: "Consistency and transactions"
sidebar_position: 13
---

## Linearizability

The strongest single-object consistency model: every operation appears to take effect at one instant between its start and end, so all clients see one up-to-date order.

## CAP theorem

The result that, during a network partition, a replicated system must give up either linearizable consistency or availability for some requests. It says nothing about systems without partitions.

## PACELC

An extension of CAP: if there is a Partition, choose Availability or Consistency; Else, choose Latency or Consistency. The else-branch is the everyday trade-off.

## Eventual consistency

A guarantee only that replicas converge once writes stop, with no promise about what a read returns before then.

## Session guarantees

Consistency promises made to one client's sequence of operations: read-your-writes (you see your own writes), monotonic reads (you never go back in time), monotonic writes, and writes-follow-reads.

## Replication lag / stale read

Replication lag is the time between a write committing on the leader and a follower applying it. A stale read returns a version older than one already committed.

## Log sequence number (LSN)

The position of a write in a database's ordered log, used to tell whether a replica has applied it.

## Last-write-wins (LWW)

Resolving concurrent writes by keeping the one with the latest timestamp and silently discarding the rest.

## CRDT

Conflict-free replicated data type: a data structure whose replicas can be updated independently and always merge to the same result without coordination.

## Two-phase commit (2PC)

A protocol in which a coordinator asks all participants to prepare, then tells them all to commit or abort. A coordinator failure between the phases leaves participants blocked.

## Saga

A long-running business transaction split into local transactions, each with a compensating action that semantically undoes it if a later step fails. Coordinated by choreography (events) or orchestration (a central coordinator).

## Compensating transaction

An action that semantically undoes an earlier committed step, such as refunding a captured payment; it is not a rollback.

## Inbox (idempotent consumer)

A table of processed message IDs that a consumer checks inside its own transaction so redelivered messages have no second effect.

## Multiversion concurrency control (MVCC)

Keeping older versions of changed rows, so that readers and writers do not wait for each other. See [Transaction isolation and row versions](../learn/data/isolation-and-mvcc.mdx).

## Write skew

A mistake in which two transactions read the same facts and change different rows, and only together break a rule. See [Transaction isolation and row versions](../learn/data/isolation-and-mvcc.mdx).

## Causal consistency

A guarantee that nobody sees an effect before its cause, such as an answer before its question. Unrelated changes may appear in any order. See [Consistency models](../learn/distributed-systems/consistency-models.mdx).

## Optimistic locking

Working without a lock and checking at the moment of writing whether someone else was faster; if so, read again and retry. See [Race conditions, locks and deadlocks](../learn/foundations/programming-paradigms-and-concurrency.mdx).
