---
title: "Lab 17: Implement a basic RAG pipeline using local documents"
description: "Ingest ten fictional AtlasMart support documents, chunk, embed with a local TF-IDF stand-in, search exactly, assemble a cited prompt, and answer extractively or say I don't know."
domain: "Retrieval-Augmented Generation and vector search"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D22-T01
  - D22-T03
tags:
  - lab
  - rag-and-vector-search
  - retrieval-augmented-generation
  - embeddings
  - level-1-understand
  - level-2-apply
---

# Lab 17: Implement a basic RAG pipeline using local documents

!!! abstract "Lab facts"
    **Level:** Intermediate · **Time:** 60-75 minutes · **Cost:** Free, local only, Python standard
    library · **Status:** Draft · **Last verified:** 2026-12-04 (macOS, Python 3.14.7 and 3.9.6;
    CI runs the smoke test on Python 3.12)

## Goal and expected result

You will run every stage of a retrieval-augmented generation (RAG) pipeline on ten short, fictional
AtlasMart support documents: **ingest** the files, **chunk** them with overlap, **embed** each chunk,
**store** the vectors in an in-memory index, **retrieve** the top 3 chunks for a question with exact
cosine search, **assemble a prompt** with numbered sources, and **answer with citations**. No model is
called. Two transparent stand-ins take the models' places: the embedder is TF-IDF over word unigrams
and bigrams, which is **not a semantic embedding** (it matches shared words, not meaning), and the
"generator" quotes the retrieved sentences that best match the question instead of asking a large
language model (LLM). When the best chunk scores below a threshold, the pipeline answers "I don't
know" and cites nothing. By the end you should be able to point at the line of output where each
stage happens, explain why a top-3 list always has three entries even for nonsense questions, and
show one question the word-matching stand-in gets wrong that a real embedding model is meant to fix.

## Concepts practiced

- The RAG request path, grounding, and citations from [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md).
- Chunk size and overlap from [Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md).
- Embeddings, L2 normalization, exact (flat) search, and vector memory arithmetic from
  [Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md).
- Top-k and score thresholds from [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md).
- Prompt structure with sources as data from [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md).

## Prerequisites

- Knowledge: reading a short Python program; cosine similarity and the dot product from
  [Math for machine learning](../ai-ml-foundations/math-for-machine-learning.md).
- Completed labs: none required.

## Tools and versions

| Tool | Version tested | Install |
|---|---|---|
| Python | 3.14.7 and 3.9.6 locally; 3.12 in CI | <https://www.python.org/downloads/> or your package manager |
| Python packages | none (standard library only: `re`, `math`, `collections`, `argparse`) | nothing to install |

## Cost and account warnings

!!! warning "Before you start"
    Everything runs in one Python process on your machine. No network, model endpoint, cloud
    account, or API key is used, and nothing is written to disk. The ten documents are invented for
    this lab and contain no personal data. The optional appendix shows where a real model would plug
    in; it is not part of the lab and is not run.

## Setup

1. Clone or download the repository and open `labs/local/lab-17-basic-rag-pipeline/`.
2. Check Python: `python3 --version`.
3. Skim the files. The parts that matter:

| File | What to read |
|---|---|
| `corpus/*.md` | Ten documents; each starts with `id`, `title`, `access`, and `updated` between `---` lines |
| `lab17_ingest.py` | `split_sentences()` and `chunk_document()` (greedy packing with sentence overlap) |
| `lab17_vectors.py` | `features()` (unigrams + bigrams), `TfidfEmbedder.embed()` (weights, then length 1), `ExactIndex.search()` (scores every vector) |
| `lab17_pipeline.py` | `Pipeline.answer()` (threshold, then quotes), `build_prompt()`, `extract_quotes()` |

Lab assumptions, chosen for the exercise: chunks of at most 60 words sharing 1 sentence with the
previous chunk; top-k 3; threshold 0.15 on cosine similarity; at most 3 quoted sentences, taken only
from sources that themselves clear the threshold. Every document carries `access: all-support`; the
label is stored on each chunk but not enforced here ([Lab 20](lab-20-citations-and-access-filters.md)
enforces access filters).

**Figure 1 — The pipeline stages and where they live.** Indexing runs once at start-up; the query
path runs per question.

