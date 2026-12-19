---
title: "Quiz: Retrieval-Augmented Generation and vector search (D22)"
description: "Twelve self-assessment questions across three levels for RAG and vector search, with hidden answers and links back to the pages."
domain: "Retrieval-Augmented Generation and vector search"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - rag-and-vector-search
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Retrieval-Augmented Generation and vector search (D22)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use
AtlasMart's support knowledge assistant (about 6,000 documents, 34,000 chunks, 10,000 questions a
day) and the pages' illustrative numbers; nothing here tests product names, defaults, or prices.

!!! abstract "Quiz facts"
    **Covers:** D22-T01 to D22-T06 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** An agent reports a wrong answer from the assistant. Before changing anything, how do you find
which stage failed, and what is the tell-tale sign of each?

??? success "Answer"
    Check the four stages in order and stop at the first failure. Ingestion: search the index
    directly; the fact is missing, stale, or split. Retrieval: the chunk exists but is not among the
    candidates (recall@k on a labelled set). Ranking and context: it was retrieved but cut or buried
    (logged chunk ids and positions). Generation: it was in the prompt but the answer ignores or
    distorts it (groundedness check). Rewording the prompt fixes only the last.
    ([RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md))

**2.** Match each need to RAG, fine-tuning, long context, or traditional search: (a) agents want the
runbook page for an exact error code; (b) every answer must follow one tone and format; (c) a
supervisor asks questions about one contract they have just uploaded; (d) weekly-changing policies,
some readable only by supervisors.

??? success "Answer"
    (a) Traditional search: users want the document and the exact identifier. (b) Fine-tuning, or
    better prompts first: a behaviour gap, not a knowledge gap. (c) Long context: one document per
    request, low volume. (d) RAG: facts that change, must be cited, and differ by permission, which an
    index can update and filter but weights cannot. They combine: RAG uses search as its retriever.
    ([RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md))

**3.** Why does AtlasMart use a bi-encoder for first-stage retrieval and a cross-encoder only for
reranking, rather than one or the other?

??? success "Answer"
    A bi-encoder embeds question and chunk separately, so chunk vectors are precomputed and the whole
    index can be searched fast, but the two texts never "see" each other. A cross-encoder reads the
    question and one candidate together, so attention spans both and scores are more accurate, but it
    must run once per pair, far too slow for 34,000 chunks. So stage 1 wins recall over the corpus and
    stage 2 wins precision on a few dozen candidates.
    ([Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md))

**4.** What does the model gateway do in AtlasMart's RAG platform, and what must it never decide?

??? success "Answer"
    It is the single egress to model providers for generation, query embedding, ingestion embedding,
    and figure descriptions: it authenticates workloads, applies per-application quotas and budgets,
    allows only EU endpoints, logs token counts and latency (not prompts by default), and fails over
    between allowed deployments. It never decides access: the retrieval service filters by the user's
    propagated identity before any text reaches a prompt.
    ([RAG platform components](../rag-and-vector-search/rag-platform-components.md))

## Level 2 — Apply

**5.** A team proposes 512-token chunks with 25% overlap instead of AtlasMart's 400/50. For the
12-million-token corpus, compare chunk count and embedding tokens, and say what happens to five
chunks in the prompt's 2,100-token chunk segment (20-token labels).

??? success "Answer"
    Overlap 128, stride 384: 12,000,000 ÷ 384 = 31,250 chunks; 31,250 × 512 = 16.0 million tokens per
    full pass (overlap adds 512 ÷ 384 − 1 ≈ 33%), about 0.32 CU at 0.02 CU per million, against about
    34,000 chunks and 13.7 million (0.27 CU). Cost is trivial either way; the prompt is not. Five
    chunks are 5 × 532 = 2,660 tokens; even four (2,128) overflow 2,100, so drop rules cut to the
    minimum of three. Decide on the labelled set, not on embedding cost.
    ([Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md))

**6.** AtlasMart's embedding model is retired, and the replacement emits 1,536-dimension `float32`
vectors (a quiz scenario). For the 34,000 chunks, compute the new collection's memory, the footprint
during cutover, the re-embedding tokens, and the exact-scan time at the page's illustrative 5 GB/s.

??? success "Answer"
    New: 34,000 × 1,536 × 4 = 208.9 MB. During cutover both collections live: 139.3 + 208.9 ≈ 348 MB.
    Re-embedding: 34,000 × 400 = 13.6 million tokens, about 0.27 CU. Scan: 208.9 MB ÷ 5 GB/s ≈ 42 ms,
    still inside the 100 ms trigger, so exact search stays. Every chunk must be re-embedded first:
    vectors from two models are not comparable, so queries and index switch together by alias, with
    the model version recorded on every vector.
    ([Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md))

**7.** Using reciprocal rank fusion with k = 60, score three chunks: A is 2nd in BM25 and 9th in the
vector list; B is 1st in the vector list and absent from BM25; C is 5th in both. Rank them and say
which stage must repair the result.

??? success "Answer"
    A: 1/62 + 1/69 ≈ 0.01613 + 0.01449 = 0.03062. B: 1/61 ≈ 0.01639. C: 1/65 + 1/65 ≈ 0.03077. Order:
    C, A, B. The vector retriever's best hit falls below anything both lists found, because RRF
    rewards agreement and ignores raw scores (which cannot simply be added: BM25 is unbounded).
    Fusion raises recall; the cross-encoder reranker repairs the order.
    ([Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md))

