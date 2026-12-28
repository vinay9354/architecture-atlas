---
title: "Quiz: Retrieval-Augmented Generation and vector search"
description: "Twelve self-assessment questions across three levels for RAG and vector search, with hidden answers and links back to the pages."
sidebar_label: "Quiz: RAG and vector search"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). Many questions use the example
of the lessons: technicians ask an assistant about 900 manuals with 27 million tokens. All numbers are assumptions.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** A technician reports a wrong answer from the assistant. How do you find the stage that failed before
you change anything?

<details>
<summary>Answer</summary>

Go through the stages in order and stop at the first one that failed. Is the fact in the index, complete and
up to date? Was the passage among the candidates? Did it reach the prompt, or was it lost in the ranking? Was
it in the prompt and the model did not use it?

For this you must have logged the numbers of the candidates and of the passages in the prompt. Rewriting the
prompt is the tempting first move, because the model is the part you see. It repairs only the last stage.

([Retrieval-augmented generation (RAG)](../../learn/generative-ai/rag-fundamentals.mdx))

</details>

**2.** Choose RAG, fine-tuning, a long prompt or plain search: (a) staff want the page for an exact part
number; (b) every answer must have the same tone and form; (c) a lawyer asks about the one contract she has
open; (d) rules change each week, and some may be read only by managers.

<details>
<summary>Answer</summary>

(a) Plain search: people want the document itself. (b) A better prompt first, then fine-tuning: the behavior
is wrong, not the knowledge. (c) A long prompt with the whole contract: one known document for each question.
(d) RAG: an index can be changed and filtered.

Fine-tuning looks like the natural way to teach (d), but a model cannot name its source, and it cannot keep a
secret from one user and tell it to another.

([Retrieval-augmented generation (RAG)](../../learn/generative-ai/rag-fundamentals.mdx))

</details>

**3.** Why does a search for passages have two stages, a fast one and a slow, careful one? Why not only the
better one?

<details>
<summary>Answer</summary>

The first stage compares the question with embeddings that were made long before. That is fast, but the model
never saw question and passage together. The reranker reads both at the same time and judges much better, but
nothing can be prepared, so 77,000 passages for each question are impossible. For 50 it is fine.

So the first stage must not lose the right passage, and the second must put it at the top. A better reranker
does not help if the passage is missing from the candidates.

([Retrieval and reranking](../../learn/generative-ai/retrieval-and-reranking.mdx))

</details>

**4.** Each night, a program looks for files with a new date and updates the index. Which two kinds of change
does it miss? Why is that dangerous, and how do you find them?

<details>
<summary>Answer</summary>

Deleted files, because a file that is gone has no date. And changed access rights, because the text and often
the date stay the same. Both leave text in the index that somebody should no longer read, and no error
appears.

Compare all documents in the source with those in the index from time to time, and ask the source for changes
of rights. But stop if more than a few percent would disappear. A login that has expired returns an empty
list, and that is not the same as an empty source.

([Keeping a RAG index fresh](../../learn/generative-ai/keeping-an-index-fresh.mdx))

</details>

## Level 2 — Apply

**5.** The 27 million tokens are cut into chunks of 400 tokens with 50 tokens of overlap. A colleague suggests
512 tokens with 128 of overlap. Compare the number of chunks, the tokens to embed, and the size of a prompt
with five passages. What decides?

<details>
<summary>Answer</summary>

Today: 27 million ÷ 350 = about 77,000 chunks, 31 million tokens to embed, 5 × 400 = 2,000 tokens in the
prompt. Suggested: 27 million ÷ (512 − 128) = about 70,000 chunks, 36 million tokens to embed, 2,560 tokens in
the prompt.

Embedding is cheap and happens once, so it does not decide. The prompt is paid with every question. Whether
the larger chunks find more is shown only by test questions with known answers. No size is right for all
documents.

([Ingestion and chunking](../../learn/generative-ai/document-ingestion-and-chunking.mdx))

</details>

**6.** The 77,000 chunks have embeddings of 1,536 numbers with 4 bytes each. A new model produces 3,072
numbers. How much memory do you need before, after and during the change? One core reads 5 GB a second: is
exact search still possible? What must not be mixed?

<details>
<summary>Answer</summary>

Before: 77,000 × 1,536 × 4 = 473 MB. After: twice that, 946 MB. During the change both indexes exist, about
1.4 GB. Exact search reads everything: about 0.19 seconds on one core instead of 0.09. For a few questions a
second that is still fine, and it never misses anything.

Never mix embeddings of two models, or search one model's index with the other's question. Each model draws
its own map. There is no error, only random results. Switch the questions and the index together.

([Embeddings and vector search](../../learn/generative-ai/embeddings-and-vector-indexes.mdx))

</details>

**7.** Merge two lists with reciprocal rank fusion, 1 ÷ (60 + place). Passage A is second by words and ninth
by meaning. B is first by meaning and not in the other list. C is fifth in both. What is the order? Why not
simply add the scores?

<details>
<summary>Answer</summary>

A: 1/62 + 1/69 = 0.0306. B: 1/61 = 0.0164. C: 1/65 + 1/65 = 0.0308. The order is C, A, B. The rule rewards
agreement, so the best hit of one search can end up last. A reranker can repair that.

