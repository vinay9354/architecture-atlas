---
title: "Quiz: FinOps, cost architecture, and sustainability"
description: "Twelve self-assessment questions across three levels for FinOps and sustainability, with hidden answers and links back to the pages."
sidebar_label: "Quiz: FinOps and sustainability"
level: mixed
minutes: 25-35
checked: 2026-12-18
---

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use the
AtlasMart Order Tracking showback and the nightly analytics batch from the [cost and sustainability](../../learn/reliability-and-operations/cost-and-sustainability.md) pages, with the pages'
illustrative cost units (CU) and carbon figures; nothing here tests prices, discounts, or tool names.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** Commitment coverage and commitment utilization both sound like "how well are we using our
commitment". Distinguish them, and say which one warns you that a commitment was bought against a
baseline that later shrank.

<details>
<summary>Answer</summary>

Coverage is the share of eligible usage billed at a committed rate; utilization is the share of
what was committed that was actually used. Unused commitment is still paid, so utilization below
100% for weeks is the warning sign of a shrunken or misunderstood baseline. Low coverage only
means more usage than necessary is paying the on-demand rate.
([Cloud cost models and FinOps](../../learn/reliability-and-operations/cloud-cost.md))

</details>

**2.** Allocation uses three sources: the account a resource lives in, its tags, and split rules.
Why is the account the strongest of the three, and what is the difference between allocation and
attribution?

<details>
<summary>Answer</summary>

The account cannot be mislabelled, whereas anyone who can edit a tag can change where a cost lands,
and split rules are agreed conventions for shared costs. Allocation answers "whose cost is this?"
for 100% of the bill (unallocated cost is a quality metric that should trend to zero). Attribution
goes further and links cost to an outcome or driver, such as a product or feature, so it can feed
unit economics.
([Cloud cost models and FinOps](../../learn/reliability-and-operations/cloud-cost.md))

</details>

**3.** Explain the difference between operational and embodied emissions, and say which of the three
reduction levers (energy efficiency, hardware efficiency, carbon awareness) acts on each.

<details>
<summary>Answer</summary>

Operational emissions are the energy the software consumes multiplied by the carbon intensity of
that electricity (O = E × I). Embodied emissions are a share of the hardware's manufacture,
transport, and disposal, allocated by how much of it the software reserves and for how long.
Energy efficiency shrinks E and carbon awareness picks a lower I, so both act on the operational
part; hardware efficiency shrinks the reserved hardware share and therefore the embodied part.
([Sustainable and carbon-aware architecture](../../learn/reliability-and-operations/sustainable-architecture.md))

</details>

**4.** The Software Carbon Intensity (SCI) specification defines a score, not a total. What does
that mean, and what are its two consequences for how a team can improve its number?

<details>
<summary>Answer</summary>

SCI is ((E × I) + M) per R: total emissions divided by a functional unit (per order, per call,
per job). First, a system that grows can still improve its score, because the score measures
emissions per unit of useful output. Second, market-based measures (offsets, certificates, power
purchase agreements) are excluded, so the only way to lower the score is to change the system
through energy efficiency, hardware efficiency, or carbon awareness.
([Sustainable and carbon-aware architecture](../../learn/reliability-and-operations/sustainable-architecture.md))

</details>

## Level 2 — Apply

**5.** Using the page's illustrative rates (one node-hour on demand = 4 CU, `c / r` = 0.6), a new
node slot will run 16 hours on each of the 30 days in every month of the term. Should it be
committed, and what is the monthly difference?

<details>
<summary>Answer</summary>

It runs 16 × 30 = 480 of 730 hours, a utilization of 65.8%, above the 60% break-even, so commit.
Committed: 730 × 2.4 = 1,752 CU. On demand: 480 × 4 = 1,920 CU. The commitment saves 168 CU per
month, but only if the 480 hours hold for the whole term; the decision uses expected utilization
over the term, not this month's.
([Cloud cost models and FinOps](../../learn/reliability-and-operations/cloud-cost.md))

</details>

**6.** A new team requests 2 vCPU on AtlasMart's shared prod cluster for every hour of a
month. What does showback report for them at the page's loaded rate, and why is that rate 1.13 CU
per requested vCPU-hour rather than the committed 0.6 CU?

<details>
<summary>Answer</summary>

2 × 730 = 1,460 requested vCPU-hours × 1.1325 ≈ 1,653.45 CU. The loaded rate is the whole cluster
bill after the commitment divided by all tenants' requests: 14,496 ÷ 12,800 = 1.1325 ≈ 1.13. It mixes
committed and on-demand node-hours, and it carries idle and system overhead spread proportionally
(tenants request only 72% of the allocatable vCPU-hours). Requests are the driver because they
reserve capacity; next month the new team's requests also enlarge the denominator.
([Cloud cost models and FinOps](../../learn/reliability-and-operations/cloud-cost.md))

</details>

**7.** The carrier meeting moves to the morning, so the nightly analytics batch (4 hours, E = 0.64
kWh, M = 45.66 gCO2e, R = 60) must finish by 11:00 instead of 16:00. Using the page's hourly
forecast, which window does the scheduler choose and what is the SCI?

<details>
<summary>Answer</summary>

Windows may start 00:00 to 07:00. The best is 07:00-11:00: (250 + 220 + 190 + 160) ÷ 4 = 205
gCO2e/kWh (06:00-10:00 averages 232.5). O = 0.64 × 205 = 131.2 g; C = 131.2 + 45.66 = 176.86 g;
SCI = 176.86 ÷ 60 ≈ 2.95 gCO2e per 1,000 orders, against 3.75 for the 01:00 default and 2.28
with the 16:00 deadline. The deadline, a business requirement, sets how much carbon awareness can
deliver.
([Sustainable and carbon-aware architecture](../../learn/reliability-and-operations/sustainable-architecture.md))

