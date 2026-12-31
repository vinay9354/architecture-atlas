---
title: "Glossary: reliability and disaster recovery"
description: "33 terms, each with one short definition."
sidebar_label: "Reliability and disaster recovery"
sidebar_position: 23
---

## FMEA (failure mode and effects analysis)

A table of each component's failure modes with effects, causes, and current controls, scored to rank risk.

## Risk priority number (RPN)

Severity × occurrence × detection; a rough ranking aid, not a measure of risk.

## Fault tree analysis

A top-down diagram from one undesired event through AND/OR gates to the basic events that cause it.

## Minimal cut set

A smallest set of basic events that together cause the top event.

## Reliability block diagram

A diagram of which components must all work (series) and which can stand in for each other (parallel or k-out-of-n).

## Common-cause failure

One cause that fails several redundant copies at once.

## Fault injection

Deliberately introducing errors, latency, crashes, or partitions to observe how a system responds.

## Gray failure

A fault that users feel while the health checks report nothing, because the two look at different things. See [Walk a design through its failures](../learn/system-design/failure-analysis.mdx).

## Metastable failure

A degraded state that persists after its trigger is gone because a feedback loop keeps load above capacity.

## Shuffle sharding

Giving each customer a nearly unique combination of shared resources so one customer's failure rarely takes out another's whole combination.

## Witness

A data-less voting member in a third fault domain that breaks ties between two data nodes.

## Epoch (term)

A number that increases with every leadership change and is stamped on writes so stale leaders can be recognized.

## Thundering herd

Many clients acting at the same instant, for example reconnecting after an outage.

## Degraded operating mode

A designed, labelled reduced service with a trigger, a scope, and an exit criterion.

## Quorum loss

Losing enough members that no majority can form, so the cluster stops accepting writes.

## Pilot light

A DR strategy where data is replicated and core infrastructure exists in the recovery location, but compute stays off until a disaster is declared.

## Warm standby

A scaled-down but fully working copy of the stack in the recovery location that can serve traffic immediately.

## Hot standby

A full-scale running copy of the stack that serves no traffic until failover.

## Full / incremental / differential backup

A complete copy / changes since the previous backup of any kind / changes since the last full backup.

## Air-gapped backup

A copy the production environment cannot reach by network or identity ("logical" when separated by account, credentials, and policy).

## Runbook

A written step-by-step procedure with owners, commands, checks, and expected durations.

## Game day

A planned exercise in which a team injects a failure or runs a recovery and measures the result.

## BCP / DRP

The plan that keeps business functions going during a disruption / the plan that restores the technology.

## Failback

Returning service to the original region after a failover, as a planned switchover after re-seeding, never by merging old data.

## Global load balancer

An entry point with one address that spreads traffic across regions by health and proximity at the connection level, rather than through DNS caches.

## Waiting room (virtual queue)

A front-end queue that admits users to a scarce-capacity flow at a controlled rate, recording each place in a signed pass.

## Recovery wave

A group of recovery steps run together that may start only after the previous wave's gate checks pass.

## Decision deadline

A tier's RTO minus the work that follows a failover declaration: the latest moment a failover can still meet the target.

## Capacity reservation

Compute capacity held in a region in advance, so scale-out during a regional event does not depend on on-demand availability.

## High availability

Designing a system so that it keeps working when single parts fail. See [High availability in numbers](../learn/reliability-and-operations/high-availability.mdx).

## Disaster recovery

The plan and preparation for restoring a service after an event too large for normal redundancy, such as the loss of a region. See [Disaster recovery](../learn/reliability-and-operations/disaster-recovery.mdx).

## Chaos engineering

Causing a small failure on purpose, as a planned experiment, to see whether the system copes. See [Chaos experiments and game days](../learn/reliability-and-operations/reliability-engineering.mdx).

## Fencing

Making sure that a replaced server can change nothing any more, for example by cutting its power or its access to storage. See [Failover](../learn/reliability-and-operations/failover.mdx).
