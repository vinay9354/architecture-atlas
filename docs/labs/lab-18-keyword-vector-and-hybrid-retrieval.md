---
title: "Lab 18: Compare keyword, vector, and hybrid retrieval"
description: "Implement BM25, a character n-gram stand-in for vector search, and reciprocal rank fusion, then measure recall@5 and MRR on 20 labelled support questions to see where each one wins."
domain: "Retrieval-Augmented Generation and vector search"
level: Intermediate
status: Draft
estimated_time: "45-60 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D22-T04
tags:
  - lab
  - rag-and-vector-search
  - hybrid-search
  - bm25
  - retrieval-evaluation
  - level-1-understand
  - level-2-apply
---

# Lab 18: Compare keyword, vector, and hybrid retrieval

!!! abstract "Lab facts"
    **Level:** Intermediate · **Time:** 45-60 minutes · **Cost:** Free, local only, Python standard
    library · **Status:** Draft · **Last verified:** 2026-12-04 (macOS, Python 3.14 and 3.9; CI runs
    the smoke test on Python 3.12)

## Goal and expected result

You will run three retrievers over the same 30 short, fictional AtlasMart support snippets: **BM25**
(keyword retrieval, written from scratch in about 30 lines), a **"vector" retriever** that is a local
stand-in for an embedding model, and a **hybrid** retriever that fuses the two with **reciprocal rank
fusion (RRF)**. Then you score all three on 20 hand-labelled support questions with **recall@5** and
**MRR**, broken down by query type. By the end you should be able to show, from your own output, that
BM25 wins on questions that hinge on an exact code or identifier, that the stand-in wins on typos and
word forms, that neither handles true synonyms, and that hybrid retrieval has the best recall@5 while
ranking some answers lower than the best single method, which is the job a reranker does next.

!!! warning "The vector retriever here is not an embedding model"
    It turns text into hashed character n-gram TF-IDF vectors and ranks by cosine similarity. That
    captures **spelling overlap**: it helps with typos (`refnd` and `refund`) and word forms
    (`packing` and `Packed`). It captures **no meaning**: `smashed` and `broken` share no n-grams and
    score zero. A real embedding model is what you would use for paraphrases and synonyms; the
    appendix shows where one would plug in. Treat every "vector" number in this lab as a fuzzy-keyword
    number.

## Concepts practiced

- Lexical retrieval, BM25 term-frequency saturation and document-length normalization, vector
  retrieval, hybrid retrieval, RRF, and retrieval metrics from
  [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md).
- Cosine similarity and what an embedding is from
  [Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md) and
  [Neural networks and deep learning](../ai-ml-foundations/neural-networks-and-deep-learning.md).
- Building a labelled evaluation set and reading per-segment results, as in
  [Classical machine learning](../ai-ml-foundations/classical-machine-learning.md).

## Prerequisites

- Knowledge: reading a short Python program; what precision and recall mean.
- Completed labs: none required. [Lab 17](lab-17-basic-rag-pipeline.md) builds the full retrieve-then-
  answer pipeline that this lab's retrievers would sit inside.

## Tools and versions

| Tool | Version tested | Install |
|---|---|---|
| Python | 3.14 and 3.9 locally; 3.12 in CI | <https://www.python.org/downloads/> or your package manager |
| Standard library modules | `re`, `math`, `zlib`, `collections`, `argparse` | nothing to install |

## Cost and account warnings

!!! warning "Before you start"
    Everything runs in one Python process on your machine. No network, model, API key, or account is
    involved, and nothing is written to disk. The snippets and questions are invented for this lab and
    contain no personal data.

## Setup

1. Clone or download the repository and open `labs/local/lab-18-keyword-vector-and-hybrid-retrieval/`.
2. Check Python: `python3 --version`.
3. Skim the files. The parts that matter:

| File | What to read |
|---|---|
| `corpus.md` | The 30 snippets: carrier terms, error codes (`TRK-4014`, `PAY-3DS-05`, `RTN-E71`), returns and refunds |
| `queries.md` | The 20 questions, their type (`exact`, `paraphrase`, `typo`, `synonym`), and the snippet ids that answer them |
| `lab18_retrievers.py` | `tokenize()`, `BM25.term_score()`, `char_ngrams()` and `CharNgramIndex`, `rrf()` |
| `lab18_metrics.py` | `recall_at_k()`, `precision_at_k()`, `reciprocal_rank()`, `ndcg_at_k()` |
| `lab18_compare.py` | `evaluate()` and the command-line options |

