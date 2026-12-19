---
title: "Quiz: Data engineering, analytics, and big data (D07)"
description: "Twelve self-assessment questions across three levels for data engineering and analytics, with hidden answers and links back to the pages."
domain: "Data engineering, analytics, and big data"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - data-engineering-and-analytics
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Data engineering, analytics, and big data (D07)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use
AtlasMart's EU lakehouse (Bronze, Silver, and Gold, the nightly ELT, clickstream, and the
delivery-performance star schema) as the D07 pages build it; nothing here tests product names or
numbers you would look up in practice.

!!! abstract "Quiz facts"
    **Covers:** D07-T01 to D07-T05 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** What is the difference between data profiling and data validation, and why does every
quality rule need both a threshold and an action?

??? success "Answer"
    Profiling computes statistics on the actual data (null rates, distinct values, ranges, patterns)
    to discover its real shape; validation checks data against written rules on every load. They form
    a loop: profile, write rules with the owner, validate, re-profile to catch slow drift. A rule
    without a threshold produces arguments about whether it failed; a rule without an action produces
    a dashboard of red checks that nobody acts on.
    ([Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md))

**2.** ETL and ELT both extract, transform, and load. What actually differs, why did ELT become the
default, and why is AtlasMart's platform described as mixed?

??? success "Answer"
    The difference is where the raw copy lives and which engine transforms: ETL transforms outside the
    destination and loads only curated data; ELT lands raw data and transforms it with the
    destination's own engine. Cheap object storage and scalable SQL engines made ELT the default,
    because a transformation bug is fixed by rerunning from raw rather than re-extracting. AtlasMart is
    ELT, except that customer identifiers are pseudonymized on the way into Silver and raw Bronze is
    restricted and kept only 90 days: ETL-style reduction where sensitive data must not spread.
    ([Batch, streaming, ETL/ELT, and pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md))

**3.** A proposal uses "data mesh" and "data fabric" as if they were the same thing. What does each
change, and what should you ask when someone proposes a "data fabric"?

??? success "Answer"
    Data mesh redistributes ownership: domains own and publish their analytical data as products, on a
    self-serve platform, under federated computational governance. Data fabric, in most vendor usage,
    centralizes metadata and access (catalog, lineage, policy) across stores that may stay where they
    are, often querying in place; it has no standard definition. A fabric-style catalog can be part of
    a mesh's platform. Ask which concrete capabilities are meant (catalog, lineage, policy enforcement,
    virtualization) and evaluate those.
    ([Warehouses, lakes, lakehouses, and data mesh](../data-engineering-and-analytics/warehouses-lakes-lakehouses-and-data-mesh.md))

**4.** Classify these measures as additive, semi-additive, or non-additive, and say how each should
be aggregated: scan event count; shipments in transit at the end of the day; on-time delivery rate.

??? success "Answer"
    Scan event count is additive: it sums across every dimension, including time. Shipments in transit
    at day end is semi-additive: it sums across carriers and regions for one day, but not across days
    (take the last value or the daily average). On-time rate is non-additive: compute it from additive
    parts (on-time deliveries divided by deliveries) at query time, never by summing or averaging rates
    of groups of different sizes, which gives small regions the weight of large ones.
    ([OLTP vs OLAP, dimensional modeling, and BI](../data-engineering-and-analytics/oltp-vs-olap-dimensional-modeling-and-bi.md))

## Level 2 — Apply

**5.** AtlasMart's Bronze clickstream sink commits every minute with 12 writer tasks, and each task
writes at least one file per commit. The day's raw volume is about 16 GB. How many files a day, of
what average size, and how many after 90 days without compaction? What does hourly compaction to a
256 MB target buy, and at what cost?

