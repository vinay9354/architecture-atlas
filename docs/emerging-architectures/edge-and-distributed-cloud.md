---
title: Edge and distributed cloud
description: "Edge, fog, and distributed cloud from CDN functions to on-site clusters: fleet orchestration, offline-first sync with version vectors and CRDTs, edge security, and device lifecycle."
domain: "Advanced and emerging architecture"
level: Advanced
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-17
coverage_ids:
  - D27-T01
prerequisites:
  - Cloud service and deployment models
  - Hybrid and multi-cloud architecture
  - Consistency models, CAP, and PACELC
  - IoT and industrial
tags:
  - emerging-architectures
  - edge-computing
  - distributed-cloud
  - offline-first
  - data-synchronization
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Edge and distributed cloud

> A cloud region is a long way from a warehouse floor, a shop till, or a wind turbine, and the
> network in between fails. Edge architecture puts some compute and data next to the people and
> machines that need them, so work continues when the link does not. The price is a fleet of small
> sites to update and secure, and copies of data that must be merged without losing a write. This
> page treats edge as a data-ownership problem first and a hosting choice second.

!!! abstract "Page facts"
    **Level:** Advanced (the edge spectrum and vocabulary: Level 1; queue sizing, drain time, and
    version-vector comparison: Level 2; conflict rules per data item, what must stay online-only,
    fleet orchestration, and maturity judgments: Level 3) · **Status:** Draft · **Time:** 60-75
    minutes · **Last verified:** 2026-12-17

## Learning objectives

After this page you should be able to:

- Place a workload on the spectrum from CDN edge functions through on-site servers to provider-run
  distributed cloud, and say which of latency, bandwidth, autonomy, or data residency put it there.
- Design an offline-first site: what to replicate, how to queue, how long the backlog takes to drain,
  and how the site detects that it is offline.
- Detect concurrent updates with version vectors and choose a merge rule per data item, including
  where CRDT-style merges work and where only a compensating business process will do.
- Decide which operations must never run offline, and defend the list.
- Operate a fleet of edge sites with pull-based GitOps, and secure edge nodes through their whole
  lifecycle.

## Prerequisites

- [Cloud service and deployment models](../cloud-architecture/cloud-service-and-deployment-models.md)
  — distributed and edge deployment models, and why the data plane must outlive the control plane.
- [Hybrid and multi-cloud architecture](../enterprise-architecture/hybrid-and-multi-cloud-architecture.md)
  — AtlasMart's "edge hybrid" decision for its distribution centre.
- [Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md)
  — conflict detection, last-write-wins, and the G-counter and OR-set CRDTs this page applies.
- [IoT and industrial](../industry-architectures/iot-and-industrial.md) — device identity,
  provisioning, device management, and store-and-forward, which this page links rather than repeats.

## The problem this solves

[Case study 09](../end-to-end-case-studies/cs-09-hybrid-migration-with-private-connectivity.md) moved
AtlasMart's warehouse management system (WMS) to the cloud. Every scan on the distribution-centre
floor now crosses a dedicated private link, with a VPN over the internet line as backup. When both
fail, the case study's degraded mode keeps scanning into device queues for up to 4 hours, but labels
are printed only after recovery, so packed parcels pile up unlabelled on the dock.

Centralizing in a region is the right default, but not for work that must continue without the
network, needs answers faster than a round trip, or produces more data than the uplink carries.
The old choices were a data centre in every warehouse or a site that stops. Edge offers a third: a
**small, centrally managed** footprint on site that owns a **deliberately small** set of decisions.

## What it is

**Edge computing** runs compute and stores data close to where data is produced or used, outside the
provider's regions. **Fog computing** is the layered view of the same idea: NIST SP 500-325 describes
fog nodes between end devices and the cloud, with a lighter "mist" layer at the very edge.
**Distributed cloud** is a provider running its own services and control plane on hardware in places
it does not own: a customer site, a telecom facility, or a metro extension of a region. The spectrum
below is ordered by distance from the cloud region, and each step trades elasticity for proximity.

| Placement | Typical location | Who operates it | Typical work | Survives loss of the region link? |
|---|---|---|---|---|
| CDN edge cache and edge functions | Provider points of presence near users | CDN provider | Caching, redirects, header and token checks, small personalization | Only for cached or self-contained responses |
| Metro or telecom edge (including MEC) | Metro zones, mobile operator sites | Provider or operator | Low-latency services for mobile and local users | Partly; usually still depends on the region's control plane |
| Distributed cloud on site | Racks in a customer data centre or factory | Provider operates, customer hosts | Provider services where data must stay or latency is tight | Data plane continues; management waits for the link |
| On-site edge servers or small clusters | Shop, warehouse, plant, hospital ward | Customer (often managed centrally) | Local apps, buffering, offline operation, local AI inference | Yes, if designed for it: this page's focus |
| Device edge | Gateways, handhelds, vehicles, controllers | Customer or maker | Sensing, control loops, store-and-forward | Yes; often runs without any network |

**Maturity labels** are this page's judgment as of 2026-12-17: **Established** (widely used, patterns
documented), **Maturing** (common in production, tooling settling), **Emerging** (early, uneven).

