---
title: Data
description: Databases, caches and storage, and the pipelines and platforms that turn stored data into answers.
---

Data lives longer than the programs that write it, so decisions about it are the hardest to take back. The first groups are
about the data an application works with. The later ones follow it into pipelines, warehouses and reports.

## Databases

- [Relational databases: tables, keys and joins](./relational-databases.mdx): how to split facts into tables so that each one is stored once, let the database refuse bad data, and put the facts together again with a join.
- [Indexes and query plans](./indexes-and-query-plans.mdx): how an index turns a search through a whole table into a few steps, why the order of its columns matters, and how to read what the database did.
- [Transaction isolation and row versions](./isolation-and-mvcc.mdx): what two transactions can do to each other when they run at the same time, and how to choose the isolation level that prevents it.
- [How databases store data on disk](./storage-engines.mdx): why some databases change pages in place and others only write new files, and what each choice costs in writes, reads and space.
- [Running a relational database](./running-a-relational-database.mdx): how to size connection pools, change a table while people use it, and pass changes on to other systems without filling the disk.
- [NoSQL databases: key-value, document and wide-column](./nosql-databases.mdx): how three families of databases arrange the same data, what each arrangement makes fast, and what you lose compared with tables and joins.
- [Modeling by access pattern](./modeling-by-access-pattern.mdx): how to design keys for a key-value or wide-column database from the list of questions, what an extra index costs, and how to check the design with numbers.
- [Modeling time series and places](./time-series-and-geospatial-modeling.mdx): how to store measurements and positions so that recent data is quick to read, old data is cheap to delete, and distances are correct.
- [Beyond one ordinary database](./advanced-databases.mdx): what to try before you leave a single relational server, and what partitions, distributed SQL, HTAP, graph and vector databases each solve.

## Caches and storage

- [Caching](./caching.mdx): how to keep copies of answers close at hand, how long to trust them, how to replace them when the data changes, and when a cache does not help at all.
- [Storage: blocks, files and objects](./storage.mdx): what a disk, a shared folder and an object store each promise, why a fast disk can still be slow, and what RAID does and does not protect.
- [Snapshots, old versions and lifecycle rules](./snapshots-and-lifecycle.mdx): how a snapshot can be made in seconds, when it is safe for a database, what old versions of files cost, and how rules delete data without surprises.

## Pipelines and platforms

- [Data pipelines](./data-pipelines.mdx): how data gets from the systems that run a business to the reports about it, so that a failed night means a late number and not a wrong one.
- [Incremental processing, late data and backfills](./incremental-processing.mdx): how to process only what is new without missing anything, decide when a day is finished, and repeat old periods without counting twice.
- [Windows and joins in a stream](./windows-and-stream-joins.mdx): how to count and combine events that never stop arriving, with tumbling, sliding and session windows, and joins that do not fill the memory.
- [Processing data on many machines](./processing-engines-and-table-formats.mdx): how engines such as Spark and Flink split one calculation over many machines, why moving data between them is the slow part, and what to do when one machine gets all the work.
- [Warehouse, lake or lakehouse](./warehouses-lakes-and-lakehouses.mdx): where to keep the data for analysis, what each kind of platform promises, and how layers turn raw input into numbers that people can trust.
- [Open table formats](./open-table-formats.mdx): how Iceberg, Delta Lake and Hudi turn a pile of files into a table with safe changes and old versions, and the upkeep that such a table needs.
- [Central data team or data mesh](./data-mesh.mdx): who should own the data for analysis, what the four principles of data mesh ask from an organization, and how to take only the part you need.
- [Why analytics stores data by column](./column-storage.mdx): how the same table can be hundreds of times cheaper to read when it is stored by column, and why your operational database does not work that way.
- [Star schemas for reports](./analytics-and-dimensional-modeling.mdx): how to arrange data into facts and dimensions so that anyone can ask questions, totals stay correct, and last year's report does not change.
- [Data models, owners and catalogs](./data-modeling-and-governance.mdx): how teams agree on what their data means, who answers for it, and how anyone can find out where a number came from.
- [Data contracts between teams](./data-contracts.mdx): what a team promises to those who read its data, how machines check the promise, and how to change it without breaking reports.