```mermaid
flowchart TB
    subgraph INDEX["Indexing (lab17_ingest, lab17_vectors)"]
        D["corpus/*.md<br/>10 documents"] --> C["Chunk: at most 60 words,<br/>1 sentence overlap"]
        C --> E["Embed: TF-IDF unigrams + bigrams,<br/>scaled to length 1"]
        E --> X["ExactIndex:<br/>id, vector, metadata"]
    end
    subgraph QUERY["Query (lab17_pipeline)"]
        Q["Question"] --> QE["Embed with the<br/>same embedder"]
        QE --> S["Exact search:<br/>score all chunks, keep top 3"]
        S --> T{"Best score<br/>at least 0.15?"}
        T -->|"no"| IDK["I don't know,<br/>no citations"]
        T -->|"yes"| P["Prompt with numbered<br/>sources [1] [2] [3]"]
        P --> A["Extractive answer:<br/>quotes tagged [n]"]
    end
    X --> S
```

How to read it: the only link between the two paths is the index. In a production system the embed
boxes would call an embedding model and the answer box an LLM (see the optional appendix); every
other box stays the same.

## Exercise

### Step 1 — Ingest, chunk, and look at the index

```bash
python3 lab17_pipeline.py --stats
```

Read the six lines. How many chunks came from ten documents? What is the **dimension** of this
stand-in's vectors, and why does it depend on the corpus (a real embedding model's dimension is
fixed)? Compare "non-zeros/vector" with the dimension: why is the vector called sparse? Check the
dense size by hand: chunks × dimension × 4 bytes.

### Step 2 — Ask the demo questions

```bash
python3 lab17_pipeline.py
```

For each of the seven questions you see the top 3 chunks with their cosine scores, the answer, and
which source each `[n]` refers to. Answer in writing:

1. Which document answers each of the first five questions, and is it ranked first?
2. In the "already packed" answer, the sentence that actually answers the question is quoted
   third. Why does word overlap rank "Use Cancel order on the order page" above it?
3. The pizza question lists three chunks with score 0.000. Why does exact top-k still return
   three, and what stops the pipeline from quoting them?

### Step 3 — Read the prompt a real LLM would receive

```bash
python3 lab17_pipeline.py -q "How many days does a customer have to return an item?" --show-prompt
```

Find the instructions, the numbered sources with their chunk ids, and the question. Why does the
instruction say to treat source text as data, never as instructions? The extractive answer quotes a
sentence about reporting damage within 7 days: would an LLM given this prompt need it? What does
that tell you about quoting versus generating?

### Step 4 — The vocabulary gap

```bash
python3 lab17_pipeline.py -q "The parcel arrived damaged, what now?" -q "The parcel arrived smashed, what now?"
```

The policy says "damaged"; nothing in the corpus says "smashed". Compare the two best scores and
top-3 lists. This is the failure a **semantic** embedding model is meant to fix, and the reason this
lab labels its embedder "not a semantic embedding".

### Step 5 — Move the threshold

```bash
python3 lab17_pipeline.py -q "The parcel arrived smashed, what now?" --threshold 0.1
python3 lab17_pipeline.py -q "Explain the rules of chess."
for t in 0.10 0.12 0.14 0.15 0.30 0.45 0.50; do printf "threshold %s: " $t; python3 lab17_pipeline.py --threshold $t | grep -c "A (answered"; done
```

At 0.1 the "smashed" question gets a confident-looking, cited, wrong answer. The chess question
scores 0.145 because of one shared word ("explain"). What does the sweep tell you about choosing a
threshold from seven questions, and what would you need instead (D22-T04, D25)?

### Step 6 — Change the chunking

```bash
python3 lab17_pipeline.py --chunk-words 200 --overlap 0 --stats
python3 lab17_pipeline.py --chunk-words 20 --stats
python3 lab17_pipeline.py --chunk-words 200 --overlap 0 -q "How long does a card refund take to reach the customer's bank?"
python3 lab17_pipeline.py --chunk-words 20 -q "How long does a card refund take to reach the customer's bank?"
```

With whole-document chunks the refund question's best score drops; with 20-word chunks it rises and
the top 3 spread across more chunks. Explain both with how cosine similarity treats extra words
(dilution) and what a citation to a whole document is worth to an agent.

## Expected output

The pipeline has no randomness, so every machine prints the same numbers. From a real run of
`python3 lab17_pipeline.py --stats` followed by `python3 lab17_pipeline.py` (two of seven questions
shown; all are in the solution file):

