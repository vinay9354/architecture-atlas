---
title: "Architecture fundamentals"
description: "The foundation of the repository: how to think like an architect, from requirements, stakeholders, and quality attributes to SLOs, trade-offs, ADRs, and diagrams."
---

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

## Lessons

- [Functional vs non-functional requirements](./requirements.md): how to separate what a system does from how well it does it, write both so they can be tested, and turn vague asks into measurable quality attribute scenarios.
- [Stakeholders, business capabilities, and success metrics](./stakeholders-and-success-metrics.md): how to find out who the system is for, which business capabilities it changes, and what number must move, before any requirement is written.
- [Constraints, assumptions, dependencies, risks, and scope](./constraints-risks-and-scope.md): how to record what the design cannot change, what it is betting on, what it waits for, what could go wrong, and where it stops, so that trade-offs are made knowingly.
- [As-Is and To-Be architecture, gap analysis, and build vs buy](./current-and-target-architecture.md): how to describe the current state honestly, the target state concretely, the gap between them as work, and whether to build, buy, or subscribe to close it.
- [Architecture quality attributes and trade-offs](./quality-attributes-and-trade-offs.md): the catalog of quality attributes (availability, performance, security, maintainability, and more), how they are measured, how they conflict, and a method for making trade-offs explicit and defensible.
- [SLAs, SLOs, SLIs, error budgets, and recovery objectives](./service-levels-and-recovery-objectives.md): how to turn availability, latency, freshness, and durability requirements into measurable indicators, internal objectives, external agreements, an error budget, and recovery targets that drive design.
- [Trade-offs, principles, ADRs, and architecture governance](./decisions-and-governance.md): how architecture decisions get made, recorded, reviewed, and kept honest: principles, Architecture Decision Records, design reviews, fitness functions, technical debt, risk and threat assessment, technology selection, and lifecycle planning.
- [C4 model: how to communicate software architecture](./c4-model.md): the C4 model's four zoom levels (System Context, Container, Component, Code), its supplementary diagrams, notation rules, and how to draw them as code with Mermaid.
- [Diagram tools](./diagram-tools.md): drawing tools, diagrams as code, and model-based tools: Draw.io, Lucidchart, Mermaid, PlantUML, Structurizr, and ArchiMate, with review, drift, accessibility, and choice per audience.
