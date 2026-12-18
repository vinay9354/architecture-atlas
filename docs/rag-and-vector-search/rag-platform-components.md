---
title: RAG platform components
description: "The services behind a production RAG system: stores, embedding and model gateways, ingestion, retrieval, identity propagation to filters, hybrid networking, CI/CD, monitoring, and cost."
domain: "Retrieval-Augmented Generation and vector search"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D22-T06
prerequisites:
  - RAG fundamentals
  - Advanced RAG patterns
  - Identity and access management
  - Hybrid connectivity and VPNs
tags:
  - rag-and-vector-search
  - rag-platform
  - model-gateway
  - access-control
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# RAG platform components

> A retrieval-augmented generation (RAG) prototype is a notebook: load files, embed, search, call a
> model. A RAG platform is a dozen components with owners: stores for documents, vectors, and
> metadata; an embedding service and a model gateway; ingestion pipelines; a retrieval service and an
> API; an authorization path that carries the user's identity all the way to the search filter; the
> network paths to private sources and to the model provider; delivery pipelines for prompts and
> indexes; and monitoring of quality, latency, and cost.

!!! abstract "Page facts"
    **Level:** Intermediate (the component list is Level 1-2; identity propagation, index delivery,
    networking, and the cost floor are Level 3) · **Status:** Draft · **Time:** 60-75 minutes ·
    **Last verified:** 2026-12-04

## Learning objectives

After this page you should be able to:

- Name the components of a RAG platform, what each owns, and which can be one product.
- Trace a user's identity from sign-in to the retrieval filter, and explain why the filter is built
  by the service from validated claims rather than by the model.
- Place sources, stores, and the model provider on a network with private endpoints and on-premises
  links, keeping data in one region when residency requires it.
- Design delivery for prompts, indexes, and pipelines with evaluation gates and blue-green index
  switches.
- Choose what to monitor and estimate a platform's monthly cost in tokens and cost units.

## Prerequisites

- [RAG fundamentals](rag-fundamentals.md) and [Advanced RAG patterns](advanced-rag-patterns.md) —
  the query paths these components serve.
- [Identity and access management](../security-architecture/identity-and-access-management.md) —
  OpenID Connect (OIDC), access tokens, groups, and workload identity.
- [Hybrid connectivity and VPNs](../networking/hybrid-connectivity-and-vpns.md) — AtlasMart's office
  VPN and the planned data-centre link used by ingestion.

## The problem this solves

The AtlasMart (fictional) support assistant prototype worked on a laptop with a folder of PDFs. Then
questions arrived that a prototype cannot answer: who may see the supervisors' refund-exception
procedure, and how does the search know? What happens when a policy is withdrawn: does the old chunk
stay searchable? Who changed the prompt last Tuesday, and did answers get worse? How does a service in
the cloud read runbooks from a wiki in the data centre, and does any text leave the EU region? What
does it cost per question? Each question maps to a component with an owner, an interface, and a
failure mode. This page names them.

## What it is

A **RAG platform** is the set of services, stores, and pipelines that turn an organization's
documents into permission-aware, cited answers, operated like any other production system.

| Component | Responsibility | Typical implementation (generic) |
|---|---|---|
| Document store | Original files and extracted text, versioned; the source for re-indexing | Object storage with versioning |
| Vector store | Embeddings of chunks for approximate nearest-neighbour search, with filterable fields | Search engine with vector fields, vector database, or a relational extension such as pgvector |
| Metadata store | Document registry: source, version, owner, access labels, chunk ids, ingestion state | Relational database |
| Embedding model service | Turns chunks and queries into vectors with one pinned model version | Hosted embedding API or self-hosted model behind the gateway |
| Ingestion orchestration | Connect, parse, chunk, embed, write, delete, and re-sync permissions | Workflow engine or queue-driven workers |
| Retrieval service | Builds the access filter, runs hybrid search, reranks, returns chunks with labels | Internal service |
| API layer | Authenticates users, orchestrates retrieval, prompting, lookups, and citations | Internal service behind the API gateway |
| LLM via a model gateway | Generation through one controlled egress: auth, quotas, logging, region pinning | Shared gateway in front of a hosted LLM API |
| Authorization | Maps identity (groups, attributes) to access labels; propagates the user's identity | Identity provider (IdP), token exchange, a policy decision point |
| Hybrid networking | Private paths to on-premises sources and to the provider | Private endpoints, VPN or dedicated link, private DNS |
| CI/CD | Versioned prompts, index builds, pipeline code, with evaluation gates | GitOps plus an evaluation job |
| Monitoring | Retrieval quality, latency per stage, freshness, cost | OpenTelemetry traces and metrics, dashboards |

## Mental model

Think of a library. Acquisitions (ingestion) receive books and catalogue them; the stacks (document
store) hold the originals; the card catalogue (metadata store) records each book's shelf, edition,
and who may borrow it; a subject index (vector store) finds books by topic; the reference desk
(retrieval service) checks your badge and searches only shelves you may see; the front desk (API)
signs you in; and the expert you consult (the LLM) is reached by a switchboard (the gateway) that
logs every call and routes it to the right building.

