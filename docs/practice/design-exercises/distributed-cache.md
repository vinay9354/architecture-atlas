---
title: "Exercise: design a distributed cache"
description: "Design a multi-node in-memory cache service for many teams. Decide how keys find nodes, what is copied, what is evicted, and what clients see when a node dies."
sidebar_label: "Exercise: Distributed cache"
level: advanced
minutes: 60-90
checked: 2026-11-20
---

> "Use Redis" is a product choice, not a design. This exercise asks you to design the thing itself:
> how keys find nodes, how copies stay close enough, what is thrown away when memory runs out, and
> what a client experiences in the ten seconds after a node dies.

**Exercise set:** [Infrastructure component exercises](./infrastructure-component-exercises.md)

## Problem statement

AtlasMart's platform team wants to offer one shared, multi-tenant, in-memory cache service to every
product team instead of each team running its own cache. Tenants include the Tracking API's Status
Cache, the Catalogue's product-page fragments, Checkout's session data, and Inventory's availability
counts. The service must hold more data than one machine's memory, keep serving when a node or a whole
availability zone fails, let the platform team add and remove nodes without an outage, and make a hot
product page during a flash sale harmless.

Design the cache service. You may assume an in-memory key-value engine exists on each node (a hash
table with an eviction policy); your job is the distributed system around it: partitioning, routing,
replication, membership, rebalancing, and failure handling. Treat cached data as losable: the source of
truth for every entry lives in a tenant's database.

## Your task