The scores cannot be compared. The score of a word search has no upper limit, and similarities lie in a narrow
band. Added together, the word search would decide everything.

([Retrieval and reranking](../../learn/generative-ai/retrieval-and-reranking.mdx))

</details>

**8.** With 50 test questions, a new setting raises recall at 5 from 0.80 to 0.84. It finds 7 passages that
the old setting missed, and loses 5. Do you switch? What does it mean if recall at 50 is high in both?

<details>
<summary>Answer</summary>

Not yet. The change is two questions, and with 50 questions the margin is about 0.11 up or down. Seven against
five is nearly a coin toss. Read the five lost questions, look at each kind of question by itself, and add
more questions.

A high recall at 50 with a lower one at 5 means that the passage is found and then lost. Work on the reranker,
the minimum score or the number of passages. Changing the chunks would treat the wrong stage.

([Measuring retrieval](../../learn/generative-ai/measuring-retrieval.mdx))

</details>

## Level 3 — Architect

**9.** Two sources shall be added: an archive of scanned claim forms, and a wiki whose access rights change
often. Design how they get into the index.

<details>
<summary>Answer</summary>

Scans: text recognition gives a guess with a confidence for each page. Pages with a low value go to a person
or stay out, above all when they contain numbers. Store the fields of the form with their names, so that a
value does not lose its meaning.

Wiki: cut at the headings, and carry title and headings in each chunk. Copy the rights from the wiki to every
chunk, and leave out a page whose rights cannot be read. Letting a model guess the rights from the text is not
acceptable. A change of rights needs only a new label, no new embedding, so give it a shorter target than a
change of text.

([Ingestion and chunking](../../learn/generative-ai/document-ingestion-and-chunking.mdx) and [Keeping a RAG index fresh](../../learn/generative-ai/keeping-an-index-fresh.mdx))

</details>

**10.** The index grows to 10 million passages, and exact search is too slow. Most people may read only a
small part. How do you move to an approximate index without breaking access rights or losing good results?

<details>
<summary>Answer</summary>

Take an HNSW index if the vectors fit into memory. Then turn its dial (`ef_search`) up until recall is good
enough. You know the recall only by running a few hundred real questions, with their filters, through exact
search as well. Without filters, the measured value can look excellent and mean nothing.

Searching first and removing forbidden passages afterwards is the trap. If one passage in ten is allowed, 40
candidates leave about four. So the filter belongs inside the search: let the index search on until enough
allowed passages are found. For a person who may read only a few thousand passages, filter first and compare
them all exactly. Groups that must be strictly separate get an index of their own.

([Approximate nearest neighbor search](../../learn/generative-ai/approximate-nearest-neighbor-search.mdx) and [Access rights and cost in a RAG system](../../learn/generative-ai/rag-platform-components.mdx))

</details>

**11.** To save money, a team wants to store answers and use them again for similar questions, for all 400
employees. What do you say?

<details>
<summary>Answer</summary>

Not in this form. A manager asks, and the next trainee gets the manager's answer. So the key of each stored
answer needs the groups of the person and the version of the documents. And “can this be returned?” is very
similar to “can this not be returned?”, so reuse for similar questions is safe only for harmless, general
topics.

First look where the money goes. In the lesson's example, 59% of the cost is fixed with 2,000 questions a day,
and no stored answer reduces that. Then test it: the same question from a manager and right after from a
technician.

([Access rights and cost in a RAG system](../../learn/generative-ai/rag-platform-components.mdx))

</details>

**12.** Technicians now also ask: “How many P-88 pumps are in Leipzig?”, “How many pumps did we replace per
month?” and “Is the pump from bulletin 112 allowed in this machine?” Someone suggests an agent for all
questions. Design something better.

<details>
<summary>Answer</summary>

A router sends each question to the simplest way that can answer it. Stock changes too fast for an index: use
a fixed lookup that your engineers wrote. Counting needs a database query on prepared views, with a role that
can only read, a copy of the data, and a time limit. The bulletin needs two searches, because the first result
shapes the second.

An agent for everything costs about six times the tokens of the normal way, and everybody waits for several
model calls. Keep it for open investigations, with limits. Each way runs with the rights of the person who
asks.

([RAG for harder questions](../../learn/generative-ai/advanced-rag-patterns.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: follow the idea through a whole company in [Case study 16: Enterprise document RAG with access control](../../case-studies/enterprise-document-rag-with-access-control.md).
- 6 to 9: read the lessons of the answers you missed again. Then do [Lab 18: Compare keyword, vector, and hybrid retrieval](../labs/lab-18-keyword-vector-and-hybrid-retrieval.md) and [Lab 20: Add source citations and access filters to a RAG demo](../labs/lab-20-citations-and-access-filters.md).
- Under 6: start with [Retrieval-augmented generation (RAG)](../../learn/generative-ai/rag-fundamentals.mdx),
  then do [Lab 17: Implement a basic RAG pipeline using local documents](../labs/lab-17-basic-rag-pipeline.md)
  and [Lab 19: Visualize chunking and embedding similarity](../labs/lab-19-chunking-and-similarity.md).
