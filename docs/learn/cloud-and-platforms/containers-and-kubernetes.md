---
title: "Containers, Kubernetes, and cloud-native architecture"
description: "Containers package software with its dependencies; Kubernetes schedules and heals them at scale. Images, workloads, networking, storage, service mesh, and the ecosystem."
---

Containers package software with its dependencies; Kubernetes schedules and heals them at scale. This
section covers images and runtimes, the Kubernetes control plane and workload objects, networking,
storage, and service mesh, and the surrounding ecosystem (Helm, Argo CD, Karpenter, cert-manager,
OpenTelemetry, Istio, Cilium, Kyverno, and others). The goal is to design and operate platforms, not to
memorize kubectl commands.

## What you will learn here

- Explain namespaces, cgroups, images, layers, and supply-chain controls (signing, SBOM, scanning)
- Describe how a Pod gets scheduled, networked, and given storage, and what breaks at each step
- Design multi-tenant, highly available clusters with RBAC, network policies, and admission control
- Pick ecosystem tools for GitOps, autoscaling, secrets, certificates, and observability

**Prerequisites:** [Foundations](../foundations/index.md) (operating systems) and [Networking](../networking-and-security/networking.md).

## Lessons

- [Containers and images](./containers-and-images.md): what a container really is (namespaces and cgroups), how OCI images, layers, digests, registries, and runtimes fit together, and how to build a small, non-root, signed image.
- [Kubernetes architecture and workloads](./kubernetes.md): how Kubernetes turns declared intent into running Pods: control plane, nodes, reconciliation, workload objects, scheduling, resources, probes, rollouts, autoscaling, and cluster HA.
- [Kubernetes networking, storage, and service mesh](./kubernetes-networking-and-storage.md): how Pods get addresses, names, traffic, and disks: CNI, Services, CoreDNS, Ingress and Gateway API, NetworkPolicies, PV/PVC/CSI, service mesh, mTLS, traffic splitting, egress, and multi-tenancy.
- [Cloud-native ecosystem tools](./cloud-native-ecosystem-tools.md): the Kubernetes add-on ecosystem organized by the problem each tool solves, with GitOps reconciliation, Helm versus Kustomize, and policy engines in depth, and a minimal platform tool set.
