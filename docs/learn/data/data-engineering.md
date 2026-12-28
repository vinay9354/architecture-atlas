---
title: "Data engineering, analytics, and big data"
description: "Operational databases answer what the state is now; analytical platforms answer what happened and why. Modeling, pipelines, lakehouses, engines, and BI."
---

Operational databases answer "what is the state now?"; analytical platforms answer "what happened,
why, and what next?" This section covers data modeling and governance, batch and streaming pipelines,
the warehouse/lake/lakehouse/mesh landscape, the big-data engines and open table formats behind them,
and dimensional modeling for business intelligence.

## What you will learn here

- Build conceptual, logical, and physical data models with lineage and ownership
- Design ETL/ELT and CDC pipelines with validation, schema evolution, and reconciliation
- Choose between warehouse, lake, lakehouse, and mesh for an organization's needs
- Explain how Spark, Flink, and open table formats process and store data at scale
- Design star schemas and slowly changing dimensions for analytics

**Prerequisites:** [Databases, storage, and caching](./databases.md) and [Messaging and streaming](../software-and-apis/messaging.md).

## Lessons

- [Data modeling, metadata, and data governance](./data-modeling-and-governance.md): how to model data at conceptual, logical, and physical levels, describe it with metadata, catalogs, and lineage, and govern its ownership, quality, classification, and lifecycle.
- [Batch, streaming, ETL/ELT, and pipelines](./data-pipelines.md): how data moves from operational systems to analytics: batch and streaming, ETL and ELT, orchestration, CDC, validation, reconciliation, schema evolution, and file formats.
- [Warehouses, lakes, lakehouses, and data mesh](./warehouses-lakes-and-lakehouses.md): choosing an analytical platform shape (warehouse, lake, lakehouse, federation) and an ownership model (central, data mesh, mesh lite), and modernizing an on-premises EDW.
- [Big data processing engines and table formats](./processing-engines-and-table-formats.md): how distributed engines (Hadoop, Spark, Flink, Beam) and open table formats (Iceberg, Delta Lake, Hudi) process and store data at scale, and how to handle shuffle, skew, small files, and time.
- [OLTP vs OLAP, dimensional modeling, and BI](./analytics-and-dimensional-modeling.md): why analytical workloads need different storage and schemas from transactional ones, how to design star schemas and slowly changing dimensions, and how BI turns them into decisions.
