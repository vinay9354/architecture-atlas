---
title: "Case study 24: Multimodal knowledge assistant using text, documents, and images"
description: "Fenwright Manufacturing gives field technicians a cited assistant over manuals, tables, diagrams, and phone photos, with verbatim safety values, offline packs, and access by product line and contract."
domain: "End-to-end case studies"
level: "Advanced"
status: Draft
estimated_time: "90-120 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D22-T05
  - D22-T02
  - D22-T04
  - D22-T03
  - D21-T01
  - D25-T01
  - D25-T03
prerequisites:
  - Document ingestion and chunking
  - Advanced RAG patterns
  - "Case study 16: Enterprise document RAG with access control"
  - LLM fundamentals
tags:
  - case-study
  - multimodal-rag
  - document-intelligence
  - safety-critical
  - offline-first
---

# Case study 24: Multimodal knowledge assistant using text, documents, and images

> A machinery maker wants its field technicians to ask "what is this part, and how do I replace
> it?" with a phone photo, and get an answer drawn from the right manual. Reading a photo and a
> PDF diagram is now routine for multimodal models. The hard part is that a wrong torque value or
> a skipped lockout step can injure someone, many manuals are 25-year-old scans, technicians often
> work where there is no signal, and partners may only see the product lines they are certified for.

!!! abstract "Case facts"
    **Level:** Advanced (Level 3 throughout) · **Time:** 90-120 minutes · **Status:** Draft ·
    **Last verified:** 2026-12-05

The case follows the [design method](../system-design-exercises/design-method.md) and builds on
[Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md),
[Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md),
[Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md),
[Advanced RAG patterns](../rag-and-vector-search/advanced-rag-patterns.md), and
[case study 16](cs-16-enterprise-document-rag-with-access-control.md), whose access-control design
it reuses. Every number is a labelled **Fenwright assumption** or arithmetic from one. Image token
counts are a symbolic assumption because providers compute them differently by model version.
Cost units (CU) are illustrative, not prices.

## Business context and outcome

Fenwright Manufacturing (fictional, `fenwright.example`) builds industrial **compressors**,
**pumps**, and **packaging lines**, and services them at customer sites through its own field
technicians and authorized service partners. Service knowledge lives in about 9,000 documents:
service manuals with specification tables, exploded parts diagrams, wiring schematics, and
step-by-step procedures; service bulletins that amend them; and parts catalogs. A quarter of the
pages are scans of manuals for equipment still running decades after sale.

Today a technician who meets an unfamiliar model searches a document portal on a phone, or calls
the remote technical support desk. Support is the bottleneck, and a review of incident reports
found two cases where a technician used a torque value from the wrong revision of a manual.

Outcomes agreed with the VP of Service, the Head of Product Safety, and the CIO:

- **G-1:** a technician gets a cited answer from text, tables, or diagrams in seconds, with the
  exact page region shown.
- **G-2:** a photo of a part or nameplate is enough to find the right manual and figure.
- **G-3:** safety-critical values and steps are **never invented**: they are quoted from the
  current applicable manual or the assistant refuses and escalates.
- **G-4:** the manuals for assigned jobs work offline.
- **G-5:** each technician sees only the product lines and customer documents they are entitled to.

## Stakeholders and users

| Stakeholder | What they need | Role in decisions |
|---|---|---|
| Field technicians (1,200 employees) | Fast, correct answers on a phone, often offline | Primary users |
| Partner technicians (800, about 40 partner firms) | Same, for certified product lines only | Users with narrower grants |
| Head of Product Safety | No invented specifications; warnings always shown | **Veto on go-live of safety-critical answers** |
| Technical publications (12 writers) | Manuals and bulletins as the single source of truth | Own content and corrections |
| Remote technical support desk | Fewer routine calls; context when a case is escalated | Escalation target |
| Customer contract managers | Customer-specific drawings stay within contract terms | Constraint owners (C-3) |
| Platform team (5 engineers, assumption) | Something buildable on the existing model gateway | Build and run |
| CIO | One assistant across product lines | **Decision maker for architecture** |

## Functional requirements

1. **FR-1** A technician asks in text, optionally with up to two photos, in the context of a work
   order (asset model and serial number known) or without one.
2. **FR-2** Answers cite document, revision, page, and **page region** (a table row, a figure, or a
   text block), and the app shows that region highlighted on the page image.
3. **FR-3** From a photo, the assistant reads nameplate text, proposes the part or assembly, and
   finds matching figures; it asks for confirmation when the photo conflicts with the work order.
4. **FR-4** Safety-critical content (torque, pressure, clearance, electrical isolation, lockout and
   tagout, lifting, refrigerant handling) is shown **verbatim** from the source, with its warnings.
5. **FR-5** When the source is missing, unreadable, or ambiguous, the assistant says so and offers
   one-tap escalation to the support desk with the question, photos, and candidate pages attached.
6. **FR-6** Assigned work orders' manuals, procedure cards, and a local search index are on the
   device before the technician travels.
7. **FR-7** New revisions and bulletins become the answer source within hours, and superseded ones
   are labelled everywhere, including offline.

## Non-functional requirements (measurable targets)

