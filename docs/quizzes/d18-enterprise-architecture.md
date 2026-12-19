---
title: "Quiz: Enterprise architecture, governance, hybrid cloud, and modernization (D18)"
description: "Twelve self-assessment questions across three levels for enterprise architecture and modernization, with hidden answers and links back to the pages."
domain: "Enterprise architecture, governance, hybrid cloud, and modernization"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - enterprise-architecture
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Enterprise architecture, governance, hybrid cloud, and modernization (D18)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use
AtlasMart's 120-application portfolio, its distribution-centre WMS migration, and its hybrid estate
from the D18 pages; nothing here tests framework versions or product names.

!!! abstract "Quiz facts"
    **Covers:** D18-T01 to D18-T04 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** Enterprise architecture is often mistaken for an approval gate or for solution architecture
at a larger scale. Explain why it is neither, and name the three things it supplies that no single
solution design can.

??? success "Answer"
    EA sets shared rules and the sequence of change; teams decide inside them, so a board that
    approves every change becomes the bottleneck it was meant to remove. A solution architect
    optimizes one system, while EA trades off across systems and may make one system worse to make
    the estate better (retiring a team's favourite tool). What it supplies across the estate is
    visibility, ownership, and sequencing.
    ([Enterprise architecture practice](../enterprise-architecture/enterprise-architecture-practice.md))

**2.** TOGAF's Architecture Development Method is a method; the Zachman Framework is an ontology.
What does each give an architect, and why can Zachman never tell you what to do first?

??? success "Answer"
    A method is an ordered set of steps with inputs and outputs: the ADM runs from vision through
    business, information systems, and technology architecture to migration planning and change
    management. An ontology is a classification grid (six interrogatives against levels of detail)
    that says which kinds of description a complete architecture needs. Zachman is a completeness
    check; it says nothing about order, priority, or decisions, so use it to spot gaps, then stop.
    ([Enterprise architecture frameworks](../enterprise-architecture/enterprise-architecture-frameworks.md))

**3.** What is the difference between a move group and a migration wave, and why must a move group
never be split across waves?

??? success "Answer"
    A move group is the smallest set of components that must change together because splitting
    them breaks or slows them; a wave is a batch of applications going live in one planned window.
    Waves are built from whole move groups. Splitting a direct dependency puts its chatty calls on
    the hybrid link: 200 sequential calls with 5 ms added each cost 1,000 ms per user action, the
    classic one-second regression after a "no change" rehost.
    ([Legacy modernization and migration](../enterprise-architecture/legacy-modernization-and-migration.md))

**4.** Distinguish data residency from sovereignty, and explain why adopting a provider's
sovereign-cloud offering is closer to adding a provider than to adding a region.

??? success "Answer"
    Residency is where data is stored, processed, and accessed from; sovereignty is whose law
    governs it and who can compel access. Sovereign offerings add jurisdiction-bound operations,
    staffing, and key control, sometimes run by a local partner or disconnected, and they are
    separate services with narrower catalogs and separate accounts. If residency alone is the
    requirement, a standard in-country region usually meets it.
    ([Hybrid and multi-cloud architecture](../enterprise-architecture/hybrid-and-multi-cloud-architecture.md))

## Level 2 — Apply

**5.** In a rehearsal of the WMS cutover, draining CDC lag and comparing checksums takes 35 minutes
instead of the budgeted 20; every other step matches the page's budget. Recompute the plan. Does it
still fit the 2-hour window, and where is the rollback point now?

??? success "Answer"
    Pause 5 + drain and compare 35 + re-point 10 + smoke tests 25 = 75 minutes to the go or no-go
    decision. Reserved rollback 15 brings it to 90, leaving 30 minutes of buffer instead of 45, so
    it still fits. The rollback point moves to minute 75: until then the on-premises database has
    had no writes since the pause and rollback is a re-point. The shrinking buffer is a signal to
    find the drain time's cause before the real window.
    ([Legacy modernization and migration](../enterprise-architecture/legacy-modernization-and-migration.md))

**6.** Midway through the migration, a reporting page already moved to the cloud makes 35
sequential database calls to the WMS database still on premises, across a link with a 10 ms round
trip. The page's latency budget is 300 ms. What happens, and what are your options?

??? success "Answer"
    35 × 10 = 350 ms on the network alone, already over the 300 ms budget before any query runs:
    the chatty tiered-hybrid failure. Options: batch the calls into a few coarse ones, cache or
    serve a read copy (CDC) in the cloud, or move the page back into the WMS move group so it moves
    with its data. The deeper lesson is that the dependency was direct and should have been typed so
    during discovery. ([Hybrid and multi-cloud architecture](../enterprise-architecture/hybrid-and-multi-cloud-architecture.md)
    and [Legacy modernization and migration](../enterprise-architecture/legacy-modernization-and-migration.md))

**7.** The legacy SMS notifier is an Eliminate candidate with two consumers: the OMS and the
delivery-slot reminder tool (itself Eliminate). Sequence its retirement, and estimate what the
fourteen eliminations release and cost at the page's illustrative figures.

??? success "Answer"
    Move reminders to the Notification Worker and retire the reminder tool; switch OMS order
    messages to the Notification Worker; confirm zero inbound flows for 30 days and run a scream
    test with quick rollback; then retire, removing accounts, keys, firewall rules, and DNS records.
    At 25 CU per application per month: 14 × 25 = 350 CU per month, 4,200 CU per year released, for
    14 × 10 = 140 person-days of decommissioning that the roadmap must fund.
    ([Enterprise architecture practice](../enterprise-architecture/enterprise-architecture-practice.md))

**8.** A team proposes adopting ArchiMate models in a repository tool. Walk the proposal through
the page's pick-tailor-combine steps for AtlasMart and say what you would conclude today.

??? success "Answer"
    Start from a problem: which decision is going badly that formal models would fix? AtlasMart's
    audiences are engineers, it has no modelling tool, and C4 plus a YAML repository answer today's
    questions, so ArchiMate stays skipped. If a real problem appears, pick the smallest piece, tailor
    it in an ADR with owner and dropped parts, embed it in existing templates, and review it yearly.
    The revisit trigger: the repository outgrows YAML and C4, or a regulator asks for formal models.
    ([Enterprise architecture frameworks](../enterprise-architecture/enterprise-architecture-frameworks.md))

## Level 3 — Architect

**9.** Design AtlasMart's enterprise governance so that eight product teams move fast and the
monthly review board does not become a queue.

??? success "Answer"
    A strong answer contains: **decision**, a federated EA function, a standards catalogue in rings
    (adopt, trial, assess, hold), and review routed by blast radius (team review, cross-team review
    for shared platforms, data domains, or hard-to-reverse choices, the board only for exceptions
    and standards changes); **drivers**, autonomous teams and automated platforms; **trade-off**,
    drift where rules are not automated, so fitness functions and guardrails enforce them; **what
    would change it**, regulated change that needs sign-off evidence, or many expiring exceptions.
    ([Enterprise architecture practice](../enterprise-architecture/enterprise-architecture-practice.md))

**10.** AtlasMart prepares for a stock-exchange listing: the audit committee adopts COBIT, and an
outsourced service desk contract uses ITIL terms. How do you bring both in without a second set of
processes?

??? success "Answer"
    A strong answer contains: **decision**, adopt the pieces the triggers require, not the
    packages; map existing evidence (ADRs, pipeline logs, access reviews, the CSF profile) to COBIT
    objectives through one crosswalk; adopt ITIL vocabulary while keeping SRE incident practice and
    canary-pipeline change evidence; **drivers**, the skip table's revisit triggers have fired;
    **trade-off**, a crosswalk to maintain, with an owner; **what would change it**, a regulator
    demanding sign-off evidence that automation cannot produce.
    ([Enterprise architecture frameworks](../enterprise-architecture/enterprise-architecture-frameworks.md))

**11.** Three of AtlasMart's on-premises applications write to one shared database; one is
classified refactor, the other two rehost. Plan their migration.

??? success "Answer"
    A strong answer contains: **decision**, either one move group for all three plus the database,
    or an ownership split first so each application owns its data; separate the move from the
    redesign (rehost or replatform first, refactor in the cloud) unless the redesign is the reason;
    bulk copy plus CDC before the window; **drivers**, direct dependencies, one writer per data set;
    **trade-off**, a larger, later wave versus a split costing time now; **what would change it**,
    the refactor being the reason to move, or a cutover window too short for the group.
    ([Legacy modernization and migration](../enterprise-architecture/legacy-modernization-and-migration.md))

**12.** A large business customer will sign only if AtlasMart's tracking API runs on the customer's
own cloud provider, a different one from AtlasMart's. Apply the multi-cloud decision guide and
outline the design.

??? success "Answer"
    A strong answer contains: **decision**, customer demand is a reason that holds up when real, so
    cost it and, if the benefit wins, adopt partitioned multi-cloud for this workload only;
    **design**, one IdP, workload identity federation instead of keys, a landing zone from the same
    policy intent, one SIEM, copies inside C-4; **drivers**, contract value against platform,
    people, and egress cost (move results, not raw data); **trade-off**, dual skills; **what would
    change it**, the demand staying hypothetical or one customer not covering the cost.
    ([Hybrid and multi-cloud architecture](../enterprise-architecture/hybrid-and-multi-cloud-architecture.md))

## Scoring yourself

- 10-12 explained without opening the answers: move on to the AI and machine learning foundations,
  or to [case study 09](../end-to-end-case-studies/cs-09-hybrid-migration-with-private-connectivity.md),
  which carries the WMS migration through in full.
- 6-9: reread the pages linked in the answers you missed, then do the in-page lab
  [classify a portfolio and pack it into waves](../enterprise-architecture/legacy-modernization-and-migration.md#hands-on-lab-classify-a-portfolio-and-pack-it-into-waves).
- Under 6: start again from [Enterprise architecture practice](../enterprise-architecture/enterprise-architecture-practice.md)
  and do its portfolio-classification lab before rereading the migration and hybrid pages.

## Review notes

- Question 5 uses the illustrative WMS cutover budget (5, 20, 10, 25, 15, 45 minutes); if case
  study 09 owns a different budget, align with whichever page is canonical.
- Question 7 depends on the practice page's illustrative 25 CU per month and 10 person-days per
  Eliminate application, and on the SMS notifier's two consumers.
- Question 6 adds a quiz-only scenario (35 calls, 300 ms budget); the 10 ms round trip is the hybrid
  page's illustrative figure, not an AtlasMart measurement.
- Question 10 relies on the frameworks page's skip table (COBIT and ITIL revisit triggers). That
  page assumes AtlasMart has no AI system in production, which later AI pages may not match; no
  question here depends on it.
