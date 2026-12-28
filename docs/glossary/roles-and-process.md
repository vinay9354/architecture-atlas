---
title: "Glossary: roles and process"
description: "23 terms, each with one short definition."
sidebar_label: "Roles and process"
sidebar_position: 1
---

## Solutions Architect (SA)

The person accountable for the significant technical decisions of a solution: the decisions that
are expensive to change later, cross team or system boundaries, or determine whether quality
attribute targets can be met. Works between business stakeholders and engineering teams.

## Enterprise Architect (EA)

Focuses on the organization's whole technology portfolio over years: capability maps, standards,
roadmaps, and governance, rather than one solution.

## Software Architect

Focuses on the internal structure of one application or service: modules, patterns, code-level
quality, and the team's engineering practices.

## Stakeholder

Anyone who affects or is affected by the system: sponsors, users, operators, security, compliance,
finance, partner teams.

## Architecture Decision Record (ADR)

A short, numbered document recording one significant decision: context, options, decision,
consequences. Immutable once accepted; superseded by a newer ADR rather than edited.

## Trade-off

A choice in which improving one quality attribute or goal worsens another. Architecture is largely
the management of trade-offs under constraints.

## Constraint

A fixed condition the design must satisfy and cannot negotiate away: a regulation, a budget, an
existing system, a deadline, a mandated technology.

## Assumption

Something taken to be true that has not been verified. Every assumption is a risk until checked.

## Technical debt

The future cost created by a design or implementation shortcut taken now. Sometimes a deliberate
trade-off; always something to record and pay down intentionally.

## Architecture principle

A short, durable rule that guides decisions across a portfolio ("prefer managed services unless
the data cannot leave our network"), always stated with its rationale and implications.

## Architecture review board (ARB)

A standing group that reviews significant designs against principles and standards. Useful for
irreversible decisions; harmful when it must approve every change.

## Design review

A structured conversation about a proposed design before it is built, focused on requirements
coverage, trade-offs, risks, and the decisions that are expensive to reverse.

## Threat model

A structured analysis, per trust boundary, of how an attacker could compromise a system and which
control mitigates each threat; STRIDE is a common checklist of threat types.

## Technology lifecycle / end of life (EOL)

The stages a technology passes through in an organization (assess, trial, adopt, hold, retire).
End of life is the date after which the vendor stops support and security fixes, which must be
planned for before it arrives.

## Business capability

Something the organization does or needs to do, stated independently of how ("track shipments"),
used to map stakeholders, systems, and investment.

## Key performance indicator (KPI)

A business measure with a target and a baseline that tells whether a goal is being met, for
example the number of order-status support calls per week.

## RAID log

A living register of Risks, Assumptions, Issues, and Dependencies, each with an owner, a status,
and what will resolve it.

## MoSCoW

A prioritization scheme that sorts requirements into Must have, Should have, Could have, and Won't
have (this time).

## As-Is / To-Be architecture

The current state of a system or landscape (As-Is) and the intended future state (To-Be); the
difference between them is the gap analysis.

## Gap analysis

A comparison of As-Is against To-Be that lists what must be built, bought, changed, or retired to
get from one to the other.

## Proof of concept (PoC) / Minimum viable product (MVP)

A PoC answers one technical question ("can carrier webhooks arrive within 60 seconds?") and is
thrown away. An MVP is the smallest product that delivers real value to real users and is kept.

## Fitness function

An automated check that measures whether the architecture still has a required property (for
example "no module in the domain layer imports the web layer", or "p95 latency under 300 ms").

## Architecture Tradeoff Analysis Method (ATAM)

A structured review method from the Software Engineering Institute (SEI) that elicits quality
attribute scenarios, builds a utility tree, and identifies sensitivity points, trade-off points,
and risks.
