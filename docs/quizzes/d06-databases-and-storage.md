---
title: "Quiz: Database, storage, and caching architecture (D06)"
description: "Twelve self-assessment questions across three levels for databases, storage, and caching, with hidden answers and links back to the pages."
domain: "Database, storage, and caching architecture"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - databases-and-storage
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Database, storage, and caching architecture (D06)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use the
Tracking Event Store, the Status Cache, and AtlasMart's storage map from the D06 pages; nothing here
tests product names, limits, or prices.

!!! abstract "Quiz facts"
    **Covers:** D06-T01 to D06-T05 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** A large table has an index on the column a query filters on, yet the plan shows a sequential
scan. Give three reasons this can happen, and explain why stale statistics can produce a bad plan even
when every index is right.

??? success "Answer"
    The predicate may not be index-usable (a function on the column, a type mismatch, a leading
    wildcard); the column may have low selectivity, so the query returns enough of the table that
    scanning is cheaper; or the planner estimates it so. The planner never reads the data, only
    statistics about it, so after a bulk load its row estimates can be far off, and a join strategy
    chosen on a wrong estimate is usually the real problem. Compare estimated and actual rows.
    ([Relational databases and SQL internals](../databases-and-storage/relational-databases-and-sql-internals.md))

**2.** Why is a NoSQL data model designed from the access patterns rather than from the entities, and
why is the choice of partition key close to irreversible?

??? success "Answer"
    The key layout is the only index the store maintains for free: an efficient query must name one
    partition key value, and anything else is a scan or an extra index. So the hot questions, with
    their rates, decide the keys. Changing the partition key later means writing every item again
    under new keys, through a backfill and a dual-write period. Unsupported questions get a named home
    (an index, a search index, an analytics copy).
    ([NoSQL databases](../databases-and-storage/nosql-databases.md))

**3.** Distinguish a crash-consistent from an application-consistent snapshot, and explain why
neither a snapshot nor replication is, on its own, a backup.

??? success "Answer"
    Crash-consistent captures the disk as if the power were cut; a database with a write-ahead log
    recovers from it, but only if the data and log volumes were captured at the same instant.
    Application-consistent tells the application to flush and mark a consistent point first, so it
    restores without crash recovery. Replication copies deletions and corruption faithfully, and a
    snapshot in the same account dies with it; a backup needs an independent, locked, cross-region,
    restore-tested copy.
    ([Storage architecture](../databases-and-storage/storage-architecture.md))

**4.** Compare cache-aside, write-through, and write-behind by when a write reaches the database. Which
one makes the cache part of the durability story, and what does that demand?

??? success "Answer"
    Cache-aside: the application writes the database and then deletes the cache entry. Write-through:
    every write goes to the cache and synchronously to the database, so written keys are never staler
    than the source. Write-behind: the cache acknowledges and the database is updated later, often in
    batches. Only write-behind puts unflushed writes solely in the cache, so it needs a durable write
    log or an explicit tolerance for losing them.
    ([Caching architecture](../databases-and-storage/caching-architecture.md))

## Level 2 — Apply

**5.** The Tracking API scales to 9 pods plus 1 rollout surge, each with a pool of 10; the Event
Processor runs 2 plus 1 surge with pools of 5; 10 connections are reserved for migrations and on-call.
With 20% headroom, what must the primary's connection limit C be (r = reserved slots)? How many are
busy at peak if 210 reads/s and 70 events/s each hold a connection for 5 ms? What does a central pooler
with 20 server connections change?

??? success "Answer"
    Direct total = 10 × 10 + 3 × 5 + 10 = 125. The rule 125 ≤ 0.8 × (C − r) gives C ≥ 157 + r. Busy:
    210 × 0.005 + 70 × 0.005 = 1.05 + 0.35 = 1.4, so over 98% of the 125 sit idle and all 115
    application connections reconnect at once after a failover. With the pooler, 20 + 10 = 30 ≤
    0.8 × (C − r), so C ≥ 38 + r, and a failover reconnects 20 server connections, at the cost of a hop
    and transaction-mode rules.
    ([Advanced database architecture](../databases-and-storage/advanced-database-architecture.md))

**6.** The log archive receives 300 GB of logs a day, compressed 5:1 and kept one year. Using the
page's illustrative rates (standard 0.05, archive 0.005 CU per GB-month), compare keeping everything in
standard with 30 days in standard and the rest in archive. What condition makes the cheaper policy
safe?

??? success "Answer"
    300 ÷ 5 = 60 GB a day; 60 × 365 = 21,900 GB held. All standard: 21,900 × 0.05 = 1,095 CU/month.
    Tiered: 60 × 30 = 1,800 GB in standard (90 CU) plus 20,100 GB in archive (20,100 × 0.005 = 100.5
    CU) = 190.5 CU, a saving of 1 − 190.5 ÷ 1,095 ≈ 83%. It is safe only if investigators rarely need
    logs older than 30 days, because archive reads need a restore step and retrieval charges.
    ([Storage architecture](../databases-and-storage/storage-architecture.md))

**7.** In the 50× scenario (3,500 scan events/s), a support index is keyed `CAR#<carrier>#<day>` across
12 carriers, and carrier-a carries 40% of sale-day events. With a 500 writes/s per-partition design
budget, how hot is carrier-a's key, how many write shards do you choose, and what do readers pay?

??? success "Answer"
    0.40 × 3,500 = 1,400 writes/s against an even share of 3,500 ÷ 12 ≈ 292/s (4.8× its share), and
    1,400 ÷ 500 = 2.8× over budget. Three or four suffixes look sufficient on paper (467 or 350/s), but
    suffixes share physical partitions with other keys, so choose 8: 1,400 ÷ 8 = 175/s, 35% of budget.
    Readers of the logical key now issue 8 queries and merge, acceptable for a query run a few times
    an hour; a calculated suffix lets a reader who knows the shipment go straight to one.
    ([NoSQL databases](../databases-and-storage/nosql-databases.md))

