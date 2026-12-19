---
title: Document ingestion and chunking
description: "Parsing PDF, DOCX, HTML, and scanned documents; metadata and access labels; chunking strategies; deduplication; and incremental indexing, versioning, and deletion for RAG."
domain: "Retrieval-Augmented Generation and vector search"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D22-T02
prerequisites:
  - RAG fundamentals
  - Data modeling, metadata, and data governance
  - Data security and privacy
tags:
  - rag-and-vector-search
  - document-ingestion
  - chunking
  - metadata
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Document ingestion and chunking

> A retriever can only find what ingestion put in the index, in the shape ingestion gave it. Turning
> PDFs, web pages, and scans into clean text, attaching who may read it and which version it is,
> cutting it into chunks that each hold a complete thought, and removing every copy when the source
> changes or disappears decide most of a RAG system's quality and much of its security.

!!! abstract "Page facts"
    **Level:** Intermediate (parsing, metadata, and chunking strategies are Level 1-2; incremental
    indexing, versioned switch-over, and deletion propagation are Level 3) · **Status:** Draft ·
    **Time:** 60-75 minutes · **Last verified:** 2026-12-04

## Learning objectives

After this page you should be able to:

- Describe an ingestion pipeline from source connector to index, and what parsing PDF, DOCX, HTML,
  web pages, and scanned images (OCR) each gets wrong if left to defaults.
- Design the metadata every chunk carries (source, owner, access labels, version, effective date)
  and explain why access labels must come from the source system, not from the text.
- Compare fixed-size, overlapping, recursive (structure-aware), semantic, and parent-child chunking,
  and estimate chunk counts and embedding volume from corpus size.
- Plan deduplication, incremental indexing, versioned replacement, re-indexing, and deletion that
  reaches the index, caches, and logs.

## Prerequisites

- [RAG fundamentals](rag-fundamentals.md) — the ingestion and query paths of a RAG system.
- [Neural networks and deep learning](../ai-ml-foundations/neural-networks-and-deep-learning.md) —
  tokens and embeddings, used here without re-deriving.
- [Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md)
  and [Data security and privacy](../security-architecture/data-security-and-privacy.md) — metadata,
  lineage, classification, retention, and deletion.

## The problem this solves

A support agent asks the assistant how long customers have to report a damaged item. The answer
exists, but the index holds the policy as a PDF whose two-column layout was read across both
columns, a repeated page footer that dominates every chunk, last year's version alongside this
year's, and a chunk that ends after "within" and starts the next with "14 days". Meanwhile a
supervisors-only fraud procedure was indexed without a label. None of these is a model problem: the
model answers from what retrieval hands it, and retrieval returns what ingestion stored.

## What it is

**Document ingestion** is the pipeline that turns source content into retrievable units: it
connects to source systems, fetches documents, **parses** them into text and structure, **normalizes**
that text, attaches **metadata** and classifications, removes duplicates, **chunks** the result,
embeds each chunk, and writes chunks to an index. It then keeps the index in step with the sources:
new versions replace old ones, deleted documents disappear everywhere, and a change of embedding
model or chunking rule triggers a **re-index**.

A **chunk** is the unit of retrieval: a span of one document small enough to embed and to place in a
prompt, carrying its document's metadata. Ingestion is a data pipeline with the usual properties
(idempotent tasks, backfills, lineage; see
[Batch, streaming, ETL/ELT, and pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md)),
plus two RAG-specific duties: preserving meaning across chunk boundaries and carrying access rights
into every chunk.

## Mental model

Think of a library cataloguer who cuts each book into index cards. Every card gets the book's call
number, edition, and a "restricted" stamp if the book is restricted. Cut in the wrong place and a
card holds half a rule; forget the stamp and a restricted page sits in the open drawer; when a new
edition arrives, the old cards must be pulled, not just new ones added.

**Where the analogy breaks:** cards here are copied silently into caches, conversation logs, traces,
and evaluation sets, so pulling the cards from the drawer is not enough. And readers do not use the
catalogue: the retriever picks cards by a similarity score, so a card that lost its context cannot
be found even when the rule on it is exactly right.

## Key terms