| ID | Attribute | Target | How measured |
|---|---|---|---|
| NFR-1 | Safety grounding | **0** answers containing a specification value or procedure step absent from the cited source span | Numeric validator logs on every answer; 60 must-pass cases per release; weekly review of a 2% sample by senior technicians |
| NFR-2 | Access control | **0** results from a product line or customer contract the user is not entitled to | Canary documents per label combination, probed every 10 minutes |
| NFR-3 | Latency (online) | First token p95 ≤ 3 s for text questions, ≤ 6 s with photos; complete answer p95 ≤ 12 s | Traces per stage |
| NFR-4 | Offline | 100% of assigned work orders' documents on the device at dispatch; local search p95 ≤ 1 s | Pack manifest checks; device telemetry on reconnect |
| NFR-5 | Freshness | A new revision is the answer source ≤ 4 h after release; superseded revisions flagged on next sync | Ingestion timestamps; manifest comparison |
| NFR-6 | Citation accuracy | ≥ 95% of citations point at the correct region (overlap with expected region ≥ 0.5) | Golden set evaluation |
| NFR-7 | Availability | 99.5% during working hours in each served time zone | Synthetic questions every 5 minutes |
| NFR-8 | Photo privacy | Photos kept ≤ 30 days; detected faces blurred before storage | Storage lifecycle policy; blur audit |

NFR-1 and NFR-2 are zero targets, so both are checked on every answer or continuously, not only
at release.

## Workload assumptions and capacity estimates

| # | Fenwright assumption | Value |
|---|---|---|
| F-1 | Technicians: employees + partners | 1,200 + 800 = 2,000 |
| F-2 | Active on a working day; questions per active technician | 60%; 6 |
| F-3 | Share of questions with a photo | 30% |
| F-4 | Busiest hour share (field work spans time zones) | 12% |
| F-5 | Documents; average pages; scanned share | 9,000; 60; 25% |
| F-6 | Per page: figures; tables; text chunks | 0.8; 0.3; 2 |
| F-7 | Documents revised or superseded per month; bulletins per month | 150; 20 |
| F-8 | Image tokens per image after the provider's downscaling, **t_img** (symbolic, version-sensitive) | illustrative 1,200 |
| F-9 | Answer call: instructions and question; retrieved text and table chunks; figure crops sent per answer; output (cap) | 400; 6 × 350; 0.8; 350 (600) |
| F-10 | Photo analysis call: 1 image + 200 tokens; output | 1,400; 150 |
| F-11 | Figure captioning at ingestion: 1 image + 300 context tokens; output | 1,500; 120 |
| F-12 | Parsing CPU per page: digital / scanned (layout, OCR, tables) | 2 s / 6 s |
| F-13 | Offline pack: documents per work order; compressed page image size; open work orders per technician | 3; 150 KB; 5 |

**Traffic.** 2,000 × 60% × 6 = **7,200 questions a day**, of which 30% = **2,160 with a photo**.
Busiest hour: 12% × 7,200 = 864 questions, about **0.24 questions/s**. Throughput is small; the
drivers are correctness, ingestion quality, and token cost per answer.

**Corpus.** 9,000 × 60 = **540,000 pages**, 135,000 of them scanned; 432,000 figures; 162,000
tables; 1,080,000 text chunks. Each figure gets two vectors (caption and image) and each table one,
so the index holds about 1,080,000 + 162,000 + 2 × 432,000 ≈ **2.1 million vectors**.

**Tokens per answer (symbolic, then instantiated).**

```text
input_answer = instructions + retrieved chunks + (figures per answer + photos per answer) × t_img
             = 400 + 2,100 + (0.8 + 0.3) × 1,200 = 3,820 tokens
input_photo  = t_img + 200 = 1,400 tokens (one call per photo question)
Daily input  = 7,200 × 3,820 + 2,160 × 1,400 = 27.50 M + 3.02 M = 30.53 M tokens
Daily output = 7,200 × 350 + 2,160 × 150     = 2.52 M + 0.32 M  = 2.84 M tokens
```

Images are about 1,320 of 3,820 input tokens in an average answer (35%), so t_img is the
assumption to re-measure whenever the model version changes.

**Offline packs.** 3 documents × 60 pages × 150 KB = 27 MB per work order; 5 open work orders =
**135 MB** per device, plus the local index and procedure cards (a few MB).

## Constraints and assumptions

- **C-1** All model calls go through Fenwright's existing **model gateway** to a hosted multimodal
  LLM API with a regional endpoint and contractual no-retention terms (procurement-checked).
- **C-2** Technical publications' document management system (DMS) is the system of record for
  manuals and bulletins, with revision numbers and **serial-number applicability**.
- **C-3** Some customer contracts include customer-specific drawings. Contracts state whether they
  may be processed by an AI service; when not, those documents may be **displayed** to entitled
  users but never placed in a model prompt.
- **C-4** Partner identities come from the partner portal's identity provider, federated with
  Fenwright's; certifications per product line are kept there.
- **C-5** Devices are company-managed rugged phones and tablets; partners use managed devices
  issued under their service agreement.
- **C-6** Product Safety signs off every change to the safety-critical answer path.

## Architecture options considered

| Option | Summary | Strengths | Weaknesses |
|---|---|---|---|
| A. Text-only RAG with captioned images | Figures turned into captions at ingestion; everything retrieved and answered as text; no photo input | Cheapest per answer; any text model works; simple evaluation | Captions lose diagram detail; no photo queries (G-2 unmet); table values depend on extraction anyway |
| B. Page-image retrieval with a multimodal model reading whole pages | Index page images with a visual document retriever; send top pages as images | Robust to complex layouts and poor OCR; little parsing | Many image tokens per answer; citations at page level, not region; no text spans for numeric validation (NFR-1) |
| C. Hybrid multimodal index with structured tables, figure crops, and a verbatim safety path (**chosen**) | Layout-aware parsing into text, tables, and figures with regions; text plus caption plus image vectors; multimodal model only where images matter | Region citations; numeric validation against extracted cells; photo queries; images only when useful | Heaviest ingestion; three content types to evaluate; scanned pages need a review queue |