??? success "Answer"
    Commits: 60 × 24 = 1,440 a day. Files: 12 × 1,440 = 17,280 a day, averaging 16,000 MB ÷ 17,280 ≈
    0.93 MB. After 90 days: 17,280 × 90 = 1,555,200 files, each an object-store request and a manifest
    entry for every query touching its partition. Compacting each hour to 256 MB gives about 63-72
    files a day (an average hour of about 667 MB becomes 3 files), roughly 250× fewer. The cost is
    rewriting Bronze bytes a second time: 2 vCPU for 5 minutes per hour, 2 × 5/60 × 24 = 4 CU a day.
    ([Big data processing engines and table formats](../data-engineering-and-analytics/big-data-processing-engines-and-table-formats.md))

**6.** The nightly ELT takes about 230 minutes on a 16-vCPU pool, starts at 01:00, and Gold is due
by 16:00. If it fails at its last step, how many full reruns fit before the deadline? A transform
bug now needs 7 days of history reprocessed: why does that run on a separate pool, and how long does
it take on 64 vCPU?

??? success "Answer"
    A normal run ends at 05:00, leaving 11 hours. Full reruns fit at 05:00-09:00 and 09:00-13:00; a
    third would end at 17:00 and miss, so two (and with idempotent tasks the orchestrator usually reruns
    only the failed task and its descendants). The backfill is 7 × 64 = 448 vCPU-hours: on the nightly
    pool, 448 ÷ 16 = 28 hours, which collides with the next night. On a separate 64-vCPU pool it takes
    448 ÷ 64 = 7 hours (448 CU) during the day.
    ([Batch, streaming, ETL/ELT, and pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md))

**7.** The weekly on-time query reads four ISO weeks from `fact_shipment_event` (480,000 rows a day,
44 bytes per row uncompressed) and needs five 4-byte columns. Estimate the bytes read by a column
store with partition pruning, by a row store reading the same rows, and by a full scan of about 185
days.

??? success "Answer"
    Partition pruning keeps 28 daily partitions: 28 × 480,000 = 13.44 million rows. A column store
    reads only the five columns, 5 × 4 = 20 bytes per row: 13.44 M × 20 B ≈ 269 MB before compression.
    A row store reads whole rows: 13.44 M × 44 B ≈ 591 MB. A full scan of the retained fact is
    480,000 × 185 = 88.8 M rows × 44 B ≈ 3.9 GB. Compression of similar column values widens the gap
    further.
    ([OLTP vs OLAP, dimensional modeling, and BI](../data-engineering-and-analytics/oltp-vs-olap-dimensional-modeling-and-bi.md))

**8.** On a day with about 60,000 shipments, the new `silver.shipment` snapshot has 2 duplicate
`shipment_id` rows, and 350 rows fail the carrier-and-dates rule (Q2). What happens to the snapshot,
and why are the two checks treated differently?

??? success "Answer"
    Q1 (uniqueness) blocks at zero duplicates, so the snapshot is held and the previous one stays
    visible; a duplicate would double count deliveries in Gold. For Q2, the warn threshold is 0.1%
    (60 rows) and the block threshold 1% (600 rows); 350 is between them, so on its own it would
    publish and open a ticket for the steward. The thresholds follow the harm: one duplicate corrupts
    every count, while a small share of invalid rows is a known defect to fix without losing a day's
    data. Here Q1 decides: nothing is published until the duplicates are fixed.
    ([Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md))

## Level 3 — Architect

**9.** A year after launch, dashboard users complain about SQL concurrency on the Gold layer, and a
vendor proposes moving AtlasMart to a managed cloud data warehouse. How do you decide, and what
would a strong answer contain?

??? success "Answer"
    A strong answer goes back to the recorded decision: the lakehouse was chosen for raw retention and
    replay from Bronze, ML on the same copy, one pipeline instead of two, and an open format for exit;
    the accepted cost was weaker SQL concurrency, with "BI concurrency becomes the main pain" as the
    revisit trigger. It then separates the options: scale the SQL engine over the small Gold layer;
    serve Gold from a warehouse while Bronze and Silver stay in the lakehouse (a second copy and
    pipeline that can drift); or a full move (losing replay and the shared ML copy). It names the
    evidence needed (concurrency, query latency, cost) and records the outcome as a new ADR.
    ([Warehouses, lakes, lakehouses, and data mesh](../data-engineering-and-analytics/warehouses-lakes-lakehouses-and-data-mesh.md))

