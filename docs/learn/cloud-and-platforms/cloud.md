---
title: "Cloud and infrastructure architecture"
description: "Cloud architecture is infrastructure architecture under a different economic model: service models, landing zones, compute sizing, multi-account strategy, and frameworks."
---

Cloud architecture is infrastructure architecture under a different economic model: elasticity,
pay-per-use, shared responsibility, and programmable everything. This section teaches the service and
deployment models, the building blocks every provider offers, multi-account landing zones, compute
options and sizing, and the principles that transfer between AWS, Azure, Google Cloud, and private
platforms. AWS examples appear where they help; the explanations stay vendor-neutral.

## What you will learn here

- Explain IaaS/PaaS/SaaS/FaaS/CaaS and the shared responsibility model
- Design a multi-account landing zone with shared services, centralized logging, and governance
- Choose compute (VMs, containers, serverless, spot, GPU) and size it from workload data
- Map concepts across providers without assuming similarly named services are equivalent
- Apply the Well-Architected pillars to a design review

**Prerequisites:** [Networking](../networking-and-security/networking.md) and [Architecture fundamentals](../architecture-practice/index.md).

## Lessons

- [Cloud service and deployment models](./cloud-service-models.md): iaaS to SaaS, public to edge: what each cloud model hands to the provider, how responsibility, cost, elasticity, and lock-in shift, and why the data plane must outlive the control plane.
- [Cloud building blocks and landing zones](./cloud-building-blocks.md): the building blocks every cloud workload stands on, how isolation, quotas, and dependencies shape a design, and the landing zone that gives every new account a governed foundation.
- [Compute options and sizing](./compute-options.md): physical servers to functions: hypervisors, instance groups and autoscaling, spot capacity, serverless, batch, placement, and a method for sizing CPU and memory from requirements.
- [Multi-account strategy and infrastructure automation](./multi-account-strategy.md): why a cloud estate uses many accounts, how to group, connect, and vend them, and the automation (IaC, policy as code, golden images, backup, lifecycle) that keeps dozens of accounts identical.
- [Cloud providers: principles before catalogs](./choosing-cloud-services.md): learn any cloud provider through seven lenses (hierarchy, identity, network, regions, service shapes, quotas, pricing), with a verified AWS, Azure, Google Cloud, and OCI equivalence table.