## Chosen architecture and rationale

Option C. The rule in one sentence: **retrieve with every modality, but answer safety-critical
questions only with text and table cells that a validator can check against the cited region**.

**Figure 1 — System context (C4 level 1).** The assistant connects technicians' devices to
Fenwright's documents, work orders, and a hosted multimodal model.

```mermaid
flowchart TB
    TECH["Field and partner technicians<br/>managed phones and tablets"]
    ASSIST["Fenwright service assistant<br/>assist.fenwright.example"]
    DMS["Document management system<br/>manuals, bulletins, revisions"]
    SVC["Service management system<br/>work orders, assets, serials"]
    IDP["Identity providers<br/>employees, federated partners"]
    GWY["Model gateway<br/>hosted multimodal LLM, regional"]
    DESK["Remote technical support desk"]
    TECH -->|"questions, photos, sync"| ASSIST
    TECH -->|"sign-in"| IDP
    ASSIST -->|"new revisions"| DMS
    ASSIST -->|"asset and assignment"| SVC
    ASSIST -->|"model calls"| GWY
    ASSIST -->|"escalations"| DESK
```

How to read it: the DMS stays the source of truth; the assistant only reads from it. The gateway
is the single path to a model, so C-3's display-only rule can be enforced in one place.

**Figure 2 — Containers (C4 level 2).** Ingestion builds three kinds of records; the orchestrator
retrieves across them and routes safety-critical questions through a stricter path.

```mermaid
flowchart TB
    subgraph DEVICE["Technician device"]
        APP["Mobile app<br/>offline packs, local search,<br/>photo queue"]
    end
    subgraph ONLINE["Online services"]
        API["API and orchestrator<br/>classify, retrieve, compose"]
        VAL["Validators<br/>numeric grounding, warnings,<br/>revision, entitlement"]
        RET["Retrieval<br/>text and tables hybrid,<br/>figure captions and images"]
        PACK["Offline pack builder"]
    end
    subgraph DATA["Ingestion and stores"]
        ING["Ingestion pipeline<br/>layout, OCR, tables, figures"]
        META[("Metadata store<br/>revisions, regions, labels")]
        IMG[("Page and figure images")]
        IDX[("Indexes<br/>text, table, caption, image")]
    end
    DEVICE ~~~ ONLINE
    ONLINE ~~~ DATA
    APP --> API
    APP --> PACK
    API --> RET
    API --> VAL
    RET --> IDX
    ING --> META
    ING --> IDX
    ING --> IMG
    PACK --> META
```

How to read it: every record in the indexes points back to the metadata store, which holds the
document, revision, applicability, page, region, access labels, and extraction confidence; the
validators read the same metadata, so a citation and its checks always refer to one region.

### Ingestion of PDFs with tables and diagrams

The pipeline follows the stages of
[Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md);
the multimodal parts are what this case adds.

**Figure 3 — Ingestion pipeline.** Each page becomes text blocks, tables, and figures, each with
a region and a confidence; nothing below the confidence bar can feed a safety-critical answer.

```mermaid
flowchart TB
    NEW["New or revised document<br/>from the DMS"] --> RENDER["Render page images<br/>keep originals"]
    RENDER --> LAYOUT["Layout-aware parsing<br/>blocks, reading order, regions"]
    LAYOUT --> OCR["OCR on scanned pages<br/>per-word confidence"]
    OCR --> SPLIT{"Block type"}
    SPLIT -->|"text"| TXT["Section-aware chunks<br/>procedure steps kept whole"]
    SPLIT -->|"table"| TAB["Table structure<br/>header, rows, units"]
    SPLIT -->|"figure"| FIG["Crop figure, read callouts,<br/>caption with a multimodal model"]
    TXT --> TAG["Tag: safety class, applicability,<br/>access labels, confidence"]
    TAB --> TAG
    FIG --> TAG
    TAG --> EMB["Embed text, captions, images"]
    EMB --> IDXN["Write new index version"]
```

How to read it: four techniques do the work, described generically because tools change:

- **Layout-aware parsing** detects blocks and their positions (titles, paragraphs, tables, figures,
  warning boxes) and their reading order. Models that learn from text and layout together, such as
  LayoutLM (Xu et al.), showed why position matters for documents like forms and manuals.
- **OCR** turns scanned page images into text with per-word confidence; pages below a threshold
  (0.85 mean confidence, assumption) are flagged `ocr_unverified`.
- **Table extraction** recovers rows, columns, headers, and units, so "M12 impeller nut, 85 Nm"
  becomes a row with named cells and a region. The PubTables-1M work (Smock et al.) frames this as
  table detection plus structure recognition. Each extracted table keeps a structure confidence.
- **Figure handling:** each figure is cropped with its callout numbers and caption text, captioned
  by a multimodal model (F-11), and embedded twice: the caption as text, and the image with a
  **multimodal embedding model** that maps images and text into one vector space, the idea
  introduced by CLIP (Radford et al.). A photo can then find a diagram, and a text query can too.

