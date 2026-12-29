---
title: "Glossary: enterprise architecture, migration, and frameworks"
description: "34 terms, each with one short definition."
sidebar_label: "Enterprise architecture, migration, and frameworks"
sidebar_position: 27
---

## Enterprise architecture (practice)

Keeping strategy, business capabilities, and the application, data, and technology portfolio aligned across an organization over years.

## Application portfolio

The inventory of applications with owner, capabilities served, cost, technical health, business fit, and lifecycle dates, used for keep, change, or retire decisions.

## TIME (Tolerate, Invest, Migrate, Eliminate)

A rationalization model attributed to Gartner that places each application by functional and technical fit.

## Transition architecture

An intermediate state between current and target architecture that the organization actually runs for a period.

## System of record

The one application whose copy of a data entity is authoritative.

## Reference architecture

A reusable solution template for a recurring problem, with components and decisions already made.

## Framework tailoring

Choosing in writing which parts of a framework to use, renaming them locally, and dropping the rest with reasons.

## Framework theatre

Producing a framework's artifacts and ceremonies without them changing any decision.

## 7 Rs

The seven migration strategies (rehost, replatform, refactor or re-architect, repurchase, retain, retire, relocate) chosen per application in a portfolio.

## Migration wave

A batch of applications whose changes go live in the same planned window, grouped by dependency and risk.

## Move group

The smallest set of components that must change together because splitting them across environments breaks or slows them.

## Cutover

The controlled switch of traffic, writes, and ownership from an old system to its replacement.

## Parallel run

Running old and new systems on the same inputs and comparing outputs before trusting the new one.

## Change data capture (CDC)

Reading a database's change log to replicate inserts, updates, and deletes continuously to another store.

## Cloud adoption framework (CAF)

Provider guidance on the organizational capabilities, decisions, and sequence needed to adopt its cloud.

## Cloud operating model

Who decides, builds, runs, secures, and pays for cloud resources, and how those roles interact.

## Workload

A set of components (code, configuration, cloud resources) that together deliver a business outcome; the unit an architecture review covers.

## Pillar (Well-Architected)

One quality area, such as reliability or cost, under which a Well-Architected framework groups its principles and review questions.

## Lens (AWS Well-Architected)

An extra set of questions and best practices for a technology, industry, or organization-specific context.

## High risk issue / medium risk issue (HRI / MRI)

AWS's labels for a missing best practice that could cause significant, or lesser, business impact.

## Improvement plan

The prioritised list of actions, with owners and targets, that removes risks found in a review.

## Milestone (review)

A saved snapshot of a workload's review answers, used to show progress between reviews.

## Hybrid cloud

On-premises or private infrastructure and at least one public cloud run as one estate with shared identity, network, data flows, and operations.

## Multi-cloud

Using two or more public cloud providers, split by workload or running one workload on several.

## Cloud bursting

Sending excess load from on premises (or one cloud) to a cloud when demand peaks.

## Data gravity

The tendency of large data sets to keep applications near them because moving data costs time and money.

## Egress (data transfer)

Data leaving a provider's network, usually metered per gigabyte.

## Exit plan

A documented, periodically tested procedure and estimate for leaving a provider.

## Sovereign cloud

A cloud offering designed so operations, access, and legal control stay within one jurisdiction.

## Rollback point

The last moment at which returning to the old system is only a re-point, with no new writes to copy back.

## Logical replication

Replicating row changes per table from a publisher to a subscriber, rather than copying physical storage blocks.

## Replication slot

A server-side marker that keeps write-ahead log until a replica confirms receipt, so changes are not lost while it lags.

## Hypercare

A fixed period of heightened monitoring and support right after go-live, during which rollback stays possible.

## Point of no return

The moment in a migration after which going back would lose data that exists only in the new system. See [Move many systems in waves](../learn/enterprise-and-industry/migration-waves-and-cutover.mdx).