**Where the analogy breaks:** replacing a library's subject index does not change the books, but
replacing the embedding model invalidates every vector: all 34,000 chunks must be re-embedded into a
new index, and queries must use the same model as the index they search. And a librarian checks your
badge once at the door; a RAG platform must re-check it on every query, because badges (group
memberships) change between visits.

## Key terms

| Term | Meaning on this page |
|---|---|
| Document store / vector store / metadata store | The versioned originals and extracted text / the chunk embeddings with filterable fields / the registry of documents, versions, labels, and chunk ids |
| Embedding model service | The single endpoint that embeds chunks and queries with a pinned model version |
| Model gateway | An internal service through which all model calls pass, enforcing authentication, quotas, logging, routing, and region pinning |
| Identity propagation | Carrying the end user's identity from the front end through each service to the point where data access is decided |
| Token exchange | Swapping one token for another with a different audience or scope, as specified by OAuth 2.0 Token Exchange (RFC 8693), so a downstream service acts for the user |
| Access label | A value such as `supervisors` copied from a document's permissions onto each of its chunks for filtering |
| Index alias (blue-green index) | A stable name pointing at one physical index, switched atomically to a newly built index after it passes checks |
| Golden question set | A curated list of questions with expected sources, used to gate changes and monitor quality |
| Private endpoint | A private-address interface in your network that fronts a provider or partner service (glossary) |
| Workload identity | A short-lived credential the platform issues to a running workload instead of a stored key (glossary) |

## How it works

**Figure 1 — Containers of a RAG platform.** Query path on the left, ingestion path on the right,
shared stores and the model gateway between them.

```mermaid
flowchart TB
    U["Support agent<br/>browser"] --> API["Assistant API<br/>auth, orchestration,<br/>citations"]
    IDP["Identity provider<br/>SSO, groups"] -.->|"OIDC token"| U
    API --> RS["Retrieval service<br/>access filter, hybrid<br/>search, rerank"]
    API --> GW["Model gateway<br/>EU endpoint only"]
    API --> LK["Order lookup<br/>OMS read API"]
    RS --> VS[("Vector and keyword<br/>index")]
    RS --> MS[("Metadata store<br/>labels, versions")]
    GW --> LLM["Hosted LLM and<br/>embedding API, EU"]
    SRC["Sources: help centre,<br/>policies, carrier PDFs,<br/>runbooks, lakehouse"] --> ING["Ingestion workers<br/>parse, chunk, embed"]
    ING --> DS[("Document store<br/>versioned originals")]
    ING --> MS
    ING --> VS
    ING --> GW
```

How to read it: two paths meet in the stores. Only the gateway talks to the model provider, for both
generation and embeddings. The retrieval service is the only reader of the index on the query path,
so the access filter has one place to live.

### The three stores

- **Document store.** Keeps originals and extracted text with versions, so any index can be rebuilt
  without re-crawling sources, and a citation can show exactly the version used.
- **Vector store.** Holds chunk vectors plus filterable fields (access labels, document type,
  carrier, version) and, for hybrid search, a lexical index. AtlasMart's 34,000 chunks at an assumed
  1,024 dimensions of 4-byte floats are 34,000 × 1,024 × 4 ≈ 139 MB of raw vectors: small enough that
  the choice is about filtering, hybrid search, and operations rather than scale (index types are on
  [Embeddings and vector indexes](embeddings-and-vector-indexes.md)).
- **Metadata store.** The registry: one row per document version with source, owner, access labels,
  checksum, ingestion state, and the list of chunk ids. It answers "which chunks must I delete when
  this document is withdrawn?" and "which documents changed permissions since the last sync?".

These can be one product (a relational database with a vector extension, or a search engine that
stores the document text), but the responsibilities stay distinct. The **source system remains the
system of record** for both content and permissions; the platform holds copies that must follow it.

### Embedding service and model gateway

Index and queries must use the same embedding model version, so the version is recorded on the index
and checked at query time; changing it means a new index built in full. The **model gateway** is the
one egress to model providers. It authenticates calling workloads by workload identity, applies
per-application quotas and budgets, routes to an allowed regional endpoint (EU only for AtlasMart),
logs token counts and latency without storing prompts by default, and can fail over between allowed
deployments. Generation, query embedding, ingestion embedding, and figure descriptions all pass
through it, so a residency or cost policy is enforced in one place. Gateway and serving depth belong
to [AI infrastructure and LLMOps](../ai-infrastructure-and-llmops/index.md).

### Ingestion orchestration

**Figure 2 — Ingestion orchestration.** Connectors pull or receive changes; workers are idempotent per
document version; deletes and permission changes travel the same path as edits.

