---
title: "Case study 25: Production AI platform with governance, security, tenant isolation, and audit trails"
description: "Marrowind Group runs one AI platform for four business units with tenant isolation, risk-tiered use-case approval, runtime policy enforcement, regional data planes, tamper-evident audit, and cost allocation."
domain: "End-to-end case studies"
level: "Advanced"
status: Draft
estimated_time: "90-120 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D24-T04
  - D25-T03
  - D25-T04
  - D25-T02
prerequisites:
  - AI platform and LLMOps
  - AI safety and security
  - NIST AI RMF and OWASP GenAI guidance
  - Identity and access management
tags:
  - case-study
  - ai-governance
  - multi-tenancy
  - auditability
  - llmops
---

# Case study 25: Production AI platform with governance, security, tenant isolation, and audit trails

> A group with four business units has thirty AI pilots, four ways of calling models, and no answer
> to "which AI systems do we run, on whose data, approved by whom?". The goal is one platform that
> every unit can build on quickly, where one unit can never see another's data, where nothing reaches
> production without an approval that the platform itself enforces, and where an auditor can be shown,
> years later and with proof the record was not altered, what happened.

!!! abstract "Case facts"
    **Level:** Advanced (Level 3 throughout) · **Time:** 90-120 minutes · **Status:** Draft ·
    **Last verified:** 2026-12-05 · **NIST AI RMF:** 1.0 (January 2023), revision announced
    (checked 2026-12-05)

The case follows the [design method](../system-design-exercises/design-method.md) and applies
[AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md),
[AI safety and security](../ai-security-and-governance/ai-safety-and-security.md),
[NIST AI RMF and OWASP GenAI guidance](../ai-security-and-governance/nist-ai-rmf-and-owasp-genai-guidance.md),
[AI observability](../ai-security-and-governance/ai-observability.md),
[Identity and access management](../security-architecture/identity-and-access-management.md), and
[Platform engineering](../devops-and-platform-engineering/platform-engineering.md). Every number is a
labelled **Marrowind assumption** (M-n) or arithmetic from one; token rates and cost units are
illustrative, not prices.

## Business context and outcome

Marrowind Group (fictional, `marrowind.example`) is a multinational with four business units (BUs):
**Logistics** (freight and customs, EU), **Consumer Health** (over-the-counter health products and
a consumer helpline, EU and US), **Industrial Services** (equipment maintenance, US), and **Group
Functions** (HR, finance, legal, and procurement, EU). Each BU started AI pilots on its own: two
used a hosted LLM API directly with keys in application settings, one ran a managed cloud AI
platform in a US region although its users and data were in the EU, and HR built a policy assistant
over a document share that included salary bands. The Group Chief Risk Officer stopped new launches
until there was one way to build, approve, and audit AI.

Outcomes agreed with the Group CIO, the Chief Information Security Officer (CISO), the Group Data
Protection Officer (DPO), and the four BU heads:

- **O-1:** one AI platform that all BUs use for every production AI use case, with a new Tier 1 use
  case live in under two weeks.
- **O-2:** no BU's data, prompts, indexes, or logs are reachable by another BU's users or
  applications, except through a recorded, time-limited sharing grant.
- **O-3:** no model call happens for a use case that is not approved for its risk tier, and the
  platform, not a review meeting, enforces that.
- **O-4:** EU tenants' prompts, retrieved data, and logs are processed and stored only in the EU;
  US tenants' in the US.
- **O-5:** for any AI interaction, the group can show who, what, which versions, which policy
  decision, and at what cost, with evidence the record has not been altered.
- **O-6:** every unit of model spend is allocated to a BU and a use case.

## Stakeholders and users

| Stakeholder | What they need | Role in decisions |
|---|---|---|
| BU product teams (about 20 teams) | Fast, self-service building blocks; predictable quotas | Build and own use cases, prompts, corpora, golden sets |
| Employees (28,000, M-1) | Useful assistants that respect their access | Users |
| Consumer Health helpline customers | Accurate, safe answers; their health data protected | Affected people (Tier 3 use cases) |
| AI risk committee (risk, legal, DPO, CISO, BU representatives) | Risk tiers applied consistently; evidence | **Approves Tier 3 use cases; owns AI policy** |
| CISO and security operations | Isolation, detection, incident response, audit | **Veto on platform go-live** |
| Group DPO | Residency, minimization, retention, data-subject requests | Constraint owner (C-2, C-3) |
| Internal audit | Tamper-evident records, retained 7 years | Consumer of evidence |
| AI platform team (14 engineers, M-10) | A platform small enough to run | Build and operate |
| Group CIO | One platform, allocated cost | **Decision maker for architecture** |

## Functional requirements

1. **FR-1** Each BU-region pair is a **tenant** with its own namespaces, prompt and agent namespaces,
   vector indexes, encryption keys, quotas, budgets, and log partitions.
2. **FR-2** A use case is registered with owner, tenant, purpose, data classes, affected people,
   models, tools, and risk tier, and moves through an approval workflow before production.
3. **FR-3** The AI gateway refuses any model call that does not carry an **active approval id**
   matching the caller's tenant, the requested model, and the data class.
4. **FR-4** Retrieval returns only documents from the caller's tenant indexes that the end user may
   read; cross-tenant reads require a registered sharing grant with an expiry.
5. **FR-5** Every model call, retrieval, tool call, policy decision, approval, and release produces
   an audit record.
6. **FR-6** Security operations and the AI risk committee can disable a use case, a model, a tool, or
   a whole tenant's AI traffic from one control (**kill switch**).