</details>

**8.** AtlasMart schedules its dev and staging node pools (2 nodes each, 4 vCPU per node, on demand
all month) to run 12 hours on weekdays. Which sustainability lever is this, and roughly how many
vCPU-hours and how much gross cost does it remove per month?

<details>
<summary>Answer</summary>

Hardware efficiency (removing idle; it also cuts energy). The pools run 2 × 2 × 4 × 730 = 11,680
vCPU-hours, or 11,680 CU at 1 CU per vCPU-hour. The schedule keeps 60 of 168 hours a week, so it
removes 108 ÷ 168 ≈ 64%: about 7,508.57 vCPU-hours and 7,508.57 CU gross (7,208.57 CU net of
the 300 CU scheduler). Energy falls roughly in proportion, minus any always-on control-plane
share. ([Cloud cost models and FinOps](../../learn/reliability-and-operations/cloud-cost.md)
and [Sustainable and carbon-aware architecture](../../learn/reliability-and-operations/sustainable-architecture.md))

</details>

## Level 3 — Architect

**9.** You own AtlasMart's compute commitments for the coming year. A right-sizing pass may remove
one baseline node within about six months, and the platform team is benchmarking another instance
family. Set out the commitment decision and how you would run it.

<details>
<summary>Answer</summary>

A strong answer contains: **decision**, commit 5 of the 6 baseline nodes, preferably spend-based
because the node family may change, with nodes 7-12 on demand or spot; **drivers**, break-even at
`c / r` = 0.6 and node 6's expected utilization over the term of 50%; **trade-off accepted**,
about 1,168 CU per month forgone versus committing six; **operation**, a named owner reviewing
coverage and utilization monthly and staggered purchases; **what would change it**, right-sizing
cancelled or the new family proving stable for the whole term.
([Cloud cost models and FinOps](../../learn/reliability-and-operations/cloud-cost.md))

</details>

**10.** The shared prod cluster, observability platform, and network hub serve every team. Design the
split rules for these shared costs, including what happens to the cluster's idle capacity, so that
showback is trusted and later chargeback does not turn into argument.

<details>
<summary>Answer</summary>

A strong answer contains: **drivers** that are measurable and consumer-controlled (requested
vCPU-hours for the cluster, GB ingested for observability, attachments or GB processed for the
hub); **idle** either spread proportionally (simple, hides waste) or shown as the platform team's
own line (exposes waste, needs an owner who acts), with the choice stated; **process**, rules
published in advance, changed only at period boundaries, unallocated cost driven to zero;
**trade-off and trigger**, showback first, chargeback only once the rules stop being disputed.
([Cloud cost models and FinOps](../../learn/reliability-and-operations/cloud-cost.md))

</details>

**11.** Several AtlasMart teams want their deferrable jobs (reprocessing, backups, reports) to become
carbon-aware. Design a shared carbon-aware scheduling capability for them.

<details>
<summary>Answer</summary>

A strong answer contains: **contract**, each job registers duration, earliest start, and deadline,
and the signal only chooses among windows that meet the deadline (overruns add capacity);
**resilience**, an authenticated feed and a fallback to the default start when the forecast is
missing; **herding**, jobs spread across acceptable windows, not all in the cleanest hour;
**measurement**, window, intensity (average or marginal, recorded), and energy proxy per run;
**trade-off and trigger**, time shifting first, location shifting only when residency, data
gravity, and spare non-DR capacity allow it.
([Sustainable and carbon-aware architecture](../../learn/reliability-and-operations/sustainable-architecture.md))

</details>

**12.** AtlasMart's leadership wants one monthly report that shows cost and carbon together for
Order Tracking. Which measures would you put in it, where do cost and carbon agree or pull apart,
and how would you settle a conflict?

<details>
<summary>Answer</summary>

A strong answer contains: **measures**, unit metrics beside totals (CU per 1,000 orders and reads,
vCPU-hours and GB-months per 1,000 orders, an SCI per functional unit), with provider carbon data
used quarterly to confirm the trend because it lags by weeks; **agreement**, idle removal,
right-sizing, caching, compression, data lifecycle; **tension**, zone headroom for NFR-2, location
shifting (transfer cost), extending hardware life; **settling**, an ADR weighed against the NFRs,
so headroom that buys availability is reported as the cost of reliability, not waste.
([Cloud cost models and FinOps](../../learn/reliability-and-operations/cloud-cost.md) and
[Sustainable and carbon-aware architecture](../../learn/reliability-and-operations/sustainable-architecture.md))

</details>

## Scoring yourself

- 10-12 explained without opening the answers: move on to the enterprise architecture pages, and
  bring unit costs into your next design review.
- 6-9: reread the pages linked in the answers you missed, then do the
  [showback and commitment calculator](../../learn/reliability-and-operations/cloud-cost.md#hands-on-lab-a-showback-and-commitment-calculator)
  lab.
- Under 6: start again from [Cloud cost models and FinOps](../../learn/reliability-and-operations/cloud-cost.md),
  rework its Steps 2 to 5 by hand, and then build the
  [carbon-aware window picker](../../learn/reliability-and-operations/sustainable-architecture.md#hands-on-lab-a-carbon-aware-window-picker).
