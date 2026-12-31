---
title: "Glossary: generative ai and rag"
description: "71 terms, each with one short definition."
sidebar_label: "Generative AI and RAG"
sidebar_position: 32
---

## Chunk

A short passage cut from a source document; the unit that is embedded, retrieved, and cited.

## Hybrid search

Running a keyword search and a vector search for the same query and merging their ranked results.

## Reciprocal rank fusion (RRF)

Merging ranked lists by scoring each item from its rank position in each list, without comparing raw scores.

## Reranker (cross-encoder)

A model that reads the query and one candidate passage together and scores their relevance, used to reorder a short list.

## Pre-filtering (permission-aware retrieval)

Applying the user's access filter inside the search so only permitted chunks can rank, rather than removing results afterwards.

## ACL drift

A mismatch between a document's permissions in its source system and the copy stored in a search index.

## Indirect prompt injection

Instructions planted in content a model later retrieves (such as a wiki page) that try to change its behaviour.

## Model gateway

An internal service every model call passes through, handling authentication, routing, quotas, token caps, logging, and failover.

## Chunk overlap / stride

Tokens repeated between consecutive chunks / the distance between the starts of consecutive chunks.

## Recursive (structure-aware) chunking

Splitting at the largest structural boundary first (section, paragraph, sentence) until every piece fits the size limit.

## Semantic chunking

Placing chunk boundaries where embedding similarity between neighbouring sentences drops.

## Parent-child (small-to-big) retrieval

Matching on small child chunks but giving the model the larger parent section they belong to.

## OCR (optical character recognition)

Producing machine-readable text from an image of a page.

## Incremental indexing

Re-processing only documents and chunks whose content changed since the last ingestion run.

## Access label

Document metadata, copied from the source system's permissions into every chunk, naming who may retrieve it.

## Approximate nearest neighbour (ANN)

Vector search that scores only part of the collection to save time, accepting it may miss some true nearest neighbours.

## Exact (flat) search

Scoring a query against every stored vector, always returning the true top-k at a cost that grows linearly with the collection.

## HNSW

A layered proximity graph searched greedily from a sparse top layer down to a bottom layer holding every vector.

## IVF (inverted file index)

Vectors grouped by nearest k-means centroid so a query scans only the few closest groups.

## Product quantization (PQ)

Compressing a vector by splitting it into sub-vectors and storing each as the index of its nearest entry in a small codebook.

## Recall@k (ANN)

The share of the exact top-k results that an approximate index also returns.

## Dense / sparse vector

A vector with nearly every value non-zero, as from neural embeddings / one with mostly zeros and one position per vocabulary term.

## Embedding inversion

Reconstructing some or all of the original text from its embedding vector.

## Token (LLM)

The unit an LLM reads and writes, such as a word, part of a word, or a byte sequence, identified by an integer id (not the data-security sense of tokenization).

## Context window

The maximum number of tokens, input plus generated output, that a model can attend to in one request.

## Logits

The raw scores a model gives every vocabulary token before softmax turns them into probabilities.

## Temperature

A divisor applied to logits before softmax; below 1 it sharpens the distribution, above 1 it flattens it.

## Top-p (nucleus) sampling

Sampling only from the smallest set of tokens whose probabilities add up to p.

## Supervised fine-tuning (SFT)

Further training on example prompts paired with good responses.

## Direct Preference Optimization (DPO)

Preference tuning directly from pairs of better and worse responses, without a separate reward model or reinforcement-learning loop.

## Hallucination

Fluent model output that is not supported by the input or by fact.

## Cascade (LLM)

Calling a cheaper model first and escalating to a stronger one only when its answer fails checks.

## Fallback (model)

Sending a request to an alternative deployment when the first choice errors or times out.

## Version pinning (model)

Calling an exact model version instead of an alias the provider can move.

## Open-weight model

A model whose trained weights are published to download and run under a licence, not necessarily open source.

## Reserved (provisioned) capacity

Dedicated model throughput on a managed platform, paid for over time whether used or not.