```mermaid
flowchart TB
    CH["Change signal: event,<br/>webhook, or nightly scan"] --> Q["Ingestion queue<br/>one message per<br/>document version"]
    Q --> P["Parse and OCR<br/>extract text, figures"]
    P --> CK["Chunk and attach<br/>labels, metadata"]
    CK --> EM["Embed through<br/>the gateway"]
    EM --> W["Write chunks to index,<br/>register in metadata store"]
    W --> OLD["Delete chunks of the<br/>previous version"]
    Q --> DEL["Withdrawn or<br/>permission change"]
    DEL --> UPD["Delete chunks or<br/>update labels only"]
```

How to read it: every change becomes one message keyed by document id and version, so a retry
rewrites the same chunks instead of duplicating them. A permission change does not need re-embedding:
it updates labels on existing chunks, which keeps permission sync fast. Old chunks are deleted only
after new ones are written, so a document is never briefly missing.

Two operating rules: measure **freshness lag** (source change to searchable) and **permission lag**
(group or document permission change to enforced) separately, with targets; and make full rebuilds
a routine job from the document store, because chunking or embedding changes will require them.

### Retrieval service and API layer

The **API layer** authenticates the user, classifies and routes the question, calls the retrieval
service and any lookups, assembles the prompt from retrieved chunks marked as untrusted content,
calls the gateway, checks that every citation refers to a chunk it actually supplied, and streams
the answer. The **retrieval service** builds the access filter, runs hybrid search with the filter
applied inside the query, reranks, and returns chunks with ids, labels, and versions. Keeping
retrieval a separate service gives one place to enforce access, one interface for other assistants,
and an independent scaling and release unit.

### Authorization: from the user to the retrieval filter

**Figure 3 — A request with identity propagation.** The agent's identity reaches the filter; the model
never sees or decides it.

```mermaid
sequenceDiagram
    participant A as Support agent
    participant I as Identity provider
    participant API as Assistant API
    participant R as Retrieval service
    participant X as Vector and keyword index
    participant G as Model gateway
    A->>I: Sign in with SSO and MFA
    I-->>A: OIDC tokens with group ids
    A->>API: Question plus access token
    API->>API: Validate token, issuer, audience, expiry
    API->>I: Exchange for a token with audience retrieval
    I-->>API: Downstream token, same user, narrower audience
    API->>R: Search request plus downstream token
    R->>R: Map groups to labels through the policy
    R->>X: Hybrid query with filter on labels
    X-->>R: Top chunks, all within the labels
    R-->>API: Chunks with ids, labels, versions
    API->>API: Re-check labels, build prompt
    API->>G: Prompt via workload identity
    G-->>API: Answer streamed
    API-->>A: Answer with citations
```

How to read it: two identities are in play. The user's identity (the access token, exchanged for a
retrieval-audience token as in RFC 8693) decides what may be retrieved; the API's workload identity
decides that it may call the gateway. The gateway and model never decide access: by the time text
reaches the prompt it has already been filtered.

Design points:

- **Groups to labels is a policy, not code scattered across services.** A small mapping owned by
  security (or a policy decision point) turns IdP groups into access labels. The filter is built from
  validated claims only, never from text in the question or the prompt.
- **Large group lists.** Tokens may carry only some group ids, or an indicator that there are too
  many; the retrieval service then looks up memberships from a directory cache synchronized by SCIM
  (System for Cross-domain Identity Management), with a short time to live (TTL) so removals apply
  quickly.
- **Document permissions.** Labels come from the source system's permissions at ingestion and are
  re-synced on change. Managed services increasingly do this for you: at check time Microsoft
  documented built-in document-level access control lists in Foundry IQ (Azure AI Search) and a
  "security filter" pattern for other cases, and AWS stated that document-level permissions are
  available only for Bedrock's managed knowledge bases. Verify on the current pages.
- **Lookups use the user's token**, so the OMS applies its own authorization; the assistant never
  holds a broader service credential for customer data (avoiding a confused deputy, where a
  privileged service is tricked into acting for a less-privileged caller).

### Hybrid networking

- **To the model provider:** only the gateway has egress, through a private endpoint where the
  provider offers one in the region, otherwise through an egress proxy with an allow-list of the
  provider's EU hostnames. Private DNS resolves the provider name to the private address.
- **To on-premises sources:** connectors run either in the cloud and pull over the existing private
  connectivity (site-to-site VPN or dedicated link, with conditional DNS forwarding), or as an agent
  inside the data centre that pushes changes outbound. Pull keeps one deployment model; push avoids
  opening inbound paths to on-premises systems. Either way, ingestion must tolerate the link being
  down: queue changes and alert on freshness lag.
- **Inside the cluster:** network policies allow only the API to call the retrieval service and the
  gateway, and only ingestion to write the index.

### CI/CD for prompts, indexes, and pipelines

**Figure 4 — Delivery with evaluation gates.** Prompts, pipeline code, and index builds are versioned
and gated; the index switches by alias.