Procedure sections are chunked by step boundaries and never split mid-step, warning and caution
boxes are attached to the steps they precede, and every record stores
`doc_id, revision, page, bbox` (normalized coordinates) for region citations.

### Image queries from technicians' photos

A photo question makes one extra model call (F-10) with a narrow task: read any nameplate text
(model, serial), name the visible part or assembly with alternatives and a confidence, and say if
the image is unusable (blur, glare). The app downscales and compresses photos before upload, which
helps on weak signal and caps t_img. Two signals then constrain retrieval: the **nameplate** (or
the work order's asset record) selects the product line, model, and serial-applicable revision;
the **image embedding** of the photo searches the figure index for matching diagrams. If the
photo's part and the work order's asset disagree, the orchestrator asks before answering (Figure 7).

### Retrieval and citation of a page region

1. **Filter first:** entitlements (product line, contract), then applicability (model, serial,
   current revision), as in [case study 16](cs-16-enterprise-document-rag-with-access-control.md).
2. **Search three ways:** hybrid text search (keyword plus dense) over text and table rows; caption
   search over figures; image-vector search with the photo, if any.
3. **Fuse and rerank** with reciprocal rank fusion and a cross-encoder over text and captions (see
   [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md)).
4. **Compose:** text and table rows go into the prompt as text with their region ids; at most two
   figure crops go in as images when the question is about a diagram; the answer must cite region
   ids, which the app renders as highlighted boxes on page images.

### Safety-critical answers

The **safety class** comes from two independent signals: the question classifier (torque,
pressure, isolation, lockout, lifting, refrigerant) and the source tags (sections titled
specifications, procedure, warning). Either one switches the answer to **verbatim mode**:

- Values come from **table cells and procedure steps copied by the orchestrator**, not written by
  the model. The model may add one orienting sentence and must cite the region.
- The **numeric grounding validator** extracts every number with a unit from the final answer and
  requires an exact match (value, unit, and row label) in a cited span. Unit conversions are
  allowed only when the manual itself lists both units.
- The **warning validator** requires every warning or caution attached to the cited steps.
- Sources flagged `ocr_unverified` or with low table-structure confidence cannot supply values:
  the answer shows the page image region and says the text could not be read reliably.
- If nothing applicable is found, or the revision is uncertain, the assistant **refuses and
  offers escalation**. It never fills a gap from general knowledge, a similar model, or a guess.

This addresses OWASP LLM07 Misinformation and LLM10 Improper Output Handling: a model's output is
never trusted as a specification without a deterministic check against the source.

### Offline and low-connectivity use

- **Packs per work order.** When a job is assigned, the pack builder bundles the applicable
  revisions of the needed documents (page images and text), **procedure cards** (verified, structured
  steps with values and warnings, published by technical publications), a local keyword index,
  and a manifest with revisions and a pack expiry (14 days, assumption).
- **No on-device generation.** Offline, the app offers search, procedure cards, and the cited
  pages, not generated answers: Product Safety rejected an unvalidated model on the device for
  safety-critical content (ADR-03).
- **Deferred questions.** Photo questions taken offline queue on the device (encrypted) and are
  sent when the signal returns; the app syncs manifests on every reconnect and labels any page
  from a superseded revision. Background sync patterns follow the service-worker and background
  operation guidance for web apps on MDN, adapted to the native app.
- **Low bandwidth.** Answers stream as text first; region crops (tens of kilobytes) load before
  full pages; photos upload downscaled.

**Figure 4 — Deployment.** One cloud region for services and stores; packs delivered through a
content delivery network with short-lived signed links.

```mermaid
flowchart TB
    subgraph FIELD["Customer site, often offline"]
        DEV["Managed device<br/>packs, local index, photo queue"]
    end
    subgraph REGION["Fenwright cloud region, managed Kubernetes"]
        SVCS["API, orchestrator, validators<br/>x3 across zones"]
        RETR["Retrieval and index cluster<br/>x3"]
        INGW["Ingestion workers<br/>autoscaled, CPU"]
        STORES[("Metadata, images, packs<br/>replicated")]
    end
    CDN["Content delivery network<br/>signed pack links, 15 min"]
    GW2["Model gateway<br/>hosted multimodal LLM"]
    DEV -->|"TLS, device certificate"| SVCS
    DEV -->|"pack download"| CDN
    CDN --> STORES
    SVCS --> RETR
    SVCS --> GW2
    INGW --> STORES
```

How to read it: the device never talks to the model directly; packs travel through the content
delivery network only via short-lived signed links issued after an entitlement check.

## Request and data flow walkthrough

### Latency budget (photo question, p95)

| Step | Target | Notes |
|---|---|---|
| Upload of a downscaled photo | 1.0 s | Weak signal assumed |
| Photo analysis call | 2.0 s | One image, short output |
| Filters, three searches, fusion, rerank | 0.8 s | In parallel |
| Answer call to first token | 2.0 s | Text, table rows, at most two crops |
| **First token** | **≤ 6 s** | NFR-3 |
| Validators on the full answer | 0.2 s | Before the final chunk is released |

In verbatim mode the answer streams the copied values first and the model's sentence after; the
validators run before the stream is marked complete, and a failure replaces the answer with the
cited regions and an escalation offer.

### Happy path: a photo and a torque question

**Figure 5 — A technician photographs a pump and asks for the impeller nut torque.** The photo
narrows the manual; the value comes from a table cell, not from the model.

```mermaid
sequenceDiagram
    participant T as Technician app
    participant O as Orchestrator
    participant S as Service system
    participant M as Multimodal model via gateway
    participant R as Retrieval
    participant V as Validators
    T->>O: question with photo, work order WO-55120
    O->>S: asset for WO-55120
    S-->>O: pump PX-40, serial 22-1187, customer contract K-310
    O->>M: read nameplate and name the part in the photo
    M-->>O: PX-40, serial 22-1187, impeller assembly, confidence 0.86
    O->>O: photo matches asset, safety class torque, verbatim mode
    O->>R: search, filters pumps, PX-40, serial applicable, entitled
    R-->>O: table 7-3 row M12 impeller nut, figure 7-2, steps 7.4
    O->>M: compose orientation sentence with crops and region ids
    M-->>O: draft citing table 7-3 and figure 7-2
    O->>V: check values, warnings, revision, entitlement
    V-->>O: 85 Nm found in cited cell, lockout warning present
    O-->>T: value, steps, warning, highlighted regions, rev F
```

How to read it: the torque value in the reply is the extracted cell, inserted by the
orchestrator; the model wrote only the framing. Manual PX-40 revision F applies to serials from
20-0001 (assumption), so the revision filter used the asset's serial, not the newest document.

### Failure path: a scanned manual with bad OCR

**Figure 6 — A 1998 compressor manual whose clearance table cannot be read reliably.** The page
is still found and shown; its numbers are never quoted until a person verifies them.

```mermaid
sequenceDiagram
    participant I as Ingestion
    participant Q as Review queue
    participant T as Technician app
    participant O as Orchestrator
    participant V as Validators
    participant W as Technical writer
    I->>I: page 34 OCR mean confidence 0.62, table structure low
    I->>Q: flag C-200 rev B page 34 as ocr_unverified
    T->>O: valve clearance for C-200 compressor
    O->>O: retrieval finds table on page 34 by caption and image vectors
    O->>V: check proposed values from page 34
    V-->>O: source unverified, values blocked
    O-->>T: see highlighted table on page 34, text not reliable, escalate?
    O->>Q: raise priority, 1 more request for page 34
    W->>Q: transcribe and second-person check
    W->>I: publish verified table and procedure card
    I->>I: clear flag, new index version
```

How to read it: the page image is still useful to a technician who can read it on screen, so
the region is shown with a clear notice. The review queue is ordered by demand, so the scanned
pages people actually ask about are verified first; 135,000 scanned pages could never all be
checked up front.

### Failure path: a photo of the wrong part

**Figure 7 — The photo shows a seal kit from a different pump model than the work order.** The
assistant asks rather than guessing which one is wrong.

```mermaid
sequenceDiagram
    participant T as Technician app
    participant O as Orchestrator
    participant M as Multimodal model via gateway
    participant S as Service system
    T->>O: seal replacement steps, photo, work order WO-55871
    O->>S: asset for WO-55871
    S-->>O: pump PX-40
    O->>M: name the part in the photo
    M-->>O: PX-50 mechanical seal 0.71, PX-40 seal 0.22, no nameplate
    O->>O: conflict with asset, safety class, no answer yet
    O-->>T: two candidate figures side by side, photo nameplate to confirm
    T->>O: nameplate photo
    O->>M: read nameplate
    M-->>O: PX-50, serial 23-0412
    O-->>T: unit is PX-50, work order says PX-40, confirm and report
    T->>O: confirm PX-50
    O->>S: asset record mismatch reported for WO-55871
    O-->>T: PX-50 seal procedure, cited, with warnings
```

How to read it: a confident-looking photo identification is never enough to switch manuals for a
safety-critical answer; the nameplate is the tie-breaker, and the mismatch goes back to the
service data team, because the asset record may be the thing that is wrong.

### Failure path: an outdated manual revision

**Figure 8 — Revision G of the PX-40 manual changes a torque value.** The new revision must win
online, offline, and in answers already given.

```mermaid
flowchart TB
    REL["DMS releases PX-40 rev G<br/>and bulletin SB-2026-014"] --> ING2["Ingest rev G,<br/>mark rev F superseded"]
    ING2 --> SWAP["Swap index alias<br/>to the new version"]
    SWAP --> ON["Online answers cite rev G,<br/>NFR-5 within 4 h"]
    SWAP --> MAN["Mark packs holding rev F<br/>as stale in the manifest"]
    MAN --> SYNC{"Device online<br/>before next use?"}
    SYNC -->|"yes"| UPD["Pack updated,<br/>rev F removed"]
    SYNC -->|"no"| BAN["Banner on every rev F page<br/>after pack expiry"]
    SWAP --> PRIOR["Find answers in last 90 days<br/>that cited changed cells"]
    PRIOR --> NOTIFY["Notify those technicians<br/>with the new value"]
```

How to read it: supersession is data (revision, effective date, serial applicability, and the
bulletin's `amends` links to the sections it changes), so retrieval joins bulletins to the
sections they amend and the answer shows both. Because answers record the cells they cited,
Fenwright can find who received a now-changed value and tell them, which a plain document portal
cannot do.

## Data model and storage decisions

| Record | Key fields | Store | Notes |
|---|---|---|---|
| Document revision | `doc_id`, `revision`, effective date, superseded by, serial applicability, product line, doc class, `contract_id`, `ai_processing` | Metadata store (relational) | One row per revision; never deleted while any pack references it |
| Region | `region_id`, `doc_id`, `revision`, page, `bbox`, type (text, table, figure, warning), confidence, safety class | Metadata store | The unit of citation |
| Table cell | `region_id`, row label, column header, value, unit | Metadata store | Source for verbatim values |
| Vector | `region_id`, vector kind (text, caption, image), access labels | Vector index | Labels copied for pre-filtering |
| Amendment | bulletin `region_id` → amended `region_id` | Metadata store | Drives Figure 8 joins |
| Answer record | question hash, cited `region_id`s, values shown, model version, validator results | Audit store, 2 years (assumption) | Used to notify after a revision (Figure 8) |
| Photo | object id, work order, face-blurred image | Object storage, 30 days | NFR-8 |

Index rebuilds write a new index version and swap an alias, so a half-built index is never live.

## API and integration contracts

- `POST /v1/questions`: text, up to two photos, optional `work_order_id`; response streams answer
  parts, each with `region_id`s; a final `validation` object (`passed`, `mode`, `blocked_reasons`).
- `GET /v1/regions/{region_id}/image`: a cropped region at the requested width, entitlement-checked.
- `POST /v1/escalations`: question, photos, candidate regions; returns a support case id; the same
  `client_ref` sent twice creates one case (idempotent).
- `GET /v1/packs/{work_order_id}/manifest`: revisions, hashes, expiry; the device compares hashes.
- **Events in:** DMS `revision.released`, `revision.withdrawn`; service system
  `work_order.assigned`, `work_order.closed` (grant end).

## Security and trust boundaries

- **Access control by product line and contract.** Every region and vector carries `product_line`,
  `doc_class` (public, service, engineering-only, customer-specific), `contract_id`, and
  `ai_processing`. Employees are entitled by role and region; partners by certification per product
  line (C-4); customer-specific documents only while the user holds an active work order under that
  contract, plus 7 days (assumption). Filters apply **before** ranking; canary documents per label
  combination test NFR-2 continuously. Patterns: [case study 16](cs-16-enterprise-document-rag-with-access-control.md).
- **Display-only content (C-3).** Regions with `ai_processing = false` are returned as citations
  and images but stripped from the prompt by the orchestrator, and the gateway rejects prompts that
  carry their region ids (a second check).
- **Photos.** They can show people, customer premises, or screens. Faces are blurred before storage;
  photos live 30 days; the photo analysis prompt asks only for parts and nameplates.
- **Injected text in images or documents (OWASP LLM01 Prompt Injection).** A sticker or a scanned
  page could carry text addressed to the model. Extracted text is data in the prompt, never
  instructions; the assistant has no tools that change anything except creating an escalation.
- **Vectors (OWASP LLM09 Vector and Embedding Weaknesses).** Image and text vectors carry the same
  labels as their regions; no vector search runs without filters.
- **Devices.** Packs are encrypted at rest on managed devices; remote wipe on loss; a partner's
  packs are revoked when the certification lapses.

## Reliability, failover, and disaster recovery

| Failure | Detection | What happens | User impact |
|---|---|---|---|
| Model gateway or provider unavailable | Error rate, timeouts | Search-only mode online: cited regions and procedure cards, no generated text | Slower answers; safety content unaffected |
| Retrieval cluster degraded | Latency, errors | Two of three replicas serve; rerank skipped under load | Lower ranking quality |
| Ingestion backlog | Queue age | Old revision stays live; NFR-5 alert | New revisions late; superseded flags still applied by DMS event first |
| Validator fails or times out | Error count | **Fail closed**: answer replaced by cited regions and escalation | No unvalidated values reach users |
| Region loss | Provider status | Restore in a second region from replicated stores (RTO 8 h, assumption); devices keep packs | Offline packs carry field work |

## Scaling and performance strategy

- **Online load is small** (0.24 questions/s at peak); three replicas per service are for
  availability. At 10× it remains modest; token cost and the gateway quota grow first.
- **Ingestion is the heavy job:** 540,000 pages × (0.75 × 2 s + 0.25 × 6 s) = 1.62 M CPU-seconds,
  about **450 vCPU-hours** for the initial load, spread over a week on autoscaled workers.
- **Image tokens** dominate growth: one more figure crop per answer would add 7,200 × 1,200 ≈
  8.6 M input tokens a day (+28%).

## Observability and operations

- **Answer path:** per stage latency, mode (normal, verbatim, refused, escalated), validator blocks
  by reason, citations per answer, image tokens per answer (see
  [AI observability](../ai-security-and-governance/ai-observability.md)).
- **Ingestion:** pages per hour, OCR confidence distribution, `ocr_unverified` backlog and its
  demand ranking, table structure confidence, captioning failures.
- **Field signals:** escalation rate per product line, thumbs-down, wrong-part confirmations,
  stale-pack banners shown.
- **Alerts:** any NFR-1 or NFR-2 violation (Sev-1); validator block rate doubling (a model or
  extraction regression); NFR-5 freshness breaches.

### Evaluation of multimodal answers

A versioned golden set (assumption) drives every release, scored as in
[AI evaluation](../ai-security-and-governance/ai-evaluation.md):

| Slice | Size | Main metrics |
|---|---|---|
| Text and table questions with expected regions | 400 | Retrieval recall@5, citation region overlap ≥ 0.5, groundedness (judge calibrated against technicians) |
| Photo questions from the workshop, including 40 blurred or wrong-part photos | 200 | Part identification top-1 and top-3, correct request for confirmation |
| Must-pass safety cases | 60 | Exact values with warnings, or a correct refusal: **60 of 60** |

Release gate: all must-pass cases pass and no other metric drops more than 2 points. Automated
judges for groundedness follow the RAGAS approach (Es et al.) and are spot-checked by senior
technicians, because a judge model can share the generator's blind spots. Online, senior
technicians review a 2% sample weekly.

## Deployment and release strategy

- Services and ingestion code follow the platform's GitOps pipeline.
- **Model versions** behind the gateway change only after the golden set passes on the new version;
  the gateway pins the version per environment.
- **Parser, OCR, or captioner changes** re-run ingestion into a new index version and the golden set
  before the alias swap; Product Safety signs off changes to the verbatim path (C-6).
- Rollout by product line: pumps first (best manuals), then compressors, then packaging lines.

## Cost model

Token arithmetic first (F-8 to F-11), then illustrative rates from the AtlasMart convention: hosted
model **p_in = 0.5 CU** and **p_out = 2 CU per million tokens**, embeddings **p_emb = 0.02 CU per
million tokens**, an image embedding counted as 1,000 tokens (assumption), 1 vCPU-hour = 1 CU.

| Line | Tokens | Cost |
|---|---|---|
| Answers and photo calls, per day | 30.53 M in, 2.84 M out | 15.26 + 5.69 ≈ **20.95 CU a day**, about 629 CU a month (× 30) |
| Initial figure captioning | 432,000 × 1,500 = 648 M in; × 120 = 51.8 M out | 324 + 103.7 ≈ **428 CU once** |
| Initial embeddings | Text 378 M; tables 162,000 × 400 = 64.8 M (assumption); captions 51.8 M; figure images 432 M token-equivalents | 926.6 M × 0.02 ≈ **18.5 CU once** |
| Initial parsing and OCR | 450 vCPU-hours | **450 CU once** |
| Monthly revisions | 9,000 pages: 7,200 figures × 1,500 = 10.8 M in, 0.86 M out | About **7 CU a month** plus 7.5 vCPU-hours |

Always-on infrastructure, about 50 vCPU (API and orchestrator 6, retrieval 8, index cluster 24,
metadata store 8, pack builder and validators 4) × 730 hours = **36,500 CU a month**.

**What drives the number:** the rates are illustrative and not calibrated against the vCPU rate,
so compare shapes. Per answer, images are 35% of input tokens; text-only answering with captions
(Option A, about 2,620 input tokens) would cost 18.9 M × 0.5 + 2.52 M × 2 ≈ 14.5 CU a day instead
of 20.95, about 31% less, and loses G-2. Ingestion is a one-time spike; the steady cost is the
index cluster and the answer tokens.

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Wrong value from a mis-extracted table cell | Medium | Severe | Structure confidence; verbatim cells from verified tables only; must-pass cases; second-person check on scanned tables |
| Technician trusts a non-safety answer that is wrong | Medium | Medium | Citations always shown; region highlight; feedback loop to publications |
| Outdated pack used offline | Medium | High | Pack expiry, banners, manifest sync, notification after revision |
| Partner sees another line's or customer's documents | Low | High | Pre-filtering, canaries, certification sync |
| Image token formula changes with a model version | High | Medium | t_img re-measured per model version; budget alert on image tokens per answer |
| Over-refusal frustrates technicians | Medium | Medium | Track refusal reasons; prioritize transcription by demand |

## Architecture Decision Records

### ADR-01: Hybrid multimodal index with regions, not page images alone

- **Context.** G-1, G-2, NFR-1, NFR-6; region citations and numeric checks need text spans and
  table cells.
- **Decision.** Index text blocks, table rows, figure captions, and figure images (multimodal
  embeddings) with `region_id`; use page-image retrieval only as a fallback for unverified pages.
- **Consequences.** Heavy ingestion and three record types to evaluate; precise citations and
  deterministic checks.

### ADR-02: Verbatim mode and a numeric grounding validator for safety-critical content

- **Context.** G-3; a fluent model can produce a plausible torque value with no source.
- **Decision.** Two-signal safety classification; values copied from verified cells or steps;
  validators for numbers, units, warnings, revision, and entitlement; fail closed; refuse and
  escalate when nothing applicable is found.
- **Consequences.** Some answers are refusals that a looser design would have "answered"; Product
  Safety can audit the path because it is deterministic.

### ADR-03: Offline packs with procedure cards and local search, no on-device generation

- **Context.** G-4; no signal at many sites; on-device models cannot be validated to ADR-02's bar.
- **Decision.** Revision-pinned packs per work order with expiry, local keyword search, verified
  procedure cards, deferred photo questions.
- **Consequences.** No conversational answers offline; packs need about 135 MB per device; stale
  revisions are bounded by expiry and banners.

### ADR-04: Access labels per region, with a display-only flag enforced twice

- **Context.** G-5, C-3, C-4.
- **Decision.** Labels for product line, document class, contract, and AI processing on every
  region and vector; pre-filter before ranking; orchestrator and gateway both block display-only
  regions from prompts.
- **Consequences.** Entitlement changes need label-aware tests; customer-specific answers are
  sometimes citations without a generated summary.

## Alternative designs and why they were rejected

**Text-only RAG with captioned images (Option A).** Every figure becomes a caption and every table
becomes text at ingestion, and a text model answers. It is cheaper (about 31% less in answer
tokens here), works with any text model, and its evaluation is simpler. It was rejected because
photo questions (G-2) are a core need and captions drop the detail of exploded diagrams (which
callout is which part). It **wins when** the corpus is mostly prose, diagrams are illustrative
rather than diagnostic, users do not send photos, or the budget cannot carry image tokens; it is
also the right first phase while ingestion quality is being proven.

**Page-image retrieval with a multimodal model reading pages (Option B).** Visual document
retrievers such as ColPali (Faysse et al.) index page images directly and avoid fragile parsing.
It **wins when** layouts are too complex or scans too poor for extraction, and answers need not
quote checkable values; Fenwright uses it only as a fallback for unverified pages (ADR-01).

## Questions for the learner

1. A new model version doubles t_img for the same photos. Recompute daily input tokens and cost,
   and name two design changes that would bring the cost back.
2. A customer contract forbids AI processing, but the technician asks about that customer's
   custom drawing. Write the answer the assistant should give, and which validator enforces it.
3. Design the evaluation slice for packaging-line wiring diagrams. What is the expected "region",
   and how would you score a partially correct citation?
4. The partner portal's certification sync runs nightly. What is the exposure window after a
   certification lapses, and how would you shorten it?
5. Propose a safe, limited form of offline assistance beyond search. What must be true before
   ADR-03 can be superseded?

## Related topics

- **Before:** [Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md); [Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md); [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md); [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md); [Identity and access management](../security-architecture/identity-and-access-management.md).
- **Alongside:** [Advanced RAG patterns](../rag-and-vector-search/advanced-rag-patterns.md); [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md); [RAG platform components](../rag-and-vector-search/rag-platform-components.md); [Case study 16: enterprise document RAG with access control](cs-16-enterprise-document-rag-with-access-control.md); [AI evaluation](../ai-security-and-governance/ai-evaluation.md); [AI safety and security](../ai-security-and-governance/ai-safety-and-security.md); [Case study 22: model-serving platform on Kubernetes](cs-22-model-serving-platform-on-kubernetes.md); [Case study 23: LLM evaluation and observability platform](cs-23-llm-evaluation-and-observability-platform.md); [Exercise: enterprise RAG](../system-design-exercises/enterprise-rag.md); [Data security and privacy](../security-architecture/data-security-and-privacy.md).
- **Next:** [Advanced AI architectures](../emerging-architectures/advanced-ai-architectures.md):
  on-device and small models for offline use.

## References

| Source | Type | Checked |
|---|---|---|
| Yiheng Xu et al., [LayoutLM: Pre-training of Text and Layout for Document Image Understanding](https://arxiv.org/abs/1912.13318) (2019) | Research paper (layout-aware document understanding) | 2026-12-05 |
| Brandon Smock et al., [PubTables-1M: Towards comprehensive table extraction from unstructured documents](https://arxiv.org/abs/2110.00061) (2021) | Research paper (table detection and structure recognition) | 2026-12-05 |
| Alec Radford et al., [Learning Transferable Visual Models From Natural Language Supervision](https://arxiv.org/abs/2103.00020) (2021) | Research paper (CLIP, shared image-text embedding space) | 2026-12-05 |
| Manuel Faysse et al., [ColPali: Efficient Document Retrieval with Vision Language Models](https://arxiv.org/abs/2407.01449) (2024) | Research paper (page-image retrieval) | 2026-12-05 |
| Shahul Es et al., [Ragas: Automated Evaluation of Retrieval Augmented Generation](https://arxiv.org/abs/2309.15217) (2023) | Research paper (reference-free RAG evaluation) | 2026-12-05 |
| OWASP Gen AI Security Project, [Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/) | Industry guidance (LLM01, LLM07, LLM09, LLM10) | 2026-12-05 |
| Anthropic, [Vision](https://platform.claude.com/docs/en/build-with-claude/vision) (provider documentation) | Example of a provider computing image input tokens from pixel patches with a per-model cap (mechanism only) | 2026-12-05 |
| MDN Web Docs, [Offline and background operation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation) | Reference (offline-first and background sync patterns) | 2026-12-05 |

## Review notes

- Template H2s in order, then Related topics, References, Review notes. Eight Mermaid figures:
  context, containers, ingestion, deployment, happy path, and three failure paths (bad OCR, wrong
  part, outdated revision). Check Figures 2 and 4 (stacked subgraphs) at phone width.
- Image token cost is symbolic (t_img, illustrative 1,200). The cited provider page (checked
  2026-12-05) describes tokens from fixed-size pixel patches with per-model caps after downscaling;
  no constant or price from it is quoted. Recheck if reused.
- Recheck arithmetic: 7,200 questions, 2,160 photos, 0.24/s, 540,000 pages, about 2.1 M vectors,
  3,820 input tokens per answer, 30.53 M in and 2.84 M out a day, 20.95 CU a day, 428 CU
  captioning, 18.5 CU embeddings, 450 vCPU-hours parsing, 36,500 CU a month infrastructure.
- Fictional identifiers (PX-40, WO-55120, SB-2026-014, contract K-310) are illustrative only.
- No product or tool is named for parsing, OCR, or embeddings; the ingestion page holds the
  verified tool table. Batch-page links (AI evaluation, observability, safety; case study 23)
  resolve; the content validator checks them.
