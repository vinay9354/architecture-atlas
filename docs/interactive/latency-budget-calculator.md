---
title: Latency budget calculator
description: "Split an end-to-end latency target across the stages of a request path, and see what fan-out does to the tail and whether a timeout and retry still fit."
domain: "Performance engineering and scalability"
level: Intermediate
status: Draft
estimated_time: "20-30 minutes"
last_verified: 2026-12-18
tags:
  - interactive
  - performance-and-scalability
  - latency
  - percentiles
  - timeouts-and-retries
  - level-2-apply
---

# Latency budget calculator

Will this request path meet its latency target? A **latency budget** splits an end-to-end target
(AtlasMart's NFR-3: p99 of 800 ms at the API gateway) across the stages a request passes through,
so each team knows its share and you can see what a retry or a fan-out costs before you build it.
This calculator supports
[Performance fundamentals and Little's Law](../performance-and-scalability/performance-fundamentals-and-littles-law.md)
(the latency budget and fan-out sections) and
[Resilience mechanics: timeouts, retries, and backpressure](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)
(timeouts that fit inside the budget).

!!! info "About this visualization"
    The numbers are simulated: AtlasMart assumptions taken from the pages above, labelled as such.
    The calculator runs only in your browser and sends nothing anywhere. Every control works with the
    keyboard (Tab, arrow keys, Enter or Space). It **adds per-stage percentiles**, which is a
    conservative approximation and not an exact end-to-end percentile; the details are under
    [Simplifications](#simplifications).

## Try it

<div class="atlas-viz" data-viz="latency-budget-calculator" markdown="0">
<p class="atlas-viz__fallback">This visualization needs JavaScript. The worked example below shows the same model with fixed inputs.</p>
</div>
<script src="../../assets/interactive/latency-budget-calculator.js" defer></script>

## What to try

1. **Watch the retry eat the headroom.** At the defaults the normal path uses 265 ms of 800 ms, but
   the worst case (the Event Store attempt times out at 250 ms, then one retry after up to 50 ms of
   backoff) uses 615 ms. Raise **Retries** to 2 and then 3. The worst case grows by 300 ms per retry
   and passes the target at 3 retries (1,215 ms); the detail line says at most 1 retry fits. This is
   why the resilience page allows one retry, and only when enough of the deadline remains.
2. **Set the timeout inside the healthy tail.** Lower **Timeout per attempt** to 150 ms, below the
   Event Store's assumed 200 ms p99. The calculator warns that healthy calls will now time out and be
   retried: a timeout must sit above the dependency's own tail, and below the caller's remaining
   budget.
3. **Add fan-out.** Choose the **Agent search: fan-out to 8 groups** preset. The budget looks easy
   (155 ms of 800 ms), yet 7.7% of searches wait for at least one group's tail, so a group's p99
   has become roughly the search's p92. Drag **Backends called in parallel** to 64: 47% of searches
   now see a slow group. This is the scaling page's reason for fanning out per group, not per
   partition.
4. **Compare light load with 90% utilization.** Choose **p95 budget at light load** (95 ms of 300 ms,
   205 ms spare), then **p95 budget at 90% utilization**: queueing multiplies the API and database
   stages by 10 and the path needs 725 ms, over by 425 ms. Headroom in utilization is headroom in
   latency.
5. **Move a database across a region.** From the defaults, set **Round trips** to 4 and
   **Round-trip time each** to 60 ms (an illustrative cross-region figure). The extra 240 ms comes
   out of the headroom, and the worst case with the retry (855 ms) no longer fits. Sequential round
   trips, not bandwidth, are what distance costs.

## How the model works

**Budget.** The path is a list of sequential stages, each given as a latency at the chosen
percentile (p95, p99, ...). The budget used is

> total = Σ stage latencies + round trips × round-trip time + (fan-out stage, if any)

and headroom = target − total. A negative headroom is an overrun. The bar chart stacks the parts
against a dashed target line; the hatched area is headroom and a cross-hatched area past the line
is overrun.

**Fan-out.** A parallel call to N backends finishes when the slowest one does. The stage is budgeted
at one backend's percentile latency, but if each call independently exceeds that value with
probability p, then

> P(at least one of N calls is slow) = 1 − (1 − p)ᴺ

so the fan-out stage meets its budgeted value for only (1 − p)ᴺ of requests. To hold the stage at
probability p overall, each backend would need a per-call tail of 1 − (1 − p)^(1/N), which the
calculator also shows.

**Timeout and retry.** A retry applies to one stage. Each attempt is cut off at the timeout, and each
retry waits up to the maximum backoff first, so the worst case replaces that stage's latency with

> attempts × timeout + retries × backoff, where attempts = retries + 1

The check also reports the budget left after the first attempt times out
(target − other stages − timeout) and how many retries of (backoff + timeout) fit in it. It warns
when the timeout is below the stage's own percentile latency (healthy calls would be cut off) or
when even one attempt that runs to the timeout does not fit.

**Why adding percentiles is only an approximation.** The p99 of a sum is not the sum of p99s.
Stages rarely hit their tails on the same request, so for independent stages the true end-to-end
percentile is usually below the sum: the sum is a conservative planning number. It is not a strict
upper bound, though: what is guaranteed (by the union bound, whatever the dependence between stages)
is that at most k × p of requests exceed the sum, where k is the number of stages, plus the fan-out
stage's tail probability. With five stages at p99, that is at most 5%. The calculator prints this
bound under the chart.

### Simplifications

- **Percentiles are added, not convolved.** The real end-to-end distribution needs measurement (or a
  simulation of full distributions); the sum is a planning estimate, as explained above.
- **Each stage is one number.** Load does not change it; queueing under load is something you enter
  yourself (the 90% utilization preset applies the M/M/1 multiplier 1 ÷ (1 − ρ) from the
  performance page by hand).
- **Fan-out calls are independent and identical.** Real backends share load and failures, which
  correlates slowness; hedged requests and per-backend differences are not modelled.
- **Network round trips are fixed.** They add no tail of their own.
- **Retries are worst-case only.** Every attempt runs to its timeout and every backoff is at its
  maximum (full jitter would usually wait less). Retry budgets, circuit breakers, and the load that
  retries add to the dependency are not modelled; see the resilience page for those.
- **One retried stage, one request.** Nested retries at several layers (which multiply) are not
  modelled.

## Worked example

The defaults are the AtlasMart Tracking API read on the cache-miss path, measured at the gateway
against NFR-3's p99 of 800 ms, with the resilience page's single Event Store retry.

| # | Stage (p99, assumption) | Latency | Share of 800 ms |
|---|---|---|---|
| 1 | Gateway: TLS, routing, token check | 15 ms | 1.9% |
| 2 | Tracking API own work | 30 ms | 3.8% |
| 3 | Status Cache read | 10 ms | 1.3% |
| 4 | Event Store read | 200 ms | 25.0% |
| 5 | Serialize and return to gateway | 10 ms | 1.3% |
| | **Normal path total** | **265 ms** | **33.1%: 535 ms headroom** |
| | Worst case with one retry on stage 4: 15 + 30 + 10 + (2 × 250 + 50) + 10 | **615 ms** | 185 ms inside the target |
| | Budget left after the first Event Store attempt times out: 800 − 65 − 250 | 485 ms | Each retry needs 250 + 50 = 300 ms: 1 retry fits |
| | Guaranteed share of requests within 265 ms (union bound, 5 stages at p99) | at least 95% | Usually far more |

**Figure 1 — The default budget.** The normal path, the worst case with one retry, and the target,
as the calculator draws them (a static rendering for readers without JavaScript).

```mermaid
xychart-beta
    title "Tracking API p99 budget at the gateway (ms)"
    x-axis ["Normal path", "Worst case, one retry", "NFR-3 target"]
    y-axis "Milliseconds" 0 --> 900
    bar [265, 615, 800]
```

How to read it: both bars stay under the 800 ms target, but the retry uses most of the headroom
that the normal path leaves. The resilience page's own worst case is 655 ms because it also lets
the cache call run to its 50 ms timeout; set stage 3 to 50 ms in the calculator to reproduce it.

**Fan-out at p = 1% per call** (performance and scaling pages):

| Backends in parallel (N) | Requests that see at least one slow call, 1 − 0.99ᴺ |
|---|---|
| 1 | 1.0% |
| 8 (agent search over 8 partition groups) | 7.7% |
| 10 | 9.6% |
| 64 (one call per logical partition) | 47.4% |
| 100 | 63.4% |

## Related pages

- [Performance fundamentals and Little's Law](../performance-and-scalability/performance-fundamentals-and-littles-law.md)
  — the latency budget worked example, percentiles, and the fan-out table.
- [Capacity estimation](../performance-and-scalability/capacity-estimation.md) — the design peak and
  utilization targets behind the numbers.
- [Resilience mechanics: timeouts, retries, and backpressure](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)
  — outside-in timeouts, one retry layer, and retry budgets.
- [SLAs, SLOs, SLIs, error budgets, and recovery objectives](../architecture-fundamentals/slas-slos-slis-error-budgets-and-recovery-objectives.md)
  — SLO-L, the latency objective this budget serves.
- [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md)
  — the scatter-gather agent search used in the fan-out preset.
- [Lab 01: measure latency and throughput](../labs/lab-01-latency-and-throughput.md) — measure
  percentiles and see the tail grow under load.

## Review notes

- Numbers and their sources: NFR-3 (p95 300 ms, p99 800 ms at the gateway) and the light-load stage
  values 15, 30, 40, and 10 ms, plus the 90% utilization row (300 and 400 ms, total 725 ms) come
  from the performance page's worked example. The Event Store p99 of 200 ms (the page's p99.9
  assumption, used as a conservative p99), the Status Cache p99 of under 10 ms, the 250 ms
  per-attempt timeout, one retry, and the 0-50 ms backoff come from the resilience page's worked
  example. The 8-group fan-out with 100 ms at p99 comes from the scaling page. The 1-2 ms cross-zone
  round trip is the consistency page's assumption.
- Reusing 800 ms as the agent search target is an assumption of this calculator; no page sets a
  latency target for agent search.
- The 60 ms cross-region round trip in experiment 5 is illustrative ("tens of milliseconds" on the
  performance page), not an AtlasMart figure.
- The union-bound statement and the "not a strict upper bound" caveat are mathematical facts; a
  reviewer may want to check the wording against the performance page's "do not average
  percentiles" rule, which it complements.
- Model tests: `tests/interactive/latency-budget-calculator.test.js` asserts every number in the
  worked example and the fan-out table.
