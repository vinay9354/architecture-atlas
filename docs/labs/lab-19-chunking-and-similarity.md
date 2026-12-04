---
title: "Lab 19: Visualize chunking and embedding similarity"
description: "Chunk five fictional AtlasMart policies three ways, see sentences cut in half on ASCII rulers, draw a similarity heatmap, and test whether the top chunk holds a whole answer."
domain: "Retrieval-Augmented Generation and vector search"
level: Intermediate
status: Draft
estimated_time: "45-60 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D22-T02
tags:
  - lab
  - rag-and-vector-search
  - chunking
  - embeddings
  - level-1-understand
  - level-2-apply
---

# Lab 19: Visualize chunking and embedding similarity

!!! abstract "Lab facts"
    **Level:** Intermediate · **Time:** 45-60 minutes · **Cost:** Free, local only, Python standard
    library · **Status:** Draft · **Last verified:** 2026-12-04 (macOS, Python 3.14 and 3.9; CI runs
    the smoke test on Python 3.12)

## Goal and expected result

You will chunk a small bundled corpus of five fictional AtlasMart support documents with three
chunkers: **fixed-size**, **fixed-size with overlap**, and **heading-aware recursive** (split at
headings, then paragraphs, then sentences). The lab prints each document's chunk boundaries as an
ASCII ruler, so you can see a sentence cut in half, then turns every chunk into a vector with a
**local stand-in for an embedding model** and prints an ASCII similarity heatmap. Finally it asks one
question whose answer sentence is split by fixed-size chunking and checks, for each chunker, whether
the top-ranked chunk contains the whole answer sentence. By the end you should be able to show from
your own output that overlap does not protect text longer than the overlap, that heading-aware chunks
never cross a heading, that access labels flow from each document into every chunk, and that a
policy edit re-embeds one heading-aware chunk but almost every fixed-size chunk.

## Concepts practiced

- Chunking strategies, chunk-count arithmetic, metadata and access labels, incremental indexing,
  and versioned replacement from
  [Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md).
- Vectors and cosine similarity from
  [Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md) (the
  stand-in here only imitates the interface of an embedding model).
- Filtering by access label before ranking, as in
  [Lab 20](lab-20-citations-and-access-filters.md).

## Prerequisites

- Knowledge: reading a short Python program; what a vector and a dot product are
  ([Math for machine learning](../ai-ml-foundations/math-for-machine-learning.md)).
- Completed labs: none required. [Lab 17](lab-17-basic-rag-pipeline.md) builds a whole RAG pipeline
  and [Lab 18](lab-18-keyword-vector-and-hybrid-retrieval.md) compares retrieval methods; this lab
  zooms in on the chunking step they both depend on.

## Tools and versions

| Tool | Version tested | Install |
|---|---|---|
| Python | 3.14 and 3.9 locally; 3.12 in CI | <https://www.python.org/downloads/> or your package manager |
| Standard library modules | `hashlib`, `zlib`, `math`, `re`, `argparse` | nothing to install |

## Cost and account warnings

!!! warning "Before you start"
    Everything runs in one Python process on your machine. No model, embedding service, network
    connection, account, or API key is used. The "embedding" is a hashed character n-gram TF-IDF
    vector computed in a few lines of Python: **a local stand-in for an embedding model that captures
    spelling overlap, not meaning.** The corpus is invented text about a fictional company and holds
    no personal data. The lab writes no files.

## Setup

1. Clone or download the repository and open `labs/local/lab-19-chunking-and-similarity/`.
2. Check Python: `python3 --version`.
3. Skim the files. The parts that matter:

| File | What to read |
|---|---|
| `corpus/*.md` | Five documents, each with a `---` metadata header (`doc_id`, `owner`, `access`, `version`, `effective_date`, `source`) and `#`/`##` headings |
| `corpus-revisions/refund-policy.md` | Version 4 of the refund policy, used in Step 7 |
| `lab19_corpus.py` | `parse()`: the word stream plus where headings, paragraphs, and sentences start and end |
| `lab19_chunkers.py` | `fixed_size()`, `heading_aware()` and its recursive `_split()`; `Chunk` copies the document's metadata |
| `lab19_embed.py` | `ngrams()`, `HashedNgramTfidf`, `cosine()`, `rank()` |
| `lab19_visualize.py` | One function per step; `ask()` filters by access label, ranks, and checks the answer |

