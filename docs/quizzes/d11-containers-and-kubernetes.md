---
title: "Quiz: Containers, Kubernetes, and cloud-native architecture (D11)"
description: "Twelve self-assessment questions across three levels for containers and Kubernetes, with hidden answers and links back to the pages."
domain: "Containers, Kubernetes, and cloud-native architecture"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - containers-and-kubernetes
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Containers, Kubernetes, and cloud-native architecture (D11)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use the
Tracking API in AtlasMart's shared prod cluster (3 to 9 replicas, 1 vCPU request, six 4-vCPU nodes
across three zones) and the platform team's add-on choices; nothing here tests API field names,
release versions, or which foundation hosts which tool.

!!! abstract "Quiz facts"
    **Covers:** D11-T01 to D11-T04 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** Why does the hardened Tracking API image start its server with an exec-form entrypoint, and
what goes wrong during every rollout if a shell form is used instead?

??? success "Answer"
    In exec form the server process itself is PID 1, so it receives the SIGTERM the kubelet sends when
    a Pod is deleted and can stop accepting work, finish in-flight requests, and exit within the
    grace period. With a shell form, a shell may become PID 1 and not pass the signal on, so the server
    keeps running until the grace period ends and is killed outright. In-flight requests are dropped,
    which shows up as errors on every deployment.
    ([Containers and images](../containers-and-kubernetes/containers-and-images.md))

**2.** Kubernetes controllers are described as level-triggered. What does that mean, and why does
it make "applied" different from "deployed"?

??? success "Answer"
    Each pass of a controller starts from current state: it compares desired with actual and acts on
    the difference, keeping no memory of earlier commands. A missed event is harmless, because the
    next pass still sees the gap. `kubectl apply` only stores the desired object; the scheduler,
    kubelet, and other loops then react asynchronously. The apply returns long before anything runs,
    so pipelines must wait on rollout status and alert on the gap between desired and ready.
    ([Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md))

**3.** Explain three rules of NetworkPolicy semantics that surprise people used to ordered firewall
rule lists.

??? success "Answer"
    A Pod is isolated in a direction only once some policy selects it for that direction; before
    that, everything is allowed. Policies are additive allow-lists with no deny rules and no order, so
    a flow passes if any policy allows it. A connection needs both the source's egress and the
    destination's ingress to allow it, while replies to allowed connections pass automatically. Also,
    the policies do nothing unless the network plugin enforces them.
    ([Kubernetes networking, storage, and service mesh](../containers-and-kubernetes/kubernetes-networking-storage-and-service-mesh.md))

**4.** In pull-based GitOps, where do cluster credentials and the reconciliation loop live, compared
with a CI pipeline that applies manifests, and what is left for CI to do?

??? success "Answer"
    In push delivery, CI holds credentials to every cluster and acts once per pipeline run, so a later
    manual change persists. In pull delivery, an agent inside each cluster holds only that cluster's
    permissions, reads the repository, and keeps comparing on every change and on a timer, so drift is
    reported and can be reverted. CI builds, scans, and signs the image and opens a pull request that
    changes the digest in the next environment's overlay; it never touches the cluster.
    ([Cloud-native ecosystem tools](../containers-and-kubernetes/cloud-native-ecosystem-tools.md))

## Level 2 — Apply

**5.** A first Tracking API image builds `FROM python:latest`, copies the whole folder before
installing dependencies, and runs as root. List the fixes, and estimate how the runtime base shrinks
moving from the full Python base (411.9 MB compressed) to the slim one (43.3 MB).

??? success "Answer"
    Pin the base by digest and let a bot propose updates; use a multi-stage build so compilers stay in
    the build stage; copy only the dependency list and install with hashes before copying code, so a
    code change rebuilds only the last layer; filter the context so `.git` and local env files never
    land in a layer; run as a non-root user and enforce it in the pod spec. Base size: 43.3 ÷ 411.9 ≈
    0.105, about a tenth (the dependencies add to that). Then scan, generate an SBOM, sign, and deploy
    by digest.
    ([Containers and images](../containers-and-kubernetes/containers-and-images.md))

