---
title: RAG fundamentals
description: "Why retrieval-augmented generation exists, its ingestion and query workflows, and when RAG beats fine-tuning, long context, or plain search, with AtlasMart's support assistant end to end."
domain: "Retrieval-Augmented Generation and vector search"
level: Intermediate
status: Draft
estimated_time: "45-60 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D22-T01
prerequisites:
  - LLM fundamentals
  - Prompt and context engineering
  - Neural networks and deep learning
tags:
  - rag-and-vector-search
  - rag
  - retrieval
  - llm-architecture
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# RAG fundamentals

> Retrieval-augmented generation (RAG) answers a question by first searching your own documents and
> then asking a language model to answer from what was found, citing it. It turns a model that
> knows the public internet up to its training date into an assistant that knows today's policy, but
> the answer can only be as good, as fresh, and as properly permissioned as the retrieval behind it.

!!! abstract "Page facts"
    **Level:** Intermediate (purpose and the two workflows are Level 1; stage-by-stage failure
    analysis and the comparison with fine-tuning, long context, and search are Level 2; access
    control, freshness, and cost at AtlasMart's scale are Level 3) · **Status:** Draft ·
    **Time:** 45-60 minutes · **Last verified:** 2026-12-04

## Learning objectives

After this page you should be able to:

- Explain what problem RAG solves, where the idea came from, and its two halves: parametric
  knowledge in the model and non-parametric knowledge in an index.
- Draw the ingestion workflow and the query workflow and say what each stage contributes to answer
  quality.
- Choose between RAG, fine-tuning, long-context prompting, and traditional search, with their costs
  and risks, and recognize when to combine them.
- Size a small enterprise RAG system (documents, chunks, queries, tokens) and place access control
  where it cannot leak: filter before ranking.

## Prerequisites

- [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md) — tokens, context windows,
  hallucination, and why a model's knowledge has a cut-off date.
- [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md) —
  how retrieved chunks are budgeted, ordered, and validated once they reach the prompt.
- [Neural networks and deep learning](../ai-ml-foundations/neural-networks-and-deep-learning.md) —
  embeddings as vectors that place similar text close together.

## The problem this solves

A large language model (LLM) answers from patterns learned in training. That knowledge stops at a
cut-off date, never included your private documents, cannot be updated by editing a wiki page, and
comes without a source: the model cannot say where a fact came from, and when it does not know, it
may produce a fluent guess (a hallucination). It also has no notion of who is asking: everything it
learned is available to every user. A support team needs the opposite: answers from this week's
returns policy, a link to the paragraph that says so, and nothing from documents the asker is not
cleared to read.

## What it is

**Retrieval-augmented generation (RAG)** fetches relevant documents at request time and adds them to
the model's prompt, so the answer is grounded in them rather than only in what the model memorized
(glossary definition). Lewis and colleagues (2020) introduced the term for a model that combined a
pre-trained sequence-to-sequence generator, which they called **parametric memory**, with a dense
vector index of Wikipedia reached through a neural retriever, the **non-parametric memory**, trained
together. They argued that such models are easier to update and can show the provenance of their
answers. Today "RAG" usually means the same retrieve-then-generate architecture built from separate
parts: a general-purpose hosted or self-hosted LLM, an embedding model, a search index, and
application code joining them, with no joint training.

The main components:

| Component | Role |
|---|---|
| Source connectors | Read documents from where they live (help centre, wiki, policy store, ticket system) |
| Ingestion pipeline | Parse, clean, attach metadata and access labels, split into chunks, embed, index |
| Embedding model | Turns text into vectors so similar meanings are near each other |
| Indexes | A vector index for semantic similarity, usually a keyword index too, plus metadata for filters |
| Retrieval service | Turns a question into candidate chunks: filter, search, fuse, rerank |
| Context assembler | Fits chunks, instructions, and history into the prompt budget |
| LLM (via a model gateway) | Writes the answer from the supplied chunks, with citations |
| Validator | Checks format, citations, and policy before the answer is shown |

## Mental model

RAG is an **open-book exam**. The model is a fluent student; retrieval is the librarian who, for
each question, brings a handful of pages from the library. The student writes the answer from those
pages and cites them. A closed-book student (an LLM alone) answers from memory, which may be outdated
or confidently wrong.

**Where the analogy breaks:** the student never sees the whole library, only the pages the librarian
chose, so a weak librarian caps the grade no matter how able the student is. The student may still
ignore the pages, misread them, or blend them with memory. And a real library checks a reader's card
at the door; in RAG the "card check" (which documents this person may read) must be built into the
librarian's search, because the student will use anything put in front of them.

## Key terms

| Term | Meaning on this page |
|---|---|
| Retrieval-augmented generation (RAG) | Fetching relevant documents at request time and adding them to a model's prompt (glossary term) |
| Parametric / non-parametric knowledge | What is stored in model weights / what is stored in an external index and looked up |
| Chunk | A passage of a document (here about 400 tokens) that is indexed and retrieved as one unit |
| Embedding | A learned vector for a piece of text, placing similar meanings close together (glossary term) |
| Vector index | A data structure that finds the vectors nearest to a query vector, usually approximately |
| Hybrid search | Combining keyword (lexical) and vector (semantic) retrieval results |
| Reranker | A slower, more accurate model that re-scores a short list of candidates |
| Grounding / citation | Basing an answer on supplied sources / pointing to the exact source used |
| Top-K | The number of highest-scoring results kept at a stage |
| Filter before rank | Applying access and metadata filters inside the search, before candidates are scored and cut |

## How it works

### One architecture, two workflows

RAG has an **offline ingestion workflow** that prepares documents ahead of time and an **online query
workflow** that runs for every question. They meet at the indexes.

**Figure 1 — RAG architecture: ingestion feeds the indexes that the query path reads.**

```mermaid
flowchart TB
    subgraph ING["Ingestion workflow (offline, on change)"]
        SRC["Document sources"] --> PIPE["Parse, label,<br/>chunk, embed"]
    end
    subgraph IDX["Indexes"]
        VEC["Vector index"] ~~~ KW["Keyword index"]
        KW ~~~ META["Metadata and<br/>access labels"]
    end
    subgraph QRY["Query workflow (online, per question)"]
        Q["Question and<br/>caller identity"] --> RET["Retrieve: filter,<br/>search, rerank"]
        RET --> GEN["Assemble context,<br/>generate, validate"]
        GEN --> ANS["Answer with<br/>citations"]
    end
    ING ~~~ IDX
    IDX ~~~ QRY
    PIPE --> VEC
    PIPE --> KW
    PIPE --> META
    RET --> VEC
    RET --> KW
    RET --> META
```

How to read it: read top to bottom. Ingestion writes chunks, vectors, and labels into the indexes
whenever a document changes; the query path reads them for each question. The two halves scale and
fail separately: an ingestion outage makes answers stale, a query-path outage makes them unavailable.

### The ingestion workflow

1. **Connect** to each source and detect new, changed, and deleted documents.
2. **Parse and normalize** HTML, PDF, or Office files into clean text with structure (headings,
   lists, tables) preserved.
3. **Attach metadata:** document id, version, title, section, source URL, owner, effective date, and
   the **access labels** copied from the source system.
4. **Chunk** into passages small enough to retrieve precisely and large enough to make sense alone,
   with a little overlap between neighbours.
5. **Embed** each chunk with the embedding model.
6. **Index** the vector, the text (for keyword search), and the metadata together, replacing the old
   version's chunks and removing chunks of deleted documents.

**Figure 2 — The ingestion workflow for one changed document.**

```mermaid
flowchart TB
    E["Change event or<br/>scheduled scan"] --> P["Parse and normalize<br/>(HTML, PDF, DOCX)"]
    P --> M["Metadata and access labels<br/>(doc id, version, groups)"]
    M --> C["Chunk: about 400 tokens,<br/>50 overlap"]
    C --> EM["Embed each chunk"]
    EM --> UP["Upsert new chunks, delete<br/>the old version's chunks"]
    UP --> V["Verify counts and<br/>log the index version"]
```

How to read it: one document moves down the chain as a unit; the last two steps make the swap
atomic enough that a query never sees both versions of a policy. Parsing, chunking strategies, and
deletion are on [Document ingestion and chunking](document-ingestion-and-chunking.md); embedding
models and index types on [Embeddings and vector indexes](embeddings-and-vector-indexes.md).

### The query workflow

1. **Authenticate** the caller and resolve their groups.
2. Optionally **rewrite** the question (expand abbreviations, resolve "it" from the conversation).
3. **Retrieve** candidates with the access filter applied inside the search: keyword and vector
   search in parallel, results fused.
4. **Rerank** the candidates and keep the top few that pass a relevance threshold.
5. **Assemble** the prompt: instructions, chunks with ids, history, question, within a token budget.
6. **Generate** through the model gateway.
7. **Validate** the answer's format and citations, then return it with links to the cited sources.

**Figure 3 — The query workflow for one support agent's question (AtlasMart).**

```mermaid
sequenceDiagram
    participant A as Support agent
    participant API as Assistant API
    participant IDP as Identity provider
    participant R as Retrieval service
    participant X as Indexes
    participant C as Context assembler
    participant G as Model gateway
    A->>API: question, session
    API->>IDP: resolve groups
    IDP-->>API: all-support, team-returns
    API->>R: question, allowed labels
    R->>X: keyword and vector search, filter on labels
    X-->>R: 50 candidates, all permitted
    R->>R: rerank, keep top 5 above threshold
    R-->>API: chunks with doc id, version, label
    API->>C: template v3.2, chunks, history
    C->>G: prompt within budget
    G-->>C: JSON answer with citations
    C->>C: validate schema and cited ids
    C-->>A: answer, links to cited sources
```

How to read it: the access filter travels with the search request, so the 50 candidates are already
limited to what the agent may read; no step after that needs to remove anything. Retrieval
techniques (BM25, hybrid fusion, reranking) are on
[Retrieval, hybrid search, and reranking](retrieval-hybrid-search-and-reranking.md); prompt
assembly and validation on
[Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md).

### Where answers go wrong: four stages to check

When an answer is wrong, find the first stage that failed before changing anything:

| Stage | Failure | How to tell | Typical fix |
|---|---|---|---|
| Ingestion | The fact is not in the index, is stale, or is split across chunks | Search the index directly for the fact | Re-ingest, fix parsing or chunking, check deletions |
| Retrieval | The right chunk exists but is not in the candidates | Recall@k on a labelled question set | Hybrid search, query rewriting, better embeddings |
| Ranking and context | The chunk was retrieved but cut or buried | Logged chunk ids and positions in the prompt | Reranker, threshold, ordering, budget |
| Generation | The chunk was in the prompt but the answer ignores or distorts it | Groundedness check of answer against cited chunks | Instructions, citation validation, a different model |

Evaluating each stage (retrieval metrics, groundedness, answer quality) is covered with retrieval on
D22-T04 and in AI evaluation (D25).

### RAG versus fine-tuning versus long context versus traditional search

Four ways to make an application "know" your material:

- **Fine-tuning** continues training a model on your examples so its weights change. Instruction
  tuning with human feedback (Ouyang and colleagues, 2022) showed how much behaviour fine-tuning can
  shape, and parameter-efficient methods such as LoRA (Hu and colleagues, 2021) train small added
  weight matrices instead of the whole model, cutting the cost of adaptation.
- **Long context** places whole documents in the prompt on every request and lets the model find
  the answer.
- **Traditional search** returns a ranked list of documents (often scored with BM25, the default
  keyword scoring in OpenSearch) and leaves reading to the user.
- **RAG** searches first, then generates an answer from the top passages.

| Approach | Wins when | Costs | Risks |
|---|---|---|---|
| RAG | Facts are private, change often, must be cited, or differ by user permission | Ingestion pipeline, indexes, retrieval tuning, prompt tokens for chunks | Retrieval misses, stale index, leaks if filters are wrong, injected text in documents |
| Fine-tuning | You need a behaviour, format, tone, or domain vocabulary the base model lacks, on many requests | Curated training data, training compute, evaluation, repeating it when the base model changes, hosting a custom model | Facts baked in go stale; cannot forget per user; can memorize and reveal training data; regressions on other tasks |
| Long context | One or a few documents per request (a contract, a log), small corpus, low request volume | Input tokens grow with the corpus on every request, so higher cost and latency | Facts in the middle used less reliably; whole documents shared regardless of section-level permissions |
| Traditional search | Users want documents, exact identifiers (error codes, SKUs), or must read the source anyway | Low: a mature keyword index | User does the synthesis; vocabulary mismatch ("refund" versus "money back") |

**Figure 4 — A first decision on which approach fits.**

```mermaid
flowchart LR
    Q{"What is missing<br/>from the model?"} -->|"facts that change or<br/>depend on permissions"| R["RAG"]
    Q -->|"behaviour, format,<br/>or style"| F["Fine-tuning<br/>(or better prompts first)"]
    Q -->|"one long document<br/>per request"| L["Long context"]
    Q -->|"users want the<br/>documents themselves"| S["Traditional search"]
    R --> H["Combine: RAG for facts plus<br/>a tuned or smaller model for format"]
    F --> H
```

How to read it: the first branch asks what kind of gap you are closing. Facts belong in an index
that can be updated and filtered; behaviour belongs in prompts or weights. The approaches combine:
RAG systems use search as their retriever, a fine-tuned small model can generate from retrieved
chunks, and long context can hold a few whole retrieved documents instead of chunks.

Two common misconceptions: fine-tuning on the policy manual does not reliably teach the model the
policy (it learns the style more readily than exact facts, and the facts go stale); and a larger
context window does not remove the need for retrieval when the corpus is thousands of documents with
different readers.

## Worked example: AtlasMart support assistant end to end

**Context (assumptions, Phase 7A):** the AtlasMart support knowledge assistant serves the 400
customer-support agents (internal first, not customer-facing). The corpus is about 6,000 documents:
help-centre articles, returns and refund policies, the 12 carriers' service terms, internal runbooks,
and resolved-ticket summaries (pseudonymized). Documents carry access labels: `all-support`,
`supervisors` (refund-exception and fraud-escalation procedures), and `team-<name>` for team
runbooks. Models are a hosted LLM API with an EU-region endpoint (constraint C-4) behind the internal
model gateway, and an embedding model; neither is named here.

### Sizing

| Quantity | Arithmetic | Result |
|---|---|---|
| Source text | 6,000 documents × 2,000 tokens average | 12 million tokens |
| Chunks | 400-token chunks with 50 overlap advance 350 tokens each: 12,000,000 ÷ 350 | about 34,000 chunks |
| Tokens embedded at first build | 34,000 × 400 | about 13.6 million tokens |
| Vector storage (illustrative) | 34,000 × 1,024 dimensions × 4 bytes, if the model emitted 1,024-dimension 32-bit vectors | about 139 MB |
| Questions | 400 agents × 25 per shift-day | 10,000 per day |
| Busiest hour | 15% of 10,000 = 1,500 per hour, ÷ 3,600 | about 0.42 per second |

Dividing total tokens by the stride is the planning figure; counting per document gives slightly
more, because each document's last chunk is partial, so the team measures the real count after the
first build. The embedding dimension is a placeholder: the actual model sets it
([Embeddings and vector indexes](embeddings-and-vector-indexes.md)). The point of the arithmetic is
that this system is **small**: the whole index fits comfortably in one node's memory and 0.42
queries per second is light load for any search engine. The hard problems are answer quality,
freshness, and access control, not scale.

### Ingestion at AtlasMart

Connectors read the help centre, the policy store, the runbook wiki, and the ticket system. Each chunk
inherits its document's metadata: `doc_id`, `version`, `section`, `source_url` (for example
`kb.atlasmart.example/returns/ret-2`), `effective_from`, and `labels` (such as
`["all-support"]` or `["supervisors"]`). Resolved-ticket summaries are pseudonymized before they
reach the pipeline and screened for instruction-like text. When a policy is published, its old
chunks are replaced by the new version's chunks in one operation, so the assistant never cites two
versions of the same rule.

