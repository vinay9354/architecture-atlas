---
title: "Glossary: containers and kubernetes"
description: "35 terms, each with one short definition."
sidebar_label: "Containers and Kubernetes"
sidebar_position: 18
---

## Container image

A read-only, content-addressed package of filesystem layers plus the configuration to start a container.

## Image layer

A tar archive of filesystem changes; layers stack to form the image's root filesystem.

## Digest

A content hash identifying exact bytes; any change gives a new digest.

## Registry

A service that stores and serves images over the OCI distribution API.

## OCI (Open Container Initiative)

The Open Container Initiative, publisher of the image, runtime, and distribution specifications.

## Linux namespace

A kernel feature giving a process its own view of one resource type.

## Pod

The smallest unit Kubernetes schedules; one or more containers sharing a network identity and volumes.

## Kubernetes control plane

The API server, etcd, scheduler, and controller managers that store desired state and drive the cluster toward it.

## Controller / reconciliation loop

A process that repeatedly compares the declared state with the actual state and acts to close the gap; the core mechanism of Kubernetes. It has nothing to do with reconciling data.

## Request / limit

The resources the scheduler reserves for a container / the ceiling the kernel enforces.

## Allocatable

A node's capacity minus what is reserved for the OS, kubelet, and eviction thresholds.

## QoS class

Guaranteed, Burstable, or BestEffort, derived from requests and limits; decides eviction order.

## Taint / toleration

A node mark that repels Pods / a Pod's permission to ignore it.

## Topology spread constraint

A scheduling rule that keeps a workload's replicas balanced across zones or nodes.

## PodDisruptionBudget

A limit on how many replicas voluntary disruptions such as drains may take down at once.

## Cordon / drain

Mark a node unschedulable / also evict its Pods while respecting their disruption budgets.

## CNI / CSI / CRI

Plugin interfaces for Pod networking, volumes, and container runtimes.

## Service (Kubernetes)

A stable virtual IP and DNS name in front of the ready Pods matching a label selector.

## NetworkPolicy

A Kubernetes object stating which traffic may reach or leave selected Pods, enforced by the network plugin.

## PersistentVolumeClaim / StorageClass

A request for storage / the recipe used to provision it.

## Gateway API

A role-based family of Kubernetes routing resources (GatewayClass, Gateway, routes) that succeeds Ingress.

## Ambient (sidecarless) mesh

A mesh data plane using shared per-node L4 proxies and optional L7 waypoints instead of a proxy per Pod.

## Admission controller

Code in the Kubernetes API server's request path that can change or reject an object before it is stored; policy engines and image-signature checks run here.

## Pod Security Admission

The built-in check that rejects Pods not meeting the privileged, baseline, or restricted profile set on their namespace.

## CustomResourceDefinition (CRD)

An extension that adds a new object type to the Kubernetes API.

## Operator

A controller plus CRDs that encodes how to run one piece of software.

## GitOps

Operating a system from desired state kept in a versioned store, pulled and continuously reconciled by agents inside the system.

## Helm chart / release

A package of templated manifests with default values / one installed copy of it, with revision history.

## Kustomize overlay

A directory that points at base manifests and patches them for one environment.

## kind

A tool that runs a Kubernetes cluster with each node as a Docker container.

## Cluster / node

A group of machines that Kubernetes manages together / one machine in it. See [Kubernetes: pod, deployment, service](../learn/cloud-and-platforms/kubernetes.mdx).

## Scheduler (Kubernetes)

The part of Kubernetes that chooses a node for each new Pod. See [How Kubernetes chooses a node](../learn/cloud-and-platforms/kubernetes-scheduling.mdx).

## Deployment / ReplicaSet

A Kubernetes object that states the version and number of copies of a service / the object it creates to keep that number of identical Pods. See [Controllers and operators in Kubernetes](../learn/cloud-and-platforms/kubernetes-controllers-and-operators.mdx).

## eBPF

A way to run small, checked programs inside the Linux kernel without changing or restarting it. See [eBPF, small programs inside the kernel](../learn/cloud-and-platforms/ebpf.mdx).

## WebAssembly (Wasm)

A compact program format, first made for browsers, that runs in a closed box inside another program. See [WebAssembly on servers](../learn/cloud-and-platforms/webassembly-on-servers.mdx).