Lab assumptions, chosen for the exercise: BM25 with `k1 = 1.2` and `b = 0.75` (the defaults
Elasticsearch documents); a tokenizer that lowercases, splits on anything that is not a letter or digit
(`TRK-4014` becomes `trk` and `4014`), drops 78 common stopwords, and does **not** stem; character 3- and
4-grams hashed into 16,384 buckets; RRF with `k = 60` over each retriever's top 20.

**Figure 1 — What the lab runs.** Both retrievers index the same snippets; every labelled question
goes through all three methods and is scored against its labels.

```mermaid
flowchart TB
    C["corpus.md<br/>30 snippets"] --> B["BM25 index<br/>(terms, idf, lengths)"]
    C --> V["n-gram vectors<br/>(hashed TF-IDF, unit length)"]
    Q["queries.md<br/>20 labelled questions"] --> B
    Q --> V
    B -->|"top 20 by BM25 score"| F["RRF<br/>sum of 1 / (60 + rank)"]
    V -->|"top 20 by cosine"| F
    B --> M["Metrics per method<br/>and query type:<br/>recall@5, MRR@10"]
    V --> M
    F --> M
```

How to read it: the fusion step sees only ranks, never the BM25 scores or cosines, which live on
different scales. The metrics compare each method's ranked list with the hand-written labels.

## Exercise

### Step 1 — Read BM25's arithmetic

```bash
python3 lab18_compare.py --explain q01
python3 lab18_compare.py --explain q12
```

`--explain` prints each query term's idf and, for the top three snippets, every matching term's
frequency and contribution. Check by hand that `idf(4014) = ln(1 + (30 − 1 + 0.5) / (1 + 0.5))`. Why
does s30 score 4.42 without containing the code? In q12, why do four of the five terms have idf 0?

### Step 2 — Look at single queries through all three retrievers

```bash
python3 lab18_compare.py --query "customer order shows TRK-4014 on the parcel delivery"
python3 lab18_compare.py --query "carrier for an OX number"
python3 lab18_compare.py --query "cancelling orders after packing"
python3 lab18_compare.py --query "it came smashed to pieces"
```

For each, note which method puts the right snippet highest and why. In the first, why does the
vector stand-in rank the TRK-4014 snippet only fourth? In the third, why does BM25 miss entirely, and
why does the hybrid list demote the snippet the vector list put first? In the last, is the "Damaged
items" hit at rank 5 evidence that the stand-in understands meaning?

### Step 3 — Run the full comparison

```bash
python3 lab18_compare.py
```

Read the two tables by query type, then the per-query ranks. For each query type, say which method
wins and the mechanism behind it. Then find the query whose answer the vector stand-in alone leaves
outside its top 5 but the hybrid list keeps (q06), and work out its fused score by hand.

### Step 4 — Change the knobs

```bash
python3 lab18_compare.py --b 0
python3 lab18_compare.py --explain q16 --b 0
python3 lab18_compare.py --k1 3
python3 lab18_compare.py --window 5
python3 lab18_compare.py --rrf-k 1
```

`--b 0` switches off length normalization, `--k1 3` weakens term-frequency saturation, `--window`
sets how many candidates each retriever passes to fusion, and `--rrf-k` changes the RRF constant.
Which setting changes recall@5? Is the BM25 typo improvement with `--b 0` real?

### Step 5 — Label your own question

Add a row to `queries.md`, for example a question about Harbourline Couriers' same-day cut-off, with
the snippet ids you believe answer it, and rerun Step 3. Write the label **before** you look at any
retriever's output, or you will label whatever the retrievers found.

## Expected output

From a real run of `python3 lab18_compare.py` (the per-query table is trimmed to a few rows):

