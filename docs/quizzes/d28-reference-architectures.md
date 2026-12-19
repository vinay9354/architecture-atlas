---
title: "Quiz: Architecture frameworks and reference models (D28)"
description: "Twelve self-assessment questions across three levels for architecture frameworks and reference models, with hidden answers and links back to the pages."
domain: "Architecture frameworks and reference models"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - reference-architectures
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Architecture frameworks and reference models (D28)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use
AtlasMart's Order Tracking Well-Architected review, its CAF gap table for the 120-application
migration, and its framework kit. They test how to use frameworks, not how their documents are
organized: no pillar lists, version numbers, or publication dates.

!!! abstract "Quiz facts"
    **Covers:** D28-T01 to D28-T04 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** Three requests reach the architecture team in one week: "Is the checkout service ready for
sale day?", "Are we organized to migrate 120 applications?", and "How do our business capabilities,
applications, and platforms fit together over the next three years?" Which family of framework fits
each, and why?

??? success "Answer"
    Checkout readiness: a Well-Architected framework, whose unit is one workload judged against
    pillars. Migration readiness: a cloud adoption framework, whose unit is the organization and its
    cloud operating model (who decides, builds, runs, secures, pays). The three-year fit: an
    enterprise architecture framework, whose unit is the whole portfolio. Picking the wrong unit gives
    the wrong questions: a workload review never asks who approves a migration wave.
    ([Cloud adoption frameworks](../cloud-architecture/cloud-adoption-frameworks.md))

**2.** A Well-Architected review has no pass mark. What, then, does a finding become, and why is an
"accepted" risk different from an ignored one?

??? success "Answer"
    A finding is a missed best practice graded by risk (high risk: foundational, must-do; medium
    risk: enabling), tied to an NFR and backed by the evidence seen. It goes into a prioritized
    improvement plan with an owner and a date, and the milestone lets the next review show progress.
    An accepted risk is a decision by a named owner that the business context justifies it, recorded
    in an ADR, as AtlasMart did for the idle replica floor that NFR-2 requires. Security and
    operational excellence are generally not traded away; an accepted security risk needs an end date.
    ([Well-Architected frameworks](../cloud-architecture/well-architected-frameworks.md))

**3.** Frameworks come in kinds: methods, classification schemas, notations, practice frameworks,
control frameworks, design principles. Why does knowing a framework's kind tell you whether it will
clash with one you already use?

??? success "Answer"
    Frameworks of different kinds answer different questions and combine: a method, a notation, a
    control framework, and a practice framework can sit side by side, each owning its question.
    Frameworks of the same kind applied to the same question compete: two change processes or two risk
    registers produce two sets of artifacts and one is ignored. Notations are the nuance: C4 and
    ArchiMate coexist because they serve different audiences (system and enterprise views), not the
    same question twice.
    ([Architecture frameworks and reference models](../enterprise-architecture/enterprise-architecture-frameworks.md))

**4.** Adoption frameworks list governance, security, and operations alongside strategy, planning,
and migration. Why is reading them as a sequence (migrate first, govern later) the most common and
most expensive mistake?

??? success "Answer"
    Governance, security, and operations apply to the whole environment and run continuously, so they
    must ship with the first production account. Read as phases after migration, workloads land in
    accounts without guardrails, tagging, the log archive, detective controls, or monitoring, and every
    one has to be retrofitted while teams are busy. The guardrails are cheapest when the landing zone
    is empty.
    ([Cloud adoption frameworks](../cloud-architecture/cloud-adoption-frameworks.md))

## Level 2 — Apply

**5.** Finding R1 says the 430 GB tracking event store has never been restored at full size against
the 1-hour RTO. If validation and replay are expected to take 20 minutes of that hour, what restore
throughput must a rehearsal demonstrate, and why does that keep R1 a high-risk issue?

