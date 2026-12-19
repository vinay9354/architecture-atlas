---
title: Cache hit/miss explorer
description: "Replay seeded AtlasMart-style traffic through a cache-aside cache and see how key skew, cache size, eviction policy, and TTL change hit ratio, latency, database load, and stale reads."
domain: "Database, storage, and caching architecture"
level: Intermediate
status: Draft
estimated_time: "20-30 minutes"
last_verified: 2026-12-18
tags:
  - interactive
  - databases-and-storage
  - caching
  - performance
  - level-2-apply
---

# Cache hit/miss explorer

How do key skew, cache size, and TTL change the hit ratio, the average read latency, and the load
that reaches the database? This explorer replays ten simulated minutes of AtlasMart tracking reads
and carrier scans through a cache-aside cache with a TTL and an eviction policy, the same model as
[Lab 02](../labs/lab-02-cache-hit-and-miss.md). It supports
[Caching architecture](../databases-and-storage/caching-architecture.md) (TTL, invalidation,
eviction, sizing, and hit-rate arithmetic).

!!! info "About this visualization"
    The traffic is simulated: a seeded random replay, so the same inputs always give the same
    numbers. It runs only in your browser and sends nothing anywhere. Every control works with the
    keyboard. It simplifies the cache (exact eviction, instant database loads, no stampedes); the
    details are under [Simplifications](#simplifications).

## Try it

<div class="atlas-viz" data-viz="cache-hit-miss-explorer" markdown="0">
<p class="atlas-viz__fallback">This visualization needs JavaScript. The worked example below shows the same model with fixed inputs.</p>
</div>
<script src="../../assets/interactive/cache-hit-miss-explorer.js" defer></script>

## What to try

1. **Find the size ceiling.** From the defaults, set **Capacity** to 100, then 500, 2,000, 5,000,
   and 50,000. The hit ratio climbs from 31.5% to 60.2% and stops at 5,000 entries: past that, the
   cache only holds entries that have already expired. Size buys hits until the cache holds every
   key read within one TTL; after that the TTL and the updates set the ceiling.
2. **Change the skew.** Move **Key skew** from 1.0 to 0 (every shipment equally popular) and then to
   1.5. The hit ratio falls to about 10% and rises to about 93%, and database reads move from 84/s
   to 191/s and 14/s. A cache much smaller than the data works only because reads concentrate on a
   few keys.
3. **Trade freshness for hits.** Choose **TTL only, 600 s, no invalidation**. Hits rise to 82.2%,
   but 22.9% of reads are stale, some by almost 10 minutes (the TTL is the bound), which breaks
   NFR-1's 60-second freshness requirement. Now tick **Delete-on-write invalidation**: stale reads
   drop to zero and the hit ratio only falls to 79.2%.
4. **Compare eviction policies.** Choose **Small cache, 1-hour TTL** and switch **Eviction policy**
   between LRU (47.7%), LFU (55.1%), and FIFO (43.3%). With only 500 slots and stable popularity,
   keeping the most-read keys (LFU) wins. Raise **Capacity** to 5,000 and the spread shrinks to
   67.8-72.8%: when the working set fits, the policy hardly matters.
5. **Watch a cold start.** From the defaults, set **TTL** to 3,600 s. The first 30-second window hits
   56.9% and the last 71.8%: the bars show the cache warming. Untick **Start with an empty (cold)
   cache** and every window is near 72%. With the default 30 s TTL warm-up takes a single window,
   because no entry lives longer than that anyway. For the extreme case,
   [case study 04](../end-to-end-case-studies/cs-04-e-commerce-with-flash-sale-traffic.md)'s
   "now serving" document is one key read by everyone with a 2 s TTL: set **Distinct keys** to 1,
   **TTL** to 2, untick invalidation, set **Updates** to 1 and **Reads** to 500. Almost every read
   hits, and many are stale by up to 2 s, which that design accepts.

## How the model works

**Workload.** Reads arrive as a Poisson process at the chosen rate. Each read picks a key with
Zipf-like popularity: the key of rank i is chosen with probability proportional to 1 ÷ iˢ, where s
is the skew (0 means uniform). Updates (carrier scans) arrive as a separate Poisson process and
pick a key uniformly. Randomness comes from a seeded generator (mulberry32, seed 2), so a run is
repeatable.

**Read path (cache-aside).** A read is a **hit** if the cache holds a live entry for the key (written
less than one TTL ago); otherwise it is a **miss**: the database is read, and the entry is stored
with a fresh TTL. When the cache is full, storing an entry evicts one by the chosen policy:

- **LRU** evicts the entry read least recently;
- **LFU** evicts the entry read the fewest times (ties broken by least recent);
- **FIFO** evicts the entry stored longest ago, however often it is read.

Expired entries keep their slot until they are read again or evicted, as in Lab 02.

**Updates.** Each update raises the key's version in the database. With **delete-on-write** the
cache entry is deleted at once; without it the old copy stays until its TTL ends. A hit is **stale**
when the cached version is older than the database's; its age is the time since the first update
it missed.

**Outputs.** With hit ratio h, reads per second R, cache read time c, and database read time d:

> database reads per second = R × (1 − h)
>
> mean read latency = c + (1 − h) × d

(a miss pays the cache lookup and then the database). Database writes per second are the update
rate. The chart shows the hit ratio in each 30-second window, so a cold start shows as low early
bars. With the cold-start box unticked, the same traffic runs once unmeasured first.

### Simplifications

- **Database reads are instant and cost a fixed time.** So delete-on-write leaves no stale reads: the
  race in which a slow load stores an older value after an invalidation (Lab 02 Step 4) cannot
  happen, and concurrent misses for one key (stampedes, Lab 02 Step 5) are not modelled.
- **Eviction is exact.** Real engines approximate LRU and LFU by sampling, and LFU counters decay;
  here an entry reloaded after expiry keeps its LFU count, and one deleted by an update loses it.
- **Capacity is counted in entries**, not bytes; at 4 KB per entry, 5,000 entries are 20 MB.
- **One cache, no network.** The cache never fails, times out, or overloads on a hot key; failure
  handling is on the caching page.
- **Updates are uniform over keys**, unlike reads. Real popularity drifts over time; here it is fixed.
- **The skew, key count, and latencies are Lab 02's assumptions** chosen to make the mechanisms
  visible, not measurements.

## Worked example

Defaults: Lab 02's sale-day burst. 50,000 shipments with Zipf skew 1.0, 210 reads/s, 70 scans/s,
a 5,000-entry LRU cache, 30 s TTL with delete-on-write, 1 ms cache reads and 20 ms database reads,
600 simulated seconds from a cold cache, seed 2.

| Output | Value |
|---|---|
| Reads (hits / misses) | 126,885 (76,360 / 50,525) |
| Hit ratio | 60.2% |
| Mean read latency | 1 + (1 − 0.602) × 20 = 8.96 ms |
| Database reads per second | 84.2 (plus 69.8 writes/s) |
| Stale reads | 0 |
| Evictions | 27,816 |
| Hit ratio, first and last 30 s windows | 56.9% and 60.3% |

**Figure 1 — Hit ratio against cache size.** Same defaults, capacity varied; the curve flattens at
5,000 entries (20 MB), the working set of one 30-second TTL window.

```mermaid
xychart-beta
    title "Hit ratio (%) by cache capacity, Zipf 1.0, TTL 30 s, delete-on-write"
    x-axis "Capacity (entries)" ["100", "500", "1,000", "2,000", "5,000", "10,000", "50,000"]
    y-axis "Hit ratio (%)" 0 --> 100
    bar [31.5, 47.4, 53.8, 58.8, 60.2, 60.2, 60.2]
```

How to read it: the first few hundred entries capture the most popular keys and most of the
benefit; beyond 5,000 entries nothing changes because the ceiling is set by the TTL and the scans,
not by space.

Other settings from the same defaults:

| Change | Hit ratio | Other effect |
|---|---|---|
| TTL 600 s, no invalidation, 50,000 entries | 82.2% | 22.9% of reads stale, oldest 587.4 s |
| Same, with delete-on-write | 79.2% | No stale reads |
| 500 entries, 1-hour TTL: LRU / LFU / FIFO | 47.7% / 55.1% / 43.3% | Policy matters when space is short |
| 5,000 entries, 1-hour TTL: LRU / LFU / FIFO | 71.0% / 72.8% / 67.8% | The spread shrinks once the working set fits |
| Average day: 300,000 keys, no skew, 14 reads/s, 5.6 scans/s | 0.1% | The 30 s TTL protects bursts, not the average |

The arithmetic also works backwards: at 210 reads/s, a 90% hit ratio means 21 database reads/s and
a 3 ms mean, and 99% means 2.1 reads/s and 1.2 ms, which is why hit ratios are discussed in
"nines".

## Related pages

- [Caching architecture](../databases-and-storage/caching-architecture.md) — patterns, TTL and
  invalidation, eviction policies, sizing, and the AtlasMart Status Cache.
- [Lab 02: add a cache and compare hit/miss behavior](../labs/lab-02-cache-hit-and-miss.md) — the
  same model in Python, plus stampedes and jittered expiry.
- [Case study 04: e-commerce with flash-sale traffic](../end-to-end-case-studies/cs-04-e-commerce-with-flash-sale-traffic.md)
  — a CDN-cached hot document and a cache that must never hold the stock counter.
- [Performance fundamentals and Little's Law](../performance-and-scalability/performance-fundamentals-and-littles-law.md)
  — the hit rate as the most sensitive assumption in the latency budget.
- [Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md)
  — bounded staleness, the consistency a TTL cache offers.

## Review notes

- Defaults are Lab 02's inputs: 210 reads/s (AtlasMart sale-day design peak), 70 scans/s, the 30 s
  TTL with delete-on-write (caching page), and the lab assumptions of 50,000 shipments, Zipf 1.0,
  1 ms hits, and 20 ms database reads. The average-day preset derives from the caching page:
  300,000 in-transit shipments read about 4 times a day (300,000 × 4 ÷ 86,400 ≈ 14 reads/s) and
  scanned about 1.6 times a day (≈ 5.6/s).
- The explorer is a separate implementation (JavaScript, different random generator), so its
  numbers are close to Lab 02's but not identical: hit ratio by size 31.5 / 47.4 / 53.8 / 58.8 /
  60.2% here against the lab's 31.2 / 47.2 / 53.6 / 58.6 / 60.0%; TTL-only 600 s 82.2% in both;
  delete-on-write 600 s 79.2% in both. Stale reads at TTL-only 600 s differ more (22.9% here, 26.46%
  in the lab); the lab models database query time and counts staleness in its own way, so a
  reviewer may want to confirm the lab's definition before comparing the two.
- The LRU/LFU/FIFO comparison answers Lab 02's stretch challenge 1 for this model; the lab itself
  implements only LRU.
- Model tests: `tests/interactive/cache-hit-miss-explorer.test.js` asserts every number in the
  worked example.