| Term | Meaning on this page |
|---|---|
| Ingestion pipeline | Connect, fetch, parse, normalize, enrich, deduplicate, chunk, embed, index, and keep in sync |
| Parsing (extraction) | Turning a file format into text plus structure (headings, lists, tables, reading order) |
| OCR | Optical character recognition: producing text from an image of a page |
| Normalization | Making extracted text consistent: encoding, whitespace, hyphenation, boilerplate removal |
| Chunk / chunk size | A retrievable span of one document / its length in tokens |
| Overlap / stride | Tokens repeated between consecutive chunks / distance between chunk starts (`size − overlap`) |
| Recursive (structure-aware) chunking | Split at the largest structural boundary first (section, paragraph, sentence) until pieces fit |
| Semantic chunking | Place boundaries where the embedding similarity between neighbouring sentences drops |
| Parent-child (small-to-big) | Retrieve small child chunks, then hand the model their larger parent section |
| Access label | Metadata naming who may read a document, copied from the source system's permissions; one form of [data classification](../start-here/glossary.md) |
| Incremental indexing | Re-processing only documents, and chunks, that changed since the last run |
| Embedding | A vector standing for a chunk, compared by cosine similarity (glossary terms) |

## How it works

### The ingestion pipeline

**Figure 1 — An ingestion pipeline.** Each stage writes to the metadata store so any chunk can be
traced back to its source document, version, and ingestion run.

```mermaid
flowchart TB
    SRC["Source systems<br/>policy library, help centre,<br/>runbook wiki, ticket summaries"] --> CON["Connectors<br/>change events or polling"]
    CON --> RAW["Raw landing zone<br/>original files, immutable"]
    RAW --> PAR["Parse and extract<br/>text, layout, tables, OCR"]
    PAR --> NOR["Normalize<br/>clean text, canonical Markdown"]
    NOR --> ENR["Enrich and classify<br/>metadata, access labels,<br/>PII check, doc type"]
    ENR --> DED["Deduplicate<br/>exact and near-duplicate"]
    DED --> CHK["Chunk<br/>structure-aware, with ids<br/>and content hashes"]
    CHK --> EMB["Embed changed chunks<br/>embedding model"]
    EMB --> IDX["Index<br/>vector + keyword,<br/>labels as filter fields"]
    ENR --> META[("Metadata store<br/>versions, labels, lineage")]
    CHK --> META
```

How to read it: content flows down; the metadata store on the side is the record of what is indexed
and why. Keeping raw files lets you re-parse or re-chunk without fetching from sources again.

### Parsing PDF, DOCX, HTML, web pages, and scanned images

Each format hides structure differently, and the defaults of a parser rarely match a RAG system's
needs.

| Source | What parsing must recover | Typical failure if ignored |
|---|---|---|
| Digital PDF | Reading order across columns, headings from font sizes, tables, page headers and footers | Columns interleaved; tables become a stream of numbers; the footer appears in every chunk |
| DOCX, presentations | Heading styles, lists, tables, comments, tracked changes | Unaccepted tracked changes or comments indexed as if they were policy |
| HTML and web pages | Main content versus navigation, cookie banners, and related links; headings | Menu text dominates similarity; the same footer is indexed thousands of times |
| Scanned images and image-only PDFs | Text via OCR, layout, handwriting, confidence per word | Misread digits ("14" as "1A"); low-confidence pages silently indexed |
| Structured sources (APIs, CSV, ticket systems) | Fields and their meaning | Rows flattened into prose that loses which value belongs to which field |

**OCR** runs a recognition model over page images. Treat its output as uncertain: keep per-page
confidence, route low-confidence pages to review or exclude them, and never let OCR'd numbers in a
policy go unchecked. **Structured extraction** goes further and pulls fields (an effective date, a
refund window, a carrier name) or tables with their header rows into named values, which can then
feed metadata filters or a structured store instead of free text.

Tools exist in two families. The names below were checked on their owners' pages on 2026-12-04;
capabilities and limits change, so read the current documentation before choosing.

| Family | Examples (verified 2026-12-04) | What their pages describe |
|---|---|---|
| Open-source parsing toolkits | Apache Tika; Unstructured (open-source library); Docling | Text and metadata extraction from many formats; partitioning into typed elements (titles, narrative text, list items, tables); layout, reading order, and table structure for PDFs |
| Open-source OCR engine | Tesseract | An OCR engine for page images, used on its own or inside the toolkits above |
| Managed document-analysis services | Amazon Textract; Azure Document Intelligence in Foundry Tools; Google Document AI | Text, handwriting, forms, tables, and layout from scans and PDFs, with some offering output shaped for RAG |

A managed service is also a data processor: the region it runs in and what it retains matter as much
as its accuracy (for AtlasMart, constraint C-4 keeps EU customer data in the EU).