**10.** The sessionization query uses a 10-minute watermark, and about 2% of events arrive later
than that. Merchandising asks to raise the watermark to 60 minutes "so the live numbers are right".
How do you respond?

??? success "Answer"
    The decision is to keep a short watermark and label live numbers provisional, because the nightly
    ELT already restates every hour from Bronze by event date. Drivers: the live number steers a sale
    within the hour, and a longer watermark delays every hourly row (an hour already settles only
    around H + 1 h 30 min), holds far more session state, and still misses the latest arrivals. Trade-off
    accepted: the live aggregate undercounts slightly. What would change it: if the live number became
    the reported or billed figure, or the late share grew well beyond 2%; then measure the delay
    distribution and choose the watermark from it.
    ([Big data processing engines and table formats](../data-engineering-and-analytics/big-data-processing-engines-and-table-formats.md))

**11.** The OMS team needs to rename the `channel` field in their CDC events to `sales_channel`. The
registry subject runs in `BACKWARD` mode and three consumers read the stream. Design the rollout.

??? success "Answer"
    A rename is not compatible in Avro without an alias, so the registry would reject it in place.
    A strong answer: agree the change through the data contract; publish a new subject or topic
    version carrying `sales_channel` in parallel with the old one for a stated migration period; move
    consumers first (the upgrade order `BACKWARD` assumes), with reconciliation counts compared across
    both versions; retire the old version only when every consumer has switched. Trade-off: a period
    of double publishing and storage. A cheaper path (an Avro alias) is acceptable only if every
    consumer's reader supports it.
    ([Batch, streaming, ETL/ELT, and pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md))

**12.** Logistics wants a one-row-per-shipment table with picked-up, out-for-delivery, and delivered
dates because "the event fact is hard to use". Do you replace the event-grain fact, add the new
table, or refuse? Justify it.

??? success "Answer"
    Add an accumulating snapshot at shipment grain beside the event-grain transaction fact, sharing
    conformed dimensions (date, carrier, region, shipment). Drivers: milestone durations and on-time
    rates are easier at one row per shipment, while scan-gap and sequence questions need the event
    grain, which cannot be rebuilt once dropped. Trade-offs: another table to load and keep consistent,
    rows updated as milestones occur, and care for repeated delivery attempts; both carry shipment keys,
    so both keep the 180-days-after-delivery retention. Replace instead only if no one asks event-level
    questions.
    ([OLTP vs OLAP, dimensional modeling, and BI](../data-engineering-and-analytics/oltp-vs-olap-dimensional-modeling-and-bi.md))

## Scoring yourself

- 10-12 explained without opening the answers: move on to the messaging and streaming pages, starting
  with [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md).
- 6-9: reread the pages linked in the answers you missed, then do the in-page lab on
  [Batch, streaming, ETL/ELT, and pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md)
  (an idempotent daily load with reconciliation).
- Under 6: start again from
  [Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md)
  and work through the D07 pages in order, doing each page's mini-lab rather than reading only.

## Review notes

- Questions 5, 6, 7, and 8 use worked numbers that are AtlasMart assumptions (12 writer tasks, the
  256 MB target, the 230-minute run and 64-vCPU backfill pool, the 44-byte fact row, the Q1-Q3
  thresholds). If any page re-tunes them, update the arithmetic here.
- Question 8 combines Q1 and Q2 on purpose; the data governance page does not say how two outcomes
  combine, so the answer rests only on Q1 blocking publication on its own.
- Page conflict avoided: the pipelines page's Figure 1 shows the Tracking Event Store reaching Bronze
  by a nightly extract, while the governance and lakehouse pages show scans arriving through an
  outbox and the `scan-events` topic. No question depends on how scans reach Bronze.
- Question 10 paraphrases the hour-settling rule (watermark past H + 1 h + 30 min) from the engines
  page.
