---
title: "Glossary: messaging and distributed systems"
description: "23 terms, each with one short definition."
sidebar_label: "Messaging and distributed systems"
sidebar_position: 8
---

## Message queue / broker

Infrastructure that accepts messages from producers, stores them, and delivers them to consumers
asynchronously, decoupling the two in time and rate.

## At-most-once / at-least-once / exactly-once delivery

Delivery guarantees. At-most-once may lose messages; at-least-once may duplicate them; exactly-once
end to end is only achievable with idempotent or transactional consumers.

## Idempotency

The property that doing an operation more than once has the same effect as doing it once. An
idempotency key lets a server recognize and ignore a retried request.

## Dead-letter queue (DLQ)

A queue that receives messages that failed processing after the allowed retries, so they can be
inspected and replayed instead of blocking others.

## Visibility timeout

In a queue, the period during which a message handed to a consumer is hidden from others; if it
is not acknowledged in time it becomes visible again for redelivery.

## Backpressure

A mechanism by which a slow consumer slows its producer (or a queue bounds its depth) instead of
accepting work it cannot finish.

## Webhook

An HTTP request a provider sends to a consumer's URL when an event happens; the consumer must
verify its origin and tolerate duplicates.

## Partial failure

The defining difficulty of distributed systems: some nodes or links fail while others keep
working, and a node cannot always tell which happened.

## Network partition

A failure that splits a system into groups of nodes that cannot communicate with each other
while each group keeps running.

## Clock skew

The difference between two machines' clocks. Wall-clock timestamps cannot be used to order
events across machines without a bound on skew.

## Logical clock (Lamport timestamp, vector clock)

Counters that order events by causality rather than by wall-clock time. Lamport timestamps give a
total order consistent with causality; vector clocks can also detect concurrent events.

## Leader election

Choosing one node to perform a role that must not be done by two at once; usually implemented
with a consensus service and a lease.

## Lease

Time-limited ownership of a role or lock that expires unless renewed, so a crashed holder does
not block forever.

## Fencing token

A number that increases with each lease grant; a resource rejects requests carrying an older
token, which stops a stale holder from acting after its lease expired.

## Quorum

The minimum number of nodes that must agree for an operation to count, chosen so that any two
quorums overlap (for example, a majority).

## Consensus

Agreement among nodes on one value or sequence of operations despite failures; implemented by
protocols such as Paxos and Raft and used for leader election and replicated logs.

## Split brain

Two parts of a partitioned system each believing they are the leader and both accepting writes,
which produces conflicting state.

## Gossip protocol

A way for nodes to spread membership and state information by periodically exchanging it with
random peers, without a central coordinator.

## Raft

A consensus algorithm, designed to be understandable, in which an elected leader puts all changes into one order for the other servers. See [Consensus with Raft](../learn/distributed-systems/consensus-with-raft.mdx).

## Heartbeat

A short message sent at regular intervals to show that a server is still there. Silence can mean a crash, but also a slow network. See [Failure detection and membership](../learn/distributed-systems/failure-detection-and-membership.mdx).

## Concurrent events

Two events of which neither could have known about the other. They need not happen at the same moment. See [Logical and hybrid clocks](../learn/distributed-systems/logical-and-hybrid-clocks.mdx).

## Hybrid logical clock

A logical clock whose values also stay near the real time, so a cause always has a smaller timestamp than its effect. See [Logical and hybrid clocks](../learn/distributed-systems/logical-and-hybrid-clocks.mdx).

## Topic

A named stream of events of one kind, usually split into partitions. See [Event streaming with a log](../learn/software-and-apis/event-streaming.mdx).
