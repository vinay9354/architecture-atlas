---
title: Consistency timeline
description: "Write to a leader with two lagging followers, read at chosen times under four read policies, and see which reads are stale, what a quorum guarantees, and what a partition forces you to choose."
domain: "Distributed systems"
level: Intermediate
status: Draft
estimated_time: "20-30 minutes"
last_verified: 2026-12-18
tags:
  - interactive
  - distributed-systems
  - consistency-models
  - replication
  - cap-theorem
  - level-2-apply
---

# Consistency timeline

Which reads see the latest write, and what happens when the network splits? This timeline follows
one change, an agent moving a delivery date from 12 Nov to 14 Nov, through a leader and two
asynchronous followers (N = 3), then places four reads at times you choose. Switch the read policy
(leader only, any replica, read-your-writes with a session token, or a quorum of R and W) and
watch which reads return the old value. It supports
[Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md)
and the replication section of
[Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md).

!!! info "About this visualization"
    The timeline is simulated: one write, fixed replication lags, and four reads. It runs only in
    your browser and sends nothing anywhere. Every control works with the keyboard. It simplifies
    replication to one value and fixed delays; the details are under
    [Simplifications](#simplifications).

## Try it

<div class="atlas-viz" data-viz="consistency-timeline" markdown="0">
<p class="atlas-viz__fallback">This visualization needs JavaScript. The worked example below shows the same model with fixed inputs.</p>
</div>
<script src="../../assets/interactive/consistency-timeline.js" defer></script>

## What to try

1. **See a stale read and a status going backwards.** At the defaults (any replica), read A at 30 ms
   hits Follower 1 before its 50 ms lag has passed and returns 12 Nov; read B at 100 ms sees 14 Nov;
   read C at 300 ms lands on Follower 2, still 200 ms short of its 500 ms lag, and returns 12 Nov
   again. The value went backwards, which violates monotonic reads, and the writer missed its own
   write twice, which violates read-your-writes. Eventual consistency allows both.
2. **Fix it for the writer only.** Choose **Read-your-writes token**. Reads A and C find their
   replica behind the token's log position and go to the leader instead (2 ms extra each); all four
   are fresh. Now set **Who reads** to another client: without a token it is served like "any
   replica" and sees both stale reads. Read-your-writes is a session guarantee, not a recency
   guarantee for everyone.
3. **Make quorums overlap, then break the overlap.** Choose **Quorum W = 2, R = 2**. The write is
   acknowledged at 50 ms, when the second node has it; read A at 30 ms is during the write (either
   value is allowed), and every later read is fresh even though the timeline shows the worst-case
   read set. Set W and R to 1: W + R = 2 is not greater than N = 3, and reads A, B, and C are stale
   although the write was acknowledged at once. Try W = 3, R = 1: overlap again, but the write now
   waits 500 ms for the slowest follower.
4. **Partition the network.** Choose **Partition after the write**: just after the leader commits,
   the client and Follower 1 are cut off. With **any replica**, every read is answered by Follower 1
   and every answer is stale (availability chosen). Switch to **Leader only**, **Read-your-writes**,
   or **Quorum** with R = 2: every read is rejected (consistency chosen). Set **Partition starts at**
   to 200 ms: Follower 1 received the write at 50 ms, so the available answers are mostly fresh, but
   nothing guaranteed that.
5. **Price consistency when nothing is broken.** Turn the partition off and compare the
   **Extra network** column: leader-only reads pay the 2 ms cross-zone round trip every time, any
   replica pays nothing for local reads. Set **Cross-zone round trip** to 60 ms to imitate a remote
   region, and the price of PACELC's "else consistency" becomes visible on every request.

## How the model works

**Replication.** The client writes 14 Nov to the leader at 0 ms; the leader applies it at once and
each follower applies it after its replication lag. Under the leader-based policies the write is
acknowledged at 0 ms (asynchronous replication). A node returns 14 Nov to a read at time t if it has
applied the write by t, otherwise 12 Nov.

**Topology and cost.** The leader, Follower 1, and Follower 2 are in three zones; the client is in
Follower 1's zone. A read answered by Follower 1 costs no extra network time; a read answered by
another node, or a quorum read that needs more than one reply, costs one cross-zone round trip.

**Read policies.**

- **Leader only:** every read goes to the leader.
- **Any replica:** the read goes to the replica the load balancer picks (chosen per read).
- **Read-your-writes (session token):** the writing client's session carries the write's log
  position. If the picked replica has reached it, it answers; otherwise the read is forwarded to the
  leader. A client without a token is served like "any replica".
- **Quorum (R and W):** the same three nodes act as leaderless replicas. The write counts as
  acknowledged when W nodes have applied it, so the write waits for the W-th fastest node. Each read
  asks R nodes and keeps the highest version. The timeline shows the **worst-case** read set (the R
  nodes that applied the write last), because the quorum guarantee has to hold for any R nodes:
  when W + R > N, every read set overlaps every write set.

**Results.** A read is **fresh** if it returns 14 Nov; **stale** if it returns 12 Nov after the
write was acknowledged; **in progress** if it returns 12 Nov before the acknowledgment (allowed,
because the write has not finished); **rejected** if the policy cannot answer. A read that returns
12 Nov after an earlier read returned 14 Nov **went backwards** (a monotonic-reads violation).

**Partition.** From the chosen start time, the client and Follower 1 can reach only each other.
Follower 1 keeps the write only if it applied it before the partition began. A policy that needs
the leader, or more replies than the minority side can give, rejects the read (consistency over
availability); one that accepts any reachable replica answers, possibly stale (availability over
consistency). These are the two leaves of PACELC's partition branch; the extra-network column is the
else branch.

### Simplifications

- **One write, one value, fixed lags.** Real lag varies per write and grows under load; Lab 09
  simulates that. There are no concurrent writes, so conflicts and last-write-wins do not appear.
- **Synchronous waits are approximated by apply times.** In quorum mode the write waits until W
  nodes have *applied* it; real synchronous replication often waits only for receipt (about one
  round trip), which is faster.
- **Quorum reads are shown in the worst case**, and the latency column assumes the nearest R nodes
  answer. Read repair, sloppy quorums, and failed partial writes (Step 5 of the consistency page)
  are not modelled.
- **Read-your-writes forwards; it never waits.** Waiting for the follower to catch up, the other
  mechanism on the page, would trade latency instead of a leader round trip.
- **Round trips are the only network cost.** Service time, queueing, and the client's own trip to its
  local zone are ignored.
- **The partition always isolates the client with Follower 1.** On the majority side, reads and
  writes continue normally (a client there would see no change).

## Worked example

Defaults: Follower 1 lag 50 ms, Follower 2 lag 500 ms, cross-zone round trip 2 ms, the writing
client reads at 30, 100, 300, and 800 ms, and the load balancer picks Follower 1, Follower 1,
Follower 2, Follower 2.

| Read | At | Any replica (default) | Leader only | Read-your-writes (writer) | Quorum W = 2, R = 2 | Quorum W = 1, R = 1 |
|---|---|---|---|---|---|---|
| A | 30 ms | 12 Nov, **stale** (F1) | 14 Nov (L, +2 ms) | 14 Nov (forwarded to L, +2 ms) | 12 Nov, in progress | 12 Nov, **stale** |
| B | 100 ms | 14 Nov (F1) | 14 Nov (L, +2 ms) | 14 Nov (F1) | 14 Nov | 12 Nov, **stale** |
| C | 300 ms | 12 Nov, **stale, went backwards** (F2) | 14 Nov (L, +2 ms) | 14 Nov (forwarded to L, +2 ms) | 14 Nov | 12 Nov, **stale** |
| D | 800 ms | 14 Nov (F2) | 14 Nov (L, +2 ms) | 14 Nov (F2, +2 ms) | 14 Nov | 14 Nov |
| Write acknowledged | | 0 ms | 0 ms | 0 ms | 50 ms (client waits 52 ms) | 0 ms |

With the partition from 0 ms: leader only, read-your-writes (writer), and quorum W = 2, R = 2 reject
all four reads; any replica answers all four from Follower 1, all stale. Quorum W = 2, R = 1 answers
all four with 12 Nov: A to C are during the write (acknowledged at 500 ms by the leader and Follower 2
on the majority side), and D is stale.

**Figure 1 — The default timeline.** The write, when each follower applies it, and where each read
lands under "any replica".

```mermaid
sequenceDiagram
    participant C as Client (zone B)
    participant L as Leader (zone A)
    participant F1 as Follower 1 (zone B)
    participant F2 as Follower 2 (zone C)
    C->>L: 0 ms: write delivery date = 14 Nov
    L-->>C: acknowledged (asynchronous replication)
    C->>F1: read A at 30 ms
    F1-->>C: 12 Nov (stale: applies the write at 50 ms)
    Note over F1: 50 ms: applies 14 Nov
    C->>F1: read B at 100 ms
    F1-->>C: 14 Nov
    C->>F2: read C at 300 ms
    F2-->>C: 12 Nov (stale, and older than read B)
    Note over F2: 500 ms: applies 14 Nov
    C->>F2: read D at 800 ms
    F2-->>C: 14 Nov
```

How to read it: time runs downward. Reads A and C are legal under eventual consistency but break
read-your-writes, and read C also breaks monotonic reads. A session token (read-your-writes) or
leader reads fix both for this client, at a round trip per forwarded read.

## Related pages

- [Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md)
  — the models, CAP stated correctly, PACELC, and quorums and their limits.
- [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md)
  — replication topologies and replication lag.
- [Distributed systems fundamentals, time, and coordination](../distributed-systems/distributed-systems-fundamentals-time-and-coordination.md)
  — quorums, the zone-partition example, and why a timeout is a guess.
- [Lab 09: eventual consistency and replication lag](../labs/lab-09-replication-lag.md) — the same
  read policies with random lag and a lag spike.
- [Cache hit/miss explorer](cache-hit-miss-explorer.md) — bounded staleness from a TTL cache, the
  model AtlasMart's customer tracking view uses.

## Review notes

- Defaults: the 50 ms and 500 ms follower lags come from the consistency page's hands-on lab sketch;
  the 1-2 ms cross-zone round trip is the consistency page's AtlasMart assumption (2 ms used); the
  12 Nov to 14 Nov delivery-date change and the agent's read-your-writes need come from its Figure 1
  and worked example. W = 2, R = 2 with N = 3 is the page's Step 5 example. The 60 ms round trip in
  experiment 5 is illustrative ("tens of milliseconds" across regions on the page).
- Using the leader and follower nodes as leaderless replicas in quorum mode is a teaching shortcut,
  stated on the page; AtlasMart's Event Store is leader-follower.
- A reviewer should check that the "in progress" category (old value before the quorum
  acknowledgment) matches the page's statement that W + R > N gives "a read can find the latest
  acknowledged write", and no more.
- Model tests: `tests/interactive/consistency-timeline.test.js` asserts every cell of the worked
  example table and the partition outcomes.