| Idea | Maturity | Architect's one-line view |
|---|---|---|
| CDN caching and edge functions | Established | Default for public web traffic; keep functions stateless and small |
| Provider-operated distributed cloud on site | Established | Provider APIs on site; check which services and what happens when the link drops |
| On-site edge servers managed by pull-based GitOps | Maturing | The workable way to run hundreds of sites; version skew is the hard part |
| Offline-first business apps with version vectors or CRDT merges | Maturing | Proven in collaboration tools; business data needs explicit per-field rules |
| Edge AI inference (small models on site or device) | Maturing | Ship models like software; evaluate before rollout; keep decisions advisory |
| Telecom multi-access edge computing for enterprise apps | Emerging | Standards exist (ETSI MEC); availability and pricing vary by operator and country |

## Mental model

Think of a **ship at sea with a head office ashore**. The crew carries charts and standing orders
(the replica and rules), keeps a logbook (the local queue), and makes routine decisions alone; hiring
a captain waits for port. When the radio returns, head office reconciles the logbook with what it
decided meanwhile (cancelled cargo, a new destination).

**Where the analogy breaks:** nobody ashore steers the ship while it is away, but edge data can be
changed at the site and in the cloud at once, both legitimately. And an edge server in a back room
can be unplugged and carried away.

## Key terms

| Term | Meaning on this page |
|---|---|
| Edge node | A server (or small cluster) at an edge site, managed centrally |
| Distributed cloud | Provider services and control plane extended to hardware outside the provider's regions |
| Offline-first | A design in which the local copy serves users and the network is used when present |
| Intermittent connectivity | A link that is often degraded or absent, so the design treats disconnection as normal |
| Edge mode | AtlasMart's name for the floor running on the edge node while the WMS is unreachable |
| Version vector | Per record, one counter per replica that changed it; comparing two shows order or concurrency |
| CRDT | Conflict-free replicated data type: replicas merge to the same state in any order (glossary term) |
| Drain time | Time to clear a backlog: backlog ÷ (drain rate − live rate) |
| Fleet orchestration | Declaring the desired software and configuration for many sites and letting each reconcile |
| Version skew | Sites running different software versions at the same time, which every interface must tolerate |

## How it works

### Edge, fog, and distributed cloud: why move compute out

Four forces justify leaving the region; name the one that applies, because each leads elsewhere:

1. **Autonomy.** Work must continue when the link fails (a warehouse, a shop till, a ship). This
   needs local data, local decisions, and a merge on return: the hardest case, and AtlasMart's.
2. **Latency.** A response is needed faster than the round trip allows. A sorter that diverts a
   parcel within a few hundred milliseconds of a scan cannot depend on a WAN (see
   [real-time systems](real-time-systems.md) for hard and soft deadlines).
3. **Bandwidth.** The data is too large or too frequent to ship raw: video, vibration at kilohertz
   rates. The edge reduces it and sends features ([IoT and industrial](../industry-architectures/iot-and-industrial.md)).
4. **Residency and privacy.** Data may not leave the site or country. Processing at the edge and
   sending aggregates can satisfy the rule; confirm the interpretation with counsel.

**Figure 1** places the options. It ranks no vendors; most offer several tiers, and names change.

```mermaid
flowchart TB
    subgraph REGION["Cloud region"]
        CP["Control planes, system of record,<br/>analytics, fleet Git repository"]
    end
    subgraph NEAR["Provider-operated edge"]
        CDN["CDN points of presence:<br/>cache, edge functions"]
        METRO["Metro or telecom edge,<br/>distributed cloud racks"]
        CDN ~~~ METRO
    end
    subgraph SITE["Customer edge site"]
        NODE["On-site edge node or cluster"]
        DEV["Devices: handhelds,<br/>printers, controllers"]
        NODE ~~~ DEV
    end
    REGION ~~~ NEAR
    NEAR ~~~ SITE
    CP -->|"config pulled by sites"| NODE
    CP -->|"managed from region"| METRO
    CDN -->|"cache misses"| CP
    DEV -->|"local calls"| NODE
    NODE -->|"sync when connected"| CP
```

*Figure 1. The edge spectrum. Everything below the region is managed from it; only the customer
edge site is designed to keep working when the link to it is gone.*

### Cloud-to-edge orchestration with GitOps

Ten sites can be managed by hand; a thousand cannot. The pattern that scales is **pull-based
GitOps** ([case study 11](../end-to-end-case-studies/cs-11-enterprise-kubernetes-platform-with-gitops.md),
[Lab 13](../labs/lab-13-gitops-reconciliation.md)), whose four OpenGitOps principles are declarative,
versioned and immutable, pulled automatically, and continuously reconciled. At the edge:

- **Pulled, not pushed.** Each site's agent fetches desired state outbound; no inbound port is
  open, and an offline site catches up later.
- **One repository, many overlays:** a base plus per-site values (printers, carrier blocks).
- **Rings:** lab site, pilot site, 10%, the rest; a release moves on only when health checks pass
  (canary thinking, see the [CI/CD page](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md)).
- **Version skew is permanent.** Some site is always behind, so cloud APIs accept the previous edge
  version (N-1) and sync messages carry a schema version.
- **Drift is reverted** at the next reconcile; urgent local changes use logged break-glass.

Open-source projects in this space include Flux and Argo CD (GitOps agents), KubeEdge (Kubernetes
extended to edge nodes), and Open Cluster Management (placing workloads across many clusters); they
are named as examples of the pattern, not recommendations.

### Edge networking

- **Local first, then WAN.** Devices talk to the edge node over the LAN; only the edge node talks to
  the cloud, and one outbound path is easier to secure, shape, and monitor than hundreds.
