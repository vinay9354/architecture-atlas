---
title: "Glossary: partitioning and replication"
description: "11 terms, each with one short definition."
sidebar_label: "Partitioning and replication"
sidebar_position: 15
---

## Partition (shard) / partition key

A partition is a subset of a dataset stored and served independently. The partition key is the field whose value decides which partition a record lives in.

## Hot partition

A partition receiving a disproportionate share of traffic, usually because of a skewed partition key.

## Consistent hashing

Placing both nodes and keys on one hash ring so that adding or removing a node moves only about one node's share of keys.

## Virtual node

One of many ring positions owned by a physical node, which evens out load and spreads recovery work.

## Rendezvous (highest random weight) hashing

Each node scores a key from a hash of node and key together, and the highest score owns the key; like a ring, it moves few keys on membership change.

## Stable hash

A hash function that returns the same value for the same input in every process and language; Python's built-in hash() is randomized per process and is not one.

## Leader-follower / multi-leader / leaderless replication

Three replication arrangements: one node accepts writes and others copy it; several nodes accept writes and reconcile; or any replica accepts writes and quorums decide reads and writes.

## Rebalancing

Moving partitions between nodes when the cluster grows, shrinks, or becomes uneven, ideally without downtime and without moving more data than necessary.

## Live partition move

Giving a partition a new owner while clients keep using it: copy, follow the changes, stop writes at the old owner, check, then open the new one. See [Moving a partition while people are writing to it](../learn/system-design/moving-a-live-partition.mdx).

## Sloppy quorum

Accepting a write on other servers when the ones responsible for the data are down. A later read may miss the write until it is handed over. See [Leaderless replication](../learn/distributed-systems/leaderless-replication.mdx).

## Merkle tree

A tree of checksums in which each level combines the one below, so two copies can find their differences without comparing everything. See [Leaderless replication](../learn/distributed-systems/leaderless-replication.mdx).
