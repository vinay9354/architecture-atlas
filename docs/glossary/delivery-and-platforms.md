---
title: "Glossary: delivery and platforms"
description: "39 terms, each with one short definition."
sidebar_label: "Delivery and platforms"
sidebar_position: 25
---

## Trunk-based development

Everyone integrates into one shared branch at least daily, using short-lived branches or direct commits.

## GitFlow

A branching model with long-lived main and develop branches plus feature, release, and hotfix branches.

## Pull request

A proposal to merge a branch, carrying the diff, automated check results, and review discussion.

## Feature flag

A runtime switch that changes behaviour without deploying new code.

## Flag debt

The cost of flags that outlive their purpose; n flags allow 2^n code paths.

## Change lead time

The time from a change being committed to it running in production.

## Continuous integration

Merging every change to trunk often and verifying it with an automated build and tests.

## Continuous delivery

Every change that passes the pipeline could be deployed to production at any moment.

## Continuous deployment

Every change that passes the pipeline is deployed to production automatically.

## Canary release

Sending a small share of real traffic to a new version, comparing it with the old, and widening only if healthy.

## Progressive delivery

Canary-style rollouts whose steps, analysis, and abort are automated by a controller.

## Shadow traffic

Copying live requests to a new version and discarding its responses.

## Promotion

Moving the same artifact to the next environment by changing what that environment references.

## Roll-forward

Fixing a bad deployment by deploying a newer version instead of reverting.

## IaC state

The tool's record mapping each declared resource to its real object id and last known attributes.

## State locking

A backend mechanism that lets only one run write a given state at a time.

## Plan (IaC)

The list of create, update, replace, and destroy actions a declarative tool computes before changing anything.

## Module (IaC)

A reusable, versioned package of infrastructure code with inputs and outputs.

## DevSecOps

Making security a shared, automated, continuous part of delivery rather than a final gate.

## Shift left

Moving security and quality activities earlier in the lifecycle, where fixes cost less.

## Poisoned pipeline execution

Getting a CI/CD pipeline to run attacker-controlled commands by changing its definition or injecting input.

## Workload identity federation

Exchanging a platform-issued identity token (such as a CI job's OIDC token) for short-lived cloud credentials with no stored key.

## Compliance gate

A pipeline check that blocks promotion unless required signed evidence is present and passing.

## Platform engineering

Building and running an internal platform as a product that gives developers self-service capabilities with the organization's rules built in.

## Internal developer platform (IDP)

The integrated capabilities, automation, and interfaces a platform team provides to internal teams.

## Developer portal

A web interface to the platform (catalog, templates, docs, status), one of several possible interfaces.

## Golden path (paved road)

A supported, opinionated route for a common job, packaged as a template, automation, and documentation.

## Thinnest viable platform

The smallest platform layer that delivers consistency, built mostly on managed services.

## DORA metrics

Five measures of software delivery from the DORA research program, in two groups: throughput and instability. They are meant to be applied per service.

## SPACE framework

A view of developer productivity along five dimensions, so no single metric stands for productivity.

## Self-heal / prune (GitOps)

Reverting live-state drift automatically / deleting live objects whose manifests were removed from Git.

## Snowflake cluster

A cluster built and changed by hand until no two are alike, so none can be rebuilt or upgraded the same way.

## Soft / hard multi-tenancy

Tenants sharing a cluster under namespace controls because they partly trust each other, versus tenants kept apart by separate clusters, nodes, or control planes.

## Blue-green cluster upgrade

Upgrading by building a new cluster at the target version, shifting traffic to it, and retiring the old one.

## Policy exception

A recorded, scoped, time-limited object that lets named resources skip a named admission policy.

## Emergency signer

A separately controlled signing identity, used only under two-person approval when normal CI cannot build, whose every admission raises an alert.

## Evidence pack

The linked records that prove one change or one running workload went through the required controls.

## Sync window

A scheduled period in which a GitOps controller allows or denies automatic syncs.

## Version skew

The allowed difference in minor versions between Kubernetes components, such as kubelets and the API server.
