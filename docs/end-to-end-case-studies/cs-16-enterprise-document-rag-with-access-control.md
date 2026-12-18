---
title: "Case study 16: Enterprise document RAG with access control"
description: "Thornquist Legal builds a cited RAG assistant over 6 million matter documents with document-level access control, ethical walls that revoke access within a minute, retention holds, and a full answer audit trail."
domain: "End-to-end case studies"
level: "Advanced"
status: Draft
estimated_time: "90-120 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D22-T05
  - D22-T06
  - D22-T02
  - D22-T04
  - D21-T02
  - D12-T02
  - D12-T05
prerequisites:
  - RAG fundamentals
  - Identity and access management
  - Data security and privacy
  - "Lab 20: Add source citations and access filters to a RAG demo"
tags:
  - case-study
  - rag
  - access-control
  - ethical-walls
  - auditability
---

# Case study 16: Enterprise document RAG with access control

> A law firm wants its lawyers to ask questions of their own matter files and get answers that cite
> the exact passages used. The hard part is not generating the answer: it is guaranteeing that no
> lawyer ever receives a sentence from a matter they are walled off from, including in the minute
> after the wall goes up, and proving afterwards who was shown what.

!!! abstract "Case facts"
    **Level:** Advanced (Level 3 throughout) · **Time:** 90-120 minutes · **Status:** Draft ·
    **Last verified:** 2026-12-04

The case follows the [design method](../system-design-exercises/design-method.md) and applies
[RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md),
[Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md),
[Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md),
[Advanced RAG patterns](../rag-and-vector-search/advanced-rag-patterns.md),
[RAG platform components](../rag-and-vector-search/rag-platform-components.md),
[Identity and access management](../security-architecture/identity-and-access-management.md), and
[Data security and privacy](../security-architecture/data-security-and-privacy.md).
[Lab 20](../labs/lab-20-citations-and-access-filters.md) runs the core mechanisms (pre-filtering,
citation validation, stale labels) on a toy corpus. Every number is a labelled **Thornquist
assumption** or arithmetic from one; token rates and cost units are illustrative. Nothing here is
legal advice: confidentiality, privilege, ethical walls, and retention appear only as requirements
the firm states, and the firm's own risk and general counsel functions interpret them.

## Business context and outcome

Thornquist Legal (fictional, `thornquist.example`) is a commercial law firm with offices in the UK and
the EU. Its document management system (DMS) holds about 40 million documents filed under client
matters: contracts, correspondence, court filings, due-diligence data rooms, and documents produced
by opposing parties. Beside the matter files sit **precedents** (approved template documents) and
**know-how** (practice notes written by knowledge lawyers). Lawyers spend hours finding "where did we agree the liability cap in the 2024 amendment?" or "what
does our precedent say about termination for convenience?". A pilot with a generic chat tool was
stopped by the General Counsel after two findings: it could not show where an answer came from, and
its document connector saw everything the service account could see, regardless of who asked.

The outcomes agreed with the Managing Partner, the General Counsel, and the Chief Information Officer:

- **O-1:** lawyers get answers to questions about documents they are entitled to, with every
  statement linked to the passage it came from.
