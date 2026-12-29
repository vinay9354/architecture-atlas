---
title: "Glossary: event-driven systems and streaming"
description: "26 terms, each with one short definition."
sidebar_label: "Event-driven systems and streaming"
sidebar_position: 30
---

## Event time

The time an event actually happened at its source, as opposed to when the pipeline received or processed it.

## Domain event

Something that happened and matters to the business, named in the past tense, such as "quote accepted". It belongs to one bounded context and may change with that context's model.

## Integration event

An event published across team or service boundaries as a stable, versioned contract.

## Event contract

The envelope, payload schema, meaning, and compatibility promises of an event type.

## CloudEvents

A CNCF specification for common event metadata (id, source, type, specversion, and optional attributes) across systems.

## AsyncAPI

A specification for describing event-driven APIs as channels, operations (send/receive), and messages.

## Dual write

Updating a database and a broker as two separate operations, so one can succeed without the other.

## Offset

The fixed position number a record receives when appended to a partition; consumers use it to remember where they stopped.

## Consumer lag

How far a consumer group is behind the newest record in a partition, measured in records or, more usefully, in time.

## In-sync replica (ISR)

A partition copy that is alive and caught up with the leader within a configured bound, so it can take over without losing acknowledged records.

## Hopping / sliding / session window

Windows of fixed length that overlap, because each starts before the last one ends / windows aligned to the time of each record / windows for each key that close after a pause. The lessons, like many texts, call the first kind sliding.

## Consumer group

Consumer instances sharing one subscription to a topic, each partition read by one member at a time.

## Kafka-compatible

A service that accepts the Kafka wire protocol, so Kafka clients connect by configuration change alone.

## Server-side filtering

The broker evaluates a subscription's rule and delivers only matching messages.

## Replay

Re-delivering already-consumed messages from retained data or an archive.

## Replica identity

The columns PostgreSQL writes as the old-row key in update and delete events so a subscriber can find the affected row.

## Tombstone

A marker that says a record was deleted. A log keeps it as a key with an empty value so that compaction can drop earlier records; a replicated store keeps it until every copy has seen the deletion.

## Log compaction

A retention mode that keeps at least the newest record for each key instead of deleting records by age.

## Incremental (chunked) snapshot

Copying existing rows in key-ordered chunks while change streaming continues, so no long transaction holds the source open.

## Heartbeat table

A small table a CDC connector writes to regularly so the replication slot keeps advancing when captured tables are quiet.

## Allowed lateness

How long a window's state is kept after the watermark passes, so late events can still update its result.

## Tumbling window

A fixed-size event-time window that does not overlap the next one, such as each whole minute.

## Real-time OLAP store

A column-oriented database that ingests continuously and answers aggregation queries over fresh data in under a second.

## HyperLogLog

A small, mergeable sketch that estimates how many distinct items a set contains within a known error.

## Two-phase (local) aggregation

Combining counts per key locally before sending them to the keyed operator, so one hot key cannot overload a single task.

## Request coalescing

Merging identical concurrent requests into one backend query whose result is shared.