??? success "Answer"
    The restore must finish in 40 minutes = 2,400 s: 430,000 MB ÷ 2,400 s ≈ 179 MB/s sustained,
    about 50% more than the 119 MB/s that would be needed if the whole hour were available. Nobody
    knows whether the database service reaches either figure, because only a small copy was tested:
    that proves the procedure, not the duration. NFR-7 is a tier 1 commitment the evidence does not
    support, so the risk stays high until a timed, full-size rehearsal passes.
    ([Well-Architected frameworks](../cloud-architecture/well-architected-frameworks.md))

**6.** Two weeks before the first migration wave, AtlasMart's CAF gap table lists ten gaps, four
of them High. Which do you act on, in what order, and what happens to the rest?

??? success "Answer"
    Act on the High gaps that block the next milestones: the VM baseline (gap 6) first, because wave 1
    rehosts virtual machines and the landing zone has no patching, backup, or agent baseline; the
    cutover decision-rights ADR (gap 4) before the pilot wave; the missing owner team for rehosted
    applications (gap 2) escalated as a staffing decision; the private link (gap 7) tracked as a wave 5
    dependency. The other six are parked with owners and a review date at the end of wave 2. Each
    gap is a symptom with an owner and a closing artefact, not a maturity score.
    ([Cloud adoption frameworks](../cloud-architecture/cloud-adoption-frameworks.md))

**7.** One tier-1 design review costs 10 person-hours (five reviewers reading for an hour, then a
1-hour meeting). Internal audit asks for a separate COBIT evidence session and the security team for
a separate CSF review per tier-1 service, each the same size. What does that cost a year for
AtlasMart's three tier-1 services, and what is the alternative?

??? success "Answer"
    Today: 3 services × 10 person-hours = 30 person-hours a year. With two extra sessions per
    service: 3 × 3 × 10 = 90 person-hours, three times as much, mostly re-presenting the same
    diagrams, threat model, SLOs, and ADRs. The alternative is the crosswalk: map each section of the
    one review to the CSF function and COBIT objective it evidences once, and hand auditors the
    mapped evidence. Keep design review and control evidence separate as activities while sharing the
    artifacts.
    ([Architecture frameworks and reference models](../enterprise-architecture/enterprise-architecture-frameworks.md))

**8.** A provider checklist asks "Do you use service X to rotate partner webhook secrets?" Rewrite
it for AtlasMart's vendor-neutral question bank and grade the Order Tracking answer.

??? success "Answer"
    Strip the product and keep the capability: "Can a partner's signing secret be rotated without
    rejecting valid requests, with an overlap during which two secrets are accepted, and is the
    procedure documented?" Map it to a quality attribute (security) and an NFR (NFR-5). Evidence: HMAC
    verification with one secret per carrier and no overlap period, so the gap (S1) is a medium risk,
    low effort, closed next sprint by accepting two secrets during rotation. The finding names a
    capability gap, never a product to buy.
    ([Well-Architected frameworks](../cloud-architecture/well-architected-frameworks.md))

## Level 3 — Architect

**9.** You inherit a framework kit of fourteen pieces: notations, review templates, registers, and
ceremonies. Design the process that decides what stays. What does a strong answer contain?

??? success "Answer"
    The decision rule: each piece must name the decision it improves; ask of every artifact "which
    decision did this change in the last year?" and drop pieces with no answer, recording why in an
    ADR. Drivers: framework theatre and framework collecting (two pieces answering the same question)
    cost reading and maintenance time. Keep insurance pieces (an incident severity scale, a DR runbook
    format) that rarely change decisions but matter on the day, reviewed on game days. Tailor
    survivors in writing with an owner and a yearly check, embed them in existing templates and
    pipelines, and crosswalk where two frameworks must both be served. Revisit when a regulator,
    auditor, or acquirer requires a specific framework.
    ([Architecture frameworks and reference models](../enterprise-architecture/enterprise-architecture-frameworks.md))

**10.** Leadership wants a single Well-Architected score per product team on a dashboard, ranked,
to drive improvement across AtlasMart's eight teams. How do you meet the need without breaking the
practice?