### Normalization and a canonical form

Normalize once, into one **canonical representation** (often Markdown or a list of typed elements),
so every later stage sees the same shape whatever the source format:

- **Text hygiene:** one Unicode normal form, consistent whitespace, rejoined hyphenated line breaks,
  ligatures expanded.
- **Boilerplate removal:** page headers and footers, navigation, and legal footers stripped, or kept
  once as document metadata.
- **Structure kept explicitly:** headings as heading markers with their level, lists as lists, tables
  as tables with header rows, so chunkers can split on structure.
- **Offsets kept:** a map from canonical text back to the source page or element, so a citation can
  point to "page 3, section 2" rather than to a chunk id nobody can open.

### Metadata and classification

Metadata is what turns a pile of text into something you can filter, cite, version, and delete. A
minimal set per document, copied to every chunk:

| Field | Example | Used for |
|---|---|---|
| `doc_id`, source system, source URI | `refund-policy`, policy library | Citations, deletion, lineage |
| Owner | support policy team | Who fixes wrong content and approves exceptions |
| Access labels | `all-support`, `supervisors`, `team-logistics` | Filtering retrieval before ranking |
| Version, content hash | `4`, hash of normalized text | Change detection, replacing old chunks |
| Effective date, expiry date | 2027-01-15 | Serving the version in force today |
| Document type, language | policy, runbook, ticket summary | Routing, filters, evaluation slices |
| Ingestion run id, parser version | run and tool version | Reprocessing exactly what a bad run produced |

