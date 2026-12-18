---
title: Search architecture
description: "Inverted indexes, analyzers, BM25 and learning to rank, facets, autocomplete, fuzzy matching, and search clusters, with AtlasMart's product search sized, fed, and evaluated."
domain: "Advanced and emerging architecture"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-17
coverage_ids:
  - D27-T03
prerequisites:
  - Retrieval, hybrid search, and reranking
  - E-commerce architecture
  - Scaling, partitioning, and replication
  - How to estimate load, throughput, storage, and capacity
tags:
  - emerging-architectures
  - search
  - inverted-index
  - relevance
  - search-clusters
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Search architecture

> A search box looks like one feature; behind it sit a second copy of your data in a different shape,
> a pipeline that keeps the copy fresh, a ranking function that decides what customers see first, and
> a cluster sized by queries rather than by bytes. This page builds that machinery from the inverted
> index up, sizes AtlasMart's product search for sale day, and shows how to prove that a relevance
> change made results better rather than just different.

!!! abstract "Page facts"
    **Level:** Intermediate (indexes, analyzers, and query features: Level 1; BM25, sizing, and
    relevance metrics with arithmetic: Level 2; shard and replica choices, the update path, and the
    relevance process: Level 3) · **Status:** Draft · **Time:** 60-75 minutes ·
    **Last verified:** 2026-12-17

## Learning objectives

After this page you should be able to:

- Explain how an inverted index, an analyzer, and a ranking function turn text into ranked results,
  and why the same analyzer must run at index and query time.
- Design query features (parsing, facets, autocomplete, fuzzy matching) and say what each costs.
- Size a search cluster from queries per second and index size, and choose shards and replicas.
- Design the update path from a system of record to a near-real-time index, with a freshness budget.
- Evaluate relevance offline with a judged query set and online with experiments, and handle
  zero-result queries deliberately.

## Prerequisites

- [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md)
  — BM25 step by step, hybrid fusion, and retrieval metrics. This page uses them rather than
  repeating them.
- [E-commerce architecture](../industry-architectures/e-commerce.md) — search as a derived index of
  the catalogue, and the sale-day numbers reused here.
- [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md)
  — partitions, replicas, and fan-out.
- [How to estimate load, throughput, storage, and capacity](../performance-and-scalability/capacity-estimation.md)
  — peak factors and headroom.

## The problem this solves

A relational database answers "orders for customer 42" quickly; it answers "waterproof jacket for
kids" badly. `LIKE '%jacket%'` cannot use a B-tree index, scans every row, does not know "jackets" is
"jacket", cannot say which of 2,000 matches is best, and competes with the writes that take orders.
Users expect ranked results in a fraction of a second, typo tolerance, counts per size and price band,
and suggestions while they type, without slowing the system of record.

## What it is

**Search architecture** is the design of the components that make a body of content findable by
free text: an **indexing path** that analyzes source records into an inverted index, a **query path**
that parses the user's input, retrieves candidates, ranks them, and adds facets and suggestions, and a
**cluster** that spreads the index over nodes. It covers product, site, log, and enterprise search
and the retrieval stage of AI assistants. Apache Lucene underlies OpenSearch, Elasticsearch, and
Apache Solr; managed cloud services and database full-text features fill the role at smaller scale
(named neutrally, not ranked).

Maturity labels below are this page's judgment as of 2026-12-17, not an industry ranking:

| Capability | Maturity | Architect's one-line view |
|---|---|---|
| Inverted-index full-text search with BM25 | Established | The default for text; decades of practice |
| Facets, autocomplete, fuzzy matching | Established | Standard engine features; cost is in memory and query time |
| Learning to rank on top of BM25 | Established | Worth it once you have judged data or enough clicks |
| Hybrid lexical plus vector retrieval | Maturing | Clear wins on vague queries; adds an embedding pipeline and tuning |
| LLM-based query understanding and rewriting | Emerging | Useful for long natural-language queries; evaluate cost and latency per query |

## Mental model

Think of the **index at the back of a textbook**. You do not read every page to find "replication";
you look it up and get page numbers. An inverted index is that list for every word, with counts and
positions. The book's editor decided which words go in the index and in what form ("replicate, see
replication"): that is the **analyzer**. Deciding which of the listed pages to read first is
**ranking**. A library with many copies of the book, so many readers can look things up at once, is a
**cluster with replicas**.

**Where the analogy breaks:** a printed index is built once; a search index changes every second.
A reader judges relevance; an engine guesses it from statistics and signals, and the guesses must be
measured. And a search box is asked daily for words nobody indexed (zero-result queries).

## Key terms

| Term | Meaning on this page |
|---|---|
| Inverted index | A map from each term to the documents containing it (postings), with frequencies and positions (glossary term) |
| Analyzer | The chain that turns text into terms: character filters, a tokenizer, and token filters such as lowercasing, stemming, and synonyms |
| Segment | An immutable piece of an index; new documents go into new segments that are merged in the background |
| Refresh | Opening newly written segments for search; the source of near-real-time behaviour |
| Shard / replica | A partition of the index / a full copy of a shard that serves queries and takes over on failure |
| BM25 | The common term-weighting score: rare terms count more, repeats saturate, long documents are normalized (glossary term) |
| Facet | A count of results per value of a field (size, brand, price band), shown as filters |
| Judged query set | Sample queries with graded relevance labels per result, used to score ranking changes offline |