**8.** After a carrier change, multi-hop questions rise to 20% of 10,000 a day and single-hop falls
to 72% (order status 6%, figure 2%). Using the page's per-question costs (single-hop and figure
0.00195 CU, multi-hop 0.0033, order status about 0.0015), what is the daily and monthly cost?

??? success "Answer"
    Single-hop 7,200 × 0.00195 = 14.04; multi-hop 2,000 × 0.0033 = 6.60; order status 600 × 0.0015
    ≈ 0.92; figure 200 × 0.00195 = 0.39. Total ≈ 21.9 CU a day, about 658 CU a month (30 days),
    against about 20.9 and 626 before. Routing still costs far less than an agentic loop for every
    question (70.5 CU a day). Watch the share of expensive routes as a cost signal.
    ([Advanced RAG patterns](../rag-and-vector-search/advanced-rag-patterns.md))

## Level 3 — Architect

**9.** Two new sources join the corpus: a scanned archive of carrier claim forms, and the
data-centre runbook wiki, whose page permissions change often. Design their ingestion.

??? success "Answer"
    A strong answer contains: **decision**, OCR with per-page confidence, low-confidence pages
    reviewed or excluded, claim fields pulled by structured extraction; runbooks chunked by structure,
    with parent-child for long procedures; **access**, labels read from the wiki's permissions by the
    connector (unreadable permissions: not ingested), never inferred from text; **trade-off**,
    permission changes are label-only updates with a tighter target than content; **what would
    change it**, residency terms of a managed OCR service.
    ([Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md))

**10.** The employee-wide assistant grows the index tenfold to 340,000 chunks, and p95 retrieval
crosses the 100 ms trigger. Supervisor-only chunks are about 2% of the index. Design the move to ANN
without breaking access filtering.

??? success "Answer"
    A strong answer contains: **decision**, HNSW (about 128 bytes of links per vector), tuning
    `ef_search` until recall@10 against exact search meets the target, with filters on; **drivers**,
    post-filtering a selective label leaves too few results, so use iterative scans or per-label
    partitions; supervisors' 6,800 vectors (about 28 MB) can still be scanned exactly; **trade-off**,
    memory and build time; **what would change it**, collections beyond RAM (IVF-PQ with re-ranking).
    ([Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md))

**11.** To cut cost, a team proposes a semantic answer cache shared by all 400 agents. How do you
respond?

??? success "Answer"
    A strong answer contains: **decision**, exact caching on normalized question text, with the
    permission scope (a hash of the agent's labels) and the index version in every key; semantic
    caching only for low-risk FAQ content; **drivers**, without scope a supervisor's answer reaches an
    agent, without version answers outlive their policy, and "can" versus "cannot" share an embedding
    neighbourhood; **trade-off**, fewer hits; **what would change it**, real token rates high enough
    that hits matter more than the replica floor.
    ([Advanced RAG patterns](../rag-and-vector-search/advanced-rag-patterns.md))

**12.** The warehouse team wants its own assistant, and finance notes the support assistant's
platform costs about 7,643 CU a month, mostly always-on replicas. Design how the second assistant
should be built.

??? success "Answer"
    A strong answer contains: **decision**, a shared retrieval platform: one ingestion framework, one
    search cluster with an index per corpus and per-index access control, one model gateway with
    per-application quotas, one evaluation harness; each team owns prompts, routes, and golden sets;
    **drivers**, replica floors (about 91%) dominate, so sharing lowers cost per question;
    **trade-off**, larger blast radius and shared change windows; **what would change it**, isolation
    or residency rules, or a managed RAG service that passes the permission checks.
    ([RAG platform components](../rag-and-vector-search/rag-platform-components.md))

## Scoring yourself

- 10-12 explained without opening the answers: move on to the agentic AI quiz.
- 6-9: reread the pages linked in the answers you missed, then run
  [Lab 18: keyword, vector, and hybrid retrieval](../labs/lab-18-keyword-vector-and-hybrid-retrieval.md)
  and [Lab 20: citations and access filters](../labs/lab-20-citations-and-access-filters.md).
- Under 6: start again from [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md), run
  [Lab 17: a basic RAG pipeline](../labs/lab-17-basic-rag-pipeline.md) and
  [Lab 19: chunking and similarity](../labs/lab-19-chunking-and-similarity.md), then work through the
  other five pages in order.

## Review notes

- Question 5 combines the ingestion page's stride arithmetic with the 2,100-token chunk segment on
  [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md); the
  512/25% alternative is an illustrative starting point quoted on the ingestion page.
- Question 6's 1,536 dimensions and Question 10's 2% supervisor share are quiz-only scenarios; the
  5 GB/s scan rate, 100 ms trigger, and 34,000 chunks are the embeddings page's assumptions.
- Question 8 uses the advanced patterns page's per-route token budgets and illustrative rates; the
  order-status cost is about 0.001525 CU, rounded on that page.
- The pages differ on chunks per prompt (5 or at most 8) and on candidates sent to the reranker (50
  or 20); no question depends on either figure.
