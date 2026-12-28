---
title: "Glossary: service levels and recovery"
description: "21 terms, each with one short definition."
sidebar_label: "Service levels and recovery"
sidebar_position: 4
---

## Service Level Indicator (SLI)

A quantitative measure of some aspect of service, such as the fraction of requests served under
300 ms, or the fraction of successful requests.

## Service Level Objective (SLO)

A target value or range for an SLI over a period, such as "99.9% of requests succeed per 30 days".
Internal; drives engineering priorities.

## Service Level Agreement (SLA)

A contract with consequences (credits, penalties) if service levels are not met. External; set
looser than the SLO.

## Error budget

The amount of unreliability an SLO permits (100% minus the SLO). Spent by incidents and risky
changes; when exhausted, reliability work takes priority.

## Recovery Time Objective (RTO)

The maximum acceptable time between a failure and restoration of service.

## Recovery Point Objective (RPO)

The maximum acceptable amount of data loss measured in time: an RPO of 5 minutes means losing at
most the last 5 minutes of writes.

## Mean Time To Recovery (MTTR), Mean Time To Detect (MTTD), Mean Time Between Failures (MTBF)

Averages of recovery time, detection time, and operating time between failures. Availability over
many cycles ≈ MTBF ÷ (MTBF + MTTR).

## Single point of failure (SPOF)

A component whose failure alone takes the whole system down.

## Fault domain / failure domain

A set of components that fail together: a host, a rack, an availability zone, a region, a
deployment. Redundancy only helps across fault domains.

## Availability zone (AZ)

A provider-defined fault domain within a region: separate power, cooling, and networking, with
low-latency links to the other zones in the same region.

## Active-active / active-passive

Two redundancy arrangements. Active-active: all copies serve traffic at once. Active-passive: one
serves, the other waits and takes over on failure (with a failover delay).

## Failover

Switching traffic or a role (such as database primary) from a failed component to a healthy one,
automatically or by hand.

## Health check

A periodic probe that decides whether an instance should receive traffic; a failing check removes
the instance from the load balancer or triggers failover.

## Error budget policy

The agreed rules for what happens as the error budget is consumed: for example, freezing risky
releases when it is exhausted.

## Burn rate

How fast an error budget is being spent relative to the rate that would use it up exactly at the
end of the window; a burn rate of 1 exhausts the budget in one window, 10 exhausts it in a tenth.

## Critical (hard) dependency

A dependency whose failure makes the service's own SLI fail; its availability caps the SLO the
service can promise.

## Measurement point

Where an SLI is observed (client, gateway, service, synthetic prober); different points give
different numbers, so an SLO must name one.

## Region

A group of availability zones in one geography; regions are far enough apart that replication
between them is asynchronous.

## Failover window

The time from a failure to a completed failover; it counts as downtime unless something masks it.

## Cell-based architecture

Partitioning customers across independent, full-stack copies of a system (cells) behind a thin
router, so a failure affects one cell's customers rather than everyone.

## Static stability

The property of continuing to operate through a dependency's failure without needing that
dependency to recover first, usually by relying only on state already held locally.
