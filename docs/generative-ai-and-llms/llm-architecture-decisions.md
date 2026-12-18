---
title: LLM architecture decisions
description: "Choosing how to host, select, route, and govern LLMs: managed versus self-hosted, open versus proprietary, model gateways, cascades and fallback, residency, and version lifecycle."
domain: "Generative AI, LLMs, prompt engineering, and context engineering"
level: Intermediate
status: Draft
estimated_time: "60-90 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D21-T02
prerequisites:
  - LLM fundamentals
  - Identity and access management
  - Cloud cost models and FinOps
tags:
  - generative-ai-and-llms
  - model-selection
  - llm-gateway
  - model-routing
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# LLM architecture decisions

> Using an LLM in production is a set of decisions that outlive any one model: where it runs, which
> model answers which request, what sits between your applications and the provider, which data may
> leave which boundary, and what happens when the model you chose is retired. Make them explicitly,
> behind a gateway you own, and the model itself becomes a replaceable part.

!!! abstract "Page facts"
    **Level:** Intermediate (the decision list and terms are Level 1; evaluation sets, gateway design,
    cascades, and lifecycle runbooks are Level 2; hosting economics, residency, and multi-provider
    strategy are Level 3) · **Status:** Draft · **Time:** 60-90 minutes · **Last verified:** 2026-12-04

## Learning objectives

After this page you should be able to:

- Decide between a managed model API, reserved capacity on a managed platform, and self-hosting, and
  state the workload assumptions behind the choice.
- Weigh open-weight against proprietary models, including licensing and usage restrictions.
- Explain why a public leaderboard cannot choose your model, and outline a task-specific evaluation set.
- Design routing, fallback, and a cascade, and compute their effect on cost, latency, and quality.
- Specify a model gateway: authentication, quotas, logging, redaction, and provider abstraction.
- Plan for data residency, private endpoints, and the version lifecycle of hosted models.

## Prerequisites

- [LLM fundamentals](llm-fundamentals.md) — tokens, context windows, sampling, and the AtlasMart token
  budget this page reuses.
- [Identity and access management](../security-architecture/identity-and-access-management.md) —
  workload identity, groups, and policy-based authorization.
- [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md) — cost
  units, commitments versus on-demand, and unit economics.
