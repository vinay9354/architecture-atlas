---
title: Embeddings and vector indexes
description: "Embedding models and dimensions, dense and sparse vectors, similarity and normalization, exact and approximate search (HNSW, IVF, PQ), vector stores, filters, scale, and security."
domain: "Retrieval-Augmented Generation and vector search"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D22-T03
prerequisites:
  - Math for machine learning
  - Neural networks and deep learning
  - RAG fundamentals
  - Document ingestion and chunking
tags:
  - rag-and-vector-search
  - embeddings
  - vector-search
  - approximate-nearest-neighbour
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Embeddings and vector indexes

> An embedding model turns each chunk of text into a vector so that "similar meaning" becomes "nearby
> point", and a vector index finds the nearest points to a question quickly. The architecture
> questions are not about the maths: how many bytes the vectors cost, whether exact search is still
> fast enough, how much recall an approximate index gives up, how access filters interact with it,
> and what happens when the embedding model changes and every vector must be rebuilt.

!!! abstract "Page facts"
    **Level:** Intermediate (embeddings, similarity, and exact search are Level 1-2; HNSW, IVF, PQ,
    filtering, partitioning, and re-embedding are Level 3) · **Status:** Draft ·
    **Time:** 60-75 minutes · **Last verified:** 2026-12-04

## Learning objectives

After this page you should be able to:

- Explain what an embedding model produces, what its dimension costs, and how dense and sparse
  vectors differ; pick a similarity measure and normalize vectors consistently.
- Compute the memory of a vector collection and decide whether exact (flat) search is enough.
- Explain how HNSW, IVF, and product quantization trade recall for latency and memory, and which
  parameters move each trade-off.
- Choose between a dedicated vector database and a vector extension in an existing database, and
  design metadata filtering, partitioning, and replication around access control.
- Plan a re-embedding when the embedding model changes, and treat vectors as sensitive data.

## Prerequisites

- [Math for machine learning](../ai-ml-foundations/math-for-machine-learning.md) — dot product,
  cosine similarity, Euclidean distance, and why normalized vectors rank alike under all three.
  This page uses them without re-deriving.
- [Neural networks and deep learning](../ai-ml-foundations/neural-networks-and-deep-learning.md) —
  what an embedding is and how transformers produce one.
- [RAG fundamentals](rag-fundamentals.md) and
  [Document ingestion and chunking](document-ingestion-and-chunking.md) — where chunks come from
  and what the retrieval step feeds.

## The problem this solves

A RAG system must find, among tens of thousands of chunks, the few that answer a question, within a
small slice of the answer's latency budget. Keyword search finds chunks that share words with the
question but misses "parcel arrived smashed" when the policy says "damaged on arrival". Embeddings
fix the vocabulary gap by comparing meaning, but they create two new problems: comparing a question
with every vector gets slow and memory-hungry as the corpus grows, and the faster approximate
indexes sometimes miss the right chunk, silently. This page is about measuring and choosing that
trade-off.

## What it is

An **embedding model** is a neural network that maps a piece of text to a fixed-length list of
numbers, its **embedding** (vector). The model is trained so that texts with similar meaning get
vectors pointing in similar directions. The vector's length, its **dimension** `d`, is fixed by the
model: every chunk and every question embedded by that model has exactly `d` numbers. A **vector
index** stores the chunk vectors with their ids and metadata and answers **nearest-neighbour**
queries: "the `k` vectors most similar to this query vector". **Exact** (flat, brute-force) search
compares the query with every vector; **approximate nearest neighbour (ANN)** search compares it with
a cleverly chosen fraction and accepts that it may occasionally miss a true neighbour.

| Layer | What it is | AtlasMart support assistant |
|---|---|---|
| Embedding model | Text in, `d` numbers out; the same model for chunks and questions | A generic embedding model behind the internal model gateway (EU region) |
| Vectors | One per chunk, plus id and metadata | About 34,000 chunk vectors with document id and access label |
| Index | Exact scan, or an ANN structure (HNSW, IVF, IVF-PQ) | Exact scan first (worked example) |
| Store | A vector database, or a vector column in an existing database | Either; the choice is in the trade-offs table |

## Mental model

Think of a library where every book is placed in a huge room so that books on similar subjects sit
close together. Answering a question means walking to the spot where the question "belongs" and
picking up the nearest books. Exact search walks past every shelf; an index is a set of signposts
("returns policies: north-east corner") that gets you to the right area quickly.

**Where the analogy breaks:** the room has hundreds or thousands of dimensions, not three, so
"nearby" behaves strangely (most points are roughly equally far apart). The signposts are built from
the data and can send you to the wrong corner, so an ANN index can miss the best book without telling
you. And the room's layout belongs to one embedding model: switch models and every book moves, so
you must re-shelve the whole library before a single new question can be answered.

## Key terms

