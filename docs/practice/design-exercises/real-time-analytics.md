---
title: "Exercise: design a sale-day real-time analytics dashboard"
description: "A live sale-day dashboard for AtlasMart: event-time windows and watermarks, pre-aggregation, a real-time OLAP store, hot products, restarts without double counting, and dashboard query storms."
sidebar_label: "Exercise: Real-time analytics"
level: advanced
minutes: 75-90
checked: 2026-12-29
---

> A live dashboard is a promise about time: that the number on the screen describes the last minute
> and not whatever happened to arrive in it. Keeping that promise means deciding when a minute is
> finished, what to do with the events that turn up after it, and how to stop three hundred people
> pressing refresh from doing more work than the whole pipeline behind them.

## Problem statement

AtlasMart (fictional) is an online retailer: 400,000 daily active users (70% on phones: mobile web and the app),
60,000 orders a day, 300,000 parcels in transit with 12 carriers, all in one EU cloud region (EU
customer data stays in the EU, constraint C-4). Today every analytics number comes from the
lakehouse's nightly batch, so on its twice-yearly sale days the trading team watches the shop
through screenshots of yesterday.

For the next sale day, the trading, merchandising, and logistics teams want one live dashboard:

1. **Orders per minute**, overall and by channel, compared with the same minute of the last sale.
2. **Conversion**: the share of shopping sessions that end in an order, per 5 minutes.
3. **Top products** by units ordered and by product views, over the last 15 and 60 minutes.
4. **Carrier delays**: per carrier, scan events per minute and parcels overdue for their next scan.

Clickstream events already flow into the AtlasMart **event log** (a managed, Kafka-compatible log
with 7-day retention). Order changes arrive there from the OMS through change data capture (see the
[CDC pipeline exercise](./cdc-pipeline.md)). Carrier scan events are processed by the Order Tracking
system. Design the pipeline and the serving layer. Every number not listed above is a labelled
assumption.

## Your task