## How it works

### Full-text search and the inverted index

**Full-text search** finds documents by the words in them rather than by exact field values. The core
structure is the **inverted index**: for each term, a **postings list** of document ids, with term
frequency and, if phrase queries are needed, positions. A query for `rain jacket` reads two postings
lists and combines them; it never touches documents that contain neither word. Engines also keep
column-oriented **doc values** per field (price, brand, size) for sorting, filtering, and facet counts,
and may keep the original document (stored source) to return it. Lexical retrieval and the analyzer's
effect on codes are covered in depth on the
[retrieval page](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md#lexical-retrieval-and-the-inverted-index).

### Indexing: analyzers, segments, and refresh

**Figure 1** shows the two paths. The **analyzer** decides what can ever match: tokenization (split
`trail-running` into `trail` and `running`, or not), lowercasing, stopword removal, **stemming**
(`jackets` to `jacket`), and synonyms. Use the same analyzer at index and query time; a mismatch is
the most common reason a document "is in the index but never found". Different fields get different
analyzers: titles are stemmed, SKU codes and EAN barcodes are kept whole, and some fields are indexed
twice (stemmed and exact) so exact matches can score higher.

```mermaid
flowchart TB
    subgraph IDX["Indexing path"]
        SRC["Source record<br/>(catalogue event)"] --> MAP["Map to search document<br/>denormalize, enrich"]
        MAP --> AN1["Analyzer per field"]
        AN1 --> BUF["In-memory buffer<br/>and durability log"]
        BUF -->|"refresh, about every second"| SEG[("Immutable segments<br/>merged in background")]
    end
    subgraph QRY["Query path"]
        Q["User query"] --> PARSE["Parse and understand:<br/>fields, filters, phrases"]
        PARSE --> AN2["Same analyzer"]
        AN2 --> RET["Retrieve candidates<br/>from postings"]
        RET --> RANK["Rank: BM25 plus signals,<br/>optional rerank of the top N"]
        RANK --> OUT["Results, facets,<br/>suggestions"]
    end
    IDX ~~~ QRY
    SEG -.->|"searched by"| RET
```

*Figure 1. Indexing and query paths. The analyzer appears on both sides; segments become searchable at refresh.*

Writes go into an in-memory buffer and a durability log. A **refresh** writes the buffer as a new,
immutable **segment** and opens it for search; Elastic documents a one-second default refresh
interval, applied to indices that have received a search in the last 30 seconds (checked
2026-12-17). Segments are never modified: an update is a delete marker plus a new document, and
background **merges** drop deleted documents. Hence search is **near-real-time**, and frequent
updates to one document cost more than their size suggests. **Incremental** updates from events
coexist with **full rebuilds** into a new index behind an alias, which repair drift.

### Query parsing and understanding

The query parser turns raw input into a structured query: which fields to search, with what weights
(title above description), whether terms are combined with OR (recall) or AND (precision) or a
"minimum should match" between them, phrases in quotes, and filters. **Query understanding** goes
further: "men's rain jacket under 100" becomes a text query `rain jacket`, a filter
`gender = men`, and a range `price < 100`. Rules and dictionaries handle the frequent patterns;
classifiers or a language model can handle long natural-language queries (Emerging). Never pass
user syntax to the engine unescaped: expose a small query language of your own.

### Relevance and ranking: BM25 and learning to rank

**Relevance** is a judgment about the user's need; the engine can only estimate it. Ranking is
usually layered:

1. **Text score.** BM25 weights each matching term by its rarity (inverse document frequency), with
   diminishing returns for repeats (`k1`) and normalization by document length (`b`). The formula and
   a worked example are on the
   [retrieval page](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md#bm25-step-by-step);
   Elastic's defaults are `k1 = 1.2`, `b = 0.75` (theory: Robertson and Zaragoza, 2009). Field
   weights add structure: a title match is stronger evidence than a review match.
2. **Business and quality signals.** Availability, popularity, recent conversion, rating, freshness.
   Combine them with the text score by a function the team can explain, and keep "paid placement"
   visibly separate from relevance.
3. **Learning to rank.** A model takes features (BM25 per field, signals, query category match) for
   the top `N` candidates and reorders them. LambdaMART, a gradient-boosted tree method described by
   Burges (2010), is a common baseline. Training labels come from a judged set or from clicks, which
   are **position-biased** (people click what is on top), so click models or randomized experiments
   are needed before clicks become labels. Rerank only the top `N` (for example 100) to bound latency.

Personalization is a fourth layer for later: it complicates evaluation and caching and needs consent.

### Faceted search

A **facet** shows, for the current query, how many results have each value of a field: "Size: M (42),
L (37)". Facets are computed with **aggregations** over doc values of the matching documents, so their
cost grows with matches and facets requested. **Multi-select facets** count each facet as if its own
filter were not applied ("Brand: A or B" still shows C's count), so a query needs several
aggregations. **Variant-level facts** (size M *in stock*) need the document model to keep size and
availability together, or "M (42)" appears when none of the 42 has M in stock. Facets are the first
thing to shed on a bad day.

### Autocomplete

**Autocomplete** suggests completions as the user types, within a keystroke's time budget, so it
needs a cheaper path than full search. Common designs: an **edge n-gram** field (index `j`, `ja`,
`jac`, ... so a prefix is an ordinary term lookup) or an in-memory **prefix structure** such as a
finite-state transducer. Sources are popular past queries (filtered for offensive and personal
content, with a minimum count so one user cannot plant a suggestion), categories, and product titles.
Clients **debounce** (send after a short pause), and short prefixes cache well. Autocomplete volume is
a multiple of search volume, so it gets its own capacity line (see the worked example).

### Fuzzy search and spelling

**Fuzzy search** matches terms within an **edit distance** of the query term (insertions, deletions,
substitutions, and often transpositions). OpenSearch's `AUTO` fuzziness allows 0 edits for terms of
1-2 characters, 1 edit for 3-5, and 2 for 6 or more, and never more than 2 (checked 2026-12-17).
Fuzzy queries expand to many terms and cost more, so common designs try the exact query first and
apply fuzziness or a **"did you mean"** spelling suggestion only when results are few. Never apply
fuzziness to codes (SKU `JK-4410` must not match `JK-4411`), and prefer a curated synonym list for
known variants ("hoodie", "hooded sweatshirt") over fuzzy guesses.

### Distributed search: clusters, shards, and replicas

An index is split into **primary shards** (partitions of the documents); each primary has **replica
shards**, full copies on other nodes. Replicas give availability and **query throughput**: any copy
can serve a query. Shards give **data and indexing scale**: each holds part of the data and takes part
of the writes. A query is **scattered** to one copy of every shard and the results are **gathered**
and merged, in two phases (Figure 2).

```mermaid
sequenceDiagram
    participant C as Client
    participant CO as Coordinating node
    participant S1 as Shard 1 copy
    participant S2 as Shard 2 copy
    C->>CO: query rain jacket, top 10
    CO->>S1: query phase, local top 10 ids and scores
    CO->>S2: query phase, local top 10 ids and scores
    S1-->>CO: ids and scores
    S2-->>CO: ids and scores
    CO->>CO: merge, keep global top 10
    CO->>S1: fetch phase, documents for chosen ids
    S1-->>CO: documents
    Note over CO,S2: the same fetch goes to every shard holding a chosen id
    CO-->>C: results and facets
```

*Figure 2. Query-then-fetch across two shards. Every shard is in every query; the slowest shard sets the latency.*

Consequences for the architect:

- **More shards is not more throughput.** Every query visits every shard, so splitting a small index
  into five shards multiplies per-query work and exposes the query to the slowest of five. Elastic's
  guidance is shards of roughly 10-50 GB and under 200 million documents, and it warns that too many
  shards degrade search (checked 2026-12-17). Add **replicas** for query throughput.
- **Scores are per shard.** IDF uses each shard's statistics; with random routing the difference is
  negligible, and engines offer a slower mode that gathers global statistics first.
- **Placement.** Spread copies across zones so a zone loss leaves a copy of everything and enough
  capacity for peak. Under heavy indexing, some engines copy finished segments to replicas
  (segment replication) instead of re-indexing on every copy.

### Semantic, vector, and hybrid search

**Semantic search** retrieves by meaning: documents and queries are embedded as vectors, and the
nearest vectors are returned, so "something to keep the rain off at a festival" can find a poncho
with none of those words. Vector search misses exact identifiers and rare terms that BM25 handles
well, so production designs usually run **hybrid search**: lexical and vector retrieval in parallel,
fused by rank (reciprocal rank fusion) or normalized scores, optionally reranked by a cross-encoder.
The depth lives on two pages, not repeated here:
[Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md) (embedding
choice, HNSW and IVF, memory sizing, filters) and
[Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md#hybrid-retrieval-and-score-fusion)
(fusion, reranking, and evaluation). For product search, a sound first use is as a **fallback for
zero-result and long natural-language queries**, measured on the same judged set.

### Enterprise search and knowledge retrieval

**Enterprise search** indexes many internal sources (document management, wiki, tickets, CRM
knowledge) through connectors that copy text, metadata, and access control lists. Its defining
requirement is **permission trimming**: a result appears only if the user may open it in its source.
Early and late binding, group expansion, and permission-change lag are on
[Enterprise applications](../industry-architectures/enterprise-applications.md#enterprise-search-with-permission-trimming);
[case study 16](../end-to-end-case-studies/cs-16-enterprise-document-rag-with-access-control.md) is a full design.

**Knowledge retrieval** is search used as the first stage of an AI assistant: retrieve passages, then
let a model answer from them with citations ([RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md)).
The engine and relevance discipline are the same; the unit (chunks), the consumer (a model reading
the top 5), and the metric (recall of answer-bearing passages) change. AtlasMart keeps product search
and the support assistant's 34,000-chunk index separate: different owners, freshness, and access.

## Worked example: AtlasMart product search

The brief: relevant, in-stock products with filters and typo tolerance; price and stock changes in
results within a minute. Reused: 50,000 products (150,000 SKUs), 8 KB per document (E-5), 400,000 DAU
× 6 searches, ×5 daily and ×3 sale-day factors, 150 queries/s per node at 70% CPU (E-6), 10,000 and
50,000 updates a day (E-7), and a 1.5× readiness margin (E-12), from the
[e-commerce page](../industry-architectures/e-commerce.md#worked-example-atlasmarts-commerce-platform-on-sale-day).
New assumptions are S-1 to S-9.

| # | Assumption (this page) | Value |
|---|---|---|
| S-1 | On-disk index size relative to the raw document (postings, doc values, stored source) | 1.5× |
| S-2 | Autocomplete requests per search (after client debouncing) | 3 |
| S-3 | One suggestion node at 70% CPU (in-memory prefix lookups, to be load-tested) | 2,000 lookups/s |
| S-4 | Share of sold order lines that move a SKU between in stock and out of stock | 5% |
| S-5 | Indexer bulk rate cap on the live index | 500 updates/s |
| S-6 | Freshness budget per stage (relay, log, indexer batch, bulk call, refresh) | 5 + 5 + 5 + 2 + 1 s |
| S-7 | Judged query set: queries; grades | 400; 0-3 |
| S-8 | Offline gate for a ranking change | No segment's nDCG@10 drops by more than 1 point; overall improves |
| S-9 | Zero-result rate today; target | 6%; 3% |

### Step 1: index size and document model

One document per **product** (not per SKU), with variant attributes flattened into fields such as
`sizes_in_stock: [M, L]`, so facets count products, not three copies of the same jacket.

- Raw documents: 50,000 × 8 KB = **400 MB**. On disk (S-1): 400 MB × 1.5 = **600 MB** per copy.
- Against the 10-50 GB per-shard guidance, 600 MB is far below one shard: **one primary shard**.
  Splitting would make every query visit several shards for no gain. Even the brief's stretch case of
  1,000,000 products is 1,000,000 × 8 KB × 1.5 = 12 GB, still one shard.

### Step 2: query capacity, shards, and replicas

- Queries: 400,000 × 6 = 2,400,000 a day ÷ 86,400 ≈ **28/s** average; × 5 ≈ **140/s** daily peak;
  × 3 ≈ **420/s** sale-day peak; readiness test at 420 × 1.5 = **630/s**.
- Nodes: 630 ÷ 150 = 4.2, so **5 nodes**, each holding a full copy: **1 primary + 4 replicas**, spread
  2 + 2 + 1 over three zones. Losing a two-node zone leaves 3 × 150 = 450/s, above the 420/s peak.
- Storage: 5 copies × 600 MB = **3 GB**; each copy fits in its node's file cache.
- Ordinary days: 140 × 1.5 = 210/s fits 2 nodes; three zones need **3**. Add replicas the day before.
- Autocomplete (S-2, S-3): 420 × 3 = **1,260/s** at sale peak, 1,890/s at readiness, which is
  **three times the search load**. On the search nodes it would need 1,890 ÷ 150 ≈ 13 more nodes; on a
  separate in-memory suggestion service it needs 1,890 ÷ 2,000 → 1 node, run as **3** (one per zone).
  This is the component most designs forget.

### Step 3: the update path from catalogue changes

```mermaid
flowchart TB
    subgraph OWN["Owners (systems of record)"]
        CAT[("Catalogue store")] ~~~ PRC[("Pricing")] ~~~ INV[("Inventory")]
    end
    OWN -->|"outbox relay"| LOG[("Event log<br/>keyed by product id")]
    LOG --> IXR["Indexer: fetch current state,<br/>build document, batch 5 s"]
    IXR -->|"bulk partial updates,<br/>capped at 500/s"| LIVE[("Live index<br/>behind alias")]
    CAT -->|"nightly full rebuild"| NEW[("New index")]
    NEW -->|"checks pass, alias swap"| LIVE
    IXR -->|"failures"| DLQ[("Dead letters,<br/>replayed")]
```

*Figure 3. AtlasMart's search update path. Events say what changed; the indexer reads current state from the owners.*

- **Events carry ids, not truth.** The indexer re-reads current state from the owners, so reordered
  or duplicate events cannot leave an old price in the index.
- **Stock writes only on transitions.** 60,000 orders × 3 lines = 180,000 stock decrements a day; with
  S-4, 180,000 × 5% = **9,000** cross the in-stock boundary. Indexing counts would turn every sale
  into an index write; indexing a boolean per size writes only transitions.
- **Volume.** Sale-day eve: 50,000 + 9,000 = 59,000 updates ÷ 86,400 ≈ **0.7/s** on average, trivial.
  The risk is a bulk publish: the e-commerce page's 40,000 price changes at the S-5 cap take
  40,000 ÷ 500 = **80 s**, beyond the 60 s freshness target. Decision: bulk price changes carry an
  effective time and are published at least an hour before the sale opens.
- **Freshness budget** (S-6): 5 + 5 + 5 + 2 + 1 = **18 s** worst case per ordinary change, against
  60 s. Monitor it as "age of the newest event applied" per partition, alerting at 45 s.

### Step 4: relevance evaluation with a judged query set

1. **Sample** 400 queries (S-7) from anonymized logs: 100 head, 200 torso and tail, 50 attribute
   queries ("trail shoes size 42"), 50 past zero-result queries. **Pool** the top 10 from the current
   ranking and each candidate; **judge** 0-3 with written guidelines, two judges on 20% of queries.
2. **Score** nDCG@10 per segment (metric definitions on the
   [retrieval page](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md#retrieval-evaluation)),
   plus the zero-result rate. Gate S-8: a candidate goes to an online test only if no segment drops
   more than 1 point and the overall score improves.
3. **Test online.** An A/B test compares search-to-cart rate and clicks in the top three; offline and
   online must agree before rollout. Refresh a quarter of the set each season as the catalogue changes.

### Step 5: zero-result handling

At S-9, 2,400,000 × 6% = **144,000** searches a day end with nothing; the 3% target halves that to
72,000. Zero results are handled as a ladder, each rung logged so the team can see which one rescued
the query:

(1) the **exact query** with synonyms and stemming; (2) **spelling**: fuzzy matching (never on codes)
or "did you mean"; (3) **relax**: drop the weakest term or lower "minimum should match", and say so;
(4) a **semantic fallback** for long or descriptive queries (hybrid pilot); (5) **out-of-stock**
matches shown as "back soon"; (6) **category links and popular items**, with the query sent to a
weekly merchandising review that adds synonyms, redirects ("returns" to the returns page), or content.

The mini-lab below runs rungs 1 and 2 on a tiny catalogue.

## Real-world architecture example

A common production shape: owners publish change events through an outbox; an **indexer** service
builds search documents and writes bulk partial updates; a **search cluster** of one or a few shards
with replicas across zones sits behind an alias, rebuilt nightly or on analyzer change; a **search
API** owns query parsing, synonyms, and the ranking function so clients never send engine queries; a
separate **suggestion service** serves autocomplete; **query and click logs** flow to the analytics
platform for judged-set sampling, learning-to-rank training, and zero-result review; and an optional
**vector index** serves the hybrid pilot.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Dedicated search engine | Free text, relevance, facets, typo tolerance at scale | A few hundred records where database filters suffice |
| Document per product (variants flattened) | Facets should count products; variants share most text | Variants differ in text or are sold separately |
| One shard, many replicas | Index fits one shard; load is queries | Data or indexing rate outgrows one primary |
| More primary shards | Index beyond tens of GB, or heavy indexing | Small index with high query volume |
| Learning to rank | Judged data or debiased clicks exist; ranking is a revenue lever | No evaluation set yet |
| Hybrid lexical plus vector | Vague or long queries; zero results from vocabulary gaps | Identifier-heavy queries; no team to run embeddings |

## Failure modes and anti-patterns

- **Search as the system of record.** Checkout trusts the index's price. Prevent: results are hints;
  owners are re-read at cart and checkout.
- **Analyzer mismatch.** Documents indexed with stemming, queries without (or the reverse). Detect:
  judged-set drops after a mapping change. Prevent: one analyzer definition per field, tested.
- **Oversharding.** Tiny shards slow every query. Prevent: shards from data, replicas from queries.
- **Silent staleness.** The indexer stalls and results show yesterday's prices. Detect: event-age
  metric per partition. Prevent: alerts, dead letters, nightly rebuild.
- **Tuning by anecdote.** Prevent: every ranking change passes the judged set and an online test.
- **Fuzzy everything.** Codes and short words match nonsense. Prevent: fuzziness by field and length.
- **Autocomplete forgotten in capacity.** The suggestion load, three times search, lands on the search
  nodes on sale day. Prevent: a separate capacity line and service.

## Security considerations

- **Query injection and abuse.** Accept a constrained query language; escape user input; cap result
  window, facet count, and query length; rate-limit per client to stop scraping of the full catalogue.
- **Access control.** The engine is a data store: private network, authenticated service identities,
  no public engine endpoint. Enterprise search must trim by permission inside the query, not in the UI.
- **Logs contain personal data** typed into the box: pseudonymize, set retention, and filter
  suggestion sources ([Data security and privacy](../security-architecture/data-security-and-privacy.md)).
- **Ranking manipulation.** Sellers may stuff keywords; validate content and discount fraud signals.

## Performance, reliability, and cost

- **Performance:** latency is the slowest shard plus merge plus fetch; keep result windows small,
  facets few, and the index in file cache; measure p95 and p99 per query class.
- **Reliability:** replicas across zones, checked alias swaps, degraded modes (drop facets, then
  personalization, then category browse). Search down must never stop checkout.
- **Cost:** nodes follow peak queries: pre-scale for known peaks; ordinary days run 3 nodes, not 5.

## Hands-on lab: an inverted index with BM25

This mini-lab builds the core of a search engine with the Python standard library (Python 3.14.7): an
analyzer, an inverted index, BM25 ranking, synonyms, a fuzzy fallback, facet counts, an in-stock
filter, and nDCG@3 on a five-query judged set. The catalogue is a fictional AtlasMart extract.

1. Save the script as `mini_search.py` and run `python3 mini_search.py`.
2. Explain why the denim jacket (p11) ranks above the winter jacket (p02) for `rain jacket`.
3. Add `"parka": ["winter", "jacket"]` to `SYNONYMS` and rerun. What else would you change so that
   p02 ranks second for `rain jacket`?

```python
"""A tiny product search engine: analyzer, inverted index, BM25, fuzzy fallback, facets, nDCG."""
import math
import re
from collections import Counter, defaultdict

PRODUCTS = {  # fictional AtlasMart catalogue extract: id -> (title and description, category, in stock)
    "p01": ("Waterproof rain jacket with hood, lightweight shell", "outerwear", True),
    "p02": ("Insulated winter jacket, water resistant, warm hood", "outerwear", True),
    "p03": ("Packable rain poncho for festivals", "outerwear", False),
    "p04": ("Trail running shoes, waterproof membrane", "footwear", True),
    "p05": ("Leather hiking boots, waterproof, ankle support", "footwear", True),
    "p06": ("Canvas trainers, white, everyday", "footwear", True),
    "p07": ("Rain cover for backpacks up to 40 litres", "bags", True),
    "p08": ("Hiking backpack 30 litres with rain cover included", "bags", True),
    "p09": ("Wool hiking socks, three pairs", "accessories", True),
    "p10": ("Kids rain boots, rubber, yellow", "footwear", True),
    "p11": ("Denim jacket, classic fit", "outerwear", True),
    "p12": ("Umbrella, compact, wind resistant", "accessories", True),
}
STOP = {"for", "with", "and", "the", "to", "up", "a", "of"}
SYNONYMS = {"raincoat": ["rain", "jacket"], "sneaker": ["trainer"]}  # query-time expansion
K1, B = 1.2, 0.75                                                  # common BM25 defaults


def analyze(text):  # lowercase, split on non-alphanumerics, drop stopwords, strip a plural 's'
    toks = [t for t in re.findall(r"[a-z0-9]+", text.lower()) if t not in STOP]
    return [t[:-1] if len(t) > 3 and t.endswith("s") and not t.endswith("ss") else t for t in toks]


postings, doc_len = defaultdict(dict), {}       # term -> {doc: tf}; doc -> length in terms
for doc, (text, _, _) in PRODUCTS.items():
    terms = analyze(text)
    doc_len[doc] = len(terms)
    for term, tf in Counter(terms).items():
        postings[term][doc] = tf
N, AVGDL = len(PRODUCTS), sum(doc_len.values()) / len(PRODUCTS)


def idf(term):
    n = len(postings.get(term, {}))
    return math.log(1 + (N - n + 0.5) / (n + 0.5))


def edit_distance(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def rewrite(query, fuzzy, synonyms):  # expand synonyms; swap unknown terms for a close known one
    out, notes = [], []
    for term in analyze(query):
        near = [t for t in postings if edit_distance(term, t) == 1] if (
            fuzzy and term not in postings and len(term) >= 4) else []   # roughly 'AUTO': 1 edit
        if synonyms and term in SYNONYMS:
            out += SYNONYMS[term]
            notes.append(f"{term}->{'+'.join(SYNONYMS[term])}")
        elif near:
            out.append(max(near, key=lambda t: len(postings[t])))     # most common candidate
            notes.append(f"{term}->{out[-1]}")
        else:
            out.append(term)
    return out, notes


def search(query, fuzzy=True, synonyms=True, in_stock_only=True):
    terms, notes = rewrite(query, fuzzy, synonyms)
    hits = set().union(*(postings.get(t, {}) for t in terms))   # OR: any term may match
    if in_stock_only:
        hits = {d for d in hits if PRODUCTS[d][2]}
    scores = {d: sum(idf(t) * tf * (K1 + 1) / (tf + K1 * (1 - B + B * doc_len[d] / AVGDL))
                     for t in terms if (tf := postings.get(t, {}).get(d, 0))) for d in hits}
    ranked = sorted(scores, key=lambda d: (-scores[d], d))
    facets = Counter(PRODUCTS[d][1] for d in ranked)
    return ranked, scores, facets, notes


JUDGED = {  # graded relevance: 3 perfect, 2 good, 1 fair; unlisted = 0
    "rain jacket": {"p01": 3, "p02": 2, "p11": 1},
    "waterproof boots": {"p05": 3, "p10": 2, "p04": 1},
    "raincoat": {"p01": 3, "p02": 2},
    "hikng backpack": {"p08": 3, "p07": 1},
    "sneakers": {"p06": 3, "p04": 1},
}


def ndcg(ranked, grades, k=3):
    dcg = sum(grades.get(d, 0) / math.log2(i + 2) for i, d in enumerate(ranked[:k]))
    ideal = sorted(grades.values(), reverse=True)[:k]
    idcg = sum(g / math.log2(i + 2) for i, g in enumerate(ideal))
    return dcg / idcg


print(f"{N} documents, {len(postings)} terms, average length {AVGDL:.2f} terms")
for t in ("rain", "waterproof"):
    print(f"postings for '{t}':", dict(sorted(postings[t].items())), f"idf={idf(t):.3f}")
for q in ["rain jacket", "waterproof boots", "hikng backpack", "parka"]:
    ranked, scores, facets, notes = search(q)
    top = ", ".join(f"{d} {scores[d]:.2f}" for d in ranked[:3]) or "(none: log as zero-result)"
    print(f"\nq='{q}' notes={notes or '-'}\n  top3: {top}\n  facets: {dict(facets)}")

print("\nquery               plain nDCG@3   full nDCG@3   plain hits  full hits")
configs = {"plain": dict(fuzzy=False, synonyms=False), "full": {}}
totals, zeros = Counter(), Counter()
for q, grades in JUDGED.items():
    row = []
    for name, opts in configs.items():
        ranked = search(q, **opts)[0]
        totals[name] += ndcg(ranked, grades)
        zeros[name] += not ranked
        row.append((ndcg(ranked, grades), len(ranked)))
    print(f"{q:<18} {row[0][0]:>12.3f} {row[1][0]:>13.3f} {row[0][1]:>11} {row[1][1]:>10}")
n = len(JUDGED)
print(f"{'mean':<18} {totals['plain']/n:>12.3f} {totals['full']/n:>13.3f}"
      f"   zero-result queries: plain {zeros['plain']}/{n}, full {zeros['full']}/{n}")
```

Output of step 1, as run for this page:

```text
12 documents, 46 terms, average length 5.17 terms
postings for 'rain': {'p01': 1, 'p03': 1, 'p07': 1, 'p08': 1, 'p10': 1} idf=0.860
postings for 'waterproof': {'p01': 1, 'p04': 1, 'p05': 1} idf=1.312

q='rain jacket' notes=-
  top3: p01 2.04, p11 1.45, p02 1.15
  facets: {'outerwear': 3, 'bags': 2, 'footwear': 1}

q='waterproof boots' notes=-
  top3: p05 2.78, p10 1.67, p04 1.33
  facets: {'footwear': 3, 'outerwear': 1}

q='hikng backpack' notes=['hikng->hiking']
  top3: p08 2.59, p07 1.67, p09 1.33
  facets: {'bags': 2, 'accessories': 1, 'footwear': 1}

q='parka' notes=-
  top3: (none: log as zero-result)
  facets: {}

query               plain nDCG@3   full nDCG@3   plain hits  full hits
rain jacket               0.973         0.973           6          6
waterproof boots          1.000         1.000           4          4
raincoat                  0.000         0.939           0          6
hikng backpack            0.797         1.000           2          4
sneakers                  0.000         0.826           0          1
mean                      0.554         0.947   zero-result queries: plain 2/5, full 0/5
```

??? question "Hint: reading the output"
    `rain` appears in five products, so its idf (0.860) is lower than `waterproof`'s (1.312, three
    products). For `rain jacket`, p11 is short (4 terms against an average of 5.17), so BM25's length
    normalization lifts its `jacket` match above p02's; text statistics know nothing about winter or
    denim. The plain configuration returns nothing for `raincoat` and `sneakers` (vocabulary gaps)
    and loses `hiking` in the typo query; synonyms and the fuzzy fallback raise mean nDCG@3 from 0.554
    to 0.947 and remove both zero-result queries. `parka` still finds nothing: that is a query for the
    merchandising review. For step 3, consider a title field with its own weight and a category or
    "rain" attribute rather than more synonyms.

## Knowledge check

1. Why does an inverted index answer "rain jacket" faster than `LIKE '%jacket%'`, and what must be
   true of the analyzer for a document to be found?
2. AtlasMart's index is 600 MB per copy and peak readiness load is 630 queries/s. Why 1 primary and 4
   replicas rather than 5 primaries?
3. Why does the indexer re-read current state from the owners instead of applying the event payload?
4. Autocomplete is "just prefixes". Why does it get its own service in the worked example?
5. Name two reasons click logs cannot be used directly as relevance labels.
6. Give the zero-result ladder in order and say why each rung is logged.

??? success "Answer"
    1. The query reads only the postings lists for its terms instead of scanning every row. The same
       analyzer (tokenizer, lowercasing, stemming, synonyms) must run at index and query time, or the
       query's terms never equal the indexed ones.
    2. Every query visits every shard, so more primaries add per-query work and tail latency without
       adding throughput. 600 MB is far below the 10-50 GB per-shard guidance. Throughput comes from
       copies: 630 ÷ 150 = 4.2, so 5 full copies.
    3. Events can arrive twice or out of order; re-reading makes each write reflect the latest
       truth, so a late "price 90" event cannot overwrite the current "price 80".
    4. At 3 requests per search it is 1,260/s at sale peak (1,890/s at readiness), three times the
       search load; on search nodes that would need about 13 more nodes, on an in-memory suggester one
       node plus zone copies.
    5. Position bias (top results get clicks because they are on top) and presentation effects (only
       shown results can be clicked); also bots and abandoned sessions. Debias with click models or
       randomized experiments, or use judged labels.
    6. Exact with synonyms, spelling, relaxing terms, semantic fallback, out-of-stock matches, then
       category links and a merchandising review. Logging shows which rung rescued each query, so the
       team fixes the cause (a synonym, content) instead of relying on fallbacks.

## Architecture discussion questions

1. AtlasMart adds 2,000 marketplace sellers and 1,000,000 products, some with seller-specific prices.
   What changes in the document model, shard count, update volume, and abuse controls?
2. Marketing asks for "sponsored products" in search results. How do you add them without corrupting
   the judged set, the relevance metrics, or customer trust?
3. A team proposes replacing BM25 with vector-only semantic search because "it understands meaning".
   Which queries would you test first, and what result would make you agree?

## Summary

Search is a derived copy of the data: analyzers make terms, an inverted index finds candidates, and
ranking layers BM25, field weights, signals, and optionally a learned model. Facets, autocomplete, and fuzzy matching are standard but have their own
costs; autocomplete can out-load search. Clusters scale data with shards and queries with replicas,
and a small index wants one shard and many copies. Fresh results come from an event-driven indexer
with a measured freshness budget plus periodic rebuilds. Relevance is proven with a judged query set
and online tests, and zero results are handled as a logged ladder. For AtlasMart: 600 MB per copy,
1 primary and 4 replicas on 5 nodes for 630 queries/s, a separate suggestion service, and an 18-second
worst-case update path against a 60-second target.

## Related topics

- **Before:** [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md); [E-commerce architecture](../industry-architectures/e-commerce.md); [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md); [Capacity estimation](../performance-and-scalability/capacity-estimation.md)
- **Alongside:** [Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md);
  [Enterprise applications](../industry-architectures/enterprise-applications.md);
  [Case study 16](../end-to-end-case-studies/cs-16-enterprise-document-rag-with-access-control.md);
  [Lab 18: keyword, vector, and hybrid retrieval](../labs/lab-18-keyword-vector-and-hybrid-retrieval.md);
  [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md);
  [NoSQL databases](../databases-and-storage/nosql-databases.md)
- **Next:** [Application design exercises](../system-design-exercises/application-design-exercises.md)
  (search engine brief); [Real-time systems](real-time-systems.md);
  [Scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md)

## References

| Source | Type | Checked |
|---|---|---|
| S. Robertson and H. Zaragoza, [The Probabilistic Relevance Framework: BM25 and Beyond](https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf), *Foundations and Trends in Information Retrieval* 3(4), 2009 (author-hosted PDF) | Paper (BM25) | 2026-12-17 |
| C. J. C. Burges, [From RankNet to LambdaRank to LambdaMART: An Overview](https://www.microsoft.com/en-us/research/publication/from-ranknet-to-lambdarank-to-lambdamart-an-overview/), Microsoft Research technical report, 2010 | Report (learning to rank) | 2026-12-17 |
| Elastic, [Near real-time search](https://www.elastic.co/docs/manage-data/data-store/near-real-time-search), [Size your shards](https://www.elastic.co/docs/deploy-manage/production-guidance/optimize-performance/size-shards), and [Similarity settings](https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity) | Official documentation (refresh, shard sizing, BM25 defaults) | 2026-12-17 |
| OpenSearch, [Fuzziness](https://docs.opensearch.org/latest/query-dsl/fuzziness/) and [documentation home](https://docs.opensearch.org/latest/) | Official documentation (`AUTO` edit distances) | 2026-12-17 |
| [Apache Lucene](https://lucene.apache.org/core/) | Official project site (inverted-index library) | 2026-12-17 |
| G. V. Cormack, C. L. A. Clarke, and S. Büttcher, [Reciprocal Rank Fusion outperforms Condorcet and individual Rank Learning Methods](https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf), SIGIR 2009 | Paper (hybrid fusion) | 2026-12-17 |

## Review notes

- Canonical page for D27-T03. In depth: inverted index, analyzers, segments and refresh, query
  parsing, ranking (BM25 and learning to rank at principle level), facets, autocomplete, fuzzy,
  distributed search, and the AtlasMart example with a real-run mini-lab. Linked, not repeated: BM25
  arithmetic, fusion, reranking, metrics, vector indexes, permission trimming, RAG.
- Reused AtlasMart facts: 50,000 products, 150,000 SKUs, E-5 8 KB, 6 searches per DAU, ×5 and ×3,
  420/s, E-6 150 queries/s per node, 5 nodes, E-7 10,000 and 50,000 updates, E-12 1.5×, the 40,000-price
  bulk publish, 60,000 orders × 3 lines, the 60 s freshness in the search brief, 34,000 support chunks.
  New assumptions S-1 to S-9 (table). Derived: 600 MB per copy, 3 GB total, 630/s readiness, 450/s
  after a zone loss, 1,260/s and 1,890/s autocomplete, 9,000 stock transitions, 0.7 updates/s, 80 s
  bulk publish, 18 s freshness budget, 144,000 zero-result searches a day.
- Checks on 2026-12-17: Elastic near-real-time page (1 s default refresh, only for indices searched in
  the last 30 s); Elastic shard sizing (10-50 GB, under 200 million documents, oversharding warning);
  OpenSearch fuzziness (`AUTO`: 0 / 1 / 2 edits for 1-2 / 3-5 / 6+ characters, maximum 2,
  transpositions on by default). All reference URLs returned HTTP 200. Elastic's BM25 defaults
  were checked on the retrieval page on 2026-12-04 and the page returned 200 today.
- Maturity labels are this page's judgment; engines named neutrally. Lab run with `.venv/bin/python`
  (Python 3.14.7); output pasted unchanged.