```mermaid
flowchart TB
    PR["Pull request:<br/>prompt, chunking,<br/>or pipeline change"] --> EV["Offline evaluation<br/>on golden question set"]
    EV -->|"pass"| ST["Deploy to staging<br/>via GitOps"]
    EV -->|"fail"| RJ["Rejected with<br/>per-route scores"]
    ST --> BI["Build new index<br/>from document store"]
    BI --> CK["Checks: counts, labels,<br/>golden set, latency"]
    CK --> SW["Switch alias<br/>old index kept"]
    SW --> MON["Monitor in production<br/>rollback = alias back"]
```

How to read it: an index is treated like a release artifact. It is built beside the live one, checked,
then made live by moving an alias; rollback is moving it back. Prompt-only changes skip the build
step but not the evaluation gate.

Prompts live in the repository with version ids logged on every answer, so a quality change can be
traced to a commit. The golden set has questions per route and per access label, including "must not
retrieve" checks such as an agent asking about supervisor-only procedures. Evaluation methods are in
[AI evaluation](../ai-security-and-governance/ai-evaluation.md).

### Monitoring

| Signal | Examples | Why |
|---|---|---|
| Retrieval quality | Golden-set recall@k nightly; empty-result rate; share of answers with valid citations; agent feedback | Quality drifts as documents change |
| Latency per stage | p95 of auth, retrieval, rerank, time to first token, total | Finds the slow stage, not just a slow answer |
| Freshness and permission lag | Source change to searchable; permission change to enforced | Stale or over-shared content |
| Cost | Tokens in and out per question and per route; CU per day; gateway quota use | Cost follows routing and prompt size |
| Safety signals | Blocked prompts, filter-denied retrievals, citations failing the label re-check | Early warning of leaks or attacks |

Traces carry chunk ids, labels, route, and token counts, not chunk text or personal data. Deep AI
observability (token-level metrics, evaluation dashboards) is in
[AI observability](../ai-security-and-governance/ai-observability.md).

### Provider equivalents

Names checked on each owner's documentation on 2026-12-04; no limits or prices are quoted.

| Building block | AWS | Microsoft Azure | Google Cloud |
|---|---|---|---|
| Managed RAG pipeline (ingest, chunk, embed, retrieve) | Amazon Bedrock Knowledge Bases | Foundry IQ (Azure AI Search) knowledge sources and knowledge bases | RAG Engine on Gemini Enterprise Agent Platform |
| Search or vector index you configure | Amazon OpenSearch Service (k-NN search) | Foundry IQ (Azure AI Search) indexes | Vector Search (Gemini Enterprise Agent Platform) |
| Managed enterprise search application | Amazon Bedrock Knowledge Bases with managed connectors | Foundry IQ (Azure AI Search) agentic retrieval | Agent Search; Gemini Enterprise |
| Hosted model access | Amazon Bedrock | Microsoft Foundry | Gemini Enterprise Agent Platform |

Check before adopting: regional availability and residency (Google's RAG Engine overview stated at
check time that data residency controls were not supported), document-level permission support,
private networking, and which vector stores each managed pipeline can use. Open-source equivalents
for self-assembly include pgvector for PostgreSQL and search engines with vector fields.

## Worked example: AtlasMart's support assistant component map

**Context (assumptions used across this section).** 400 support agents, about 10,000 questions a day
(1,500 in the busiest hour, ≈ 0.42 per second); about 6,000 documents, 12 million tokens, about 34,000
chunks (12,000,000 ÷ 350 new tokens per chunk); access labels `all-support`, `supervisors`, and
`team-<name>`; a hosted LLM API with an EU-region endpoint and an embedding model behind an internal
model gateway; one EU region (C-4). Token use comes from the routed design on
[Advanced RAG patterns](advanced-rag-patterns.md).

### Component map on AtlasMart's platform

| Component | AtlasMart implementation | Owner |
|---|---|---|
| Document store | Versioned object storage bucket in the EU region, encrypted with a platform KMS key | Support platform team |
| Vector and keyword index | Search engine with vector and lexical fields, 2 nodes (assumption) in the EU region | Support platform team |
| Metadata store | Managed PostgreSQL, primary plus standby (assumption) | Support platform team |
| Ingestion | `support-ingest` workers on Kubernetes fed by a queue; nightly scan plus webhooks from the help-centre CMS | Support platform team |
| Sources | Help-centre articles and policies (cloud CMS), 12 carriers' terms (document management system), runbooks (wiki in the data centre, assumption), resolved-ticket summaries (from lakehouse Gold) | Content owners per source |
| Retrieval service | `support-retrieval` Deployment, 2 replicas, reranker on CPU in-process | Support platform team |
| API layer | `support-assistant-api` Deployment behind the API gateway, 2 replicas | Support platform team |
| Model gateway | Shared `model-gateway` run by the platform team; EU endpoints only | Platform team |
| Authorization | IdP groups `sg-support-agents` → `all-support`, `sg-support-supervisors` → `supervisors`, `sg-support-team-<name>` → `team-<name>` (names are assumptions) | Security team owns the mapping |
| Order lookup | `get_order_status` over the OMS read API with the agent's token | Order Management team |
| Delivery | GitOps repository for prompts, chunking config, and manifests; evaluation job in CI | Support platform team |
| Monitoring | OpenTelemetry traces and metrics into the existing stack | Support platform team |