**Time:** 50 minutes, alone, before you read past the scale assumptions. See [how to
work](./index.md#how-to-work-on-an-exercise).

Produce at least: an estimate of event and query rates, a container diagram, the windowing and lateness policy for
each metric, the state sizes, a restart story with no double counting, and a plan for dashboard load.

## Requirements

### Functional requirements

1. **FR-1 Orders per minute.** Orders placed per minute by channel (mobile, desktop), with the
   current minute shown as it fills.
2. **FR-2 Conversion.** Sessions with at least one product view that also complete a checkout,
   divided by sessions with at least one product view, per 5-minute window and channel.
3. **FR-3 Top products.** The top 20 products by units ordered and by views over the last 15 and 60
   minutes.
4. **FR-4 Carrier delays.** Per carrier, scans per minute and the number of in-transit parcels with
   no scan for longer than that carrier's expected interval.
5. **FR-5 Provisional flag.** Every tile shows how fresh its data is; numbers are marked
   provisional until the nightly batch confirms them.

### Non-functional requirements

1. **NFR-R1 Freshness (assumption).** Orders per minute within **30 s** at p95 of the order
   committing; conversion and top products within **90 s** of their window closing; carrier delays
   within **2 minutes**.
2. **NFR-R2 Accuracy (assumption).** One hour after a window closes, real-time numbers are within
   **1%** of the nightly Gold figures for the same window.
3. **NFR-R3 Dashboard load (assumption).** **300** concurrent viewers on a sale day, every tile
   answering within 1 s at p95.
4. **NFR-R4 Availability (assumption).** 99.5% during the sale window; if the real-time path fails,
   the dashboard says so and never shows stale numbers as live.
5. **NFR-R5 Privacy.** The serving store holds aggregates only, no customer or session identifiers;
   everything stays in the EU region.
6. **NFR-R6 Cost.** Scale down outside sale days; report the cost in cost units (CU).

### Clarifying questions a good candidate asks

- What exactly is a session and a conversion? (Here: the client's session id, 30 minutes of
  inactivity ends it; the numerator is a `checkout_completed` clickstream event.)
- Which source is authoritative for orders? (Here: OMS order events from CDC for counts and units;
  clickstream only for conversion.)
- How late can events arrive? (Here: mobile browsers buffer when offline; see R7.)
- How many people will watch, and how often do tiles refresh? (Here: 300 viewers, 5-second
  refresh.)
- Must the dashboard support arbitrary filters and drill-down? (Here: channel and carrier only;
  ad hoc analysis stays in the BI tool on Gold.)
- Is this needed every day or only on sale days? (Here: every day at low resolution, sale days at
  full resolution.)

## Scale assumptions

### Stated assumptions

| Id | Assumption | Value |
|---|---|---|
| R1 | Clickstream (AtlasMart assumption): 400,000 DAU × 40 events, 1 KB each | 16,000,000/day ≈ 185/s; 4× peak ≈ 740/s |
| R2 | Sale-day multiplier on top of the daily peak (matching tracking's 210 ÷ 70) | 3 |
| R3 | Orders: daily peak factor (matching tracking's 70 ÷ 13.9); sale-day factor | 5; 3 |
| R4 | Curated order events at the sale-day peak (from the CDC exercise) | 240/s |
| R5 | Scan events (existing AtlasMart fact): average; peak | 5.6/s; 70/s |
| R6 | Products with at least one view or order in a sale-day minute (of a 50,000-product catalogue) | 5,000 |
| R7 | Lateness of clickstream events (to be measured) | 99% within 30 s; 99.9% within 10 minutes |
| R8 | Sessions on a sale day; average session length | 1 per DAU × 3 = 1,200,000; 10 minutes |
| R9 | Stream processing capacity per vCPU for parse, dedupe, and aggregate (illustrative; measure) | 5,000 events/s |
| R10 | Dashboard: viewers; tiles per dashboard; refresh interval | 300; 10; 5 s |
| R11 | Expected interval between scans, per carrier (configurable) | 24 hours |

### The estimate

- **Clickstream at the design peak:** 740/s × 3 = **2,220 events/s**; a sale day carries 16 M × 3 =
  **48 million events, about 48 GB raw**.
- **Orders:** 60,000 ÷ 1,440 minutes ≈ 42/minute average; × 5 ≈ 208/minute daily peak; × 3 ≈
  **625 orders/minute (about 10/s)** at the sale-day peak. Orders are a tiny stream; clickstream is
  the volume.
- **Total input at the design peak:** 2,220 + 240 + 70 ≈ **2,530 events/s** ≈ 2.5 MB/s ≈ **20
  Mbit/s**.
- **Compute:** 2,530 ÷ 5,000 (R9) ≈ 0.5 vCPU. Provision **4 vCPU** (two workers of 2 in different
  zones) for headroom and catch-up: after a one-hour stop, the backlog is 2,530 × 3,600 ≈ 9.1 million
  events; 4 vCPU drain 20,000/s, so 9.1 M ÷ (20,000 − 2,530) ≈ **520 s, about 9 minutes**.
- **Deduplication state:** event ids kept for one hour: 2,220 × 3,600 ≈ 8 million × 40 B ≈
  **320 MB**.
- **Session state:** sessions start at about 1,200,000 ÷ 86,400 × 4 (peak) ≈ 56/s; × 600 s ≈
  **33,000 open sessions** × 200 B ≈ **7 MB**. Exact distinct counting is affordable at this scale.
- **Carrier timers:** 300,000 parcels in transit × 200 B ≈ **60 MB** of keyed state.
- **Pre-aggregated rows:** per minute, per product, per channel: 5,000 × 2 = 10,000 rows/minute ≈
  **14.4 million rows/day**; at 100 B ≈ 1.4 GB/day; 7 days in the serving store ≈ **10 GB** per copy.
- **Naive dashboard load:** 300 viewers × 10 tiles ÷ 5 s = **600 queries/s**. If each top-products
  query over 60 minutes reads 60 × 10,000 = 600,000 rows and a tenth of queries are that kind, that
  is 60 × 600,000 = **36 million rows/s**, far more than the 2,530 events/s that produce them.
- **With a shared result cache:** 10 tiles ÷ 5 s = **2 queries/s**, whatever the number of viewers.

## Hints

<details>
<summary>Hint 1: which clock?</summary>

A mobile browser loses signal at 12:00:40 and sends its buffered events at 12:03. Which minute
do those events belong to, and when can you say the 12:00 minute is complete? What do you show
before then, and what do you do with an event that arrives at 12:20?

</details>

<details>
<summary>Hint 2: where should the work happen?</summary>

Compare the 2,530 events/s coming in with the 600 queries/s a naive dashboard sends. Which side
should do the aggregation, and how many times should each number be computed? What happens to
a count if the job restarts from a checkpoint and writes `count = count + n` again?

</details>

<details>
<summary>Hint 3: the shape of a good answer</summary>

A stream processor reads the clickstream, order events, and scan events from the log, assigns
event time, and uses watermarks with a 30-second bound. It aggregates into 1-minute and 5-minute
event-time windows with early results every few seconds and updates for late events up to 10
minutes, writing upserts keyed by window into a real-time OLAP store. Hot products get two-phase
aggregation. Dashboards read pre-aggregated tables through a shared result cache.

</details>

## Compare with the case study

After your own attempt, read [Real-time analytics platform](../../case-studies/real-time-analytics-platform.mdx). It designs a system of this kind
completely, from the requirements to the monthly bill, for a company with other numbers. So do not look for the same figures. Look for the
same decisions, and explain each difference:

| Compare | Different there | Ask yourself |
|---|---|---|
| Who looks | 10,000 dashboards of 2,000 customers, each with its own numbers | Your 300 viewers all see the same ten tiles. Which trick works for you and not for them? |
| Who counts | It discusses whether a stream job is needed at all | Which of your four metrics really need one? |
| Late events | Measured lateness of a phone app | Do your waiting times follow from R7? |
| After a crash | Each total has a version | What makes a repeated write harmless in your design? |
| One busy key | No single key is busy | One product may take 30% of all views. What happens to the task that counts it? |

The last question has no answer in the case study. [Partitioning and hot
partitions](../../learn/system-design/partitioning-and-hot-partitions.mdx) helps.

## Evaluation rubric

| Area | Weak answer | Strong answer |
|---|---|---|
| Requirements | Draws a stream processor first | Defines session and conversion, names the authoritative source for orders, asks about lateness and viewers |
| Estimation | Only events per second | Event rates at the sale peak, state sizes per keyed branch, aggregate row counts, naive versus cached query load |
| Time semantics | Counts by arrival time | Event time, watermarks with a measured bound, early results, allowed lateness, side output |
| Aggregation and serving | Dashboard queries raw events | Pre-aggregates at a documented grain, a serving store chosen for the read pattern, rolled-up top-N |
| Correctness on restart | Claims exactly-once without saying where | Checkpoints plus idempotent upsert or transactional sinks; explains why increments double count |
| Hot keys | Not mentioned | Arithmetic for the viral product; two-phase aggregation or salting |
| Dashboard load | "Add more replicas" | Coalescing, shared cache, push, rate limits, data-driven freshness labels |
| Operations and cost | No cost | Watermark and late-event SLIs, reconciliation, CU per day compared with the nightly batch |
| Trade-offs | One design | Compares minute micro-batch, raw OLAP, materialized views, and processing-time windows with conditions |

## Extensions

1. **Every day, cheaply.** Run the live view on non-sale days at under 100 CU/day. Which metrics
   move to minute micro-batch, and which keep the stream?
2. **Alerting.** Page the trading lead when orders per minute drop 30% below the same minute of the
   last sale for five minutes. How do you avoid paging on a CDC lag?
3. **Bot filtering.** Remove automated traffic from views and conversion without delaying tiles
   beyond NFR-R1.
4. **Revenue.** Add revenue per minute. Which source, which currency handling, and what happens with
   cancellations and refunds that arrive hours later?
5. **Second region.** In a regional failover, where does the stream job restart, from which offsets,
   and what does the dashboard show during the gap?

## Related topics

- [The design method](../../learn/system-design/design-method.mdx)
- [Incremental processing](../../learn/data/incremental-processing.mdx): event time, watermarks and late data.
- [Windows and joins in a stream](../../learn/data/windows-and-stream-joins.mdx)
- [Precomputing results](../../learn/system-design/precomputing-results.mdx)
- [Column storage](../../learn/data/column-storage.mdx)
- [Event streaming with a log](../../learn/software-and-apis/event-streaming.mdx): partitions, offsets and reading again.
- [Caching](../../learn/data/caching.mdx): many viewers, one query.
- [Approximate counting](../../learn/system-design/approximate-counting.mdx): different sessions without a list of them.
- [Data platform exercises](./data-platform-exercises.md), the [CDC pipeline](./cdc-pipeline.md) that produces the order events, and the
  [data lake](./data-lake.md) with the nightly path.

## References

All were checked on 29 December 2026.

- Apache Flink, [Generating watermarks](https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/event-time/generating_watermarks/): bounded lateness and inputs without events.
- Apache Flink, [Stateful stream processing](https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/stateful-stream-processing/): checkpoints and reading again after a crash.
- Apache Druid, [Introduction](https://druid.apache.org/docs/latest/design/), and Apache Pinot, [Introduction](https://docs.pinot.apache.org/): databases for live dashboards.