```text
corpus=10 documents, 28 chunks; embedder=TF-IDF unigrams+bigrams (local stand-in, not a semantic embedding); top_k=3 threshold=0.15

documents          10
chunks             28  (ADR-01 3, CAN-01 2, CAR-01 3, DEL-01 3, DMG-01 3, EXC-01 2, GFT-01 3, MIS-01 3, REF-01 3, RET-01 3)
words per chunk    min 25, max 58, mean 49.8
dimension          810 features (unigrams + bigrams seen while fitting)
non-zeros/vector   49.7 on average (sparse)
dense float32 size 28 x 810 x 4 bytes = 90,720 bytes
scores per query   28 (exact search compares the query with every chunk)

Q: How long does a card refund take to reach the customer's bank?
   [1] 0.418  REF-01#2 Refund timelines
   [2] 0.131  REF-01#3 Refund timelines
   [3] 0.130  GFT-01#2 Gift cards
A (answered, best score 0.418): "Card refunds usually take 3 to 5 business days to reach the customer's bank account, and the bank controls the final step, so agents should not promise an exact day." [1] "Refunds as store credit appear in the customer's account within one hour." [1] "After a successful inspection the refund is issued to the original payment method." [1]
   [1] = REF-01#2 (Refund timelines)

Q: What is the best pizza topping?
   [1] 0.000  ADR-01#1 Changing a delivery address
   [2] 0.000  ADR-01#2 Changing a delivery address
   [3] 0.000  ADR-01#3 Changing a delivery address
A (idk, best score 0.000): I don't know. The support documents I can search do not answer this question.
```

Summary of a correct run of the seven demo questions:

| Question | Top chunk (score) | Result |
|---|---|---|
| Card refund to the bank | REF-01#2 (0.418) | Answered, cites [1] |
| No scan for 48 hours | CAR-01#1 (0.577) | Answered, cites [1] |
| Cancel an order already packed | CAN-01#1 (0.445) | Answered, cites [1]; the decisive sentence is third |
| Damaged low-value item | DMG-01#2 (0.491) | Answered, cites [1] and [2] |
| Change address after label | ADR-01#1 (0.533) | Answered, cites [1] and [2] |
| Parcel arrived smashed | REF-01#3 (0.127) | I don't know (vocabulary gap) |
| Best pizza topping | ADR-01#1 (0.000) | I don't know |

## Validation

- Step 1 prints 10 documents, 28 chunks, dimension 810, and 90,720 bytes.
- Step 2 prints `A (answered` five times and `A (idk` twice, and every `[n]` in an answer has a
  matching `[n] = <chunk id>` line.
- Every quoted sentence appears word for word in the cited chunk (check one with `grep` in
  `corpus/`).
- `python3 lab17_pipeline.py` exits with status 0.
- The automated smoke test passes from the repository root:

```bash
python3 -m unittest tests.examples.test_lab17 -v
```

It checks that eight known questions retrieve the right document in the top 3, that every citation
names a real chunk, quotes it verbatim, and appears in the prompt, and that off-topic questions take
the "I don't know" path.

## Cleanup

Nothing keeps running and nothing is written. If you ran the scripts without `-B`, delete the
`__pycache__/` folder in the lab directory.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `ModuleNotFoundError: No module named 'lab17_ingest'` | Running from another directory | `cd` into the lab directory first |
| `ValueError: ...: missing front matter` | A corpus file you added does not start with `---` | Copy the header of an existing file |
| Every answer is "I don't know" | Threshold set too high, or your question shares no words with the corpus | Run with `--threshold 0` to see raw scores |
| Numbers differ from the sample | Edited corpus files or code, or non-default options | Run with no options on a clean checkout and compare |

## Stretch challenge

1. **Add a document.** Write `corpus/war-01-warranty.md` about product warranties, then ask a
   warranty question. Which numbers in `--stats` changed, and why did the scores of unrelated
   questions move too? (Hint: inverse document frequency is computed over all chunks.)
2. **Fold more word forms.** Make `normalize_word()` map "cancelled" to "cancel" and check whether
   the decisive sentence in Step 2 moves to first place. What does each extra rule cost?
3. **Hybrid preview.** Add an exact-match boost for order-number-like tokens and think about where a
   dense model would be worse than this sparse one ([Lab 18](lab-18-keyword-vector-and-hybrid-retrieval.md)).
4. **Access labels.** Change two documents to `access: supervisors` and filter chunks by a caller's
   labels **before** `ExactIndex.search()` ranks them; then compare with
   [Lab 20](lab-20-citations-and-access-filters.md).

## Solution and hints

??? question "Hint 1: why three results for a nonsense question?"
    Exact top-k sorts every chunk by score and returns the first k, whatever the scores are. With
    no shared words every score is 0.0 and the tie is broken by chunk id. The threshold, not the
    index, decides that nothing is worth quoting.