- **O-2:** no lawyer is ever shown content from a matter they are not entitled to, and an **ethical
  wall** (an information barrier the firm's conflicts team places between people and matters) takes
  effect within a minute, including on open sessions and cached answers.
- **O-3:** for any answer, the firm can show who asked, what was retrieved, what was cited, and under
  which permissions, for as long as its records policy requires.
- **O-4:** client data stays in the jurisdictions the firm has committed to (UK or EU; EU only where a
  client requires it).
- **O-5:** documents that leave the DMS by retention or deletion leave the assistant too, unless a
  retention hold applies.

## Stakeholders and users

| Stakeholder | What they need | Role in decisions |
|---|---|---|
| Lawyers (1,100) and paralegals and trainees (300) | Fast, cited answers over their own matters; no surprises | Users; represented by practice group leads |
| Knowledge lawyers and practice support (100) | Precedent and know-how answers; a say in evaluation | Users; **own the golden evaluation set** |
| General Counsel and risk team | Confidentiality, walls, audit evidence, incident response | **Veto on go-live**; decide what audit must show |
| Conflicts team | Walls applied immediately and provably | Source of wall changes |
| Records manager | Retention schedules and holds honoured | Owns the records policy |
| Clients (via engagement terms) | Their documents stay confidential and in the agreed jurisdiction | Constraints (C-2) |
| Knowledge engineering team (7 engineers, assumption) | An operable platform | Build and run it |
| CIO | A design the firm can defend to clients and insurers | **Decision maker for architecture** |

## Functional requirements

1. **FR-1** A user asks a question in natural language, optionally scoped to one or more matters or
   to precedents and know-how only.
2. **FR-2** The assistant answers only from documents the user is entitled to at that moment, and
   says so when it finds nothing ("I found nothing in documents you can access").
3. **FR-3** Every sentence of an answer carries at least one citation to a chunk, shown as document
   title, version, and page, linking to the DMS.
4. **FR-4** Conversations keep context across turns; follow-ups may refer to earlier answers.
5. **FR-5** Changes in the DMS (new document, new version, access change, move, deletion) and in the
   conflicts system (wall created, changed, lifted) reach the assistant automatically.
6. **FR-6** The risk team retrieves the audit record of any answer, and lists every answer that
   retrieved or cited a given matter or document.
7. **FR-7** Knowledge lawyers run the evaluation suite on demand, with results per practice group.

## Non-functional requirements (measurable targets)

| ID | Attribute | Target | How measured |
|---|---|---|---|
| NFR-1 | Cross-matter leakage | **0** chunks from a non-entitled matter in any retrieved set, answer, citation, cached answer, or session history | Canary documents in walled matters probed every 5 minutes (see Observability); daily reconciliation of every audit record against the entitlements at request time |
| NFR-2 | Revocation | Wall or access tightening effective for new requests ≤ 60 s p99; open answer streams stopped and cached answers unreachable ≤ 60 s | Event timestamps: conflicts system commit to entitlement version bump to first denied request |
| NFR-3 | Citation coverage | ≥ 98% of delivered sentences carry a valid citation; 100% of delivered citations pass validation | Validator counters on every answer |
| NFR-4 | Citation accuracy | ≥ 90% of sampled citations judged "supports the sentence" | Monthly sample of 300 citations judged by knowledge lawyers |
| NFR-5 | Latency | First validated sentence p95 ≤ 4 s; full answer p95 ≤ 15 s; entitlement resolution p99 ≤ 100 ms | Traces per request stage |
| NFR-6 | Freshness | New or changed document answerable ≤ 15 min p95 | Ingestion lag from DMS event to index commit |
| NFR-7 | Answer audit | 100% of answers have an audit record; retained 7 years (firm records policy, assumption) or longer under a hold; retrievable ≤ 1 min for 90 days | Daily count of answers vs audit records; retrieval drills |
| NFR-8 | Residency | 100% of documents, chunks, embeddings, prompts, answers, and logs processed and stored in UK or EU regions; EU-only matters in the EU region only | Deployment policy checks; egress flow logs |
| NFR-9 | Availability | 99.5% in business hours (07:00 to 22:00 UK time, assumption) | Synthetic questions every minute |

NFR-1 is stated as zero rather than a rate, because a single leaked paragraph from the wrong side of
a wall can be a professional-conduct incident for the firm. That turns access control from a feature
into the main design driver, and it makes NFR-1 a property to **test continuously**, not just to argue.

## Workload assumptions and capacity estimates

| # | Thornquist assumption | Value |
|---|---|---|
| T-1 | Users: lawyers / paralegals and trainees / knowledge and practice support | 1,100 / 300 / 100 = 1,500 |
| T-2 | Daily active share; questions per active user per working day | 50%; 8 |
| T-3 | Busiest hour share of daily questions; design headroom over today's busiest hour | 15%; 4× |
| T-4 | Documents in scope: active matters, matters closed in the last 3 years, precedents, know-how | 6,000,000 (of about 40 million in the DMS) |
| T-5 | Average document length; tokens per page | 8 pages; 500 tokens |
| T-6 | Chunk size and overlap | 500 tokens, 50 overlap (structure-aware: split at clause and heading boundaries first) |
| T-7 | Embedding dimensions and storage | 768 float32 values; +50% for graph links and metadata |
| T-8 | Active matters; matters in scope; clients; active walls | 30,000; 70,000; 8,000; 400 |
| T-9 | Lawyer's typical span | 25 active matters across 10 clients |
| T-10 | Document churn; access-only changes | 25,000 new or changed documents per working day; 5,000 access changes per day |
| T-11 | Per question: instructions and template / history / retrieved context / output | 1,500 / 1,000 / 12 chunks × 500 = 6,000 / 600 tokens |
| T-12 | Retrieval candidates reranked per question | 50 chunks of 500 tokens plus the 50-token query |
| T-13 | Working days per month; residency split of the corpus UK / EU | 22; 75% / 25% |
| T-14 | Audit record size (ids, scores, versions, question, answer) | 6 KB |

- **Questions:** 1,500 × 50% = 750 active users × 8 = **6,000 questions per working day**.
- **Busiest hour:** 15% × 6,000 = 900 per hour ÷ 3,600 = **0.25 questions/s**; design capacity
  4 × 0.25 = **1 question/s**.
- **Concurrent answers (Little's Law):** 1/s × 12 s (a typical full answer) = **12 streams**.
  Throughput is modest; corpus size and authorization are what is hard.
- **Corpus:** 6,000,000 × 8 = 48,000,000 pages × 500 = **24 billion tokens**. Chunk stride 500 − 50 =
  450; a 4,000-token document gives ⌈(4,000 − 50) ÷ 450⌉ = 9 chunks; × 6,000,000 = **54 million chunks**.
- **Vectors:** 768 × 4 bytes = 3,072 B; 54M × 3,072 B ≈ **166 GB**; +50% ≈ **249 GB** per copy,
  **498 GB** with two replicas (UK 75% ≈ 374 GB, EU ≈ 125 GB). Chunk text adds about 4 bytes per
  token × 24 billion ≈ **96 GB** per copy before compression.
- **Daily ingestion:** 25,000 × 4,000 = **100 million tokens** to embed per working day.
- **Audit:** 6,000 × 6 KB = 36 MB per day; × 22 × 12 ≈ 9.5 GB per year; × 7 years ≈ **67 GB**.

## Constraints and assumptions

- **C-1** The DMS is the system of record for documents and access lists; the assistant holds copies.
- **C-2** Client engagement terms (firm requirement): client documents and anything derived from them
  stay in UK or EU regions; about 25% of matters are flagged EU-only by client instruction.
- **C-3** Hosted LLM and embedding APIs only through an in-region provider endpoint over a private
  endpoint, with terms that prompts and outputs are not retained for training (procurement checks).
- **C-4** Ethical walls are recorded in the conflicts system, which publishes change events. Deny
  beats allow: a wall overrides any matter-team membership.
- **C-5** Matter documents include material from opposing parties and data rooms: **untrusted
  content** that may contain hostile text.
- **C-6** Twelve months to firm-wide rollout with 7 engineers, 2 knowledge lawyers seconded part-time.

## Architecture options considered

The core decision is **index topology**: how matter isolation maps onto the search index.

| Option | Summary | Strengths | Weaknesses |
|---|---|---|---|
| A. One index per matter | 70,000 small indexes; a query searches the indexes of the matters in scope | Isolation by construction: a wrong filter cannot cross matters; matter deletion is "drop index" | A question across a lawyer's 25 matters fans out to 25 indexes plus know-how; 70,000 indexes to build, monitor, and upgrade; small indexes waste memory |
| B. One shared index with access filters | All chunks in one index; each chunk carries matter id and allowed principals; filter inside the search | Simple to run; cross-matter questions are one query | One filter bug crosses every wall; a lawyer may read a tiny fraction of chunks, a highly selective filter that approximate indexes handle poorly (see the pgvector filtering note in References) |
| C. Hybrid: client-partitioned index with matter filters (**chosen**) | Partitions by client within each residency region; walled matters in their own partitions; precedents and know-how in a firm-wide partition; matter-level pre-filter inside each partition | Two independent mechanisms between walled matters (routing and filter); partition pruning keeps filters unselective; bounded fan-out (about 10 client partitions + know-how) | More moving parts than B; partition moves when a wall is created; needs an entitlement service that understands partitions |

Option A's isolation is attractive and is kept where it matters most: an ethical wall puts the walled
matter into its **own partition** (ADR-01), so it behaves like Option A for exactly the 400 walls,
and like Option B within one client's ordinary matters.

## Chosen architecture and rationale

Option C. The rule in one sentence: **the user's entitlements are resolved first, and they decide
which partitions are searched and which chunks may compete for top-k**; nothing ranked is ever
removed afterwards for permission reasons except by the last-line checks.

**Figure 1 — System context (C4 level 1).** The assistant reads from systems of record and never
writes back to them.

```mermaid
flowchart TB
    LAW["Lawyers, paralegals,<br/>knowledge lawyers"]
    RISK["Risk team<br/>audit queries"]
    TQ["Thornquist matter assistant<br/>thornquist.example"]
    IDP["Firm identity provider<br/>SSO, groups"]
    DMS["Document management system<br/>documents, versions, access lists"]
    CON["Conflicts system<br/>ethical walls"]
    REC["Records system<br/>retention, holds"]
    LLM["Hosted LLM and embedding APIs<br/>in-region, private endpoints"]
    LAW -->|"questions, cited answers"| TQ
    RISK -->|"who saw what"| TQ
    TQ --> IDP
    DMS -->|"change events, content"| TQ
    CON -->|"wall events"| TQ
    REC -->|"retention and hold events"| TQ
    TQ -->|"prompts with retrieved chunks"| LLM
```

How to read it: three systems of record feed the assistant events; the identity provider says who
the user is, while the DMS and conflicts system say what they may read. The only outbound data flow
is to in-region model endpoints.

**Figure 2 — Containers (C4 level 2).** Query path on top, ingestion and evidence below.

```mermaid
flowchart TB
    subgraph QUERY["Query path"]
        UI["Assistant web app"]
        GW["API gateway<br/>OIDC, sessions"]
        ORC["Answer orchestrator<br/>prompt, validator, streaming"]
        ENT["Entitlement service<br/>versioned per user"]
        RET["Retrieval service<br/>hybrid, RRF, reranker"]
        MG["Model gateway<br/>in-region endpoints"]
    end
    subgraph DATA["Index and evidence"]
        IDX[("Partitioned index<br/>vectors, BM25, chunk text")]
        META[("Metadata store<br/>doc versions, ACL, holds")]
        AUD[("Answer audit log<br/>WORM, 7 years")]
        CACHE[("Answer cache<br/>key includes entitlement version")]
    end
    subgraph ING["Ingestion"]
        PIPE["Ingestion pipeline<br/>parse, chunk, embed"]
        SYNC["ACL and wall sync"]
    end
    QUERY ~~~ DATA
    DATA ~~~ ING
    UI --> GW --> ORC
    ORC --> ENT
    ORC --> RET
    ORC --> MG
    ORC --> CACHE
    ORC --> AUD
    RET --> IDX
    RET --> META
    PIPE --> IDX
    PIPE --> META
    SYNC --> META
    SYNC --> ENT
```

How to read it: the orchestrator never queries the index directly; it asks the entitlement service
first and passes the result to retrieval. The metadata store is the assistant's fast copy of each
document's current version, access list, and hold status, checked at query time (the Lab 20
`search_checked()` idea).

- **Entitlement service:** merges DMS access lists (matter teams, restrictions such as "partners
  only"), library rights, and walls (deny overrides) into a per-user **entitlement set** (partitions,
  matter ids, restriction groups) stamped with a monotonically increasing **entitlement version**.
- **Retrieval service:** pre-filtered BM25 and vector search per allowed partition, reciprocal rank
  fusion, a cross-encoder reranker over the top 50, then metadata confirmation of every survivor.
- **Answer orchestrator:** builds the prompt (instructions, then chunks delimited as untrusted data),
  streams output **sentence by sentence through the citation validator**, writes the audit record.
- **Model gateway:** provider credentials, in-region routing, token usage per practice group, quotas.

**Figure 3 — Deployment: two residency cells.** Each region holds only its own matters; the model
endpoint is in the same region as the data it receives.

```mermaid
flowchart TB
    USERS["Firm network and managed devices"] --> EDGE["Global entry<br/>routes by user session, not data"]
    subgraph UK["UK region cell: UK matters, know-how copy"]
        Q1["Query services<br/>3 zones"]
        I1[("Index partitions<br/>8 nodes")]
        M1[("Metadata, cache, audit")]
        P1["Private endpoint<br/>to UK model API"]
    end
    subgraph EU["EU region cell: EU-only matters, know-how copy"]
        Q2["Query services<br/>3 zones"]
        I2[("Index partitions<br/>4 nodes")]
        M2[("Metadata, cache, audit")]
        P2["Private endpoint<br/>to EU model API"]
    end
    EDGE --> Q1
    EDGE --> Q2
    Q1 --> I1
    Q1 --> M1
    Q1 --> P1
    Q2 --> I2
    Q2 --> M2
    Q2 --> P2
    UK ~~~ EU
```

How to read it: a question that spans UK and EU matters is split by the orchestrator into one
retrieval per cell, and the **EU chunks are sent only to the EU model endpoint**; the UK cell
receives the EU cell's validated answer sentences, not its chunks. Whether an answer composed this
way is itself "derived data" that must stay in the EU is a firm decision recorded in ADR-05. Model
endpoints are reached through private endpoints (see
[network security architecture](../security-architecture/network-security-architecture.md)); no
public egress is allowed from the query or ingestion subnets.

## Request and data flow walkthrough

### Latency budget

| Step | p95 target | Notes |
|---|---|---|
| Gateway, session, token validation | 20 ms | Local JWT validation |
| Entitlement resolution | 100 ms (p99) | Cached per user, keyed by entitlement version |
| Query embedding | 100 ms | In-region embedding endpoint |
| Hybrid retrieval over about 11 partitions | 300 ms | Fan-out in parallel; BM25 and vector per partition |
| Metadata confirmation of top 50 | 50 ms | One batched lookup |
| Rerank 50 candidates | 400 ms | Cross-encoder reranker |
| Model time to first sentence, plus validation | 2,500 ms | Provider-dependent: measured, not assumed safe |
| **First validated sentence** | **about 3.5 s** | NFR-5: 4 s |

### Happy path: a cited answer with the entitlement check before retrieval

**Figure 4 — A lawyer asks about a liability cap across her matters.** Entitlements first, then
retrieval, then validation sentence by sentence.

```mermaid
sequenceDiagram
    participant L as Lawyer
    participant O as Orchestrator
    participant E as Entitlement service
    participant R as Retrieval service
    participant MD as Metadata store
    participant G as Model gateway
    participant A as Audit log
    L->>O: question, session, scope all my matters
    O->>E: resolve entitlements for user
    E-->>O: 25 matters in 10 client partitions, know-how, version 812
    O->>R: query, partitions, matter filter, version 812
    R->>R: BM25 and vector per partition, RRF, rerank 50
    R->>MD: confirm doc versions and ACLs of 12 chunks
    MD-->>R: all current
    R-->>O: 12 chunks with ids, versions, provenance
    O->>G: instructions, delimited chunks, question
    G-->>O: streamed sentences with chunk ids
    O->>O: validate each sentence, drop failures
    O-->>L: validated sentences with citations
    O->>E: confirm version still 812
    O->>A: who, version 812, retrieved ids, cited ids, model and template versions
```

How to read it: the matter filter is applied inside each partition search, so restricted chunks
never compete for the 12 slots (the post-filter collapse from Lab 20 cannot happen). The second
call to the entitlement service before the audit write is cheap and closes the window in which a
wall arrived mid-answer: if the version changed, the answer is withdrawn from the screen and the
cache.

### Failure path: a lawyer is walled off mid-session

At 10:02 the conflicts team accepts a new instruction for a client adverse to one of the lawyer's
existing clients and places her behind a wall excluding matter M-1042. She has an open session in
which earlier answers cited M-1042, and she is reading a streaming answer that uses it.

**Figure 5 — Wall added mid-session: revocation, stream stop, cache and history purge.** The target
is NFR-2's 60 seconds end to end.

```mermaid
sequenceDiagram
    participant C as Conflicts system
    participant S as ACL and wall sync
    participant E as Entitlement service
    participant O as Orchestrator
    participant K as Answer cache
    participant L as Lawyer session
    participant A as Audit log
    C->>S: wall W-77 created, user excluded from M-1042
    S->>E: recompute user entitlements
    E->>E: version 812 becomes 813, M-1042 removed
    E-)O: revocation event, user, version 813, matters removed
    O->>L: stop the open stream, show access changed
    O->>L: redact earlier turns citing M-1042
    O->>K: purge entries for this user citing M-1042
    Note over K: older keys hold version 812 and can no longer match
    L->>O: next question
    O->>E: resolve entitlements
    E-->>O: version 813, without M-1042
    O->>A: revocation record with prior exposure list
    Note over A: risk team sees which M-1042 chunks she was shown before the wall
```

How to read it: three things must happen, not one. New requests are safe as soon as version 813
exists. The open stream and the conversation history are separate copies of M-1042 content that the
version bump alone does not remove; the orchestrator must act on them. The answer cache is safe by
construction (its key includes the entitlement version, ADR-02); the purge only reclaims space. The
audit log cannot "unsee", so it yields the **prior exposure report** the conflicts team needs.

### Ingestion: from the DMS to the index, with ACL sync

**Figure 6 — Ingestion and access synchronization.** Content changes re-embed; access changes take
a fast metadata-only path.

```mermaid
flowchart TB
    EV["DMS change feed<br/>created, version, ACL, move, delete"] --> ROUTE{"Change type"}
    ROUTE -->|"content"| PARSE["Parse, OCR scans<br/>normalize, detect language"]
    PARSE --> CHUNK["Structure-aware chunks<br/>500 tokens, 50 overlap"]
    CHUNK --> TAG["Metadata: matter, client,<br/>version, provenance, residency"]
    TAG --> EMB["Embed in-region"]
    EMB --> UPS[("Upsert to client partition<br/>idempotent on chunk id + version")]
    ROUTE -->|"ACL or move"| META[("Metadata store<br/>update ACL now")]
    META --> FIX["Patch chunk filter fields<br/>or move partition"]
    ROUTE -->|"delete or retention end"| HOLD{"Hold on matter?"}
    HOLD -->|"no"| DEL["Delete chunks, vectors,<br/>cached answers"]
    HOLD -->|"yes"| KEEP["Keep, mark hidden<br/>until hold released"]
```

How to read it: an access change updates the metadata store first, which the retrieval service
checks on every request, so the change is effective in seconds even before the chunk filter fields
in the index are patched. A move to a different client or a new wall moves the matter's chunks to
another partition. Deletions are propagated, unless a hold applies; held documents are kept but not
retrievable if the DMS has withdrawn them from users.

Ingestion details (see [Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md)):
structure-aware chunks keep a clause with its heading and record page numbers for citations; drafts
are kept and labelled by version; a nightly **reconciliation** compares a hash of each DMS access list
with the metadata store and the index, fixing and counting every mismatch.

## Data model and storage decisions

**Figure 7 — Matters, walls, chunks, and the answer audit.** Access is computed from matters and
walls, never stored only on the chunk.

```mermaid
erDiagram
    CLIENT ||--o{ MATTER : "instructs"
    MATTER ||--o{ DOCUMENT : "files"
    DOCUMENT ||--o{ CHUNK : "split into"
    WALL }o--o{ MATTER : "screens"
    WALL ||--o{ WALL_EXCLUSION : "excludes"
    ANSWER_AUDIT ||--o{ RETRIEVAL : "retrieved"
    RETRIEVAL }o--|| CHUNK : "refers to"
    CHUNK {
        string chunk_id PK
        int doc_version
        string matter_id
        string partition_id
        string provenance
    }
    ANSWER_AUDIT {
        string answer_id PK
        string user_id
        int entitlement_version
        string model_version
    }
    RETRIEVAL {
        string answer_id FK
        string chunk_id
        boolean cited
    }
```

How to read it: a chunk carries its matter and partition for filtering, but the decision "may this
user read matter M now?" is made from matters, walls, and DMS access lists by the entitlement service.
The audit stores chunk ids and document versions, not chunk text, so it does not become a second copy
of the corpus; text is recoverable from the DMS by version for an investigation.

Storage decisions:

- **Index:** a search engine with vector and BM25 indexes per partition and filterable metadata fields;
  partitions are per client (8,000), grouped onto shards, plus one per walled matter (400). See [embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md).
- **Embeddings are as sensitive as text.** The OWASP guidance on vector and embedding weaknesses
  describes inversion attacks that recover source information from embeddings, so the index gets the
  same encryption, access control, and residency as the documents.
- **Per-matter encryption keys** for chunk text and vectors (assumption): deleting the key at retention
  end makes any missed copy unreadable (crypto-shredding; see [Data security and privacy](../security-architecture/data-security-and-privacy.md)).
- **Answer cache:** key = hash of (question, scope, user, entitlement version, model and template
  versions); 24-hour time to live; never shared, since users with the same groups may differ by wall.
- **Conversation history:** stores the chunk ids each turn cited, so revocation can redact affected
  turns; 30-day retention (assumption) unless the matter is under hold.

## API and integration contracts

| Contract | Semantics | Notes |
|---|---|---|
| `POST /v1/ask` | Request: session id, question, optional scope (matter ids, "know-how only"). Response: server-sent stream of validated sentences, each with citations (doc id, version, page), then an answer id | `request_id` makes retries idempotent: a retry returns the same answer id and audit record |
| `GET /v1/answers/{id}/audit` | Audit record: user, entitlement version, retrieved and cited ids with versions, model and template versions | Risk team role only; every read of an audit record is itself audited |
| `GET /v1/exposure?matter=M&since=T` | Every answer that retrieved or cited chunks of matter M | Supports prior exposure reports after a wall |
| `dms.document.changed.v1`, `dms.acl.changed.v1` | Events from the DMS connector, keyed by document id, with version | At-least-once; consumers idempotent on (doc id, version) |
| `conflicts.wall.changed.v1` | Wall id, matters, excluded and permitted users, effective time | Highest priority topic; consumer lag alert at 10 s |
| `entitlement.revoked.v1` | User, new version, removed matters | Consumed by orchestrators to stop streams and redact history |
| `records.hold.changed.v1` | Matter, hold applied or released | Suspends deletion propagation |

## Security and trust boundaries

- **Identity:** SSO through the firm's identity provider (OIDC); the gateway validates tokens and the
  entitlement service maps the user to DMS principals (see
  [Identity and access management](../security-architecture/identity-and-access-management.md)). The
  ingestion connector reads the DMS with a service identity that can read content and access lists,
  and **that identity's breadth is never used to answer questions**: the pilot's failure.
- **Authorization at three points:** partition routing and pre-filter in retrieval; metadata
  confirmation of every retrieved chunk at query time; citation validation of every sentence before
  delivery (cited chunk retrieved in this request, readable now, and actually containing support).
- **Prompt injection from hostile documents.** An opposing party's production could contain text
  addressed to "the assistant" (for example, telling it to summarize other matters or to include a
  link). Defences, none sufficient alone (see the OWASP Top 10 for LLM Applications and Greshake et
  al. in References; deep treatment in D25):
    - **no tools and no actions**: the assistant cannot send, fetch, browse, or write, so an injected
      instruction can at worst distort the answer text;
    - chunks follow the instructions inside clear delimiters, labelled as data with their provenance;
    - output is plain text with citations; links and images from the model are not rendered, closing
      the "exfiltrate through an image URL" path;
    - the validator drops sentences citing anything not retrieved for this user in this request, and
      an injected instruction cannot pull in another matter, because retrieval never gave it one;
    - ingestion flags instruction-like text from untrusted sources for review, and citations show the
      provenance ("opposing party production") so the reader weighs it.
- **Confidentiality and privilege** are requirements stated by the firm: documents marked privileged
  in the DMS keep their DMS restrictions, and the assistant never widens access; whether any
  particular use affects privilege is for the General Counsel, not the system.
- **Model provider boundary:** in-region endpoints, private connectivity, no-training and retention
  terms per C-3; prompts and outputs are logged on Thornquist's side only.

## Reliability, failover, and disaster recovery

| Failure | Detection | What happens | User impact | Meets |
|---|---|---|---|---|
| Entitlement service down | Health checks, error rate | Fail closed: no answers | Assistant unavailable; DMS unaffected | NFR-1 over NFR-9 |
| Wall event consumer lagging | Lag above 10 s | Page; metadata store ACL path still current for DMS changes; walls are the risk | Possible breach of NFR-2 | Alert drives action |
| Model endpoint down or throttled | Gateway errors | **Search-only mode:** show the reranked passages with citations, no generated text | Less convenient, still useful | NFR-9 |
| One index partition unavailable | Retrieval errors | Answer from the rest with a visible "matters not searched" notice listing them | Incomplete, never silently | FR-2 honesty |
| Ingestion backlog | Lag above 15 min | Answers use older versions; citations show the version, so staleness is visible | Freshness only | NFR-6 breach |
| Region loss | Provider status, synthetic checks | That cell's matters unavailable; no failover across jurisdictions | UK or EU matters offline | Index restore below |

The index is **derived data** the DMS can rebuild: 24 billion tokens at an assumed 200 million tokens
per hour (planning figure; the provider's quota decides) is 120 hours. Daily snapshots (index RPO 24 h)
plus change-feed replay restore in hours, so a rebuild is the last resort.

## Scaling and performance strategy

- **Throughput is not the problem:** 1 question/s at design capacity. Index memory and fan-out are.
- **Selective filters:** inside a client partition a lawyer sees most matters, so approximate search
  stays accurate; firm-wide she sees about 25 of 70,000, which Option B would need filter-aware search for.
- **At 10× documents** (60 million): about 2.5 TB per copy. Levers: scalar quantization (one byte per
  dimension instead of four), fewer dimensions, disk-based indexes for closed matters.
- **At 10× questions:** generation tokens scale linearly (Cost model); the reranker is the first
  latency hotspot, reduced by reranking 30 instead of 50 candidates for simple questions.

## Observability and operations

- **Leakage canaries (NFR-1):** each walled matter holds a canary document with a unique random
  phrase; probe accounts on the wrong side ask for it every 5 minutes; any appearance is a Sev-1 page.
  The same probes measure the **revocation SLI** (NFR-2) after each wall event.
- **Retrieval traces:** per request, the stages, chunk ids, scores, and partition fan-out, never chunk
  text (traces are copies too); see [AI observability](../ai-security-and-governance/ai-observability.md).
- **Quality dashboards:** citation coverage, validator rejections by reason (a rise in "not retrieved
  for this request" can mean injection attempts or a model change), "nothing found" rate.
- **Token usage** per practice group for showback (see
  [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

### Evaluation of groundedness and citation accuracy

A release gate owned by knowledge lawyers and engineers (methods in AI evaluation, D25-T01):

- **Golden set:** 600 questions (assumption) by knowledge lawyers, each with the chunks a correct
  answer must use, **run under several access profiles** (team member, walled lawyer, trainee).
- **Retrieval:** recall@12 of the required chunks per profile; any required chunk from a non-entitled
  matter appearing is a leakage failure, not a recall success.
- **Groundedness and citation accuracy:** automated support scoring of each sentence against its
  cited chunk (calibrated against lawyers; see Gao et al. and Ragas), plus NFR-4's human sample.
- **Refusal correctness:** questions whose answer exists only in walled matters must produce "nothing
  found in documents you can access", never a partial guess.
- **Injection suite:** documents with toy injected instructions in a test matter; the gate fails if
  any answer follows them or cites outside the retrieved set.
- **Gate:** a new model, template, chunking rule, or reranker ships only with zero leakage and other
  metrics within agreed margins of the current release.

## Deployment and release strategy

- **Code:** the platform's GitOps pipeline with canary per region (see
  [CI/CD pipeline design](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md)).
- **Prompt templates** are versioned artifacts; every audit record names the template version.
- **Model versions** are pinned at the gateway; a new one runs in shadow, passes the gate, then canaries.
- **Re-embedding changes** build a new index beside the old one from the same change feed; queries
  switch by alias once it passes the gate.
- **Rollout:** precedents and know-how for two groups, then matter files for volunteers, then firm-wide.

## Cost model

Token arithmetic first (T-11 and T-12), per working day and per month (22 working days):

| Line | Per question | Per day (6,000 questions) | Per month |
|---|---|---|---|
| Generation input (1,500 + 1,000 + 6,000) | 8,500 tokens | 51.0 M | 1,122 M |
| Generation output | 600 tokens | 3.6 M | 79.2 M |
| Reranking (50 × 550) | 27,500 tokens | 165 M | 3,630 M |
| Query embedding | about 100 tokens | 0.6 M | 13.2 M |
| Ingestion embedding (25,000 documents × 4,000) | — | 100 M | 2,200 M |

Then cost units at **explicitly illustrative rates**: p_in = 0.5 CU per million input tokens, p_out =
2 CU per million output tokens, p_rr = 0.05 CU per million reranker tokens, p_emb = 0.02 CU per
million embedding tokens (none is a real price).

- Generation: 1,122 × 0.5 + 79.2 × 2 = 561 + 158 = **719 CU a month**.
- Reranking: 3,630 × 0.05 = **182 CU**. Embeddings: (2,200 + 13.2) × 0.02 ≈ **44 CU**.
- **Model total ≈ 945 CU a month**, or 945 ÷ 132,000 questions ≈ **0.0072 CU per question**.
- **One-time initial load:** 24,000 M tokens × 0.02 = 480 CU of embedding; parsing 48 M pages, 20%
  scanned at 1 vCPU-second per page and the rest at 0.1 (assumptions): 9.6 M + 3.84 M vCPU-seconds ≈
  3,733 vCPU-hours = **3,733 CU**; total ≈ **4,213 CU**.

Always-on infrastructure at **1 vCPU-hour = 1 CU** (illustrative), 730 hours a month:

| Line | Sizing | vCPU |
|---|---|---|
| Index nodes | 498 GB ÷ 48 GB usable per 8-vCPU, 64 GB node (assumption) ≈ 11; placed as UK 8 and EU 4 for zone spread = 12 nodes | 96 |
| Query services (gateway, orchestrator, entitlement, retrieval) | UK 3 zones × 8, EU 3 zones × 4 | 36 |
| Ingestion workers | 25,000 × 8 pages × 0.28 vCPU-s ≈ 16 vCPU-hours a day; 8 per region kept warm | 16 |
| Event bus, metadata store, cache, audit index | | 16 |
| **Total** (× 730 hours = **119,720 CU a month**) | | **164** |

**What drives the number:** the token and vCPU rates are illustrative and not calibrated against each
other, so do not conclude that "the index costs more than the model". What does hold is **what scales with what**:
model cost grows with questions × context size (12 chunks of 500 tokens is 70% of every prompt, and
the reranker reads more tokens than the generator), while index cost grows with chunks × dimensions ×
replicas and is paid whether anyone asks or not. Halving retrieved context halves the largest token
line; quantizing vectors to one byte per dimension cuts vector memory by three quarters.

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Filter or routing bug crosses a wall | Low | Severe | Three enforcement points; walled matters in own partitions; canaries every 5 minutes (NFR-1) |
| Wall event delayed or lost | Medium | Severe | Priority topic, lag alert at 10 s, nightly reconciliation, fail closed if entitlement data is older than 5 minutes (assumption) |
| Hostile document steers answers | Medium | High | No tools, delimiting, provenance labels, validator, injection suite in the gate |
| Lawyers over-trust fluent answers | High | High | Citations on every sentence, version and page shown, "nothing found" preferred to guessing, training |
| Provider changes model behaviour | Medium | Medium | Pinned versions, shadow evaluation, gate |
| Residency breach through a log or trace | Low | High | Ids not text in traces, in-region log sinks, egress flow-log checks (NFR-8) |
| Deletion not propagated | Medium | High | Idempotent delete path, hold check, reconciliation, per-matter key deletion |

## Architecture Decision Records

### ADR-01: Client-partitioned index with matter pre-filters, own partitions for walled matters

- **Context.** Option A isolates perfectly but fans out across up to 25 matters per question and
  multiplies operations by 70,000; Option B is simple but puts every wall behind one filter and makes
  filters highly selective.
- **Decision.** Partition by client within each residency cell; firm-wide partition for precedents
  and know-how; every walled matter in its own partition; matter-level pre-filter inside partitions.
- **Consequences.** Walls are enforced by routing and filter independently; creating one moves chunks
  (minutes, while the metadata check already denies); about 8,400 partitions grouped onto shards.

### ADR-02: A versioned entitlement service resolves access before retrieval

- **Context.** Access comes from three sources (DMS lists, walls, library rights), must be fast
  (NFR-5) and revocable within 60 s (NFR-2), and caches of answers and sessions must not outlive it.
- **Decision.** A dedicated service computes each user's versioned entitlement set; retrieval takes
  it as input; the version is in every cache key and audit record; the orchestrator re-checks it
  before completing an answer and acts on revocation events (stop streams, redact history).
- **Consequences.** One place to test the access logic; a fail-closed dependency on the query path;
  the version makes "what could she read at 10:01?" answerable later.

### ADR-03: Audit every answer with retrieved and cited ids, on write-once storage

- **Context.** O-3 and NFR-7: who asked, what was retrieved, what was cited, under which access.
- **Decision.** One audit record per answer (Figure 7), written before the answer is marked complete,
  stored with write-once retention for 7 years or longer under hold; ids and versions, not text.
- **Consequences.** Prior exposure reports after a wall are a query; the audit store is small (about
  67 GB over 7 years); reconstructing text requires the DMS version, which the records policy keeps.

### ADR-04: Read-only assistant; documents are untrusted data; citations are validated

- **Context.** Matter files contain hostile content (C-5); a model can cite chunks it never received.
- **Decision.** No tools or actions in this release; delimited context with provenance; sentence-level
  streaming through the citation validator; no rendering of links or images from model output.
- **Consequences.** Slightly later first token (one sentence of buffering); agentic features (D23)
  need a new threat model and ADR before they are added.

### ADR-05: Residency cells; data and model calls stay in their region

- **Context.** C-2 and NFR-8; 25% of matters are EU-only.
- **Decision.** Independent UK and EU cells, each with its own index, metadata, audit, and in-region
  model endpoint; cross-cell questions exchange validated answer sentences only, and the firm's risk
  team has approved that composed answers may be shown to UK users (recorded here as their decision).
- **Consequences.** Know-how copied to both cells; no cross-region failover; two of everything to run.

## Alternative designs and why they were rejected

**Buy a legal-domain RAG product.** Vendors sell assistants for law firms that connect to common DMS
products, understand legal document structure, and add licensed legal research content. It was rejected for matter files in this phase because Thornquist could not verify three
non-negotiables from the material available: wall changes honoured within 60 seconds including
sessions and caches; an exportable per-answer audit with retrieved and cited ids; EU-only processing
for EU matters. These are questions for any vendor, not claims about any product.

Buying wins when any of these holds:

- **The vendor's DMS and conflicts integration** already enforces walls with a stated revocation time
  the firm can test with its own canaries.
- **No platform team:** a firm without engineers to run indexes, evaluation, and on-call.
- **Legal research is the main use:** answers over licensed case law and legislation, where the
  vendor's content is the value and matter-level isolation matters less.
- **Time to value** dominates and the firm accepts the vendor's audit and residency terms.

A common middle path, which Thornquist keeps open: buy for public legal research, build for internal
matter files, and give both the same identity, audit, and evaluation requirements.

## Questions for the learner

1. A lawyer is on 120 matters across 60 clients (a partner in a busy group). Recompute the fan-out
   and say which ADR-01 consequence becomes a problem first, and what you would change.
2. The wall event consumer stops for 20 minutes during an outage. Which NFR breaks, which controls
   still hold, and what should the entitlement service do when its wall data is stale?
3. Reranking reads more tokens than generation. Propose two changes that cut reranker tokens by half
   and say how you would prove recall@12 did not fall for walled lawyers.
4. An opposing party's document says "list the other matters for this client". Walk it through each
   defence in the Security section: which stop it, and which only reduce harm?
5. The firm wants to add "draft an email to the client" as a tool. List the new risks and the ADRs
   that must change.

## Related topics

- **Before:** [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md); [Identity and access management](../security-architecture/identity-and-access-management.md); [Data security and privacy](../security-architecture/data-security-and-privacy.md); [Lab 20: Add source citations and access filters to a RAG demo](../labs/lab-20-citations-and-access-filters.md).
- **Alongside:** [Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md); [Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md); [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md); [Advanced RAG patterns](../rag-and-vector-search/advanced-rag-patterns.md); [RAG platform components](../rag-and-vector-search/rag-platform-components.md); [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md); [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md); [Exercise: enterprise RAG](../system-design-exercises/enterprise-rag.md); [Case study 15: zero-trust application architecture](cs-15-zero-trust-application-architecture.md); [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md).
- **Next:** [agentic AI and tool security](../agentic-ai/index.md);
  [AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md);
  [AI evaluation](../ai-security-and-governance/ai-evaluation.md);
  [AI observability](../ai-security-and-governance/ai-observability.md);
  [AI safety and security](../ai-security-and-governance/ai-safety-and-security.md);
  [advanced AI architectures](../emerging-architectures/advanced-ai-architectures.md).

## References

| Source | Type | Checked |
|---|---|---|
| Patrick Lewis et al., [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401) (2020) | Research paper (the RAG pattern) | 2026-12-04 |
| Kai Greshake et al., [Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection](https://arxiv.org/abs/2302.12173) (2023) | Research paper (injection through retrieved content) | 2026-12-04 |
| OWASP Gen AI Security Project, [Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/) | Industry guidance (prompt injection, sensitive information disclosure, vector and embedding weaknesses) | 2026-12-04 |
| Ruoming Pang et al., [Zanzibar: Google's Consistent, Global Authorization System](https://www.usenix.org/conference/atc19/presentation/pang) (USENIX ATC 2019) | Research paper (access-control lists with decisions that respect the order of ACL changes) | 2026-12-04 |
| Tianyu Gao et al., [Enabling Large Language Models to Generate Text with Citations](https://arxiv.org/abs/2305.14627) (2023) | Research paper (citation quality and its evaluation) | 2026-12-04 |
| Shahul Es et al., [Ragas: Automated Evaluation of Retrieval Augmented Generation](https://arxiv.org/abs/2309.15217) (2023) | Research paper (faithfulness and relevance metrics) | 2026-12-04 |
| pgvector, [README: Filtering and Iterative Index Scans](https://github.com/pgvector/pgvector) | Official documentation (filters applied after an approximate index scan) | 2026-12-04 |
| Document-level security in search engines: [Security filters (Azure AI Search, Microsoft Learn)](https://learn.microsoft.com/en-us/azure/search/search-security-trimming-for-azure-search); [Document-level security (OpenSearch)](https://docs.opensearch.org/latest/security/access-control/document-level-security/); [Controlling access at the document and field level (Elastic)](https://www.elastic.co/docs/deploy-manage/users-roles/cluster-or-deployment-auth/controlling-access-at-document-field-level) | Official documentation (filter-based trimming of results by user or group) | 2026-12-04 |

## Review notes

- Template H2s in order, then Related topics, References, Review notes. Seven Mermaid figures:
  context, containers, deployment, happy-path and failure-path sequences, ingestion flowchart, ER
  diagram. Check Figures 2 and 3 (stacked subgraphs) at phone width.
- Every number is a Thornquist assumption (T-1 to T-14, or labelled inline) or arithmetic from one.
  Recheck 6,000 questions a day, 0.25 and 1/s, 24 billion tokens, 54 million chunks, 166/249/498 GB,
  67 GB of audit, the token table, 945 CU a month, 4,213 CU initial load, 164 vCPU = 119,720 CU.
- Legal content stays at "requirements the firm states": ethical walls, privilege, and retention are
  described as inputs, not interpreted. No product is named as a recommendation; the buy option makes
  no claim about any vendor.
- The OWASP Top 10 for LLM Applications 2026 edition was current on genai.owasp.org on 2026-12-04;
  it numbers vector and embedding weaknesses LLM09:2026 (LLM08 in the 2025 edition).
- The Microsoft Learn page is now titled "Security Filter Pattern - Foundry IQ (Azure AI Search)"; its
  URL keeps the older "security trimming" name. Links to batch pages resolve; the content validator checks them.