**Time:** 45 minutes, alone, before you read past the scale assumptions. See [how to
work](./index.md#how-to-work-on-an-exercise).

Write the estimate down before you draw anything.

## Requirements

### Functional requirements

1. **FR-1** Get, set, and delete a value by key within a tenant namespace. Every set carries a TTL.
2. **FR-2** Batch get of up to 100 keys in one call.
3. **FR-3** Compare-and-set: a set succeeds only if the stored version equals the caller's expected
   version (so a slow writer cannot overwrite a newer value).
4. **FR-4** Namespaces per tenant, each with a memory quota, a maximum TTL, and an operation-rate
   quota.
5. **FR-5** Operators can add, remove, and replace nodes while the service is serving traffic.
6. **FR-6** Per-namespace statistics: hit rate, evictions, memory used, operation rate, latency.

### Non-functional requirements

| ID | Requirement | Measure |
|---|---|---|
| NFR-1 | Latency | p99 get and set ≤ 3 ms measured at the client library, same region, at design peak |
| NFR-2 | Throughput | 300,000 operations per second at peak, still met with one zone lost |
| NFR-3 | Availability | 99.9% monthly per namespace; one node failure makes at most 1/12 of keys unavailable for at most 10 s |
| NFR-4 | Freshness | No entry is served after its TTL; after a failover, a value may be older than the last acknowledged write by at most the replication lag |
| NFR-5 | Capacity | 40 million live keys, 2 KB average entry, 30% growth per year |
| NFR-6 | Security | Mutual TLS between clients and nodes; a tenant can read and write only its own namespaces; no personal data in key names |
| NFR-7 | Operability | Adding or removing a node moves only that node's share of keys and completes in under 10 minutes; no client code change |
| NFR-8 | Durability | None. Entries may be lost at any time; tenants must tolerate a miss |

### Clarifying questions to ask

- Is this a cache or a store? If any tenant cannot tolerate losing data, it needs a database, and the
  design changes completely (persistence, synchronous replication, backups).
- How bad is a stale value after an invalidation is lost? Session data and prices differ.
- What are the value size distribution and the largest value? A few 1 MB values change networking
  and eviction more than millions of small ones.
- Do tenants need atomic operations beyond compare-and-set (counters for rate limiting, sets, lists)?
- Is the service single-region? Multi-region replication of a cache is a different exercise.
- How hard must tenant isolation be: shared nodes with quotas, or dedicated nodes per tenant?

## Scale assumptions

**Stated assumptions.** The cache is sized for AtlasMart's whole platform in year three, which is far
larger than the Tracking API alone (its Status Cache needs only about 1.8 GB, as the
lesson [Capacity estimation](../../learn/system-design/capacity-estimation.mdx) shows). All figures below are
exercise assumptions, not measurements.

| Assumption | Value |
|---|---|
| Live keys | 40,000,000 |
| Average entry (key plus value) | 2,000 B |
| Per-entry engine overhead (hash slot, version, expiry, recency clock) | 100 B |
| Allocator fragmentation and free-space headroom | × 1.25 |
| Replication factor | 2 (one primary, one replica, in different zones) |
| Usable memory per node for data | 32 GB of a 64 GB node (rest: OS, connection buffers, migration buffers) |
| Peak operations | 300,000 per second, 90% reads |
| Per-node engine capacity | 100,000 simple operations per second at target CPU (to be measured) |
| Hottest key during a flash sale | 20,000 reads per second |
| Client service instances using the library | 40 |

Work out at least these seven results from the table:

1. Memory for one copy of all data, and for two.
2. Number of nodes, if the data must fit with two copies after a zone is lost. How full is the memory on a normal day?
3. Operations per second for each node, normally and with a zone lost.
4. Network traffic of the whole cluster and of one node.
5. Load on the node that holds the hottest key, and what a copy in the client's memory for one second makes of it.
6. Time until a new node has received its share, if you copy at 50 MB/s to protect serving traffic (an assumption).
7. Extra reads per second on the tenants' databases while one node is missing.

<details>
<summary>Check your estimate</summary>

1. 84 GB of data, 105 GB with headroom, and 210 GB with two copies.
2. Seven nodes must be left, so 4 in each of three zones: 12 nodes, about 55% full.
3. 25,000, and 37,500 with a zone lost. Memory decides the size, not throughput.
4. About 4.8 Gbit/s together, and 0.4 Gbit/s for each node.
5. The key adds 20,000 reads per second to the normal 25,000 of its node. With 40 clients that keep it for one second, 40 are left.
6. A 13th node receives about 16 GB, which takes a little more than 5 minutes.
7. Up to 270,000 ÷ 12 = 22,500, if every read was a hit before.

</details>

## Hints

<details>
<summary>Hint 1: where does a key live, and what moves when the cluster changes?</summary>

Work out what fraction of keys changes owner under `hash(key) mod N` when N goes from 12 to 13.
Then find a placement scheme where adding a node moves only the keys that the new node takes. Ask
also how evenly keys spread when each node has a single position, and how many sources can feed a
replacement node.

</details>

<details>
<summary>Hint 2: who decides ownership, and how is an old view rejected?</summary>

During a failover, clients, the old primary, and the new primary can briefly disagree about who
owns a partition. Which single number, attached to every request and every ownership change,
lets a node refuse traffic routed with an outdated view? And what must stop a primary that has
been cut off from serving writes after its replica was promoted?

</details>

<details>
<summary>Hint 3: what protects the databases?</summary>

Your new primary may be ready after a few seconds. Calculate what the busiest tenant's database gets until
then, and what happens if every client repeats a query that timed out. Which part of your design can say
“no”, and does it know how much each database can bear?

</details>

## Compare with the case study

After your own attempt, read [Distributed cache as a shared service](../../case-studies/distributed-cache.mdx). A travel
company of similar size solves nearly the same problem there, from the requirements to the monthly bill. Its numbers and its
starting point differ from yours, so look for the reasons and not for the same boxes:

- It takes a finished engine whose nodes vote on failures themselves. You may have designed a coordinator for that. What does
  each of the two need in order to decide safely, and what happens if it is unreachable?
- It separates tenants by giving them their own processes. Could your quotas stop a tenant from evicting another one's
  entries, and who enforces them?
- It lets some tenants run without a second copy. Which of AtlasMart's four tenants would you allow to do that?
- It refuses some reads during a failure. Find the place in your design where the 22,500 extra reads are stopped.

## Evaluation rubric

| Area | Weak answer | Strong answer |
|---|---|---|
| Requirements | Starts drawing nodes; never asks whether data may be lost | Establishes losable data, freshness tolerance, value sizes, and multi-tenancy before designing |
| Estimate | No numbers, or only total memory | Memory per copy, replication, usable memory per node, zone-loss sizing, per-node ops and bandwidth, hot-key load, rebalancing time |
| Partitioning | `hash mod N`, or "consistent hashing" with no mention of virtual nodes | Consistent hashing or slots with virtual nodes; explains movement on add and remove and load spread |
| Replication and consistency | "Replicate for safety" with no semantics | Names async versus sync, what is lost on failover, and how TTL bounds staleness |
| Routing | Unexplained "load balancer in front" | Compares client-side and proxy routing; handles stale maps with an epoch |
| Membership and failover | "Health checks will detect it" | Lease shorter than detection timeout, quorum-backed map, epoch as fence; describes what clients see and for how long |
| Eviction and TTL | "LRU" with no mechanism | Sampled LRU, per-tenant quotas, lazy plus active expiry, primary-driven expiry on replicas |
| Protecting the source | Counts on a fast failover | Limits the loads for each database, avoids retries, and says which reads fail |
| Hot keys | Not mentioned, or "add more nodes" | Recognizes one key cannot be partitioned; near cache, replica reads, key splitting, detection |
| Security and operations | Omitted | mTLS, namespace authorization, no personal data in keys, memory hygiene, metrics, rolling upgrades |

## Extensions

1. **Second region.** AtlasMart adds a second region for disaster recovery. Do caches replicate across
   regions, or does each region warm its own? What happens to invalidations?
2. **Warm restart.** A full-cluster restart currently empties the cache. Design optional snapshots to
   local disk and estimate how long a 32 GB node takes to reload.
3. **Atomic counters for the rate limiter.** Suppose the [rate limiter exercise](./rate-limiter.md) keeps its
   counters in this service. What changes in replication and failover when a lost increment means a customer gets
   extra requests?
4. **Dedicated capacity.** Checkout wants guaranteed latency unaffected by other tenants. Compare
   dedicated nodes within the cluster against a separate cluster.
5. **Tiered memory.** Extend each node with a local SSD tier for cold entries and decide what the
   latency objective becomes.

## Related topics

- **Before:** [Caching](../../learn/data/caching.mdx), [Cache tiers and hot keys](../../learn/system-design/cache-tiers-and-hot-keys.mdx),
  [Consistent hashing](../../learn/system-design/consistent-hashing.mdx) and
  [Capacity estimation](../../learn/system-design/capacity-estimation.mdx).
- **For membership and failover:** [Failure detection and membership](../../learn/distributed-systems/failure-detection-and-membership.mdx)
  and [Locks and leases](../../learn/system-design/locks-and-leases.mdx).
- **To measure placement yourself:** [Lab 08: sharding and consistent hashing](../labs/lab-08-sharding-and-consistent-hashing.md).
- **More exercises:** [Rate limiter](./rate-limiter.md), [Job scheduler](./job-scheduler.md),
  [Infrastructure component exercises](./infrastructure-component-exercises.md).

## References

| Source | Type | Checked |
|---|---|---|
| David Karger et al., ["Consistent Hashing and Random Trees: Distributed Caching Protocols for Relieving Hot Spots on the World Wide Web"](https://www.cs.princeton.edu/courses/archive/fall09/cos518/papers/chash.pdf), STOC 1997 | Paper (course-hosted copy) | 2026-11-20 |
| Giuseppe DeCandia et al., ["Dynamo: Amazon's Highly Available Key-value Store"](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf), SOSP 2007 | Paper (virtual nodes, preference lists, gossip membership) | 2026-11-20 |
| R. Nishtala et al., ["Scaling Memcache at Facebook"](https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala), NSDI 2013 | Paper (client-side routing, leases against stale sets, regional pools) | 2026-11-20 |
| [Redis Cluster specification](https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/) | Official documentation (hash slots, redirection, epochs, failover) | 2026-11-20 |
| [Redis documentation: Key eviction](https://redis.io/docs/latest/develop/reference/eviction/) | Official documentation (approximated LRU and LFU) | 2026-11-20 |
| Abhinandan Das, Indranil Gupta, and Ashish Motivala, ["SWIM: Scalable Weakly-consistent Infection-style Process Group Membership Protocol"](https://www.cs.cornell.edu/projects/Quicksilver/public_pdfs/SWIM.pdf), DSN 2002 | Paper (indirect probing, gossip dissemination) | 2026-11-20 |