Lab assumptions, chosen for the exercise: **words stand in for tokens** (a real tokenizer usually
produces more tokens than words); fixed-size chunks of 40 words with a 5-word overlap, the same 8:1
ratio as AtlasMart's 400-token chunks with 50 overlap; heading-aware chunks of at most 60 words; the
asking agent belongs only to the `all-support` group.

**Figure 1 — What the lab computes.** Each step reads the same parsed corpus.

```mermaid
flowchart TB
    C["corpus/*.md<br/>5 documents with metadata"] --> P["lab19_corpus.parse<br/>words, headings, sentences"]
    P --> K["lab19_chunkers<br/>fixed, overlap, heading-aware"]
    K --> R["Rulers and counts<br/>Steps 2-3"]
    K --> E["lab19_embed<br/>hashed 3-gram TF-IDF vectors"]
    E --> H["Heatmap<br/>Step 4"]
    E --> Q["Filter by label, rank,<br/>check the answer: Steps 5-6"]
    K --> V["Revision diff by content hash<br/>Step 7"]
```

How to read it: the chunkers are the only thing that changes between strategies; parsing, the
stand-in embedding, and the ranking are shared, so differences in the output come from chunk
boundaries alone.

## Exercise

### Step 1 — Read the corpus and its metadata

```bash
head -9 corpus/refund-policy.md
grep -h "^access:" corpus/*.md
```

Which document would a support agent outside the supervisors group never see? Which field would a
deletion job key on?

### Step 2 — See the chunk boundaries

```bash
python3 lab19_visualize.py --step ruler
python3 lab19_visualize.py --step ruler --doc carrier-delays
```

Each ruler shows the document's words left to right: `H` where a heading starts, `.` where a sentence
ends, and one `[====]` bar per chunk. A bar marked `<- cuts a sentence` ends inside a sentence; the
lines underneath print the words on either side of the cut. Find the cut that splits the
damaged-item sentence. How far apart do the overlapping bars start, and why? Where do the
heading-aware bars start?

### Step 3 — Count the chunks

```bash
python3 lab19_visualize.py --step counts
```

Check two rows by hand with `ceil(words / size)` and `1 + ceil((words − size) / (size − overlap))`.
Why is the "stream estimate" (total words divided by the stride) lower than the actual count?

### Step 4 — Draw the similarity heatmap

```bash
python3 lab19_visualize.py --step heatmap
```

Every heading-aware chunk is compared with every other; darker characters mean higher cosine
similarity (`' .:-=+*#%@'` from 0 to 1). Which cross-document pair is most similar, and why does this
stand-in find it? Would a real embedding model find pairs that this one misses?

### Step 5 — Ask the question

```bash
python3 lab19_visualize.py --step question
```

The question is *"How many days does a customer have to report a damaged item for a refund?"*. For
each chunker, chunks whose label is not `all-support` are removed **before** ranking, the rest are
ranked by cosine similarity, and the top three are printed with how many of the answer sentence's
38 words each holds. Which chunkers put the whole answer in the top-1 chunk? What would an answer
built from the fixed-size top-1 chunk miss?

### Step 6 — Change the sizes

```bash
python3 lab19_visualize.py --step question --size 60 --overlap 15
python3 lab19_visualize.py --step question --max-words 30
```

Does the overlapping chunker now keep the answer intact? Is that a property of the design or of
where the sentence happens to fall? Why does the heading-aware chunker fail with a 30-word maximum?

### Step 7 — Revise the policy

```bash
python3 lab19_visualize.py --step revision
diff corpus/refund-policy.md corpus-revisions/refund-policy.md
```

Version 4 changes the standard refund window and adds one sentence in "Refund windows". The lab
chunks both versions and compares chunk content hashes: unchanged chunks keep their embeddings, new
hashes must be embedded, and missing hashes must be deleted from the index. How many chunks does each
chunker re-embed, and why? Which metadata does every v4 chunk carry?

### Step 8 — Scale it up to AtlasMart

```bash
python3 lab19_visualize.py --step estimate
```

Compare the stream estimate with the per-document formula for 6,000 documents of 2,000 tokens at
400/50. Which number would you put in a capacity plan, and why is 36,000 an upper bound?

## Expected output

Nothing is random, so the same command prints the same output on any machine. From a real run of
`python3 lab19_visualize.py --step question` (the `top-1 text` lines are trimmed):

