---
title: "Glossary: capacity and load"
description: "23 terms, each with one short definition."
sidebar_label: "Capacity and load"
sidebar_position: 5
---

## Load

Demand placed on a system, described by request rate, concurrent users, data volume, or job size.

## Capacity

The maximum load a system can handle while meeting its SLOs.

## Capacity planning

Estimating future load and provisioning capacity, with headroom, ahead of need.

## Headroom

Spare capacity kept above expected peak load to absorb surprises; expressed as a utilization target
(for example, run at 60-70% of capacity).

## Peak factor

The ratio of peak load to average load over a period. Daily patterns commonly give peak factors of
2-5; events can give far more.

## Daily Active Users (DAU)

The number of distinct users who use the system in a day. The usual starting point for load
estimates.

## Concurrency

The number of requests (or users) in the system at the same moment. Related to throughput and
latency by Little's Law.

## Little's Law

For a stable system, average number in system = average arrival rate × average time in system
(L = λW). Lets you convert between concurrency, throughput, and latency.

## Back-of-the-envelope estimate

An order-of-magnitude calculation from a few stated assumptions, good enough to choose between
designs and spot impossibilities.

## Bottleneck

The component with the least capacity relative to its load; it determines the system's throughput.

## Horizontal / vertical scaling

Horizontal: adding more instances. Vertical: making one instance bigger.

## Utilization

The fraction of a resource's capacity in use (CPU busy time, worker threads occupied). Queueing
delay grows steeply as utilization approaches 100%.

## Saturation

The state in which a resource has no spare capacity: more arriving work only lengthens the queue.
Throughput stops rising; latency keeps rising.

## Queueing delay

Time a request spends waiting for a resource before service begins. The part of latency that
load adds.

## Closed-loop / open-loop load

Closed-loop: each client waits for a response before sending the next request, so requests in
flight are bounded. Open-loop: requests arrive at a rate independent of responses, as real
traffic does, so an overloaded system's queue grows without bound.

## IOPS

Input/output operations per second: a storage throughput measure, distinct from bandwidth
(bytes per second).

## Service time

The time a resource spends doing one unit of work, excluding any waiting. Latency = queueing
delay + service time (+ network).

## Fan-out

One request causing many parallel downstream requests; the slowest of them governs the response,
so the tail of each dependency becomes the median of the whole.

## Latency budget

The allocation of a latency target across the hops of a request path, so each component owns a
number.

## Hedged request

Sending a duplicate of a slow request to another replica after a short delay and using whichever
response arrives first; trades extra load for a shorter tail.

## Coordinated omission

A measurement error in which a load generator that waits for responses stops sampling during slow
periods and therefore under-reports tail latency.

## Baseline (performance)

A recorded measurement of normal latency, throughput, and utilization under a known load, used to
detect regressions.

## Amdahl's law

The part of a job that cannot be shared out limits the total speedup: if 5% must run alone, more workers can never make it over 20 times faster. See [Scaling laws and queues](../learn/reliability-and-operations/scaling-laws-and-queues.mdx).