| Term | Meaning on this page |
|---|---|
| Embedding (glossary term) | A vector produced by a model for a piece of text, arranged so similar texts get nearby vectors |
| Embedding model | The model that produces embeddings; queries and documents must use the same one |
| Dimension `d` | The number of values in each vector, fixed by the model |
| Dense / sparse vector | Almost every value non-zero (neural embeddings) / almost every value zero, one position per vocabulary term (TF-IDF, BM25 weights, learned sparse models) |
| L2 normalization | Scaling a vector to length 1; not the database normalization in the glossary |
| Exact (flat) search | Scoring the query against every stored vector; perfect recall, cost linear in the count |
| Approximate nearest neighbour (ANN) | Search that scores only part of the collection and may miss true neighbours |
| Recall@k (for ANN) | Of the true top-k found by exact search, the share the ANN index also returned |
| HNSW | Hierarchical Navigable Small World: a layered proximity graph searched greedily from the top |
| IVF | Inverted file index: vectors grouped by nearest centroid; a query scans only a few groups |
| Product quantization (PQ) | Compressing a vector by splitting it into sub-vectors and storing each as a small codebook index |
| Metadata filter | A condition on non-vector fields (access label, document type) applied with the vector search |
| Embedding inversion | Reconstructing (part of) the original text from its embedding |

## How it works

### Indexing path and query path

**Figure 1 — Two paths through a vector store.** The indexing path runs when documents change; the
query path runs for every question. Both must use the same embedding model and normalization.

```mermaid
flowchart TB
    subgraph IDX["Indexing path (on document change)"]
        CH["Chunks with metadata<br/>(document id, access label)"] --> EM1["Embedding model<br/>(model id + version)"]
        EM1 --> N1["Normalize to length 1"]
        N1 --> ST["Vector store:<br/>id, vector, metadata"]
    end
    subgraph QRY["Query path (every question)"]
        Q["Agent question"] --> EM2["Same embedding model"]
        EM2 --> N2["Normalize to length 1"]
        N2 --> F["Search with the user's<br/>access filter"]
        F --> K["Top-k chunk ids<br/>and scores"]
    end
    ST --> F
```

How to read it: the arrow from the store into the search box is the only link between the two
paths. If the indexing path's model, version, or normalization differs from the query path's, the
scores are meaningless even though nothing errors.

### Embedding models and dimensions

Most text-retrieval embedding models are **bi-encoders**: question and chunk are embedded
independently, so chunk vectors can be computed once and stored (a cross-encoder reranker, which
reads question and chunk together, is on [D22-T04](retrieval-hybrid-search-and-reranking.md)). The
Sentence Transformers documentation distinguishes **symmetric** search (query and documents alike,
such as matching similar questions) from **asymmetric** search (a short question against a longer
passage), which is the RAG case, and recommends models and encoding methods trained for it.

Properties an architect checks on a candidate model, from its own documentation:

- **Dimension.** Memory and scan time grow linearly with `d`. A larger dimension is not
  automatically better for your corpus; evaluate on your own questions (D22-T04, D25).
- **Maximum input length.** Text beyond it is truncated, often silently, so chunk size must fit.
- **Languages, domain, licence, and region.** AtlasMart needs an EU-region endpoint (C-4).
- **Version stability.** A model change means re-embedding everything (worked example).

Storage precision is a separate choice: `float32` uses 4 bytes per value, `float16` 2, an 8-bit
integer 1, and binary quantization 1 bit. pgvector, for example, documents `vector`, `halfvec`
(half precision), `bit`, and `sparsevec` types and suggests binary quantization with re-ranking to
keep large indexes in memory (README, checked 2026-12-04).

### Dense and sparse vectors

A **dense** vector from a neural model has `d` values, nearly all non-zero, and no single position
means anything on its own. A **sparse** vector has one position per vocabulary term and stores only
the non-zero ones: classic TF-IDF and BM25 weights, or **learned sparse** models such as SPLADE,
which predict term weights and add related terms that the text did not contain (Formal et al.,
2021). Sparse vectors excel at exact identifiers (an order number, a carrier code); dense vectors at
paraphrase. Combining them is hybrid search, covered on
[Retrieval, hybrid search, and reranking](retrieval-hybrid-search-and-reranking.md).
[Lab 17](../labs/lab-17-basic-rag-pipeline.md) uses a sparse TF-IDF vector as a local stand-in and
shows exactly where it fails.

### Similarity measures and normalization

The [maths page](../ai-ml-foundations/math-for-machine-learning.md) defines the dot product, cosine
similarity, and Euclidean (L2) distance, and shows that for vectors of length 1 all three give the
same ranking. The practical rules:

1. **Use the measure the model was trained for**, stated in its documentation.
2. **Normalize once, at write time and at query time**, then use the inner product: it equals cosine
   similarity and is the cheapest to compute. The Sentence Transformers documentation recommends
   exactly this for speed.
