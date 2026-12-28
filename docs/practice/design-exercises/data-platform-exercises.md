---
title: "Data platform exercises"
description: "Ten design exercises for data platforms: data lake, warehouse, real-time analytics, log aggregation, ingestion, CDC, fraud detection, recommendations, search, and big-data processing."
level: mixed
minutes: 40
checked: 2026-12-17
---

> Application exercises ask "how does a request get its answer?". Data platform exercises ask "how
> does every fact the business produces get somewhere useful, correct, and lawful, and stay there
> only as long as it should?". The answers are pipelines, table layouts, ownership, and
> housekeeping, and the hard part is that data outlives every system that produced it.

## How to use these exercises

Work every exercise with the [twelve-step design method](../../learn/system-design/design-method.md). Data designs reward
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
  solution, alternatives, failure modes, and a rubric. Four exist: [data lake](./data-lake.md),
  [CDC pipeline](./cdc-pipeline.md), [real-time analytics](./real-time-analytics.md), and
  [recommendation engine](./recommendation-engine.md).
- **Guided exercises** are the other six. After the decisions that dominate, each adds worked
  numbers, a strong answer, common mistakes, and a self-check; attempt the design before reading
  them, then grade yourself with the [rubric](#how-to-grade-your-answer). Fraud detection is also
  worked end to end in case study 13, and product search in the search architecture page.

The briefs share AtlasMart's data-platform assumptions: 400,000 daily active users × 40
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
- **Read first.** [Warehouses, lakes, lakehouses, and data mesh](../../learn/data/warehouses-lakes-and-lakehouses.md);
  [Big data processing engines and table formats](../../learn/data/processing-engines-and-table-formats.md);
  [Data security and privacy](../../learn/networking-and-security/data-security-and-privacy.md);
  [Case study 12](../../case-studies/data-lakehouse-with-batch-and-streaming-ingestion.md).
- **Status.** Full exercise: [Design an analytics data lake](./data-lake.md).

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
- **Read first.** [OLTP vs OLAP, dimensional modeling, and BI](../../learn/data/analytics-and-dimensional-modeling.md);
  [Data modeling, metadata, and data governance](../../learn/data/data-modeling-and-governance.md);
  [Warehouses, lakes, lakehouses, and data mesh](../../learn/data/warehouses-lakes-and-lakehouses.md);
  [Data lake exercise](./data-lake.md) (the Gold layer this warehouse builds on).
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
- **Read first.** [Event streaming and log-based architecture](../../learn/software-and-apis/event-streaming.md);
  [Batch, streaming, ETL/ELT, and pipelines](../../learn/data/data-pipelines.md);
  [Big data processing engines and table formats](../../learn/data/processing-engines-and-table-formats.md).
- **Status.** Full exercise: [Design real-time analytics](./real-time-analytics.md).

### Log aggregation

- **Brief.** Collect application logs from every AtlasMart service on the production Kubernetes
  cluster so that engineers can search them during incidents and correlate them with traces. This is
  the operational sibling of the security-focused centralized logging brief in the
  [cloud and enterprise platform exercises](./cloud-and-enterprise-platform-exercises.md#centralized-cross-account-logging).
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
      [centralized logging](./cloud-and-enterprise-platform-exercises.md#centralized-cross-account-logging)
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
- **Read first.** [Observability fundamentals: logs, metrics, and traces](../../learn/reliability-and-operations/logs-metrics-and-traces.md);
  [Monitoring, alerting, and on-call](../../learn/reliability-and-operations/monitoring-and-alerting.md);
  [Lab 11: tracing and structured logging](../labs/lab-11-tracing-and-structured-logging.md);
  [Data security and privacy](../../learn/networking-and-security/data-security-and-privacy.md);
  [Case study 07](../../case-studies/centralized-logging-and-security-monitoring.md).
- **Status.** Guided exercise (this page). A buffered, tiered logging pipeline is worked end to end
  for a different company in
  [Case study 07: centralized logging and security monitoring](../../case-studies/centralized-logging-and-security-monitoring.md).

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
      date range, as in the [job scheduler exercise](./job-scheduler.md).
    - **Most often forgotten:** absence alerts. A feed that never arrives raises no error, so every
      feed needs an expected-by time and an alert when it passes.
- **Common mistakes.**
    - Appending on load, so any re-run doubles the rows.
    - One bad supplier file failing the whole nightly run.
    - Taking the business date from the arrival time instead of the file's content or naming rule.
- **Self-check.**
    1. Supplier 17 resends a corrected Tuesday file on Thursday: what does each layer hold afterwards?
    2. How does carrier finance learn that one of the 12 invoice files did not arrive?
- **Read first.** [Batch, streaming, ETL/ELT, and pipelines](../../learn/data/data-pipelines.md);
  [Data modeling, metadata, and data governance](../../learn/data/data-modeling-and-governance.md);
  [Storage architecture](../../learn/data/storage.md);
  [Job scheduler exercise](./job-scheduler.md).
- **Status.** Guided exercise (this page); full write-up not planned.

### CDC pipeline

- **Brief.** Stream every change in the OMS PostgreSQL database into the AtlasMart event log and on
  into the lakehouse, without harming a 12-year-old monolith that another team owns.
- **Scale to assume.** See the full exercise; the base volume is 60,000 orders and 180,000 order
  lines a day from the OMS.
- **Decisions that dominate.** (1) The initial snapshot and the handover to streaming without gaps
  or duplicates. (2) Ordering, deletes, and schema changes as they reach consumers. (3) Replication
  slot safety: what happens to the OMS disk when the pipeline stops.
- **Read first.** [Relational databases and SQL internals](../../learn/data/relational-databases.md);
  [Event streaming and log-based architecture](../../learn/software-and-apis/event-streaming.md);
  [Case study 09](../../case-studies/hybrid-migration-with-private-connectivity.md)
  (logical replication during a migration).
- **Status.** Full exercise: [Design a CDC pipeline](./cdc-pipeline.md).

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
- **Read first.** [Event-driven architecture](../../learn/software-and-apis/event-driven-architecture.md);
  [Event streaming and log-based architecture](../../learn/software-and-apis/event-streaming.md);
  [Transactions, sagas, and delivery guarantees](../../learn/distributed-systems/transactions-and-sagas.md);
  [Banking and finance](../../learn/enterprise-and-industry/banking-and-finance.md#fraud-and-financial-crime-controls)
  (fraud and financial-crime controls).
- **Status.** Guided exercise (this page). Worked end to end in
  [Case study 13: real-time fraud detection pipeline](../../case-studies/real-time-fraud-detection-pipeline.md).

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
- **Read first.** [Data lake exercise](./data-lake.md); [Warehouses, lakes, lakehouses, and data mesh](../../learn/data/warehouses-lakes-and-lakehouses.md);
  [Caching architecture](../../learn/data/caching.md);
  [Classical machine learning](../../learn/ai-and-machine-learning/classical-machine-learning.md);
  [ML lifecycle](../../learn/ai-and-machine-learning/ml-lifecycle.md).
- **Status.** Full exercise: [Design a recommendation engine](./recommendation-engine.md).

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
- **Read first.** [NoSQL databases](../../learn/data/nosql-databases.md) (search stores);
  [Event-driven architecture](../../learn/software-and-apis/event-driven-architecture.md);
  [Caching architecture](../../learn/data/caching.md);
  [Search architecture](../../learn/enterprise-and-industry/search-architecture.md);
  [Retrieval, hybrid search, and reranking](../../learn/generative-ai/retrieval-and-reranking.md);
  [E-commerce architecture](../../learn/enterprise-and-industry/e-commerce.md) (search versus the catalogue
  store).
- **Status.** Guided exercise (this page); full write-up not planned. The
  [search architecture](../../learn/enterprise-and-industry/search-architecture.md) page works AtlasMart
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
- **Read first.** [Big data processing engines and table formats](../../learn/data/processing-engines-and-table-formats.md);
  [Batch, streaming, ETL/ELT, and pipelines](../../learn/data/data-pipelines.md);
  [Scaling, partitioning, and replication](../../learn/distributed-systems/partitioning-and-replication.md);
  [Cloud cost models and FinOps](../../learn/reliability-and-operations/cloud-cost.md).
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

```mermaid title="Which domains each data platform exercise practises"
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
        D04["Distributed systems"]
        D06["Databases and storage"]
        D07["Data engineering"]
        D08["Messaging and streaming"]
        D12["Security"]
        D15["Observability"]
        D17["FinOps"]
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

How to read it: data engineering receives arrows from half the exercises and messaging and
streaming from four, which is the point of this group: most data platform problems are
decided by how data moves and is stored, before any engine is chosen. The AI box points at the
[AI and ML foundations](../../learn/ai-and-machine-learning/index.md) pages, where fraud and recommendation models
are trained and evaluated.

| Exercise | Main domains | Secondary domains |
|---|---|---|
| Data lake | Data engineering, Security | Storage, FinOps |
| Data warehouse | Data engineering, Databases | Security (pseudonymized dimensions) |
| Real-time analytics | Messaging and streaming, Data engineering | Performance |
| Log aggregation | Observability | FinOps (index cost), Security (personal data in logs) |
| Ingestion pipeline | Data engineering | Storage, Reliability (re-runs) |
| CDC pipeline | Databases, Messaging and streaming | Distributed systems (ordering), Migration |
| Fraud detection | Messaging and streaming, [machine learning](../../learn/ai-and-machine-learning/index.md)-AI and ML | Security, Distributed systems, Industry (banking) |
| Recommendation engine | [machine learning](../../learn/ai-and-machine-learning/index.md)-AI and ML, Data engineering | Caching, Privacy |
| Search platform | Databases, Messaging and streaming | Performance, Emerging (search architecture) |
| Big-data processing | Data engineering, Distributed systems | FinOps |
