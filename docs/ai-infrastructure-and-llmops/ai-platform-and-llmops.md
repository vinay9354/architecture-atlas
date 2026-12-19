---
title: AI platform and LLMOps
description: "The internal AI platform as a product: registries, model gateway, embedding and vector services, prompt management, agent runtime, evaluation, observability, policy, AI CI/CD, and tenancy."
domain: "AI infrastructure, model serving, and LLMOps/GenAIOps"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D24-T04
prerequisites:
  - MLOps
  - LLM architecture decisions
  - RAG platform components
  - Agent components and runtime
  - Platform engineering
tags:
  - ai-infrastructure-and-llmops
  - llmops
  - ai-platform
  - ai-cicd
  - multi-tenancy
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# AI platform and LLMOps

> Once a company has three or four generative AI applications, each with its own model credentials,
> prompt files, vector index, and log format, the hard problems stop being "how do we call a model"
> and become "which prompt is live, who approved it, what did it cost, and how do we undo it". An AI
> platform answers those questions once, for every team, and LLMOps is the discipline of shipping
> changes through it safely.

!!! abstract "Page facts"
    **Level:** Intermediate (the component map and MLOps versus LLMOps are Level 1; release bundles,
    eval gates, and quotas are Level 2; tenancy, build versus buy, and the operating model at
    AtlasMart's scale are Level 3) · **Status:** Draft · **Time:** 60-75 minutes ·
    **Last verified:** 2026-12-05

## Learning objectives

After this page you should be able to:

- Draw a reference architecture for an internal AI platform and say what each component owns:
  model and dataset registries, model gateway, embedding service, vector platform, prompt
  management, agent runtime and registry, evaluation service, observability, and policy.
- Explain what changes from MLOps to LLMOps and GenAIOps when the "model" is a prompt, a retrieval
  configuration, a set of tools, and a hosted model you do not train.
- Design an AI release pipeline in which a prompt or configuration change is a versioned release
  with an evaluation gate, a canary, and a one-step rollback.
- Choose isolation and tenancy controls, decide what to build, buy, or self-host, and describe how
  a platform team operates the result.

## Prerequisites

- [MLOps](../ai-ml-foundations/mlops.md) — pipelines, registries, experiment tracking, quality gates,
  and rollouts for trained models. This page builds on it and does not repeat it.
- [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md) — the model
  gateway, version pinning, and managed versus self-hosted models.
- [RAG platform components](../rag-and-vector-search/rag-platform-components.md) and
  [Agent components and runtime](../agentic-ai/agent-components-and-runtime.md) — the application-level
  pieces this platform consolidates.
- [Platform engineering](../devops-and-platform-engineering/platform-engineering.md) — platform as a
  product, golden paths, and soft versus hard multi-tenancy.

## The problem this solves

Generative AI features usually start as one team's project. The team picks a provider, keeps a
credential in its service, writes prompts into the code, builds a vector index, and logs whatever
it needs. The second and third teams do the same, differently. Within a year the organization has
several copies of the same plumbing and none of the controls it needs: no single list of which
models process which data, no budget per team, prompt changes that reach production without any
test, evaluation sets that live in a notebook, and an incident in which nobody can say which prompt
version produced a bad answer last Tuesday. An **AI platform** removes the duplication and puts
the controls in one place; **LLMOps** makes changes to prompts, retrieval, tools, and model versions
as traceable and reversible as changes to code.

## What it is

An **AI platform** is the set of shared services, paved paths, and rules through which an
organization's teams build, release, and run AI features. It is a specialization of an internal
developer platform: the CNCF Platforms White Paper describes platforms as curating foundational
capabilities for internal customers, including data scientists, and recommends treating them as
products with the thinnest layer that gives consistency. It is not one product; it is a composition
of capabilities that teams consume through APIs and templates.

Three overlapping names describe how changes move through it:

| Term | What is versioned, tested, and released | Typical failure it guards against |
|---|---|---|
| **MLOps** | Data, features, training code, trained model artifacts | A retrained model that is worse for one slice; training/serving skew; drift |
| **LLMOps** | Prompts, model choice and version pin, decoding parameters, retrieval configuration, guardrail rules | A prompt edit that breaks citations; a provider version change that alters behaviour |
| **GenAIOps** | LLMOps plus agents, tools, multimodal pipelines, and the policies around them | A tool description change that makes an agent call the wrong tool; runaway agent cost |

Kreuzberger and colleagues (2022) define MLOps through principles (automation, versioning,
reproducibility, continuous training, monitoring, collaboration) and components such as feature
stores, registries, and pipeline orchestration. LLMOps and GenAIOps keep the principles but change
the artifact: most organizations never train the large model, so the **release unit becomes a
configuration bundle** rather than weights. The terms are used loosely by vendors; this page uses
"LLMOps" for the discipline and "the platform" for the services.

## Mental model

The AI platform is a **hospital pharmacy**. Wards (product teams) do not buy drugs from suppliers
directly. The pharmacy holds an approved formulary (model allowlist), dispenses by prescription
(use-case approval), labels every dose with batch and expiry (versions and pins), records who
received what (audit and metering), charges the ward's budget (showback), and can recall a batch
from every ward at once (rollback and kill switch).

**Where the analogy breaks:** a drug's behaviour is fixed once approved. A hosted model can change
behind the same name, a prompt can be edited in seconds, and the "dose" is assembled per request
from retrieved documents and tool results that the pharmacy never saw. So the platform must
re-test continuously (evaluation on every change and on a schedule), record the whole assembled
request, not only the model name, and treat retrieved and tool content as untrusted input.

## Key terms

| Term | Meaning on this page |
|---|---|
| Model registry | Versioned store of models with lineage, evaluation results, approvals, and aliases (glossary term) |
| Dataset registry | Versioned store of training, evaluation, and golden datasets with owners and lineage |
| Model gateway | Internal service every model call passes through: authentication, routing, quotas, logging, failover (glossary term) |
| Prompt registry | Store of prompt templates with immutable versions and movable aliases such as `production` |
| Release bundle | The versioned set of everything that determines an AI feature's behaviour: model pin, prompt versions, retrieval config, tool manifest, guardrail policy |
| Evaluation gate | A pipeline step that blocks a release bundle unless it meets rules on a versioned evaluation set |
| Agent registry | Catalogue of deployed agents: owner, version, tools, limits, approval status |
| Experiment tracker | Store of runs with parameters, metrics, and artifacts, used to compare attempts |
| Soft / hard multi-tenancy | Tenants sharing infrastructure under namespace controls, versus separate clusters, nodes, or accounts (glossary term) |
| Showback | Reporting each team's allocated cost without moving money (glossary term) |
| Golden path | A supported, opinionated route for a common job (glossary term) |

## How it works

### The reference architecture

**Figure 1 — An internal AI platform.** Product teams consume shared services; the control plane
holds what must be decided once; the data plane carries requests.

```mermaid
flowchart TB
    subgraph APPS["Product teams"]
        A1["Support assistant"] ~~~ A2["Support agent"] ~~~ A3["Other AI features"]
    end
    subgraph DP["Data plane: request path"]
        GW["Model gateway<br/>auth, quotas, routing"]
        RT["Agent runtime<br/>loop, limits, state"]
        TG["Tool and MCP gateway<br/>scopes, approvals"]
        RS["Retrieval service<br/>filter, rank"]
        EMB["Embedding service"]
        VEC[("Vector platform<br/>index per corpus")]
    end
    subgraph CP["Control plane: decided once"]
        REG[("Registries: model,<br/>dataset, prompt, agent, tool")]
        EVS["Evaluation service<br/>golden sets, judges"]
        POL["Policy: allowlists,<br/>data classes, budgets"]
        OBS["Observability<br/>traces, metrics, cost"]
    end
    PROV["Hosted LLM APIs<br/>or self-hosted serving"]
    APPS ~~~ DP
    DP ~~~ CP
    A1 --> RS
    A2 --> RT
    RT --> GW
    RT --> TG
    RS --> VEC
    RS --> EMB
    EMB --> GW
    A1 --> GW
    GW --> PROV
    GW -.-> OBS
    GW -.-> POL
    RT -.-> REG
```

How to read it: every model call, including embeddings, leaves through the gateway; every tool call
through the tool gateway. Registries, policy, evaluation, and observability are read by the data
plane but changed only through the release pipeline. Teams own their prompts, corpora, and
agents; the platform owns the services and the rules.

| Component | Owns | Built on (link, not repeated) |
|---|---|---|
| Model registry | Approved model versions, provider pins, fine-tuned or self-hosted weights, model cards | [MLOps](../ai-ml-foundations/mlops.md#ml-pipelines-and-registries) |
| Dataset registry | Golden and evaluation sets, fine-tuning sets, their versions and owners | [MLOps](../ai-ml-foundations/mlops.md#experiment-tracking-versioning-and-reproducible-training) |
| Experiment tracker | Prompt and retrieval experiments with scores, not only training runs | MLOps |
| Model gateway | Authentication, model allowlist, quotas and budgets, redaction, routing, fallback, metering | [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md#the-model-gateway); [AI gateway exercise](../system-design-exercises/ai-gateway.md) |
| Embedding service | One API for embeddings with a pinned embedding model per index; re-embedding jobs | [Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md) |
| Vector platform | Index lifecycle, aliases, per-index access control, capacity | [RAG platform components](../rag-and-vector-search/rag-platform-components.md) |
| Prompt management | Prompt templates, immutable versions, aliases, reviews, variables | This page |
| Agent runtime and registry | The loop, limits, state; the catalogue of agents and their tool grants | [Agent components and runtime](../agentic-ai/agent-components-and-runtime.md) |
| Evaluation service | Running golden sets and judges, storing scores, enforcing gates | [AI evaluation](../ai-security-and-governance/ai-evaluation.md) |
| Observability | GenAI traces, token and cost metrics, quality signals | [AI observability](../ai-security-and-governance/ai-observability.md) |
| Policy | Which use case may use which model and data class, budgets, retention | [AI safety and security](../ai-security-and-governance/ai-safety-and-security.md) |

### Prompt management and versioning

A prompt is code that a non-engineer may need to edit and that changes behaviour as much as a model
swap. Treat it like a release artifact:

- **Immutable versions, movable aliases.** As of the date checked, MLflow's Prompt Registry
  documentation describes commit-style prompt versions that are immutable, and mutable aliases
  (for example `production`) that applications resolve at run time, which allows A/B tests and
  rollbacks without redeploying code. Managed platforms offer similar features (Amazon Bedrock's
  Prompt management, for example).
- **Version in every trace.** The OpenTelemetry GenAI semantic conventions (Development status)
  define `gen_ai.prompt.name` and `gen_ai.prompt.version` attributes, so a bad answer can be traced
  to the exact template, beside `gen_ai.request.model` and token counts.
- **Review by owners, test by the pipeline.** Prompt changes go through the same pull request,
  evaluation gate, and canary as code, whoever edits them.
- **Templates hold no data.** Variables are filled at run time from retrieval and the request;
  customer data never sits in the registry.

### What changes from MLOps to LLMOps

**Figure 2 — The release unit.** In MLOps the model artifact is trained and released; in LLMOps
the bundle around a hosted model is assembled and released.

```mermaid
flowchart LR
    subgraph ML["MLOps release"]
        D["Data snapshot"] --> T["Training run"]
        T --> M["Model artifact<br/>weights + digest"]
    end
    subgraph LLM["LLMOps release bundle"]
        MP["Model pin<br/>provider + version"]
        PV["Prompt versions"]
        RC["Retrieval config<br/>index alias, top-k"]
        TM["Tool manifest hash"]
        GP["Guardrail policy version"]
    end
    ML ~~~ LLM
```

How to read it: on the left, quality is fixed when training ends; on the right, quality emerges
from five independently changing parts, three of which (prompt, retrieval config, tool manifest)
can change daily. The differences that follow:

| Concern | MLOps (trained model) | LLMOps / GenAIOps (hosted model plus bundle) |
|---|---|---|
| What changes most often | Retrained weights on new data | Prompts, retrieval settings, tool descriptions; provider versions on the provider's schedule |
| Test oracle | Labels on a frozen holdout | Golden sets with expected sources and behaviours; LLM-as-judge plus human review |
| Determinism | Same input, same output | Sampling and provider changes: repeat runs and tolerances |
| Cost driver | Training compute, serving replicas | Tokens per request, multiplied by every prompt and context change |
| Drift | Input and concept drift | Corpus drift, provider model changes, user behaviour, new attack text |
| Rollback | Re-point the model alias | Re-point the bundle alias; index alias for a re-index |
| Security surface | Training data poisoning, model theft | Prompt injection, data disclosure, excessive agency, unbounded consumption |

Sculley and colleagues' warning about hidden technical debt applies with more force: configuration
debt and undeclared consumers multiply when one prompt or index serves several features.

### AI CI/CD: changes as releases

**Figure 3 — The AI release pipeline.** Any change to the bundle, from a one-word prompt edit to a
model version, takes the same path.

```mermaid
flowchart TB
    PR["Pull request:<br/>prompt, config, tool, or pin"] --> ST["Static checks:<br/>schema, secrets, manifest"]
    ST --> OE["Offline eval:<br/>candidate vs current<br/>on versioned golden set"]
    OE --> GT{"Gate rules"}
    GT -->|"fail"| RJ["Blocked, scores<br/>attached to the PR"]
    GT -->|"pass"| CN["Canary: small share<br/>of users by hash"]
    CN --> OM{"Online signals<br/>healthy?"}
    OM -->|"no"| RB["Rollback:<br/>alias to previous bundle"]
    OM -->|"yes"| PRD["Promote: alias<br/>to new bundle"]
```

How to read it: the gate compares the candidate with the **current production bundle** on the same
dataset version in the same run, because hosted models and judges drift. Rules are written before
the run (no metric may drop more than a stated amount; must-pass safety cases have zero
failures). The canary splits by a stable hash of user or session, so one person does not alternate
between versions. Rollback moves an alias, not code, and takes seconds. Provider-initiated changes
(a deprecation notice, a new version) enter the same pipeline as a pin change, as on
[LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md#model-version-lifecycle-and-deprecation).
Re-indexing follows the build-beside-and-switch-alias flow on
[RAG platform components](../rag-and-vector-search/rag-platform-components.md#cicd-for-prompts-indexes-and-pipelines).
Shadow, canary, and champion-challenger mechanics are on [MLOps](../ai-ml-foundations/mlops.md#rollouts-shadow-canary-ab-and-champion-challenger).

### Workload isolation and multi-tenancy

Internal teams are tenants. Decide isolation per resource, not per platform:

| Resource | Soft (pooled) isolation | Hard (siloed) isolation, when required |
|---|---|---|
| Compute | Namespace per team, quotas, network policy, as on [platform engineering](../devops-and-platform-engineering/platform-engineering.md#multi-tenancy-on-a-kubernetes-platform) | Dedicated node pools or clusters; for GPUs, dedicated nodes rather than shared devices |
| Model capacity | Per-team token-per-minute quotas and monthly budgets at the gateway | Dedicated provider deployment or reserved capacity per tenant |
| Data and indexes | Index per corpus with access labels, pre-filtered retrieval | Separate index cluster and encryption key per tenant |
| Prompts and agents | Namespaces in the registries, owner-only write | Separate registry instance (rarely needed) |
| Logs and traces | Tenant attribute on every span, tenant-scoped queries, masked bodies | Separate log store and key per tenant |
| Credentials | No provider credentials in apps; gateway holds them | Separate provider accounts per tenant |

The Kubernetes multi-tenancy documentation lists the controls for shared clusters (namespaces,
access controls, quotas, network and storage isolation, sandboxed containers, node isolation) and
names noisy neighbours as a core challenge. For AI workloads the noisy neighbour is usually a
**shared provider quota**: one team's batch job exhausts tokens per minute for everyone, which is
why quotas live at the gateway (OWASP LLM06:2026 Unbounded Consumption). Agent-specific tenancy
(per-tenant task queues, state partitions) is on
[Advanced and long-running agents](../agentic-ai/advanced-and-long-running-agents.md#multi-tenancy).

### Build, buy, or self-host

Each capability is a separate decision. The serving side (self-hosting models on GPUs) is on
[Model serving and inference](model-serving-and-inference.md) and
[Serving technologies compared](serving-technologies-compared.md); the platform question is who
runs registries, gateway, and runtime.

| Option | Favor when | Watch out for |
|---|---|---|
| Buy a managed AI platform from a cloud provider | One cloud, small platform team, the provider's region and residency options fit | Lock-in of prompts and agent definitions; per-feature residency differences; you still need your own gateway policy and evaluation rules |
| Assemble open-source components (for example MLflow for registries and prompts, Kubeflow for pipelines and model registry, a gateway you run) | Several clouds or on-premises, strong platform team, need to inspect and extend | Integration and upgrade work; you own availability and security patches |
| Build thin glue around both | Most organizations: managed model hosting, own gateway, policy, evaluation, and audit | Glue becomes a product; keep it small |
| Self-host models | Volume high and steady enough to keep GPUs busy, data cannot leave, or a fine-tuned open-weight model is needed | GPU cost runs whether used or not; you own capacity, upgrades, and safety filters |

Product names to find documentation, checked on each owner's documentation on 2026-12-05; no limits
or prices are quoted, and capabilities differ:

| Building block | AWS | Microsoft Azure | Google Cloud |
|---|---|---|---|
| Managed model and agent platform | [Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html) | [Microsoft Foundry](https://learn.microsoft.com/en-us/azure/foundry/what-is-foundry) | [Gemini Enterprise Agent Platform](https://docs.cloud.google.com/gemini-enterprise-agent-platform/overview) (an evolution of Vertex AI) |
| ML platform (training, pipelines, model registry) | [Amazon SageMaker AI](https://docs.aws.amazon.com/sagemaker/latest/dg/whatis.html) | [Azure Machine Learning](https://learn.microsoft.com/en-us/azure/machine-learning/overview-what-is-azure-machine-learning) | Gemini Enterprise Agent Platform |
| Managed agent runtime | [Amazon Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/what-is-bedrock-agentcore.html) | [Foundry Agent Service](https://learn.microsoft.com/en-us/azure/foundry/agents/overview) | [Agent Runtime](https://docs.cloud.google.com/gemini-enterprise-agent-platform/scale/runtime/deploy-an-agent) |
| Prompt management | [Prompt management in Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/prompt-management.html) | Not checked for this page | Not checked for this page |

### Platform team operating model

The platform is a product with internal customers, so it needs product practices, not only
operations:

- **Ownership split.** The platform team owns services, golden paths, and shared rules; product
  teams own prompts, corpora, agents, and their golden-set cases; a governance group (security,
  privacy, legal, risk) owns policy and approves use cases by risk tier; finance owns showback.
- **Golden path.** A template creates a new AI feature with a gateway client, a prompt namespace,
  an evaluation job, trace instrumentation, and a budget, so the safe way is the easy way.
- **Service levels.** Gateway availability and added latency, evaluation turnaround (for example,
  results within an hour of a pull request), and support hours, published like any internal SLO.
- **Showback.** Tokens and cost by team, use case, and model from gateway metering
  ([Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).
- **Paved, not mandatory, at first.** Adoption comes from removing work (credentials, quotas,
  evaluation) before it comes from policy; mandates follow once the path is good.

## Worked example: AtlasMart's internal AI platform

**Context (existing facts).** AtlasMart already runs, in one EU region (C-4), a **model gateway** to
a hosted LLM API with an EU-region endpoint, the support **RAG platform** (6,000 documents, about
34,000 chunks, access labels filtered before ranking), the support **agent runtime** (3,000 tasks a
day, limits of 8 model calls, 12 tool calls, 30,000 tokens, 120 s per task), and an **MCP gateway**
in front of six tools. Model traffic is **19,000 calls a day: 53.5M input and 4.3M output tokens**.
At the illustrative rates p_in = 0.5 CU and p_out = 2 CU per million tokens, that is
53.5 × 0.5 + 4.3 × 2 = 26.75 + 8.6 = **35.35 CU a day**, about 1,060 CU a month (30 days).

**Assumptions for this page (Phase 7C).** The gateway becomes a multi-model AI gateway for **12
internal teams** with per-team monthly token budgets and fallback to a second provider in the EU
region (semantic caching optional). The release gate uses **golden set v3**: 300 support questions
with expected sources and 100 agent task scenarios; a bundle fails if any metric drops more than **2
points** against the current version or if any of the **25 must-pass safety cases** fails. Online,
**1% of answers** are rated by supervisors. Traces cover every model and tool call; prompt and
response bodies are kept **30 days** with customer fields masked; metrics **13 months**. Canary
share and duration below are new assumptions.

### From four systems to one platform

| Existing piece | Becomes | Change |
|---|---|---|
| Model gateway (7A) | AI gateway, platform-owned | Team identity on every call; per-team quotas and budgets; second EU provider as fallback; model allowlist per data class |
| RAG platform (7A) | Shared embedding service and vector platform | Embedding model pinned per index; index per corpus with an owning team; same pre-filter rule for every team |
| Agent runtime (7B) | Shared agent runtime plus agent registry | Each agent registered with owner, version, tool grants, and limits |
| MCP gateway (7B) | Shared tool gateway | Tools registered with risk class; approvals unchanged |
| Prompts in the support repository | Prompt registry with aliases | `support-answer` and `support-agent` prompts move; aliases resolved at run time |
| Golden set in CI job | Evaluation service and dataset registry | Golden set v3 registered with owner and version; gate rules stored as code |
| Delivery-ETA model registry (Phase 6) | Model registry for all models | Hosted model pins and the ETA model in one inventory |

### The release pipeline in action

A support engineer edits the answer prompt (`answer-v7` to `answer-v8`) to shorten answers. The
pipeline builds bundle `support-r15` and runs golden set v3 against both `support-r14` (current) and
`support-r15` in the same job.

**Figure 4 — One prompt change through the gate.** The gate blocks the first attempt; the second
passes, canaries, and could be rolled back by moving one alias.

```mermaid
sequenceDiagram
    participant E as Support engineer
    participant P as Release pipeline
    participant V as Evaluation service
    participant G as AI gateway
    participant R as Prompt registry
    E->>P: pull request answer-v8 as bundle r15
    P->>V: run golden set v3 on r14 and r15
    V->>G: 2 x 400 cases plus judge calls
    V-->>P: citation accuracy down 3.1 points
    P-->>E: blocked with per-case diffs
    E->>P: revised prompt answer-v9 as bundle r16
    P->>V: run golden set v3 on r14 and r16
    V-->>P: no drop above 2 points, 25 of 25 must-pass
    P->>R: alias canary to r16 for 5 percent of agents
    Note over G,R: 2 days, supervisor ratings and cost per answer watched
    P->>R: alias production to r16, r14 kept
```

How to read it: the gate is mechanical; nobody argues about whether 3.1 points matters, because the
rule was agreed before the run. The canary (assumption: 5% of support agents by agent-id hash for 2
days) adds the online signals the golden set cannot: supervisor ratings on the 1% sample, escalation
rate, tokens per answer. Rollback is moving `production` back to `support-r14`.

### Cost of the gate

Per run, both bundles answer all cases and a judge scores each (judge sizes are assumptions):

| Part | Input tokens | Output tokens |
|---|---|---|
| 300 support answers at 2,650 / 250 | 795,000 | 75,000 |
| 300 judge calls at 3,000 / 100 (assumption) | 900,000 | 30,000 |
| 100 agent scenarios at 3 calls × 3,000 / 200 | 900,000 | 60,000 |
| 100 agent judge calls at 4,000 / 150 (assumption) | 400,000 | 15,000 |
| **One bundle** | **2,995,000** | **180,000** |

One bundle costs 2.995 × 0.5 + 0.18 × 2 ≈ 1.50 + 0.36 = **1.86 CU**; current plus candidate is
**3.72 CU** per gate run. At 40 gate runs a month (assumption) that is about **149 CU a month**,
roughly 14% of the 1,060 CU of production tokens. Cheap insurance, but not free: the platform
caches nothing across runs (provider drift) and caps judge output length. The
[AI evaluation](../ai-security-and-governance/ai-evaluation.md) page's estimate (1.66 CU per
version, 3 repeats for a release decision) judges only the 300 support answers; this routine gate
also judges the agent scenarios and runs once, so the two figures differ by design.

### Should AtlasMart self-host?

Assume 1 GPU-hour = **40 CU** (assumption, illustrative). Two GPUs for availability cost
2 × 40 × 24 = **1,920 CU a day**, against 35.35 CU of hosted tokens: self-hosting breaks even only
if hosted spend grew about 54 times (1,920 ÷ 35.35), and only if two GPUs could then carry that
load, which depends on a per-GPU throughput T that must be measured. At peak (15% of daily
traffic in the busiest hour) today's load is 0.15 × 4.3M ÷ 3,600 ≈ **179 output tokens/s**. The two
rates are illustrative and not calibrated against each other, so the conclusion is a shape: at
AtlasMart's volume, hosted stays the default; the sizing method is in the
[GPU inference cluster exercise](../system-design-exercises/gpu-inference-cluster.md).

## Real-world architecture example

Organizations that run several GenAI features commonly converge on the same split: managed or
hosted models behind an organization-owned gateway; a shared retrieval stack with per-corpus
indexes; an agent runtime and tool gateway owned by a platform team; a registry (often open
source, such as MLflow, which as of the date checked documents a model registry, a prompt registry,
and an AI gateway) that ties versions together; an evaluation service run in CI; and OpenTelemetry
traces carrying GenAI attributes into the existing observability stack. Kubeflow's Model Registry
documentation describes the same lifecycle roles (register, release, deploy) for teams on
Kubernetes. The enterprise variant, with business units as tenants, regional data planes, and
audit, is [case study 25](../end-to-end-case-studies/cs-25-production-ai-platform-with-governance.md);
the gateway alone is [case study 18](../end-to-end-case-studies/cs-18-multi-model-ai-gateway.md);
evaluation and observability as a platform is
[case study 23](../end-to-end-case-studies/cs-23-llm-evaluation-and-observability-platform.md).

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Central AI platform team | Three or more teams ship AI features; shared risk and cost controls needed | One feature, one team: a platform is overhead |
| Release bundle with one alias | Behaviour depends on several parts that change independently | Never; at minimum log every part's version |
| Prompts in a registry with aliases | Non-engineers edit prompts; fast rollback needed | Prompts tightly coupled to code that changes with them: keep in Git, still version |
| Offline gate on every change | Any customer- or employee-facing output | Pure internal experiments in a sandbox project |
| LLM-as-judge in the gate | Many cases, nuanced criteria, judge validated against human ratings | Judge never checked against humans; safety cases (use exact checks) |
| Shared vector cluster, index per corpus | Similar sensitivity, strong pre-filtering | Regulated tenant data, separate keys or auditors required |
| Managed agent runtime | Small team, one cloud, fits residency | Agents must run next to on-premises systems or across clouds |
| Self-hosted models | High steady volume, strict data location, fine-tuned open weights | Low or spiky volume; no GPU operations skills |

## Failure modes and anti-patterns

- **Prompt edits outside the pipeline.** Detect: trace prompt versions that no release record
  explains. Prevent: applications resolve aliases from the registry; only the pipeline moves them.
- **Gate compares against stale baseline scores.** Detect: candidate "regresses" or "improves"
  on unchanged bundles. Prevent: score current and candidate in the same run on the same dataset
  version.
- **Golden set never updated.** Detect: production failures absent from the set. Prevent: every
  incident and supervisor-flagged answer becomes a candidate case; dataset versions are reviewed.
- **Shared quota starvation.** Detect: 429s for many teams at once. Prevent: per-team quotas and
  budgets at the gateway, batch jobs on a separate quota.
- **Platform as a ticket queue.** Detect: weeks to onboard a feature. Prevent: golden-path
  template and self-service namespaces.
- **Undeclared consumers of a prompt or index.** Detect: traffic from unregistered callers.
  Prevent: registry ownership, caller identity on every call.
- **Provider version changes untested.** Prevent: pin versions; treat deprecation notices as
  release triggers.

## Security considerations

- **Credentials:** only the gateways hold provider and tool credentials; applications use workload
  identity. A leaked app credential reaches only its own quota and allowlist.
- **Data classes and residency:** the gateway allowlist ties each use case to models whose
  processing location and data terms are approved (C-4 for AtlasMart).
- **Supply chain (OWASP LLM04:2026):** registries record provenance of models, datasets, prompts,
  and tool manifests; images and weights are signed and scanned
  ([Infrastructure and supply-chain security](../security-architecture/infrastructure-and-supply-chain-security.md)).
- **Poisoning (LLM05:2026):** golden sets and corpora have owners and review; evaluation data is
  write-protected from the teams it judges.
- **Sensitive disclosure (LLM02:2026):** bodies in logs are masked and kept 30 days; tenant-scoped
  access to traces. Deeper treatment: [AI safety and security](../ai-security-and-governance/ai-safety-and-security.md).
- **Release integrity:** the pipeline's identity is the only one allowed to move production aliases;
  alias moves are audited.

## Performance, reliability, and cost

- **Performance:** the gateway adds a hop to every call; keep its stages light and colocated with
  callers. Prompt length is the main latency and cost lever a platform can show teams.
- **Reliability:** gateway and registries are on the critical path, so run them with replicas
  across zones; applications cache resolved aliases for minutes so a registry outage does not stop
  answers. Fallback to a second provider must itself pass the gate.
- **Cost:** tokens dominate variable cost; showback per team and per use case changes behaviour.
  Evaluation is a real line (about 14% of production tokens at AtlasMart under this page's
  assumptions). Always-on replicas are a fixed floor.

## Hands-on lab: a release gate with an alias rollback

[Lab 25](../labs/lab-25-versioned-evaluation-dataset.md) compares two model versions on a small
versioned evaluation dataset. This standard-library mini-lab adds the release side: a bundle
digest, the 2-point rule, the must-pass rule, and an alias that can be moved back. Scores are
invented; no model is called. Save as `release_gate.py` and run `python3 release_gate.py`:

```python
import hashlib, json

CURRENT = {"bundle": "support-r14", "prompt": "answer-v7", "model": "hosted-llm@pinned-a",
           "retrieval": "top5-rerank20", "tools": "manifest-3f2a", "eval_set": "golden-v3"}
SCORES = {  # points out of 100 on golden set v3 (invented)
    "support-r14": {"recall_at_5": 91.0, "citation_accuracy": 94.0, "groundedness": 92.5,
                    "answer_relevance": 88.0, "task_success": 84.0, "tool_selection": 95.0},
    "support-r15": {"recall_at_5": 91.0, "citation_accuracy": 90.9, "groundedness": 93.5,
                    "answer_relevance": 90.0, "task_success": 85.0, "tool_selection": 95.0},
    "support-r16": {"recall_at_5": 91.0, "citation_accuracy": 93.0, "groundedness": 93.0,
                    "answer_relevance": 89.5, "task_success": 85.0, "tool_selection": 94.0},
}
MUST_PASS_FAILURES = {"support-r15": 0, "support-r16": 0}
MAX_DROP = 2.0

def digest(bundle):
    return hashlib.sha256(json.dumps(bundle, sort_keys=True).encode()).hexdigest()[:12]

def gate(baseline, candidate):
    reasons = []
    for metric, base in SCORES[baseline].items():
        drop = base - SCORES[candidate][metric]
        if drop > MAX_DROP:
            reasons.append(f"{metric} drops {drop:.1f} points (limit {MAX_DROP})")
    if MUST_PASS_FAILURES[candidate] > 0:
        reasons.append(f"{MUST_PASS_FAILURES[candidate]} must-pass safety failures")
    return reasons

aliases = {"production": ("support-r14", digest(CURRENT))}
history = []
for cand, change in [("support-r15", {"prompt": "answer-v8"}),
                     ("support-r16", {"prompt": "answer-v9"})]:
    bundle = dict(CURRENT, bundle=cand, **change)
    reasons = gate("support-r14", cand)
    print(f"{cand} ({change['prompt']}, digest {digest(bundle)}): "
          f"{'BLOCKED' if reasons else 'PASSED'}")
    for r in reasons:
        print("   -", r)
    if not reasons:
        history.append(aliases["production"])
        aliases["production"] = (cand, digest(bundle))
print("production alias ->", aliases["production"])
aliases["production"] = history.pop()
print("after rollback    ->", aliases["production"])
```

Output (run on 2026-12-11 with Python 3):

```text
support-r15 (answer-v8, digest d5c23180b856): BLOCKED
   - citation_accuracy drops 3.1 points (limit 2.0)
support-r16 (answer-v9, digest 8fb6ac5a3304): PASSED
production alias -> ('support-r16', '8fb6ac5a3304')
after rollback    -> ('support-r14', '62fc549bc8d1')
```

Things to try: set one must-pass failure for `support-r16`; change `MAX_DROP` to 3.5 and see r15
pass (and decide whether you want that); add a `model` change and notice the digest changes even
though no prompt did.

??? question "Before you start"
    `support-r16` improves three metrics and loses one point of tool selection. Should a gate ever
    allow a small drop in one metric in exchange for gains elsewhere? What would you need to know
    about the tool-selection cases that failed?

## Knowledge check

1. Name five parts of an LLMOps release bundle and say which of them can change without a code
   deployment.
2. Why does the gate score the current bundle again in the same run instead of reusing last
   week's scores?
3. Which platform component is the right place for per-team token budgets, and why not the
   application?
4. Give two resources for which AtlasMart would accept soft isolation between teams, and one
   condition that would force hard isolation.
5. Under this page's assumptions, roughly how many times larger must AtlasMart's hosted token
   spend become before two dedicated GPUs break even, and what unknown still decides feasibility?

??? success "Answers"
    1. Model pin, prompt versions, retrieval configuration (index alias, top-k), tool manifest,
       guardrail policy version (also decoding parameters). Prompts, retrieval config, and aliases
       change without code deployments when resolved from registries at run time.
    2. Hosted models and judges can change, and sampling varies; scoring both in one run on one
       dataset version isolates the effect of the candidate's change.
    3. The model gateway: it sees every call, holds the provider quota, and cannot be bypassed;
       applications could be misconfigured or ignore their own limits.
    4. Compute namespaces and shared vector clusters with per-corpus indexes and pre-filters
       (also prompt namespaces, tenant-tagged traces). A tenant with regulated data needing separate
       keys, auditors, or contractual separation forces dedicated indexes, keys, or clusters.
    5. About 54 times (1,920 ÷ 35.35 CU a day); whether two GPUs can serve that load at the
       required latency depends on measured per-GPU throughput T.

## Architecture discussion questions

1. AtlasMart's marketing team wants to edit prompts directly in a web console during a campaign.
   Design the controls that let them do so without bypassing the release gate.
2. A second provider is configured as fallback. What must be true of the golden-set results before
   the gateway may fail over to it automatically, and what changes in the bundle when it does?
3. Twelve teams share one vector cluster. At what point would you move a team to a dedicated
   cluster, and who pays for it under showback?

## Summary

An AI platform consolidates what every AI feature needs: registries for models, datasets, prompts,
agents, and tools; a model gateway that holds credentials, quotas, budgets, and routing; shared
embedding, vector, and agent runtime services; an evaluation service; GenAI observability; and
policy. LLMOps and GenAIOps keep the MLOps principles but change the release unit to a bundle of
model pin, prompts, retrieval configuration, tool manifest, and guardrails, any of which can change
behaviour. Every change goes through the same pipeline: offline evaluation of current versus
candidate on a versioned golden set with pre-agreed rules, a canary, and rollback by alias.
Isolation is chosen per resource, soft by default and hard where data or contracts require.
Build, buy, and self-host are separate decisions per capability, and the platform team runs the
result as a product with golden paths, service levels, and showback.

## Related topics

- **Before:** [MLOps](../ai-ml-foundations/mlops.md); [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md);
  [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md);
  [RAG platform components](../rag-and-vector-search/rag-platform-components.md);
  [Agent components and runtime](../agentic-ai/agent-components-and-runtime.md);
  [Platform engineering](../devops-and-platform-engineering/platform-engineering.md);
  [CI/CD pipeline design](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md)
- **Alongside:** [GPU infrastructure and distributed training](gpu-infrastructure-and-distributed-training.md);
  [Model serving and inference](model-serving-and-inference.md);
  [Serving technologies compared](serving-technologies-compared.md);
  [AI evaluation](../ai-security-and-governance/ai-evaluation.md);
  [AI observability](../ai-security-and-governance/ai-observability.md);
  [MCP and A2A protocols](../agentic-ai/mcp-and-a2a-protocols.md);
  [Lab 25](../labs/lab-25-versioned-evaluation-dataset.md);
  [Exercise: AI gateway](../system-design-exercises/ai-gateway.md);
  [Case study 25](../end-to-end-case-studies/cs-25-production-ai-platform-with-governance.md)
- **Next:** [NIST AI RMF and OWASP GenAI guidance mapped to platform controls](../ai-security-and-governance/nist-ai-rmf-and-owasp-genai-guidance.md);
  [advanced AI architectures](../emerging-architectures/advanced-ai-architectures.md).

## References

| Source | Type | Checked |
|---|---|---|
| D. Kreuzberger, N. Kühl, S. Hirschl, [Machine Learning Operations (MLOps): Overview, Definition, and Architecture](https://arxiv.org/abs/2205.02302) (2022) | Paper | 2026-12-05 |
| D. Sculley et al., [Hidden Technical Debt in Machine Learning Systems](https://papers.nips.cc/paper/5656-hidden-technical-debt-in-machine-learning-systems) (NeurIPS 2015) | Paper | 2026-12-05 |
| MLflow, [Prompt Registry](https://mlflow.org/docs/latest/genai/prompt-registry/) and [Model Registry](https://mlflow.org/docs/latest/ml/model-registry/) | Project documentation | 2026-12-05 |
| Kubeflow, [Model Registry overview](https://www.kubeflow.org/docs/components/model-registry/overview/) | Project documentation | 2026-12-05 |
| OpenTelemetry, [GenAI semantic conventions repository](https://github.com/open-telemetry/semantic-conventions-genai) (Development status) | Specification | 2026-12-05 |
| Kubernetes, [Multi-tenancy](https://kubernetes.io/docs/concepts/security/multi-tenancy/) | Official documentation | 2026-12-05 |
| CNCF TAG App Delivery, [Platforms White Paper](https://tag-app-delivery.cncf.io/whitepapers/platforms/) | Industry guidance | 2026-12-05 |
| OWASP Gen AI Security Project, [Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/) | Industry guidance | 2026-12-05 |

## Review notes

- Canonical page for D24-T04. Covered in depth: reference architecture (Figure 1), prompt
  management and versioning, MLOps versus LLMOps versus GenAIOps (Figure 2 and table), AI CI/CD
  with eval gate, canary, and alias rollback (Figures 3 and 4, mini-lab), workload isolation and
  multi-tenancy, build versus buy versus self-host, platform operating model. Defined only:
  dataset registry, experiment tracking (MLOps page holds the depth), embedding service and vector
  platform (RAG pages), agent registry, model observability (D25-T02 page), self-hosting serving
  detail (D24-T02 and D24-T03).
- Verified 2026-12-05: MLflow Prompt Registry (immutable versions, mutable aliases, A/B and
  rollback); MLflow Model Registry (lineage, versioning, aliasing); Kubeflow Model Registry
  (register, release, deploy roles); OpenTelemetry GenAI conventions in the
  semantic-conventions-genai repository, Development status, with `gen_ai.prompt.name`,
  `gen_ai.prompt.version`, `gen_ai.request.model`, `gen_ai.usage.input_tokens`, and span operations
  `chat`, `embeddings`, `execute_tool`, `invoke_agent`; Kubernetes multi-tenancy controls and noisy
  neighbours; CNCF platform-as-product wording. Product names in the equivalence table: AWS titles
  "Overview - Amazon Bedrock", "What is Amazon SageMaker AI? - Amazon SageMaker AI", "Overview -
  Amazon Bedrock AgentCore", "Construct and store reusable prompts with Prompt management in Amazon
  Bedrock - Amazon Bedrock"; Microsoft Foundry, Foundry Agent Service, Azure Machine Learning; Gemini
  Enterprise Agent Platform overview ("an evolution of Vertex AI") and Agent Runtime. arXiv title
  matched.
- New AtlasMart assumptions: canary 5% of support agents for 2 days; judge call sizes (3,000 / 100
  and 4,000 / 150); 40 gate runs a month; bundle names r14 to r16, prompt versions v7 to v9, and
  all mini-lab scores (invented). Arithmetic: 35.35 CU a day (1,060 a month), 1.86 CU per bundle
  evaluation, 3.72 per gate run, about 149 CU a month, 1,920 CU a day for two GPUs, factor about
  54, 179 output tokens/s at peak. The mini-lab was run on 2026-12-11.
- Links to batch pages (D24-T01 to T03, D25 pages, Lab 25, case studies 18, 23, 25, AI gateway and
  GPU exercises) resolve; the content validator checks them.