3. **Never mix**: an un-normalized vector scored by inner product lets long vectors win regardless of
   direction.
4. **Know your database's sign convention.** pgvector exposes `<->` (L2 distance), `<#>` (negative
   inner product, because Postgres index scans only sort ascending), and `<=>` (cosine distance,
   that is `1 − cosine similarity`).

### Exact search and the recall, latency, memory triangle

Exact search computes `n` dot products of length `d` per query: `n × d` multiply-adds, reading all
`n × d × bytes-per-value` of vectors. It returns the true top-k every time, needs no build step,
and handles filters trivially (skip the rows that fail). pgvector performs exact search unless you
create an approximate index, and its README warns that adding one changes query results.

ANN indexes cut the work per query by giving up some **recall**. Every ANN design moves along three
axes: **recall** (how often the true neighbours come back), **latency** (work per query), and
**memory** (bytes per vector including index overhead), plus **build time**. Recall is measured
against exact search on a sample of real queries: recall@10 = 0.95 means 95% of the true top-10
appeared. Without that measurement nobody knows what the index is missing.

### HNSW: a layered graph

**HNSW** (Malkov and Yashunin, 2016) builds a **proximity graph**: each vector is a node linked to
some of its near neighbours. Search starts somewhere and greedily hops to whichever neighbour is
closer to the query, until no neighbour is closer. On a flat graph, long distances take many hops,
so HNSW adds **layers**: every node is in layer 0, and each node is also placed in higher layers with
a probability that falls off exponentially, so the top layers hold few nodes joined by long links.
The paper likens this to a skip list.

**Figure 2 — An HNSW sketch with eight vectors (A to H) and a query q closest to H.** Each box is one
layer; lines are graph links; layer 2 holds two nodes, layer 1 four, layer 0 all eight.

```mermaid
flowchart LR
    subgraph L2["Layer 2: few nodes, long links"]
        A2["A: entry point"] --- F2["F: closest to q<br/>on this layer"]
    end
    subgraph L1["Layer 1: more nodes"]
        A1["A"] --- C1["C"] --- F1["F: start here"] --- H1["H: closest to q<br/>on this layer"]
    end
    subgraph L0["Layer 0: every vector, short links"]
        A0["A"] --- B0["B"] --- C0["C"] --- D0["D"] --- E0["E"] --- F0["F"] --- G0["G"] --- H0["H: start here,<br/>search ef candidates"]
    end
```

How to read it: search enters at the fixed entry point A on the top layer and hops greedily to F,
the closest node there; it then steps down to F on layer 1 and hops to H; on layer 0 it explores
around H, keeping a list of the `ef` best candidates, and returns the best `k`. The long top-layer
links cross most of the space in one hop; the dense bottom layer gives precision.

The parameters, conceptually (names as in the paper, FAISS, and pgvector):

| Parameter | When it applies | Raising it |
|---|---|---|
| `M` | Build | More links per node: better recall and robustness, more memory and slower inserts |
| `efConstruction` (`ef_construction`) | Build | A wider candidate search when linking each new node: a better graph, slower build |
| `efSearch` (`ef_search`, `ef`) | Query, tunable per query | More candidates explored: higher recall, higher latency; must be at least `k` |

pgvector's defaults, as documented on 2026-12-04, are `m = 16`, `ef_construction = 64`, and
`hnsw.ef_search = 40`. Its README also notes that HNSW has a better speed-recall trade-off than its
IVF index but slower builds and more memory, and needs no training step. FAISS documents HNSW's
memory as the vector plus about `M × 2 × 4` bytes of links per vector (layer 0 stores up to `2M`
neighbours as 4-byte ids).

### IVF and product quantization

**IVF** (inverted file) runs k-means on a sample to find `nlist` **centroids** (the coarse
quantizer), and assigns every vector to the list of its nearest centroid. A query is compared with
the centroids, and only the `nprobe` closest lists are scanned. A true neighbour sitting just across
a list boundary is missed if its list is not probed, so `nprobe` is the recall dial. pgvector's
`ivfflat` suggests starting with `rows / 1000` lists up to a million rows and `sqrt(lists)` probes,
and notes that setting probes equal to lists is exact search.

**Product quantization** (Jégou, Douze, and Schmid, 2011) compresses the vectors themselves. Split
each `d`-dimensional vector into `M` sub-vectors; for each sub-space learn a small codebook (with
8 bits, 256 sub-centroids) by k-means; store each sub-vector as the index of its nearest
sub-centroid. A vector becomes `M` bytes instead of `4d`. FAISS combines both as **IVF-PQ**: lists
from IVF, codes from PQ, often followed by a **re-rank** of the best candidates using full
vectors kept elsewhere.

**A small PQ example (invented numbers, squared Euclidean distance).** `d = 4`, `M = 2` sub-vectors of
2 values, 4 sub-centroids each (2 bits):

