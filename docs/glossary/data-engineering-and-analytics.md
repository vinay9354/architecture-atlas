---
title: "Glossary: data engineering and analytics"
description: "46 terms, each with one short definition."
sidebar_label: "Data engineering and analytics"
sidebar_position: 29
---

## Data lineage

The recorded path of data from its sources through each transformation to its consumers.

## Data steward

The role that maintains a data set's definitions, quality rules, and catalog entry day to day.

## Data profiling

Computing statistics on actual data (null rates, distinct values, ranges) to discover its real shape.

## Data quality dimension

A measurable aspect of fitness for use, such as completeness, validity, or timeliness.

## OLTP (online transaction processing)

A workload of many short transactions that read or write a few rows by key with strict correctness.

## OLAP (online analytical processing)

A workload of large queries that scan many rows, read few columns, and aggregate them.

## Fact table

A table of measurements of a business process, one row per event or state at the declared grain.

## Dimension table

A table of descriptive attributes used to filter and group facts.

## Grain

The exact business meaning of one row in a fact table.

## Star schema

A fact table joined directly to denormalized dimension tables.

## Slowly changing dimension

A technique (types 1, 2, 3, and hybrids) for handling changes to dimension attributes over time.

## Semantic layer

A governed layer that defines business metrics and joins once for all BI tools.

## ETL / ELT

ETL transforms data in a separate engine before loading; ELT loads raw data first and transforms it inside the destination.

## DAG (pipeline)

A directed acyclic graph of tasks with dependency edges and no cycles, the shape an orchestrator runs.

## Backfill

Running a pipeline for past periods to fill a gap or apply corrected logic to history.

## Idempotent task

A pipeline task whose rerun for the same period gives the same output and no duplicates.

## Schema registry

A service that stores versioned schemas per subject and checks each new version against a compatibility mode.

## Data contract

An agreement between a producing team and consumers about a dataset's schema, meaning, quality, and how changes are announced.

## Write-audit-publish

Writing new data where readers cannot see it, checking it, and making it visible only if checks pass.

## Late-arriving data

Records whose event time falls in a period that has already been processed.

## Shuffle (data processing)

Redistributing records across workers by key between stages (not shuffle sharding).

## Data skew

Uneven spread of records over keys or partitions so one task does far more work than the rest.

## Salting

Adding a suffix to a hot key so its records spread over several tasks, then merging partial results.

## Time travel

Querying a table as of an earlier snapshot, version, or timestamp.

## Watermark

A stream engine's running estimate that no more events older than time T will arrive, used to decide when a window can be finalized.

## Event time vs processing time

When something happened at the source versus when the engine processes it.

## Data warehouse

A database designed for analytical queries over integrated, historical, structured data, with its schema defined before loading.

## Data lake

Low-cost object storage holding raw data in its original formats, given structure only when read.

## Lakehouse

A data lake whose files are managed by an open table format, so warehouse-style SQL and machine learning share one transactional copy.

## Data mart

A subset of analytical data shaped for one business area, fed from an EDW (dependent) or straight from sources (independent).

## Operational data store (ODS)

An integrated, frequently updated, current-state copy of data from several operational systems, used for operational reporting.

## Data mesh

An approach in which business domains own and publish analytical data as products on a self-serve platform under federated governance.

## Data product

A data set published by its owning domain with a named owner, documented schema and meaning, quality and freshness objectives, and access rules.

## Medallion architecture

A lake or lakehouse layering convention of Bronze (raw), Silver (cleaned, conformed), and Gold (business aggregates), with a contract at each boundary.

## Open table format

A metadata specification over immutable data files that records each table version as a snapshot, giving atomic commits, schema evolution, and time travel.

## Data catalog

A searchable register of datasets with owners, meanings, classifications, lineage, and the metadata pointers engines use to find and commit tables.

## Compaction

Merging many small data files into fewer large ones. In a table it cuts metadata, requests, and planning work; in an LSM-tree database it also drops outdated values.

## Snapshot expiry

Removing old table versions so files only they reference can be deleted; retention and erasure are not physically complete until it runs.

## Schema drift

An unannounced change in incoming data structure (renamed field, changed type) that breaks or silently corrupts downstream processing.

## Card chargeback (dispute)

A cardholder's bank reversing a card payment on the merchant after a dispute (not the FinOps cost-allocation sense of chargeback).

## Feature store (online / offline)

A system that serves the latest feature values per key at low latency (online) and keeps full feature history for training (offline) from shared definitions.

## Training/serving skew

A model receiving different feature values in production than it was trained on, because of different code, data, or timing.

## Point-in-time join

A join that attaches to each training example the feature values as they were at that example's timestamp, never later ones.

## Label maturity

The age after which a decision's outcome label is treated as final for training.

## Orchestrator (data pipeline)

A program that starts the tasks of a pipeline in the right order, repeats failed ones, and shows what is late. See [Data pipelines](../learn/data/data-pipelines.mdx).

## Copy on write / merge on read

Two ways to change a table made of files: write the affected file again, which keeps reading fast / note the change in an extra file, which keeps writing fast. See [Open table formats](../learn/data/open-table-formats.mdx).
