"""Lab 18: compare keyword (BM25), vector (local stand-in), and hybrid (RRF) retrieval.

Usage (from this directory):
    python3 lab18_compare.py                      # metrics by query type and per query
    python3 lab18_compare.py --query "TRK-4014"   # top 5 of each method for any text
    python3 lab18_compare.py --explain q01        # BM25 term-by-term scores for a labelled query
    python3 lab18_compare.py --k1 2.0 --b 0.0     # try other BM25 parameters
"""
import argparse
import sys

import lab18_data as data
import lab18_metrics as metrics
from lab18_retrievers import BM25, CharNgramIndex, Hybrid, tokenize

METHODS = ("bm25", "vector", "hybrid")
TYPES = ("exact", "paraphrase", "typo", "synonym")


def build(docs, k1=1.2, b=0.75, rrf_k=60, window=20):
    bm25 = BM25(docs, k1=k1, b=b)
    vectors = CharNgramIndex(docs)
    return {"bm25": bm25, "vector": vectors, "hybrid": Hybrid(bm25, vectors, k=rrf_k, window=window)}


def evaluate(retrievers, queries, k=5, depth=10):
    """Return (per_query, summary).

    per_query[qid][method] = {"ranked", "recall", "rr", "first"}
    summary[method][type or "all"] = {"n", "recall", "mrr"}
    """
    per_query = {}
    for q in queries:
        per_query[q["id"]] = {}
        for name, retriever in retrievers.items():
            ranked = [doc_id for doc_id, _ in retriever.search(q["text"], top_k=depth)]
            per_query[q["id"]][name] = {
                "ranked": ranked,
                "recall": metrics.recall_at_k(ranked, q["relevant"], k),
                "rr": metrics.reciprocal_rank(ranked, q["relevant"], depth),
                "first": metrics.first_relevant_rank(ranked, q["relevant"]),
            }
    summary = {}
    for name in retrievers:
        summary[name] = {}
        for group in TYPES + ("all",):
            rows = [per_query[q["id"]][name] for q in queries if group in ("all", q["type"])]
            if rows:
                summary[name][group] = {"n": len(rows),
                                        "recall": sum(r["recall"] for r in rows) / len(rows),
                                        "mrr": sum(r["rr"] for r in rows) / len(rows)}
    return per_query, summary


def wins(per_query, queries, a, b):
    """Queries where method a puts a relevant snippet strictly higher than method b."""
    out = []
    for q in queries:
        ra, rb = per_query[q["id"]][a]["first"], per_query[q["id"]][b]["first"]
        if ra is not None and (rb is None or ra < rb):
            out.append(q["id"])
    return out


def print_report(per_query, summary, queries, args, out):
    w = out.write
    w(f"Lab 18: {args.n_docs} snippets, {len(queries)} labelled queries; BM25 k1={args.k1} b={args.b}; "
      f"RRF k={args.rrf_k} over each method's top {args.window}\n")
    for metric, label in (("recall", "recall@5"), ("mrr", "MRR@10")):
        w(f"\n{label} by query type\n")
        w(f"{'type':<12}{'n':>3}" + "".join(f"{m:>9}" for m in METHODS) + "\n")
        for group in TYPES + ("all",):
            row = summary["bm25"].get(group)
            if row:
                w(f"{group:<12}{row['n']:>3}"
                  + "".join(f"{summary[m][group][metric]:>9.2f}" for m in METHODS) + "\n")
    w("\nPer query: rank of the first relevant snippet in the top 10 (- = not found)\n")
    w(f"{'id':<5}{'type':<12}" + "".join(f"{m:>8}" for m in METHODS) + "  query\n")
    for q in queries:
        ranks = [per_query[q["id"]][m]["first"] for m in METHODS]
        w(f"{q['id']:<5}{q['type']:<12}" + "".join(f"{(r or '-')!s:>8}" for r in ranks)
          + f"  {q['text']}\n")
    w("\nWhere each single method wins (relevant snippet ranked strictly higher):\n")
    w(f"  bm25 over vector:  {' '.join(wins(per_query, queries, 'bm25', 'vector')) or '(none)'}\n")
    w(f"  vector over bm25:  {' '.join(wins(per_query, queries, 'vector', 'bm25')) or '(none)'}\n")
    missed = [q["id"] for q in queries if all(per_query[q["id"]][m]["recall"] == 0 for m in METHODS)]
    w(f"  missed by all three in the top 5: {' '.join(missed) or '(none)'}\n")


def print_query(retrievers, docs, text, out, k=5):
    titles = {d["id"]: d["title"] for d in docs}
    out.write(f"Query: {text!r}\ntokens: {tokenize(text)}\n")
    for name in METHODS:
        out.write(f"\n{name}\n")
        results = retrievers[name].search(text, top_k=k)
        if not results:
            out.write("  (no results)\n")
        for rank, (doc_id, score) in enumerate(results, start=1):
            out.write(f"  {rank}. {doc_id} {score:8.4f}  {titles[doc_id]}\n")


def print_explain(bm25, docs, text, out, k=3):
    titles = {d["id"]: d["title"] for d in docs}
    terms = sorted(set(tokenize(text)))
    out.write(f"BM25 breakdown for {text!r} (k1={bm25.k1}, b={bm25.b}, avgdl={bm25.avgdl:.1f})\n")
    out.write("idf: " + ", ".join(f"{t}={bm25.idf.get(t, 0.0):.3f}" for t in terms) + "\n")
    for doc_id, total in bm25.search(text, top_k=k):
        i = bm25.ids.index(doc_id)
        parts = ", ".join(f"{t}: tf={bm25.tfs[i].get(t, 0)} -> {bm25.term_score(t, i):.3f}"
                          for t in terms if bm25.tfs[i].get(t, 0))
        out.write(f"  {doc_id} (len {bm25.lengths[i]}) total {total:.3f}  [{parts}]  {titles[doc_id]}\n")


def main(argv=None, out=sys.stdout):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--query", help="show the top 5 of each method for this text")
    parser.add_argument("--explain", help="labelled query id (q01) or any text: BM25 term scores")
    parser.add_argument("--k1", type=float, default=1.2)
    parser.add_argument("--b", type=float, default=0.75)
    parser.add_argument("--rrf-k", type=int, default=60)
    parser.add_argument("--window", type=int, default=20, help="candidates per method fed to RRF")
    args = parser.parse_args(argv)
    docs, queries = data.load_corpus(), data.load_queries()
    args.n_docs = len(docs)
    retrievers = build(docs, args.k1, args.b, args.rrf_k, args.window)
    if args.query:
        print_query(retrievers, docs, args.query, out)
    elif args.explain:
        text = next((q["text"] for q in queries if q["id"] == args.explain), args.explain)
        print_explain(retrievers["bm25"], docs, text, out)
    else:
        per_query, summary = evaluate(retrievers, queries)
        print_report(per_query, summary, queries, args, out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
