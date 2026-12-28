---
title: "High availability, reliability, resilience, and disaster recovery"
description: "Availability is engineered, not hoped for: redundancy and fault domains, reliability engineering, disaster recovery, and failure containment."
---

Availability is engineered, not hoped for. This section covers redundancy and fault domains,
availability arithmetic, failover and health checks, reliability engineering methods (FMEA, fault
trees, chaos engineering), disaster-recovery strategies from backup/restore to active-active, and
advanced topics such as blast radius, cascading failure, and split-brain prevention.

## What you will learn here

- Calculate availability for serial and parallel components and set realistic targets
- Eliminate single points of failure across zones and regions
- Choose a DR strategy from RTO/RPO targets and cost, and test it
- Contain failures with cells, bulkheads, and degraded modes

**Prerequisites:** [Quality attributes and trade-offs](../architecture-practice/quality-attributes-and-trade-offs.md) and [Distributed systems](../distributed-systems/index.md).

## Lessons

- [High availability design](./high-availability.md): how to find single points of failure, place redundancy across fault domains, fail over safely, and prove with arithmetic that a design can meet its availability target.
- [Reliability engineering](./reliability-engineering.md): find how a system can fail before it does (FMEA, fault trees, block diagrams), contain and repair failure automatically, and prove it with fault injection, game days, and error budgets.
- [Disaster recovery strategies](./disaster-recovery.md): from backup and restore to active-active: choosing a DR strategy per tier, protecting backups from ransomware, and proving with arithmetic and drills that RPO and RTO are met.
- [Advanced resilience and failure containment](./failure-containment.md): bound the blast radius of dependency failures, stop cascades, prevent split brain, recover quorums, restart in dependency order, and run designed degraded modes with static stability.