**The lakehouse as a source.** Resolved-ticket summaries come from Gold, where customer ids are already
pseudonymized. A nightly job selects tickets resolved the day before, writes one summary document per
ticket through the gateway, runs a personal-data scrubber on the result, labels it `all-support` or a
team label by queue, and drops it into the document store as an ordinary source. The lakehouse is
never queried at answer time for live status; that is the OMS lookup's job.

**The EU constraint.** Every store, worker, log, trace, and backup is in the EU region; the gateway
allows only the provider's EU endpoint for generation and embeddings; ingestion jobs that call models
(figure descriptions, ticket summaries) go through the same gateway; nothing replicates outside the
region.

### Sizing and cost in cost units

Retrieval at peak: assume reranking 20 candidates at 20 ms of CPU each = 0.4 vCPU-seconds per
question; × 0.42 questions per second ≈ 0.17 vCPU busy. Two 1-vCPU replicas (for availability) carry
it at under 10% utilization, so the floor, not the load, sets the cost, as on
[ML infrastructure](../ai-ml-foundations/ml-infrastructure.md).

Rates: 1 vCPU-hour = 1 CU; tokens at the illustrative p_in = 0.5 and p_out = 2 CU per million, and an
embedding rate p_emb = 0.02 CU per million tokens (illustrative, as on [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md)); 730 hours and 30 days a month.

| Line | Arithmetic | CU per month |
|---|---|---|
| Search index, 2 nodes × 2 vCPU | 4 × 730 | 2,920 |
| Retrieval service, 2 × 1 vCPU | 2 × 730 | 1,460 |
| Metadata store, primary + standby, 1 vCPU each | 2 × 730 | 1,460 |
| Assistant API, 2 × 0.5 vCPU | 1 × 730 | 730 |
| Model gateway share, 0.5 vCPU | 0.5 × 730 | 365 |
| Ingestion workers, 2 vCPU-hours a day | 2 × 30 | 60 |
| LLM tokens, routed design | 20.9 CU a day × 30 | 626 |
| Evaluation: 30 runs × 200 golden questions, answer (2,700 / 300) plus a judge call (3,000 / 100) | 6,000 × (2,700 + 3,000) = 34.2 M in, 6,000 × 400 = 2.4 M out | 17.1 + 4.8 ≈ 22 |
| Embeddings: queries 300,000 × 30 tokens = 9 M; 10% of chunks re-embedded, 3,400 × 400 ≈ 1.4 M | 10.4 M × 0.02 | ≈ 0.2 |
| **Total** | | **≈ 7,643** |

Document storage, logs, and traces are priced with the provider's calculator, as on
[Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md).

Reading the table: tokens (626 + 22 + 0.2 ≈ 648 CU) are about 8.5% of the total; always-on replicas
are the rest. Per question, 7,643 ÷ 300,000 ≈ 0.025 CU. This depends on the illustrative token rates:
at ten times those rates tokens would be about 6,482 CU and roughly half of a 13,477 CU total, so
fetch real rates before deciding where to optimize. Two levers if the floor dominates: share the
search cluster and the metadata database with other assistants (with per-index access control), or
use a managed RAG service, which removes the cluster and workers but adds service charges, and must
pass the residency and document-permission checks above.

## Real-world architecture example

