---
title: Cloud and enterprise platform exercises
description: "Thirteen design exercises for the platforms an enterprise runs on: landing zones, logging, DR, hybrid networks, Kubernetes, SaaS tenancy, identity, secrets, migration, monitoring, payments, CI/CD, zero trust."
domain: "Architecture problem-solving exercises"
level: Mixed
status: Draft
estimated_time: "45 minutes"
last_verified: 2026-12-17
coverage_ids:
  - D29-T04
tags:
  - system-design-exercises
  - cloud-architecture
  - enterprise-architecture
  - security-architecture
  - level-2-apply
  - level-3-architect
---

# Cloud and enterprise platform exercises

> Application exercises ask "how do I build this service?". Platform exercises ask "what must exist so
> that fifty teams can build services safely?". The answers are accounts, networks, identities, pipelines,
> and guardrails, and the hard part is that every team lives with your choices for years.

!!! abstract "Page facts"
    **Level:** Mixed (each brief is Level 2; the full exercises are Level 3) · **Status:** Draft ·
    **Time:** 45 minutes to read; 30-45 minutes per guided exercise; 60-90 minutes per full exercise ·
    **Last verified:** 2026-12-17

## How to use these exercises

Work every exercise with the [twelve-step design method](design-method.md). Platform designs reward three
habits more than application designs do:

- **Name the tenants of the platform.** A landing zone, a Kubernetes platform, or a secrets service has
  internal customers (product teams, auditors, the security team). Write their needs down before drawing
  anything; most platform failures are platforms nobody wanted to use.
- **Design the paved road and the escape hatch together.** Say what the default, self-service path is, and
  what a team does when the default does not fit. A platform with no escape hatch gets bypassed; one with no
  default gets ignored.
- **Do the arithmetic.** The scale figures in each brief are labelled assumptions. Several of these
  platforms are dominated by one number (log volume, active metric series, rotations per day); find it
  before choosing technology.
- **Full exercises** have a problem statement, requirements, scale arithmetic, hints, a reference solution,
  alternatives, failure modes, and a rubric. Three exist:
  [multi-account landing zone](multi-account-landing-zone.md),
  [multi-region disaster recovery](multi-region-disaster-recovery.md), and
  [zero-trust enterprise](zero-trust-enterprise.md).
