---
title: "Glossary: quality attributes"
description: "18 terms, each with one short definition."
sidebar_label: "Quality attributes"
sidebar_position: 3
---

## Availability

The fraction of time a system is able to perform its function, usually stated as a percentage over
a period ("99.9% monthly"). Measured, not promised.

## Reliability

The probability that the system performs correctly for a given period under stated conditions.
A reliable system fails rarely; an available system is reachable often. They are related but not
identical.

## Resilience

The ability to continue operating, possibly in a degraded mode, when components or dependencies
fail, and to recover afterwards.

## Fault tolerance

The property of continuing correct operation despite the failure of some components, usually
through redundancy.

## Durability

The guarantee that data, once acknowledged as written, will not be lost.

## Scalability

The ability to handle more load by adding resources, with cost growing in a predictable and
acceptable way.

## Elasticity

The ability to add and remove resources automatically as load changes, so that capacity tracks
demand.

## Performance

How quickly and efficiently the system does its work, typically measured as latency, throughput,
and resource utilization.

## Latency

The time between a request being issued and its response being received. Reported with
percentiles, not averages.

## Throughput

The amount of work completed per unit of time, for example requests per second (RPS) or
megabytes per second.

## Tail latency

The latency experienced by the slowest requests, described by high percentiles such as p99.
Tail latency dominates user experience when a page depends on many backend calls.

## Percentile (p50, p95, p99)

The value below which that percentage of observations fall. p95 = 300 ms means 95% of requests
completed in 300 ms or less.

## Consistency

The degree to which all readers see the same data at the same time. Ranges from strong to
eventual; defined precisely in the distributed-systems pages.

## Maintainability

How easily the system can be understood, modified, tested, and extended. Includes modularity,
reusability, analysability, modifiability, and testability.

## Observability

How well the internal state of the system can be inferred from its external outputs (logs,
metrics, traces). A prerequisite for operability.

## Operability

How easily the system can be run day to day: deployed, configured, monitored, diagnosed, scaled,
and recovered.

## Portability / Interoperability

Portability: how easily the system moves to a different environment. Interoperability: how easily
it exchanges information with other systems.

## Sustainability

The energy and carbon cost of running the system, treated as a quality attribute alongside
financial cost.
