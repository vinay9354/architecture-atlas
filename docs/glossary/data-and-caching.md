---
title: "Glossary: data and caching"
description: "14 terms, each with one short definition."
sidebar_label: "Data and caching"
sidebar_position: 7
---

## ACID

Atomicity, consistency, isolation, durability: the guarantees a transactional database gives to
a group of operations.

## Isolation level

How much a transaction is protected from seeing other concurrent transactions' effects: read
uncommitted, read committed, repeatable read, serializable. Stronger isolation costs throughput.

## Index

A data structure (usually a B-tree) that lets the database find rows by a column value without
scanning the table. Indexes speed reads and slow writes.

## Normalization / denormalization

Normalization structures tables so each fact is stored once. Denormalization copies data to make
specific reads cheaper at the cost of update complexity.

## Replication

Keeping copies of data on several nodes. Synchronous replication waits for the copy before
acknowledging a write; asynchronous replication acknowledges first and copies later (replication
lag).

## Connection pool

A set of reusable database connections kept open by an application so that requests do not pay
connection setup each time. Sized from concurrency (Little's Law) plus headroom.

## Cache-aside / read-through / write-through / write-behind

Caching patterns. Cache-aside: the application checks the cache, then loads and fills it on a
miss. Read-through: the cache loads on a miss itself. Write-through: writes go to cache and store
together. Write-behind: writes go to cache and are flushed to the store later.

## Time to live (TTL)

How long a cached item (or DNS record) is considered valid before it must be refreshed.

## Cache stampede

Many requests missing the same cache key at once and all hitting the backing store, typically
when a popular item expires.

## Hot key

A single key that receives a disproportionate share of traffic, overloading the one node or
partition that holds it.

## Working set

The data that is actively used over a period; if it fits in the cache, hit rates can be high.

## Hit ratio

The share of requests that a cache answers itself. The rest reach the database or the origin. See [Content delivery network](../learn/system-design/content-delivery-network.mdx).

## Cache key

The parts of a request that decide whether two requests may share one stored answer. See [Content delivery network](../learn/system-design/content-delivery-network.mdx).

## Eviction

Removing entries from a full cache to make room, for example those that were not used for the longest time. See [Caching](../learn/data/caching.mdx).