```text
Lab 18: 30 snippets, 20 labelled queries; BM25 k1=1.2 b=0.75; RRF k=60 over each method's top 20

recall@5 by query type
type          n     bm25   vector   hybrid
exact         7     1.00     0.86     1.00
paraphrase    4     0.25     1.00     1.00
typo          5     0.50     1.00     1.00
synonym       4     0.00     0.25     0.25
all          20     0.53     0.80     0.85

MRR@10 by query type
type          n     bm25   vector   hybrid
exact         7     0.90     0.61     0.75
paraphrase    4     0.12     0.83     0.46
typo          5     0.65     0.90     0.72
synonym       4     0.00     0.05     0.05
all          20     0.51     0.61     0.54

Per query: rank of the first relevant snippet in the top 10 (- = not found)
id   type            bm25  vector  hybrid  query
q01  exact              1       4       1  customer order shows TRK-4014 on the parcel delivery
q06  exact              3       6       4  carrier for an OX number
q09  paraphrase         -       1       4  cancelling orders after packing
q12  typo               8       1       3  kestral freigt missed delivery slott
q18  synonym            -       5       5  it came smashed to pieces

Where each single method wins (relevant snippet ranked strictly higher):
  bm25 over vector:  q01 q02 q03 q06
  vector over bm25:  q08 q09 q10 q11 q12 q16 q18
  missed by all three in the top 5: q17 q19 q20
```

Summary of a correct run:

| Query type | Winner on recall@5 | Winner on MRR | Why |
|---|---|---|---|
| exact (7) | BM25 and hybrid (1.00) | BM25 (0.90) | A rare code gets a large idf in BM25; in the vector stand-in it is a few n-grams among many |
| paraphrase (4) | vector stand-in and hybrid (1.00) | vector stand-in (0.83) | No stemming in BM25; n-grams overlap across word forms |
| typo (5) | vector stand-in and hybrid (1.00) | vector stand-in (0.90) | Misspelled words are absent from BM25's index |
| synonym (4) | nobody (0.25 at best) | nobody | Neither method knows meaning; the one hit is accidental |
| all (20) | hybrid (0.85) | vector stand-in (0.61) | Fusion keeps both methods' finds but demotes single-list finds |

## Validation

- BM25 has the highest MRR on `exact` queries and recall@5 of 1.00 there.
- The vector stand-in has recall@5 of 1.00 on `typo` queries, BM25 0.50.
- Hybrid recall@5 on all 20 queries (0.85) is at least that of each single method.
- You can explain why hybrid MRR is lower than the vector stand-in's, using q09 or q12.
- The automated smoke test passes from the repository root:

```bash
python3 -m unittest tests.examples.test_lab18 -v
```

## Cleanup

Nothing keeps running and nothing is written. Remove your extra rows from `queries.md` if you want the
sample numbers back.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Numbers differ from the sample | An edited `corpus.md` or `queries.md`, or a changed default | `git diff` the lab folder; run with no arguments |
| `ModuleNotFoundError: No module named 'lab18_data'` | Running from another directory | `cd` into the lab directory first |
| A new query is silently ignored | Its row does not have exactly four cells or the id is not `qNN` | Copy an existing row and edit it |
| `KeyError` for a snippet id | A label names an id that is not in `corpus.md` | Use ids `s01` to `s30` |

## Stretch challenge

1. **Add stemming to BM25.** Strip a few English suffixes (`-ing`, `-ed`, `-s`, `-ion`) in
   `tokenize()` for BM25 only. Which paraphrase queries does BM25 now find, and does hybrid still beat
   both?
2. **Weighted fusion.** Give RRF a weight per list (`w / (k + rank)`). Can you find weights that raise
   hybrid MRR without lowering recall@5? Are they still good after you add five new labelled queries?
3. **A relative threshold.** Drop BM25 candidates scoring below half of BM25's top score before fusion.
   What happens to q09 and q12, and to queries where the right answer was BM25's second or third?
4. **A rerank stage.** Add a fourth method that takes hybrid's top 10 and reorders it by the number of
   distinct query tokens (exact or fuzzy) each snippet contains. It is a crude stand-in for a
   cross-encoder; measure whether it recovers the MRR that fusion lost.
5. **nDCG.** Give q05 and q13 graded labels (2 for the main answer, 1 for the supporting snippet) and
   report `ndcg_at_k()` alongside recall@5.

## Solution and hints

??? question "Hint 1: why is BM25 blind to typos but good at codes?"
    BM25 only scores terms that exist in its index, exactly as spelled after tokenization. A
    misspelled word has no postings, so it contributes nothing; a code such as `4014` occurs in one
    snippet, so its idf is the largest possible and one mention dominates the score.

??? question "Hint 2: why does fusion lower some ranks?"
    RRF adds `1 / (60 + rank)` from each list. A snippet first in one list and absent from the other
    scores `1/61 ≈ 0.0164`; one that is fifth in both scores `2/65 ≈ 0.0308`. Being found by both
    retrievers, even weakly, beats being found strongly by one.