??? success "Answer"
    Decline the league table, meet the need behind it. A ranked score turns reviews into audits:
    teams hide gaps, answer "yes" without evidence, and clean reviews are rewarded over closed risks.
    Instead report, per workload, open high-risk issues and their age against its own earlier
    milestones, and, across the portfolio, the themes that recur (restores never rehearsed, no unit
    cost, secrets rotated by hand) so the platform fixes them once for every team. Trade-off: no
    single number to compare teams. It changes only if the board needs a cross-team indicator, and
    then it should count closed risks, not scores.
    ([Well-Architected frameworks](../cloud-architecture/well-architected-frameworks.md))

**11.** Suppose the warehouse system migration lands on a second cloud provider. How should
AtlasMart run adoption and workload reviews across two providers? Give the decision, the drivers,
and what would change it.

??? success "Answer"
    Adoption: one CAF per assessment, named and dated, used as a checklist rather than a programme;
    do not merge two providers' frameworks unless the organization is writing its own multi-cloud
    standard, which is a project in itself. Workload reviews: a version-controlled, vendor-neutral
    question bank, with provider-specific questions in separate sections, answers kept beside the
    ADRs. Drivers: neutrality, comparability across providers, and frameworks that change structure
    often (cite page and date checked). Product suggestions still go through ADRs. Revisit if multi-cloud
    becomes the standard for many workloads.
    ([Cloud adoption frameworks](../cloud-architecture/cloud-adoption-frameworks.md) and
    [Well-Architected frameworks](../cloud-architecture/well-architected-frameworks.md))

**12.** A team proposes building AtlasMart's EU analytics platform by copying a provider's reference
architecture diagram. How do you use a reference architecture well, and when is wholesale adoption
of any framework the right call?

??? success "Answer"
    A reference architecture encodes decisions already reviewed, which is its value, but also someone
    else's constraints. Read its assumptions first (residency, scale, team size, managed services),
    copy the reasoning rather than the diagram where constraints differ, and record each deviation in
    an ADR. Wholesale adoption is right only when a regulator, contract, or acquirer requires that
    specific framework; otherwise tailor the smallest piece that improves a named decision. Trade-off:
    adapting costs design time up front, against inheriting a mismatch that surfaces in production.
    ([Architecture frameworks and reference models](../enterprise-architecture/enterprise-architecture-frameworks.md))

## Scoring yourself

- 10-12 explained without opening the answers: you are ready to run a review; try the
  [design method](../system-design-exercises/design-method.md) next.
- 6-9: reread the pages linked in the answers you missed, then do the in-page labs: the
  vendor-neutral review on [Well-Architected frameworks](../cloud-architecture/well-architected-frameworks.md),
  the one-hour gap review on [Cloud adoption frameworks](../cloud-architecture/cloud-adoption-frameworks.md),
  and the theatre audit on
  [Architecture frameworks and reference models](../enterprise-architecture/enterprise-architecture-frameworks.md).
- Under 6: start from the [section overview](../reference-architectures/index.md) and the
  [trade-offs, principles, ADRs, and governance](../architecture-fundamentals/trade-offs-principles-adrs-and-architecture-governance.md)
  page, because every framework question here ends in an ADR.

## Review notes

- Question 5 depends on the 430 GB event-store size and the 1-hour RTO; the 20-minute validation
  allowance is an assumption stated in the question, and 179 MB/s is quiz arithmetic.
- Question 7 extends the EA page's 10 person-hours per review; the two extra sessions are a
  hypothetical in the question, not page facts.
- Avoided conflict: the EA frameworks page lists NIST AI RMF as skipped because "No AI system in
  production yet (assumption)", while the Phase 7 pages describe AtlasMart's support assistants in
  production. No question depends on whether AtlasMart has AI in production.
- Question 11 is hypothetical (a second provider); the CAF page deliberately leaves AtlasMart's
  provider unnamed, and the quiz does not name it either.