- **Guided exercises** are the other ten. After the decisions that dominate, each adds worked
  numbers, a strong answer, common mistakes, and a self-check; attempt the design before reading
  them, then grade yourself with the [rubric](#how-to-grade-your-answer). Where a case study works
  the same problem for a different fictional company, the status line links it.

## Exercises

### Multi-account landing zone

- **Brief.** A SaaS scale-up, Kalvent Analytics, has outgrown a single cloud account. Design the account
  structure, identity federation, network baseline, logging, guardrails, and account vending it moves to,
  and the migration that gets it there without stopping product work.
- **Scale to assume.** See the full exercise; the drivers are onboarding speed and isolating customers'
  data.
- **Decisions that dominate.** (1) Account and organizational-unit structure: by environment, by team, or
  by tenant tier. (2) Preventive versus detective guardrails, and who may change them. (3) Network
  topology: hub-and-spoke with central egress, or independent networks per account.
- **Read first.** [Cloud building blocks and landing zones](../cloud-architecture/cloud-building-blocks-and-landing-zones.md);
  [Multi-account strategy and infrastructure automation](../cloud-architecture/multi-account-strategy-and-infrastructure-automation.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Case study 08](../end-to-end-case-studies/cs-08-multi-account-landing-zone-and-hub-and-spoke-network.md).
- **Status.** Full exercise: [Design a multi-account landing zone](multi-account-landing-zone.md).

### Centralized cross-account logging

- **Brief.** Collect audit logs, network flow logs, and DNS query logs from every AtlasMart account into
  one place that the security team can search and that no workload account can alter or delete. Logs must
  survive the compromise of any single account, including an administrator in it.
- **Scale to assume.** 29 accounts; 300 GB of logs per day across all of them (assumption); 1-year
  retention, so 300 GB × 365 ≈ 110 TB stored; the last 30 days searchable quickly, so 300 GB × 30 = 9 TB
  hot.
- **Decisions that dominate.** (1) Push from accounts versus pull by the log account, and where the
  delivery credentials live. (2) Immutability: object locks, separate account ownership, and who can shorten
  retention. (3) Hot versus cold tiers: what is indexed for search and what is only archived.
- **Worked numbers.** 300 GB ÷ 86,400 s ≈ 3.5 MB/s on average, and 300 ÷ 29 ≈ 10.3 GB per account
  a day on average (production accounts send far more than sandboxes). The 9 TB hot tier is
  9 ÷ 110 ≈ 8% of stored bytes but, being indexed, most of the cost; the 110 TB archive is cheap per
  GB but must stay unalterable for the whole year.
- **A strong answer.**
    - **A log-archive account** in a security organizational unit, owned by the security team, with
      no workloads and no human write access, separate from the security-tooling account that
      searches it.
    - **Delivery without workload credentials:** organization-wide audit trails and flow-log and
      DNS-log delivery configured centrally, with preventive guardrails so no account administrator
      can disable or redirect them.
    - **Immutability:** object lock in compliance mode for the 1-year retention, a bucket policy that
      denies deletes and policy changes, and integrity digests that make tampering detectable;
      shortening retention requires a change in the management account, which is itself logged.
    - **Tiers:** route a 30-day searchable subset (audit, sign-in, DNS, high-value flows) to the
      SIEM; keep everything in the archive and query it in place during investigations.
    - **Most often forgotten:** silence detection, an alert when any account or log type stops
      arriving, because a stopped source looks exactly like a quiet one.
- **Common mistakes.**
    - Keeping each account's logs in that account, where its administrator can delete them.
    - Indexing all 110 TB as hot.
    - Giving the security team's search role write access to the archive.
- **Self-check.**
    1. An attacker holds administrator rights in the production account for an hour: which of their
       actions remain visible afterwards, and where?
    2. Who can shorten retention, what approval does that need, and where is the change recorded?
- **Read first.** [Security operations](../security-architecture/security-operations.md);
  [Cloud building blocks and landing zones](../cloud-architecture/cloud-building-blocks-and-landing-zones.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md) (logs contain personal
  data too); [Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md);
  [Cyber resilience](../emerging-architectures/cyber-resilience.md) (logs and backups an attacker
  cannot erase).
- **Status.** Guided exercise (this page). Worked end to end for a different company in
  [Case study 07: centralized logging and security monitoring](../end-to-end-case-studies/cs-07-centralized-logging-and-security-monitoring.md);
  the log-archive account sits in the layout of
  [case study 08](../end-to-end-case-studies/cs-08-multi-account-landing-zone-and-hub-and-spoke-network.md).

### Multi-region disaster recovery

- **Brief.** AtlasMart's whole retail platform (catalogue, checkout, payments, order management, tracking)
  runs in one region. Design recovery from the loss of that region, with different targets for different
  services, and a plan that is tested rather than hoped for.
- **Scale to assume.** 40 services in three recovery tiers (assumption): tier 1 (checkout, payments,
  tracking) RPO 5 minutes and RTO 1 hour, matching NFR-7; tier 2 RPO 1 hour and RTO 4 hours; tier 3 restore
  from backup within 24 hours. Tracking alone holds about 430 GB of events.
- **Decisions that dominate.** (1) Strategy per tier: backup and restore, pilot light, warm standby, or
  active-active. (2) Data replication across regions, and what customers see for orders in flight at the
  moment of failure. (3) Failover authority: automated, or a human decision with a runbook, and how failback
  works.
- **Read first.** [High availability design](../reliability-and-disaster-recovery/high-availability-design.md);
  [SLAs, SLOs, SLIs, error budgets, and recovery objectives](../architecture-fundamentals/slas-slos-slis-error-budgets-and-recovery-objectives.md);
  [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md);
  [Disaster recovery strategies](../reliability-and-disaster-recovery/disaster-recovery-strategies.md);
  [Case study 10: multi-region disaster recovery](../end-to-end-case-studies/cs-10-multi-region-disaster-recovery.md);
  [Cyber resilience](../emerging-architectures/cyber-resilience.md) (recovery when the cause is
  ransomware, not a region).
- **Status.** Full exercise: [Multi-region disaster recovery for a retail platform](multi-region-disaster-recovery.md).
  The single-service version is the
  [multi-region application](infrastructure-component-exercises.md#multi-region-application) brief.

### Hybrid cloud network

- **Brief.** Connect AtlasMart's corporate office and its distribution-centre data centre to the cloud hub,
  so the warehouse system can call cloud services privately and keep working when one link fails.
- **Scale to assume.** Office `192.168.0.0/16` and distribution centre `172.16.0.0/16` (assumptions from
  the address plan); cloud hub `10.0.0.0/16` with prod, staging, and dev spokes; a dedicated private link to
  the distribution centre with a site-to-site VPN as backup.
- **Decisions that dominate.** (1) Routing: which prefixes each side advertises, summarization, and how the
  dedicated link is preferred over the VPN. (2) Hybrid DNS: who resolves `internal.atlasmart.example` from
  on premises, and on-premises names from the cloud. (3) Failure behaviour: what breaks, and for how long,
  when the dedicated link drops.
- **Worked numbers.** Each /16 holds 2^16 = 65,536 addresses, and the three ranges do not overlap,
  so routing needs no address translation. Case study 09 sizes warehouse-floor traffic at about
  4.9 Mbit/s at design peak, against a 1 Gbit/s dedicated link and a VPN that sustains 200 Mbit/s:
  the backup carries normal traffic easily, so the design is about failover time and routing. Bulk
  data is different: the 1.2 TB WMS database copies in about 6.7 hours over the link at 400 Mbit/s
  effective, and about 26.7 hours over the VPN at 100 Mbit/s effective.
- **A strong answer.**
    - **Routing:** BGP over both paths; on premises advertises its two /16s, the hub advertises
      `10.0.0.0/16` as one summary; the dedicated link wins by local preference outbound and AS-path
      prepending on the VPN inbound, so the VPN carries traffic only when the link's session drops.
    - **Fast detection:** BFD or tuned BGP timers so failover takes seconds, proved by pulling the
      link in a quiet hour.
    - **Hybrid DNS:** on-premises resolvers forward `internal.atlasmart.example` to the cloud
      resolver's inbound endpoint; the cloud forwards the on-premises zone back through an outbound
      endpoint; no zone is hosted in both places.
    - **Inspection and segmentation:** on-premises traffic enters through the hub's inspection
      point, and spokes accept only the flows the warehouse system needs.
    - **Most often forgotten:** asymmetric paths. If one side fails over to the VPN while the other
      still prefers the dead link, stateful firewalls drop the replies; test both directions.
- **Common mistakes.**
    - Choosing on-premises or partner ranges that later overlap a new cloud spoke.
    - A static route for the VPN that silently beats the dedicated link.
    - Conditional forwarding in both directions for the same zone, which loops.
- **Self-check.**
    1. The dedicated link drops at 14:00: what do a scanner, the warehouse system, and a cloud
       service each experience in the first 60 seconds?
    2. Which resolver answers for a name that exists in both zones, and why?
- **Read first.** [Networking fundamentals](../networking/networking-fundamentals-ip-cidr-routing-and-dns.md);
  [Hybrid connectivity and VPNs](../networking/hybrid-connectivity-and-vpns.md);
  [Network security, load balancing, and traffic flow](../networking/network-security-load-balancing-and-traffic-flow.md);
  [Hybrid and multi-cloud architecture](../enterprise-architecture/hybrid-and-multi-cloud-architecture.md).
- **Status.** Guided exercise (this page). The link, the VPN backup, and hybrid DNS are worked end to
  end in [Case study 09: hybrid migration with private connectivity](../end-to-end-case-studies/cs-09-hybrid-migration-with-private-connectivity.md).

### Secure enterprise Kubernetes

- **Brief.** Design the shared Kubernetes platform that AtlasMart's product teams deploy to: cluster
  topology, tenancy between teams, admission policy, secrets, ingress and egress, upgrades, and what a team
  gets on day one.
- **Scale to assume.** Three clusters (dev, staging, prod) in the platform team's accounts; nine teams
  sharing them through namespaces; prod at 6 worker nodes of 4 vCPU, autoscaling to 18; Order Tracking's
  requests reach 13.35 vCPU at maximum replicas (from the compute sizing page).
- **Decisions that dominate.** (1) Shared clusters with namespaces versus a cluster per team. (2) What
  admission policy enforces (signed images, Pod Security profile, resource requests) and how exceptions are
  granted. (3) Upgrade strategy: in place, or blue-green clusters.
- **Worked numbers.** Each 4-vCPU node leaves 3.5 vCPU allocatable after system reservations (compute
  sizing page), so prod offers 6 × 3.5 = 21 vCPU at its minimum and 18 × 3.5 = 63 vCPU at its
  maximum. Order Tracking alone requests 13.35 vCPU at maximum replicas, 13.35 ÷ 21 ≈ 64% of the
  minimum cluster: nine teams sharing it need quotas, or one team's scale-out decides everyone's
  node count.
- **A strong answer.**
    - **Shared clusters per environment** with a namespace per team and service, because nine teams
      do not justify 27 clusters; a dedicated cluster only for a stated isolation need (for example,
      payment data), with that trigger written down.
    - **Tenancy controls:** resource quotas and limit ranges, default-deny network policies, and RBAC
      bound to identity-provider groups; teams deploy only through GitOps, not with direct
      cluster access.
    - **Admission policy:** enforce the Restricted Pod Security profile, signed images from the
      internal registry, and resource requests; exceptions are time-limited, reviewed, and kept as
      policy exceptions in Git.
    - **Secrets, identity, and egress:** workload identity for cloud APIs, secrets synced from the
      secrets platform, and egress only through the hub's controlled path. Upgrades run in place with
      surge node pools after staging; blue-green clusters only for disruptive changes.
    - **Most often forgotten:** the day-one golden path: a template repository, namespace vending,
      dashboards, and alerts a team gets automatically, or teams build their own before the policies
      arrive.
- **Common mistakes.**
    - A cluster per team, multiplying upgrades and fixed cost by nine.
    - Policies left in audit-only mode, so nothing is enforced.
    - Platform engineers using cluster-admin for everyday work.
- **Self-check.**
    1. A team deploys an unsigned image at 02:00: what stops it, what does the team see, and how do
       they get an urgent exception?
    2. How long does a minor Kubernetes upgrade take across three clusters, and which workloads
       notice?
- **Read first.** [Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md);
  [Kubernetes networking, storage, and service mesh](../containers-and-kubernetes/kubernetes-networking-storage-and-service-mesh.md);
  [Cloud-native ecosystem tools](../containers-and-kubernetes/cloud-native-ecosystem-tools.md);
  [Infrastructure and supply-chain security](../security-architecture/infrastructure-and-supply-chain-security.md);
  [Lab 12](../labs/lab-12-local-kubernetes-deployment.md);
  [Platform engineering](../devops-and-platform-engineering/platform-engineering.md).
- **Status.** Guided exercise (this page). Worked end to end for a different company in
  [Case study 11: enterprise Kubernetes platform with GitOps](../end-to-end-case-studies/cs-11-enterprise-kubernetes-platform-with-gitops.md).

### Multi-tenant SaaS

- **Brief.** Kalvent Analytics sells a reporting product to businesses. Design tenant isolation for
  compute, data, and identity, so that one tenant's heavy report cannot slow others and one tenant can never
  read another's data, while keeping the cost per small tenant low.
- **Scale to assume.** 2,000 tenants; the largest 1% (20 tenants) produce 40% of the load; a few tenants
  require their data in a specific region (assumptions).
- **Decisions that dominate.** (1) Isolation model: pooled, bridged (shared compute, separate data), or
  silo per tenant, possibly by tier. (2) How tenant identity flows from sign-in to every query and log line.
  (3) Noisy-neighbour controls: quotas, per-tenant queues, and when a tenant moves to its own tier.
- **Worked numbers.** The top 20 tenants carry 40% of load, 40 ÷ 20 = 2% each; the other 1,980 carry
  60%, 60 ÷ 1,980 ≈ 0.03% each. A large tenant is about 2 ÷ 0.0303 ≈ 66 times an average small one,
  which is why one isolation model rarely fits all 2,000 tenants.
- **A strong answer.**
    - **Tiered isolation:** pooled compute and data for small tenants, with a tenant key enforced by
      the database; bridged or siloed for the 20 large tenants and for tenants with a residency
      requirement; written criteria for moving a tenant between tiers.
    - **Tenant context everywhere:** the tenant id comes from the signed token issued at sign-in,
      never from a request parameter; services pass it on, row-level security enforces it, and every
      log line and metric carries it.
    - **Noisy-neighbour controls:** per-tenant rate limits and concurrency caps, separate queues for
      heavy report jobs, and per-tenant load and cost dashboards that trigger a tier move.
    - **Residency:** a regional cell (a full deployment stack) for each required region, with
      routing by tenant at sign-in.
    - **Most often forgotten:** per-tenant operations (backup, restore, export, deletion), which
      pooled data makes hard unless designed in.
- **Common mistakes.**
    - Taking the tenant id from the URL or a header the client controls.
    - One shared report queue, so the largest tenant's month-end run delays everyone.
    - A silo for every tenant, so 1,980 small tenants each carry a full stack's fixed cost.
- **Self-check.**
    1. Show the path by which a query for tenant A could return tenant B's rows, and the two
       controls that stop it.
    2. A small tenant grows to 3% of load: what measurement triggers its move, and what does it
       notice?
- **Read first.** [Multi-account strategy and infrastructure automation](../cloud-architecture/multi-account-strategy-and-infrastructure-automation.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md);
  [Rate limiter exercise](rate-limiter.md);
  [Case study 03: multi-tenant SaaS](../end-to-end-case-studies/cs-03-multi-tenant-saas-platform-with-tenant-isolation.md).
- **Status.** Guided exercise (this page). Worked end to end for a different company in
  [Case study 03](../end-to-end-case-studies/cs-03-multi-tenant-saas-platform-with-tenant-isolation.md).

### Enterprise identity

- **Brief.** Design workforce identity for AtlasMart: one identity provider, single sign-on into every
  cloud account and SaaS tool, MFA that resists phishing, joiner-mover-leaver automation, privileged access,
  and access reviews.
- **Scale to assume.** 3,000 employees and 500 contractors, so 3,500 identities; 120 SaaS applications; 40
  joiners and 40 leavers a week; a leaver's access revoked everywhere within 1 hour (assumptions).
- **Decisions that dominate.** (1) Source of truth for people (the HR system) and how changes flow to the
  identity provider and onward. (2) Standing versus just-in-time privileged access. (3) Contractors:
  separate directory or same directory with different policies.
- **Worked numbers.** 40 joiners + 40 leavers = 80 lifecycle events a week before movers. With the
  enterprise applications page's 11 application accounts per worker (its assumption BO-9), a full
  review covers 3,500 × 11 = 38,500 accounts, which forces risk-based scoping. That page also finds
  40 × (3 + 1) = 160 leaver accounts a week in SSO-only or unmanaged applications, outside automated
  deprovisioning: those, and sessions that outlive a disabled account, are what threaten the 1 hour.
- **A strong answer.**
    - **HR as the source of truth:** hire, change, and termination events flow from the HR system to
      the identity provider, which provisions and deprovisions applications through SCIM or
      connectors; applications without automation go on a short, owned list with a runbook.
    - **One identity provider** for single sign-on to all 120 applications and every cloud account,
      with phishing-resistant MFA (FIDO2 security keys or passkeys), administrators first.
    - **Just-in-time privileged access:** no standing administrator roles; time-limited elevation
      through an approval workflow, recorded and reviewed; sealed, alarmed break-glass accounts.
    - **Contractors in the same directory** as a distinct type with a sponsor and an end date that
      disables the account automatically; separate directories double the lifecycle work.
    - **Access reviews:** quarterly for privileged and sensitive applications, with access removed
      automatically when a reviewer does not respond.
    - **Most often forgotten:** non-human identities. Service accounts and API tokens created by
      people who leave need owners and expiry too.
- **Common mistakes.**
    - Disabling the directory account but leaving live SaaS sessions and local application accounts.
    - SMS codes or push approvals for administrators, which real-time phishing can relay.
    - Granting access by copying a colleague's ("same as Sam").
- **Self-check.**
    1. A termination is entered at 17:00: list each step and its time until the last of the 120
       applications refuses the leaver.
    2. Who approves a contractor's administrator elevation at 03:00, and where is it recorded?
- **Read first.** [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md);
  [Zero-trust enterprise exercise](zero-trust-enterprise.md);
  [Enterprise applications](../industry-architectures/enterprise-applications.md) (the HR system
  and back-office SaaS that identity connects).
- **Status.** Guided exercise (this page); full write-up not planned. The
  [identity and access management](../security-architecture/identity-and-access-management.md) page
  works AtlasMart's workforce identity as its example, and the
  [enterprise applications](../industry-architectures/enterprise-applications.md) page works the
  joiner-mover-leaver flow across the 120 applications.

### Secrets platform

- **Brief.** Replace secrets scattered across configuration files and pipeline variables with a platform
  that issues, rotates, and audits secrets for every AtlasMart workload, and removes static credentials
  wherever workload identity can replace them.
- **Scale to assume.** About 60 services × 3 environments = 180 workloads with 5 secrets each on average,
  so 900 secrets; rotating every 90 days gives 900 ÷ 90 = 10 rotations a day (assumptions).
- **Decisions that dominate.** (1) Which secrets disappear (replaced by workload identity) and which
  remain. (2) Delivery to workloads: injected at start, mounted files, or fetched at runtime, and what
  happens when the secrets service is down. (3) Rotation without outages: dual-secret overlap windows.
- **Worked numbers.** 900 secrets rotating every 90 days is 10 rotations a day; with a 24-hour
  overlap per rotation (assumption), about 10 secrets have two valid values at any moment. If the 180
  workloads run 3 replicas each (assumption) and refresh their 5 secrets every 5 minutes, reads are
  180 × 3 × 5 ÷ 300 = 9 a second: throughput is trivial, so availability and identity drive the
  design.
- **A strong answer.**
    - **Remove before you store:** cloud API access through workload identity (short-lived federated
      tokens); database access through short-lived generated credentials or IAM authentication where
      the engine supports it. Only what remains (third-party API keys, some partner and signing
      credentials) goes into the platform.
    - **A managed secrets service per environment,** encrypted under KMS keys, with access policies
      per workload identity and every read audited.
    - **Delivery:** synced into the cluster and refreshed (External Secrets Operator or the CSI
      driver), so running pods survive a secrets-service outage; applications reload on change.
    - **Rotation with overlap:** issue the new value, let consumers pick it up, confirm use, then
      revoke the old one, automated per secret type.
    - **Most often forgotten:** finding and retiring the old copies in repositories, CI variables,
      and images, with secret scanning to stop new ones arriving.
- **Common mistakes.**
    - Moving static secrets into a vault without removing any, so the risk barely changes.
    - Fetching secrets on every request, which makes the secrets service a hard runtime dependency.
    - Revoking the old value before every consumer has the new one.
- **Self-check.**
    1. The secrets service is down for an hour: which workloads keep running, which cannot start,
       and why?
    2. A database password appears in a log: how long until it is useless, and who acts?
- **Read first.** [Data security and privacy](../security-architecture/data-security-and-privacy.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Cloud-native ecosystem tools](../containers-and-kubernetes/cloud-native-ecosystem-tools.md) (External
  Secrets Operator, Secrets Store CSI Driver);
  [Infrastructure and supply-chain security](../security-architecture/infrastructure-and-supply-chain-security.md).
- **Status.** Guided exercise (this page); full write-up not planned.

### Cloud migration

- **Brief.** A portfolio of on-premises applications must move to the cloud over two years. Classify each
  application, plan migration waves, and design the cutover, validation, and rollback for one critical
  application.
- **Scale to assume.** 120 applications; waves of 10 to 15 applications, so 120 ÷ 15 = 8 to 120 ÷ 10 = 12
  waves; one critical warehouse system that can be down for at most 2 hours during cutover (assumptions).
- **Decisions that dominate.** (1) The strategy per application (rehost, replatform, refactor, repurchase,
  retain, retire, relocate) and the evidence behind it. (2) Wave order: dependencies, risk, and early
  learning. (3) Data migration and cutover: bulk copy plus change capture, parallel run, and the rollback
  point.
- **Worked numbers.** Two years is 24 months, so 8 to 12 waves allow 24 ÷ 8 = 3 to 24 ÷ 12 = 2
  months per wave, less once foundations take their share. Case study 09's 1.2 TB warehouse database
  takes about 6.7 hours to copy over the dedicated link, 6.7 ÷ 2 ≈ 3.4 times the 2-hour window, so
  the bulk copy happens weeks ahead and change capture closes the gap at cutover.
- **A strong answer.**
    - **Classify with evidence:** criticality, dependencies (from flow data, not interviews alone),
      licensing, data size, and support status decide each strategy; retire and retain first,
      because they remove work.
    - **Wave order:** a low-risk pilot wave proves the landing zone, network, and runbooks; groups
      that depend on each other move together; the warehouse system avoids sale periods.
    - **Cutover for the critical system:** replicate continuously, rehearse twice on a copy, freeze
      writes, drain replication, validate with counts and checksums, switch DNS, and keep the old
      system ready until the rollback point.
    - **The rollback point** is written in the runbook beforehand: once new writes land in the
      cloud, going back needs reverse replication or is accepted as no longer possible.
    - **Most often forgotten:** hidden dependencies: batch file drops, hard-coded IP addresses,
      licence servers, and floor devices that call the old host directly.
- **Common mistakes.**
    - Rehosting everything and calling the programme done, with the old costs simply relocated.
    - Waves by department rather than by dependency, which breaks integrations mid-programme.
    - No rehearsal, so the 2-hour window turns out to be 5 hours on the night.
- **Self-check.**
    1. At what minute of the cutover does rollback stop being cheap, and what tells you?
    2. Which three applications move first, and what does each teach the programme?
- **Read first.** [As-Is and To-Be architecture, gap analysis, and build vs buy](../architecture-fundamentals/as-is-and-to-be-architecture-gap-analysis-and-build-vs-buy.md);
  [Hybrid connectivity and VPNs](../networking/hybrid-connectivity-and-vpns.md);
  [Legacy modernization and migration](../enterprise-architecture/legacy-modernization-and-migration.md).
- **Status.** Guided exercise (this page). The 120-application portfolio is classified in the
  [legacy modernization](../enterprise-architecture/legacy-modernization-and-migration.md) worked
  example; the warehouse cutover is worked end to end in
  [Case study 09](../end-to-end-case-studies/cs-09-hybrid-migration-with-private-connectivity.md);
  [case study 02](../end-to-end-case-studies/cs-02-monolith-to-modular-monolith-and-microservices.md)
  shows modernizing an application rather than moving it.

### Monitoring platform

- **Brief.** Design the metrics, logs, and traces platform all AtlasMart teams use: collection, storage,
  dashboards, alerting, and cost control, with each team owning its own alerts.
- **Scale to assume.** 1,500 instances (from the configuration-service brief) × 500 active series each =
  750,000 active series; a 30 s scrape interval gives 750,000 ÷ 30 = 25,000 samples per second
  (assumptions).
- **Decisions that dominate.** (1) Cardinality control: which labels are allowed and who pays for a new
  one. (2) Build versus buy for storage and query. (3) Alert routing and ownership: symptoms on SLOs versus
  causes on resources.
- **Worked numbers.** 25,000 samples/s × 86,400 = 2.16 billion samples a day; at the 1-2 bytes per
  sample that the [Prometheus storage documentation](https://prometheus.io/docs/prometheus/latest/storage/)
  gives, that is about 2.2 to 4.3 GB a day, so storage is not the hard part. Cardinality is: one
  latency histogram with 12 buckets, labelled by 50 endpoints and 3 status classes (assumptions), is
  12 × 50 × 3 = 1,800 series per instance; × 1,500 instances = 2,700,000 series, 3.6 times the
  platform's entire 750,000.
- **A strong answer.**
    - **OpenTelemetry for instrumentation and collection,** so the backend can change without
      re-instrumenting; metrics in a Prometheus-compatible store, logs and traces in their own stores,
      linked by trace ids and exemplars.
    - **Cardinality budgets per team:** label allowlists enforced in the collector, no unbounded
      labels (customer, order, or request ids), and each team's series count on its cost dashboard.
    - **Build versus buy** on operating capacity: at 750,000 series either is viable, so the effort
      of running storage and data-residency terms decide.
    - **Alert on symptoms:** page on SLO burn rates; resource causes become tickets or dashboards;
      every alert has an owning team and a runbook, routed from service-ownership metadata.
    - **Most often forgotten:** monitoring the monitoring, a small independent watchdog that pages
      when the main platform stops ingesting or evaluating alerts.
- **Common mistakes.**
    - Customer or order ids as metric labels.
    - Paging on CPU above a threshold instead of on what users experience.
    - A central team owning every alert, so the page reaches nobody who can fix the service.
- **Self-check.**
    1. A team adds a label with 10,000 values: when is it noticed, by whom, and what happens next?
    2. With the metrics backend down, how does anyone learn that checkout is failing?
- **Read first.** [SLAs, SLOs, SLIs, error budgets, and recovery objectives](../architecture-fundamentals/slas-slos-slis-error-budgets-and-recovery-objectives.md);
  [Cloud-native ecosystem tools](../containers-and-kubernetes/cloud-native-ecosystem-tools.md)
  (OpenTelemetry, Prometheus, Grafana);
  [Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md);
  [Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md).
- **Status.** Guided exercise (this page); full write-up not planned. The
  [monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md)
  page works AtlasMart Order Tracking's symptom-based alert set; the logging side is
  [case study 07](../end-to-end-case-studies/cs-07-centralized-logging-and-security-monitoring.md).

### Payment platform

- **Brief.** Design AtlasMart's payment platform: authorization at checkout, capture at dispatch, refunds,
  and reconciliation with the payment service provider, with card data kept out of AtlasMart's systems.
- **Scale to assume.** 60,000 orders a day, so 60,000 ÷ 86,400 ≈ 0.7 payments per second on average;
  design peak 30 per second on sale days (assumption); every payment charged at most once even when
  requests are retried.
- **Decisions that dominate.** (1) Tokenization and hosted payment pages to narrow PCI DSS scope. (2)
  Idempotency keys and the payment state machine (authorized, captured, refunded, failed). (3)
  Reconciliation: how mismatches between AtlasMart's ledger and the provider's settlement file are found and
  resolved.
- **Worked numbers.** 60,000 payments × 2 provider calls (authorize at checkout, capture at dispatch)
  = 120,000 calls a day before refunds. The 30/s design peak is 30 ÷ 14 ≈ 2.1 times the e-commerce
  page's sale-day peak of 14 orders/s, which leaves room for retries. If 0.1% of settlement lines
  mismatch (assumption), reconciliation raises 60,000 × 0.1% = 60 items a day for people to work.
- **A strong answer.**
    - **Keep card data out:** a hosted payment page or provider-hosted fields tokenize the card in
      the browser; AtlasMart stores only the provider's token and payment id, narrowing PCI DSS scope
      (confirm the scope with a qualified assessor).
    - **Idempotency end to end:** one idempotency key per payment attempt, sent on every provider
      call; a retry returns the stored result instead of charging again.
    - **A payment state machine** (created, authorized, captured, refunded, failed, voided) with
      transitions enforced in the database and stored as events; an outcome unknown after a timeout
      is resolved by querying the provider, never by charging again.
    - **Capture at dispatch** as a step of the order saga, with expiring authorizations re-authorized
      or cancelled for orders that wait too long.
    - **Reconciliation:** a daily job matches the ledger to the provider's settlement file by payment
      id and amount, books fees, and queues mismatches for finance with an age limit.
    - **Most often forgotten:** provider webhooks (chargebacks, late results) must be verified,
      deduplicated, and applied through the same state machine.
- **Common mistakes.**
    - A new idempotency key on each retry, which defeats it.
    - Card numbers in logs because the card form posts to AtlasMart's own servers.
    - Treating a provider timeout as a failure and letting the customer pay again.
- **Self-check.**
    1. Capture times out for 200 orders: what state is each in, and how does each reach a final one?
    2. The settlement total differs from the ledger: what is the first query you run?
- **Read first.** [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md);
  [Lab 04: idempotency](../labs/lab-04-idempotency-and-duplicates.md);
  [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md);
  [Case study 05: payment and order workflow](../end-to-end-case-studies/cs-05-payment-and-order-saga-with-idempotency.md);
  [Banking and finance](../industry-architectures/banking-and-finance.md#reconciliation)
  (ledgers and reconciliation); [E-commerce architecture](../industry-architectures/e-commerce.md)
  (orchestrated checkout).
- **Status.** Guided exercise (this page). Worked end to end for a different company in
  [Case study 05](../end-to-end-case-studies/cs-05-payment-and-order-saga-with-idempotency.md).

### Secure CI/CD

- **Brief.** Design the build and release pipeline for all AtlasMart services so that what runs in
  production is provably what was reviewed and built, with no long-lived deployment credentials.
- **Scale to assume.** Nine teams; 200 builds a day; deployments to three environments; a target of SLSA
  Build Level 3 for production services (assumptions).
- **Decisions that dominate.** (1) Build isolation and provenance: hosted, ephemeral builders and signed
  attestations. (2) Deployment identity: short-lived federated credentials instead of stored keys, scoped
  per environment. (3) Promotion and policy: the same artifact digest promoted through environments, and
  admission checks that refuse anything else.
- **Worked numbers.** 200 builds a day across nine teams is about 200 ÷ 9 ≈ 22 per team. If every
  build produces a provenance attestation and an SBOM, that is 200 × 2 = 400 signed attestations a
  day to store and verify. Promoting each digest through three environments means up to 200 × 3 =
  600 deployments a day, each needing a credential; with credentials valid for 1 hour (assumption),
  none outlives the job that used it.
- **A strong answer.**
    - **Hosted, ephemeral builders** for production builds, a fresh environment per job, with
      provenance generated and signed by the build platform using keys no build step can reach: the
      core of SLSA Build L3 ([SLSA v1.2](https://slsa.dev/spec/v1.2/), checked 2026-12-17).
    - **Federated deployment identity:** the pipeline exchanges its OIDC token for a cloud role
      scoped to one environment and service; no stored cloud keys anywhere.
    - **Build once, promote the digest** from dev to staging to prod; admission policy in each
      cluster verifies signature, provenance, and source repository, and rejects anything else.
    - **Protect the pipeline:** workflow files under code owners, third-party steps pinned by commit
      hash, least-privilege pipeline tokens, no production secrets for branch builds.
    - **Most often forgotten:** the emergency path. A hotfix still needs a fast, signed, recorded
      route, or teams build an unsigned side door.
- **Common mistakes.**
    - Rebuilding the image per environment, so production runs something never tested.
    - A signing key stored as a CI secret that any step can read.
    - Admission checks that a signature exists but not who signed it or from which repository.
- **Self-check.**
    1. A CI token leaks: what can an attacker deploy, where, and for how long?
    2. How does a cluster prove a running pod came from a reviewed commit?
- **Read first.** [Infrastructure and supply-chain security](../security-architecture/infrastructure-and-supply-chain-security.md);
  [Containers and images](../containers-and-kubernetes/containers-and-images.md);
  [Lab 15](../labs/lab-15-infrastructure-module-and-static-checks.md);
  [CI/CD pipeline design and deployment strategies](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md);
  [DevSecOps and secure delivery](../devops-and-platform-engineering/devsecops-and-secure-delivery.md).
- **Status.** Guided exercise (this page). The route to Build L3 is worked for AtlasMart in
  [DevSecOps and secure delivery](../devops-and-platform-engineering/devsecops-and-secure-delivery.md);
  [case study 11](../end-to-end-case-studies/cs-11-enterprise-kubernetes-platform-with-gitops.md)
  shows signed images and admission policy on a GitOps platform.

### Zero-trust enterprise

- **Brief.** An engineering consultancy, Pellora Engineering, has hybrid work, contractors on unmanaged
  devices, and a VPN that gives everyone the whole network. Design access to its applications and files that
  checks user, device, and context on every request.
- **Scale to assume.** See the full exercise.
- **Decisions that dominate.** (1) Where policy is decided and enforced (identity-aware proxy, application,
  or both). (2) Device trust for managed and unmanaged devices. (3) The migration path off the VPN, and what
  stays on it longest.
- **Read first.** [Security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md);
  [Network security architecture](../security-architecture/network-security-architecture.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Case study 15](../end-to-end-case-studies/cs-15-zero-trust-application-architecture.md);
  [Cyber resilience](../emerging-architectures/cyber-resilience.md) (containing an intruder who
  is already inside).
- **Status.** Full exercise: [Design a zero-trust enterprise](zero-trust-enterprise.md).

## How to grade your answer

Score your design on each dimension, for guided and full exercises alike. "Strong" on every row is
rare; aim to know which rows are weak and why.

| Dimension | Weak | Adequate | Strong |
|---|---|---|---|
| Requirements and numbers | Starts drawing; names no tenants of the platform | Restates the brief's scale and derives rates, storage, or counts | Finds the number that dominates (log bytes, series, rotations, tenant skew, cutover time) and lets it drive the choices |
| Data and structure model | Boxes without ownership | Accounts, namespaces, tenants, or states named with owners | Owners, boundaries, and lifecycles stated (who creates, changes, and retires each account, identity, secret, or tenant) |
| Scaling | "It scales horizontally" | Sizes the platform for today's teams and peak | Sizes for growth and skew, with quotas so one team or tenant cannot consume the shared capacity |
| Failure handling | Assumes the platform is always up | Names the main failures and a fallback | States what each consumer experiences when the platform itself fails, and how that was tested |
| Security | Security as a separate box | Least privilege and encryption stated | Preventive guardrails, short-lived credentials, tamper-evident evidence, and a recorded exception process |
| Cost | Not mentioned | A monthly total | Cost per driver and per team or tenant, and the guardrail that stops it growing unseen |
| Trade-offs | One option presented as the answer | Names the rejected alternative | Names the paved road and the escape hatch, why the alternative lost, and what would reverse the choice |

## How the exercises map to the curriculum

**Figure 1 — Which domains each platform exercise practises.** Each arrow points from an exercise to a
domain whose ideas it exercises most heavily.

```mermaid
flowchart LR
    subgraph EX["Cloud and enterprise platform exercises"]
        LZ["Landing zone"]
        LG["Cross-account logging"]
        DR["Multi-region DR"]
        HN["Hybrid network"]
        K8["Enterprise Kubernetes"]
        MT["Multi-tenant SaaS"]
        ID["Enterprise identity"]
        SE["Secrets platform"]
        MG["Cloud migration"]
        MO["Monitoring platform"]
        PA["Payment platform"]
        CI["Secure CI/CD"]
        ZT["Zero-trust enterprise"]
    end
    subgraph DOM["Curriculum domains"]
        D09["D09 Networking"]
        D10["D10 Cloud"]
        D11["D11 Kubernetes"]
        D12["D12 Security"]
        D13["D13 Reliability and DR"]
        D15["D15 Observability"]
        D16["D16 DevOps"]
        D18["D18 Enterprise and migration"]
    end
    LZ --> D10
    LZ --> D12
    LG --> D12
    LG --> D15
    DR --> D13
    HN --> D09
    K8 --> D11
    K8 --> D12
    MT --> D10
    MT --> D12
    ID --> D12
    SE --> D12
    MG --> D18
    MG --> D09
    MO --> D15
    PA --> D12
    PA --> D13
    CI --> D16
    CI --> D12
    ZT --> D12
    ZT --> D09
```

How to read it: security (D12) receives arrows from almost every exercise, which is the point of this
group: on a platform, security is not a separate box but a property of accounts, networks, identities, and
pipelines.

| Exercise | Main domains | Secondary domains |
|---|---|---|
| Multi-account landing zone | D10 Cloud, D12 Security | D09 Networking, D17 FinOps |
| Centralized cross-account logging | D12 Security, D15 Observability | D10 Cloud, D17 FinOps (storage cost) |
| Multi-region disaster recovery | D13 Reliability and DR | D04 Distributed systems, D17 FinOps |
| Hybrid cloud network | D09 Networking | D18 Hybrid cloud |
| Secure enterprise Kubernetes | D11 Kubernetes, D12 Security | D16 Platform engineering |
| Multi-tenant SaaS | D10 Cloud, D12 Security | D06 Databases, D17 FinOps |
| Enterprise identity | D12 Security | D18 Enterprise architecture |
| Secrets platform | D12 Security | D11 Kubernetes, D16 DevOps |
| Cloud migration | D18 Enterprise and migration, D09 Networking | D06 Databases, D13 Reliability |
| Monitoring platform | D15 Observability | D17 FinOps (cardinality cost) |
| Payment platform | D12 Security, D13 Reliability | D04 Distributed systems, D05 Integration |
| Secure CI/CD | D16 DevOps, D12 Security | D11 Kubernetes |
| Zero-trust enterprise | D12 Security, D09 Networking | D18 Enterprise architecture |

## Review notes

- Canonical page for D29-T04, status Draft (moved from Outline on 2026-12-17): every inventory item
  has a brief, a stated scale, three dominating decisions, reading, and a status. Full exercises exist
  for the multi-account landing zone, multi-region disaster recovery, and the zero-trust enterprise;
  the other ten are guided exercises on this page.
- Draft changes: worked numbers, a strong answer, common mistakes, and a self-check added to the ten
  guided exercises; a grading rubric added; the DR status line now links its full exercise; status
  lines link case studies 02, 03, 05, 07, 08, 09, 11, and the topic pages that work the same AtlasMart
  problem; every "planned:" reading item replaced with the page that now exists; the cyber
  resilience page linked from logging, DR, and zero trust. Every brief and every number from the
  Outline is unchanged.
- New assumptions in the Draft additions: a 24-hour
  rotation overlap and 3 replicas per workload (secrets); a 12-bucket histogram over 50 endpoints
  and 3 status classes (monitoring); a 0.1% settlement mismatch rate (payments); 1-hour deployment
  credentials (CI/CD). Reused, not new: 11 accounts per worker and 160 unautomated leaver accounts
  a week (enterprise applications page, BO-9), 3.5 vCPU allocatable per node and 21 vCPU (compute sizing
  page), 4.9 Mbit/s floor traffic, 1.2 TB database, 6.7 h and 26.7 h copies (case study 09), 14
  orders/s sale-day peak (e-commerce page), 1,500 instances (configuration-service brief).
  Reviewer: recheck 3.5 MB/s, 10.3 GB, 8%; 65,536; 63 vCPU, 64%; 2%, 0.03%, 66×; 38,500; 9 reads/s;
  2-3 months per wave, 3.4×; 2.16 billion, 2.2-4.3 GB, 1,800 and 2,700,000 series, 3.6×; 120,000
  calls, 2.1×, 60 items; 22 builds, 400 attestations, 600 deployments.
- Checked 2026-12-17: SLSA v1.2 is the current specification and defines Build L3 (Hardened builds),
  <https://slsa.dev/spec/v1.2/>; the Prometheus storage documentation gives an average of 1-2 bytes
  per sample, <https://prometheus.io/docs/prometheus/latest/storage/>. PCI DSS scope is stated at
  principle level only; confirm with a qualified assessor.
- Collection pages have no knowledge check and no references table by design; sources live on the full
  exercise pages and the topic pages they link.
- The master prompt names the first item "AWS multi-account landing zone"; the brief is vendor-neutral and
  the full exercise uses AWS services in its reference solution.
- New assumptions introduced in the briefs: 300 GB of logs per day and a 30-day hot window (logging); 40
  services in three recovery tiers with tier 2 at RPO 1 h / RTO 4 h and tier 3 at 24 h (DR); 2,000 tenants
  with the top 1% producing 40% of load (SaaS); 3,000 employees, 500 contractors, 120 SaaS apps, 40 joiners
  and 40 leavers a week, 1-hour revocation (identity); 60 services and 5 secrets each with 90-day rotation
  (secrets); 120 applications in waves of 10 to 15 and a 2-hour cutover window (migration); 500 active
  series per instance and a 30 s scrape interval (monitoring); a 30 per second payment design peak
  (payments); 200 builds a day and a SLSA Build Level 3 target (CI/CD). Other figures come from the address
  plan, the compute sizing page, NFR-7, and the configuration-service brief.
- Figure 1 uses two subgraphs in a `flowchart LR` like the other collection pages; check it renders legibly
  at phone width.
