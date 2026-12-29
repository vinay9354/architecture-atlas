---
title: "Glossary: databases and storage"
description: "32 terms, each with one short definition."
sidebar_label: "Databases and storage"
sidebar_position: 28
---

## Sort key

A second key that orders items within one partition key and supports range and prefix queries.

## Item collection

All items sharing one partition key value, readable together in one query.

## Access pattern

A named question the application asks, with its inputs, ordering, rate, and latency target.

## Single-table design

Storing several entity types in one table, keyed so items read together share a partition key.

## Global secondary index

An index with its own partition key, stored apart from the base table and updated asynchronously.

## Local secondary index

An index that keeps the base table's partition key but orders items by a different sort key.

## Write sharding (key salting)

Adding a suffix to a hot partition key so its writes spread over several partitions, at the cost of read fan-out.

## Adaptive capacity

A managed-service behaviour that shifts throughput toward, or splits, partitions that run hot.

## Declarative partitioning

Declaring a table as partitioned in the schema so the engine routes rows to child tables by key and can prune them.

## Partition pruning

The planner skipping partitions whose bounds cannot match a query's predicate.

## Federation (database)

Splitting data into separate databases by function or domain, each owned by one service.

## Distributed SQL

A SQL database that partitions and replicates data across nodes while keeping transactional guarantees across them.

## Logical decoding

Converting write-ahead log records into row-level change events for consumers.

## Connection pooler

A proxy that shares a small pool of server connections among many client connections.

## Write-ahead log (WAL)

The ordered change log written before data pages, used for crash recovery, replication, and PITR.

## Hot/warm/cold data

Data classified by how often it is read, which decides its storage tier and lifecycle.

## Query plan

The access path and steps the engine has chosen for a query, as shown by EXPLAIN.

## Covering index

An index containing every column a query needs, so the table is never visited.

## Composite index

An index on several columns, sorted by the first column and then by each next one.

## Expression index

An index on a computed expression, serving predicates written with that same expression.

## Block storage

Raw volumes addressed by block offset that one host formats with its own filesystem.

## Object storage

A flat namespace of whole, immutable objects read and written by key over HTTP.

## File storage (NAS)

A shared directory tree served over NFS or SMB to many clients.

## Erasure coding

Storing data as k fragments plus m parity fragments so that any k can rebuild it.

## Crash-consistent vs application-consistent snapshot

A disk image as if power was cut, versus an image taken after the application flushed and marked a consistent point.

## Lifecycle policy

Rules on a bucket that move objects to cheaper tiers and delete them by age or condition.

## Content-addressable storage

Storing data under the hash of its bytes, so identical content has one address.

## Primary key / foreign key

The value that identifies exactly one row / a column that holds the primary key of a row in another table. See [Relational databases: tables, keys and joins](../learn/data/relational-databases.mdx).

## LSM tree

Log-structured merge tree: a storage design that only writes new sorted files and merges them later, instead of changing pages in place. See [How databases store data on disk](../learn/data/storage-engines.mdx).

## Row store / column store

Keeping all values of a row together, which suits reading and writing single records / keeping all values of a column together, which suits sums over many rows. See [Why analytics stores data by column](../learn/data/column-storage.mdx).

## NoSQL

A loose name for databases that are not built around tables and joins, and mostly store data in the form in which it will be read. See [NoSQL databases: key-value, document and wide-column](../learn/data/nosql-databases.mdx).

## Materialized view

The stored result of a query, which must be refreshed when the data behind it changes. See [Precomputing results](../learn/system-design/precomputing-results.mdx).
