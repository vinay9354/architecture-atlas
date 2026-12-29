---
title: "Glossary: cloud foundations"
description: "34 terms, each with one short definition."
sidebar_label: "Cloud foundations"
sidebar_position: 17
---

## IaaS

Renting virtual machines, storage, and networks while you run everything from the operating system up.

## PaaS

A managed runtime or component where the provider runs the OS and engine and you supply code, configuration, and data.

## SaaS

A complete application run by a vendor; you keep configuration, users, and data.

## FaaS

Code run per event, scaled to zero, billed per invocation and duration.

## CaaS

A service that runs containers for you, usually with a provider-managed orchestrator.

## Private cloud

Cloud-style self-service infrastructure dedicated to one organization.

## Shared responsibility model

The provider's statement of which security and operational duties it owns and which stay with the customer.

## Control plane / data plane

Management APIs that create and change resources / the part that does the service's job for existing resources.

## Lock-in

The cost, time, and risk of moving a workload to another provider or platform.

## Resource hierarchy

The tree of containers (organization, groups, accounts or projects) where policy, billing, and quotas attach and inherit.

## Principal

An identity (person, group, or workload) that can be granted permissions.

## Service quota

A provider-enforced cap per scope, sometimes raisable on request.

## Availability domain

OCI's term for an isolated data-centre group within a region.

## Hypervisor

Software that runs virtual machines and shares physical hardware among them (type 1 on hardware, type 2 on a host OS).

## Virtual machine

An emulated computer with its own kernel and virtual devices, run by a hypervisor.

## Bare metal instance

A whole physical server rented from a provider with no provider hypervisor in between.

## Instance group

Identical VMs from one template managed as a unit, with autoscaling and health-based replacement.

## Spot capacity

Discounted spare provider capacity that the provider can reclaim after a short notice (also called preemptible); fits interruptible work.

## Serverless function

Code the provider runs per event, scaling sandboxes with demand, billed per invocation and duration.

## Cold start

Extra latency when an invocation must first create and initialize a new sandbox.

## Landing zone

A governed, multi-account cloud environment whose shared foundation (identity, network, logging, guardrails) every account inherits before workloads arrive.

## Organizational unit (OU)

A group of cloud accounts under an organization that receives the same inherited policies (Azure management group, Google Cloud folder).

## Guardrail (cloud)

An automated rule that keeps accounts within policy; preventive ones block an action, proactive ones reject a definition before creation, detective ones report non-compliance.

## Account vending

An automated, self-service process that turns an approved request into a new account with the full baseline applied and verified.

## Infrastructure as code (IaC)

Defining infrastructure in version-controlled files that a tool applies to reach the described state.

## Policy as code

Guardrails and compliance rules written as versioned, testable code that machines evaluate.

## Drift

Any difference between live resources or objects and the declared desired state in code or Git.

## Golden image

A hardened, scanned, signed, versioned base image that all compute in an estate starts from.

## Immutable infrastructure

Never changing running servers in place; every change ships as a new image that replaces them.

## Hub-and-spoke

A topology where every network connects only to a central hub, which owns shared routing, inspection, egress, and hybrid links.

## Service control policy (SCP)

An organization-level policy that caps the maximum permissions principals in member accounts can use, whatever their own policies grant (AWS term; Azure Policy and Google Cloud organization policies play similar roles).

## Data perimeter

A set of preventive policies that let only trusted identities, from expected networks, reach trusted resources.

## Tenant isolation

Keeping one customer's data, performance, and failures from affecting another customer on a shared platform.

## Autoscaling

Adding and removing computing power automatically, following a measurement such as processor use. It reacts with a delay. See [Autoscaling, and why it is always late](../learn/cloud-and-platforms/autoscaling.mdx).