```text
corpus: 5 fictional AtlasMart documents, 748 words; size=40 overlap=5 max_words=60 (words stand in for tokens)

== question: How many days does a customer have to report a damaged item for a refund?
   agent groups ['all-support']; chunks with other labels are removed before ranking
   answer sentence (38 words): A customer who receives a damaged or faulty item can report it for a full refund within 14 days of the delivery scan, and the agent attaches the carrier damage note or the customer's photo to the case.

-- fixed-size 40: 14 chunks searched, 7 filtered out by access label
   #1 0.418  refund-policy:v3:fixed:2         answer words 23/38
   #2 0.319  refund-policy:v3:fixed:3         answer words 15/38
   #3 0.272  refund-policy:v3:fixed:0         answer words  0/38
   answer intact in top-1: NO

-- fixed-size 40, overlap 5: 16 chunks searched, 8 filtered out by access label
   #1 0.477  refund-policy:v3:overlap:3       answer words 30/38
   #2 0.374  refund-policy:v3:overlap:2       answer words 13/38
   #3 0.283  refund-policy:v3:overlap:0       answer words  0/38
   answer intact in top-1: NO

-- heading-aware, max 60: 14 chunks searched, 7 filtered out by access label
   #1 0.444  refund-policy:v3:heading:2       answer words 38/38  INTACT
   #2 0.329  refund-policy:v3:heading:3       answer words  0/38
   #3 0.260  refund-policy:v3:heading:0       answer words  0/38
   answer intact in top-1: yes
```

Summary of a correct default run:

| Check | Fixed-size 40 | Overlap 40/5 | Heading-aware, max 60 |
|---|---|---|---|
| Chunks in the corpus | 21 | 24 | 21 |
| Chunks ending mid-sentence (refund policy) | 3 of 6 | 5 of 6 | 0 of 6 |
| Chunks with a heading inside (refund policy) | 3 | 4 | 0 |
| Answer words in the top-1 chunk | 23 of 38 | 30 of 38 | 38 of 38 |
| Chunks re-embedded after the v4 revision | 5 of 6 | 6 of 7 | 1 of 6 |

The estimate step prints 34,286 chunks (about 34,000) for AtlasMart, 6 chunks for one 2,000-token
document, and about 13.7 million tokens to embed per full pass.

## Validation

- The counts step prints `every document matches the formula: True` and
  `every chunk carries its document's access label: True`.
- The heading-aware column of `cuts f/o/h` and `crossing f/o/h` is 0 for every document.
- The question step prints `answer intact in top-1: yes` once (heading-aware) and `NO` twice.
- The revision step shows heading-aware re-embedding exactly 1 chunk.
- The automated smoke test passes from the repository root:

```bash
python3 -m unittest tests.examples.test_lab19 -v
```

## Cleanup

Nothing keeps running and no files are written. If Python created a `__pycache__` folder in the lab
directory, you can delete it.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `ModuleNotFoundError: No module named 'lab19_corpus'` | Running from another directory | `cd` into the lab directory first |
| Numbers differ from the sample | Edited corpus text, or different `--size`, `--overlap`, `--max-words` | Run with no arguments on an unmodified checkout and compare |
| `ValueError: answer sentence not found in the corpus` | The damaged-item sentence in `corpus/refund-policy.md` was edited | Restore the file, or update `ANSWER` in `lab19_visualize.py` to match |
| `ValueError: need size > 0 and 0 <= overlap < size` | Overlap set equal to or larger than the size | Choose an overlap smaller than the size |
| The heatmap wraps on screen | A narrow terminal | Widen the window; the heatmap rows are about 50 characters wide, the label list about 85 |

## Stretch challenge

1. **Contextual headers.** Prepend the document title and the chunk's heading to each chunk's text
   before embedding (keep the stored chunk text unchanged). Does the fixed-size top-1 score for the
   damaged-item question change? Which chunks benefit most?
2. **Parent-child.** Add a strategy that indexes single sentences (children) but returns the
   heading-aware chunk that contains the best sentence (the parent). Is the answer intact?
3. **Near-duplicates.** Copy one paragraph of the refund policy into a new help-centre document with
   a few words changed. Use the heatmap to pick a similarity threshold that flags it, and check that
   the supervisors' procedure is not merged with the public policy.
4. **Overlap sweep.** Loop over overlaps from 0 to 35 words at size 40 and record when the answer
   first becomes intact. Explain why the result depends on where the sentence happens to sit.

## Solution and hints