- Helpful: [Network security, load balancing, and traffic flow](../networking/network-security-load-balancing-and-traffic-flow.md#private-networking-and-private-endpoints)
  for private endpoints, and [Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md)
  for timeouts, retries, and circuit breakers.

## The problem this solves

The first LLM feature in most organizations is a direct call from one application to one provider,
with an API credential in an environment variable. It works in the demo. Then, one after another:
the security team asks where prompts are processed and stored; finance asks why the bill tripled in a
week; another team builds a second feature with a second credential and a second copy of the retry
logic; the provider announces that the model version is being retired; an outage leaves the feature
dead with no fallback; and nobody can say whether a cheaper model would have been good enough,
because there is no evaluation to run it against.

Each of these is an architecture decision that was made by default. This page makes them explicit.

## What it is

**LLM architecture decisions** are the choices that determine how models are hosted, selected, reached,
controlled, and replaced:

- **Hosting:** a **managed model API** (the provider runs the model; you pay per token), **reserved
  capacity** on a managed platform (you pay for dedicated throughput), or **self-hosting** (you run an
  open-weight model on your own accelerators).
- **Model type:** **open-weight** (weights downloadable under a licence) or **proprietary** (service only),
  and **large** or **small** (more capability per call versus lower cost and latency).
- **Selection:** choosing models by measured performance on **your** tasks, with a task-specific
  evaluation set, rather than by public benchmarks.
- **Request path:** **routing** (pick a model per request), **fallback** (switch when the first choice
  fails), and **cascading** (try a cheap model first, escalate when its answer fails checks), usually
  implemented in a **model gateway**.
- **Controls:** access control, quotas, logging, redaction, data residency, private network paths,
  licensing and usage restrictions.
- **Time:** the **version lifecycle**: pinning, evaluating replacements, and migrating before retirement.

## Mental model

Think of models as AtlasMart thinks of its 12 carriers. No sensible retailer hard-codes one carrier
into checkout: a dispatch desk picks a carrier per parcel by cost and service level, holds the
contracts, applies the rules (which carriers may handle which goods, in which countries), tracks
every shipment, and re-routes when a carrier fails or exits a market. The model gateway is that
dispatch desk.

**Where the analogy breaks:** every carrier delivers the same parcel, and a scan event proves it
arrived. Two models given the same question return different answers, and nothing like a scan event
says which one is right. Quality has to be measured with an evaluation set before routing on it, and
re-measured whenever a model changes.

## Key terms

| Term | Meaning on this page |
|---|---|
| Managed model API | A provider-run model reached over an API, priced per token, with shared capacity and quotas |
| Reserved (provisioned) capacity | Dedicated model throughput on a managed platform, paid for over time whether used or not |
| Self-hosted model | An open-weight model you run on accelerators you operate, inside your own network |
| Model gateway | An internal service through which every model call passes, adding authentication, quotas, routing, logging, redaction, and provider abstraction |
| Routing | Choosing which model handles a request, by rules or by a trained router, before calling any model |
| Fallback | Sending a request to an alternative model or deployment when the first choice errors or times out |
| Cascade | Calling a cheaper model first and escalating to a stronger one only when the first answer fails checks |
| Task-specific evaluation set | A versioned set of real questions with reference answers and grading rules, used to compare models on your workload |
| Version pinning | Calling an exact model version rather than an alias that the provider can move to a newer model |
| Deprecation / retirement | The provider's notice that a model version will stop being served / the point after which calls to it fail |
| Data residency | Where data is stored, processed, and accessed from; a design choice sometimes required by law, contract, or policy |
| Private endpoint | A private-address interface in your network that fronts a provider or partner service |

## How it works

### Decision 1 — Managed API, reserved capacity, or self-hosted

| Factor | Managed API (per token) | Reserved capacity (managed platform) | Self-hosted open-weight |
|---|---|---|---|
| Who runs the model | Provider | Provider, on capacity dedicated to you | You: accelerators, serving software, scaling, patching |
| Cost shape | Pure usage: tokens × rate | Fixed per period, cheaper per token only when well utilized | Fixed accelerator cost 24×7 plus people, regardless of volume |
| Models available | Provider's catalog, including proprietary models | Subset of the catalog the platform offers for reservation | Open-weight models only, plus your own fine-tunes |
| Capacity | Shared quotas per model and region; throttling under load | Guaranteed throughput up to what you bought | What you deploy; scaling is your job |
| Data path | Leaves your network to the provider (privately with a private endpoint) | Same as managed API | Stays in your network |
| Version control | Provider retires versions on its schedule | Same | You choose when to change weights |
| Team needed | Application engineers | Application engineers plus capacity planning | Serving and accelerator expertise on call (D24) |

**Figure 1 — Choosing a hosting model.** Ask in order; the first "no" or "yes" that applies decides.

```mermaid
flowchart TB
    Q1{"Does a managed offering serve an<br/>acceptable model in an allowed region<br/>with acceptable data terms?"}
    Q1 -->|"no"| SH["Self-host an open-weight model<br/>(or wait: no hosted option fits)"]
    Q1 -->|"yes"| Q2{"Do you need weights you control:<br/>custom fine-tune, offline, air-gapped?"}
    Q2 -->|"yes"| SH
    Q2 -->|"no"| Q3{"Is sustained volume high and steady<br/>enough that dedicated capacity<br/>beats per-token pricing?"}
    Q3 -->|"no"| API["Managed API, per token,<br/>behind your gateway"]
    Q3 -->|"yes"| Q4{"Can the team run accelerators<br/>and serving software 24x7?"}
    Q4 -->|"no"| RES["Reserved capacity<br/>on a managed platform"]
    Q4 -->|"yes"| CMP["Compare reserved capacity and<br/>self-hosting on full cost, incl. people"]
```

How to read it: the first two questions are hard constraints (residency, terms, control of weights);
the last two are economics and skills. Most new, modest-volume workloads end at the managed API box,
and the gateway makes it possible to move later without touching applications.

### Decision 2 — Open-weight or proprietary, and the licence

- **Open-weight** models give control: run them anywhere, fine-tune them, keep a version forever, and
  inspect them. The cost is that you host them, and quality on your task must be measured, not assumed.
- **Proprietary** models are reached only as a service. Some are offered both by their developer and
  through cloud platforms, and the platform's terms, regions, and retirement dates can differ from
  the developer's.
- **Licences and restrictions apply to both.** Open-weight licences range from permissive open-source
  licences to custom licences with acceptable-use policies, attribution, or limits on use by large
  organizations; "open weight" is not "open source". Hosted models come with usage policies and
  regional availability limits. Record the licence and the usage policy in the decision, and have
  legal review custom licences before you build on a model.

### Decision 3 — Large or small models

Larger models generally handle harder, multi-step requests better; smaller models generally answer
faster and cost less per token. Neither is true for every task, and the size of the gap on **your**
task is the only number that matters. Many support questions are lookups ("what is the return window
for opened electronics?") that a small model answers correctly from the retrieved chunk; a few need
reasoning across several documents. That mix is why routing and cascades exist.

### Model selection and benchmarking: your evaluation set, not a leaderboard

Public benchmarks and leaderboards are useful for building a shortlist, not for making the choice:

- **They measure other tasks.** A general knowledge or coding benchmark says little about answering
  from AtlasMart's refund policies with correct citations.
- **They measure under other conditions:** other prompts, no retrieved context, other sampling settings,
  sometimes another version of the model than the one you would call.
- **Some measure preference, not correctness.** Chatbot Arena (Chiang and colleagues, 2024) ranks
  models from crowdsourced pairwise votes on open-ended prompts, which reflects what people like to
  read, not whether a policy answer is right.
- **Test questions leak into training data** over time (contamination), inflating scores.
- **One number hides trade-offs.** HELM (Liang and colleagues, 2022) evaluates several metrics, such as
  accuracy, calibration, robustness, and efficiency, across many scenarios for this reason.

A **task-specific evaluation set** fixes all of these. For a retrieval-backed assistant:

1. Collect a few hundred real questions from the target users, covering common, rare, and
   out-of-scope cases (questions the documents cannot answer).
2. For each, record the reference answer, the document chunks that support it, and who may ask it
   (so access control is tested too).
3. Define grading: correctness, citation validity, correct abstention, format, plus latency and tokens.
4. Version the set with the prompts and run it for every candidate model, prompt change, and provider
   version change. Evaluation methods and LLM-as-judge grading are D25.

### Routing, fallback, and cascading

- **Routing** picks one model per request before calling any: by rules (request type, user group,
  input length) or by a trained router. RouteLLM (Ong and colleagues, 2024) trains routers from human
  preference data to choose between a stronger and a weaker model per query.
- **Fallback** handles failure: on a timeout, rate-limit error, or outage, retry once with backoff,
  then send the request to an alternative deployment. The alternative must satisfy the same residency
  and data terms, and be in the evaluation set, or the fallback silently lowers quality or breaks C-4.
- **Cascading** handles cost: call a cheaper model first and accept its answer only if it passes
  checks, otherwise escalate. FrugalGPT (Chen, Zaharia, and Zou, 2023) studied such cascades, using a
  learned scorer to decide whether to accept an answer or try the next model.

**Figure 2 — A two-step cascade for a retrieval-backed assistant.** The checks are code, not the
model's opinion of itself.

```mermaid
flowchart TB
    R["Question + permitted<br/>retrieved chunks"] --> S["Small model<br/>drafts an answer"]
    S --> C1{"Checks pass?<br/>citations valid, answerable flag,<br/>retrieval score above threshold"}
    C1 -->|"yes"| OK["Return answer<br/>with citations"]
    C1 -->|"no"| L["Large model answers<br/>the same request"]
    L --> C2{"Checks pass?"}
    C2 -->|"yes"| OK
    C2 -->|"no"| AB["Return: not found in the<br/>documents, plus the top sources"]
```

How to read it: most requests stop after one cheap call. Escalated requests pay for both calls and
wait for both, so the cascade lowers average cost and latency but raises the slowest responses. A
model's self-reported confidence is not a reliable check on its own; deterministic checks (does
every citation point at a retrieved chunk? did the model mark the question answerable?) are cheaper
and auditable. The threshold is tuned on the evaluation set (the mini-lab shows the trade-off).

### The model gateway

A **model gateway** is the single path from your applications to any model. It is related to an API
gateway but is model-aware: it counts tokens, understands streaming responses, and inspects payloads.

**Figure 3 — Model gateway responsibilities.** Requests flow top to bottom through the gateway's stages.

```mermaid
flowchart TB
    APP["Applications<br/>(support assistant, others)"] --> AUTH["Authenticate caller<br/>and end user"]
    AUTH --> POL["Authorize: which models,<br/>which data class"]
    POL --> QUO["Quotas: requests and<br/>tokens per minute, budgets"]
    QUO --> RED["Redact or block<br/>personal data patterns"]
    RED --> RT["Route, cascade,<br/>fallback, pinned version"]
    RT --> P1["Primary: hosted model,<br/>EU processing, private endpoint"]
    RT --> P2["Fallback: second EU<br/>deployment"]
    RT -.-> LOG["Metering and logs:<br/>tokens, cost, latency, version"]
```

How to read it: applications never hold provider credentials; only the gateway does. Every stage is a
policy the platform team can change once for all applications. The dotted arrow is the record every
request leaves, which feeds showback and audit.

| Responsibility | What it does | Why it belongs in the gateway |
|---|---|---|
| Authentication | Workload identity for the calling service, plus the end user's identity passed through for audit | One place to revoke access; no provider credentials in applications |
| Authorization | Allow-list of models per application and per data classification | Stops a feature handling restricted data from calling a model without approved terms |
| Quotas and budgets | Requests and tokens per minute per application, daily budgets in cost units | One team's spike cannot exhaust the shared provider quota |
| Redaction | Detects and masks patterns such as payment card numbers or phone numbers before data leaves | Defence in depth when users paste data the corpus excludes |
| Provider abstraction | One internal API; adapters per provider; version pinning | Switching or adding a model is configuration plus an evaluation run |
| Logging and metering | Tokens in and out, cost, latency, model version, cascade path, cited chunk ids | Showback, debugging, audit; full prompt logging is a separate, restricted decision |
| Resilience | Timeouts sized to output length, retry budget, circuit breaker, fallback | Applied consistently instead of once per team |

The gateway is now on every request's path, so it must be highly available and add little latency:
run several replicas in each zone, keep its stages simple, and avoid making it a place where business
logic accumulates.

### Access control

Three layers, each doing a different job:

1. **Who may call which model:** the gateway authorizes applications (workload identity) against an
   allow-list per data classification.
2. **Which content may enter the prompt:** document-level permissions are enforced in retrieval,
   before ranking, using the user's groups from the identity provider. The model cannot enforce access
   control: anything in its context can appear in its answer.
3. **What may be done with the answer:** output validation, and for agents, tool authorization (D23).

### Multi-model and multi-provider

Using several models (a small and a large one, an embedding model, perhaps a reranker) is normal. Using
several **providers** buys negotiating leverage and resilience to one provider's outage or exit, at a
cost: prompts and output formats rarely transfer unchanged, so each provider-model pair needs its own
prompt variants and evaluation runs; a common abstraction tends towards the lowest common denominator
of features; and each provider adds a contract, data terms review, and residency check. A reasonable
default is one primary provider behind the gateway, with a second provider evaluated and ready for
strategic reasons, not for routine failover.

### Deployment location, data residency, and private endpoints

For a constraint such as AtlasMart's C-4 (EU customer data stays in the EU), the questions are where
the request is **processed**, where anything is **stored** (logs, caches, abuse monitoring, fine-tuning
data), and which **network path** it takes. Endpoint location alone does not answer the first: as of
2026-12-04, the three large cloud providers' documentation describes processing-location options
that differ from the endpoint you call.

- Amazon Bedrock's cross-Region inference sends requests to a Region chosen by the service: a
  geographic profile keeps processing within a geography such as the EU; a global profile may use any
  supported commercial Region.
- Microsoft Foundry deployment types state that Global types may process data in any Azure region,
  Data Zone types within a Microsoft-defined zone such as the EU, and Standard (regional) types within
  the chosen geography.
- Google's Gemini Enterprise Agent Platform documentation states that its regional endpoints do not by
  themselves guarantee in-region processing, and offers multi-region endpoints (including an EU one)
  that keep processing within that jurisdiction.

The design rule: choose the processing option explicitly, record it in the decision, configure the
gateway to call only those deployments (fallback included), and re-check when the provider changes its
offering. A **private endpoint** keeps traffic to the provider on private addresses, so application
subnets need no internet egress for model calls; it controls the path, not the processing location.

### Model version lifecycle and deprecation

Hosted model versions are retired on the provider's schedule. Providers describe a sequence of states;
for example, [Anthropic's model deprecations page](https://platform.claude.com/docs/en/about-claude/model-deprecations)
lists active, legacy, deprecated, and retired, and notes that cloud platforms offering the same models
set their own schedules. Amazon Bedrock's model lifecycle page uses active, legacy, and end-of-life.

**Figure 4 — A model version in your organization.** Your states, driven by the provider's notices
and your evaluation results.

```mermaid
stateDiagram-v2
    [*] --> Candidate: shortlisted
    Candidate --> Approved: passes evaluation set and data-terms review
    Candidate --> Rejected: fails evaluation
    Approved --> Pinned: gateway config points to exact version
    Pinned --> Migrating: provider deprecation notice or better candidate
    Migrating --> Pinned: replacement approved and switched
    Pinned --> Retired: provider retires version
    Retired --> [*]
```

How to read it: never let a provider move you from "Pinned" to "Retired"; the "Migrating" state should
always happen first, triggered by the notice, with the evaluation set run on the replacement and a
canary rollout through the gateway. Track every pinned version and its announced retirement date in
the same inventory as other end-of-life technology
([technology lifecycle](../architecture-fundamentals/trade-offs-principles-adrs-and-architecture-governance.md#technology-lifecycle-and-end-of-life)).

### Provider equivalents

Use this table to find the right documentation, not to assume equal behaviour. Names were checked on
each owner's documentation on 2026-12-04; no limits or prices are quoted.

| Building block | AWS | Microsoft Azure | Google Cloud | Oracle Cloud Infrastructure |
|---|---|---|---|---|
| Managed model hosting service | [Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html) | [Microsoft Foundry](https://learn.microsoft.com/en-us/azure/foundry/what-is-foundry) (formerly Azure AI Foundry; models under Foundry Models) | [Gemini Enterprise Agent Platform](https://docs.cloud.google.com/gemini-enterprise-agent-platform/overview) (described by Google as an evolution of Vertex AI) | [OCI Generative AI](https://docs.oracle.com/en-us/iaas/Content/generative-ai/overview.htm) |
| Choosing where inference is processed | [Geographic or global cross-Region inference](https://docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html) | [Deployment types: Global, Data Zone, Standard](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types) | [Regional, global, and multi-region endpoints](https://docs.cloud.google.com/gemini-enterprise-agent-platform/resources/locations) | [Local model processing regions](https://docs.oracle.com/en-us/iaas/Content/generative-ai/regions.htm) and routing profiles |
| Private network path | [Interface VPC endpoints (AWS PrivateLink)](https://docs.aws.amazon.com/bedrock/latest/userguide/vpc-interface-endpoints.html) | [Network isolation with private link](https://learn.microsoft.com/en-us/azure/foundry/how-to/configure-private-link) | [Private Service Connect endpoints for Google APIs](https://docs.cloud.google.com/vpc/docs/configure-private-service-connect-apis) (VPC-wide mechanism) | Not checked for this page |
| Model lifecycle and retirement | [Model lifecycle](https://docs.aws.amazon.com/bedrock/latest/userguide/model-lifecycle.html) | [Model retirement schedule](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule) | [Model versions and lifecycle](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/model-versions) | [Retiring the models](https://docs.oracle.com/en-us/iaas/Content/generative-ai/deprecating.htm) |

Cautions: model catalogs differ by service and by region and change often; the same model can have
different retirement dates on different platforms; and the residency options above apply per
deployment type or profile, so a project can mix compliant and non-compliant deployments unless the
gateway and cloud policies restrict them. Model developers' own APIs are a further option beside
these platforms.

## Worked example: AtlasMart chooses how to run the support assistant's models

**Context.** The support knowledge assistant (assumption, Phase 7A) serves 400 agents: 10,000
questions/day, peak 25 requests/minute, 2,650 input and 250 output tokens per call, 66,250 input
tokens/minute at peak ([token budget](llm-fundamentals.md#worked-example-atlasmarts-token-budget-for-the-support-assistant)).
Constraints: C-4 (EU customer data stays in the EU; the corpus excludes customer personal data and
ticket summaries are pseudonymized, but processing still stays in the EU by policy); agents sign in
through the workforce identity provider with SSO and groups; the ML team is 3 data scientists and 2
ML engineers with no GPUs in production (Phase 6); the platform runs managed Kubernetes per
environment with GitOps and OpenTelemetry.

**The decisions, ADR style.** Each row is a short ADR; the full records would follow the
[ADR template](../architecture-fundamentals/trade-offs-principles-adrs-and-architecture-governance.md#architecture-decision-records).

| ADR | Decision | Options considered | Why | Consequences | Revisit when |
|---|---|---|---|---|---|
| GA-1 Hosting | Hosted LLM API from a provider offering EU-only processing, per token | Reserved capacity; self-hosted open-weight model | Volume is modest and bursty, the team has no serving expertise, and EU processing options exist | Provider retires versions on its schedule; quotas are shared | A self-hosting trigger below fires |
| GA-2 Gateway | Every model call goes through an internal model gateway on the platform cluster | Direct calls from the assistant | One place for credentials, quotas, residency enforcement, metering, and fallback | A new component on the critical path, owned by the platform team | Never removed; scope reviewed yearly |
| GA-3 Network and residency | EU processing option only (geographic EU profile or EU data zone or EU multi-region endpoint, depending on provider), reached through a private endpoint; gateway logs kept in the EU region | Regional endpoint without a processing guarantee; global options | Endpoint location alone does not fix processing location | Some models may not be offered with EU-only processing | Provider changes residency terms |
| GA-4 Cascade | Small model first; escalate to a large model when deterministic checks fail | Large model only; trained router | Most questions are lookups; checks are cheap and auditable | Escalated questions are slower | Escalation rate above 50% or missed-wrong rate above target |
| GA-5 Fallback | On primary failure, a second EU deployment of the same models; if both fail, show the top retrieved sources without a generated answer | Second provider as routine failover | Same prompts and evaluation results apply; no residency risk | A provider-wide outage degrades to search-only | Provider concentration becomes a strategic risk |
| GA-6 Versions | Pin exact versions; re-run the evaluation set monthly and on every deprecation notice | Use provider aliases | Behaviour changes are deliberate and tested | Migration work on the provider's schedule | — |

**Cascade arithmetic.** Illustrative rates (not prices): large model `p_in = 0.5`, `p_out = 2` CU per
million tokens (as on the fundamentals page); small model `p_in = 0.1`, `p_out = 0.4`.

- Per question, large: `(2,650 × 0.5 + 250 × 2) ÷ 1,000,000 = 0.001825 CU`. Per question, small:
  `(2,650 × 0.1 + 250 × 0.4) ÷ 1,000,000 = 0.000365 CU`.
- Large only: `10,000 × 0.001825 = 18.25 CU/day`.
- Cascade with 30% escalated (assumption, to be confirmed on the evaluation set): every question pays
  the small model, 30% also pay the large one: `3.65 + 0.3 × 18.25 = 3.65 + 5.475 = 9.125 CU/day`,
  half the large-only cost.
- Break-even escalation rate: `3.65 + r × 18.25 = 18.25` gives `r = 0.8`. Above 80% escalation the
  cascade costs more than calling the large model directly.
- Latency, with illustrative assumptions to be measured (small model 1.0 s, large model 2.5 s for a
  250-token answer): 70% of questions take 1.0 s, 30% take `1.0 + 2.5 = 3.5 s`. The mean falls from
  2.5 s to `0.7 × 1.0 + 0.3 × 3.5 = 1.75 s`, but the slowest 30%, and so the p95, rise from 2.5 s to
  3.5 s. The support team accepted that because agents see a "checking a stronger model" indicator.
- Quality target (assumption): on the evaluation set, wrong small-model answers that were **not**
  escalated must stay below 3%. The mini-lab below shows how the threshold moves cost and that rate.

**Gateway quotas.** Peak is 66,250 input tokens/minute; with 1.5× headroom the assistant's gateway
quota is about 100,000 input tokens/minute (assumption), plus a per-agent limit of 20 requests/minute
(assumption) so a stuck script cannot consume the shared quota. The provider quota for the chosen
models in the EU option must exceed the sum of all applications' gateway quotas.

**Self-hosting criteria for later.** Self-hosting is reconsidered when any of these holds:

1. **Volume:** sustained, predictable token volume makes dedicated capacity cheaper. Illustration:
   if one accelerator node able to serve a suitable small open-weight model costs G CU/hour, two nodes
   for availability cost `2 × 24 × G` CU/day. At an illustrative `G = 10`, that is 480 CU/day, about
   53 times the 9.125 CU/day cascade, before staff time. Self-hosting needs far higher volume (for
   example, an employee-wide or customer-facing assistant) to pay off.
2. **Control:** a fine-tuned open-weight model wins clearly on the evaluation set, or no hosted option
   meets residency, data terms, or usage restrictions.
3. **Latency or isolation:** an in-cluster model is needed for latency or for an isolated network.
4. **Skills:** a team exists to run accelerators and serving software on call (D24).

## Real-world architecture example

Organizations with several LLM features usually converge on a platform pattern: a central model
gateway run as a product by the platform team; a catalog of approved models, each with its evaluation
results, data classification, residency option, licence, and retirement date; per-application
identities and quotas; and showback of token costs to owning teams through the normal FinOps process.
Product teams choose models from the catalog and own their evaluation sets; the platform team owns
provider contracts, private connectivity, and migrations. When a provider announces a retirement, the
catalog shows every application pinned to that version, and each owning team re-runs its evaluation
set against the proposed replacement before the gateway switches.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Managed API, per token | Modest or bursty volume; small team; need the newest proprietary models | Volume is high and steady, or no hosted option meets residency or terms |
| Reserved capacity on a managed platform | Steady volume needs guaranteed throughput; no wish to run accelerators | Volume is spiky or uncertain; commitment would sit idle |
| Self-hosted open-weight | Weights under your control, isolated networks, very high volume, a fine-tune that wins | No serving expertise; volume too low to keep accelerators busy |
| Small model by default | The evaluation set shows it passes most questions | Most questions need multi-step reasoning |
| Cascade | A cheap, auditable acceptance check exists; escalation rate well below break-even | No reliable check; tail latency is the binding constraint |
| Trained router | Large volume and good preference or outcome data to train it | Few requests or no labels; rules suffice |
| Second provider | Strategic concentration risk, negotiation, unique capability | Routine failover; prompts and evaluations are not maintained for it |
| Central model gateway | More than one application or team uses models | A single prototype that will not reach production |
| Provider alias instead of a pinned version | Throwaway experiments | Anything with users, tests, or audit requirements |

## Failure modes and anti-patterns

- **Leaderboard-driven selection.** A model is chosen for its public ranking and underperforms on the
  real task. Detect: no evaluation set exists. Prevent: shortlist from benchmarks, decide on your set.
- **Residency broken by the fallback.** The primary is EU-only but the fallback, or a global option
  chosen for capacity, is not. Detect: review gateway routing config against the residency decision.
  Prevent: the gateway allows only approved deployments; cloud policies block others.
- **Retirement surprise.** Calls start failing on the retirement date. Detect: an inventory of pinned
  versions with dates. Prevent: subscribe to notices; migrate in the "Migrating" state.
- **Silent model change.** An alias moves to a new version and answers change. Prevent: pin versions.
- **Overconfident cascade.** The small model's wrong answers pass the checks. Detect: the missed-wrong
  rate on the evaluation set and sampled production review. Prevent: stronger deterministic checks,
  a stricter threshold.
- **Noisy neighbour.** One application's batch job exhausts the shared provider quota. Prevent:
  per-application gateway quotas that sum to less than the provider quota.
- **Gateway as a single point of failure.** Prevent: replicas across zones, simple stages, load tests
  at peak tokens/minute, a documented bypass only for break-glass.
- **Logging everything.** Full prompts with supervisor-only chunks land in a widely readable log.
  Prevent: log metadata and chunk ids by default; full prompts only in a restricted, short-retention store.
- **Retry storms.** Rate-limit errors trigger retries at every layer. Prevent: one retry layer, at the
  gateway, with a budget ([retry amplification](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md#retry-amplification-across-layers)).

## Security considerations

- **Credentials:** provider credentials live only in the gateway's secrets store or, better, are replaced
  by workload identity federation where the provider supports it; applications authenticate to the
  gateway with their own workload identity.
- **Network:** application namespaces have no egress to provider endpoints; only the gateway does, over
  a private endpoint ([private endpoints](../networking/network-security-load-balancing-and-traffic-flow.md#private-networking-and-private-endpoints)).
- **Data terms:** review the provider's terms on retention, abuse monitoring, and use of inputs for
  training, for each platform and deployment type; they are part of GA-3, not an afterthought
  ([Data security and privacy](../security-architecture/data-security-and-privacy.md)).
- **Identity for audit:** the gateway records the end user (pseudonymous id and groups) with each call,
  so an answer can be traced to who asked and which chunks were sent.
- **Supply chain:** open-weight models are third-party artefacts: verify source, licence, and
  checksums, and prefer weight formats that cannot execute code on load (OWASP Top 10 for LLM
  Applications 2026, LLM04 Supply Chain).
- **Abuse and cost:** quotas and output caps limit unbounded consumption (LLM06:2026). Prompt injection and
  data leakage controls sit in retrieval and output handling, covered in D25.

## Performance, reliability, and cost

- **Latency:** the gateway should add a small, measured overhead; model latency dominates. Cascades
  lower mean latency and raise tail latency; size timeouts by expected output length.
- **Reliability:** define the degraded mode before the outage (GA-5: sources without a generated
  answer). Circuit-break a failing deployment at the gateway so every application benefits.
- **Capacity:** plan from peak tokens/minute per model and processing option; managed quotas are per
  model and region and can differ between deployment types.
- **Cost:** report cost per answered question, per application, and the cascade's escalation rate
  together; a falling bill with a rising missed-wrong rate is not a win.

## Hands-on lab: tune a cascade threshold

There is no batch lab for routing, so this mini-lab simulates a cascade on a synthetic evaluation set,
using only the Python standard library (tested with Python 3.14.7). Each synthetic question has a
hidden difficulty; the small model answers correctly below 0.6, the large model below 0.9, and the
cascade sees a noisy confidence signal. The numbers are invented to show the shape of the trade-off,
not any real model's behaviour.

1. Save the script as `cascade_sim.py` and run `python3 cascade_sim.py`.
2. Find the cheapest threshold whose "missed-wrong" rate meets AtlasMart's 3% target.
3. Change the noise `0.15` to `0.30` (a worse confidence signal) and run again: what happens to the
   threshold you need, and to cost?

```python
import random

# Illustrative assumptions (not measurements, not prices).
QUESTIONS_PER_DAY = 10_000
TOKENS_IN, TOKENS_OUT = 2_650, 250              # per question, from the token budget
SMALL = {"p_in": 0.1, "p_out": 0.4}             # CU per million tokens, illustrative
LARGE = {"p_in": 0.5, "p_out": 2.0}             # CU per million tokens, illustrative

def cost_per_question(rates):
    return (TOKENS_IN * rates["p_in"] + TOKENS_OUT * rates["p_out"]) / 1_000_000

# A synthetic eval set: each question has a hidden difficulty between 0 and 1.
rng = random.Random(7)
eval_set = []
for _ in range(1_000):
    difficulty = rng.random()
    small_correct = difficulty < 0.6
    large_correct = difficulty < 0.9
    # The cascade's confidence signal is noisy: it tracks difficulty, imperfectly.
    confidence = min(1.0, max(0.0, 1.0 - difficulty + rng.gauss(0, 0.15)))
    eval_set.append((small_correct, large_correct, confidence))

c_small, c_large = cost_per_question(SMALL), cost_per_question(LARGE)
print(f"cost per question: small {c_small * 1000:.3f} mCU, large {c_large * 1000:.3f} mCU")
print("policy          escalated  accuracy  missed-wrong  CU/day")

def report(name, threshold, use_small=True):
    escalated = correct = missed = 0
    for small_ok, large_ok, conf in eval_set:
        if not use_small or conf < threshold:
            escalated += 1
            correct += large_ok
        else:
            correct += small_ok
            missed += not small_ok   # wrong small-model answer that was not escalated
    n = len(eval_set)
    rate = escalated / n
    per_q = (c_small if use_small else 0.0) + rate * c_large
    print(f"{name:<15} {rate:>9.0%}  {correct / n:>8.1%}  {missed / n:>10.1%}"
          f"  {per_q * QUESTIONS_PER_DAY:>6.2f}")

report("small only", 0.0)
for t in (0.3, 0.4, 0.5, 0.6):
    report(f"cascade t={t}", t)
report("large only", 0.0, use_small=False)
```

Output of step 1, as run for this page:

```text
cost per question: small 0.365 mCU, large 1.825 mCU
policy          escalated  accuracy  missed-wrong  CU/day
small only             0%     62.5%       37.5%    3.65
cascade t=0.3         29%     80.1%       11.1%    8.87
cascade t=0.4         36%     85.0%        5.6%   10.27
cascade t=0.5         46%     88.4%        2.2%   12.08
cascade t=0.6         57%     90.0%        0.6%   14.00
large only           100%     90.6%        0.0%   18.25
```

??? question "Hint: reading the table"
    At t = 0.3 the escalation rate (29%) matches the worked example's 30% assumption and the cost is
    close to its 9.125 CU/day, but 11.1% of questions get a wrong small-model answer that was never
    escalated. The first threshold under the 3% target is t = 0.5: 46% escalated, 12.08 CU/day, still
    about a third cheaper than large only, and only 2.2 points less accurate. The cost saving in the
    worked example was optimistic; the evaluation set is what tells you how optimistic. With a noisier
    signal, you need a higher threshold for the same target, so the saving shrinks.

## Knowledge check

1. Name two reasons a public leaderboard ranking cannot decide which model AtlasMart uses.
2. What is the difference between fallback and cascading, and which problem does each solve?
3. Why does a regional endpoint not settle a data-residency requirement on its own?
4. Using the worked example's rates, at what escalation rate does the cascade stop saving money, and
   why does the cascade raise p95 latency even when it lowers the mean?
5. List four responsibilities of a model gateway and say why each belongs there rather than in every
   application.

??? success "Answers"
    1. Any two of: it measures other tasks; it uses other prompts, settings, or versions; some rank
       human preference rather than correctness; test questions may have leaked into training data;
       one number hides trade-offs such as latency and cost.
    2. Fallback switches to an alternative when the first choice fails (availability); cascading tries
       a cheap model first and escalates when checks fail (cost, with quality kept by the checks).
    3. Providers can process requests in places other than the endpoint you call, depending on the
       deployment type or profile; some documentation states regional endpoints do not guarantee
       in-region processing. The processing option must be chosen and recorded explicitly.
    4. At 80%: `3.65 + r × 18.25 = 18.25`. Escalated requests wait for both models (3.5 s in the
       example), and with 30% escalated the slowest 5% are all escalated requests.
    5. Any four, with reasons: authentication (credentials in one place), authorization (model
       allow-list per data class), quotas (protect the shared provider quota), redaction (consistent
       data protection), provider abstraction and version pinning (switch models without code
       changes), metering and logging (showback and audit), resilience (one retry layer).

## Architecture discussion questions

1. AtlasMart plans an employee-wide assistant for 3,500 people next year. Which of GA-1 to GA-6 would
   you revisit, with what new numbers, and at what volume would reserved capacity or self-hosting
   enter the comparison?
2. The chosen provider announces that the pinned large model retires in a few months, and the
   replacement is better on public benchmarks but escalation-check pass rates change. Walk through the
   migration, including the evaluation runs, the cascade threshold, and the rollout.
3. Security proposes logging every full prompt and answer for audit. What would you log instead, where,
   for how long, and who could read it, given supervisor-only chunks in some prompts?

## Summary

LLM architecture is mostly about the decisions around the model: managed API, reserved capacity, or
self-hosting; open-weight or proprietary under a licence you have read; small, large, or both behind a
router or cascade; chosen with a task-specific evaluation set, not a leaderboard. A model gateway gives
one place for identity, authorization, quotas, redaction, routing, fallback, metering, and version
pinning, which turns each model into a replaceable part. Residency means choosing the processing
option, not only the endpoint, and every pinned version needs a migration before its retirement. For
AtlasMart's support assistant: a hosted EU-processing API behind a gateway, a small-first cascade that
roughly halves cost if escalation stays near 30%, and clear triggers for revisiting self-hosting.

## Related topics

- **Before:** [LLM fundamentals](llm-fundamentals.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)
- **Alongside:** [Prompt and context engineering](prompt-and-context-engineering.md);
  [RAG platform components](../rag-and-vector-search/rag-platform-components.md) — where the gateway
  sits in a RAG platform; [Trade-offs, principles, ADRs, and architecture governance](../architecture-fundamentals/trade-offs-principles-adrs-and-architecture-governance.md);
  [Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md).
- **Next:** [agent runtimes and tool authorization](../agentic-ai/index.md);
  [GPU serving, self-hosting, and LLMOps](../ai-infrastructure-and-llmops/index.md);
  [evaluation sets, LLM-as-judge, AI observability, security, and governance](../ai-security-and-governance/index.md);
  [advanced AI architectures](../emerging-architectures/advanced-ai-architectures.md).

## References

| Source | Type | Checked |
|---|---|---|
| [Chen, Zaharia, Zou, "FrugalGPT: How to Use Large Language Models While Reducing Cost and Improving Performance" (2023)](https://arxiv.org/abs/2305.05176) | Research paper (LLM cascades) | 2026-12-04 |
| [Ong et al., "RouteLLM: Learning to Route LLMs with Preference Data" (2024)](https://arxiv.org/abs/2406.18665) | Research paper (trained routers between strong and weak models) | 2026-12-04 |
| [Liang et al., "Holistic Evaluation of Language Models" (2022)](https://arxiv.org/abs/2211.09110) | Research paper (multi-metric, multi-scenario evaluation) | 2026-12-04 |
| [Chiang et al., "Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference" (2024)](https://arxiv.org/abs/2403.04132) | Research paper (preference-based leaderboard method) | 2026-12-04 |
| [Amazon Bedrock: cross-Region inference](https://docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html) | Official docs (geographic and global inference profiles) | 2026-12-04 |
| [Microsoft Foundry: deployment types for Foundry Models](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types) | Official docs (processing location per deployment type) | 2026-12-04 |
| [Google Cloud: Gemini Enterprise Agent Platform deployments and endpoints](https://docs.cloud.google.com/gemini-enterprise-agent-platform/resources/locations) | Official docs (regional, global, and multi-region endpoints) | 2026-12-04 |
| [Amazon Bedrock: model lifecycle](https://docs.aws.amazon.com/bedrock/latest/userguide/model-lifecycle.html) | Official docs (active, legacy, end-of-life states) | 2026-12-04 |

## Review notes

- Canonical page for D21-T02. Depth: hosting choice (table and decision figure), evaluation set versus
  leaderboards, routing, fallback, cascading (arithmetic and a real-run mini-lab), the model gateway,
  access-control layers, residency and processing location, version lifecycle, and the AtlasMart ADRs.
  Defined only: open versus proprietary and licensing, large versus small models, multi-provider,
  usage restrictions, reserved capacity.
- Service names checked on 2026-12-04: Amazon Bedrock (AWS pages titled "... - Amazon Bedrock", not the
  soft-404 "Amazon Bedrock" title); Microsoft Foundry, whose page lists "Azure AI Studio / Azure AI
  Foundry" as the previous brand; Google's "Gemini Enterprise Agent Platform", whose overview calls it
  "an evolution of Vertex AI" and whose old vertex-ai documentation URLs redirect to it; OCI Generative
  AI. The Google private-path link is the VPC-wide Private Service Connect page; whether it covers the
  multi-region EU model endpoint was not checked. OCI's private path was not checked.
- Residency statements paraphrase the three linked docs as of 2026-12-04; no limits, quotas, prices,
  or notice periods are quoted. Anthropic's deprecations page (HTTP 200) is linked inline as an example
  of lifecycle states.
- New AtlasMart assumptions: small-model rates `p_in = 0.1`, `p_out = 0.4` CU per million tokens; 30%
  escalation; illustrative latencies of 1.0 s and 2.5 s; a 3% missed-wrong target; a gateway quota of
  about 100,000 input tokens/minute and 20 requests/minute per agent; an illustrative accelerator node
  at G = 10 CU/hour. ADR ids GA-1 to GA-6 are local to this page.
- The mini-lab is synthetic by design (difficulty thresholds and noise are invented) and its output is
  a real run (Python 3.14.7, seed 7). Its t = 0.5 result is used to show the worked example's 30%
  assumption is optimistic for a 3% target.
