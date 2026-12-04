---
title: Architecture fundamentals
description: "The foundation of the repository: how to think like an architect, from requirements, stakeholders, and quality attributes to SLOs, trade-offs, ADRs, and diagrams."
---

# Architecture fundamentals

This section is the foundation of the whole repository. It teaches how to think like an architect
before teaching any specific technology: how to turn a business problem into requirements, how to
reason about quality attributes and trade-offs, how to communicate a design so others can build and
review it, and how to record decisions so they survive the people who made them.

If you are new to architecture, read these pages in order. If you already build systems, use them to
sharpen the vocabulary you use when you defend a design.

## What you will learn here

- Explain what a Solutions Architect does and does not do, and how the role differs from adjacent roles
- Separate functional requirements from non-functional requirements and write both so they can be tested
- Name the major quality attributes, see how they conflict, and make trade-offs explicit
- Draw and read C4 context, container, and component diagrams
- Write Architecture Decision Records (ADRs) and defend a decision in a review

**Prerequisites:** None. Start here.

## Topics in this section

Every topic from the master curriculum that belongs to this section is listed below with its
status. A link means the page exists; `planned:` shows where it will be created. Status meanings
are explained in the [coverage matrix](../appendices/coverage-matrix.md).

<!-- coverage:start -->
| ID | Topic | Status | Page |
|---|---|---|---|
| **D01** | **Architecture thinking, requirements, and design fundamentals** | | |
| D01-T01 | Business, functional, and non-functional requirements | :material-circle-slice-5: Draft | [functional-vs-non-functional-requirements](functional-vs-non-functional-requirements.md) |
| D01-T02 | Stakeholders, business capabilities, and success metrics | :material-circle-slice-5: Draft | [stakeholders-business-capabilities-and-success-metrics](stakeholders-business-capabilities-and-success-metrics.md) |
| D01-T03 | Constraints, assumptions, dependencies, risks, and scope | :material-circle-slice-5: Draft | [constraints-assumptions-dependencies-risks-and-scope](constraints-assumptions-dependencies-risks-and-scope.md) |
| D01-T04 | As-Is and To-Be architecture, gap analysis, and build vs buy | :material-circle-slice-5: Draft | [as-is-and-to-be-architecture-gap-analysis-and-build-vs-buy](as-is-and-to-be-architecture-gap-analysis-and-build-vs-buy.md) |
| D01-T05 | Architecture quality attributes | :material-circle-slice-5: Draft | [quality-attributes-and-trade-offs](quality-attributes-and-trade-offs.md) |
| D01-T06 | SLAs, SLOs, SLIs, error budgets, and recovery objectives | :material-circle-slice-5: Draft | [slas-slos-slis-error-budgets-and-recovery-objectives](slas-slos-slis-error-budgets-and-recovery-objectives.md) |
| D01-T07 | Trade-offs, principles, ADRs, and architecture governance | :material-circle-slice-5: Draft | [trade-offs-principles-adrs-and-architecture-governance](trade-offs-principles-adrs-and-architecture-governance.md) |
| D01-T08 | Architecture diagrams, C4, UML, and design documents | :material-circle-slice-5: Draft | [c4-model](c4-model.md) |
| D01-T09 | Diagram tools | :material-circle-outline: Planned | planned: `architecture-fundamentals/diagram-tools.md` |
<!-- coverage:end -->

## How to continue

- Follow the [learning paths](../start-here/learning-path.md) for a recommended order.
- Look up unfamiliar terms in the [glossary](../start-here/glossary.md).
- Want to write one of the planned pages? See the
  [contribution guide](https://github.com/vinay9354/architecture-atlas/blob/main/CONTRIBUTING.md).
