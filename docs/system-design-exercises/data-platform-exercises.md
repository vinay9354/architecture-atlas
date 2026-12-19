---
title: Data platform exercises
description: "Ten design exercises for data platforms: data lake, warehouse, real-time analytics, log aggregation, ingestion, CDC, fraud detection, recommendations, search, and big-data processing."
domain: "Architecture problem-solving exercises"
level: Mixed
status: Draft
estimated_time: "40 minutes"
last_verified: 2026-12-17
coverage_ids:
  - D29-T03
tags:
  - system-design-exercises
  - data-engineering-and-analytics
  - messaging-and-streaming
  - data-governance
  - level-2-apply
  - level-3-architect
---

# Data platform exercises

> Application exercises ask "how does a request get its answer?". Data platform exercises ask "how
> does every fact the business produces get somewhere useful, correct, and lawful, and stay there
> only as long as it should?". The answers are pipelines, table layouts, ownership, and
> housekeeping, and the hard part is that data outlives every system that produced it.

!!! abstract "Page facts"
    **Level:** Mixed (each brief is Level 2; the full exercises are Level 3) · **Status:** Draft ·
    **Time:** 40 minutes to read; 30-45 minutes per guided exercise; 60-90 minutes per full exercise ·
    **Last verified:** 2026-12-17

## How to use these exercises

Work every exercise with the [twelve-step design method](design-method.md). Data designs reward
three habits more than application designs do:

- **Rank the sources twice.** Once by bytes, once by sensitivity. The source that dominates storage
  (usually clickstream or logs) is rarely the one that can carry a delivery address or a card number
  into the platform; design for both rankings.
- **Give every dataset an owner, a meaning, and an end date.** A table nobody owns is never fixed, a
  column nobody defined is used three ways, and data with no retention period is kept forever. Write
  those three down before choosing an engine.
- **Do the arithmetic.** The scale figures in each brief are labelled AtlasMart (or case-study
  company) assumptions. Many data platforms are dominated by one number (events a day, files per
  partition, bytes scanned per query); find it before choosing technology.
- **Full exercises** have a problem statement, requirements, scale arithmetic, hints, a reference
  solution, alternatives, failure modes, and a rubric. Four exist: [data lake](data-lake.md),
  [CDC pipeline](cdc-pipeline.md), [real-time analytics](real-time-analytics.md), and
  [recommendation engine](recommendation-engine.md).