**6.** The Tracking API uses 4.7 ms of CPU per request, requests 1 vCPU, and has an HPA target of 70%
with a minimum of 3. At the 210 req/s design peak, what does the HPA want, and what happens to each
Pod's CPU when one zone (one Pod) is lost?

??? success "Answer"
    Three Pods: 210 ÷ 3 = 70 req/s each × 4.7 ms ≈ 0.33 vCPU, 33% of the request. HPA: ceil(3 × 33 ÷ 70)
    = ceil(1.41) = 2, below the minimum, so it stays at 3. Zone lost: 210 ÷ 2 = 105 req/s × 4.7 ms ≈
    0.49 vCPU, 49%. At the target one Pod carries 0.7 ÷ 0.0047 ≈ 149 req/s, so two carry about 298, roughly
    1.4 times the peak. The service survives without a replacement Pod, which matters because a
    replacement waits about five minutes for the unreachable-node toleration and must pass the zone
    spread rule.
    ([Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md))

**7.** The prod cluster uses routable Pod IPs. Each zone has a `/20` (4,096 addresses), nodes run up
to 30 Pods with addresses handed out in blocks of 16, and the autoscaler maximum is 6 nodes per zone.
Is address space a constraint, and what would a `/24` per zone allow?

??? success "Answer"
    Per node: 30 Pods need 2 blocks of 16 = 32 addresses, plus 1 for the node = 33. Per zone at the
    maximum: 6 × 33 = 198, about 5% of 4,096; the `/20` would run out only near 4,096 ÷ 33 ≈ 124 nodes
    per zone. With a `/24` (256 addresses), 256 ÷ 33 ≈ 7 nodes per zone, barely above today's maximum
    of 6. That is the common routable-Pod failure: Pods stuck creating for lack of addresses. Size
    subnets for maximum nodes times addresses per node, and alert on free addresses.
    ([Kubernetes networking, storage, and service mesh](../containers-and-kubernetes/kubernetes-networking-storage-and-service-mesh.md))

**8.** AtlasMart runs 5 in-cluster add-ons in each of 3 clusters and deliberately left 8 tools out.
Count the installations to keep compatible with every Kubernetes upgrade today, if all 8 were
adopted, and after the later sixth add-on.

??? success "Answer"
    Today: 5 × 3 = 15 installations. Adopting the 8 left-out tools adds 8 × 3 = 24, giving 15 + 24 = 39,
    each with its own CRDs, webhooks, and credentials. The later sixth add-on, added for weighted
    canary steps, makes 6 × 3 = 18. The count is mostly an operations cost in people's time, which is
    why a tool joins only when a named problem in the "revisit when" column appears.
    ([Cloud-native ecosystem tools](../containers-and-kubernetes/cloud-native-ecosystem-tools.md))

## Level 3 — Architect

**9.** As more teams' namespaces join the prod cluster, total requests rise past two-thirds of
allocatable CPU. Do you pre-provision node headroom or rely on the node autoscaler during a zone loss?

??? success "Answer"
    A strong answer pre-provisions: alert when requests pass 14 ÷ 21 ≈ 67% of allocatable (four
    surviving nodes of 3.5 vCPU against six) and add nodes ahead of demand, so a lost zone's Pods fit
    on the survivors. Drivers: static stability; during a real zone outage many of the provider's
    customers ask for capacity in the same surviving zones, and new nodes take minutes. Trade-off
    accepted: paying for about a third of allocatable that sits idle most of the time. What would
    change it: services that can degrade gracefully, or a cost that clearly outweighs the risk.
    ([Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md))

**10.** A product team wants to run its own Redis as a StatefulSet on zonal block disks in the
shared cluster instead of using the managed service. What do you decide?

