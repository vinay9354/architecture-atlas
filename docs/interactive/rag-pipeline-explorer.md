---
title: RAG pipeline explorer
description: "Chunk a small fictional AtlasMart corpus live, retrieve with a transparent keyword scorer, pack a context budget, and see when a chunk boundary splits the sentence that answers the question."
domain: "Retrieval-Augmented Generation and vector search"
level: Intermediate
status: Draft
estimated_time: "20-30 minutes"
last_verified: 2026-12-18
tags:
  - interactive
  - rag-and-vector-search
  - chunking
  - retrieval
  - context-engineering
  - level-2-apply
---

# RAG pipeline explorer

How do chunking and retrieval settings change what context reaches the model? This explorer runs the
query side of a retrieval-augmented generation (RAG) pipeline on six short fictional AtlasMart
support documents: it chunks them with the size and overlap you choose, scores every chunk against a
question, keeps the top K, packs whole chunks into a context budget, and shows the prompt that
would be sent. It marks where a chunk boundary cuts the sentence that answers the question, so you
can watch a retrieval "miss" happen before any model is involved. It supports
[RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md),
[Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md), and
[Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md),
and is the in-browser companion to [Lab 19](../labs/lab-19-chunking-and-similarity.md).

!!! info "About this visualization"
    The documents, questions, and numbers are simulated: original fictional text about AtlasMart,
    with settings scaled down from the AtlasMart pages above. Everything runs only in your browser
    and sends nothing anywhere, including a question you type. Every control works with the keyboard
    (Tab, arrow keys, Enter or Space). It **uses BM25 keyword scoring as a stand-in for embedding
    search**, counts **words as tokens**, and **calls no model**; the details are under
    [Simplifications](#simplifications).

## Try it

<link rel="stylesheet" href="../../assets/interactive/rag-pipeline-explorer.css">
<div class="atlas-viz" data-viz="rag-pipeline-explorer" markdown="0">
<p class="atlas-viz__fallback">This visualization needs JavaScript. The worked example below shows the same model with fixed inputs.</p>
</div>
<script src="../../assets/interactive/rag-pipeline-explorer.js" defer></script>

## What to try

1. **See the split.** At the defaults (fixed-size chunks of 40 words, 5-word overlap), the question
   about in-ear headphones retrieves `returns-policy#2` first, but it holds only 25 of the 31 words of
   the answer sentence and stops at "hygiene seal"; the rest, including "unless they are faulty", is
   in `returns-policy#3`. Both reach the prompt, as two separate sources the model has to stitch
   together. On the chunk ruler, the scissors mark the boundary that cuts the sentence.
2. **Raise the overlap to 10.** The boundaries move, but the 31-word sentence is still cut (the best
   chunk now holds 21 words). A fixed-size chunker guarantees that a span lands whole in one chunk
   only if it is at most `overlap + 1` words long: overlap protects short facts, not long sentences.
3. **Switch to sentence-aware chunking.** Chunks now end at sentence ends and never cross a heading;
   the top chunk holds the whole answer sentence, and the five sources use 145 tokens instead of 182.
   This is why AtlasMart chunks recursively by structure.
4. **Choose "Big chunks, tight budget"** (80-word chunks, 210-token budget). Only 3 of the 5 retrieved
   chunks fit; the other two are dropped whole, lowest-ranked first. Bigger chunks spend the budget on
   text that is not the answer. Then raise Top-K to 8 at the defaults: retrieval returns more, but the
   budget still decides what the model sees.
5. **Ask the gift-card question** ("money back for a present voucher"). No chunk shares a single term
   with it, so keyword search returns nothing: the "no source found" path. A real embedding model
   would place "present voucher" near "gift card"; this is the half of hybrid search a keyword
   scorer cannot do. Try the rerank checkbox on the delivery question with overlap 10 as well: the
   heuristic reranker promotes a chunk that matches more question words but not the answer.

## How the model works

1. **Corpus.** Six fictional documents (returns, refund timing, delivery, warranty, gift cards, order
   changes), each a title plus headed sections of sentences. Each is turned into a word stream in
   which the title and headings are words too, as in Lab 19.
2. **Chunking.**
    - *Fixed-size with overlap:* chunks start every `stride = size − overlap` words; the last chunk
      ends at the end of the document. A document of `n` words gives
      `1 + ceil(max(0, n − size) / stride)` chunks, the same arithmetic as the chunking page's
      `1 + ceil((2,000 − 400) / 350) = 6`. Overlap is limited to half the chunk size.
    - *Sentence-aware:* whole sentences are packed greedily up to `size` words, never across a
      heading; each heading (and the title) travels with its section's first sentence; a sentence
      longer than `size` is cut into `size`-word pieces. Overlap is not used.
3. **Index terms.** Lower-case, split on anything that is not a letter or digit, drop a short
   stopword list and single letters, and strip a few suffixes (`-s`, `-ies`, `-ed`, `-ing`), so
   "returned" matches "return".
4. **Retrieval (stand-in for embedding search).** Every chunk is scored with BM25, `k1 = 1.2` and
   `b = 0.75`, over the distinct query terms:
   `score = Σ idf(t) × tf × (k1 + 1) / (tf + k1 × (1 − b + b × |chunk| / avgdl))`, with
   `idf(t) = ln(1 + (N − n(t) + 0.5) / (n(t) + 0.5))`, `N` the number of chunks and `n(t)` the number
   containing `t`. Chunks scoring 0 share no term and are never retrieved, so "no source found" can
   happen. Ties keep corpus order.
5. **Optional rerank (heuristic stand-in for a cross-encoder).** The top 10 BM25 candidates are
   re-scored with `coverage + 0.5 × best sentence coverage`, where coverage is the share of distinct
   query terms in the chunk and best sentence coverage is the highest share inside one complete
   sentence of the chunk (range 0 to 1.5). Ties fall back to BM25.
6. **Top-K and the context budget.** The first K chunks are packed in rank order. Each costs its
   word count plus a 2-token citation label. Whole chunks only: once a chunk does not fit, it and every
   lower-ranked chunk are dropped, so a lower-ranked chunk never displaces a better one.
7. **Answer check.** Each preset question has an answer key (one sentence). A chunk holds the answer
   **whole** if its word range covers the sentence. The summary reports the best source, whether any
   chunk in the whole index holds the sentence whole (if not, chunking split it; if so, ranking or the
   budget lost it), and whether all answer words reached the prompt across several sources.
8. **Prompt.** A shortened version of the support assistant's template v3.2 from
   [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md):
   instructions, sources labelled `S1` to `Sk`, then the question. Nothing is sent.

### Simplifications

- **Words stand in for tokens.** A real tokenizer usually produces more tokens than words, and the
  count depends on the model ([LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md)).
- **Keyword scoring stands in for embeddings.** BM25 matches spelling, not meaning; real RAG runs
  keyword and vector search together and fuses them (hybrid search with reciprocal rank fusion),
  which this explorer does not do.
- **The rerank is a heuristic,** not a trained cross-encoder; it can promote the wrong chunk, as the
  delivery question shows. A real reranker reads question and chunk together and judges meaning.
- **No relevance threshold.** The pages set a threshold on reranker scores; here any chunk with a
  non-zero score can be used.
- **No access filtering, deduplication, versions, or contextual headers.** AtlasMart filters by access
  label before ranking ([Lab 20](../labs/lab-20-citations-and-access-filters.md)); the corpus here is
  readable by everyone.
- **No ordering for "lost in the middle".** Sources stay in rank order; AtlasMart puts the two
  strongest at the edges.
- **No parent-child, semantic, or recursive splitting below sentences;** the sentence-aware chunker
  is a simple version of the recursive chunker described on the chunking page.
- **Scale.** Six documents of 61 to 96 words, not 6,000 of about 2,000 tokens; scores and ranks are
  only meaningful inside this toy corpus.
- **No generation.** Whether a model would answer correctly from split sources is not modelled.

## Worked example

The defaults: question "Can a customer return in-ear headphones after the hygiene seal is broken?",
fixed-size chunks of 40 words with 5 words of overlap (stride 35), Top-K 5, no rerank, a 210-token
budget for sources. The corpus becomes **15 chunks**; 12 share at least one query term. After
stopwords and suffix stripping the query terms are `customer, return, ear, headphone, hygiene, seal,
broken`.

| Rank | Chunk | Words in document | BM25 | Tokens (words + 2) | In context | Answer words |
|---|---|---|---|---|---|---|
| 1 | `returns-policy#2` | 36-75 | 9.16 | 42 | yes, S1 | 25 of 31 |
| 2 | `returns-policy#3` | 71-93 | 7.84 | 25 | yes, S2 | 11 of 31 |
| 3 | `returns-policy#1` | 1-40 | 1.43 | 42 | yes, S3 | 0 |
| 4 | `order-changes#2` | 36-64 | 1.31 | 31 | yes, S4 | 0 |
| 5 | `refund-timing#1` | 1-40 | 1.27 | 42 | yes, S5 | 0 |

All five fit: `42 + 25 + 42 + 31 + 42 = 182` of 210 tokens. The answer sentence is words 51-81 of
`returns-policy`. No chunk in the index holds all 31 words, so this is a chunking failure, not a
ranking failure: S1 ends at "hygiene seal" and S2 starts at "returned once their hygiene seal", so
the exception "unless they are faulty" sits in a different source from the rule it qualifies.

**Figure 1 — The answer sentence across fixed-size chunk boundaries.** Word positions in the
`returns-policy` document at the defaults; the overlap (words 71-75) appears in both chunks.

```mermaid
flowchart TB
    D["returns-policy: 93 words<br/>answer sentence = words 51-81"]
    D --> C1["chunk 1: words 1-40<br/>title, Standard returns<br/>answer words: 0"]
    C1 -->|"overlap: words 36-40"| C2["chunk 2: words 36-75<br/>ends at 'hygiene seal'<br/>answer words: 25 of 31"]
    C2 -->|"overlap: words 71-75"| C3["chunk 3: words 71-93<br/>'...is broken, unless they are faulty'<br/>answer words: 11 of 31"]
```

How to read it: the answer sentence starts inside chunk 2 and ends inside chunk 3; the 5-word overlap
repeats words 71-75 in both, but the sentence is 31 words long, so no chunk contains all of it.

With the same question and budget, the other presets give:

| Setting | Chunks | Best source holds | Whole in index? | Tokens used |
|---|---|---|---|---|
| Fixed 40, overlap 5 (default) | 15 | 25 of 31 | no | 182 of 210 (5 chunks) |
| Fixed 40, overlap 10 | 15 | 21 of 31 | no | 197 of 210 (5 chunks) |
| Sentence-aware, max 40 | 17 | 31 of 31, rank 1 | yes | 145 of 210 (5 chunks) |
| Fixed 80, overlap 10 | 8 | 30 of 31 | no | 189 of 210 (3 of 5 chunks; 2 dropped) |

## Related pages

- [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md): the ingestion and query workflows
  this explorer shortens.
- [Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md):
  chunking strategies, overlap, and the chunk-count arithmetic.
- [Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md): what the
  keyword stand-in replaces.
- [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md):
  BM25, fusion, reranking, thresholds, and top-K.
- [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md): the
  context budget and template v3.2.
- Labs: [Lab 17](../labs/lab-17-basic-rag-pipeline.md) (a whole RAG pipeline),
  [Lab 18](../labs/lab-18-keyword-vector-and-hybrid-retrieval.md) (keyword, vector, and hybrid
  retrieval), [Lab 19](../labs/lab-19-chunking-and-similarity.md) (chunking and similarity), and
  [Lab 20](../labs/lab-20-citations-and-access-filters.md) (citations and access filters).
- Case study: [Enterprise document RAG with access control](../end-to-end-case-studies/cs-16-enterprise-document-rag-with-access-control.md).

## Review notes

- Check that the defaults reproduce the worked example (asserted in
  `tests/interactive/rag-pipeline-explorer.test.js`), and that the answer status, the scissors on the
  chunk ruler, and the marked text agree.
- Chunk size 40 words with 5 words of overlap, and "words stand in for tokens", are Lab 19's
  settings: the same 8:1 ratio as AtlasMart's 400-token chunks with 50 overlap
  (document-ingestion-and-chunking.md, Lab 19 setup).
- BM25 `k1 = 1.2`, `b = 0.75`, and the idf form come from the BM25 section of
  retrieval-hybrid-search-and-reranking.md; the test checks the page's `idf = ln(1 + 29.5 / 1.5) ≈ 3.03`.
- The 210-token sources budget and 2-token labels scale the context budget's 2,100 tokens
  (5 × 400 + 5 × 20) on prompt-and-context-engineering.md by 1:10, matching the 40-word chunks; Top-K 5
  matches "top 5 above the threshold" on rag-fundamentals.md. The rerank candidate count (10) scales
  down the pages' 50 fused candidates.
- The corpus is original text. Its facts were kept consistent with the AtlasMart pages and labs:
  30-day returns, in-ear headphones excluded once the hygiene seal is broken
  (rag-fundamentals.md), 2-year electronics warranty and 24-month gift cards (Lab 17 corpus), card
  refunds in 3 to 5 business days after inspection (Lab 17 corpus). Lab corpora disagree on the
  damage-report window (7 days in Lab 17, 14 days in Lab 23's refund rules), so the corpus states none.
- The sentence-aware chunker is simpler than Lab 19's heading-aware recursive chunker (no paragraph
  level, maximum 40 here instead of 60), so its numbers are not Lab 19's.