### One question, end to end

An agent in the returns team (groups `all-support`, `team-returns`) asks: *"Can a customer return
opened headphones bought 20 days ago?"*

1. **Retrieve with the filter inside the search.** The retrieval service runs keyword and vector
   search in parallel with the condition "labels intersect {all-support, team-returns}" and fuses
   the results into **50 candidates (assumption)**. The supervisors-only "refund exceptions for
   hygiene items" procedure is never a candidate, so it cannot be ranked, cited, counted, or leaked.
2. **Rerank** with a cross-encoder reranker and keep the **top 5 above the threshold**, the 5 chunks
   sized on [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md) and capped by the
   [context budget](../generative-ai-and-llms/prompt-and-context-engineering.md#the-context-budget).
3. **Assemble and generate.** The context assembler renders template v3.2 with the chunks labelled
   `S1` to `S5`, places the two strongest at the edges of the sources block, and calls the gateway.
4. **Validate and return.** The validator confirms that every cited id was in the prompt. The agent
   sees: "Opened electronics can be returned within 30 days if complete, but in-ear headphones are
   excluded once the hygiene seal is broken `[S1]` `[S3]`", with links to the returns guide section and
   policy RET-2 version 7.

If retrieval had filtered **after** ranking (search everything, take the top 5, then remove what the
agent may not see), the supervisors-only procedure could take a top-5 slot, leaving 4 or fewer
chunks, and its presence could still influence what is shown or logged. Filtering first is both safer
and gives better use of the budget.

### Tokens per day

With the typical request from [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md)
(2,650 input and 250 output tokens), 10,000 questions a day are 26.5 million input and 2.5 million
output tokens for generation, plus 10,000 short query embeddings. At the illustrative rates used
there (`p_in = 0.5 CU`, `p_out = 2 CU` per million tokens, not real prices) generation is about
18.25 CU per day. The one-off embedding of
about 13.6 million tokens is small next to a single day of generation. Generation, not retrieval,
dominates the running cost.

### Where the deeper pages pick up

| Concern | Page |
|---|---|
| Parsing, chunking, metadata, versioning, deletion | [Document ingestion and chunking](document-ingestion-and-chunking.md) |
| Embedding models, similarity, HNSW, IVF, filters | [Embeddings and vector indexes](embeddings-and-vector-indexes.md) |
| BM25, hybrid search, reranking, thresholds, evaluation | [Retrieval, hybrid search, and reranking](retrieval-hybrid-search-and-reranking.md) |
| GraphRAG, agentic and multi-tenant RAG, caching | [Advanced RAG patterns](advanced-rag-patterns.md) |
| Stores, services, networking, CI/CD, monitoring | [RAG platform components](rag-platform-components.md) |
| Citations and access filters, hands-on | [Lab 20](../labs/lab-20-citations-and-access-filters.md) |
| A law firm's assistant with ethical walls | [Case study 16](../end-to-end-case-studies/cs-16-enterprise-document-rag-with-access-control.md) |
| AtlasMart's employee-wide assistant | [Enterprise RAG exercise](../system-design-exercises/enterprise-rag.md) |

## Real-world architecture example

Most enterprise RAG systems follow AtlasMart's shape: connectors and an ingestion pipeline on one
side, a search platform holding keyword, vector, and metadata indexes in the middle, and a thin query
service in front of a model gateway. Variations an architect decides: whether the vector index lives
in an existing database (for example a vector extension), the existing search engine, or a dedicated
vector database; whether to buy a managed RAG service that bundles connectors, chunking, and
retrieval; and how identity flows from the user to the search filter. Those choices are compared on
[RAG platform components](rag-platform-components.md); storage trade-offs connect to
[NoSQL databases](../databases-and-storage/nosql-databases.md), and lineage, ownership, and
classification of the source documents to
[data modeling, metadata, and governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md).

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| RAG | Private, changing, citable, permissioned facts | The gap is behaviour or format, not knowledge |
| Fine-tuning | Consistent format, tone, or domain language at high volume | The goal is to teach facts that change or vary by user |
| Long context | Few documents per request, low volume | Large corpora, per-section permissions, tight cost |
| Traditional search only | Users need the documents or exact identifiers | Users need a synthesized answer across sources |
| Filter before ranking | Always, when documents carry permissions | (No safe case for filtering only after ranking) |
| Hybrid retrieval | Corpora mixing prose with codes and identifiers | Very small corpora where one method already finds everything |
| Reranking | Precision of the top few matters more than a little latency | Strict latency budgets with good first-stage results |
| Managed RAG service | Small team, standard document types, acceptable residency | Custom access models or ingestion the service cannot express |

## Failure modes and anti-patterns

- **Blaming the model for retrieval misses.** Detect: the correct chunk is absent from logged ids.
  Prevent: stage-by-stage diagnosis and recall@k on a labelled question set.
- **Stale or duplicated versions.** Detect: answers cite superseded policies. Prevent: version
  metadata, atomic replacement, deletion on source delete.
- **Post-filtering for access.** Detect: fewer than K results for some users, restricted titles in
  logs. Prevent: filters inside the search query, tested with users from each group.
- **Answers without citations, or citations not checked.** Prevent: require ids in the schema and
  validate them against the prompt.
- **More chunks as a reflex.** Detect: quality flat or falling as K grows. Prevent: measure K and
  thresholds on the golden set.
- **Treating the corpus as trusted instructions.** Prevent: label retrieved text as data, screen
  documents at ingestion, validate outputs.

## Security considerations

- **Access control is a retrieval property.** Copy labels from the source system at ingestion, map
  the caller's groups at query time, and filter inside the search; re-sync labels when source
  permissions change ([Identity and access management](../security-architecture/identity-and-access-management.md)).
- **Vectors are data.** OWASP's 2026 list includes vector and embedding weaknesses: leakage across
  permission boundaries, poisoned documents, and the possibility of recovering text from embeddings.
  Protect the vector store like the documents it was built from.
- **Indirect prompt injection** through documents and ticket summaries: see the controls on
  [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md#prompt-injection-is-a-context-engineering-problem).
- **Personal data stays out.** AtlasMart's corpus excludes customer personal data and ticket
  summaries are pseudonymized ([Data security and privacy](../security-architecture/data-security-and-privacy.md));
  prompts and indexes stay in the EU region (C-4). Deep AI security is D25.

## Performance, reliability, and cost

- **Performance:** query latency is retrieval (tens of milliseconds for a small index, more with a
  reranker) plus generation, which usually dominates; measure both per stage.
- **Reliability:** if the model gateway fails, fall back to showing the top retrieved passages as a
  search result; if ingestion fails, answers stay available but age, so alert on index freshness.
- **Cost:** generation tokens dominate; levers are fewer, better chunks, caching the stable prompt
  prefix, and smaller models where quality allows. Embedding and index costs are small at
  AtlasMart's scale ([Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: Lab 17, a basic RAG pipeline

[Lab 17: Implement a basic RAG pipeline using local documents](../labs/lab-17-basic-rag-pipeline.md)
runs every stage of this page's two workflows on your laptop, with the Python standard library and no
model or network call. It ingests ten short fictional AtlasMart support documents, chunks them with
overlap, embeds each chunk with a TF-IDF stand-in (it matches shared words, not meaning, and says
so), retrieves the top 3 chunks by exact cosine search, assembles a prompt with numbered sources,
and answers by quoting the best-matching retrieved sentences with citations. Below a score threshold
it answers "I don't know" and cites nothing. Follow-on labs compare keyword, vector, and hybrid
retrieval (Lab 18), visualize chunking and similarity (Lab 19), and add citations and access filters
(Lab 20).

??? question "Before you start"
    A top-3 list always has three entries, even for a nonsense question. Which stage of the query
    workflow has to catch that, and what would happen to the answer without it? Check your
    reasoning against the lab's threshold step.

## Knowledge check

1. What did Lewis and colleagues mean by parametric and non-parametric memory, and which one can
   AtlasMart update by publishing a new policy?
2. An answer cites last year's returns policy. Which stage of the four failed, and what metadata and
   ingestion behaviour prevent it?
3. Why does AtlasMart filter by access labels inside the search rather than after the top 5 are chosen?
4. The team proposes fine-tuning a model on all 6,000 documents instead of RAG. Give two reasons this
   does not meet the requirements.
5. With 34,000 chunks and 0.42 questions per second at peak, what dominates cost and what dominates
   risk?

??? success "Answers"
    1. Parametric memory is knowledge in the model's weights; non-parametric memory is the external
       index the retriever searches. Publishing a policy updates the index, not the weights.
    2. Ingestion: the old version's chunks were not replaced or deleted. Version and effective-date
       metadata, atomic replacement on publish, and deletion when a source document is removed.
    3. Post-filtering lets restricted chunks compete for top-5 slots (fewer useful results) and lets
       them pass through ranking and logs; filtering inside the search means they never become
       candidates.
    4. Facts in weights go stale and need retraining for every policy change; the model cannot
       withhold supervisors-only content from other agents; and it cannot cite sources reliably.
    5. Generation tokens dominate cost (tens of millions per day); access control, freshness, and
       retrieval quality dominate risk. Index size and query rate are small.

## Architecture discussion questions

1. AtlasMart wants to open the assistant to customers. What changes in the corpus, the access
   labels, the prompt, and the threat model?
2. The carriers publish service terms as long PDFs that change quarterly. Would you use RAG over
   chunks, long context over the whole document, or both? Argue with cost and accuracy.
3. Should the vector index live in the existing search engine or in a separate vector database?
   What would change your mind at 100 times the corpus size?

## Summary

RAG keeps knowledge outside the model, in indexes that can be updated, filtered by permission, and
cited, and asks the model to answer from retrieved passages. It has an ingestion workflow (parse,
label, chunk, embed, index) and a query workflow (authenticate, retrieve with filters, rerank,
assemble, generate, validate). Compared with fine-tuning, long context, and plain search, RAG wins
when facts are private, changing, citable, and permissioned; the others win for behaviour, single
long documents, and document finding, and they combine well. At AtlasMart's scale the hard problems
are quality, freshness, and filter-before-rank access control, not index size.

## Related topics

- **Before:** [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md);
  [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md);
  [Neural networks and deep learning](../ai-ml-foundations/neural-networks-and-deep-learning.md)
- **Alongside:** [Document ingestion and chunking](document-ingestion-and-chunking.md);
  [Embeddings and vector indexes](embeddings-and-vector-indexes.md);
  [Retrieval, hybrid search, and reranking](retrieval-hybrid-search-and-reranking.md);
  [Advanced RAG patterns](advanced-rag-patterns.md); [RAG platform components](rag-platform-components.md);
  [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md);
  [Case study 16](../end-to-end-case-studies/cs-16-enterprise-document-rag-with-access-control.md);
  [Enterprise RAG exercise](../system-design-exercises/enterprise-rag.md).
- **Next:** [agentic RAG and tool use](../agentic-ai/index.md);
  [LLMOps and AI infrastructure](../ai-infrastructure-and-llmops/index.md);
  [AI evaluation, observability, and security](../ai-security-and-governance/index.md).
- **Try it:** [RAG pipeline explorer](../interactive/rag-pipeline-explorer.md): change chunking and top-k and see what context reaches the model.

## References

| Source | Type | Checked |
|---|---|---|
| P. Lewis et al., [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401) (NeurIPS 2020) | Paper | 2026-12-04 |
| V. Karpukhin et al., [Dense Passage Retrieval for Open-Domain Question Answering](https://arxiv.org/abs/2004.04906) (EMNLP 2020) | Paper | 2026-12-04 |
| Y. Gao et al., [Retrieval-Augmented Generation for Large Language Models: A Survey](https://arxiv.org/abs/2312.10997) (2023) | Survey paper | 2026-12-04 |
| N. F. Liu et al., [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172) (2023) | Paper | 2026-12-04 |
| L. Ouyang et al., [Training language models to follow instructions with human feedback](https://arxiv.org/abs/2203.02155) (2022); E. J. Hu et al., [LoRA: Low-Rank Adaptation of Large Language Models](https://arxiv.org/abs/2106.09685) (2021) | Papers | 2026-12-04 |
| OpenSearch, [Keyword search](https://docs.opensearch.org/latest/search-plugins/keyword-search/) (BM25 as the default scoring) | Official documentation | 2026-12-04 |
| OWASP, Top 10 for LLM Applications 2026: [LLM09:2026 Vector and Embedding Weaknesses](https://genai.owasp.org/llm2026/llm092026-vector-and-embedding-weaknesses/) and [LLM01:2026 Prompt Injection](https://genai.owasp.org/llm2026/llm012026-prompt-injection/) | Standard | 2026-12-04 |
| C. Huyen, *AI Engineering* (O'Reilly, 2025), chapters on RAG and fine-tuning | Book | 2026-12-04 |

## Review notes

- Canonical page for D22-T01. Every inventory item is covered in depth: purpose (with Lewis et al.),
  architecture, ingestion and query workflows (Figures 1-3), and the four-way comparison (table and
  Figure 4). Defined only: query rewriting, hybrid fusion, reranking, and groundedness evaluation,
  which belong to D22-T04 and D25; managed RAG services are mentioned without product names
  (compared on D22-T06).
- The Lab 17 summary was written against the lab page as it stood on 2026-12-04 (ten documents,
  TF-IDF stand-in, top 3, exact cosine search, threshold, extractive answer); re-check it if the
  lab changes.
- Checked on the cited pages on 2026-12-04: OpenSearch's keyword search page states BM25 is the
  default scoring; the OWASP LLM Top 10 2026 (published October 2026, current on the date checked) lists LLM09 vector and embedding weaknesses (access-control failure, poisoning, inversion). arXiv abstract titles
  matched the cited papers. Fine-tuning claims are kept qualitative (no reported reductions quoted).
- New AtlasMart numbers (labelled assumption): 50 fused candidates (top 5 after reranking reused from
  the LLM fundamentals page); about
  13.6 million tokens embedded at first build (34,000 × 400); an illustrative 1,024-dimension vector
  giving about 139 MB; the `kb.atlasmart.example` source URL pattern; policy RET-2 version 7.
  Chunk arithmetic uses total tokens divided by the 350-token stride. Reconcile candidate counts and
  dimensions with the D22-T03 and D22-T04 pages in this batch.
