---
title: "Quiz: Cloud and infrastructure architecture (D10)"
description: "Twelve self-assessment questions across three levels for cloud and infrastructure architecture, with hidden answers and links back to the pages."
domain: "Cloud and infrastructure architecture"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - cloud-architecture
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Cloud and infrastructure architecture (D10)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use
AtlasMart's landing zone (29 accounts, a network hub, one prod Kubernetes cluster of six 4-vCPU
nodes) and the Order Tracking System's sale-day peak; nothing here tests product names, quota
values, or prices, which the pages tell you to look up.

!!! abstract "Quiz facts"
    **Covers:** D10-T01 to D10-T05 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** Why do the pages treat lock-in as an exit cost rather than a yes-or-no property, and where
does that cost come from?

??? success "Answer"
    Every choice has some cost of leaving; the useful question is how large it is and how likely you
    are to pay it. The cost comes from proprietary APIs and semantics, data gravity (volume and
    transfer time), identity and policy models written in one provider's language, operational
    knowledge and tooling, and multi-year contracts. A service is worth its lock-in when its value
    clearly exceeds the exit cost times the probability of exit.
    ([Cloud service and deployment models](../cloud-architecture/cloud-service-and-deployment-models.md))

**2.** AtlasMart is described as a bridge tenancy model. What is siloed, what is pooled, and what
does each half need to stay safe?

??? success "Answer"
    Accounts silo each team's data services, permissions, and bills; the per-environment Kubernetes
    cluster is pooled, with teams separated by namespaces. The pooled layer needs bulkheads (quotas,
    network policies) and enforced tenant context so one team cannot starve or reach another. The
    siloed layer needs automation, because many copies of the same set-up drift when built by hand.
    ([Cloud building blocks and landing zones](../cloud-architecture/cloud-building-blocks-and-landing-zones.md))

**3.** Why is automated clean-up of cloud resources staged instead of a single delete, and what
makes it possible to find whom to warn?

??? success "Answer"
    A sweep that deletes immediately can destroy something that mattered, so clean-up goes notify the
    owner, stop or snapshot, wait, then delete. Mandatory `owner-team` tags make owners findable,
    expiry tags on sandbox and preview resources say when they may go, and detective rules report
    orphans such as unattached volumes or idle load balancers. Whole accounts follow the same idea:
    suspend first, keep logs for the retention period, then close.
    ([Multi-account strategy and infrastructure automation](../cloud-architecture/multi-account-strategy-and-infrastructure-automation.md))

**4.** In Kubernetes sizing, what are a pod's request, its actual usage, and a node's allocatable
capacity, and which two of them does the scheduler compare?

??? success "Answer"
    The request is the CPU and memory reserved for a container; usage is what it really consumes;
    allocatable is the node's capacity minus reservations for the operating system, kubelet, and
    eviction thresholds. The scheduler places pods by comparing requests with allocatable capacity,
    never with usage, and the HPA measures CPU utilization against the request. That is why the
    request, not the load, is the real sizing lever and the cost driver.
    ([Compute options and sizing](../cloud-architecture/compute-options-and-sizing.md))

## Level 2 — Apply

**5.** The Tracking API runs 3 replicas for 20 hours and 6 for a 4-hour evening peak on 26 normal
days, and 9 for 12 hours and 3 for 12 hours on 4 sale days. Compare replica-hours with a fleet fixed
at 9, say whether the bill falls, and check static stability through a zone loss.

??? success "Answer"
    Normal days: 26 × (20 × 3 + 4 × 6) = 26 × 84 = 2,184. Sale days: 4 × (12 × 9 + 12 × 3) = 4 × 144 =
    576. Elastic total 2,760 against 9 × 24 × 30 = 6,480, so about 42.6%. The bill does not fall if
    the billed layer (six fixed nodes) stays the same size; the saving is headroom, not money. With
    three replicas per zone, losing a zone leaves 6, so by the 1.5 × N rule the design is statically
    stable for any peak needing at most 9 ÷ 1.5 = 6 replicas.
    ([Cloud service and deployment models](../cloud-architecture/cloud-service-and-deployment-models.md))