- **Guided exercises** are the other six. After the decisions that dominate, each adds worked
  numbers, a strong answer, common mistakes, and a self-check; attempt the design before reading
  them, then grade yourself with the [rubric](#how-to-grade-your-answer). Fraud detection is also
  worked end to end in case study 13, and product search in the search architecture page.

The briefs share AtlasMart's Phase 5 data-platform assumptions: 400,000 daily active users × 40
clickstream events = 16,000,000 events a day (16,000,000 ÷ 86,400 ≈ 185 per second, 4× peak ≈ 740
per second, 1 KB each, about 16 GB a day); 60,000 orders × 3 = 180,000 order lines a day; a managed,
Kafka-compatible event log with 7-day retention; a lakehouse on EU object storage organized as
Bronze, Silver, and Gold. New figures introduced in a brief are marked "assumption".

## Exercises

### Data lake

- **Brief.** Build AtlasMart's analytics platform: clickstream, OMS changes, and tracking events
  landed in Bronze, cleaned and pseudonymized into Silver data products, and aggregated into Gold for
  dashboards, with a catalog, access control, retention, and erasure that the privacy team accepts.
- **Scale to assume.** Clickstream 16 GB a day, OMS changes 60,000 orders × 10 changes × 1 KB =
  0.6 GB (assumption), tracking 480,000 events × 500 B = 0.24 GB: 16.84 GB a day, 95% of it
  clickstream; about 2 TB stored across the layers after retention.
- **Decisions that dominate.** (1) What each layer promises, who reads it, and how long it keeps
  data. (2) Where and how customer identifiers are pseudonymized, and how erasure reaches every
  layer and every old snapshot. (3) Commit interval, compaction, and snapshot expiry, which decide
  whether the platform drowns in small files.
- **Read first.** [Warehouses, lakes, lakehouses, and data mesh](../data-engineering-and-analytics/warehouses-lakes-lakehouses-and-data-mesh.md);
  [Big data processing engines and table formats](../data-engineering-and-analytics/big-data-processing-engines-and-table-formats.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md);
  [Case study 12](../end-to-end-case-studies/cs-12-data-lakehouse-with-batch-and-streaming-ingestion.md).
- **Status.** Full exercise: [Design an analytics data lake](data-lake.md).

### Data warehouse

- **Brief.** Finance and merchandising want one governed source for sales, returns, and margin, with
  definitions that do not change between reports. Design the dimensional model, its load from the
  lakehouse, and the semantic layer the BI tool reads.
- **Scale to assume.** 180,000 order lines a day × 365 = 65.7 million fact rows a year; 7 years
  (assumption) ≈ 460 million rows; at 100 B per compressed fact row (assumption) ≈ 46 GB. Dimensions:
  2,000,000 customers (pseudonymized), 50,000 products (assumption), 12 carriers, a date dimension.
- **Decisions that dominate.** (1) The grain of the sales fact (the order line) and which dimensions
  are conformed across finance, merchandising, and logistics. (2) Slowly changing dimensions: which
  product and customer attributes keep history, and how. (3) Gold tables in the lakehouse versus a
  separate managed warehouse, and where metric definitions live.
- **Worked numbers.** A day loads 180,000 rows × 100 B = 18 MB of compressed facts; a year is
  65.7 million × 100 B ≈ 6.6 GB, which is what a full-year query scans. Daily partitions would give
  365 × 7 = 2,555 partitions of 18 MB; monthly ones give 12 × 7 = 84 of about 65.7 million ÷ 12 ×
  100 B ≈ 548 MB. At 46 GB the engine is not the hard part; the definitions are.
- **A strong answer.**
    - **Grain:** one fact row per order line, plus a returns fact at return-line grain that points at
      the original order line, so margin nets returns without rewriting sales rows.
    - **Conformed dimensions:** date, product, customer (pseudonymous key only), and carrier, shared
      by finance, merchandising, and logistics, each with a named owner.
    - **History:** product category and brand as type 2 (a row per change with valid-from and
      valid-to), so last year's sales stay in last year's category; customer attributes as type 1
      apart from a coarse region, because personal history costs privacy and adds little analysis.
    - **Where it lives:** Gold tables in the lakehouse, because 46 GB does not justify a second copy;
      a separate managed warehouse only if BI concurrency demands it, written down as a revisit
      trigger. Metric definitions ("net revenue" = gross − discounts − returns) live in one
      version-controlled semantic layer that every dashboard reads.
    - **Most often forgotten:** late facts. A return arrives weeks after its sale, so a closed
      month's margin moves; decide whether reports restate the month or book the return when it
      arrives, and snapshot each closed month for finance.
- **Common mistakes.**
    - Grain at the order instead of the order line, which loses product margin and forces allocation
      rules later.
    - Names, emails, or addresses in the customer dimension "for convenience", which copies personal
      data into every BI extract.
    - Each dashboard computing its own revenue, so finance and merchandising disagree at once.
- **Self-check.**
    1. A return for a March order arrives in April: what does March's margin show before and after,
       and who decided that?
    2. A customer is erased: which warehouse rows, snapshots, and extracts change, and how do you
       prove it?
- **Read first.** [OLTP vs OLAP, dimensional modeling, and BI](../data-engineering-and-analytics/oltp-vs-olap-dimensional-modeling-and-bi.md);
  [Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md);
  [Warehouses, lakes, lakehouses, and data mesh](../data-engineering-and-analytics/warehouses-lakes-lakehouses-and-data-mesh.md);
  [Data lake exercise](data-lake.md) (the Gold layer this warehouse builds on).
- **Status.** Guided exercise (this page); full write-up not planned.

### Real-time analytics

- **Brief.** On sale days the trading team wants conversion, revenue per minute, top products, and
  anomalies on a live dashboard within seconds, not tomorrow morning.
- **Scale to assume.** See the full exercise; the driver is the clickstream at 185 events per second
  on average and 740 at peak, joined with order events from the OMS change stream.
- **Decisions that dominate.** (1) Stream processing with windows and watermarks versus frequent
  micro-batches. (2) The serving store for fresh aggregates and how dashboards query it. (3) Late and
  duplicate events: exact counts with exactly-once processing, or approximate counts reconciled
  later against the lakehouse.
- **Read first.** [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md);
  [Batch, streaming, ETL/ELT, and pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md);
  [Big data processing engines and table formats](../data-engineering-and-analytics/big-data-processing-engines-and-table-formats.md).
- **Status.** Full exercise: [Design real-time analytics](real-time-analytics.md).

### Log aggregation

- **Brief.** Collect application logs from every AtlasMart service on the production Kubernetes
  cluster so that engineers can search them during incidents and correlate them with traces. This is
  the operational sibling of the security-focused centralized logging brief in the
  [cloud and enterprise platform exercises](cloud-and-enterprise-platform-exercises.md#centralized-cross-account-logging).
- **Scale to assume.** 400 production pods × 20 log lines per second × 300 B = 2.4 MB/s, so 2.4 ×
  86,400 ≈ 207 GB a day (assumptions); 14 days searchable = 207 × 14 ≈ 2.9 TB hot; 90 days archived ≈
  18.6 TB.
- **Decisions that dominate.** (1) Structured logs, levels, and sampling at the source, so volume is
  decided by design rather than by accident. (2) Full-text indexing versus indexing only labels and
  scanning content, a choice that sets most of the cost. (3) Personal data in logs, and retention per
  log class.
- **Worked numbers.** 400 pods × 20 lines/s = 8,000 lines a second. One pod stuck in a retry loop
  at 1,000 lines/s (assumption) adds 1,000 × 300 B = 0.3 MB/s, 0.3 ÷ 2.4 = 12.5% of the whole
  cluster, which is why per-source limits belong in the design. A 30-minute store outage leaves
  2.4 MB/s × 1,800 s ≈ 4.3 GB to buffer. A full-text index at an assumed 1:1 index-to-data ratio
  (assumption) doubles the 2.9 TB hot tier to about 5.8 TB; label-only indexing stays near 2.9 TB.
- **A strong answer.**
    - **At the source:** JSON lines on stdout with a shared schema (time, service, level, trace and
      span ids, message, a few named fields); DEBUG off in production, switchable per service for a
      bounded time; healthy-request lines sampled.
    - **Collection:** a node-level agent adds Kubernetes metadata as labels, drops fields outside an
      allowlist, rate-limits each pod, and buffers to local disk, so a store outage delays logs
      instead of losing them.
    - **Store:** index labels (service, namespace, level, trace id) and scan compressed content for
      text; full-text indexing only if measured incident queries need it, because it sets most of the
      cost. The trace id in every line links a log search to the trace and back.
    - **Personal data and retention:** no request bodies or delivery addresses, customer ids
      pseudonymized; DEBUG kept briefly, application logs 14 days hot and 90 days archived, and
      security audit logs routed to the separate, immutable
      [centralized logging](cloud-and-enterprise-platform-exercises.md#centralized-cross-account-logging)
      platform instead.
    - **Most often forgotten:** monitoring the pipeline itself: dropped-line counters per agent,
      buffer fill, ingestion lag, and an alert when a service stops sending logs at all.
- **Common mistakes.**
    - Free-text messages that only regular expressions can search, so every incident starts with
      parsing.
    - Audit logs in the same store engineers can delete from.
    - No quota per team, so one noisy service sets everyone's bill.
- **Self-check.**
    1. The store is down for 30 minutes mid-incident: which lines are lost, and where do the other
       4.3 GB wait?
    2. Which field lets an engineer find every line of one customer's failed checkout without logging
       the customer's name?
- **Read first.** [Observability fundamentals: logs, metrics, and traces](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md);
  [Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md);
  [Lab 11: tracing and structured logging](../labs/lab-11-tracing-and-structured-logging.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md);
  [Case study 07](../end-to-end-case-studies/cs-07-centralized-logging-and-security-monitoring.md).
- **Status.** Guided exercise (this page). A buffered, tiered logging pipeline is worked end to end
  for a different company in
  [Case study 07: centralized logging and security monitoring](../end-to-end-case-studies/cs-07-centralized-logging-and-security-monitoring.md).

### Ingestion pipeline

- **Brief.** Suppliers send daily product feeds and carriers send daily invoice files. Design the
  batch ingestion that lands them in the lakehouse, rejects bad files without stopping good ones, and
  can safely re-run any day.
- **Scale to assume.** 300 suppliers × 1 feed a day × 20 MB = 6 GB a day; 12 carriers × 1 invoice
  file a day; 2% of files malformed, so about 300 × 2% = 6 quarantined supplier files a day
  (assumptions).
- **Decisions that dominate.** (1) The landing contract: schema, validation, quarantine, and who is
  told when a file fails. (2) Idempotent loads: file checksums, partition overwrite, and what a re-run
  of last Tuesday does. (3) Orchestration: dependencies between feeds, late files, and backfills.
- **Worked numbers.** 6 GB a day averages 6,000 MB ÷ 86,400 s ≈ 0.07 MB/s, and even arriving within
  one hour it is 6,000 ÷ 3,600 ≈ 1.7 MB/s: volume is not the problem, correctness is. Quarantine runs
  at 6 × 365 = 2,190 supplier files a year, too many for an engineer ticket each, and there are 12 ×
  365 = 4,380 carrier invoice files a year to account for. A 30-day backfill re-reads 30 × 6 GB =
  180 GB, which must overwrite, never append.
- **A strong answer.**
    - **A landing contract per feed:** versioned schema, naming rule, checksum, and an owner on each
      side; files land unchanged in an immutable raw zone keyed by source, business date, and
      checksum, then are validated.
    - **Quarantine per file, not per run:** a bad file moves aside with its validation report and the
      supplier is told automatically; good files continue. A stated row-reject threshold decides
      between loading with rejected rows and quarantining the whole file.
    - **Idempotent loads:** a load ledger keyed by source + business date + checksum; each load
      overwrites its (supplier, business date) partition, so re-running last Tuesday replaces it and
      a duplicate file is a no-op.
    - **Orchestration:** file-arrival sensors, per-feed dependencies, and a backfill command over a
      date range, as in the [job scheduler exercise](job-scheduler.md).
    - **Most often forgotten:** absence alerts. A feed that never arrives raises no error, so every
      feed needs an expected-by time and an alert when it passes.
- **Common mistakes.**
    - Appending on load, so any re-run doubles the rows.
    - One bad supplier file failing the whole nightly run.
    - Taking the business date from the arrival time instead of the file's content or naming rule.
- **Self-check.**
    1. Supplier 17 resends a corrected Tuesday file on Thursday: what does each layer hold afterwards?
    2. How does carrier finance learn that one of the 12 invoice files did not arrive?
- **Read first.** [Batch, streaming, ETL/ELT, and pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md);
  [Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md);
  [Storage architecture](../databases-and-storage/storage-architecture.md);
  [Job scheduler exercise](job-scheduler.md).
- **Status.** Guided exercise (this page); full write-up not planned.

### CDC pipeline

- **Brief.** Stream every change in the OMS PostgreSQL database into the AtlasMart event log and on
  into the lakehouse, without harming a 12-year-old monolith that another team owns.
- **Scale to assume.** See the full exercise; the base volume is 60,000 orders and 180,000 order
  lines a day from the OMS.
- **Decisions that dominate.** (1) The initial snapshot and the handover to streaming without gaps
  or duplicates. (2) Ordering, deletes, and schema changes as they reach consumers. (3) Replication
  slot safety: what happens to the OMS disk when the pipeline stops.
- **Read first.** [Relational databases and SQL internals](../databases-and-storage/relational-databases-and-sql-internals.md);
  [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md);
  [Case study 09](../end-to-end-case-studies/cs-09-hybrid-migration-with-private-connectivity.md)
  (logical replication during a migration).
- **Status.** Full exercise: [Design a CDC pipeline](cdc-pipeline.md).

### Fraud detection

- **Brief.** Halvane Pay (fictional), an online payment service provider for small merchants, must
  score each payment for fraud before it is authorized, using the payer's and merchant's recent
  behaviour, and learn from chargebacks that arrive weeks later.
- **Scale to assume.** See case study 13 for Halvane Pay's assumed volumes and latency budget. Every
  rule, score, and rate there is illustrative, not taken from any real company; regulation depends on
  jurisdiction, so ask counsel.
- **Decisions that dominate.** (1) Synchronous scoring inside the authorization latency budget, and
  whether to fail open or closed when the scorer is slow. (2) Features over sliding windows (payments
  per card in the last hour): stream-processor state or an online feature store. (3) The feedback
  loop: delayed labels, rule and model changes, and who approves them.
- **Worked numbers (from case study 13).** 4,000,000 authorizations a day ÷ 86,400 ≈ 46/s; the busiest
  hour is 9% × 4,000,000 ÷ 3,600 = 100/s; the seasonal peak 3 × 100 = 300/s; design capacity 2 × 300 =
  600/s. Each score reads 5 keys in one batched read, so 5 × 600 = 3,000 feature reads/s at design
  capacity, inside a 150 ms caller deadline whose step p99s sum to 70 ms.
- **A strong answer.**
    - **Synchronous scoring with a deadline:** the authorization service calls the scorer with the
      150 ms deadline and applies a written fallback per merchant tier when no answer comes, instead
      of one global fail-open or fail-closed rule.
    - **Streaming features:** a stream processor keeps windowed aggregates per card, merchant, and
      device in an in-memory online store; the scorer reads them in one batched call and never
      queries the payments database.
    - **Decision records:** every score stores its feature values, model and rule versions, and
      reasons, so a dispute or audit months later can replay it. The scorer sees card tokens, never
      card numbers.
    - **Feedback loop:** chargebacks and confirmed-fraud labels join decision records weeks later;
      models retrain only on matured labels; rule and model changes run in shadow mode first and need
      a named approver.
    - **Most often forgotten:** analyst capacity. The review band must fit what people can work; case
      study 13 sizes 800 review cases a day for about 8 analysts.
- **Common mistakes.**
    - Velocity features computed by querying the transactional database at request time, competing
      with authorization writes at 600/s.
    - Training on labels that have not matured, so recent fraud looks like good traffic.
    - No written fallback, so a slow scorer becomes either an outage or an open door.
- **Self-check.**
    1. The feature store's reads slow to 300 ms: what do authorizations experience in the first
       minute, and in the second?
    2. What evidence shows why one payment was declined six months ago?
- **Read first.** [Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md);
  [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md);
  [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md);
  [Banking and finance](../industry-architectures/banking-and-finance.md#fraud-and-financial-crime-controls)
  (fraud and financial-crime controls).
- **Status.** Guided exercise (this page). Worked end to end in
  [Case study 13: real-time fraud detection pipeline](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md).

### Recommendation engine

- **Brief.** Add "customers also bought" on product pages and a personalized home page to AtlasMart,
  trained on pseudonymized clickstream and orders from the lakehouse.
- **Scale to assume.** 400,000 DAU × 10 recommendation requests each = 4,000,000 a day ≈ 46 per
  second, × 4 ≈ 185 at peak; 50,000 products; precomputed top-20 lists for 2,000,000 customers × 20
  × 8 B per product id = 320 MB (assumptions).
- **Decisions that dominate.** (1) Batch precomputation versus real-time scoring per request, and how
  fresh "recently viewed" must be. (2) Training data from pseudonymized Silver tables, and how erasure
  and retention reach features and models. (3) Cold start, feedback loops, and evaluation offline
  versus with controlled experiments.
- **Read first.** [Data lake exercise](data-lake.md); [Warehouses, lakes, lakehouses, and data mesh](../data-engineering-and-analytics/warehouses-lakes-lakehouses-and-data-mesh.md);
  [Caching architecture](../databases-and-storage/caching-architecture.md);
  [Classical machine learning](../ai-ml-foundations/classical-machine-learning.md);
  [ML lifecycle](../ai-ml-foundations/ml-lifecycle.md).
- **Status.** Full exercise: [Design a recommendation engine](recommendation-engine.md).

### Search platform

- **Brief.** Product search for AtlasMart: typo tolerance, facets (brand, size, price), ranking that
  merchandising can tune, and prices and stock levels in results that are never more than a minute
  stale.
- **Scale to assume.** 50,000 products × 8 KB per search document = 400 MB of source documents;
  400,000 DAU × 6 searches = 2,400,000 searches a day ≈ 28 per second, × 5 ≈ 140 at an ordinary
  peak (the e-commerce page's factor); 180,000 stock changes from order lines (60,000 × 3) plus 10,000 catalogue and price updates
  ≈ 190,000 updates a day ≈ 2.2 per second (figures shared with the e-commerce page).
- **Decisions that dominate.** (1) A dedicated search engine with an inverted index versus the
  database's full-text search. (2) The index update path (events or CDC from the catalogue and
  inventory) and full reindexing without downtime. (3) Who owns relevance, and how a ranking change is
  measured before it ships.
- **Worked numbers.** 400 MB of source documents fits in one node's memory, so index size does not
  drive the design; freshness and relevance do. 190,000 updates ÷ 86,400 ≈ 2.2/s, × 5 ≈ 11/s at
  peak, each a small price or stock change; if the index holds only an in-stock flag, the search
  architecture page's 5% transition rate cuts the stock share to about 9,000 a day. With that page's
  assumption that one node serves 150 queries/s at 70% CPU, this brief's 140/s ordinary peak is
  140 ÷ 150 ≈ 0.93 of a node, so replicas here buy availability; the sale-day peak of 420/s is what
  forces more nodes.
- **A strong answer.**
    - **Engine:** a dedicated search engine with an inverted index, language analyzers, fuzzy
      matching for typos, and facet aggregations; the catalogue database stays the source of truth.
      Database full-text search lacks tunable ranking and fast facets for this query mix.
    - **Two update paths:** catalogue text changes flow as events or CDC and are batched into the
      index within seconds; price and stock either use cheap partial updates or are filtered in the
      index (in stock, yes or no) and shown from the pricing and inventory services at render time,
      which keeps results inside the one-minute staleness limit.
    - **Reindexing:** build a new index beside the live one, replay updates from the event-log
      offset at which the build started, then switch a read alias atomically; keep the old index for
      rollback.
    - **Relevance ownership:** merchandising owns boosts and synonyms through reviewed configuration;
      each change is scored offline against a judged query set, then A/B tested on click-through and
      conversion before rollout.
    - **Most often forgotten:** monitoring zero-result and low-click queries, which is where missing
      synonyms, spelling variants, and absent products show up.
- **Common mistakes.**
    - `LIKE '%term%'` queries on the catalogue database, which cannot use an ordinary index and give
      no ranking.
    - Updating the index inside the catalogue's write transaction, so a slow index slows every edit.
    - Reindexing in place, so shoppers see a half-built index for hours.
- **Self-check.**
    1. A price changes at 12:00:00: list every hop until search results show it, with a time for
       each, and check the total against one minute.
    2. Merchandising boosts a brand for a weekend: how is the change reviewed, measured, and
       reverted?
- **Read first.** [NoSQL databases](../databases-and-storage/nosql-databases.md) (search stores);
  [Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md);
  [Caching architecture](../databases-and-storage/caching-architecture.md);
  [Search architecture](../emerging-architectures/search-architecture.md);
  [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md);
  [E-commerce architecture](../industry-architectures/e-commerce.md) (search versus the catalogue
  store).
- **Status.** Guided exercise (this page); full write-up not planned. The
  [search architecture](../emerging-architectures/search-architecture.md) page works AtlasMart
  product search end to end with sale-day numbers.

### Big-data processing

- **Brief.** Analytics changes the definition of a session (30 minutes of inactivity becomes 20).
  Recompute sessions and every Gold table that depends on them over the 13 months of Silver
  clickstream, without delaying the daily 07:00 builds.
- **Scale to assume.** 16 GB × 395 days = 6,320 GB of raw-equivalent input (about 1.6 TB stored at
  the data lake's 25% compression); at the data lake's illustrative 2 GB per vCPU-hour, 6,320 ÷ 2 =
  3,160 vCPU-hours ≈ 3,160 CU, which is 49 hours on 64 vCPU or about 12 hours on 256 vCPU for the same
  cost.
- **Decisions that dominate.** (1) Partitioning and skew: a bot session with millions of events
  lands on one task. (2) Cluster size, preemptible capacity, and checkpointing so a lost node does not
  restart the whole job. (3) Idempotent partition overwrites and the cutover of downstream Gold
  tables so dashboards never mix old and new definitions.
- **Worked numbers.** One month of input is 6,320 GB ÷ 13 ≈ 486 GB, so 486 ÷ 2 ≈ 243 vCPU-hours,
  about 243 ÷ 64 ≈ 3.8 hours on 64 vCPU: small enough to run a month at a time away from the nightly
  window and checkpoint at month boundaries. Skew: one bot session of 5,000,000 events (assumption)
  is 5,000,000 × 1 KB = 5 GB on one task, 5 ÷ 2 = 2.5 vCPU-hours on a single core while the rest of
  its stage finishes in minutes.
- **A strong answer.**
    - **New tables, not overwrites:** write `sessions_v2` and versioned Gold tables beside the
      current ones, so v1 keeps serving dashboards until cutover and the two can be compared.
    - **Partition the backfill:** one month at a time with idempotent partition overwrites, so a
      failed month reruns alone and a lost node costs one task, not the job.
    - **Handle skew explicitly:** filter or cap known bot traffic before sessionization, and salt
      the heaviest user keys so no single task carries gigabytes.
    - **Isolate capacity:** a separate cluster or queue at lower priority, preemptible workers for
      stateless stages, so the 07:00 builds keep their capacity. The CU total is the same at 12 or
      49 hours, so the deadline, not the price, picks the cluster size.
    - **Cut over together:** use lineage to list every Gold table that depends on sessions, validate
      v2 against v1, then switch them all in one step (views or table pointers), showing the
      definition version on dashboards.
    - **Most often forgotten:** telling people. Session counts change on the switch date; annotate
      dashboards and keep v1 queryable for a comparison period.
- **Common mistakes.**
    - One 3,160 vCPU-hour job that restarts from zero when it fails at hour 40.
    - Overwriting sessions in place, so for days some dashboards use the old definition and some the
      new.
    - Sizing by the average partition and ignoring the one huge bot key.
- **Self-check.**
    1. The job fails in month 9: what reruns, and what do dashboards show meanwhile?
    2. How do you show analytics that v2 differs from v1 only because of the 20-minute rule?
- **Read first.** [Big data processing engines and table formats](../data-engineering-and-analytics/big-data-processing-engines-and-table-formats.md);
  [Batch, streaming, ETL/ELT, and pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md);
  [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md);
  [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md).
- **Status.** Guided exercise (this page); full write-up not planned.

## How to grade your answer

Score your design on each dimension, for guided and full exercises alike. "Strong" on every row is
rare; aim to know which rows are weak and why.

| Dimension | Weak | Adequate | Strong |
|---|---|---|---|
| Requirements and numbers | Starts from tools; no arithmetic | Restates the brief's scale and derives rates and storage | Finds the one number that dominates (bytes, files, bad files, scanned bytes, skew) and lets it drive the choices |
| Data model | Tables named; grain and keys unstated | Grain, keys, and partitioning stated | Grain, keys, partitioning, history handling, and an owner, meaning, and end date per dataset |
| Scaling | "The cluster autoscales" | Sizes the main stage for the peak | Sizes for peak and skew, separates backfills from daily work, and names the first bottleneck |
| Failure handling | Retries everything | Idempotent re-runs and an alert when a job fails | Idempotent re-runs, quarantine, absence alerts, buffering, and a stated behaviour for each upstream outage |
| Security and privacy | Not mentioned | Access control on the stores | Pseudonymization at entry, field allowlists, retention per class, and an erasure path through every layer and snapshot |
| Cost | Not mentioned | A monthly total | Cost per driver (storage, index, scan, compute hours) and the lever that changes each |
| Trade-offs | One option presented as the answer | Names the rejected alternative | Names the rejected alternative, why it lost, and the measurement that would reverse the choice |

## How the exercises map to the curriculum

**Figure 1 — Which domains each data platform exercise practises.** Each arrow points from an
exercise to a domain whose ideas it exercises most heavily.

```mermaid
flowchart LR
    subgraph EX["Data platform exercises"]
        DL["Data lake"]
        DW["Data warehouse"]
        RT["Real-time analytics"]
        LA["Log aggregation"]
        IP["Ingestion pipeline"]
        CD["CDC pipeline"]
        FD["Fraud detection"]
        RE["Recommendation engine"]
        SP["Search platform"]
        BD["Big-data processing"]
    end
    subgraph DOM["Curriculum domains"]
        D04["D04 Distributed systems"]
        D06["D06 Databases and storage"]
        D07["D07 Data engineering"]
        D08["D08 Messaging and streaming"]
        D12["D12 Security"]
        D15["D15 Observability"]
        D17["D17 FinOps"]
        D20["D19-D20 AI and ML"]
    end
    DL --> D07
    DL --> D12
    DW --> D07
    DW --> D06
    RT --> D08
    RT --> D07
    LA --> D15
    LA --> D17
    IP --> D07
    CD --> D06
    CD --> D08
    FD --> D08
    FD --> D20
    RE --> D20
    RE --> D07
    SP --> D06
    SP --> D08
    BD --> D07
    BD --> D04
```

How to read it: data engineering (D07) receives arrows from half the exercises and messaging and
streaming (D08) from four, which is the point of this group: most data platform problems are
decided by how data moves and is stored, before any engine is chosen. The AI box points at the
[AI and ML foundations](../ai-ml-foundations/index.md) pages, where fraud and recommendation models
are trained and evaluated.

| Exercise | Main domains | Secondary domains |
|---|---|---|
| Data lake | D07 Data engineering, D12 Security | D06 Storage, D17 FinOps |
| Data warehouse | D07 Data engineering, D06 Databases | D12 Security (pseudonymized dimensions) |
| Real-time analytics | D08 Messaging and streaming, D07 Data engineering | D14 Performance |
| Log aggregation | D15 Observability | D17 FinOps (index cost), D12 Security (personal data in logs) |
| Ingestion pipeline | D07 Data engineering | D06 Storage, D13 Reliability (re-runs) |
| CDC pipeline | D06 Databases, D08 Messaging and streaming | D04 Distributed systems (ordering), D18 Migration |
| Fraud detection | D08 Messaging and streaming, D19-D20 AI and ML | D12 Security, D04 Distributed systems, D26 Industry (banking) |
| Recommendation engine | D19-D20 AI and ML, D07 Data engineering | D06 Caching, D12 Privacy |
| Search platform | D06 Databases, D08 Messaging and streaming | D14 Performance, D27 Emerging (search architecture) |
| Big-data processing | D07 Data engineering, D04 Distributed systems | D17 FinOps |

## Review notes

- Canonical page for D29-T03, status Draft (moved from Outline on 2026-12-17): every inventory item
  (data lake, data warehouse, real-time analytics, log aggregation, ingestion pipeline, CDC pipeline,
  fraud detection, recommendation engine, search platform, big-data processing) has a brief, a
  stated scale, three dominating decisions, reading, and a status. Full exercises exist for the data
  lake, the CDC pipeline, real-time analytics, and the recommendation engine. The other six are
  guided exercises on this page.
- Draft changes: worked numbers, a strong answer, common mistakes, and a self-check added to the
  six guided exercises; a grading rubric added; status lines changed from "planned" to guided or
  linked (case study 13 for fraud, case study 07 for log aggregation, the search architecture page
  for search, the banking page for fraud controls); "planned" reading replaced with the retrieval and
  search pages; the AI domains in the mapping are no longer marked planned. Every brief and every
  number from the Outline is unchanged.
- Collection pages have no knowledge check and no references table by design; sources live on the
  full exercise pages and the topic pages they link.
- Phase 5 assumptions used as given: 16,000,000 clickstream events a day, 185/s and 740/s, 1 KB,
  16 GB; 180,000 order lines; the event log; the Bronze/Silver/Gold lakehouse. The data lake brief's
  0.6 GB of OMS changes, 50,000 products, 25% compression, 13-month Silver clickstream, and 2 GB per
  vCPU-hour come from the data lake exercise and are reused here so the numbers agree.
- New assumptions introduced in the briefs: 7-year history and 100 B per fact row (warehouse); 400
  pods × 20 lines/s × 300 B with 14 days hot and 90 days archived (log aggregation); 300 suppliers ×
  20 MB, 12 carrier invoice files, 2% malformed (ingestion); 10 recommendation requests per DAU,
  top-20 lists, 8 B ids (recommendations); a 30 to 20 minute session change and 64- and 256-vCPU
  clusters (big-data processing). Reviewer: recheck 207 GB a day (2.4 MB/s × 86,400), 2.9 TB and
  18.6 TB, 460 million rows and 46 GB, 46/s and 185/s, 320 MB, 3,160 vCPU-hours,
  49 h and 12.3 h.
- New assumptions in the Draft additions: a 1,000 lines/s runaway pod and a 1:1 full-text
  index-to-data ratio (log aggregation); a 5,000,000-event bot session (big-data processing).
  Everything else in the worked numbers is arithmetic on the briefs, case study 13's H-1 to H-11, or
  the search architecture page's 150 queries/s per node and 420/s sale-day peak. Reviewer: recheck
  18 MB, 6.6 GB, 2,555 and 84 partitions, 548 MB; 8,000 lines/s, 12.5%, 4.3 GB, 5.8 TB; 0.07 and
  1.7 MB/s, 2,190 and 4,380 files, 180 GB; 486 GB, 243 vCPU-hours, 3.8 h, 5 GB, 2.5 vCPU-hours;
  400 MB, 28/s and 140/s (×5, as on the e-commerce page), 190,000 updates, 2.2/s and 11/s, 0.93
  of a node.
- The search brief now uses the figures shared with the e-commerce page and the application search
  brief (8 KB documents, 6 searches per DAU, 10,000 catalogue and price updates on an ordinary day,
  stock changes from 180,000 order lines); its Outline figures (10 KB, 5 searches, 20 changes per
  product a day) were replaced on 2026-12-17 so all three pages agree.
- The CDC and real-time analytics scale lines defer to their full exercises (written in parallel) to
  avoid contradicting them; check they quote the same base volumes. The fraud brief defers to case
  study 13 for Halvane Pay's figures for the same reason.
- Figure 1 uses two subgraphs in a `flowchart LR` like the other collection pages; check it renders
  legibly at phone width.