| Codebook | Code 0 | Code 1 | Code 2 | Code 3 |
|---|---|---|---|---|
| First half (values 1-2) | (0, 0) | (1, 0) | (0, 1) | (1, 1) |
| Second half (values 3-4) | (0, 0) | (0.5, 0.5) | (1, 0) | (0, 1) |

1. **Encode** `x = (0.9, 0.2, 0.4, 0.6)`. First half `(0.9, 0.2)` is nearest to code 1, `(1, 0)`
   (squared distance `0.01 + 0.04 = 0.05`); second half `(0.4, 0.6)` is nearest to code 1,
   `(0.5, 0.5)` (`0.01 + 0.01 = 0.02`). Stored: `(1, 1)`, 4 bits instead of 16 bytes of `float32`.
2. **Query** `q = (1.0, 0.0, 0.5, 0.5)`. Precompute one small table per half: squared distance from
   `(1, 0)` to codes 0-3 is `1, 0, 2, 1`; from `(0.5, 0.5)` to codes 0-3 is `0.5, 0, 0.5, 0.5`.
3. **Score** any stored vector with `M` table lookups: for `x`, `0 + 0 = 0`. The true squared distance
   is `0.1² + 0.2² + 0.1² + 0.1² = 0.07`. The gap is the quantization error, which is why IVF-PQ
   systems re-rank the final candidates with full vectors.

**Figure 3 — IVF-PQ: build once, then search a few lists of compressed codes.**

```mermaid
flowchart TB
    subgraph BUILD["Build"]
        B1["k-means on a sample:<br/>nlist centroids"] --> B2["Assign each vector<br/>to its nearest list"]
        B2 --> B3["Split each vector into M parts,<br/>store one code per part"]
    end
    subgraph SEARCH["Query"]
        S1["Compare q with the<br/>nlist centroids"] --> S2["Pick the nprobe<br/>closest lists"]
        S2 --> S3["Build a distance table:<br/>q's parts vs each codebook"]
        S3 --> S4["Score every code in those<br/>lists by M table lookups"]
        S4 --> S5["Re-rank the best few<br/>with full vectors, return k"]
    end
    B3 -.->|"lists of codes"| S2
```

