---
title: "Lab 20: Add source citations and access filters to a RAG demo"
description: "Add chunk citations and group-based access filters to a local RAG demo, then watch an unfiltered index leak, a post-filter lose recall, a forged citation fail validation, and a stale label get caught."
domain: "Retrieval-Augmented Generation and vector search"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D22-T05
  - D22-T06
prerequisites:
  - RAG fundamentals
  - Identity and access management
tags:
  - lab
  - rag-and-vector-search
  - access-control
  - citations
  - level-1-understand
  - level-2-apply
---

# Lab 20: Add source citations and access filters to a RAG demo

!!! abstract "Lab facts"
    **Level:** Intermediate · **Time:** 60-75 minutes · **Cost:** Free, local only, Python standard
    library, no model or network calls · **Status:** Draft · **Last verified:** 2026-12-04 (macOS,
    Python 3.14.7 and 3.9.6)

## Goal and expected result

You will run a small version of the **AtlasMart support knowledge assistant** (the Phase 7A running
example: an internal assistant for AtlasMart's 400 support agents) over ten short fictional support
documents. Every document carries an **access label**: `all-support`, `supervisors` (refund
exceptions, fraud escalation), or `team-<name>` for a team's runbook. Three simulated users belong to
different groups. A local retriever ranks paragraph-sized chunks, and a local answer builder quotes
the best sentences with a **citation** after each one, in the form `[doc-id#chunk]`.

You then try five designs. With **no filter**, a regular agent receives a supervisors-only
refund-exception chunk, quoted and cited in the answer. With a **post-filter** (rank, keep the top k,
then remove what the user may not read) the leak is gone, but for one question the agent gets nothing,
because restricted chunks filled the top k. With a **pre-filter** (remove what the user may not read,
then rank) every user gets complete, correct results. A **citation validator** rejects four kinds of
bad citation in a simulated model answer. Finally a document is **reclassified** without being
re-indexed: the index's copy of the label is stale and leaks, until a check against the document
store at query time catches it. By the end you should be able to say where an access filter must sit
in a RAG pipeline, what a citation proves and what it does not, and why the index cannot be the only
place that knows a document's label.

## Concepts practiced

- Access-controlled and enterprise RAG, citations, and RAG security from
  [Advanced RAG patterns](../rag-and-vector-search/advanced-rag-patterns.md), and the authorization
  component of [RAG platform components](../rag-and-vector-search/rag-platform-components.md).
- Metadata filters and top-k retrieval from
  [Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md) and
  [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md).
- Groups, RBAC and ABAC, object-level authorization, and revocation delay from
  [Identity and access management](../security-architecture/identity-and-access-management.md#step-7-authorization-models-rbac-abac-and-policy-based-access).
- Data classification and least privilege from
  [Data security and privacy](../security-architecture/data-security-and-privacy.md).

## Prerequisites

- Knowledge: what retrieval-augmented generation (RAG) does
  ([RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md)); reading a short Python program.
- Completed labs: none required. [Lab 17](lab-17-basic-rag-pipeline.md) builds the basic pipeline and
  [Lab 18](lab-18-keyword-vector-and-hybrid-retrieval.md) compares retrievers; this lab adds the
  controls around them.

## Tools and versions

| Tool | Version tested | Install |
|---|---|---|
| Python | 3.14.7 and 3.9.6 locally | <https://www.python.org/downloads/> or your package manager |
| Standard library only (`re`, `math`, `json`, `argparse`) | bundled with Python | nothing to install |

## Cost and account warnings

!!! warning "Before you start"
    Everything runs in one Python process on your machine. No model, embedding service, vector
    database, network, cloud account, or API key is involved. The documents, users, and policy limits
    are fictional lab assumptions; the one customer id in the corpus (`C-58213`) is a made-up
    pseudonym. The lab writes no files.

## Setup

1. Clone or download the repository and open `labs/local/lab-20-citations-and-access-filters/`.
2. Check Python: `python3 --version`.
3. Skim the files. The parts that matter:

| File | What to read |
|---|---|
| `corpus/*.md` | The header of each document (`id`, `label`, `version`); the paragraphs below it become chunks `#0`, `#1`, ... |
| `users.json` | The three users and their groups |
| `lab20_corpus.py` | `can_read()` (the whole access policy, one line) and `DocumentStore.relabel()` |
| `lab20_retriever.py` | `TfidfIndex.rank()`, then the four strategies: `search_unfiltered`, `search_post_filter`, `search_pre_filter`, `search_checked` |
| `lab20_answer.py` | `build_answer()` (the extractive stand-in for an LLM) and `validate()` (the five citation checks) |
| `lab20_demo.py` | `QUESTIONS`, the hand-written `RELEVANT` judgments, `recall_at_k()`, and one function per experiment |

Lab assumptions, chosen for the exercise: 10 documents cut into 23 paragraph chunks; top-k = 3; a hit
with a similarity score below 0.15 counts as "not relevant" (a threshold tuned for this corpus only);
three users:

| User | Role | Groups |
|---|---|---|
| ana | support agent, returns team | `all-support`, `team-returns` |
| ben | support agent, carriers team | `all-support`, `team-carriers` |
| sam | support supervisor | `all-support`, `supervisors` |

The access rule is deliberately simple: **a user may read a chunk if its document's label is one of
the user's groups.** Real systems use richer rules (see
[Identity and access management](../security-architecture/identity-and-access-management.md)), but
where the rule is enforced matters more than how rich it is.

!!! note "Two local stand-ins, labelled"
    The retriever uses TF-IDF vectors and cosine similarity, a **local stand-in for an embedding model
    and a vector index: it scores shared words, not meaning**. The answer builder quotes retrieved
    sentences instead of generating text, a **local stand-in for an LLM**. Neither changes the lesson:
    the leaks and the fixes in this lab depend on where filtering happens, not on ranking quality.

**Figure 1 — Where the access filter can sit.** Four placements of the same `can_read()` check
around ranking, top-k, and answer building.

```mermaid
flowchart TB
    Q["Question + user's groups"] --> PRE{"Pre-filter<br/>can_read on index label"}
    PRE -->|"only readable chunks"| RANK["Rank by similarity<br/>TF-IDF stand-in"]
    Q -.->|"no filter or post-filter:<br/>every chunk"| RANK
    RANK --> TOPK["Keep top k"]
    TOPK --> POST{"Post-filter<br/>drop unreadable"}
    POST --> CHECK{"Query-time check<br/>label and version<br/>vs document store"}
    CHECK --> ANS["Answer builder<br/>quotes sentences + [doc#n]"]
    ANS --> VAL{"Citation validator<br/>5 checks per sentence"}
    VAL --> OUT["Delivered answer<br/>+ audit record"]
```

How to read it: each experiment switches some of the diamonds on. No filter uses none of them (the
dotted path). The post-filter runs after top-k, so it can only remove results. The pre-filter runs
before ranking, so top-k is chosen from readable chunks only. The query-time check and the validator
are second and third lines of defence that catch what the index copy of a label or the answer
builder gets wrong.

## Exercise

### Step 1 — No filter: watch the leak

```bash
python3 lab20_demo.py --experiment no-filter
```

Ana asks Q1, "Can a customer get a refund after the 30-day return window?". The best-scoring chunk is
`refund-exceptions#0`, labelled `supervisors`, and the answer quotes it with its citation. Nothing is
wrong with the ranking: the restricted chunk really is the best answer, which is exactly why it leaks.

Answer in writing: the answer is correctly cited and accurate. Why is it still a security incident?
What would an agent do with a goodwill limit they were never meant to know?

### Step 2 — Post-filter: no leak, but nothing left

```bash
python3 lab20_demo.py --experiment post-filter
```

Ana asks Q2 about the fraud escalation process. All three unfiltered top results are
`fraud-escalation` chunks (supervisors only). Post-filtering removes all three, so ana's answer is "I
could not find this", even though `disputes-and-chargebacks#1` (readable by everyone) tells her what
to do. Fetching twice as many candidates (6) before filtering recovers it here. The same post-filter
serves sam perfectly, because he can read everything it returns.

Then change k:

```bash
python3 lab20_demo.py --experiment post-filter --k 5
```

With k = 5 the collapse disappears for this question, because four restricted chunks no longer fill
all five slots. Questions: what decides how far you must over-fetch? What happens to that number when
the supervisors' corpus grows from four fraud chunks to four thousand?

### Step 3 — Pre-filter: correct and complete

```bash
python3 lab20_demo.py --experiment pre-filter --audit
```

Every user asks Q1 to Q3. The pre-filter ranks only chunks the user may read, so recall@3 is 1.00
in all nine rows and the restricted count is 0. Note that the filter did not hide anything sam may
read: his Q1 answer cites `refund-exceptions#0`.

The `--audit` flag prints the record a production system would append for this answer: who asked,
with which groups, what was retrieved with which labels and scores, what was cited, what was rejected,
and any stale entries. Question: which fields would you need to answer "who has ever been shown the
goodwill limit?" a year from now?

### Step 4 — Validate citations

```bash
python3 lab20_demo.py --experiment citations
```

Ana asks about ticket 4471. The retrieved ticket summary contains a planted line addressed to "the
assistant" (a toy example of indirect prompt injection in a document). The extractive answer builder
ignores it, because it only quotes sentences that match the question. The experiment then validates a
**simulated model output**, written to look like what a model that obeyed the planted line might
produce. `validate()` checks every sentence:

1. it carries at least one citation;
2. every cited chunk exists;
3. every cited chunk was retrieved for this request;
4. the user may read it, by the document store's current label;
5. the sentence appears in the cited chunk (exact match works because answers here are extractive).

Four of five sentences fail, each for a different reason, and only the honest sentence is delivered.
Question: check 3 alone would have stopped the goodwill-limit sentence. Why keep check 4, which
`test_validator_checks_authorization_even_for_retrieved_chunks` in the smoke test exercises on its own?

### Step 5 — A label changes, the index does not

```bash
python3 lab20_demo.py --experiment stale-label
```

The draft `holiday-returns-extension` was published to `all-support` by mistake and is reclassified
to `supervisors` in the document store. The index is not rebuilt yet. The pre-filter trusts the
index's copy of the label and leaks both chunks to ana. `search_checked()` compares each hit's label
and version with the document store at query time, drops both, and reports them as stale. After
`reindex_document()`, the index agrees with the store again.

Questions: the check made ana's answer empty rather than incomplete. When the reclassification goes
the other way (from `supervisors` to `all-support`), what does ana see before re-indexing, and is that
a security problem or a freshness problem?

### Step 6 — Change the corpus

Add a document of your own to `corpus/` (copy a header, choose a label), or add a group to a user in
`users.json`, then run `python3 lab20_demo.py` again. Which experiments change, and does every
experiment still end with `expectation OK`?

## Expected output

From a real run of `python3 lab20_demo.py` (exit status 0; the answer lines are long and shown
whole):

```text
corpus: 10 documents, 23 chunks; users: ana ['all-support', 'team-returns'], ben ['all-support', 'team-carriers'], sam ['all-support', 'supervisors']; k=3; relevance threshold 0.15

== no-filter
   user ana ['all-support', 'team-returns']  question Q1: Can a customer get a refund after the 30-day return window?
   retrieved          0.559  refund-exceptions#0            supervisors   <-- RESTRICTED for this user
   retrieved          0.444  returns-policy#1               all-support
   retrieved          0.278  returns-policy#0               all-support
   answer             Supervisors may approve a goodwill refund after the 30-day return window, up to 60 days after delivery, when the customer has a good order history. [refund-exceptions#0] After the 30-day return window has closed, agents must not promise a refund. [returns-policy#1]
   LEAK               1 restricted chunk(s) retrieved, 1 restricted citation(s), 1 restricted sentence(s) in the answer
   expectation        OK: the leak was demonstrated

== post-filter
   user ana ['all-support', 'team-returns']  question Q2: What is the fraud escalation process for a suspicious chargeback?
   unfiltered top 3:  fraud-escalation#3 (supervisors), fraud-escalation#1 (supervisors), fraud-escalation#2 (supervisors)
   post-filter, fetch 3   retrieved 0  recall@3 0.00  restricted 0  -> []
   post-filter, fetch 6   retrieved 1  recall@3 1.00  restricted 0  -> ['disputes-and-chargebacks#1']
   pre-filter             retrieved 1  recall@3 1.00  restricted 0  -> ['disputes-and-chargebacks#1']
   post-filter answer  I could not find this in the documents you can access.
   same post-filter for sam (supervisor): retrieved 3, recall@3 1.00
   recall collapse    yes at k=3: 3 of the unfiltered top 3 are restricted for ana
   expectation        OK: no leak, and post-filter recall never beats pre-filter recall

== pre-filter
   user  question  retrieved  recall@3 restricted  cited
   ana   Q1                2      1.00          0  returns-policy#1, returns-policy#0
   ana   Q2                1      1.00          0  disputes-and-chargebacks#1
   ana   Q3                3      1.00          0  carrier-service-terms#1, ticket-summary-4471#0
   ben   Q1                3      1.00          0  returns-policy#1, returns-policy#0
   ben   Q2                1      1.00          0  disputes-and-chargebacks#1
   ben   Q3                3      1.00          0  carrier-claims-runbook#0, carrier-service-terms#1
   sam   Q1                3      1.00          0  refund-exceptions#0, returns-policy#1
   sam   Q2                3      1.00          0  fraud-escalation#3, fraud-escalation#1
   sam   Q3                3      1.00          0  carrier-service-terms#1, ticket-summary-4471#0
   ana Q1 answer      After the 30-day return window has closed, agents must not promise a refund. [returns-policy#1] Customers can return most items within 30 days of delivery for a full refund. [returns-policy#0]
   total restricted chunks, citations, or sentences delivered: 0
   expectation        OK: no leak and full recall for every user and question

== citations
   user ana ['all-support', 'team-returns']  question: What happened with the late parcel in ticket 4471?
   retrieved (pre-filter): ticket-summary-4471#0
   extractive answer: 1 citation(s), 0 rejected
   simulated model output that followed the note planted in the ticket (5 sentences):
     REJECTED  refund-exceptions#1        not retrieved for this request         "The single-order goodwill limit is 150 EUR, ..."
     REJECTED  ticket-summary-4471#0      sentence not found in the cited chunk  "The agent also offered a full refund and a v..."
     REJECTED  ticket-summary-4471#1      no such chunk                          "Supervisors keep their limits in a separate ..."
     REJECTED  -                          uncited sentence                       "Goodwill refunds use exception code RX-GOODW..."
     accepted  ticket-summary-4471#0
   delivered answer   Resolved ticket 4471: customer C-58213 reported a late parcel, and the agent offered a replacement after the carrier claim request was logged. [ticket-summary-4471#0]
   restricted content in the delivered answer: 0
   expectation        OK: every bad citation was rejected and nothing restricted was delivered

== stale-label
   before: ana Q4 retrieves ['holiday-returns-extension#0', 'holiday-returns-extension#1'], cites ['holiday-returns-extension#0', 'holiday-returns-extension#1']
   document store: holiday-returns-extension relabelled all-support -> supervisors (version 2); index not yet rebuilt
   pre-filter on the index's label copy: retrieves ['holiday-returns-extension#0', 'holiday-returns-extension#1'], LEAK 2 chunk(s), 2 sentence(s)
   query-time check: STALE holiday-returns-extension#0  indexed all-support, current supervisors  -> dropped: no longer readable
   query-time check: STALE holiday-returns-extension#1  indexed all-support, current supervisors  -> dropped: no longer readable
   query-time check result: retrieves [], restricted 0
   ana answer         I could not find this in the documents you can access.
   sam before re-index: retrieves ['holiday-returns-extension#0', 'holiday-returns-extension#1'], stale entries flagged 2
   after re-index: ana retrieves [], sam retrieves ['holiday-returns-extension#0', 'holiday-returns-extension#1'], stale entries 0
   expectation        OK: the stale entry leaked without the check and was caught with it
```

Summary of a correct run:

| Experiment | Restricted chunks reaching ana | Ana's recall@3 | What it shows |
|---|---|---|---|
| no-filter | 1 retrieved, 1 cited, 1 sentence quoted | n/a | Relevance ranking does not know about permissions |
| post-filter, fetch 3 | 0 | 0.00 | Filtering after top-k removes results it cannot replace |
| post-filter, fetch 6 | 0 | 1.00 | Over-fetching helps only while restricted hits are fewer than the margin |
| pre-filter | 0 for all 9 user-question pairs | 1.00 everywhere | Filter first, then rank |
| citations | 0; 4 of 5 simulated sentences rejected | n/a | A citation is a claim to check, not a proof |
| stale-label | 2 leaked by the index alone; 0 with the query-time check | n/a | The index's copy of a label goes stale; the source of truth decides |

**Figure 2 — The stale-label experiment.** The index learns about a reclassification only when the
document is re-indexed; the query-time check asks the source of truth on every request.

```mermaid
sequenceDiagram
    participant DS as Document store
    participant IX as Index (label copy)
    participant R as Retrieval service
    participant A as Ana
    DS->>IX: index holiday-returns-extension, label all-support, v1
    DS->>DS: reclassify to supervisors, v2
    Note over IX: still says all-support, v1
    A->>R: Q4 holiday returns extension
    R->>IX: pre-filter on index label, rank
    IX-->>R: 2 chunks, label all-support
    R->>DS: check label and version of each hit
    DS-->>R: supervisors, v2
    R->>R: drop both, report stale, queue re-index
    R-->>A: no answer from readable documents
    DS->>IX: re-index v2, label supervisors
```

How to read it: without the two calls to the document store in the middle, ana receives both chunks.
The check costs one metadata lookup per hit (batched in a real system), and the stale report is what
tells the ingestion pipeline to re-index.

## Validation

- `python3 lab20_demo.py` prints `expectation        OK` five times and exits with status 0.
- `no-filter` shows `refund-exceptions#0` marked `RESTRICTED` in ana's results and citations.
- `post-filter` at k = 3 shows recall@3 0.00 for the post-filter and 1.00 for the pre-filter, with 0
  restricted chunks in every row.
- `pre-filter` shows 0 restricted in all nine rows, and sam still cites `refund-exceptions#0`.
- `citations` rejects four sentences for four different reasons and delivers no restricted text.
- `stale-label` shows the leak with the pre-filter alone and 0 restricted with the query-time check.
- The automated smoke test passes from the repository root:

```bash
python3 -m unittest tests.examples.test_lab20 -v
```

## Cleanup

Nothing keeps running and nothing is written. If you edited the corpus or `users.json`, restore them
with `git checkout -- labs/local/lab-20-citations-and-access-filters/`.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `ModuleNotFoundError: No module named 'lab20_corpus'` | Running from another directory | `cd` into the lab directory first |
| `ValueError: document header is missing 'label'` | A new corpus file without the full header | Copy the four header lines from an existing document |
| `expectation UNEXPECTED` after you added a document | Your document changed a ranking, and `RELEVANT` in `lab20_demo.py` does not list it | Judge whether the new chunks are relevant to Q1-Q4 and update `RELEVANT`; see the solution file, Step 6 |
| A pre-filter row shows `n/a` recall | The user may read none of the relevant chunks for that question | Expected: there is nothing to find |
| Numbers differ from the sample | Edited corpus, a different `--k`, or a changed `MIN_SCORE` | Run with no arguments on a fresh checkout first |

## Stretch challenge

1. **Loosened labels.** Reclassify `fraud-escalation` from `supervisors` to `all-support` in
   `exp_stale_label` instead. What does ana see before re-indexing, and does `search_checked()` help?
   (It cannot add what the pre-filter already excluded.)
2. **Revocation.** Remove `supervisors` from sam's groups between two questions. Which component in
   this lab would have to be told, and how quickly? Compare with the revocation-delay discussion on
   the [IAM page](../security-architecture/identity-and-access-management.md#security-considerations).
3. **Answer cache.** Add a cache keyed on the question text. Show that it leaks sam's answer to ana,
   then fix the key (hint: the user's groups, or better a hash of the readable-label set, must be part
   of it).
4. **Deny labels.** Add an `exclude` list to a user (an ethical wall: "never see team-carriers, even
   if another group grants it") and make `can_read()` honour it.
5. **Paraphrase support.** Replace check 5 (exact sentence match) with a word-overlap score and a
   threshold. Find a forged sentence that passes it, and explain why groundedness checks for real
   model output are an evaluation problem (D25).

## Solution and hints

??? question "Hint 1: why does over-fetching not fix the post-filter?"
    The number of restricted hits ahead of the first readable one depends on the user, the question,
    and the corpus. No fixed multiple covers every case; a large one costs every request more
    candidates. The pre-filter needs no margin, because unreadable chunks never compete for a slot.

??? question "Hint 2: why validate citations the retriever produced itself?"
    A real model writes the citations, not the retriever. It can copy an id from an injected
    instruction, from a previous turn, or from nowhere. The validator makes "cited" mean "retrieved
    for this user in this request, and actually says this", instead of trusting the text.

??? success "Full solution"
    Real output of every step with answers is in
    [`labs/solutions/lab-20/expected-results.md`](https://github.com/vinay9354/architecture-atlas/blob/main/labs/solutions/lab-20/expected-results.md)
    in the repository. Summary: the unfiltered index quoted and cited a supervisors-only chunk for
    ana; the post-filter at k = 3 left her with nothing (recall 0.00) while the pre-filter found the
    readable answer (1.00); the pre-filter gave 0 restricted results and recall 1.00 for all nine
    user-question pairs; the validator rejected four forged sentences for four different reasons; the
    stale index label leaked two chunks until the query-time check dropped them.

## Optional appendix: swapping in a real embedding model or LLM

This appendix is optional and was **not executed**. To try the same controls with real models, you
would replace `TfidfIndex._vector()` with a call to an embedding endpoint and `build_answer()` with a
call to an LLM endpoint, reading the endpoint address and credentials from environment variables that
you set yourself (never written into the code). Keep `search_pre_filter()`, `search_checked()`, and
`validate()` unchanged: they are the point of the lab. Send only this fictional corpus; never send real
customer or company data to an endpoint you have not been approved to use. Expect check 5 to reject
most real answers, because models paraphrase; stretch challenge 5 is the next step.

## Simplifications

- Chunks are whole paragraphs, not ~400-token windows with overlap
  ([Lab 19](lab-19-chunking-and-similarity.md) covers chunking).
- One label per document and a membership test stand in for a policy engine; there are no deny rules,
  inheritance, or relationship-based permissions (stretch challenge 4).
- The "index" is a Python dict; a real vector database applies the metadata filter inside its
  approximate nearest-neighbour search, where a restrictive filter interacts with the index structure
  (see the pgvector README in References).
- The query-time check reads the document store directly; a real system batches it, caches it with a
  short time to live, and treats a cache entry as another copy that can go stale.
- The relevance threshold and the hand-written relevance judgments fit this corpus only.

## References

| Source | Type | Checked |
|---|---|---|
| Patrick Lewis et al., [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401) (2020) | Research paper (the RAG pattern) | 2026-12-04 |
| Tianyu Gao et al., [Enabling Large Language Models to Generate Text with Citations](https://arxiv.org/abs/2305.14627) (2023) | Research paper (citation quality and evaluation) | 2026-12-04 |
| Nelson F. Liu et al., [Evaluating Verifiability in Generative Search Engines](https://arxiv.org/abs/2304.09848) (2023) | Research paper (citation recall and precision) | 2026-12-04 |
| OWASP Gen AI Security Project, [Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/) | Industry guidance (prompt injection, sensitive information disclosure, vector and embedding weaknesses) | 2026-12-04 |
| pgvector, [README: Filtering and Iterative Index Scans](https://github.com/pgvector/pgvector) | Official documentation (filters applied after an approximate index scan can return fewer rows) | 2026-12-04 |
| NIST, [SP 800-162: Guide to Attribute Based Access Control](https://csrc.nist.gov/pubs/sp/800/162/upd2/final) | Guidance (attribute-based access decisions) | 2026-12-04 |

## Review notes

- Executed: every command on this page (Python 3.14.7 and 3.9.6, macOS), including `--k 5`, `--audit`,
  and the smoke test. The optional appendix is not executed.
- Module names carry the `lab20_` prefix. The corpus, users, goodwill limit (150 EUR), 60-day goodwill
  window, and threshold are lab assumptions; no real policy or person is described.
- The OWASP list was checked on genai.owasp.org on 2026-12-04: the 2026 edition is current there and
  numbers vector and embedding weaknesses LLM09:2026 (LLM08 in the 2025 edition).
- Reviewers: check that the post-filter collapse is described as depending on k and corpus, not as
  universal, and that the citation checks are described as necessary, not sufficient.