??? question "Hint 1: why doesn't overlap save the answer?"
    The answer sentence is 38 words long and the overlap is 5. Overlap copies the last 5 words of
    one chunk into the next, so only a sentence of at most 5 words that straddles a boundary is
    guaranteed to appear whole in one of the two chunks.

??? question "Hint 2: why does one edit change so many fixed-size chunks?"
    Fixed-size boundaries are word positions. Inserting 12 words in the second section moves every
    later boundary 12 words to the right, so every later chunk holds different text and gets a new
    content hash, even though the text after the edit did not change.

??? success "Full solution"
    Real output of every step with answers is in
    [`labs/solutions/lab-19/expected-results.md`](https://github.com/vinay9354/architecture-atlas/blob/main/labs/solutions/lab-19/expected-results.md)
    in the repository. Summary: fixed-size chunks cut 3 of the refund policy's sentences and the
    overlapping chunker 5; heading-aware chunks cut none and never cross a heading; the top fixed-size
    chunk holds 23 of the answer's 38 words, the top overlapping chunk 30, the top heading-aware
    chunk all 38; supervisor and team chunks are removed before ranking; the v4 revision re-embeds 1
    heading-aware chunk against 5 of 6 fixed-size chunks; the AtlasMart estimate is about 34,000
    chunks.

## Optional appendix: swapping in a real embedding model (not executed)

The lab never calls a model. To compare its heatmap with a real embedding model, replace
`HashedNgramTfidf.vector()` with a call to an embedding endpoint you are allowed to use, reading its
address and credentials from environment variables you set yourself, never from the code. The
sketch below was **not run** for this page; request and response shapes differ between providers,
so adapt it to your provider's documentation.

```python
import json
import os
import urllib.request

def remote_vector(text):
    """Optional and NOT executed here: fetch an embedding for `text` from your own endpoint."""
    request = urllib.request.Request(
        os.environ["LAB19_EMBEDDING_URL"],
        data=json.dumps({"input": text}).encode("utf-8"),
        headers={"Content-Type": "application/json",
                 "Authorization": os.environ["LAB19_EMBEDDING_AUTH_HEADER"]},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read())["embedding"]   # adapt to your provider's response
```

Send only this lab's fictional corpus to an external service, never company documents or personal
data, and remember that a remote call may cost money. Normalize the returned vectors to length 1
before using `cosine()`.

## Simplifications

- Words stand in for tokens; sentence detection is "a word ending in `.`, `?`, or `!`", which a real
  pipeline would replace with a proper sentence splitter.
- The corpus is already clean Markdown, so parsing, OCR, and boilerplate removal are skipped; real
  ingestion spends most of its effort there.
- The stand-in embedding matches spelling, not meaning. Its idf is fitted on the chunks being
  searched, so scores from different strategies are not comparable with each other, only rankings
  within one strategy.
- The revision step compares content hashes but does not write to an index; the switch-over on the
  effective date and the deletion fan-out are described on the topic page.

## References

| Source | Type | Checked |
|---|---|---|
| Microsoft Learn, [Chunk documents (Azure AI Search)](https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents) | Official documentation (fixed-size, overlap, and structure-based chunking) | 2026-12-04 |
| LlamaIndex, [Node parser modules](https://developers.llamaindex.ai/python/framework/module_guides/loading/node_parsers/modules/) | Official documentation (hierarchical, semantic, and sentence-window parsers) | 2026-12-04 |
| scikit-learn User Guide, [Feature extraction](https://scikit-learn.org/stable/modules/feature_extraction.html) | Official documentation (the hashing trick, `char_wb` character n-grams, smoothed idf) | 2026-12-04 |
| Python documentation, [`zlib` (`crc32`)](https://docs.python.org/3/library/zlib.html) and [`hashlib`](https://docs.python.org/3/library/hashlib.html) | Official documentation | 2026-12-04 |

## Review notes

- Executed: every command in Steps 1-8 and the smoke test (Python 3.14.7 and 3.9.6, macOS); the
  default run printed identical output on both. Not executed: the optional appendix.
- Module names carry the `lab19_` prefix so the whole suite can import them in one process.
- The stand-in follows scikit-learn's smoothed idf, `ln((1 + n) / (1 + df)) + 1`, with sublinear term
  frequency `1 + ln(tf)` and `char_wb`-style padding (`<` and `>` instead of spaces).
- The five documents, their metadata, the v4 revision, and the 40/5/60 sizes are lab assumptions;
  the 6,000-document, 2,000-token, 400/50 estimate repeats the Phase 7A AtlasMart assumptions.