**6.** Order Tracking needs 1.83 vCPU of real work at the design peak. Each 4-vCPU node reserves
0.2 vCPU for the system and 0.3 vCPU for node agents, and the pods request 13.35 vCPU at the HPA
maximum. Does the six-node cluster hold with a 70% target, and with a zone lost?

??? success "Answer"
    Capacity needed: 1.83 ÷ 0.7 ≈ 2.61 vCPU, far below the cluster. Allocatable per node: 4 − 0.2 −
    0.3 = 3.5 vCPU, so six nodes give 21 vCPU and, with a zone (two nodes) lost, four give 14 vCPU.
    At the HPA maximum, 13.35 ÷ 21 ≈ 64% with all zones and 13.35 ÷ 14 ≈ 95% with one lost: it fits,
    tightly. Totals are not enough, though: packing works per node, and with a 2-vCPU API request
    only one such pod fits in a node's 3.5 vCPU, so the HPA maximum would leave pods pending.
    ([Compute options and sizing](../cloud-architecture/compute-options-and-sizing.md))

**7.** The prod cluster starts at 6 nodes of 4 vCPU and may grow to 18 on sale day. Size the vCPU
quota request, and work out what NFR-2's 99.9% monthly target allows now that notifications leave
through the hub's egress path.

??? success "Answer"
    Today 6 × 4 = 24 vCPU; at the autoscaler maximum 18 × 4 = 72 vCPU; a node-image rollout that
    replaces every node can briefly double that to 144 vCPU. The request is 144 vCPU plus headroom,
    not 24. NFR-2 allows 0.1% of a month: 0.001 × 30.4 days × 1,440 minutes ≈ 43.8 minutes. Every
    hub egress outage now spends that budget for notifications, so the hub must span all three zones
    and hold a target at least as strict as the workloads behind it.
    ([Cloud building blocks and landing zones](../cloud-architecture/cloud-building-blocks-and-landing-zones.md))

**8.** Both providers pass every gate. Weights are 30, 20, 20, 15, 15; the incumbent scores 5, 4, 4,
3, 3 and the alternative 1, 2, 5, 4, 3. Which wins, and could the alternative win by improving every
score except the first?

??? success "Answer"
    Incumbent: 30 × 5 + 20 × 4 + 20 × 4 + 15 × 3 + 15 × 3 = 150 + 80 + 80 + 45 + 45 = 400.
    Alternative: 30 × 1 + 20 × 2 + 20 × 5 + 15 × 4 + 15 × 3 = 30 + 40 + 100 + 60 + 45 = 275. Even with
    5 on every criterion but the first, it reaches 30 + 100 + 100 + 75 + 75 = 380, still below 400.
    Fit with the existing landing zone and skills dominates, so a single attractive feature becomes a
    requirement to evaluate on the incumbent first.
    ([Cloud providers: principles before catalogs](../cloud-architecture/cloud-providers-principles-before-catalogs.md))

## Level 3 — Architect

**9.** Finance proposes buying a long commitment covering the prod cluster's full 18-node maximum.
Using the page's capex-versus-opex reasoning, what would you commit to, and what not?

??? success "Answer"
    A strong answer commits only to the measured always-on baseline (the six-node minimum, needed
    100% of the month) and leaves sale-day burst nodes on demand. Drivers: with an illustrative k of
    2.5, on-demand wins for capacity needed less than 1 ÷ 2.5 = 40% of the time, and burst nodes run
    a few days a month; managed databases billed per instance are baseline too. Trade-off accepted:
    paying the on-demand premium on burst hours. What would change it: measured usage showing more
    nodes busy most of the month, or other tenants raising the steady floor.
    ([Cloud service and deployment models](../cloud-architecture/cloud-service-and-deployment-models.md))

