---
title: "Quiz: High availability, reliability, resilience, and DR (D13)"
description: "Twelve self-assessment questions across three levels for reliability and disaster recovery, with hidden answers and links back to the pages."
domain: "High availability, reliability, resilience, and DR"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - reliability-and-disaster-recovery
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: High availability, reliability, resilience, and DR (D13)

Twelve questions in three levels. Write your answer before opening the hidden one; every answer links
to the page that covers it. The questions use the AtlasMart Order Tracking System as the D13 pages
do: three zones in one EU region, NFR-2 at 99.9%, NFR-7 (RPO 5 minutes, RTO 1 hour), and a warm
standby in a second EU region. The calculations use the pages' own assumed figures, not vendor
numbers.

!!! abstract "Quiz facts"
    **Covers:** D13-T01 to D13-T04 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** Why is the availability zone the "workhorse" fault domain, and what changes about data loss
when a design moves from surviving a zone to surviving a region?

??? success "Answer"
    Zones have separate power, cooling, and network but are close enough for synchronous replication,
    so a multi-AZ database can fail over to a standby that has every committed write (RPO 0). Regions
    are far apart, so replication is asynchronous and a regional failover usually loses the most
    recent, unshipped writes (RPO greater than zero), on top of a much larger engineering and
    operating burden.
    ([High availability design](../reliability-and-disaster-recovery/high-availability-design.md))

**2.** A service is 99.948% available, yet the reliability page says it has only about a 61% chance
of getting through a month without an availability incident. How can both be true?

??? success "Answer"
    They answer different questions. Availability is the long-run fraction of time the service is up;
    reliability is the probability of no failure over a stated period. With a constant failure rate,
    R(t) = e^(−t / MTBF); the assumed MTBF of 1,440 hours over a 720-hour month gives e^(−0.5) ≈ 0.61.
    Incidents are short, so time up stays high, but one happens in roughly four months out of ten.
    ([Reliability engineering](../reliability-and-disaster-recovery/reliability-engineering.md))

**3.** Distinguish pilot light from warm standby: what is running in the recovery region before the
event, what is left to do during recovery, and what that means for the RTO.

??? success "Answer"
    Pilot light: data is replicated continuously and core network and identity exist, but compute is
    off or minimal, so recovery must provision and scale compute (tens of minutes to a few hours).
    Warm standby: a complete, smaller copy of the stack runs and can serve, so recovery is promote,
    scale out, and switch traffic (minutes to about an hour). In both, the RPO is replication lag; the
    strategy sets only a lower bound on the RTO, because an untested runbook can be slower than either.
    ([Disaster recovery strategies](../reliability-and-disaster-recovery/disaster-recovery-strategies.md))

**4.** What is static stability, and what are its three practical forms?

??? success "Answer"
    Continuing to operate through a dependency's failure without needing that dependency to recover
    first. Its forms: pre-provision capacity for the loss you plan to survive instead of scaling out
    during the failure (which needs the control plane); cache what you need from elsewhere (signing
    keys, secrets, DNS answers, configuration) with a last-known-good copy that outlives the expected
    outage; and keep the data plane independent of control-plane and cross-region calls on the
    request path.
    ([Advanced resilience and failure containment](../reliability-and-disaster-recovery/advanced-resilience-and-failure-containment.md))

## Level 2 — Apply

**5.** AtlasMart's first tracking design chains DNS, CDN, and load balancer (0.9999 each), a three-zone
API tier (0.999999875), a database pair (0.9995), and the identity provider (0.9995), all in series.
Compute the availability and expected monthly downtime, and say why it misses NFR-2.

??? success "Answer"
    0.9999³ × 0.999999875 × 0.9995 × 0.9995 ≈ 0.99970 × 0.99950 × 0.99950 ≈ 0.99870, or 99.87%. That
    is about 0.0013 × 43,830 minutes ≈ 57 minutes a month against a 43.8-minute budget. The two serial
    99.95% dependencies consume 0.1% between them, the whole budget. Validating tokens locally takes
    the IdP off the chain, and serving stale status from a zone-redundant cache puts the database in
    parallel for reads; together they give about 99.97%, roughly 13 minutes a month.
    ([High availability design](../reliability-and-disaster-recovery/high-availability-design.md))

**6.** The Webhook Ingestor runs three replicas at 0.995 each and needs two of them to carry the
70 events/s peak. Compute the group's availability, compare it with "any one replica is enough", and
state the lesson.

??? success "Answer"
    2-of-3: 3R² − 2R³ = 3 × 0.990025 − 2 × 0.985074875 = 2.970075 − 1.97014975 = 0.99992525. If one
    replica sufficed, 1-of-3 = 1 − 0.005³ = 0.999999875. The difference is several nines, from the
    same three replicas. Lesson: capacity planning and reliability arithmetic must use the same k, and
    the common-cause term (one release on every replica) still dominates either figure.
    ([Reliability engineering](../reliability-and-disaster-recovery/reliability-engineering.md))

**7.** The tier 1 regional runbook steps take 5 (detect), 15 (declare), 3 (fence), 5 (promote), 10
(scale region B), 5 (switch DNS), and 5 (smoke tests) minutes. Scaling needs only the declaration.
What are the sequential total, the critical path, and the margin against NFR-7's RTO?

??? success "Answer"
    Sequential: 5 + 15 + 3 + 5 + 10 + 5 + 5 = 48 minutes. Scaling runs alongside fence and promote, so
    the critical path is 5 + 15 + max(3 + 5, 10) + 5 + 5 = 40 minutes, leaving 20 minutes of the
    1-hour RTO. The largest single item is the human decision, which is why the runbook gives the
    incident commander explicit criteria and a time box. Every duration is an assumption until a game
    day measures it.
    ([Disaster recovery strategies](../reliability-and-disaster-recovery/disaster-recovery-strategies.md))

