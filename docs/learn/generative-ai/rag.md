---
title: "Retrieval-Augmented Generation and vector search"
description: "Retrieval-Augmented Generation grounds model answers in your own documents: ingestion, chunking, embeddings, vector indexes, retrieval, reranking, and evaluation."
---

Retrieval-Augmented Generation (RAG) grounds model answers in your own documents. Done well it is the
most practical enterprise AI pattern; done badly it hallucinates with citations. This section covers
RAG architecture and when to prefer it over fine-tuning or long context, ingestion and chunking,
embeddings and vector indexes, retrieval and reranking, advanced patterns (hybrid, GraphRAG, agentic,
multimodal, multi-tenant), and the components of a production RAG platform.

## What you will learn here

- Decide between RAG, fine-tuning, long context, and classic search
- Design an ingestion pipeline with chunking, metadata, deduplication, and re-indexing
- Choose embeddings, similarity metrics, and index types (HNSW, IVF, PQ) for scale
- Combine lexical, vector, and reranked retrieval and measure retrieval quality
- Enforce document-level access control and tenant isolation in retrieval

**Prerequisites:** [Generative AI and LLMs](./llms.md) and [Databases, storage, and caching](../data/databases.md).

## Lessons

- [RAG fundamentals](./rag-fundamentals.md): why retrieval-augmented generation exists, its ingestion and query workflows, and when RAG beats fine-tuning, long context, or plain search, with AtlasMart's support assistant end to end.
- [Document ingestion and chunking](./document-ingestion-and-chunking.md): parsing PDF, DOCX, HTML, and scanned documents; metadata and access labels; chunking strategies; deduplication; and incremental indexing, versioning, and deletion for RAG.
- [Embeddings and vector indexes](./embeddings-and-vector-indexes.md): embedding models and dimensions, dense and sparse vectors, similarity and normalization, exact and approximate search (HNSW, IVF, PQ), vector stores, filters, scale, and security.
- [Retrieval, hybrid search, and reranking](./retrieval-and-reranking.md): keyword and vector retrieval, BM25, hybrid search with reciprocal rank fusion, filters, query rewriting, cross-encoder reranking, top-K, compression, and how to measure retrieval quality.
- [Advanced RAG patterns](./advanced-rag-patterns.md): from naive to advanced, modular, and agentic RAG: GraphRAG, multi-hop retrieval, structured-data and multimodal RAG, enterprise access control, and which pattern fits which question.
- [RAG platform components](./rag-platform-components.md): the services behind a production RAG system: stores, embedding and model gateways, ingestion, retrieval, identity propagation to filters, hybrid networking, CI/CD, monitoring, and cost.