- **Names that do not move.** Switching between cloud and edge is the edge node's job, not a DNS
  change on 300 scanners (case study 09's ADR-03 principle).
- **Link state with hysteresis.** Offline only after sustained probe failures, online only after a
  stable period, so a flapping link does not toggle modes (Figure 3).
- **Shaped catch-up.** The replayed backlog is capped so it never starves live traffic.
- **Two uplinks** reduce outages but never remove them ([hybrid connectivity](../networking/hybrid-connectivity-and-vpns.md)).

### Edge caching

**CDN caching** keeps web responses near users with a TTL; a miss goes to the origin (AtlasMart
caches product HTML for 60 s at a 90% hit ratio; see [caching architecture](../databases-and-storage/caching-architecture.md)
and [media and streaming](../industry-architectures/media-and-streaming.md)). For an offline site a
miss is a failure, so it **replicates a defined scope** (AtlasMart: the next 8 hours of released
tasks) and alarms when that scope is incomplete.

### Edge AI

Inference runs at the edge when latency, bandwidth, or privacy rule out the round trip, such as a
camera checking label readability at a pack station. Models are trained and evaluated centrally,
shipped as signed, versioned artifacts through the same GitOps rings, and monitored for drift.
Keep edge model decisions **advisory or easily reversible** (flag the parcel for a human) unless the
model has passed the same release gate as any other change. Small models and routing are
on [advanced AI architectures](advanced-ai-architectures.md); serving trade-offs on
[model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md).

### Edge security

An edge node sits where attackers can touch it, outside the data centre's guards. Design for that:

- **Identity per node**, with its key in a TPM or secure element, never a shared site password.
  Provisioning and rotation follow the device pattern on the
  [IoT page](../industry-architectures/iot-and-industrial.md#device-provisioning-identity-and-authentication).
- **Boot and firmware integrity:** secure or measured boot, and firmware protection and recovery as
  in NIST SP 800-193; remote attestation (RFC 9334 describes the architecture) lets the cloud refuse
  sync from a node whose boot measurements are wrong.
- **Encryption at rest** with TPM-sealed keys, so a stolen disk is unreadable; minimal personal data.
- **Outbound-only** mutual TLS and site-scoped credentials, so one node cannot touch another site.
- **Synced data is untrusted:** the cloud validates every replayed operation like an internet request.
- **Offline sign-in** with expiring cached credentials; local audit logs forwarded on reconnect.

Zero-trust principles for the services behind the sync API are in
[case study 15](../end-to-end-case-studies/cs-15-zero-trust-application-architecture.md).

### Device lifecycle

Edge nodes and the devices around them pass through the same states: **manufactured, claimed,
active, suspended, retired**. Zero-touch provisioning by claim, a registry as system of record,
desired versus reported configuration, staged and signed over-the-air updates with A/B partitions,
and decommissioning that revokes certificates and wipes keys are described on the
[IoT page's device management section](../industry-architectures/iot-and-industrial.md#device-management),
and [case study 12](../end-to-end-case-studies/cs-12-data-lakehouse-with-batch-and-streaming-ingestion.md)
runs them for a vehicle fleet. Specific to edge servers: **re-provisioning a replacement node** from
Git and the cloud replica must be a rehearsed procedure, and a retired node's disk is destroyed or
crypto-erased because it held business data.

### Intermittent connectivity and offline-first

**Offline-tolerant** systems cope with an outage (a degraded mode, a queue, a manual procedure).
**Offline-first** systems let users work on the local copy and synchronize in the background (the
"local-first software" essay by Kleppmann and colleagues, 2019, sets out the ideals). In CAP terms
the site chooses availability during a partition, which is acceptable only for operations whose
conflicts can be merged or compensated; the rest are refused while offline.

Three building blocks recur:

- **A local log (the queue):** each operation appended with an operation id, record id, and version
  before it takes effect; sizing rules are on the [IoT page](../industry-architectures/iot-and-industrial.md#edge-computing-and-store-and-forward).
- **A scoped replica** of the data the site needs while offline, refreshed continuously while online.
- **Link-state management** (Figure 3) that decides which mode the site is in.

### Synchronization, version vectors, and CRDTs

When the link returns, each side has changes the other has not seen. Three questions follow.

**1. Did two changes to the same record happen concurrently?** Wall-clock timestamps cannot answer:
clocks drift, and an edge node offline for hours may drift further. A **version vector** can. Each
replica keeps a counter; every record carries, per replica, the number of that replica's updates it
reflects, for example `{cloud: 4, edge: 2}`. Compare two copies element by element:

| Comparison | Meaning | Action |
|---|---|---|
| Every entry of A ≥ B, and they differ | A has seen everything B has, and more | Take A |
| Every entry of B ≥ A, and they differ | B is newer | Take B |
| Equal | Same version | Nothing to do |
| Some entries larger in A, others in B | **Concurrent**: neither saw the other's change | Merge by rule |

Version vectors are vector clocks applied per record; the mechanics are on
[distributed systems fundamentals](../distributed-systems/distributed-systems-fundamentals-time-and-coordination.md).

**2. Can the merge be mechanical?** For some data types, yes. A **CRDT** is a data type whose merge
is commutative, associative, and idempotent, so replicas converge whatever the order or repetition of
messages. The [consistency page](../distributed-systems/consistency-models-cap-and-pacelc.md) builds
a G-counter and an OR-set. Edge designs use the ideas even without a CRDT library:

- **Record deltas, not absolute values.** "Picked 2 at location A-12-03" merges by addition; "location
  A-12-03 now holds 1" does not.
- **Grow-only sets** for facts that only accumulate (exceptions raised, labels used).
- **Monotonic state** where a value only moves forward (a task stage: open, picked, packed, labelled,
  dispatched); the merge keeps the furthest stage.

**3. What about invariants?** No CRDT can enforce "stock never below zero" or "never ship a cancelled
order" across replicas that cannot talk. Those need either **avoidance** (only one side may make that
kind of change offline) or **compensation** (detect the violation after merge and start a business
process: a cycle count, a return to stock, a carrier intercept). Deciding which applies, per data
item, is the architect's core edge task.

**Figure 2 — From local operation to merged state.**

```mermaid
sequenceDiagram
    participant S as Scanner
    participant E as Edge node
    participant Q as Local log
    participant C as Sync service (cloud)
    participant W as WMS
    S->>E: pick scan, task T3, item 4011
    E->>E: validate against the replica
    E->>Q: append op-id, T3, version edge 3
    E-->>S: accepted (offline)
    Note over E,C: link restored and stable for 5 min
    E->>C: replay ops in log order, by task
    C->>C: compare version vectors per task
    C->>W: apply edge-newer changes, idempotent by op-id
    C-->>E: cloud-newer changes and rule outcomes
    E->>Q: mark ops confirmed, keep 7 days
```

*Figure 2. Replay and merge. The operation id makes a replay after a lost acknowledgement harmless;
the version vector decides whether the merge is a copy or a rule.*

## Worked example: AtlasMart's floor keeps working when both links fail

**Context.** One distribution centre ships all 60,000 orders a day; the WMS runs in the cloud
([case study 09](../end-to-end-case-studies/cs-09-hybrid-migration-with-private-connectivity.md)):
300 handheld scanners per shift, 40 label printers, 700,000 scans a day (19.4/s in the busiest hour,
60/s sale-day design peak), 50 KB labels, three WMS application servers at 40 scans/s each at 60%
CPU (W-A12, to be load-tested). Today's degraded mode lasts 4 hours with labels printed later.
Warehouse Operations asks for more: keep scanning, picking, packing, and **printing labels** for a
whole shift without the cloud.

New assumptions for this page are numbered ED-1 to ED-8.

| # | Assumption | Value |
|---|---|---|
| ED-1 | Outage the floor must ride through in edge mode | 8 hours (one shift) |
| ED-2 | Edge node hardware | Two small servers (active and standby) with mirrored disks, in two floor comms rooms |
| ED-3 | Replicated scope | Released tasks for the next 8 hours; location and SKU master (150,000 SKUs × 1 KB); label templates |
| ED-4 | Carrier label numbers | Each carrier pre-allocates a block per site covering one day of parcels (contract permitting) |
| ED-5 | Orders cancelled after release to the floor | 0.5% |
| ED-6 | Replica refresh while online | Change feed from the WMS integration API, polled every 60 s |
| ED-7 | Offline sign-in | Cached credentials valid for 12 hours after the last online check |
| ED-8 | Link-state hysteresis | Offline after 60 s of failed probes (case study 09's NFR-4 failover window); online after 5 minutes stable |

**Figure 3 — Floor link states.**

```mermaid
stateDiagram-v2
    [*] --> Online
    Online --> Suspect: probes to the WMS fail
    Suspect --> Online: a probe succeeds
    Suspect --> EdgeMode: 60 s of failures (ED-8)
    EdgeMode --> Resync: link stable for 5 min
    Resync --> Online: backlog drained, conflicts handled
    Resync --> EdgeMode: link lost again
```

*Figure 3. The floor enters edge mode only after case study 09's 60 s failover window (its NFR-4)
has passed, so a dedicated link failover to the VPN never triggers it.*

### The design

**Figure 4 — The on-site edge node and its flows.**

```mermaid
flowchart TB
    subgraph FLOOR["Distribution-centre floor"]
        SC["300 scanners,<br/>floor app"]
        PR["40 label printers,<br/>print server"]
        SC ~~~ PR
    end
    subgraph EDGEPAIR["Edge node pair (ED-2)"]
        FCS["Floor continuity service:<br/>validate, record, print"]
        REP[("Replica: tasks,<br/>SKU and locations,<br/>label numbers")]
        LOG[("Local log of<br/>operations")]
        AG["GitOps agent"]
        FCS ~~~ REP ~~~ LOG ~~~ AG
    end
    subgraph CLOUD["AtlasMart cloud region"]
        SYNC["Sync service:<br/>merge rules"]
        WMS["WMS (package)"]
        OMS["Order management"]
        GIT["Fleet Git repository"]
        SYNC ~~~ WMS ~~~ OMS ~~~ GIT
    end
    FLOOR ~~~ EDGEPAIR
    EDGEPAIR ~~~ CLOUD
    SC -->|"every scan"| FCS
    FCS -->|"labels"| PR
    FCS -->|"online: forward"| WMS
    FCS -->|"edge mode: append"| LOG
    LOG -->|"resync"| SYNC
    SYNC --> WMS
    WMS -->|"change feed (ED-6)"| REP
    OMS -->|"cancellations"| WMS
    AG -->|"pull desired state"| GIT
```

*Figure 4. The floor app always talks to the edge node, which forwards to the WMS when online and
records locally in edge mode.*

Four decisions shape it:

1. **The edge node is always in the path.** A failover path used twice a year rots; a path used for
   every scan is tested every second. Online, the continuity service forwards to the WMS API and
   adds one LAN hop. If the edge pair itself fails, scanners fall back to the
   WMS directly, which is case study 09's design: two independent paths. This needs a floor app
   that calls the WMS API rather than the vendor's terminal protocol (to confirm with the vendor;
   if not possible, switch on failure and drill it monthly).
2. **The edge executes; the cloud decides.** The continuity service only executes tasks the WMS
   already released: validate location and item barcodes, record the stage, print the label from
   the template, the replica's ship-to data, and the next number from the carrier block (ED-4).
   It does not reimplement the WMS's planning.
3. **Each data item has an owner during edge mode** (table below), so most merges are copies.
4. **Some things never happen offline** (list below), and the cloud is told the site is in edge mode,
   so it stops accepting changes the floor cannot see.

### Sizing: the node is small, the backlog is not

- **Queue:** 8 hours at the busiest-hour rate is 19.4 × 3,600 × 8 = **558,720 scans** × 2 KB ≈
  **1.1 GB**. Labels: busiest hour 10% × 60,000 = 6,000 parcels/h, so at most 6,000 × 8 = 48,000 ×
  50 KB = **2.4 GB**. Replica: 150,000 × 1 KB = **150 MB** plus tasks. A small server holds all of it
  many times over; mirrored disks protect the log.
- **Drain time** = backlog ÷ (drain rate − live rate). Case study 09 throttles uploads to 30/s. After
  8 hours with an average live rate of 8.1/s that takes 558,720 ÷ (30 − 8.1) ≈ 25,500 s ≈ **7.1
  hours**; at 60/s it is 558,720 ÷ 51.9 ≈ **3.0 hours**; at 90/s with busiest-hour live traffic,
  558,720 ÷ (90 − 19.4) ≈ **2.2 hours**, with the WMS at 109 of its 120 scans/s. The drain rate is
  set by the receiving system, not the link (the VPN alone carries 200 Mbit/s).
- **Sale day:** 8 hours at the 60/s design peak is 1,728,000 scans; draining at 90/s while live
  traffic runs at 60/s nets 30/s, so 1,728,000 ÷ 30 = 57,600 s = **16 hours**. Replaying one
  completion per task instead of every raw scan (pick 2 scans plus pack 1 per line, from W-A3)
  would cut messages to about a third, if the WMS API accepts completions: a question for the
  vendor before sale-day edge mode is promised.

### Conflict rules on resync

| Data item | Who may change it in edge mode | Merge rule |
|---|---|---|
| Task stage (open to dispatched) | Floor only | Edge wins; stage only moves forward |
| Order state (active, cancelled, on hold), priority | Cloud only | Cloud wins, then the cross-item rules below |
| Stock at a location | Floor records deltas; cloud records deltas | Sum of deltas; below zero raises a cycle-count task |
| Exceptions (short pick, damaged item) | Floor | Union (grow-only set) |
| Carrier label numbers | Floor, from the site's pre-allocated block | Blocks are disjoint, so no conflict; used numbers reported; cancelled ones voided |
| Users, roles, device enrolment | Nobody | Not changed in edge mode |

Cross-item rules decide the concurrent cases:

- **Cancelled in the cloud, picked, packed, or labelled on the floor:** create a return-to-stock task
  and void the label number. ED-5's 0.5% of an average 8-hour shift's 60,000 ÷ 3 = 20,000 orders is
  about **100 orders** per full-shift outage.
- **Cancelled in the cloud, already dispatched:** open a carrier intercept or return case; customer
  service is told that cancellations during edge mode may arrive after dispatch.
- **Expedited in the cloud:** applied on resync; in edge mode the floor works in released order.

### What must not be done offline

1. **Stock adjustments and reallocation** (write-offs, moving stock between orders): they need the
   global stock position. The floor records exceptions; planners decide after resync.
2. **Work outside the replica:** tasks not released before the outage, or past the 8-hour scope.
3. **Labels beyond the carrier block:** when a block runs out, parcels are staged unlabelled.
4. **Identity changes:** no new users, role grants, or device enrolments; sign-in only with cached
   credentials younger than 12 hours (ED-7).
5. **Changes to the edge node itself** except a logged break-glass procedure.
6. **In the cloud:** while the site is in edge mode, order management refuses address and carrier
   changes for released orders, because the floor cannot see them and labels carry both.

**What it decides.** A full average shift (about 20,000 orders) keeps moving, for the price of a
small owned service, explicit sync rules, about 100 return-to-stock tasks per long outage, and a
carrier contract change. A sale-day outage still needs task-level replay to drain within a day.

## Real-world architecture example

A common shape for organizations with many sites: a **server pair or small cluster per site**; a
**fleet Git repository** with overlays and rings; a **pull-based agent**; a **site replica** fed by a
change stream; a **local operation log** replayed through a cloud **sync service** that owns the
merge rules; **device management**; and **telemetry** buffered locally. Web traffic uses CDN caching
and edge functions; analytics stays in the region. A provider-operated distributed cloud rack can
replace the customer cluster, with the same question: what keeps running when the link drops?

## Design choices and trade-offs

| Choice | Favour when | Avoid when |
|---|---|---|
| Keep the site a thin client of the cloud | Outages are rare and short, and a manual fallback exists | Work must continue for hours; labels or safety depend on it |
| Edge node always in the path | Offline operation must be reliable; you own the client app | The client speaks a vendor protocol you cannot proxy safely |
| Switch to the edge only on failure | Vendor client cannot change; outages are rare | Drills are not practised; the switch path is untested |
| Provider-operated distributed cloud | Provider services wanted on site; little local operations staff | Site must run for long periods without the provider's control plane |
| Customer-run edge cluster with GitOps | Many sites; containerized apps; a platform team exists | Two or three sites with one simple app (a managed appliance is cheaper) |
| CRDT-style merges | Counters, sets, monotonic states, collaborative text | Invariants across replicas (stock never negative, unique ids) |
| Last-write-wins by timestamp | Write-once data, or losses that do not matter | Anything where a lost update has a business cost |

## Failure modes and anti-patterns

- **Last-write-wins on business records.** A cancellation vanishes because the edge clock ran fast.
  Detect: cancelled orders shipped after outages. Prevent: version vectors and field owners.
- **A cache where a replica was needed.** Prevent: a defined scope with a completeness alarm.
- **Thundering resync.** Every site replays at full speed after a regional incident. Prevent: drain
  caps per site and a global budget.
- **Mode flapping** on a marginal link. Prevent: hysteresis (ED-8).
- **The untested failover path.** Prevent: keep the edge in the path, or drill the switch monthly.
- **Unbounded version skew.** A site offline for weeks returns with an unsupported schema. Prevent:
  N-1 compatibility and a re-provisioning path; hand edits reverted by reconcile.
- **Personal data that never leaves.** Prevent: scope, encryption, deletion after confirmed resync.

## Security considerations

- Threat-model the node as physically accessible: stolen disks, console access, rogue LAN devices
  ([threat modeling](../security-architecture/security-principles-and-threat-modeling.md)); controls
  are listed under Edge security above.
- The sync service authorizes every replayed operation: a node writes only its own site's records
  and only the fields it owns.
- Edge images and models are signed and verified by the agent before running
  ([supply chain security](../security-architecture/infrastructure-and-supply-chain-security.md)).
- Ship-to addresses on site are minimized and deleted on schedule; confirm GDPR obligations for edge
  copies with counsel.

## Performance, reliability, and cost

- **Performance:** LAN round trips replace WAN ones; the real limit is the receiver's drain capacity.
- **Reliability:** two nodes, mirrored logs, and a direct-to-WMS fallback stop the edge pair becoming
  a new single point of failure ([high availability](../reliability-and-disaster-recovery/high-availability-design.md)).
- **Cost:** hardware, replacement, and platform time grow per site; sync rules are a one-off design
  cost ([FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: resync the floor after an outage

This mini-lab applies the worked example's merge rules to four tasks, shows what last-write-wins
would have done, and computes queue sizes and drain times, with the Python standard library
(Python 3.14.7). Values are the page's assumptions.

1. Save the script as `floor_resync.py` and run `python3 floor_resync.py`.
2. Explain why T1 and T2 are copies while T3 and T4 need rules.
3. Change `19.4` in the backlog line to `60`, add the row `(8, 90, 60)`, and compare with the text.

```python
"""Resync an offline distribution-centre floor with the cloud WMS: version vectors and rules."""


def compare(a, b):
    """Return 'equal', 'a', 'b' (that side dominates) or 'concurrent' for two version vectors."""
    keys = a.keys() | b.keys()
    a_ge = all(a.get(k, 0) >= b.get(k, 0) for k in keys)
    b_ge = all(b.get(k, 0) >= a.get(k, 0) for k in keys)
    return "equal" if a_ge and b_ge else "a" if a_ge else "b" if b_ge else "concurrent"


def merge(cloud, edge):
    """Field owners: the edge owns stage, the cloud owns order state and priority."""
    order = compare(cloud["vv"], edge["vv"])
    out = dict(cloud, stage=edge["stage"] if order != "a" else cloud["stage"])
    out["vv"] = {k: max(cloud["vv"].get(k, 0), edge["vv"].get(k, 0)) for k in ("cloud", "edge")}
    action = "apply"
    if out["order"] == "CANCELLED" and out["stage"] == "DISPATCHED":
        action = "carrier intercept case"
    elif out["order"] == "CANCELLED" and out["stage"] != "OPEN":
        action = "return-to-stock task, void label number"
    return order, out, action


base = {"cloud": 4, "edge": 2}
tasks = [  # (task, cloud copy after the outage, edge copy after the outage)
    ("T1 picked offline", dict(order="ACTIVE", prio=2, stage="OPEN", vv=base),
     dict(order="ACTIVE", prio=2, stage="PACKED", vv={"cloud": 4, "edge": 5})),
    ("T2 expedited in cloud", dict(order="ACTIVE", prio=1, stage="OPEN", vv={"cloud": 5, "edge": 2}),
     dict(order="ACTIVE", prio=2, stage="OPEN", vv=base)),
    ("T3 cancelled + packed", dict(order="CANCELLED", prio=2, stage="OPEN", vv={"cloud": 5, "edge": 2}),
     dict(order="ACTIVE", prio=2, stage="LABELLED", vv={"cloud": 4, "edge": 4})),
    ("T4 cancelled + shipped", dict(order="CANCELLED", prio=2, stage="OPEN", vv={"cloud": 6, "edge": 2}),
     dict(order="ACTIVE", prio=2, stage="DISPATCHED", vv={"cloud": 4, "edge": 6})),
]
NAMES = {"a": "cloud newer", "b": "edge newer", "equal": "equal", "concurrent": "concurrent"}
print("task                    versions     stage       order      prio  action")
for name, cloud, edge in tasks:
    order, out, action = merge(cloud, edge)
    print(f"{name:<23} {NAMES[order]:<12} {out['stage']:<11} {out['order']:<10} {out['prio']:>4}  {action}")

# Stock at one location: deltas commute, so the merged count is a sum (a PN-counter idea).
start, edge_picks, cloud_moves = 3, -4, 0
merged = start + edge_picks + cloud_moves
print(f"\nlocation A-12-03: start {start}, offline picks {edge_picks}, merged {merged}"
      f" -> {'cycle-count task (invariant broken)' if merged < 0 else 'ok'}")

# Last-write-wins by wall clock, edge clock 90 s fast: the cancellation silently disappears.
cancel_at, edge_write_at, skew = 1_000, 950, 90
winner = "edge (LABELLED, cancellation lost)" if edge_write_at + skew > cancel_at else "cloud"
print(f"LWW on T3 with edge clock +{skew}s: winner = {winner}")

print("\nqueue sizing and drain time for an outage at the busiest-hour scan rate (19.4/s)")
print("outage(h)   scans  queue(GB)  drain/s  live/s  catch-up(h)")
for hours, drain, live in [(2, 30, 8.1), (8, 30, 8.1), (8, 60, 8.1), (8, 60, 19.4), (8, 90, 19.4)]:
    backlog = 19.4 * 3600 * hours
    print(f"{hours:>9} {backlog:>7,.0f} {backlog * 2 / 1e6:>10.2f} {drain:>8} {live:>7}"
          f" {backlog / (drain - live) / 3600:>12.1f}")
```

Output of step 1, as run for this page:

```text
task                    versions     stage       order      prio  action
T1 picked offline       edge newer   PACKED      ACTIVE        2  apply
T2 expedited in cloud   cloud newer  OPEN        ACTIVE        1  apply
T3 cancelled + packed   concurrent   LABELLED    CANCELLED     2  return-to-stock task, void label number
T4 cancelled + shipped  concurrent   DISPATCHED  CANCELLED     2  carrier intercept case

location A-12-03: start 3, offline picks -4, merged -1 -> cycle-count task (invariant broken)
LWW on T3 with edge clock +90s: winner = edge (LABELLED, cancellation lost)

queue sizing and drain time for an outage at the busiest-hour scan rate (19.4/s)
outage(h)   scans  queue(GB)  drain/s  live/s  catch-up(h)
        2 139,680       0.28       30     8.1          1.8
        8 558,720       1.12       30     8.1          7.1
        8 558,720       1.12       60     8.1          3.0
        8 558,720       1.12       60    19.4          3.8
        8 558,720       1.12       90    19.4          2.2
```

??? question "Hint: reading the rows"
    T1 and T2 changed on one side only, so one vector dominates and the merge is a copy. T3 and T4
    changed on both sides; owners keep both changes and a cross-item rule creates a business task.
    Four units picked where the record said three means the record was wrong: only a count fixes it.
    The sale-day row (1,728,000 scans, drain 90/s, live 60/s) takes 16 hours.

## Knowledge check

1. Name the four forces that justify edge placement and give an AtlasMart example of one.
2. Why does an offline site need a replica with a defined scope rather than a cache?
3. Two copies of a task carry `{cloud: 5, edge: 2}` and `{cloud: 4, edge: 4}`. What is their
   relationship, and what happens next?
4. Why can stock at a location merge mechanically while "never below zero" cannot be guaranteed?
5. Compute the drain time for a 4-hour outage at 19.4 scans/s with a 60/s drain and 8.1/s live.
6. Why is the edge node placed in the path for every scan instead of only during outages?
7. Give three operations that must not run in edge mode and the reason for each.

??? success "Answer"
    1. Autonomy (the floor during a link outage), latency (the sorter's divert decision), bandwidth
       (video at pack stations), residency (data that may not leave a site or country).
    2. During an outage a miss cannot be fetched, so the site must hold everything it may need for
       the outage window, and alarm when that scope is incomplete.
    3. Concurrent: the cloud has an update the edge has not seen, and vice versa. Merge by field
       ownership, then apply cross-item rules (for example return to stock if cancelled).
    4. Deltas commute, so the sum is the same in any order; an invariant depends on the combined
       result, which no replica can see while partitioned. Detect after merge and compensate.
    5. 19.4 × 14,400 = 279,360 scans; 279,360 ÷ (60 − 8.1) ≈ 5,383 s ≈ 1.5 hours.
    6. A path used constantly is tested constantly; a rarely used failover path fails when needed.
       The direct path to the WMS remains as the fallback if the edge pair fails.
    7. Stock adjustments (need global stock), identity changes (cannot be verified or revoked
       centrally), labels beyond the carrier block (numbers could collide); also work outside the
       replica and address changes in the cloud for released orders.

## Architecture discussion questions

1. AtlasMart opens a second distribution centre. Which parts of this design are per site, which are
   shared, and how do carrier label blocks and release rings change?
2. The WMS vendor offers its own "site server" that runs a copy of the WMS on premises. Compare it
   with the continuity service: what do you gain, and what new merge and upgrade problems appear?
3. A provider proposes a distributed cloud rack in the distribution centre instead of the edge pair.
   What would you ask about its behaviour when the link to its region is lost for 8 hours?

## Summary

Edge and distributed cloud move compute out of the region for autonomy, latency, bandwidth, or
residency, along a spectrum from CDN functions to on-site servers and devices. Hosting is the easy
part; the design work is deciding what the site owns while disconnected, replicating that scope,
logging operations with idempotent ids, detecting concurrency with version vectors, merging with
CRDT-style rules or compensating business processes, and listing what must never happen offline.
Fleets run on pull-based GitOps with rings and tolerated version skew, secured as physically exposed
machines. For AtlasMart, a two-server edge pair keeps a full shift moving through a double link
outage, at the cost of about 100 compensating tasks and a drain of about 2-7 hours on an ordinary day,
set by how fast the warehouse system accepts the backlog.

## Related topics

- **Before:** [Cloud service and deployment models](../cloud-architecture/cloud-service-and-deployment-models.md); [Hybrid and multi-cloud architecture](../enterprise-architecture/hybrid-and-multi-cloud-architecture.md); [Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md); [Case study 09](../end-to-end-case-studies/cs-09-hybrid-migration-with-private-connectivity.md)
- **Alongside:** [Real-time systems](real-time-systems.md) (deadlines that force local processing); [IoT and industrial](../industry-architectures/iot-and-industrial.md); [Case study 12](../end-to-end-case-studies/cs-12-data-lakehouse-with-batch-and-streaming-ingestion.md); [Case study 11](../end-to-end-case-studies/cs-11-enterprise-kubernetes-platform-with-gitops.md); [Lab 13: GitOps reconciliation](../labs/lab-13-gitops-reconciliation.md); [Hybrid connectivity and VPNs](../networking/hybrid-connectivity-and-vpns.md); [Caching architecture](../databases-and-storage/caching-architecture.md)
- **Next:** [Advanced AI architectures](advanced-ai-architectures.md) (small models at the edge); [Cyber resilience](cyber-resilience.md) (sites that must recover on their own); [Privacy-preserving computing](privacy-preserving-computing.md)

## References

| Source | Type | Checked |
|---|---|---|
| M. Iorga et al., [Fog Computing Conceptual Model, NIST SP 500-325](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.500-325.pdf) (March 2018) | Government publication | 2026-12-17 |
| ETSI, [Multi-access Edge Computing (MEC)](https://www.etsi.org/technologies/multi-access-edge-computing) | Standards body | 2026-12-17 |
| [OpenGitOps principles](https://opengitops.dev/) (v1.0.0) | Community specification | 2026-12-17 |
| M. Shapiro et al., [A comprehensive study of Convergent and Commutative Replicated Data Types](https://inria.hal.science/inria-00609399) (INRIA report, 2011) and [crdt.tech](https://crdt.tech/) | Paper; reference site | 2026-12-17 |
| M. Kleppmann et al., [Local-first software](https://www.inkandswitch.com/local-first/) (2019) | Essay (offline-first ideals) | 2026-12-17 |
| NIST, [SP 800-193 Platform Firmware Resiliency Guidelines](https://csrc.nist.gov/pubs/sp/800/193/final) | Government publication | 2026-12-17 |
| IETF, [RFC 9334: Remote ATtestation procedureS (RATS) Architecture](https://www.rfc-editor.org/rfc/rfc9334) | IETF specification | 2026-12-17 |
| [Flux](https://fluxcd.io/), [Argo CD](https://argo-cd.readthedocs.io/), [KubeEdge](https://kubeedge.io/), [Open Cluster Management](https://open-cluster-management.io/) | Official project documentation (examples, not ranked) | 2026-12-17 |

## Review notes

- Canonical page for D27-T01. In depth: the four forces for edge placement, the placement spectrum,
  offline-first design (scoped replica, local log, link states), version vectors and CRDT-style
  merges with per-item ownership, what must not run offline, queue and drain arithmetic, and pull-based
  fleet orchestration. Shorter, with links instead of repetition: device provisioning and lifecycle
  (IoT page, case study 12), store-and-forward sizing (IoT page), CRDT mechanics (consistency page),
  vector clocks (time and coordination page), CDN caching (caching page), edge AI, edge security.
- New AtlasMart assumptions ED-1 to ED-8 (worked-example table). Derived: 558,720 queued scans
  (1.1 GB), at most 48,000 labels (2.4 GB), 150 MB master data, drain 7.1 / 3.0 / 2.2 hours, sale-day
  drain 16 hours, about 100 cancelled-after-release orders per 8-hour outage. Reused from case study
  09: W-A3, W-A5, W-A6, W-A12, the 30/s throttle, and its NFR-4 and NFR-7.
- Extends case study 09's degraded mode (4 hours, labels later) to edge mode (8 hours, labels
  printed); case study 09 is unchanged and remains the fallback. Maturity labels are this page's
  judgment as of 2026-12-17; no vendors ranked; open-source projects named without status claims.
- Checks on 2026-12-17: NIST SP 500-325 title, authors, and date read from the PDF; OpenGitOps
  site lists principles v1.0.0 and the four principle names; ETSI MEC page title confirmed; all
  reference URLs returned HTTP 200. Lab run with `.venv/bin/python` (Python 3.14.7).