**8.** 300,000 shipments are in transit; each is read about 4 times and scanned about 1.6 times a day,
hours apart, and cached for 30 s with delete-on-write. Estimate the average read and write rates on
the database, the cache's working set at 4 KB per entry, and what the cache is really for.

??? success "Answer"
    Reads: 300,000 × 4 ÷ 86,400 ≈ 14 per second; writes: 300,000 × 1.6 ÷ 86,400 ≈ 5.6 per second.
    Working set: 300,000 × 4 KB ≈ 1.2 GB, about 1.8 GB with overhead, one small node. Because reads of
    one shipment are hours apart, a 30 s entry has almost always expired, so the average read misses;
    the database is sized for these tens of reads per second. The cache protects bursts: refreshes, a
    notification wave, the sale-day 210 reads/s, and a viral order at 150 reads/s on one key.
    ([Caching architecture](../databases-and-storage/caching-architecture.md))

## Level 3 — Architect

**9.** A new feature lets customers book a delivery slot, and each slot may hold at most 20 bookings.
Two requests each count 19 bookings and insert one. Design how the invariant is enforced.

??? success "Answer"
    A strong answer names the anomaly: write skew (or a phantom), which Read Committed allows. A
    common decision is a slot row holding a counter, incremented in the same transaction as the
    booking insert with a conditional update (`booked < 20`), or locked with `SELECT ... FOR UPDATE`,
    so writers serialize on one row. Serializable with a retry loop is the alternative when no natural
    row to lock exists. Trade-off accepted: contention on popular slots. What would change it: very
    hot slots (split the counter) or an invariant spanning many rows.
    ([Relational databases and SQL internals](../databases-and-storage/relational-databases-and-sql-internals.md))

**10.** Support wants a search index over tracking data, fed by change data capture from the Tracking
Event Store. Design the CDC path, including retention and failure behaviour.

??? success "Answer"
    A strong answer reads committed changes through a logical replication slot: snapshot first, then
    stream, with idempotent upserts keyed on primary key and log position because a restart replays.
    It alerts on slot lag and decides deliberately between capping retained WAL (protect the primary,
    re-snapshot) and never losing the stream. DDL is not replicated, so schema changes follow
    expand-migrate-contract with the consumer, and weekly partition drops never reach the index, which
    must enforce the 180-day rule itself. Trade-off: one more copy to secure, retain, and monitor.
    ([Advanced database architecture](../databases-and-storage/advanced-database-architecture.md))

**11.** Carriers will upload proof-of-delivery photos, read mostly during disputes in the first 30 days
and kept 180 days. Design where and how they are stored.

??? success "Answer"
    A strong answer picks object storage: write-once blobs, no in-place edits, lifecycle features. A
    lifecycle rule moves objects to an infrequent tier after 30 days and expires them at 180; not the
    archive tier, because a dispute needs a photo in minutes. Photos are personal data, so: EU
    regions only (C-4), customer-managed keys, no compliance-mode WORM that would block erasure on
    request, and noncurrent-version expiry if versioning is on. Trade-off: retrieval charges on cooler
    reads. What would change it: a legal duty to keep proof (lock plus per-subject encryption).
    ([Storage architecture](../databases-and-storage/storage-architecture.md))

**12.** At 09:00 the Event Processor writes "out for delivery" for 60,000 shipments, deleting their
cache entries, and a push notification sends those customers to the tracking page within minutes.
Design the caching and database behaviour for this wave.

??? success "Answer"
    A strong answer sees that delete-on-write empties exactly the keys about to be read, so the wave
    is many cold keys, each read a few times, not one hot key. Options: populate the entry after
    commit with a version guard (so an older value cannot overwrite a newer one), stagger the
    notifications, single-flight or serve-stale per key for refresh bursts, and keep the fail-open
    path behind a per-instance concurrency limit with short timeouts and a circuit breaker. Trade-off:
    more write-path logic. What would change it: a database sized to absorb the wave unaided.
    ([Caching architecture](../databases-and-storage/caching-architecture.md))

## Scoring yourself

- 10-12 explained without opening the answers: you are ready for the
  [data engineering](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md) and
  [messaging and streaming](../messaging-and-streaming/message-queues-and-brokers.md) domains.
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 06: indexing and query plans](../labs/lab-06-indexing-and-query-plans.md) and
  [Lab 02: cache hit and miss](../labs/lab-02-cache-hit-and-miss.md).
- Under 6: start again from
  [Relational databases and SQL internals](../databases-and-storage/relational-databases-and-sql-internals.md)
  and do [Lab 07: SQL versus NoSQL access patterns](../labs/lab-07-sql-vs-nosql-access-patterns.md)
  and [Lab 09: replication lag](../labs/lab-09-replication-lag.md) rather than reading only.

## Review notes

- Questions 5 to 8 reuse the pages' assumptions (pool sizes, HPA maximum, ops reserve, 5 ms per
  transaction, 5:1 log compression, illustrative CU rates, the carrier-a 40% sale-day mix, the 500
  writes/s design budget, 4 reads and 1.6 scans per shipment a day); recheck them if re-tuned.
- Question 9's delivery-slot capacity rule and question 11's proof-of-delivery photos are scenarios
  introduced by this quiz, not AtlasMart facts from the pages. Question 12's 60,000-shipment wave is
  likewise a quiz assumption.
- The pages disagree on how much of the 210 reads/s peak the cache serves and on what the 430 GB
  Event Store figure measures; the questions avoid both. Details are in the phase report.