Organizations that run several assistants converge on a shared **retrieval platform** team: one
ingestion framework with connectors, one search cluster with an index per corpus, one model gateway,
one evaluation harness, and a documented interface ("send a user token and a query, get labelled
chunks"). Product teams own their prompts, routes, and golden sets. Case study 16
([Thornquist Legal](../end-to-end-case-studies/cs-16-enterprise-document-rag-with-access-control.md))
applies these components to document-level access control with ethical walls, and the
[enterprise RAG exercise](../system-design-exercises/enterprise-rag.md) widens AtlasMart's assistant
to all 3,500 employees and contractors.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Managed RAG service | Small team; the service supports your region, sources, and document permissions | Residency, networking, or permission needs are not met; you need custom routing |
| Assembled platform | Several assistants; custom routing, lookups, and evaluation | One small assistant and no platform team |
| Search engine with vector fields | Hybrid lexical plus vector search and rich filters in one query | Only pure vector search at very large scale is needed |
| Relational database with a vector extension | Small corpus; metadata and vectors in one transactional store | High query rates or hybrid ranking beyond what the extension offers |
| Groups in token claims | Few, stable groups per user | Users in many groups; fast revocation needed (use a directory cache with short TTL) |
| Pull connectors from the cloud | Sources reachable over existing private links | Security forbids inbound paths to on-premises systems (push instead) |
| Shared model gateway | Several AI applications; central residency, quota, and logging | A single prototype (but plan for it before production) |
| Blue-green index with alias | Any re-chunking or embedding change | Never skip: in-place rebuilds leave a half-built index live |

## Failure modes and anti-patterns

- **Permission drift.** A document's permissions change but its chunks keep old labels. Detect:
  permission lag metric; periodic reconciliation of source permissions against the metadata store.
  Prevent: permission changes as first-class ingestion events; label-only updates.
- **Orphaned chunks.** A withdrawn policy remains searchable. Detect: chunks whose document version
  is not current in the metadata store. Prevent: deletes keyed by chunk ids from the registry.
- **Embedding mismatch.** Queries embedded with a new model search an old index; results become
  nonsense without errors. Prevent: model version stored on the index and checked per query.
- **Gateway bypass.** A team calls the provider directly with a stored key, outside residency and
  quota controls. Detect: egress logs. Prevent: no egress except via the gateway; no long-lived keys.
- **Confused deputy.** The retrieval service or lookup uses its own broad identity, so any user gets
  everything. Prevent: user token propagated and enforced at the data.
- **Ungated prompt change.** A wording edit drops citation rates. Prevent: evaluation gate and prompt
  version ids on every logged answer.
- **On-premises link outage.** Runbook changes stop flowing silently. Prevent: queued changes and a
  freshness-lag alert per source.

## Security considerations

The OWASP Top 10 for LLM Applications (2026 edition at check time) names sensitive information
disclosure (LLM02:2026) and vector and embedding weaknesses (LLM09:2026), both of which this
platform's design addresses; deep AI security is in
[AI safety and security](../ai-security-and-governance/ai-safety-and-security.md).

- **Least privilege per component:** ingestion writes the index, retrieval reads it, the API reads
  neither directly; only the gateway reaches the provider; each uses workload identity.
- **Filter at the data, re-check at the edge:** labels enforced inside the search query, and the API
  re-checks the labels of every chunk before it enters the prompt.
- **Poisoning through ingestion:** whoever can write to a source can place text in answers. Restrict
  which sources are ingested, keep provenance per chunk, and scan for instruction-like text
  (indirect prompt injection).
- **Encryption and residency:** stores encrypted with platform keys in the EU region; logs hold ids
  and hashes, not chunk text or personal data; the provider's data-retention terms are reviewed
  (see [Data security and privacy](../security-architecture/data-security-and-privacy.md)).
- **Supply chain:** connectors, parsers, and OCR libraries process untrusted files; run them isolated,
  patched, and with no network access beyond what they need.

## Performance, reliability, and cost

- **Performance:** retrieval and reranking are milliseconds to a few hundred milliseconds; generation
  dominates total time, so stream answers and measure time to first token separately.
- **Reliability:** the assistant degrades rather than fails: if the reranker is down, return hybrid
  results; if the gateway's provider is unavailable, say so and offer the top documents as links;
  ingestion outages affect freshness, not answering.
- **Cost:** at illustrative rates the replica floor (about 91%) dominates, so consolidation beats
  prompt trimming; at real token rates the balance may flip. Track CU per question by route.

## Hands-on lab: access filters, pre-filter versus post-filter

[Lab 20: source citations and access filters](../labs/lab-20-citations-and-access-filters.md) builds
citations and label filters over a small AtlasMart corpus. This in-page mini-lab isolates the
platform decision: build labels from token claims, compare pre-filtering with post-filtering, and
include the permission scope in the cache key. Python 3 standard library only.

1. Save the script as `authz_filter_lab.py` and run `python3 authz_filter_lab.py`.
2. Compare the agent's pre-filter and post-filter results: how many chunks does each return?
3. Note that the agent's unrelated group `sg-choir` grants nothing: only mapped groups count.
4. Check that the two cache keys differ for the same question.

```python
import hashlib

GROUP_TO_LABEL = {"sg-support-agents": "all-support", "sg-support-supervisors": "supervisors",
                  "sg-support-team-returns": "team-returns"}            # policy, owned by security
CHUNKS = [  # (chunk id, access label, hybrid-search score): fictional
    ("refund-exceptions#1", "supervisors", 0.95), ("fraud-escalation#2", "supervisors", 0.93),
    ("refund-policy#3", "all-support", 0.91), ("returns-runbook#4", "team-returns", 0.88),
    ("carrier-07-terms#5", "all-support", 0.86), ("warehouse-runbook#1", "team-warehouse", 0.84),
    ("help-centre-returns#2", "all-support", 0.80)]

def labels_for(claims):                        # from validated token claims, never from the prompt
    return sorted({GROUP_TO_LABEL[g] for g in claims["groups"] if g in GROUP_TO_LABEL})

def ranked():
    return sorted(CHUNKS, key=lambda c: -c[2])

def pre_filter(labels, k=3):                   # filter inside the search, then take top k
    return [c[0] for c in ranked() if c[1] in labels][:k]

def post_filter(labels, k=3):                  # take top k, then filter: the anti-pattern
    return [c[0] for c in ranked()[:k] if c[1] in labels]

def cache_key(question, labels, index_version):
    scope = hashlib.sha256(",".join(labels).encode()).hexdigest()[:8]
    return f"{index_version}:{scope}:{question.strip().lower()}"

agent = {"sub": "agent-0042", "groups": ["sg-support-agents", "sg-support-team-returns", "sg-choir"]}
supervisor = {"sub": "sup-0007", "groups": ["sg-support-agents", "sg-support-supervisors"]}
for who, claims in [("agent", agent), ("supervisor", supervisor)]:
    labels = labels_for(claims)
    print(f"{who:10} labels={labels}")
    print(f"{'':10} pre-filter top3  = {pre_filter(labels)}")
    print(f"{'':10} post-filter top3 = {post_filter(labels)}")
    print(f"{'':10} cache key        = {cache_key('Can I refund a lost parcel?', labels, 'idx-v14')}")
```

Output from a run on 2026-12-04 (Python 3.14):

```text
agent      labels=['all-support', 'team-returns']
           pre-filter top3  = ['refund-policy#3', 'returns-runbook#4', 'carrier-07-terms#5']
           post-filter top3 = ['refund-policy#3']
           cache key        = idx-v14:5e451ad1:can i refund a lost parcel?
supervisor labels=['all-support', 'supervisors']
           pre-filter top3  = ['refund-exceptions#1', 'fraud-escalation#2', 'refund-policy#3']
           post-filter top3 = ['refund-exceptions#1', 'fraud-escalation#2', 'refund-policy#3']
           cache key        = idx-v14:91ba2ae4:can i refund a lost parcel?
```

??? question "Hint: what else is wrong with post-filtering besides returning one chunk?"
    The two supervisor-only chunks were ranked for the agent's query before being removed, so their
    presence shaped what was dropped, and a careless implementation might log or count them
    ("3 results, 2 hidden"), which leaks that restricted material exists. Pre-filtering never lets
    the agent's query touch them.

## Knowledge check

1. Why keep a document store when the vector store already holds the chunk text?
2. In Figure 3, which identity decides what is retrieved, and which decides that the API may call the
   model? Why must the model never decide access?
3. A document's permissions change from `all-support` to `supervisors`. Which components act, and does
   the document need re-embedding?
4. Why is an index switched by alias rather than rebuilt in place?
5. In the cost table, what dominates, and what single assumption would most change that conclusion?

??? success "Answers"
    1. To rebuild any index (new chunking or embedding model) without re-crawling sources, and to show
       the exact version cited; the source system stays the system of record.
    2. The user's identity, propagated by token exchange to the retrieval service, decides retrieval;
       the API's workload identity authorizes the gateway call. Text from the user or documents can
       manipulate a model, so access is enforced before text reaches it.
    3. The source emits a permission change; ingestion updates labels on that document's chunks via
       the metadata store's chunk list; no re-embedding is needed. Permission lag is monitored.
    4. A new index is built beside the live one, checked, and made live atomically; rollback is moving
       the alias back. In place, users would query a half-built index.
    5. Always-on replicas (about 91%); the illustrative token rates: at ten times those rates tokens
       become roughly half the total.

## Architecture discussion questions

1. A managed RAG service would remove AtlasMart's search cluster and ingestion workers. List the
   checks it must pass (EU residency, document permissions for the wiki and carrier documents, private
   networking, group-based filters) and what you would lose in routing and evaluation.
2. The enterprise-wide assistant adds HR and finance documents for 3,500 people. Do you extend the
   support index with new labels, or build a separate index per domain on the same platform? Argue
   with blast radius, permission lag, and cost.
3. The model gateway is shared by all AI applications. Who owns its quotas, how are costs shown back
   to teams, and what happens to the support assistant when another team exhausts the provider quota?

## Summary

A RAG platform separates a document store (versioned originals), a vector store (chunks with
filterable labels), and a metadata store (registry of versions, labels, chunk ids); an embedding
service with a pinned model; idempotent ingestion that carries edits, deletes, and permission changes;
a retrieval service that builds the access filter from the user's propagated identity; an API that
assembles prompts and checks citations; and a model gateway as the single, region-pinned egress.
Private endpoints and existing hybrid links reach providers and on-premises sources. Prompts and
indexes ship through evaluation gates and alias switches. Monitoring covers quality, latency per
stage, freshness, permission lag, and cost. AtlasMart's assistant costs about 7,643 CU a month at
illustrative rates, mostly replica floors.

## Related topics

- **Before:** [RAG fundamentals](rag-fundamentals.md); [Advanced RAG patterns](advanced-rag-patterns.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Hybrid connectivity and VPNs](../networking/hybrid-connectivity-and-vpns.md)
- **Alongside:** [Document ingestion and chunking](document-ingestion-and-chunking.md);
  [Embeddings and vector indexes](embeddings-and-vector-indexes.md);
  [Retrieval, hybrid search, and reranking](retrieval-hybrid-search-and-reranking.md);
  [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md) — hosted
  versus self-hosted models; [Lab 20](../labs/lab-20-citations-and-access-filters.md);
  [Case study 16](../end-to-end-case-studies/cs-16-enterprise-document-rag-with-access-control.md);
  [Enterprise RAG exercise](../system-design-exercises/enterprise-rag.md);
  [CI/CD pipeline design and deployment strategies](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md);
  [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md).
- **Next:** [agent components and tool authorization](../agentic-ai/index.md);
  [AI infrastructure, model gateway, embedding service, and LLMOps](../ai-infrastructure-and-llmops/index.md);
  [AI evaluation, observability, security, and governance](../ai-security-and-governance/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| [Retrieve data and generate AI responses with Amazon Bedrock Knowledge Bases](https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base.html) — Amazon Bedrock User Guide | Official documentation (managed RAG; managed versus vector-store knowledge bases) | 2026-12-04 |
| [Retrieval-augmented generation (RAG) in Foundry IQ (Azure AI Search)](https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview) — Microsoft Learn | Official documentation (managed retrieval, agentic retrieval) | 2026-12-04 |
| [Security filters for trimming results in Foundry IQ (Azure AI Search)](https://learn.microsoft.com/en-us/azure/search/search-security-trimming-for-azure-search) — Microsoft Learn | Official documentation (identity-based result filtering) | 2026-12-04 |
| [RAG Engine on Gemini Enterprise Agent Platform overview](https://cloud.google.com/vertex-ai/generative-ai/docs/rag-engine/rag-overview) — Google Cloud documentation | Official documentation (managed RAG, vector database choices) | 2026-12-04 |
| [RFC 8693: OAuth 2.0 Token Exchange](https://www.rfc-editor.org/rfc/rfc8693) — IETF | Standard (identity propagation to downstream services) | 2026-12-04 |
| [pgvector](https://github.com/pgvector/pgvector) — project README | Official project documentation (vector search in PostgreSQL) | 2026-12-04 |
| Patrick Lewis et al., [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401), arXiv:2005.11401 | Paper (original RAG) | 2026-12-04 |
| [OWASP Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/) — OWASP Gen AI Security Project | Standard (risk list) | 2026-12-04 |

## Review notes

- Canonical page for D22-T06. In depth: the three stores, model gateway, ingestion orchestration,
  identity propagation to retrieval filters, CI/CD with alias switches, monitoring, the component map
  and cost. Defined only: embedding model service internals and gateway internals (D24), hybrid
  networking (bullets, building on the networking pages), monitoring depth (D25).
- Provider names verified on 2026-12-04 (page titles): "Retrieve data and generate AI responses with
  Amazon Bedrock Knowledge Bases - Amazon Bedrock"; "How Amazon Bedrock knowledge bases work - Amazon
  Bedrock"; "Overview - Amazon Bedrock"; "k-Nearest Neighbor (k-NN) search in
  Amazon OpenSearch Service - Amazon OpenSearch Service"; Microsoft's pages are titled under "Foundry IQ (Azure AI Search)" (the
  trimming page title is "Security Filter Pattern - Foundry IQ (Azure AI Search)") and "What is
  Microsoft Foundry?"; Google's "RAG Engine on Gemini Enterprise Agent Platform overview", "Vector
  Search | Gemini Enterprise Agent Platform", "Agent Search" (at the generative-ai-app-builder URL),
  and "What is Gemini Enterprise?". Claims quoted from these pages: AWS limits document-level
  permissions and third-party connectors to managed knowledge bases; Microsoft offers built-in
  document-level ACL support and a security-filter pattern otherwise; Google's RAG Engine overview
  says data residency controls are not supported. Recheck all before relying on them.
- OWASP numbering follows the 2026 edition (LLM09:2026 vector and embedding weaknesses).
- New AtlasMart assumptions (labelled): 1,024-dimension embeddings (139 MB raw), 2-node search index
  at 2 vCPU each, PostgreSQL primary plus standby at 1 vCPU each, API 2 × 0.5 vCPU, retrieval 2 × 1
  vCPU, gateway share 0.5 vCPU, ingestion 2 vCPU-hours a day, reranking 20 candidates × 20 ms,
  p_emb = 0.02 CU per million tokens (shared with LLM fundamentals), 30 evaluation runs × 200 questions, 10% monthly re-embedding,
  group names `sg-support-*`, the runbook wiki in the data centre, the nightly ticket-summary job.
  Reviewer: recheck 0.17 vCPU, 7,643 CU, 648 CU (8.5%), 0.025 CU per question, and 13,477 CU at ten
  times token rates.