**8.** Suppose the Notification Provider is down for 20 minutes at the evening peak of about 5.6
notifications/s, and the worker drains with a capped send rate of 15/s. How large is the backlog, how
long does it take to drain, and why cap the rate at all?

??? success "Answer"
    Backlog: 1,200 s × 5.6/s ≈ 6,720 notifications. New ones keep arriving at 5.6/s, so the net drain
    rate is 15 − 5.6 = 9.4/s: 6,720 ÷ 9.4 ≈ 715 s, about 12 minutes. Without the cap the worker would
    hit the provider's rate limit and retry into it. Before sending, the worker checks current status
    so a stale out-for-delivery notice is dropped when "delivered" is already true.
    ([Advanced resilience and failure containment](../reliability-and-disaster-recovery/advanced-resilience-and-failure-containment.md))

## Level 3 — Architect

**9.** A director asks for multi-region active-active for order tracking "to be safe". What does a
strong answer contain?

??? success "Answer"
    Decision: stay multi-AZ in one region for NFR-2 and cover regional loss with the tier 1 warm
    standby. Drivers: 99.9% is met within one region (about 13 minutes a month after the two design
    changes); active-active across regions means asynchronous writes, a non-zero RPO, and conflict
    resolution or single-primary routing, plus much more operating effort. Trade-off accepted: a
    regional event costs up to the 1-hour RTO. What would change it: a 99.99% target with no tolerance
    for regional events, or global users needing low-latency writes near them.
    ([High availability design](../reliability-and-disaster-recovery/high-availability-design.md))

**10.** The team wants to fail over the Event Store primary in production at design load as a chaos
experiment. What must the experiment design contain before you approve it?

??? success "Answer"
    A steady-state hypothesis in user terms (the SLO-A probe passes, reads get labelled
    last-known-good answers, reconciliation shows no acknowledged event lost). Proof it passed in
    staging first. The smallest blast radius that tests it, with the incident commander present and
    owners of affected dependencies told. Abort conditions in SLO terms (the fast-burn alert, or
    failover taking more than 5 minutes) and a stop switch tested beforehand. An error-budget check:
    the experiment runs only if the budget policy allows risk. A recorded result that leads to a fix or
    a wider experiment.
    ([Reliability engineering](../reliability-and-disaster-recovery/reliability-engineering.md))

**11.** Should AtlasMart's tier 1 regional failover be automatic, triggered by health checks, instead
of declared by the incident commander? What does a strong answer contain?

??? success "Answer"
    Decision: keep the human declaration, with written criteria and a time box. Drivers: partial
    failures are common, health checks may not see what matters (the region is up but its database is
    not), and automatic switching can flap between regions and cause data divergence; a regional move
    is costly to undo. Trade-off accepted: about 15 minutes of the 40-minute critical path is the
    decision. What would change it: an RTO of minutes together with health signals proven reliable in
    game days, and fencing that guarantees region A stops writing.
    ([Disaster recovery strategies](../reliability-and-disaster-recovery/disaster-recovery-strategies.md))

**12.** The hub egress path fails and notifications stop. A platform engineer proposes letting the
egress firewall fail open until it recovers. Argue the decision and the alternative.

??? success "Answer"
    Decision: do not fail open, because it would bypass the inspection and allowlisting that justified
    central egress. Instead, make the hub zonal (per-zone firewall instances and routes) so one zone's
    egress failure affects only that zone's workloads. Meanwhile the notification queue buffers sends,
    cached secrets keep inbound webhook verification working, and raised minimum replicas before peaks
    remove the need to pull images. Trade-off: more hub infrastructure and cost. What would change it:
    a hub that cannot be made zonal and as available as the workloads, which argues against central
    egress itself.
    ([Advanced resilience and failure containment](../reliability-and-disaster-recovery/advanced-resilience-and-failure-containment.md))

## Scoring yourself

- 10-12 explained without opening the answers: move on to performance and scalability, and try the
  [multi-region disaster recovery exercise](../system-design-exercises/multi-region-disaster-recovery.md).
- 6-9: reread the pages linked in the answers you missed, then redo the availability arithmetic in
  [High availability design](../reliability-and-disaster-recovery/high-availability-design.md) and the
  runbook timing in [Disaster recovery strategies](../reliability-and-disaster-recovery/disaster-recovery-strategies.md)
  by hand.
- Under 6: start again from [High availability design](../reliability-and-disaster-recovery/high-availability-design.md),
  then do [Lab 03](../labs/lab-03-queue-retries-and-dead-letter.md) to see a queue turn an outage into
  delay.

## Review notes

- Questions 5, 6, 7, and 8 depend on assumed figures that may be re-tuned: the per-component
  availabilities, 0.995 per ingestor replica, the runbook step durations, and the 5.6/s evening peak
  with a 15/s cap. Question 8 deliberately varies the page's 30-minute outage to 20 minutes
  (1,200 × 5.6 ≈ 6,720; 6,720 ÷ 9.4 ≈ 715 s) so it is not a copy of the worked example.
- Question 5 uses 43,830 minutes (730.5 hours) per month, matching the HA page's 43.8-minute budget.
- No page conflict affects these questions. Noted for the coordinator: the DR page's 430 GB event
  store assumes 13-month retention, while the data security page sets 180 days (about 44.4 GB); no
  D13 question uses either size.