**10.** The platform team wants a spot node pool in prod to hold the nodes between the minimum of 6
and the maximum of 18. Would you approve it for Order Tracking's services?

??? success "Answer"
    A strong answer keeps Order Tracking on on-demand nodes in prod and allows spot in dev and
    staging, as the page decided, possibly with a tainted prod spot pool for other tenants'
    checkpointed, idempotent queue workers. Drivers: the footprint is small, so savings are small,
    while correlated interruptions during a sale would threaten NFR-2 and the zone-loss plan. A spot
    pool would need diversification, an on-demand base, and disruption budgets. Trade-off accepted:
    a higher bill. What would change it: a much larger footprint, or workloads proven to shut down
    within the interruption notice.
    ([Compute options and sizing](../cloud-architecture/compute-options-and-sizing.md))

**11.** A new two-person team asks to deploy its first service into an existing team's prod account
"just to start this week" instead of waiting for vended accounts. What do you decide?

??? success "Answer"
    A strong answer vends dev, staging, and prod accounts for the team and treats the request as a
    signal that vending must stay fast (under one working day). Drivers: shared accounts mix blast
    radius, quotas, permissions, and bills, and this is the start of shared-account creep that makes
    "who owns this?" unanswerable. Trade-off accepted: a day's wait and baseline cost multiplied per
    account. What would change it: a tiny service sharing the same team, risk, and lifecycle as the
    host account's, where a namespace in the existing account is enough.
    ([Multi-account strategy and infrastructure automation](../cloud-architecture/multi-account-strategy-and-infrastructure-automation.md))

**12.** A product manager wants Order Tracking prod moved to another EU region of the same provider,
closer to new customers but with a single isolated location inside it. How do you answer?

??? success "Answer"
    A strong answer stops at the gates: the three-zone EU region requirement (C-4 with NFR-2's zone
    survival) fails, so no weighted score can rescue it. The region might still host non-critical
    or latency-only components, such as a cache or edge content. Drivers: in a single-location
    region, fault domains spread hardware but do not survive a site loss. Trade-off accepted: higher
    latency for those customers. What would change it: the region gaining three isolated locations,
    or a DR design in which that region is one of two.
    ([Cloud providers: principles before catalogs](../cloud-architecture/cloud-providers-principles-before-catalogs.md))

## Scoring yourself

- 10-12 explained without opening the answers: move on to the containers and Kubernetes pages, or
  follow the landing zone end to end in
  [case study 08](../end-to-end-case-studies/cs-08-multi-account-landing-zone-and-hub-and-spoke-network.md)
  and try the [multi-account landing zone exercise](../system-design-exercises/multi-account-landing-zone.md).
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 15](../labs/lab-15-infrastructure-module-and-static-checks.md) (an infrastructure module with
  static checks) and run the node-packing script on the compute sizing page.
- Under 6: start again from
  [Cloud service and deployment models](../cloud-architecture/cloud-service-and-deployment-models.md)
  and redo each worked example's arithmetic by hand (replica-hours, allocatable capacity, quota
  sizing) before reading on.

## Review notes

- Question 7's 43.8 minutes is the building-blocks page's figure; the 30.4-day month used to show
  the arithmetic is derived here (the service-models page uses a 30-day month for replica-hours).
- Question 9 applies the illustrative k = 2.5 from the service-models page to the 6-node minimum
  and 18-node maximum from the compute and building-blocks pages; the pages do not combine them.
- Question 10's tainted spot pool for other tenants is an extension; the compute page decides only
  "no spot in prod for these services, spot allowed in dev and staging".
- Question 12's "closer to new customers" scenario is new; the gate it applies (a three-zone EU
  region, C-4 and NFR-2) is from the provider-selection example.
- No conflicts found among the five pages: 29 accounts, the 6-to-18-node prod pool, the 24, 72, and
  144 vCPU figures, and the 25-to-28 hub attachments agree wherever they repeat.