??? success "Full solution"
    Real output of every step with answers is in
    [`labs/solutions/lab-18/expected-results.md`](https://github.com/vinay9354/architecture-atlas/blob/main/labs/solutions/lab-18/expected-results.md)
    in the repository. Summary: BM25 wins exact-code questions (MRR 0.90 against 0.61); the n-gram
    stand-in wins typos and word forms (recall@5 1.00 against 0.50 and 0.25); nothing handles true
    synonyms; hybrid has the best recall@5 (0.85) and rescues q06, but demotes single-list finds, so
    its MRR (0.54) is below the stand-in's (0.61). The `--b 0` typo gain comes from tie-breaking by
    snippet id, not from a better setting.

## Simplifications

- Thirty snippets and twenty questions are far too few for conclusions about any real corpus; with
  one query worth 5% of a type's score, every difference here is a demonstration, not a measurement.
- The labels were written by one person; a real evaluation set needs several labellers, written
  guidelines, and agreement checks.
- The vector stand-in is a fuzzy keyword method, so it overlaps with BM25 far more than a real
  embedding model would. Real hybrid search combines two genuinely different signals.
- There is no metadata or access filtering and no chunking: each snippet is one retrievable unit.
  [Lab 20](lab-20-citations-and-access-filters.md) adds access filters.
- Search is brute force over 30 snippets. Real systems use an inverted index for BM25 and an
  approximate nearest-neighbour index for vectors.

## Optional appendix: swapping in a real embedding model (not executed)

Not run for this page, and not needed for the lab. To compare with a real embedding model, replace
`CharNgramIndex.embed()` (and the document vectors built in `__init__`) with calls to an embedding
endpoint whose URL your platform provides, read from an environment variable. Use only the fictional
corpus in this folder or other non-sensitive text, authenticate the way your model gateway requires
with credentials from the environment (never in code), and cache document vectors so you embed each
snippet once. Expect the synonym rows to change most and the exact-code rows least.

```python
import json
import os
import urllib.request


def embed_remote(text):
    """Sketch only: POST text to an embedding endpoint named in ATLAS_EMBEDDING_URL."""
    request = urllib.request.Request(
        os.environ["ATLAS_EMBEDDING_URL"],
        data=json.dumps({"input": text}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=10) as response:
        return json.load(response)["embedding"]   # the response shape depends on your provider
```

## References

| Source | Type | Checked |
|---|---|---|
| S. Robertson and H. Zaragoza, [The Probabilistic Relevance Framework: BM25 and Beyond](https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf), *Foundations and Trends in Information Retrieval* 3(4), 2009 (author-hosted PDF) | Paper (BM25, saturation, length normalization) | 2026-12-04 |
| G. V. Cormack, C. L. A. Clarke, and S. Büttcher, [Reciprocal Rank Fusion outperforms Condorcet and individual Rank Learning Methods](https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf), SIGIR 2009 (author-hosted PDF) | Paper (RRF, `k = 60`) | 2026-12-04 |
| Elastic, [Similarity settings](https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity) and [Reciprocal rank fusion](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion) | Official documentation (BM25 defaults `k1 = 1.2`, `b = 0.75`; RRF `rank_constant` default 60) | 2026-12-04 |
| Sentence Transformers, [Retrieve & Re-Rank](https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html) | Official documentation (bi-encoder retrieval, cross-encoder reranking) | 2026-12-04 |
| Python, [`zlib` — Compression compatible with gzip](https://docs.python.org/3/library/zlib.html) | Official documentation (`crc32`, used for stable hashing) | 2026-12-04 |

## Review notes

- Executed: every command on this page (Python 3.14.7 and 3.9.6, macOS; identical output), and the
  smoke test. Not executed: the optional appendix sketch.
- Module names carry the `lab18_` prefix so the whole suite can import them in one process.
- The 30 snippets, 20 questions, labels, carrier names (Kestrel Freight, Lumen Post, Harbourline
  Couriers, Swiftmoor Parcel, Orbix Express), and error codes are invented for this lab. The query
  set was revised during development so that each type demonstrates its mechanism (several first-draft
  questions matched trivially or were ambiguous); each label was written with its question, before
  that question was run. The Simplifications section says what this means for the numbers.
