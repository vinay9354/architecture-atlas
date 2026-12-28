---
title: "DevOps, DevSecOps, CI/CD, IaC, and platform engineering"
description: "Delivery architecture decides how fast and how safely change reaches production: source control, CI/CD, Infrastructure as Code, DevSecOps, and platform engineering."
---

Delivery architecture decides how fast and how safely change reaches production. This section covers
source control and branching, CI/CD pipeline design and deployment strategies (rolling, blue-green,
canary, progressive delivery), Infrastructure as Code (Terraform, CloudFormation, Pulumi, CDK),
DevSecOps controls, and platform engineering (internal developer platforms, golden paths).

## What you will learn here

- Design a pipeline with security gates, artifact promotion, and rollback
- Choose a deployment strategy from risk and traffic characteristics
- Structure IaC with remote state, modules, environments, and policy as code
- Build a platform as a product with self-service and guardrails

**Prerequisites:** [Cloud architecture](./cloud.md) and [Containers and Kubernetes](./containers-and-kubernetes.md).

## Lessons

- [DevOps lifecycle and source control](./devops-lifecycle-and-source-control.md): the DevOps loop, Git internals for architects, GitFlow versus trunk-based development, pull requests, artifacts, environments, GitOps, feature flags, and DORA's delivery metrics.
- [CI/CD pipeline design and deployment strategies](./delivery-pipelines.md): pipeline stages and gates, promotion of one immutable artifact by digest, approvals, rolling to progressive delivery, rollback, pipeline security and scale, and multi-account pipelines.
- [Infrastructure as code](./infrastructure-as-code.md): how declarative infrastructure tools work: state, locking, modules, lifecycle, import, drift, the plan/apply workflow, secrets, environment separation, policy, testing, scans, and cost hooks.
- [DevSecOps and secure delivery](./secure-delivery.md): building security into the delivery pipeline: shift left and its limits, scanner placement, SBOM and signing, securing the pipeline itself, compliance gates, and admission and runtime controls.
- [Platform engineering](./platform-engineering.md): internal developer platforms, golden paths, and self-service run as a product: what a platform contains, how to build multi-tenancy and governance into it, and how to measure it without measuring people.