7. **FR-7** Token use and cost are reported daily per tenant, use case, and model.
8. **FR-8** Every release of a use case (prompt, retrieval, tools, model pin) passes the use case's
   evaluation gate, as on [AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md#ai-cicd-changes-as-releases).

## Non-functional requirements (measurable targets)

| ID | Attribute | Target | How measured |
|---|---|---|---|
| NFR-1 | Cross-tenant exposure | **0** results or log entries from another tenant without a grant | Canary documents with unique phrases in each tenant's indexes, probed from every other tenant every 15 minutes |
| NFR-2 | Residency | **0** EU-tenant requests processed or stored outside the EU | Gateway route config check on every release; provider deployment types reviewed; egress logs by destination |
| NFR-3 | Approval enforcement | **0** model calls without an active approval id | Gateway counters by decision; daily reconciliation of calls against the use-case registry |
| NFR-4 | Audit completeness and integrity | 100% of calls audited ≤ 60 s; hash chain verified daily with 0 breaks | Gateway counts vs audit counts hourly; independent verifier job |
| NFR-5 | Kill switch | Effective in ≤ 5 minutes everywhere | Monthly drill: time from switch to first refused call per region |
| NFR-6 | Latency added by platform | p95 ≤ 50 ms (gateway, policy, audit enqueue) | Trace spans per stage |
| NFR-7 | Availability | 99.9% monthly per regional data plane | Synthetic calls per tenant every minute |
| NFR-8 | Cost attribution | 100% of tokens attributed to tenant and use case | Unattributed-token counter, expected 0 |
| NFR-9 | AI incident containment | Sev-1 contained (switch or rollback) ≤ 30 minutes | Incident timeline records |

NFR-1, NFR-2, and NFR-3 are zero targets, so each is tested continuously rather than reviewed once.

## Workload assumptions and capacity estimates

| # | Marrowind assumption | Value |
|---|---|---|
| M-1 | Employees: Logistics / Consumer Health / Industrial / Group Functions | 9,000 / 6,000 / 8,000 / 5,000 = 28,000 |
| M-2 | Approved use cases in year 1 (Tier 1 / 2 / 3) | 12 / 9 / 3 = 24 |
| M-3 | Model calls a day and average tokens in / out per call | Logistics 120,000 at 2,000 / 300; Health 60,000 at 3,000 / 400; Industrial 80,000 at 2,500 / 300; Group 40,000 at 4,000 / 500 |
| M-4 | Consumer Health split EU / US | 50% / 50% |
| M-5 | Busiest hour share of daily calls; design headroom | 12%; 3× |
| M-6 | Audit records per model call (call, policy decision, retrieval or tool); size | 3; 1.5 KB |
| M-7 | Retention: audit metadata / masked bodies / metrics | 7 years (group policy) / 30 days / 13 months |
| M-8 | Bytes per token for stored bodies | 4 |
| M-9 | Days per month | 30 |
| M-10 | Platform team | 14 engineers |

- **Calls:** 120,000 + 60,000 + 80,000 + 40,000 = **300,000 a day**; busiest hour 12% = 36,000 =
  **10 calls/s**; design **30 calls/s**.
- **Tokens a day:** input 240M + 180M + 200M + 160M = **780M**; output 36M + 24M + 24M + 20M =
  **104M**.
- **By region (M-4):** EU calls 120,000 + 30,000 + 40,000 = 190,000, with 490M input and 68M output
  tokens; US 30,000 + 80,000 = 110,000, with 290M input and 36M output tokens.
- **Peak input tokens per minute:** EU 0.12 × 490M ÷ 60 ≈ **0.98M**; US ≈ **0.58M**. This, not
  calls per second, sizes the provider quotas each region needs.
- **Audit:** 300,000 × 3 × 1.5 KB = **1.35 GB a day**, about 493 GB a year, about **3.4 TB** over 7
  years.
- **Bodies:** 884M tokens × 4 bytes ≈ 3.5 GB a day; 30 days ≈ **106 GB** rolling, per-tenant
  encrypted.

## Constraints and assumptions

- **C-1** One group identity provider (IdP) with a BU attribute and group claims for every employee;
  workload identity for every application (Marrowind assumption).
- **C-2** EU personal data, including prompts and logs, stays in the EU; US data in the US (group
  data policy, owned by the DPO).
- **C-3** Consumer Health data about consumers' health is **special-category data** under group
  policy: dedicated storage, keys, and compute, and never used outside Consumer Health.
- **C-4** Model providers must be contracted with no training on Marrowind data and with processing
  locations Marrowind selects; procurement verifies terms per provider deployment.
- **C-5** Legal obligations differ by country and change; the AI risk committee takes classification
  advice from counsel. The platform implements the group's tiers, not a reading of any law.
- **C-6** Nine months to move all production AI onto the platform; existing Kubernetes platform and
  GitOps from the group's infrastructure team.

## Architecture options considered

| Option | Summary | Strengths | Weaknesses |
|---|---|---|---|
| A. Per-BU platforms | Each BU runs its own gateway, registries, vector stores, audit | Strong isolation by construction; BU autonomy | Five stacks (Health in two regions), five audit formats, no group view; duplicate cost and skills |
| B. One fully pooled platform | Shared everything; isolation only by tenant id in data | Cheapest; simplest operations | One filter bug exposes all BUs; cannot meet C-3 |
| C. Managed cloud AI platform, project per BU | Buy the platform; isolate by cloud project | Little to build | BUs on two clouds; residency options differ per feature; approvals, audit, and cost model still custom |
| D. Shared control plane, regional data planes, tenant isolation per resource, dedicated cells for special-category data (**chosen**) | Pooled by default, siloed where data requires | Group-wide policy, audit, and cost; isolation where it matters | Most design work; the gateway and policy service are critical shared paths |

## Chosen architecture and rationale

Option D. In one sentence: **decide once, centrally; enforce in every request path, in the region
where the data lives; and isolate each tenant per resource, with dedicated cells where the data is
special-category.**

**Figure 1 — System context (C4 level 1).** The platform sits between BU applications and model
providers, with governance and audit as first-class users.

```mermaid
flowchart TB
    EMP["Employees of four BUs<br/>via BU applications"]
    CUS["Helpline customers<br/>Consumer Health, Tier 3"]
    GOV["AI risk committee<br/>approvals, kill switch"]
    SOC["Security operations<br/>and internal audit"]
    PLAT["Marrowind AI platform<br/>ai.marrowind.example"]
    IDP["Group identity provider"]
    PROV["Model providers<br/>EU and US deployments"]
    SRC["BU systems of record<br/>documents, tickets, ERP"]
    EMP --> PLAT
    CUS --> PLAT
    GOV --> PLAT
    SOC --> PLAT
    PLAT --> IDP
    PLAT -->|"approved deployments only"| PROV
    PLAT -->|"retrieval and tools, as the user"| SRC
```

How to read it: model providers are outside the trust boundary and reached only through approved
deployments per region (C-4). Governance users act on the platform (approve, suspend, query), not
on applications.

**Figure 2 — Containers (C4 level 2).** A global control plane holds decisions and no customer
data; each region runs a data plane.

```mermaid
flowchart TB
    subgraph CP["Control plane, global, no customer data"]
        UCR[("Use-case registry<br/>and approvals")]
        REGS[("Model, prompt, agent,<br/>tool registries")]
        PAP["Policy admin<br/>policy as code"]
        EVS["Evaluation service<br/>and release pipeline"]
    end
    subgraph DPL["Regional data plane, EU and US"]
        GW["AI gateway<br/>PEP: approval, model, quota"]
        PDP["Policy decision point<br/>cached decisions"]
        RET["Retrieval service<br/>PEP: tenant, ACL"]
        RT["Agent runtime"]
        TG["Tool and MCP gateway<br/>PEP: scopes, approvals"]
        OG["Output guard<br/>masking, classification"]
        AUD[("Audit log<br/>hash-chained, per tenant")]
        BOD[("Body store<br/>30 days, tenant keys")]
    end
    CP ~~~ DPL
    GW --> PDP
    RET --> PDP
    TG --> PDP
    RT --> GW
    RT --> TG
    GW --> OG
    GW --> AUD
    GW --> BOD
    PAP -.->|"signed policy bundles"| PDP
    UCR -.->|"approval ids"| PDP
```

How to read it: the control plane publishes signed policy bundles and approval states to each
regional PDP; nothing flows the other way except aggregated metrics. Every enforcement point asks
the local PDP, so a request never leaves its region to be authorized.

**Figure 3 — Deployment.** Two regional data planes, a disaster-recovery region in each
jurisdiction, and dedicated cells for Consumer Health.

```mermaid
flowchart TB
    subgraph EU["EU region, managed Kubernetes"]
        EUS["Shared pool<br/>gateway, PDP, runtime, retrieval"]
        EUV[("Shared vector cluster<br/>index per tenant corpus")]
        EUH["Health EU cell<br/>own node pool, index cluster"]
    end
    subgraph US["US region, managed Kubernetes"]
        USS["Shared pool<br/>gateway, PDP, runtime, retrieval"]
        USV[("Shared vector cluster")]
        USH["Health US cell<br/>own node pool, index cluster"]
    end
    EUDR["Second EU region<br/>warm standby"]
    USDR["Second US region<br/>warm standby"]
    ANC[("Audit anchors<br/>security account, write-once")]
    EU ~~~ US
    EUS --> EUV
    USS --> USV
    EU -->|"replication within EU"| EUDR
    US -->|"replication within US"| USDR
    EUS -.->|"digests only"| ANC
    USS -.->|"digests only"| ANC
```

How to read it: failover never crosses a jurisdiction (C-2). The only cross-region flow is audit
digests (hashes, no personal data) to the anchor store in a separate security account.

### Tenant isolation, resource by resource

**Figure 4 — What is shared and what is per tenant.** One tenant (Logistics EU) and the dedicated
Consumer Health EU cell below the shared services.

```mermaid
flowchart TB
    subgraph SH["Shared, multi-tenant"]
        direction LR
        S1["AI gateway and PDP"]
        S2["Agent runtime pool"]
        S3["Vector cluster"]
        S4["Audit pipeline"]
    end
    subgraph LT["Tenant logistics-eu"]
        direction LR
        L1["Namespace and quota"]
        L2["Indexes, key K-log-eu"]
        L3["Prompt and agent namespace"]
        L4["Token budget, log partition"]
    end
    subgraph HT["Tenant health-eu, dedicated cell"]
        direction LR
        H1["Own node pool"]
        H2["Own index cluster, key K-hlt-eu"]
        H3["Own body store"]
        H4["Tier 3 policies only"]
    end
    S1 ~~~ S2 ~~~ S3 ~~~ S4
    L1 ~~~ L2 ~~~ L3 ~~~ L4
    H1 ~~~ H2 ~~~ H3 ~~~ H4
    SH ~~~ LT
    LT ~~~ HT
```

How to read it: the top band is pooled and protected by per-request policy; the middle band is
logically separate inside pooled services; the bottom band is physically separate because of C-3.

| Resource | Shared tenants (Logistics, Industrial, Group) | Consumer Health (EU and US) |
|---|---|---|
| Compute | Namespace per tenant and environment, quotas, default-deny network policy | Dedicated node pool with taints; no other tenant schedules there |
| Indexes | Index per corpus tagged with tenant id in the shared cluster; tenant-scoped service identity per index | Dedicated index cluster |
| Encryption | Key per tenant per region for indexes, bodies, prompt variables | Same, in a separate key ring administered by Health security |
| Prompts, agents | Registry namespaces; only the tenant's pipeline identity can move aliases | Same |
| Quotas, budgets | Per-tenant and per-use-case tokens per minute and monthly budget at the gateway | Same, plus a reserved share of provider quota |
| Logs, traces | Tenant attribute on every span; tenant-scoped queries; platform SRE sees metadata only | Separate body store; metadata in the shared audit pipeline |
| Identity | Tenant derived from the workload's registration (ADR-02) | Same |

The Kubernetes multi-tenancy documentation lists these control-plane and data-plane controls and
names noisy neighbours as a central challenge; here the worst noisy neighbour is a **shared provider
quota**, so 20% of each region's provider quota stays unallocated for bursts and per-tenant limits
sum to the remainder (OWASP LLM06:2026 Unbounded Consumption).

### Governance: risk tiers and the use-case approval workflow

| Tier | Typical use case | Required before approval | Runtime conditions |
|---|---|---|---|
| 1 Low | Drafting, summarizing internal non-confidential text, employees only | BU owner sign-off; 50-case golden set | Standard models; 12-month re-review |
| 2 Medium | RAG over confidential BU documents; read-only tools | + security and privacy review; 200-case golden set with must-pass cases | Masked bodies; quarterly metric review |
| 3 High | Customer-facing output, write actions, special-category data, or support for decisions about individuals | + AI risk committee; red-team exercise; human oversight design | Human approval for writes; 2% human review of outputs; 6-month re-review |
| Prohibited (group policy) | Decisions with legal or similarly significant effect on a person without human review; health data outside Consumer Health | Not approvable | Gateway has no route |

**Figure 5 — Use-case lifecycle.** The approval id exists only in the Approved and Active states,
and the gateway checks it on every call.

```mermaid
stateDiagram-v2
    [*] --> Proposed: owner registers use case
    Proposed --> Triaged: tier assigned
    Triaged --> Rejected: prohibited
    Triaged --> InReview: reviews by tier
    InReview --> Evaluated: golden set and red team evidence
    Evaluated --> Approved: approver signs with conditions
    Approved --> Active: first release passes gate
    Active --> Suspended: kill switch or incident
    Suspended --> Active: fix released and re-approved
    Active --> InReview: material change or re-review date
    Active --> Retired: owner retires
    Retired --> [*]
```

How to read it: a **material change** (new data class, new write tool, new model family, new
affected group) sends an active use case back to review; prompt edits within the approved scope
only need the release gate. Suspension is immediate and reversible.

### Governance mapped to the NIST AI RMF

The NIST AI RMF 1.0 (released January 26, 2023, checked 2026-12-05) organizes risk management
into four functions: **Govern**, **Map**, **Measure**, and **Manage**, with Govern cross-cutting.
The Generative AI Profile, NIST AI 600-1 (July 26, 2024), adds generative-AI-specific risks and
actions. On December 9, 2026 NIST published a draft successor for public comment, renamed the
Super Intelligence Risk Management Framework (SI RMF 2.0) (checked 2026-12-12). Until that draft
is final, the mapping below uses the 1.0 subcategories read on the AIRC core page; the detailed treatment is on
[NIST AI RMF and OWASP GenAI guidance](../ai-security-and-governance/nist-ai-rmf-and-owasp-genai-guidance.md).

| Function | Marrowind practice | Evidence the platform produces |
|---|---|---|
| Govern | AI policy, risk tiers, committee charter; use-case registry as the AI inventory (Govern 1.6); provider terms review (Govern 6.1) | Registry export; approval records with approver and conditions |
| Map | Intake records purpose, users, affected people, data classes, third-party models and tools (Map 4.1) | Intake form versions linked to the use case |
| Measure | Golden sets, red-team results, online human review, security testing (Measure 2.7); tracking new risks in production (Measure 3.1) | Evaluation runs by bundle digest; review samples; findings |
| Manage | Release gate decisions; kill switch and suspension (Manage 2.4); post-deployment monitoring and incident response (Manage 4.1, 4.3) | Release records, switch events, incident timelines |

### Policy enforcement points

| PEP | Enforces | Fails |
|---|---|---|
| AI gateway | Tenant from workload identity; active approval id; model allowlist by tier, data class, and region; quotas and budgets; kill switch; redaction of configured patterns | Closed |
| Retrieval service | Index belongs to caller's tenant (or a valid grant); document ACL pre-filter with the end user's groups | Closed |
| Tool and MCP gateway | Tool granted to the use case; per-tool scopes; human approval for writes ([Tools and actions](../agentic-ai/tools-and-actions.md)) | Closed |
| Output guard | Masking of personal-data patterns; classification of restricted content; citation check for Tier 2 and 3 | Closed for Tier 3, flag for Tier 1 |
| Release pipeline | Approval state and evaluation gate before an alias moves | Closed |
| Kubernetes admission | Namespace ownership, signed images, Health workloads only on Health nodes | Closed |

The PDP evaluates versioned policy bundles; every decision record carries the policy version, so an
auditor can replay why a call was allowed. Decisions are cached for at most 5 minutes; a switch
event invalidates caches.

## Request and data flow walkthrough

### Happy path: a Tier 2 customs assistant answer

**Figure 6 — A Logistics EU employee asks the customs assistant (use case UC-L07, Tier 2).**

```mermaid
sequenceDiagram
    participant U as Logistics employee
    participant A as Customs app
    participant G as AI gateway EU
    participant P as PDP EU
    participant R as Retrieval EU
    participant M as Provider EU deployment
    participant L as Audit log
    U->>A: question with SSO session
    A->>G: call with workload identity, UC-L07, user token
    G->>P: tenant logistics-eu, UC-L07, model, data class confidential
    P-->>G: allow, policy v42, approval AP-L07-3 active
    A->>R: retrieve as user, index customs-rules
    R->>P: index tenant matches, user groups
    P-->>R: allow with ACL filter
    R-->>A: 6 chunks with ids
    A->>G: prompt with chunks, prompt version customs-v5
    G->>M: request within tenant quota
    M-->>G: answer and token counts
    G->>G: output guard, masking, citation check
    G->>L: append records with prev hash
    G-->>A: answer with citations
    A-->>U: answer
```

How to read it: the application never names its tenant; the gateway reads it from the workload's
registration. Three audit records (model call, policy decisions, retrieval) share one trace id.
Bodies go to the EU body store under the Logistics key, masked; the audit log holds ids, hashes,
versions, and counts only.

### Failure path: an AI incident in a Group Functions assistant

A new batch of HR documents is ingested with the label `all-staff` instead of `hr-restricted`. The
HR policy assistant (UC-G03, Tier 2) starts quoting salary bands. This is sensitive information
disclosure (OWASP LLM02:2026) caused by data labelling, not by the model.

**Figure 7 — Detect, contain, scope, and recover.**

```mermaid
sequenceDiagram
    participant O as Output guard
    participant S as Security operations
    participant C as Incident commander
    participant G as AI gateway
    participant L as Audit log
    participant H as HR content owner
    O->>S: alert, compensation pattern in 4 answers in 10 minutes
    S->>C: Sev-2 opened, upgraded to Sev-1
    C->>G: kill switch UC-G03 in EU
    G-->>C: refusing UC-G03, 3 minutes after switch
    C->>L: answers citing ingest batch B-118 since ingestion
    L-->>C: 37 answers to 29 users, doc ids and trace ids
    C->>H: relabel batch B-118, check source labels
    H-->>C: labels fixed, index rebuilt beside old one
    C->>G: golden set plus new must-pass case passes, resume UC-G03
    Note over C,H: DPO assesses the 29 users, postmortem within 5 days
```

How to read it: containment is one control, not a deployment. Scoping is a query over audit
metadata (which answers cited which documents, for whom), possible because retrieval records chunk
ids. The fix is data, so the new must-pass case ("question about pay for another grade returns no
salary figures") keeps it from recurring. The 29 users and the answers they saw are known
precisely; the bodies needed for the DPO's assessment are retrieved from the 30-day body store
under break-glass approval.

### Failure path: a cross-tenant read attempt

A Logistics application's retrieval configuration is edited to point at `industrial-manuals`, an
Industrial Services index. The retrieval PEP compares the index's tenant tag with the caller's
tenant, finds no sharing grant, refuses, and records a policy denial; security operations receive a
cross-tenant alert. Even if that check were missing, the index is readable only by
Industrial's service identity, so the query fails at the vector cluster: two independent layers,
as on [case study 16](cs-16-enterprise-document-rag-with-access-control.md).

## Data model and storage decisions

| Store | Contents | Retention and protection |
|---|---|---|
| Use-case registry | Use case, tenant, tier, data classes, approvals (approver, conditions, expiry), linked evidence | Life of use case + 7 years; control plane database, replicated |
| Registries | Model pins, prompt versions, agents, tool manifests, bundle digests | Versions kept for 7 years; immutable once released |
| Audit log | Per record: time, region, tenant, use case, approval id, user and workload ids, model and version, prompt and bundle digest, retrieved chunk ids, tool calls and approval ids, policy decision and version, token counts, cost units, outcome, trace id, previous-record hash | 7 years (M-7); per-region write-once storage; anchored digests |
| Body store | Masked prompts and responses | 30 days, encrypted with tenant key; break-glass access only, audited |
| Metrics | Tokens, latency, errors, quality by tenant and use case | 13 months |

**Tamper evidence.** Each tenant's audit stream is a **hash chain**: every record includes the hash
of the previous one. Every 10 minutes the collector computes a Merkle tree root over the batch, the
structure Certificate Transparency (RFC 9162) uses for append-only logs, and writes the root to a
write-once bucket in a security-owned account that platform administrators cannot write to (a **log
anchor**). A daily verifier recomputes chains and roots; any mismatch is a Sev-1. Deleting or
editing a record breaks verification from that point; the anchor proves when.

**Personal data in audit.** User ids are pseudonymous identifiers resolved through the IdP;
bodies never enter the audit log. Deleting a person's bodies is done by expiry or by
per-tenant key rotation and re-encryption of the remaining records.

## API and integration contracts

- **Gateway call:** one internal schema for chat and embeddings, adapted per provider, with
  required headers for use-case id and end-user token; the tenant is never a parameter.
- **Approval API:** `POST /use-cases`, `POST /use-cases/{id}/reviews`, `POST /use-cases/{id}/approve`
  (approver identity from SSO, conditions as structured fields); `POST /switches` with scope
  (use case, model, tool, tenant), reason, and expiry.
- **Sharing grants:** `POST /grants` naming source tenant, index, target tenant, use case, purpose,
  and expiry; both BU owners approve; the PDP enforces.
- **Audit query:** read-only API for security operations and internal audit, scoped by role; every
  query is itself audited.
- **Events:** `usecase.approved`, `usecase.suspended`, `release.promoted`, `switch.activated` on the
  group event bus for BU tooling.
- **Telemetry:** OpenTelemetry spans following the GenAI semantic conventions (Development status,
  checked 2026-12-05) such as `chat`, `execute_tool`, and `invoke_agent`, with `gen_ai.request.model`,
  `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, and `gen_ai.prompt.version`, plus
  Marrowind attributes for tenant, use case, and approval id.

## Security and trust boundaries

- **Identity per tenant.** Users authenticate with the group IdP; the BU attribute and groups map to
  tenant roles. Applications have workload identities registered to exactly one tenant and a list
  of use cases (ADR-02). Group Functions staff who serve all BUs use cross-tenant grants, never a
  super-tenant.
- **Authorization layers.** Gateway (which model, which use case), retrieval (which documents, as
  the user), tool gateway (which actions, as the user, with approvals). No layer trusts a tenant
  value supplied in a request body.
- **Keys and secrets.** Provider credentials live only in the gateway's secret store per region;
  tenant data keys per tenant per region; Health keys in a separate key ring.
- **Threats** (see [AI safety and security](../ai-security-and-governance/ai-safety-and-security.md)):
  prompt injection through retrieved documents (LLM01) is bounded by per-user retrieval and tool
  approvals; sensitive disclosure (LLM02) by labels, output guard, and tenant keys; supply chain
  (LLM04) by registered, reviewed providers and signed images; unbounded consumption (LLM06) by
  quotas and budgets. Threats are tracked against MITRE ATLAS techniques in the threat model.
- **Platform administrators** can change services but not policy bundles (signed by the policy
  pipeline), not approvals (committee identities), and not anchors (security account).

## Reliability, failover, and disaster recovery

| Failure | Detection | Behaviour |
|---|---|---|
| Provider deployment down in a region | Error rate, breaker | Fallback to a second approved deployment in the same jurisdiction if the use case allows it; Tier 3 helpline degrades to human agents |
| PDP unavailable | Health checks | Cached decisions for up to 5 minutes, then fail closed |
| Audit pipeline unavailable | Enqueue errors | Gateway buffers 15 minutes locally, then refuses calls: unaudited AI is not allowed (NFR-4 over NFR-7) |
| Control plane unavailable | Health checks | Data planes keep last signed bundles; no new approvals or releases |
| Region loss | Provider status | Warm standby in the second region of the same jurisdiction (RTO 4 h, RPO 15 min for audit and registries, assumptions); indexes rebuilt from replicated document stores |

## Scaling and performance strategy

- 30 calls/s at design peak is modest; gateway replicas exist for availability.
- **Provider quota per region is the bottleneck:** about 0.98M input tokens a minute at EU peak.
  Per-tenant quotas sum to 80% of the regional quota; the rest absorbs bursts.
- **At 10×** (a group-wide assistant), quotas move to reserved capacity or self-hosted serving per
  [Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md),
  and the audit pipeline (about 13.5 GB a day) needs partitioned writers per tenant.

## Observability and operations

- **Dashboards per tenant:** calls, tokens, cost, latency, refusals by reason, quality scores, human
  review results. Platform SRE sees all tenants' metadata, no bodies.
- **Continuous zero-target tests:** cross-tenant canaries (NFR-1), residency route checks (NFR-2),
  call-versus-approval reconciliation (NFR-3), chain verification (NFR-4).

### Incident response for AI incidents

Incidents follow the group process ([Incident management and SRE practices](../observability-and-sre/incident-management-and-sre-practices.md)),
aligned with NIST SP 800-61 Rev. 3, which frames incident response within the CSF 2.0. AI-specific
playbooks:

| Incident type | Typical signal | Containment | Evidence |
|---|---|---|---|
| Sensitive disclosure | Output guard, user report, human review | Switch the use case; relabel; rebuild index | Answers citing affected chunk ids |
| Harmful or wrong output at scale | Quality score drop, complaints | Roll back bundle alias | Bundle digests before and after |
| Injection leading to tool use | Tool gateway anomalies, denied writes | Revoke tool grant for the use case | Tool calls and approvals by trace |
| Cost runaway | Budget burn rate | Quota cut for use case | Tokens by use case and caller |
| Cross-tenant exposure | Canary hit | Switch tenant's retrieval; Sev-1 | Policy decisions and versions |
| Provider incident or change | Provider notice, eval drift | Pin or fail over within jurisdiction | Model versions per call |

## Deployment and release strategy

- **Use-case releases** use the bundle pipeline from
  [AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md): gate on the use
  case's golden set (no metric down more than 2 points, zero must-pass failures), canary, alias
  rollback. The pipeline refuses to move an alias unless the use case is Approved or Active.
- **Policy releases** are code: each bundle ships with an allow/deny test matrix (tenant × use case ×
  model × data class) that must pass before signing; rollout EU first, then US.
- **Platform releases** canary per region, Health cells last.
- **Migration:** Tier 1 pilots first (weeks 1-8), then Tier 2, then the three Tier 3 use cases with
  red-team sign-off; the US-hosted EU pilot is moved before anything else (C-2).

## Cost model

Token cost per tenant at illustrative p_in = 0.5 CU and p_out = 2 CU per million tokens (M-3):

| Tenant | Input / output tokens a day | CU a day | CU a month (× 30) |
|---|---|---|---|
| Logistics | 240M / 36M | 120 + 72 = 192 | 5,760 |
| Consumer Health | 180M / 24M | 90 + 48 = 138 | 4,140 |
| Industrial Services | 200M / 24M | 100 + 48 = 148 | 4,440 |
| Group Functions | 160M / 20M | 80 + 40 = 120 | 3,600 |
| **Total** | 780M / 104M | **598** | **17,940** |

Infrastructure at 1 vCPU-hour = 1 CU (illustrative), 730 hours a month, sized as assumptions:
per regional shared pool 47 vCPU (gateway 6, PDP 3, agent runtime 8, retrieval and embedding 8,
vector cluster 12, audit pipeline 6, evaluation workers 4), two regions 94; control plane 10;
Health cells 10 vCPU each region, 20. Shared: 104 vCPU × 730 = **75,920 CU**; dedicated Health:
20 × 730 = **14,600 CU**; total **90,520 CU a month**.

**Allocation rule:** tokens and dedicated cells are charged directly; the shared pool is allocated
by each tenant's share of token cost (a proxy for use of gateway, runtime, and retrieval).

| Tenant | Token share | Shared allocation | Tokens | Dedicated | **Total CU a month** |
|---|---|---|---|---|---|
| Logistics | 192 ÷ 598 = 32.1% | 24,376 | 5,760 | 0 | **30,136** |
| Consumer Health | 23.1% | 17,520 | 4,140 | 14,600 | **36,260** |
| Industrial Services | 24.7% | 18,790 | 4,440 | 0 | **23,230** |
| Group Functions | 20.1% | 15,235 | 3,600 | 0 | **18,835** |
| **Total** | 100% | 75,920 (rounded) | 17,940 | 14,600 | **≈ 108,460** |

Evaluation adds about 24 use cases × 4 gate runs × 2 bundles × 1.86 CU ≈ **357 CU a month**
(assumption: AtlasMart-sized golden sets), charged to the use case. Audit storage (3.4 TB over 7
years) is priced with the provider's calculator. **What drives the number:** the two rates are not
calibrated against each other, so compare shapes, not totals. Consumer Health pays the most per
token because isolation is dedicated: 14,600 CU a month is the visible price of C-3. Under Option A
(per-BU platforms), five stacks of about 40 vCPU each (assumption) would be 200 × 730 = **146,000
CU a month** of infrastructure instead of 90,520, before counting five teams.

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Mislabelled documents disclose restricted content | Medium | High | Label checks at ingestion, output guard, must-pass cases, kill switch (Figure 7) |
| Shared gateway or PDP outage stops all BUs | Low | High | Multi-zone replicas, cached decisions, regional independence |
| Approval process too slow, BUs bypass the platform | Medium | High | Tier 1 in two weeks (O-1); egress controls block direct provider access |
| Provider changes processing location or terms | Low | High | Deployment types reviewed per release; contract terms (C-4); route checks (NFR-2) |
| Audit tampering by an insider | Low | High | Hash chains, external anchors, separate security account |
| Allocation rule disputed by BUs | Medium | Low | Rule published, reviewed yearly; raw metering available to each BU |
| Policy bundle error denies legitimate calls | Medium | Medium | Test matrix before signing; canary region; fast revert |

## Architecture Decision Records

### ADR-01: One group platform, pooled by default, dedicated cells for special-category data

- **Context.** O-1, O-5, O-6 need one platform; C-3 forbids pooling Health data.
- **Decision.** Shared gateway, PDP, runtime, and audit pipeline; per-tenant namespaces, indexes,
  keys, quotas, and log partitions; dedicated node pools, index clusters, and body stores for
  Consumer Health in each region.
- **Consequences.** One place for policy, audit, and cost; Health pays 14,600 CU a month for
  isolation; a new special-category tenant gets a cell from the same template.

### ADR-02: Tenant identity comes from the workload's registration, never the request

- **Context.** A tenant id in a header or body can be forged or misconfigured.
- **Decision.** Each workload identity is registered to one tenant and a list of use cases; the
  gateway, retrieval service, and tool gateway derive the tenant from it; cross-tenant access only
  through grants.
- **Consequences.** Shared applications across BUs need one registration per tenant; misrouting by
  configuration fails closed.

### ADR-03: Use-case approval is enforced at runtime by the gateway

- **Context.** Approval in a document is not enforcement (O-3).
- **Decision.** Every model call carries a use-case id; the PDP allows it only if the approval is
  active, unexpired, and matches tenant, model, data class, and region.
- **Consequences.** Pilots need a Tier 1 approval to call any model; suspension is instant; the
  registry becomes the AI inventory that Govern 1.6 asks for.

### ADR-04: Metadata-only, hash-chained audit with external anchors; bodies separate

- **Context.** O-5 needs tamper evidence for 7 years; storing bodies that long conflicts with
  minimization.
- **Decision.** Audit holds ids, digests, versions, decisions, and counts; bodies 30 days, masked,
  under tenant keys; chains anchored every 10 minutes in a security account.
- **Consequences.** Investigations after 30 days reconstruct answers from versions and chunk ids,
  not verbatim text; the audit store is small (3.4 TB over 7 years).

### ADR-05: Regional data planes, global control plane without customer data

- **Context.** C-2 residency; one set of policies and approvals.
- **Decision.** EU and US data planes with in-jurisdiction DR; control plane holds configuration and
  approvals only.
- **Consequences.** No cross-jurisdiction failover; EU outage beyond RTO degrades EU tenants.

## Alternative designs and why they were rejected

**Per-business-unit platforms (Option A)** are the serious alternative. They isolate by
construction and let each BU move at its own pace. They were rejected because they multiply
infrastructure (about 146,000 versus 90,520 CU a month under this case's assumptions), skills, and
audit formats, and leave the group without one inventory or one kill switch. Option A **wins when**
BUs are separately regulated or supervised with their own auditors, when a BU is likely to be sold
(a clean carve-out is easier), when BUs run on different clouds with no shared operations, or when
the group has no central platform team.

**A managed cloud AI platform with one project per BU (Option C)** wins when the group is on one
cloud, the provider's residency and isolation options fit every feature in use, and the group
accepts building approvals, audit, and allocation on top. It remains an option for individual
capabilities (managed model hosting is used inside Option D).

## Questions for the learner

1. Group Finance needs to read Logistics' customs-cost index for a quarterly report. Design the
   sharing grant, its approval, expiry, and audit, and say which PEP enforces it.
2. Consumer Health wants to use the shared vector cluster to save 4,000 CU a month. What evidence
   would the DPO need, and which ADR would change?
3. Recompute each tenant's monthly total if Logistics doubles its calls. How much does each other
   tenant's shared allocation change, and is that fair?
4. An auditor asks for the exact text an employee saw 14 months ago. What can you show, and what
   can you prove?
5. Map Figure 7's steps to the four NIST AI RMF functions and name what evidence each step leaves.

## Related topics

- **Before:** [AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md); [Identity and access management](../security-architecture/identity-and-access-management.md); [Data security and privacy](../security-architecture/data-security-and-privacy.md); [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md); [Platform engineering](../devops-and-platform-engineering/platform-engineering.md).
- **Alongside:** [AI safety and security](../ai-security-and-governance/ai-safety-and-security.md); [NIST AI RMF and OWASP GenAI guidance](../ai-security-and-governance/nist-ai-rmf-and-owasp-genai-guidance.md); [AI evaluation](../ai-security-and-governance/ai-evaluation.md); [AI observability](../ai-security-and-governance/ai-observability.md); [Case study 18: multi-model AI gateway](cs-18-multi-model-ai-gateway.md); [Case study 16: enterprise document RAG with access control](cs-16-enterprise-document-rag-with-access-control.md); [Case study 19: secure MCP server](cs-19-secure-mcp-server-for-enterprise-tools.md); [Case study 11: enterprise Kubernetes platform](cs-11-enterprise-kubernetes-platform-with-gitops.md); [Security operations](../security-architecture/security-operations.md).
- **Next:** [advanced AI architectures, agent identity and governance](../emerging-architectures/advanced-ai-architectures.md).

## References

| Source | Type | Checked |
|---|---|---|
| NIST, [AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework) (AI RMF 1.0, January 26, 2023; revision announced) and [AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/) | Standard (functions, subcategories) | 2026-12-05 |
| NIST, [AI 600-1: Generative Artificial Intelligence Profile](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) (July 26, 2024) | Standard | 2026-12-05 |
| NIST, [SP 800-61 Rev. 3: Incident Response Recommendations and Considerations for Cybersecurity Risk Management](https://csrc.nist.gov/pubs/sp/800/61/r3/final) (April 2025) | Standard | 2026-12-05 |
| OWASP Gen AI Security Project, [Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/): [LLM02:2026 Sensitive Information Disclosure](https://genai.owasp.org/llm2026/llm022026-sensitive-information-disclosure/), [LLM06:2026 Unbounded Consumption](https://genai.owasp.org/llm2026/llm062026-unbounded-consumption/) | Industry guidance | 2026-12-05 |
| MITRE, [ATLAS](https://atlas.mitre.org/) | Knowledge base (adversary techniques against AI systems) | 2026-12-05 |
| Kubernetes, [Multi-tenancy](https://kubernetes.io/docs/concepts/security/multi-tenancy/) | Official documentation | 2026-12-05 |
| IETF, [RFC 9162: Certificate Transparency Version 2.0](https://www.rfc-editor.org/rfc/rfc9162.html) | Standard (Merkle-tree append-only logs) | 2026-12-11 |
| OpenTelemetry, [GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai) (Development status) | Specification | 2026-12-05 |

## Review notes

- Template H2s in order, then Related topics, References, Review notes. Seven Mermaid figures:
  context, containers, deployment, tenant isolation, use-case lifecycle (state diagram), happy path,
  and an AI incident failure path; the cross-tenant failure path is in prose. Check Figures 2 to 4
  (stacked subgraphs) at phone width.
- NIST checked 2026-12-05: AI RMF landing page (released January 26, 2023; "being revised as part
  of the White House AI Action Plan"; re-checked 2026-12-12, when it announced the SI RMF 2.0 draft
  of December 9, 2026; AI 600-1 released July 26, 2024; no newer 600-1 revision
  listed); AIRC core page (four functions govern, map, measure, manage; Govern 1.6, Govern 6.1, Map
  4.1, Measure 2.7, Measure 3.1, Manage 2.4, Manage 4.1, Manage 4.3 wording paraphrased). SP 800-61
  Rev. 3 published April 2025, frames response within CSF 2.0. RFC 9162 title re-checked
  2026-12-11. OWASP 2026 numbering per batch conventions.
- All numbers are Marrowind assumptions M-1 to M-10 or inline (risk tiers, 2% Tier 3 review, 20%
  quota reserve, 5-minute cache, 10-minute anchoring, RTO 4 h and RPO 15 min, vCPU sizing, 40 vCPU
  per Option A stack). Recheck: 300,000 calls, 10 calls/s, 780M / 104M tokens, 598 CU a day, 17,940
  and 90,520 CU a month, allocations summing to about 108,460 (rounding), 357 CU evaluation, 1.35
  GB audit a day.
- No products or providers named. Links to batch pages (D24-T02, D24-T04, D25 pages, case study 18) resolve; the content validator checks them.
