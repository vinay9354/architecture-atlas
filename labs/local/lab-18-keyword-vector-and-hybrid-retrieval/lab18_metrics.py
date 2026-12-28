"""Retrieval metrics for one query. `ranked` is a list of doc ids, best first; `relevant` a set."""
import math


def recall_at_k(ranked, relevant, k=5):
    """Share of the relevant documents that appear in the top k."""
    return len(set(ranked[:k]) & relevant) / len(relevant)


def precision_at_k(ranked, relevant, k=5):
    """Share of the top k that is relevant (divides by k even if fewer results came back)."""
    return len(set(ranked[:k]) & relevant) / k


def reciprocal_rank(ranked, relevant, k=10):
    """1 / rank of the first relevant document within the top k, or 0 if none is there."""
    for rank, doc_id in enumerate(ranked[:k], start=1):
        if doc_id in relevant:
            return 1.0 / rank
    return 0.0


def first_relevant_rank(ranked, relevant):
    """Rank (from 1) of the first relevant document anywhere in the list, or None."""
    for rank, doc_id in enumerate(ranked, start=1):
        if doc_id in relevant:
            return rank
    return None


def ndcg_at_k(ranked, gains, k=5):
    """Normalized discounted cumulative gain with graded relevance.

    gains: {doc_id: gain}; unlisted documents have gain 0. DCG = sum gain / log2(rank + 1).
    """
    dcg = sum(gains.get(d, 0) / math.log2(r + 1) for r, d in enumerate(ranked[:k], start=1))
    ideal = sorted(gains.values(), reverse=True)[:k]
    idcg = sum(g / math.log2(r + 1) for r, g in enumerate(ideal, start=1))
    return dcg / idcg if idcg else 0.0