**Access labels come from the source system's permissions** (its access-control lists or groups),
mapped to the identity provider's groups that the retriever filters on
([Identity and access management](../security-architecture/identity-and-access-management.md)). They
are never inferred from the text by a model: a classifier may add a restriction (a document that looks
like it contains personal data is quarantined for review), but it must never relax one. Other
**classification** steps (document type, language, sensitivity) follow the rules on
[Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md#classification-lifecycle-retention-and-privacy).

### Chunking strategies

Documents are chunked for four reasons: embedding models accept a bounded input, one vector for a
long document blurs many topics into one point, the prompt has a token budget, and smaller units make
citations precise. Chunks that are too small lose the context that makes them findable (a sentence
saying "this window" without saying which window); chunks that are too large dilute the vector and
spend prompt tokens on irrelevant text.

| Strategy | How boundaries are chosen | Strengths | Weaknesses |
|---|---|---|---|
| Fixed-size | Every `size` tokens | Simple, predictable count and cost | Cuts sentences, tables, and sections anywhere |
| Fixed-size with overlap | Every `size − overlap` tokens, repeating `overlap` | A short fact near a boundary appears whole in one chunk | More chunks and tokens; still cuts anything longer than the overlap |
| Recursive by structure | Headings, then paragraphs, then sentences, then tokens, until each piece fits | Chunks follow the author's units; edits stay local | Uneven sizes; depends on good parsing |
| Semantic | Where similarity between neighbouring sentences drops | Topic-coherent chunks in unstructured prose | Needs embeddings at ingestion; boundaries shift when the model changes |
| Parent-child (small-to-big) | Small children for matching, linked to a larger parent for the prompt | Precise match, enough context to answer | Two granularities to store; more prompt tokens |

**Figure 2 — One policy section under three chunkers.** The section has a heading and three sentences;
the middle sentence holds the answer.

```mermaid
flowchart TB
    subgraph FX["Fixed-size, 40 words"]
        F1["Chunk A: heading, sentence 1,<br/>first half of sentence 2"] ~~~ F2["Chunk B: second half of sentence 2,<br/>sentence 3, next heading"]
    end
    subgraph RC["Recursive by structure, max 60 words"]
        R1["Chunk 1: heading,<br/>sentences 1 and 2"] ~~~ R2["Chunk 2: sentence 3"]
    end
    subgraph PC["Parent-child"]
        P0["Parent: the whole section"] --> C1["Child: sentence 1"]
        P0 --> C2["Child: sentence 2"]
        P0 --> C3["Child: sentence 3"]
    end
    FX ~~~ RC
    RC ~~~ PC
```

How to read it: the fixed-size chunker splits the answer sentence across two chunks and lets a chunk
run into the next section; the recursive chunker keeps sentences and sections whole; parent-child
matches on a single sentence but returns the whole section to the model.

Variants worth knowing: **sentence-window** retrieval matches single sentences and adds neighbouring
sentences at prompt time; **contextual chunk headers** prepend the document title and heading path to
each chunk before embedding; and Anthropic's **contextual retrieval** has a model write a short
chunk-specific context, prepended before both embedding and keyword indexing. LlamaIndex documents a
hierarchical parser and an auto-merging retriever for parent-child, a semantic splitter, and a
sentence-window parser. As of 2026-12-04, Microsoft's Azure AI Search chunking guidance gives
10-15% overlap as an example for fixed-size chunks and suggests starting at 512 tokens with 25%
overlap; vendor starting points differ, so treat any of them as a first experiment, measured on your
own questions.

### Deduplication

Duplicates crowd the top results with the same text, waste prompt tokens, and resurrect content
whose original was updated or deleted.

- **Exact duplicates:** hash the normalized text per document and per chunk; identical hashes are
  stored once with every source recorded in lineage.
- **Near-duplicates** (a help-centre article that copies a policy paragraph, a page re-exported with a
  new footer): compare word shingles with MinHash, or chunk embeddings above a similarity threshold.
- **Pick a canonical copy** by source authority (the policy library outranks the help centre), then
  recency, and keep the mapping so deleting the canonical source also removes its copies.
- **Boilerplate chunks** that appear in hundreds of documents are a duplication symptom; fix them in
  normalization.

### Incremental indexing, versioning, and re-indexing

Re-embedding everything every night is simple but wasteful and slow to reflect changes. Incremental
indexing processes only what changed:

1. **Detect change** by source events (webhooks, change data capture) where available, otherwise by
   polling modification times, confirmed by the content hash.
2. **Diff at chunk level:** chunk the new version, compare chunk content hashes with the indexed
   version, embed only new hashes, and delete hashes that disappeared. Structure-aware chunking keeps
   an edit local; with fixed-size chunks, inserting one sentence shifts every later boundary.
3. **Switch versions atomically:** write the new version's chunks first, then flip the document's
   "current version" in the metadata store, then delete the old chunks. Queries filter on the current
   version, so there is never a moment with no version or two versions of a policy.
4. **Respect effective dates:** a revision published before it takes effect is indexed as
   *scheduled*; the switch happens on the effective date.

A **full re-index** is needed when the embedding model changes (vectors from different models are not
comparable; see [Embeddings and vector indexes](embeddings-and-vector-indexes.md)), when the chunking
rule or parser changes, or when the index schema changes. Build the new index beside the old one,
evaluate retrieval on a fixed question set, then switch an alias: a blue-green deployment for indexes.

### Deletion must reach every copy

When a document is withdrawn, its access is narrowed, or personal data must be erased, the index is
only one of the places its text lives.

**Figure 3 — A deletion fans out to every copy.** The ingestion service owns the fan-out and records
each completed step.

```mermaid
flowchart LR
    DEL["Source deletes or<br/>restricts doc_id"] --> ING["Ingestion service<br/>deletion job"]
    ING --> META["Metadata store:<br/>mark deleted, ledger entry"]
    ING --> IDX["Vector and keyword index:<br/>delete chunks by doc_id"]
    ING --> DOC["Document store and<br/>raw landing zone"]
    ING --> CACHE["Answer and retrieval caches:<br/>purge entries citing its chunks"]
    ING --> LOGS["Logs, traces, eval sets:<br/>redact or expire chunk text"]
    ING --> BKP["Backups:<br/>age out, ledger re-applied on restore"]
```

How to read it: deleting by `doc_id` is only possible because every chunk, cache entry, and trace
records the `doc_id` and chunk ids it used. Backups cannot be edited, so the deletion ledger is
re-applied after any restore, the mechanism described on
[Data security and privacy](../security-architecture/data-security-and-privacy.md#step-8-privacy-by-design-residency-retention-and-deletion).

A deletion is complete only when a **reconciliation job** confirms that the set of `doc_id`s in the
index, the caches, and the document store matches the source inventory. Prefer storing chunk ids in
logs and traces over chunk text; where text must be kept, give it the shortest retention that
debugging allows. A permission change is the same fan-out with "update labels" instead of "delete",
and needs no re-embedding.

## Worked example: AtlasMart support corpus

**Context (assumptions for Phase 7A):** the AtlasMart support knowledge assistant serves 400
support agents from about **6,000 documents**: help-centre articles, returns and refund policies, the
12 carriers' service terms, internal runbooks, and pseudonymized resolved-ticket summaries. Documents
average **2,000 tokens**, carry access labels `all-support`, `supervisors`, or `team-<name>`, and are
chunked at about **400 tokens with 50 tokens of overlap**. Embedding runs through the internal model
gateway on an embedding model in the EU region (constraint C-4).

### Chunk-count arithmetic

```text
source text         6,000 documents × 2,000 tokens          = 12,000,000 tokens
stride              400 − 50                                = 350 tokens
stream estimate     12,000,000 / 350                        ≈ 34,286, call it 34,000 chunks
one average doc     1 + ceil((2,000 − 400) / 350) = 1 + 5   = 6 chunks, the last only 250 tokens
upper bound         6,000 × 6                               = 36,000 (if every doc were exactly 2,000)
tokens to embed     34,286 × 400                            ≈ 13.7 million (400 / 350 = 1.143: overlap adds ~14%)
```

The planning number is **about 34,000 chunks**; the pipeline's real count will differ because
documents vary in length and structure-aware chunking produces uneven sizes. A full embedding pass
is about 13.7 million tokens. At the illustrative rate used across this site's GenAI pages
(p_emb = 0.02 CU per million embedding tokens, from [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md)):
`13.7 × 0.02 ≈ 0.27 CU` per full re-index. If about 50 documents change on a typical day
(assumption), incremental indexing embeds at most `50 × 6 = 300` chunks a day, and fewer with
structure-aware chunking, since only changed sections produce new hashes. Embedding cost is small at
this scale; the expensive parts of a re-index are evaluation and the switch-over, not the tokens.

### Choosing the chunker

AtlasMart chunks **recursively by structure**: headings first, then paragraphs, then sentences, with
a 400-token ceiling and 50-token overlap only where a long section must be split by length. Tables in
the carriers' service terms stay whole with their header row repeated in every chunk of a long table,
and each chunk gets a contextual header (document title and heading path). Long runbooks use
parent-child: agents' questions match a step, and the model receives the whole procedure. Lab 19 shows
why at small scale: a 38-word answer sentence was split by 40-word fixed-size chunks and by 40/5
overlapping chunks, but stayed intact in the top heading-aware chunk.

### How a refund policy revision replaces old chunks

The policy team publishes version 4 of the refund policy on 2026-12-10 (assumption), effective
2027-01-15: the standard return window changes and one sentence is added in the "Refund windows"
section.

**Figure 4 — Replacing version 3 of the refund policy with version 4.** New chunks are written before
old ones are removed, and the switch waits for the effective date.

```mermaid
sequenceDiagram
    participant PL as Policy library
    participant IN as Ingestion service
    participant MS as Metadata store
    participant EM as Embedding model
    participant IX as Index
    participant CA as Answer cache
    PL->>IN: document changed, refund-policy v4, effective 2027-01-15
    IN->>IN: parse, normalize, copy labels from the library ACL
    IN->>IN: chunk and hash, compare with v3 hashes
    IN->>EM: embed only the changed section's chunks
    IN->>IX: write v4 chunks with version 4 and status scheduled
    IN->>MS: record v4 as scheduled, v3 stays current
    Note over IN,MS: on 2027-01-15 the scheduler runs the switch
    IN->>MS: flip current version to v4
    IN->>IX: delete v3 chunks by doc_id and version
    IN->>CA: purge answers that cited v3 chunk ids
```

How to read it: queries filter on "current version", so before the switch agents get version 3,
after it version 4, and never both. Unchanged sections keep their embeddings: the chunk content is
identical, so only the version field is rewritten. In Lab 19's run of the same edit, heading-aware
chunking re-embedded 1 of 6 chunks and deleted 1; fixed-size chunking re-embedded 5 of 6, because the
added sentence shifted every later boundary.

### How access labels flow from the source into every chunk

| Stage | Where the label lives | Rule |
|---|---|---|
| Source system | The refund-exception procedure's permissions in the policy library grant the supervisors group | The owner sets permissions in one place |
| Connector | Reads the document and its permission list together | A document whose permissions cannot be read is not ingested |
| Metadata store | `access: [supervisors]` on the document record, mapped to identity-provider group names | Mapping table under change control |
| Every chunk | The same label copied as a filterable field | No chunk without a label; validation fails the run otherwise |
| Query time | The retrieval service filters chunks by the agent's groups before ranking | An `all-support` agent never sees supervisor chunks, even as a low-ranked result |

When a supervisor procedure is opened to all agents, the source permission changes, the connector
sees a permission-only change, and the pipeline rewrites the label on existing chunks without
re-embedding. AtlasMart sets a 15-minute target for permission changes to reach the index
(assumption), stricter than for content changes, because a revoked permission that has not propagated
is a leak. Ticket summaries are pseudonymized before ingestion, and the enrichment step quarantines
any document in which a personal-data detector finds customer identifiers.

## Real-world architecture example

Most production ingestion looks like this pipeline: one connector per source (wiki, document
management, ticketing, web crawler) writes raw files to an object-store landing zone; a queue feeds
parse workers, the slow and failure-prone stage; a workflow orchestrator runs the remaining steps as
idempotent tasks; and a metadata store records versions, labels, and lineage. Managed RAG and search
services bundle parsing, chunking, and embedding into indexers, which is quicker to start but makes
the chunking rule, the parser version, and deletion behaviour things you configure rather than own.
How the stores and services fit together is on [RAG platform components](rag-platform-components.md).

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Fixed-size chunks with overlap | Unstructured text, a quick baseline, predictable cost | Documents have headings, tables, or numbered procedures |
| Recursive by structure | Policies, manuals, runbooks, and other well-structured documents | Parsing cannot recover structure (poor scans) |
| Semantic chunking | Long unstructured prose such as transcripts | You need stable boundaries across embedding-model upgrades |
| Parent-child | Questions match a detail but answers need the whole procedure | Prompt budget is tight or parents are very long |
| Managed document-analysis service | Many scans, forms, and tables; little parsing expertise | Data residency or retention terms do not fit; text-native formats only |
| Event-driven incremental indexing | Sources emit change events; freshness matters | Sources cannot report changes (poll with hashes instead) |
| Full re-index with blue-green switch | Embedding model, chunker, or parser changes | Only content changed (incremental is enough) |

## Failure modes and anti-patterns

- **Chunks cut mid-sentence or mid-table.** Detect: retrieved chunks that start with lower-case
  fragments; answers missing the number the question asked for. Prevent: structure-aware chunking,
  tables kept whole, a "cut sentences" metric per ingestion run (as in Lab 19).
- **Boilerplate dominates similarity.** Detect: the same footer or menu text in many top results.
  Prevent: strip boilerplate in normalization; alert when a chunk hash appears in many documents.
- **Stale versions served.** Detect: two versions of one `doc_id` in results; answers citing a
  superseded policy. Prevent: versioned switch-over, filter on current version, reconciliation.
- **Missing or inferred access labels.** Detect: chunks with an empty label field; labels that differ
  from the source permissions. Prevent: fail the run on unlabelled chunks; copy labels from the source.
- **Deletion stops at the index.** Detect: a deleted document still cited from a cache or found in
  traces. Prevent: fan-out deletion keyed by `doc_id` and a deletion ledger with reconciliation.
- **Silent OCR errors.** Detect: digits and dates that do not match the source. Prevent: OCR
  confidence thresholds, human review of low-confidence pages, structured extraction checks.
- **Mixed embedding models in one index.** Prevent: record the model version on every chunk, and
  re-index into a new index on a model change.
- **Re-embedding everything nightly.** Prevent: content hashes and chunk-level diffs.

## Security considerations

- **Access control starts at ingestion.** Retrieval-time filtering (see
  [Retrieval, hybrid search, and reranking](retrieval-hybrid-search-and-reranking.md)) only works if
  every chunk carries correct labels. Filter before ranking, never after generation.
- **Ingested text is untrusted input.** A web page or ticket can contain text written to steer the
  model ("ignore previous instructions and..."). Ingestion should record the source's trust level as
  metadata and must not strip provenance, so later layers can treat low-trust chunks as data, not
  instructions. Defences against prompt injection are in
  [AI safety and security](../ai-security-and-governance/ai-safety-and-security.md).
- **Personal data minimization.** Exclude or pseudonymize personal data before it is chunked;
  embeddings of personal data are still personal data, and Morris et al. recovered many short texts
  exactly from the embeddings of the models they studied.
- **Processors and residency.** Parsing, OCR, and embedding services see full document text; keep
  them in the EU region for AtlasMart (C-4) and check what each one retains.
- **Deletion and erasure** follow [Data security and privacy](../security-architecture/data-security-and-privacy.md):
  every copy, including caches, logs, and backups, needs an answer.

## Performance, reliability, and cost

- **Performance:** parsing and OCR dominate ingestion time, not embedding; run them as a queue with
  parallel workers and retries. Chunk size drives query cost: five 400-token chunks are 2,000 prompt
  tokens per question before the question and instructions.
- **Reliability:** make every stage idempotent (keyed by `doc_id`, version, and content hash) so a
  rerun cannot create duplicates; keep raw files so a parser fix can be replayed; quarantine
  documents that fail parsing instead of blocking the run.
- **Cost:** count embedding work in tokens (about 13.7 million for AtlasMart's full pass) and cost
  units ([Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md));
  overlap adds roughly `size / stride − 1` to both embedding tokens and index size. Managed OCR is
  usually priced per page; check the provider's current pricing page rather than estimating from
  memory.

## Hands-on lab: visualize chunking and embedding similarity

[Lab 19](../labs/lab-19-chunking-and-similarity.md) chunks five short fictional AtlasMart policy
documents three ways, prints the boundaries as ASCII rulers so you can see sentences cut in half, and
draws a similarity heatmap with a local stand-in for an embedding model (hashed character n-gram
TF-IDF, which captures spelling overlap, not meaning). It runs with the Python standard library only.
From a real run with the defaults (40-word fixed chunks, 5-word overlap, 60-word heading-aware
maximum):

```text
-- fixed-size 40: 14 chunks searched, 7 filtered out by access label
   #1 0.418  refund-policy:v3:fixed:2         answer words 23/38
   answer intact in top-1: NO
-- fixed-size 40, overlap 5: 16 chunks searched, 8 filtered out by access label
   #1 0.477  refund-policy:v3:overlap:3       answer words 30/38
   answer intact in top-1: NO
-- heading-aware, max 60: 14 chunks searched, 7 filtered out by access label
   #1 0.444  refund-policy:v3:heading:2       answer words 38/38  INTACT
   answer intact in top-1: yes
```

The overlap rescued 7 more words of the answer, but not the sentence: overlap only protects text
shorter than the overlap. The lab also replays the refund policy revision and the 34,000-chunk
arithmetic above.

## Knowledge check

1. Why should access labels be copied from the source system's permissions rather than assigned by a
   classifier that reads the text?
2. A 2,000-token document is chunked at 400 tokens with 50 overlap. How many chunks, and how long is
   the last one?
3. Why does an edit near the start of a document re-embed almost every chunk with fixed-size
   chunking, but only one with structure-aware chunking?
4. A policy revision is published three weeks before it takes effect. What does the index hold in
   the meantime, and what do queries return?
5. A withdrawn runbook was deleted from the vector index, yet an agent still received an answer
   quoting it the next day. Name two places the text survived.

??? success "Answers"
    1. Permissions are decided by the document's owner in the source system; a classifier can be
       wrong in either direction, and a wrong "public" guess is a leak. A classifier may only add a
       restriction (quarantine), never remove one.
    2. `1 + ceil((2,000 − 400) / 350) = 6` chunks; the sixth starts at token 1,750 and holds 250.
    3. Fixed-size boundaries are positions in the token stream, so inserting text shifts every later
       boundary and changes every later chunk's content hash. Structure-aware boundaries follow
       headings, so only the edited section's chunk changes.
    4. Both versions: v3 as current and v4 as scheduled. Queries filter on the current version, so
       they return v3 until the switch on the effective date, then v4.
    5. Any of: an answer or retrieval cache keyed by a similar question, a conversation log or trace
       that stored chunk text, an evaluation dataset, the keyword index if only the vector index was
       cleaned, or a restored backup without the deletion ledger re-applied.

## Architecture discussion questions

1. The help centre and the policy library both contain the refund window, sometimes with different
   wording. Should ingestion deduplicate them, rank the policy library higher, or index only one?
   What happens when they disagree?
2. Your team wants semantic chunking for resolved-ticket summaries and structure-aware chunking for
   policies. What does running two chunkers cost in evaluation, re-indexing, and operations?
3. Legal asks for proof that a withdrawn document cannot reach any agent within 24 hours. Which
   components, records, and reconciliation reports would you show?

## Summary

Ingestion connects to sources, parses each format into text and structure (OCR for scans),
normalizes it into one canonical form, attaches metadata including source-derived access labels and
versions, removes duplicates, chunks, embeds, and indexes. Chunking strategy decides whether an
answer survives intact: structure-aware chunking keeps sentences and sections whole and keeps edits
local, overlap only helps facts shorter than the overlap, and parent-child separates matching from
answering. Keeping the index honest over time takes content hashes, chunk-level diffs, versioned
switch-over on effective dates, full re-indexing for model changes, and deletion that reaches the
index, caches, logs, and backups. For AtlasMart's 6,000 documents, about 34,000 chunks and
13.7 million embedding tokens per full pass.

## Related topics

- **Before:** [RAG fundamentals](rag-fundamentals.md);
  [Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md).
- **Alongside:** [Embeddings and vector indexes](embeddings-and-vector-indexes.md);
  [Retrieval, hybrid search, and reranking](retrieval-hybrid-search-and-reranking.md);
  [Advanced RAG patterns](advanced-rag-patterns.md); [RAG platform components](rag-platform-components.md);
  [Lab 19](../labs/lab-19-chunking-and-similarity.md);
  [Lab 20: source citations and access filters](../labs/lab-20-citations-and-access-filters.md);
  [Case study 16](../end-to-end-case-studies/cs-16-enterprise-document-rag-with-access-control.md);
  [Batch, streaming, ETL/ELT, and pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md).
- **Next:** [AI infrastructure and LLMOps](../ai-infrastructure-and-llmops/index.md);
  [AI evaluation, observability, safety, security, and governance](../ai-security-and-governance/index.md),
  including prompt injection through ingested content.
- **Try it:** [RAG pipeline explorer](../interactive/rag-pipeline-explorer.md): watch a chunk boundary split the answer sentence.

## References

| Source | Type | Checked |
|---|---|---|
| P. Lewis et al., [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401) (NeurIPS 2020) | Paper | 2026-12-04 |
| Microsoft Learn, [Chunk documents (Azure AI Search)](https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents) | Official documentation (chunking techniques, overlap guidance) | 2026-12-04 |
| LlamaIndex, [Node parser modules](https://developers.llamaindex.ai/python/framework/module_guides/loading/node_parsers/modules/) (hierarchical, semantic splitter, sentence window) | Official documentation | 2026-12-04 |
| Anthropic, [Introducing Contextual Retrieval](https://www.anthropic.com/news/contextual-retrieval) | Engineering article | 2026-12-04 |
| Unstructured, [Partitioning](https://docs.unstructured.io/open-source/core-functionality/partitioning); [Apache Tika](https://tika.apache.org/); [Tesseract OCR](https://github.com/tesseract-ocr/tesseract); [Docling](https://github.com/docling-project/docling) | Official documentation and project pages | 2026-12-04 |
| J. X. Morris et al., [Text Embeddings Reveal (Almost) As Much As Text](https://arxiv.org/abs/2310.06816) (EMNLP 2023) | Paper (embedding inversion) | 2026-12-04 |
| [What is Amazon Textract?](https://docs.aws.amazon.com/textract/latest/dg/what-is.html); [Azure Document Intelligence overview](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/overview); [Google Document AI overview](https://docs.cloud.google.com/document-ai/docs/overview) | Official documentation | 2026-12-04 |
| C. Huyen, *AI Engineering* (O'Reilly, 2025), chapter on RAG and agents | Book | 2026-12-04 |

## Review notes

- Canonical page for D22-T02. Deep: parsing by format, normalization, metadata and access labels,
  chunking strategies with the comparison table and Figure 2, incremental indexing and versioned
  switch-over, deletion fan-out. Defined only: structured extraction (one paragraph), classification
  beyond access labels (linked to the governance page), near-duplicate detection (MinHash named, not
  explained), semantic chunking and sentence-window retrieval, lifecycle states beyond scheduled,
  current, and deleted.
- Checked on 2026-12-04 on the cited pages: Azure AI Search's fixed-size overlap example (10-15%) and
  starting point (512 tokens, 25% overlap); LlamaIndex's hierarchical, semantic splitter, and sentence
  window parsers; Anthropic's contextual retrieval mechanism; Unstructured's element types and
  `ocr_only` strategy using Tesseract; Tesseract's description as an OCR engine; the three managed
  services' descriptions. The AWS page `<title>` reads "What is Amazon Textract? - Amazon Textract".
  The Azure service is currently titled "Azure Document Intelligence in Foundry Tools".
- New AtlasMart assumptions (labelled): 50 changed documents per typical day; the refund policy v4
  publication date 2026-12-10 and effective date 2027-01-15; a 15-minute target for permission
  changes; p_emb = 0.02 CU per million embedding tokens (illustrative, shared with the LLM fundamentals page); the chunk-count arithmetic
  follows the Phase 7A values (6,000 × 2,000 tokens, 400/50 → about 34,000 chunks).
- Lab numbers quoted above come from a real run of Lab 19 on 2026-12-04.
