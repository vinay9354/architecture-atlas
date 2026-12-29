---
title: "Glossary: resilience mechanics"
description: "13 terms, each with one short definition."
sidebar_label: "Resilience mechanics"
sidebar_position: 14
---

## Timeout

The maximum time a caller waits for a response before treating the call as failed; chosen from the callee's latency percentiles and the caller's own budget.

## Exponential backoff with jitter

Waiting longer after each failed attempt (doubling the delay) and randomizing the wait, so retrying clients do not synchronize into waves.

## Retry amplification / retry storm

Retries at several layers multiplying load on a struggling dependency (three layers of three attempts can mean 27 calls), which keeps it from recovering.

## Circuit breaker

A guard that stops calls to a failing dependency after a threshold (open), fails fast while open, and lets trial calls through (half-open) to detect recovery.

## Bulkhead

Separate resource pools per dependency or tenant, so exhaustion in one cannot consume the capacity of the others.

## Load shedding

Deliberately rejecting some work when overloaded, cheapest and least important first, to keep serving the rest within its targets.

## Graceful degradation

Continuing to serve a reduced but useful response when a dependency fails, such as cached data with a staleness notice.

## Cascading failure

A failure that spreads because each overloaded component pushes extra load or latency onto the next.

## Liveness / readiness check

Liveness asks whether a process should be restarted; readiness asks whether it should receive traffic now. Mixing them up causes restart loops and cascades.

## Poison message

A message that fails processing every time it is delivered; without a receive limit and a dead-letter queue it blocks or wastes consumers forever.

## Deadline

The time by which a whole request must be finished, passed along so that each service knows what is left. See [Timeouts and retries](../learn/distributed-systems/timeouts-retries-and-backpressure.mdx).

## Retry budget

A common limit for the retries of all requests, for example 10% of the normal traffic. See [Timeouts and retries](../learn/distributed-systems/timeouts-retries-and-backpressure.mdx).

## Goodput

The number of requests per second that are finished in time to be useful, as opposed to all finished requests. See [Load shedding and backpressure](../learn/system-design/load-shedding-and-backpressure.mdx).