??? success "Answer"
    A strong answer keeps the managed, multi-zone service. Drivers: block disks are usually zonal, so a
    Pod whose volume sits in a failed zone stays Pending; availability must come from replication
    across zones, which the team would then build and operate; single-node access modes complicate
    rollouts; and an operator would be broadly privileged software in a shared cluster. Trade-off
    accepted: less control over versions and tuning, and a dependency outside the cluster. What would
    change it: a feature the managed service lacks, plus a team able to run the operator.
    ([Kubernetes networking, storage, and service mesh](../containers-and-kubernetes/kubernetes-networking-storage-and-service-mesh.md))

**11.** Kyverno verifies image signatures at admission. Should its webhook fail closed or fail open,
and which rules should stay out of it?

??? success "Answer"
    A strong answer fails closed for signature and registry rules on application namespaces, runs the
    engine with several replicas, a PDB, and short timeouts, and excludes system namespaces so the
    cluster can always heal itself. Simple field checks move to the built-in validating policy, which
    has no network hop to fail. Drivers: an unsigned image is the risk the rule exists to stop.
    Trade-off accepted: deployments stop while the engine is down. What would change it: rules whose
    violation causes no immediate harm, which can start in audit mode or fail open.
    ([Cloud-native ecosystem tools](../containers-and-kubernetes/cloud-native-ecosystem-tools.md))

**12.** To save CI time, a team proposes dropping the weekly rebuild of images whose code has not
changed and rebuilding only on code changes. Do you agree?

??? success "Answer"
    A strong answer keeps scheduled rebuilds from the patched golden base, plus continuous rescans in
    the registry, and deploys each rebuild by digest. Drivers: vulnerabilities are published against
    software that has not changed, so an untouched image goes stale; stored SBOMs show which services
    are affected; deploy-by-digest makes rollout and rollback exact. Trade-off accepted: CI minutes and
    rollouts that carry no code change. What would change it: a minimal base with very few findings
    and rescans proving no fixable issue, allowing a slower cadence, never none.
    ([Containers and images](../containers-and-kubernetes/containers-and-images.md))

## Scoring yourself

- 10-12 explained without opening the answers: follow the platform end to end in
  [case study 11](../end-to-end-case-studies/cs-11-enterprise-kubernetes-platform-with-gitops.md),
  then see the same cluster serve models in
  [case study 22](../end-to-end-case-studies/cs-22-model-serving-platform-on-kubernetes.md).
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 12](../labs/lab-12-local-kubernetes-deployment.md) (deploy to local Kubernetes) and
  [Lab 13](../labs/lab-13-gitops-reconciliation.md) (GitOps reconciliation).
- Under 6: start again from
  [Containers and images](../containers-and-kubernetes/containers-and-images.md), then do each page's
  local experiment (the two image builds, the zone-spread drain, default deny on kind) rather than
  reading only; [Lab 14](../labs/lab-14-network-segmentation.md) adds segmentation practice.

## Review notes

- Question 7's `/24` case (about 7 nodes per zone) is derived here; the page says only that a `/24`
  per zone with dense nodes is the common failure.
- Question 10 combines the storage section's zonal-volume and access-mode points with the
  architecture page's note on operators; neither page discusses a self-run Redis for AtlasMart.
- Question 12's "never none" position is this quiz's; the page states the weekly rebuild as an
  AtlasMart assumption without discussing a slower cadence.
- Page conflict, avoided in the questions: the hardened Tracking API image on
  `containers-and-images.md` (lines 384-385, 429-430, 459, 612-613) listens on port 8080, while the
  Deployment and policies on `kubernetes-architecture-and-workloads.md` (line 472 onwards) and
  `kubernetes-networking-storage-and-service-mesh.md` serve it on port 8000 (8080 is the Webhook
  Ingestor there).
- Page conflict, avoided in the questions: the clusters sit in platform-dev, platform-staging, and
  platform-prod accounts (`kubernetes-architecture-and-workloads.md` line 434,
  `cloud-native-ecosystem-tools.md` lines 385-386), but the landing-zone count of 29
  (`cloud-building-blocks-and-landing-zones.md` lines 347-350) has 8 product teams × 3 plus 5
  platform accounts, none of them platform-*.