## Context engineering

Choosing, ordering, compressing, and budgeting the information a model sees on each request.

## Prompt engineering

Designing the instructions, examples, and output format a model is given.

## Few-shot prompting

Putting a few worked input-output examples in the prompt to show the task.

## Chain-of-thought prompting

Asking a model to write out intermediate reasoning steps before its answer.

## Structured output

Model output constrained to a declared format, such as a JSON Schema.

## Prompt injection

Text that tries to override an application's instructions, typed by a user or hidden in retrieved content.

## Prompt caching

Reusing the processing of an identical prompt prefix from a recent request to cut latency and cost.

## Vector index

A data structure that finds the vectors nearest to a query vector, usually approximately.

## Grounding

Basing a model's answer on supplied sources rather than on what it memorized.

## BM25

A lexical ranking function that sums each query term's rarity weight times a term-frequency factor that saturates and is normalized for document length.

## Inverted index

A map from each term to the documents containing it, so a search reads only documents sharing a term with the query.

## Bi-encoder

A model that embeds query and document separately, so document vectors can be computed ahead of time and compared quickly.

## Mean reciprocal rank (MRR)

The average over queries of one divided by the rank of the first relevant result.

## nDCG

Graded relevance summed with a logarithmic discount by rank, divided by the best possible value for that query.

## GraphRAG

Answering corpus-wide questions by having an LLM build an entity graph, group entities into communities, and pre-write a summary of each.

## Query decomposition

Splitting a question into sub-questions retrieved and answered separately, then combined.

## Text-to-SQL

A model translating a natural-language question into a SQL query run against a database.

## Row-level security (RLS)

A database feature that filters which rows a role may read or change, enforced on every query.

## Token exchange

Swapping one OAuth token for another with a different audience or scope (RFC 8693) so a downstream service acts for the user.

## Index alias (blue-green index)

A stable name pointing at one physical index, switched atomically to a newly built, checked index.

## Citation (RAG)

An id in an answer pointing to the chunk that supports a statement.

## TF-IDF

Term weighting that scores words by how often they appear in a passage and how rare they are across the corpus.

## Ethical wall

A barrier set by a firm that stops named people from reaching named matters.

## Entitlement version

A number stamped on a user's computed readable scope that increases on every change.

## Retention hold

A flag that stops deletion of a matter's records while it applies.

## Canary document

A planted document with a unique phrase whose appearance proves a leak.

## Groundedness

The degree to which each statement in an answer is supported by its cited source.

## Large language model (LLM)

A program that has learned from a huge amount of text to predict the next token, and writes by doing this again and again. See [How a language model works](../learn/generative-ai/llm-fundamentals.mdx).

## Tokenizer

The part that cuts text into tokens from a fixed list, the vocabulary, before the model sees it. See [How a language model works](../learn/generative-ai/llm-fundamentals.mdx).

## Base model

A language model that has only learned to continue text and has not yet been trained to follow instructions. See [How a language model works](../learn/generative-ai/llm-fundamentals.mdx).

## Fine-tuning

Continuing the training of an existing model with your own examples. It suits a style or a task better than teaching facts. See [Adapting a model to your task](../learn/generative-ai/adapting-a-model.mdx).

## Embedding model

A model that turns a text or an image into a vector, so that things with a similar meaning lie close together. See [Embeddings and vector search](../learn/generative-ai/embeddings-and-vector-indexes.mdx).

## Diffusion model

An image generator that begins with random noise and removes some of it in each step, steered by a text. See [How image generation works](../learn/generative-ai/image-generation-and-diffusion.mdx).

## LoRA (low-rank adaptation)

A way to adapt a model by training small extra tables while its own weights stay as they are. The small tables are called an adapter. See [Adapting a model to your task](../learn/generative-ai/adapting-a-model.mdx).

## Proxy reward

A signal that stands in for what you really want, such as a thumbs up for a good answer. A model that is pushed toward it can drift away from the real goal. See [How a language model works](../learn/generative-ai/llm-fundamentals.mdx).