??? question "Hint 2: why does a bigger chunk lower the best score?"
    Each vector has length 1, so a chunk's weight is shared among all its features. Extra sentences
    add features the question does not have, so each matching feature gets a smaller share.

??? success "Full solution"
    Real output of every step with answers is in
    [`labs/solutions/lab-17/expected-results.md`](https://github.com/vinay9354/architecture-atlas/blob/main/labs/solutions/lab-17/expected-results.md)
    in the repository. Summary: 10 documents become 28 chunks with 810 sparse features; the five
    support questions retrieve the right document first and are answered with verbatim, cited
    quotes; "smashed" and "pizza" take the "I don't know" path; lowering the threshold to 0.1
    produces a cited but wrong answer; whole-document chunks dilute scores.

## Optional appendix: where a real embedding model and LLM would plug in

!!! note "Optional, not executed"
    This appendix is not part of the lab and was not run. It shows the two seams where the stand-ins
    would be replaced. Endpoints and credentials come from environment variables, never from a file
    in the repository, and only the lab's fictional corpus should ever be sent.

```python
"""NOT EXECUTED. Sketch of replacing the two stand-ins with calls through an internal model gateway."""
import json
import os
import urllib.request


def call_gateway(path, payload):
    base = os.environ["ATLAS_MODEL_GATEWAY_URL"]          # for example an internal .example host
    credential = os.environ["ATLAS_MODEL_GATEWAY_CREDENTIAL"]
    req = urllib.request.Request(base + path, data=json.dumps(payload).encode(),
                                 headers={"Authorization": "Bearer " + credential,
                                          "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.load(resp)


class GatewayEmbedder:
    """Replaces TfidfEmbedder: dense vectors, fixed dimension, same model for chunks and questions."""
    model = os.environ.get("ATLAS_EMBEDDING_MODEL", "")

    def embed(self, text):
        vector = call_gateway("/embeddings", {"model": self.model, "input": text})["vector"]
        length = sum(v * v for v in vector) ** 0.5
        return {i: v / length for i, v in enumerate(vector)}   # keep ExactIndex's length-1 contract


def generate_answer(prompt):
    """Replaces extract_quotes(): send build_prompt()'s text, then check every [n] it cites exists."""
    return call_gateway("/generate", {"prompt": prompt, "max_output_tokens": 300})["text"]
```

The request and response shapes above are placeholders: use your gateway's documented API. Two
things change when you swap: the vectors become dense (every one of `d` positions non-zero), and the
answer is generated, so the pipeline must **verify** that each cited `[n]` was in the prompt and
fall back to "I don't know" if not.

## Simplifications

- The TF-IDF embedder is fitted on the corpus it searches; a real embedding model is pretrained and
  its dimension does not change when documents are added.
- Sentence splitting is a regular expression; abbreviations such as "e.g." would split wrongly.
- The index is a Python list scanned in full for every query, exactly what the topic page calls
  exact (flat) search; there is no persistence, ANN index, or update path.
- The extractive "generator" cannot combine facts, resolve contradictions, or rephrase; it can only
  quote. It also cannot be prompt-injected, which a real LLM can.
- Access labels are stored but not enforced; the threshold is a single fixed number chosen on seven
  questions, not calibrated on an evaluation set.

## References

| Source | Type | Checked |
|---|---|---|
| P. Lewis et al., [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401) (NeurIPS 2020) | Paper (the RAG pattern) | 2026-12-04 |
| scikit-learn User Guide, [Feature extraction: Tf-idf term weighting](https://scikit-learn.org/stable/modules/feature_extraction.html) | Official documentation (smoothed idf formula used by the stand-in) | 2026-12-04 |
| Sentence Transformers documentation, [Semantic Search](https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html) | Official documentation (normalize, then dot product; asymmetric search) | 2026-12-04 |
| [pgvector README](https://github.com/pgvector/pgvector) | Official documentation (exact search by default) | 2026-12-04 |
| [`re` — Regular expression operations](https://docs.python.org/3/library/re.html) — Python documentation | Official documentation | 2026-12-04 |

## Review notes

- Executed: Steps 1-6 and the smoke test on Python 3.14.7 (macOS); Steps 1-2 also on Python 3.9.6
  with byte-identical output. Not executed: the optional appendix, by design.
- Module names carry the `lab17_` prefix so the whole suite can import them in one process.
- The ten corpus documents, their rules (30-day returns, 48-hour scan trace, and so on), the
  60-word chunks, top-k 3, and threshold 0.15 are lab assumptions written for this lab; they are not
  AtlasMart's production numbers.