How to read it: the build path is offline and needs representative training data (an IVF or PQ index
trained on last year's documents can fit new topics badly). On the query path, `nprobe` decides how
many lists are opened and therefore both recall and latency; the table makes each comparison a few
lookups instead of `d` multiplications.

### Vector databases versus vector extensions

| Option | What it is | Favour when | Watch out for |
|---|---|---|---|
| Vector extension in an existing database (for example pgvector for PostgreSQL) | A vector column type, distance operators, and HNSW or IVF indexes inside the database you already run | Vectors fit one database; you want transactions, joins with metadata, existing backups, and existing access controls | Index memory and build load on a database that also serves other work; scaling beyond one node is your problem |
| Dedicated vector database | An engine built around ANN indexes, usually with built-in sharding, replication, and filtered search | Very large collections, high query rates, many tenants, or frequent bulk rebuilds | Another stateful system to secure, back up, and keep in sync with the source documents |
| Vector search library (for example FAISS) | Index structures and algorithms in a library you embed in your own service | Custom serving, offline batch similarity, research | No persistence, access control, or replication unless you build them |

Equivalent features exist in many managed databases and search engines; check each product's
current documentation for its index types and filter behaviour rather than relying on a feature
list. The decision rarely turns on raw speed at AtlasMart's size; it turns on operations, access
control, and where the source of truth lives. The vector index is **derived data**: it can always be
rebuilt from the document store and the embedding model ([RAG platform components](rag-platform-components.md)).

### Metadata filters: pre-filtering, post-filtering, and why ANN struggles

Most real queries carry a filter: access labels, document type, language, freshness. Three
strategies exist.

- **Post-filtering:** run the ANN search for `k` (or a few times `k`) results, then drop those that
  fail the filter. Simple, but a selective filter leaves fewer than `k` results. pgvector's README
  gives the arithmetic: with its default `ef_search` of 40 and a condition matching 10% of rows,
  about 4 rows survive on average.
- **Pre-filtering:** select the rows that pass, then search only those. With exact search this is
  perfect. With an ANN index it is awkward, because the graph or lists were built over all vectors:
  skipping non-matching nodes during a graph walk can disconnect it, and the search may stall far
  from the true neighbours.
- **Filter-aware or iterative search:** the engine keeps scanning until enough matching results are
  found. pgvector added iterative index scans in version 0.8.0, bounded by limits you set, with
  strict or relaxed ordering.

**Figure 4 — Choosing a filtering strategy.** Answer the questions from the top.

```mermaid
flowchart TB
    Q1{"Is the filter an<br/>access-control boundary?"}
    Q1 -->|"yes"| SEC["Enforce it inside the retrieval<br/>query, never only in the prompt or UI"]
    Q1 -->|"no"| Q2
    SEC --> Q2{"How many rows pass<br/>the filter?"}
    Q2 -->|"few (thousands)"| PRE["Pre-filter, then exact search:<br/>perfect recall, cheap"]
    Q2 -->|"a few distinct values,<br/>each large"| PART["Partition or a partial index<br/>per value (per tenant, per label)"]
    Q2 -->|"many values, large share"| ITER["ANN with filter-aware or<br/>iterative scans; measure recall"]
```

How to read it: security comes first because the failure is a leak, not a worse answer. A post-filter
never returns forbidden rows, so it is safe, but it can return too few; whichever strategy you use,
measure filtered recall, not only unfiltered recall.

### Partitioning, replication, and scale

- **Partitioning (sharding).** Partition by tenant or access label when queries always carry it:
  each query touches one partition, and pgvector's README recommends list partitioning or separate
  tables for tenant isolation because a shared ANN index lets one tenant's vectors affect another's
  recall and speed. Partition by hash when no such key exists: each query **fans out** to every shard
  and the coordinator merges the per-shard top-k (scatter-gather), so the slowest shard sets latency.
- **Replication.** Read replicas add query throughput and availability; HNSW indexes are expensive
  to build, so replicas usually copy the built index (or the database's pages) rather than rebuild.
  Writes and deletes must reach every replica before a removed document stops appearing.
- **Memory first.** ANN indexes are fastest when vectors and links fit in RAM; pgvector reports when
  an HNSW build no longer fits its build memory setting. Size with the arithmetic below before
  choosing hardware, and keep headroom for building a second index during a model change.

## Worked example: AtlasMart's 34,000 support chunks

**Context (assumptions, Phase 7A):** the **support knowledge assistant** serves 400 support agents,
about 10,000 questions per day, busiest hour 15% → 1,500 questions per hour ≈ 0.42 per second.
The corpus is about 6,000 documents of 2,000 tokens on average, 12 million tokens in all, cut into
chunks of about 400 tokens with 50 tokens of overlap (D22-T02).

### How many vectors

Each new chunk starts 400 − 50 = 350 tokens after the previous one, so
`12,000,000 / 350 ≈ 34,286`, **about 34,000 chunks**. (Rounding per document would give up to 6
chunks per 2,000-token document, about 36,000; the order of magnitude is what matters here.)

### Memory for d-dimensional float32 vectors

**Assumption:** the embedding model returns `d = 1,024` dimensions; the table shows how sensitive the
answer is to that choice. One `float32` value is 4 bytes; MB here means 10⁶ bytes.

| Dimension `d` | Bytes per vector (`4d`) | 34,000 vectors | 340,000 vectors (10× growth) |
|---|---|---|---|
| 384 | 1,536 | 52.2 MB | 522 MB |
| 768 | 3,072 | 104.4 MB | 1.04 GB |
| **1,024 (assumed)** | **4,096** | **139.3 MB** | **1.39 GB** |
| 3,072 | 12,288 | 417.8 MB | 4.18 GB |

For the assumed model: `34,000 × 1,024 × 4 = 139,264,000 bytes ≈ 139 MB`. Chunk text and metadata
live in the document store; the vector store adds only an id and an access label per row. Storing
`float16` would halve this to about 70 MB.

### Is exact search enough? Yes, at this size

- **Work per query:** `34,000 × 1,024 = 34,816,000` multiply-adds, reading 139 MB.
- **Time per query (illustrative):** if one core streams about 5 GB/s of vectors (an assumption;
  measure your own hardware), one full scan takes `139 MB / 5 GB/s ≈ 28 ms`.
- **Load:** at 0.42 questions per second the scan keeps well under one core busy
  (`0.42 × 28 ms ≈ 12 ms` of work per second).
- **Filters:** AtlasMart must apply the agent's access labels before ranking. With exact search the
  filter is just a `WHERE` clause on the label: the result is the true top-k among the chunks the
  agent may read, with no filtered-recall problem at all.

So the first release uses **exact search** (in pgvector, a vector column with no ANN index, plus an
ordinary index on the access label), and exact results become the ground truth for any later
ANN evaluation.

### When to switch to ANN

The trigger is a measurement, not a corpus size. AtlasMart's rule (assumption): **move to HNSW when
the p95 retrieval latency at peak exceeds 100 ms**, the retrieval slice of the answer budget. Things
that would cross it:

- **10× more chunks** (all resolved tickets, or the employee-wide assistant in the
  [enterprise RAG exercise](../system-design-exercises/enterprise-rag.md)): 340,000 vectors, 1.39 GB,
  about 280 ms per scan at the same illustrative rate.
- **A customer-facing assistant**, multiplying the query rate far beyond 0.42 per second.
- **A larger model dimension**, scaling every number above linearly.

If it switches: HNSW with `M = 16` adds roughly `16 × 2 × 4 = 128` bytes of links per vector (about
4.4 MB at 34,000 vectors, 43.5 MB at 340,000), small next to the vectors. Tune `ef_search` upward
until recall@10 against exact search reaches the target (assumption: 0.95 on a set of 500 real,
pseudonymized agent questions), run filtered queries through iterative scans or per-label partitions,
and keep exact search available as the evaluation reference.

### Re-embedding when the embedding model changes

Vectors from two models live in different spaces: a question embedded by model B cannot be compared
with chunks embedded by model A, even when both have 1,024 dimensions. A model change (a new version,
a new provider, a deprecation) means **re-embedding every chunk** before switching queries.

- **Tokens:** `34,000 chunks × 400 tokens = 13.6 million tokens` (more than the 12 million source
  tokens, because overlap is embedded twice).
- **Cost units:** at the illustrative rate shared with [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md),
  `p_emb = 0.02 CU per million tokens`: `13.6 × 0.02 ≈ 0.27 CU`. Daily query embeddings are small by
  comparison: assume 20 tokens per question, `10,000 × 20 = 200,000 tokens/day`, `0.2 × 0.02 = 0.004 CU/day`.
- **The real cost is the cutover**, not the tokens: build the new collection beside the old one
  (memory doubles to about 280 MB during the switch), re-run the retrieval evaluation set, switch an
  alias so queries and index change model together, and keep the old collection until the rollback
  window ends. Store the embedding model id and version on every vector so a mixed collection is
  detectable.

## Real-world architecture example

A typical enterprise RAG deployment keeps documents in a document store (the source of truth), runs
an ingestion pipeline that chunks, embeds through a central embedding service or model gateway, and
writes vectors with metadata into a vector store, and serves retrieval through a retrieval service
that adds the caller's access filter to every query ([RAG platform components](rag-platform-components.md)).
For a single team's corpus of tens of thousands of chunks, a vector column in a database the team
already operates, searched exactly, is often enough; organisations with many
assistants and millions of chunks move to a shared vector platform with ANN indexes, per-tenant
partitions, and replicas (D24). In both, the vector store is rebuildable derived data, and its
backups matter less than the pipeline's ability to rebuild it.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Exact (flat) search | Up to roughly hundreds of thousands of vectors at modest query rates; selective filters; you need ground truth | Measured latency or cost at peak exceeds the budget |
| HNSW | Low latency at high recall on large collections; frequent queries | Memory is tight, or the collection is rebuilt very often (slow builds) |
| IVF (flat lists) | Faster builds and less memory than HNSW are worth some recall | Data drifts from the training sample; you cannot afford to retrain the lists |
| IVF-PQ | Collections too large for RAM even at reduced precision | Recall must be very high and you cannot re-rank with full vectors |
| `float16` or 8-bit storage | Memory is the constraint and an evaluation shows little recall loss | You have not measured the loss |
| Vector extension in an existing database | Vectors fit one database; joins, transactions, existing access controls | Index load would starve the database's main workload |
| Dedicated vector database | Very large scale, many tenants, high query rates | The team cannot operate another stateful system |
| Pre-filter + exact | Access-filtered queries over small subsets | The filtered subset is still millions of rows |
| Partition per tenant or label | Few, large, always-present filter values; isolation required | Thousands of tiny tenants (too many partitions) |

## Failure modes and anti-patterns

- **Mixed or mismatched models.** Queries embedded with a new model against old vectors, or a
  half-migrated collection. Detect: retrieval evaluation scores collapse; model id differs across
  rows. Prevent: model id and version on every vector, alias-based cutover.
- **Inconsistent normalization or metric.** Inner product on un-normalized vectors. Detect: long
  chunks dominate results. Prevent: normalize in one shared library used by both paths.
- **Unmeasured ANN recall.** Detect: you cannot state recall@k. Prevent: nightly comparison of a
  query sample against exact search; alert on drops after rebuilds or parameter changes.
- **Filtered search returns too few results.** Detect: result counts below `k` for some groups.
  Prevent: iterative scans, partitions, or exact search on small filtered subsets.
- **Zombie vectors.** A document is deleted or its access label changes, but its vectors remain.
  Detect: periodic reconciliation of vector ids against the document store. Prevent: deletes and
  label changes flow through the same pipeline as inserts, and the index is rebuilt when needed.
- **Silent truncation.** Chunks longer than the model's maximum input lose their tail. Prevent:
  check token counts at ingestion (D22-T02).
- **Stale IVF or PQ training.** Centroids trained on old data fit new topics badly. Prevent:
  retrain on a fresh sample when recall drifts.

## Security considerations

- **Access control belongs in the retrieval query.** Filter by the caller's groups before ranking
  (AtlasMart's rule), so a chunk the agent cannot read never reaches the prompt. Instructions in a
  prompt are not a control ([Identity and access management](../security-architecture/identity-and-access-management.md)).
- **Tenant isolation.** A shared ANN index mixes tenants' vectors; partitions or separate
  collections give stronger isolation and stop one tenant affecting another's recall, as the
  pgvector README notes.
- **Embeddings are sensitive data.** Embedding inversion research has shown that much of the original
  text can be reconstructed from some text embeddings (Morris et al., 2023). Treat vectors as
  sensitive as their source: same encryption, access control, retention, and residency (C-4: vectors
  of EU data stay in the EU) ([Data security and privacy](../security-architecture/data-security-and-privacy.md)).
- **Poisoning and manipulation.** A document crafted to sit near many queries can be retrieved for
  unrelated questions and carry injected instructions. OWASP's 2026 Top 10 for LLM Applications lists
  vector and embedding weaknesses (LLM09:2026; LLM08 in the 2025 edition) among the risks. Control who can add documents, record
  provenance, and see AI security (D25).
- **Deletion and erasure.** Removing a document must remove its vectors and any cached results.

## Performance, reliability, and cost

- **Performance:** exact search time grows linearly with `n × d`; HNSW grows roughly
  logarithmically with `n` but depends on `ef_search`; IVF depends on `nprobe / nlist`. Measure p95
  at peak with filters on, not averages without them.
- **Reliability:** the vector store is derived data; keep the pipeline able to rebuild it from the
  document store, and measure how long a full rebuild takes (it bounds recovery time). Replicas
  cover node failure; a partial index is worse than a stale one, so build beside and swap.
- **Cost:** memory for vectors and index (the table above), embedding tokens for initial load,
  updates, and every query, and the double footprint during model changes
  ([Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: a basic RAG pipeline on local documents

[Lab 17](../labs/lab-17-basic-rag-pipeline.md) builds the whole path on ten short fictional AtlasMart
support documents with the Python standard library: ingest, chunk with overlap, embed with a TF-IDF
stand-in (explicitly **not** a semantic embedding), store length-1 vectors in an in-memory index with
**exact** cosine search, retrieve the top 3, assemble a prompt with numbered sources, and answer by
quoting the best sentences with citations, or say "I don't know" below a score threshold. Its
`--stats` output repeats this page's memory arithmetic at toy scale (28 chunks × 810 features ×
4 bytes = 90,720 bytes if stored densely), and one demo question ("arrived smashed") shows the
vocabulary gap that a real embedding model is meant to close.
[Lab 19](../labs/lab-19-chunking-and-similarity.md) explores chunking and similarity further.

## Knowledge check

1. Why must the query and the chunks be embedded by the same model, even if two models have the same
   dimension?
2. A team stores 2 million chunks as 768-dimension `float32` vectors. How much memory do the vectors
   need, and how many multiply-adds does one exact query take?
3. What does `ef_search` change in HNSW, and why can't it be lower than `k`?
4. A post-filtered ANN query for "supervisors" documents returns 2 results instead of 10. What
   happened, and name two fixes.
5. Why might AtlasMart's support assistant use exact search even though ANN indexes exist?

??? success "Answers"
    1. Each model arranges its own space; positions in one mean nothing in the other. Comparing
       across models produces scores that look valid but rank at random.
    2. `2,000,000 × 768 × 4 = 6,144,000,000 bytes ≈ 6.1 GB`; `2,000,000 × 768 ≈ 1.5 billion`
       multiply-adds per query.
    3. It sets how many candidates the layer-0 search keeps: more means higher recall and more
       work. The search returns the best `k` of those candidates, so it needs at least `k`.
    4. The index returned its top candidates first and the filter discarded most of them (few
       supervisor documents among them). Fixes: iterative or filter-aware scans, a partition or
       partial index per access label, or pre-filtering plus exact search on the small subset.
    5. At about 34,000 vectors and 0.42 queries per second a full scan is cheap, it gives perfect
       recall, and it makes the mandatory access filter trivial and exact.

## Architecture discussion questions

1. The embedding provider announces that the current model will be retired. Write the cutover plan:
   what runs in parallel, what is measured, who approves the switch, and how you roll back.
2. Product wants the support assistant opened to customers, at perhaps a hundred times the query
   rate. Which numbers on this page change, which index would you choose, and how would you prove
   recall did not fall?
3. Should AtlasMart's vectors live in the PostgreSQL database that already holds document metadata,
   or in a dedicated vector store owned by a platform team? Argue both and choose.

## Summary

Embedding models map text to fixed-length vectors whose dimension sets memory and scan cost; dense
vectors capture paraphrase, sparse vectors capture exact terms. Normalize once and use the inner
product, with the same model and version on both paths. Exact search is perfect and is often fast
enough for tens of thousands of vectors; ANN indexes (HNSW graphs, IVF lists, PQ codes) trade recall
for latency and memory, and that recall must be measured against exact search, with filters on.
Access filters belong inside the retrieval query; partitions isolate tenants; the vector store is
rebuildable derived data, as sensitive as the text it encodes, and a model change means rebuilding
all of it.

## Related topics

- **Before:** [Math for machine learning](../ai-ml-foundations/math-for-machine-learning.md);
  [Neural networks and deep learning](../ai-ml-foundations/neural-networks-and-deep-learning.md);
  [RAG fundamentals](rag-fundamentals.md);
  [Document ingestion and chunking](document-ingestion-and-chunking.md)
- **Alongside:** [Retrieval, hybrid search, and reranking](retrieval-hybrid-search-and-reranking.md);
  [Advanced RAG patterns](advanced-rag-patterns.md);
  [RAG platform components](rag-platform-components.md);
  [Lab 17: basic RAG pipeline](../labs/lab-17-basic-rag-pipeline.md);
  [Lab 19: chunking and similarity](../labs/lab-19-chunking-and-similarity.md);
  [NoSQL databases](../databases-and-storage/nosql-databases.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md)
- **Next:** [AI infrastructure and LLMOps, including embedding services and vector platforms](../ai-infrastructure-and-llmops/index.md);
  [AI evaluation, observability, safety, and security, including retrieval evaluation and vector poisoning](../ai-security-and-governance/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| Y. A. Malkov and D. A. Yashunin, [Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs](https://arxiv.org/abs/1603.09320) (arXiv 2016; IEEE TPAMI) | Paper (HNSW) | 2026-12-04 |
| H. Jégou, M. Douze, and C. Schmid, [Product Quantization for Nearest Neighbor Search](https://doi.org/10.1109/TPAMI.2010.57), IEEE TPAMI 33(1), 2011 | Paper (PQ, IVFADC) | 2026-12-04 |
| M. Douze et al., [The Faiss library](https://arxiv.org/abs/2401.08281) (arXiv 2024); FAISS wiki, [Faiss indexes](https://github.com/facebookresearch/faiss/wiki/Faiss-indexes) | Paper and official documentation | 2026-12-04 |
| [pgvector README](https://github.com/pgvector/pgvector) — types, distance operators, HNSW and IVFFlat options, filtering, iterative scans, multitenancy | Official documentation | 2026-12-04 |
| Sentence Transformers documentation, [Semantic Search](https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html) | Official documentation | 2026-12-04 |
| T. Formal, B. Piwowarski, and S. Clinchant, [SPLADE: Sparse Lexical and Expansion Model for First Stage Ranking](https://arxiv.org/abs/2107.05720) (SIGIR 2021) | Paper (learned sparse vectors) | 2026-12-04 |
| J. X. Morris et al., [Text Embeddings Reveal (Almost) As Much As Text](https://arxiv.org/abs/2310.06816) (EMNLP 2023) | Paper (embedding inversion) | 2026-12-04 |
| OWASP GenAI Security Project, [LLM09:2026 Vector and Embedding Weaknesses](https://genai.owasp.org/llm2026/llm092026-vector-and-embedding-weaknesses/) | Industry guidance | 2026-12-04 |

## Review notes

- Canonical page for D22-T03. Deep: embedding dimension and precision, normalization, exact versus
  ANN, HNSW, IVF, PQ, filtering, re-embedding. Defined only: embedding model selection criteria
  (no model names or scores), learned sparse vectors (SPLADE), scalar and binary quantization,
  scatter-gather on hash-sharded collections, replication of built indexes, embedding inversion,
  poisoning (deferred to D25).
- Checked on the cited pages on 2026-12-04: pgvector's exact-by-default behaviour, operators `<->`,
  `<#>`, `<=>`, type limits not quoted, HNSW defaults (`m` 16, `ef_construction` 64, `ef_search` 40),
  IVFFlat starting points (`rows / 1000` lists, `sqrt(lists)` probes), the 10%-filter example,
  iterative scans from 0.8.0, and the multitenancy advice; FAISS's per-vector memory formulas
  (`4d` flat, `4d + M × 2 × 4` HNSW, `M × nbits / 8` PQ); Sentence Transformers' symmetric versus
  asymmetric search and normalize-then-dot-product advice; the OWASP LLM09:2026 title (the 2026 edition, published October 2026, is current).
- The Jégou et al. paper is cited by DOI (doi.org answered HTTP 202 to an automated client, as is
  usual for that resolver); the open HAL copy (inria-00514462) returned a bot-check page, so it is
  not linked. arXiv titles checked for 1603.09320, 2401.08281, 2107.05720, and 2310.06816.
- New AtlasMart numbers (all labelled assumptions): `d = 1,024`; the 5 GB/s scan rate (illustrative
  only); the 100 ms retrieval p95 trigger; recall@10 target 0.95 on 500 questions; `p_emb` = 0.02 CU
  per million tokens (shared rate); 20 tokens per question. The 34,000 chunks use the stride arithmetic
  `12,000,000 / 350`. The PQ example uses invented numbers.
