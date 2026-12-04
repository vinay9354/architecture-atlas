#!/usr/bin/env python3
"""Lab 19: visualize chunking and (stand-in) embedding similarity on a small fictional corpus.

  python3 lab19_visualize.py                          every step
  python3 lab19_visualize.py --step ruler             chunk boundaries of one document as ASCII rulers
  python3 lab19_visualize.py --step ruler --doc carrier-delays
  python3 lab19_visualize.py --step counts            chunk counts per document and strategy
  python3 lab19_visualize.py --step heatmap           similarity heatmap of the heading-aware chunks
  python3 lab19_visualize.py --step question          one question, top-1 chunk per strategy
  python3 lab19_visualize.py --step revision          what a policy revision changes in the index
  python3 lab19_visualize.py --step estimate          the AtlasMart chunk-count arithmetic
  python3 lab19_visualize.py --size 60 --overlap 15   try other sizes (words, a stand-in for tokens)

Embeddings here are hashed character n-gram TF-IDF vectors: a local stand-in for an embedding
model. They capture spelling overlap, not meaning. No model or network is called.
"""
import argparse
import math
import sys

from lab19_chunkers import chunk_corpus, crosses_heading, cut_sentences, expected_count, fixed_size, heading_aware
from lab19_corpus import REVISIONS_DIR, load_corpus, load_file
from lab19_embed import HashedNgramTfidf, rank, similarity_matrix

SIZE, OVERLAP, MAX_WORDS = 40, 5, 60          # the 8:1 size-to-overlap ratio of AtlasMart's 400/50
STRATEGIES = ("fixed", "overlap", "heading")
STEPS = ("ruler", "counts", "heatmap", "question", "revision", "estimate")
QUESTION = "How many days does a customer have to report a damaged item for a refund?"
ANSWER = ("A customer who receives a damaged or faulty item can report it for a full refund within 14 days "
          "of the delivery scan, and the agent attaches the carrier damage note or the customer's photo to "
          "the case.")
AGENT_GROUPS = {"all-support"}                 # the asking agent is not a supervisor
SHADES = " .:-=+*#%@"                          # 0.0 ... 1.0 in ten bins


def strategy_label(strategy, size, overlap, max_words):
    return {"fixed": f"fixed-size {size}", "overlap": f"fixed-size {size}, overlap {overlap}",
            "heading": f"heading-aware, max {max_words}"}[strategy]


def chunks_for(doc, strategy, size, overlap, max_words):
    if strategy == "fixed":
        return fixed_size(doc, size)
    if strategy == "overlap":
        return fixed_size(doc, size, overlap)
    return heading_aware(doc, max_words)


# ---------------------------------------------------------------- step: ruler
def ruler(doc, chunks, title, out):
    n = len(doc.words)
    scale = max(1, math.ceil(n / 90))                       # words per column
    cols = math.ceil(n / scale)
    col = lambda i: min(i // scale, cols - 1)               # noqa: E731 (word index -> column)
    print(f"-- {doc.doc_id}: {n} words, {title}: {len(chunks)} chunks (1 column = {scale} words)", file=out)
    axis = [" "] * (cols + 6)
    for w in range(0, n, 10 * scale):
        label = str(w)
        for k, ch in enumerate(label):
            axis[col(w) + k] = ch
    print(f"  {'word':<9}{''.join(axis).rstrip()}", file=out)
    heads = [" "] * cols
    for h in doc.heading_starts:
        heads[col(h)] = "H"
    print(f"  {'headings':<9}{''.join(heads).rstrip()}", file=out)
    sents = [" "] * cols
    for e in doc.sentence_ends:
        sents[col(e)] = "."
    print(f"  {'sentence':<9}{''.join(sents).rstrip()}", file=out)
    for c in chunks:
        row = [" "] * cols
        a, b = col(c.start), col(c.end - 1)
        for k in range(a, b + 1):
            row[k] = "="
        row[a], row[b] = "[", "]"
        flag = "  <- cuts a sentence" if cut_sentences(doc, c) else ""
        print(f"  {'c' + str(c.index):<9}{''.join(row).rstrip()}{flag}", file=out)
    for c in chunks:
        for s, e in cut_sentences(doc, c):
            before = " ".join(doc.words[max(s, c.end - 7):c.end])
            after = " ".join(doc.words[c.end:min(e, c.end + 7)])
            print(f"     c{c.index} ends at word {c.end}, mid-sentence: ...{before} | {after}...", file=out)
    print(file=out)


def step_ruler(docs, args, out):
    doc = next((d for d in docs if d.doc_id == args.doc), None)
    if doc is None:
        raise SystemExit(f"no document {args.doc!r}; choose from {[d.doc_id for d in docs]}")
    print("== ruler: H = heading starts, . = sentence ends, [====] = one chunk\n", file=out)
    for strategy in STRATEGIES:
        ruler(doc, chunks_for(doc, strategy, args.size, args.overlap, args.max_words),
              strategy_label(strategy, args.size, args.overlap, args.max_words), out)


# ---------------------------------------------------------------- step: counts
def counts(docs, size, overlap, max_words):
    rows = []
    for doc in docs:
        row = {"doc_id": doc.doc_id, "words": len(doc.words), "access": doc.meta["access"]}
        for strategy in STRATEGIES:
            chunks = chunks_for(doc, strategy, size, overlap, max_words)
            row[strategy] = len(chunks)
            row[strategy + "_cuts"] = sum(bool(cut_sentences(doc, c)) for c in chunks)
            row[strategy + "_crossing"] = sum(crosses_heading(doc, c) for c in chunks)
            row[strategy + "_labels_ok"] = all(c.meta["access"] == doc.meta["access"] for c in chunks)
        rows.append(row)
    return rows


def step_counts(docs, args, out):
    rows = counts(docs, args.size, args.overlap, args.max_words)
    stride = args.size - args.overlap
    print(f"== counts: chunks per document (cuts = chunks ending mid-sentence, "
          f"crossing = chunks with a heading inside)\n", file=out)
    print(f"  {'document':<22}{'words':>6}  {'access':<15}{'fixed':>6}{'overlap':>8}{'heading':>8}"
          f"   {'cuts f/o/h':<11}crossing f/o/h", file=out)
    for r in rows:
        cuts = f"{r['fixed_cuts']}/{r['overlap_cuts']}/{r['heading_cuts']}"
        crossing = f"{r['fixed_crossing']}/{r['overlap_crossing']}/{r['heading_crossing']}"
        print(f"  {r['doc_id']:<22}{r['words']:>6}  {r['access']:<15}{r['fixed']:>6}{r['overlap']:>8}"
              f"{r['heading']:>8}   {cuts:<11}{crossing}", file=out)
    total = {k: sum(r[k] for r in rows) for k in ("words",) + STRATEGIES}
    print(f"  {'total':<22}{total['words']:>6}  {'':<15}{total['fixed']:>6}{total['overlap']:>8}"
          f"{total['heading']:>8}", file=out)
    print(f"\n  formula check, per document: fixed = ceil(words / {args.size}), "
          f"overlap = 1 + ceil((words - {args.size}) / {stride})", file=out)
    ok = all(r["fixed"] == expected_count(r["words"], args.size)
             and r["overlap"] == expected_count(r["words"], args.size, args.overlap) for r in rows)
    print(f"  every document matches the formula: {ok}", file=out)
    print(f"  stream estimate for overlap: {total['words']} / {stride} = {total['words'] / stride:.1f} chunks; "
          f"actual {total['overlap']} (each document's last chunk is partial)", file=out)
    print(f"  every chunk carries its document's access label: "
          f"{all(r[s + '_labels_ok'] for r in rows for s in STRATEGIES)}\n", file=out)


# ---------------------------------------------------------------- step: heatmap
def shade(x):
    return SHADES[min(len(SHADES) - 1, max(0, int(x * len(SHADES))))]


def step_heatmap(docs, args, out):
    chunks = chunk_corpus(docs, "heading", args.size, args.overlap, args.max_words)
    model = HashedNgramTfidf([c.text for c in chunks])
    m = similarity_matrix([model.vector(c.text) for c in chunks])
    print(f"== heatmap: cosine similarity of {len(chunks)} heading-aware chunks "
          f"(stand-in embedding: hashed character 3-gram TF-IDF)", file=out)
    print(f"   shades from 0.0 to 1.0: '{SHADES}' (each cell printed twice for width)\n", file=out)
    for i, c in enumerate(chunks):
        print(f"  {i:>2} {c.doc_id + ' / ' + c.heading:<56.56} {c.meta['access']}", file=out)
    print(file=out)
    print("      " + "".join(f"{j:<2}" if j % 5 == 0 else "  " for j in range(len(chunks))), file=out)
    for i, row in enumerate(m):
        print(f"  {i:>2} |" + "".join(shade(x) * 2 for x in row) + "|", file=out)
    pairs = sorted(((m[i][j], i, j) for i in range(len(chunks)) for j in range(i + 1, len(chunks))
                    if chunks[i].doc_id != chunks[j].doc_id), reverse=True)[:3]
    print("\n  most similar pairs from different documents:", file=out)
    for score, i, j in pairs:
        print(f"    {score:.2f}  {i:>2} {chunks[i].doc_id} / {chunks[i].heading}  <->  "
              f"{j:>2} {chunks[j].doc_id} / {chunks[j].heading}", file=out)
    print(file=out)
    return chunks, m


# ---------------------------------------------------------------- step: question
def answer_span(docs):
    """(doc_id, start, end) of the answer sentence in the corpus."""
    for doc in docs:
        for s, e in doc.sentences():
            if doc.text(s, e) == ANSWER:
                return doc.doc_id, s, e
    raise ValueError("answer sentence not found in the corpus")


def ask(docs, strategy, size, overlap, max_words, groups=AGENT_GROUPS, question=QUESTION):
    """Filter chunks by access label BEFORE ranking, rank by cosine, report the top results."""
    all_chunks = chunk_corpus(docs, strategy, size, overlap, max_words)
    allowed = [c for c in all_chunks if c.meta["access"] in groups]
    model = HashedNgramTfidf([c.text for c in allowed])
    ranked = rank(question, allowed, model)
    doc_id, s, e = answer_span(docs)

    def held(c):
        return max(0, min(e, c.end) - max(s, c.start)) if c.doc_id == doc_id else 0
    top = [{"score": score, "chunk": c, "answer_words": held(c), "intact": ANSWER in c.text}
           for score, c in ranked[:3]]
    return {"strategy": strategy, "indexed": len(allowed), "filtered_out": len(all_chunks) - len(allowed),
            "answer_len": e - s, "top": top, "top1_intact": top[0]["intact"]}


def step_question(docs, args, out):
    print(f"== question: {QUESTION}", file=out)
    print(f"   agent groups {sorted(AGENT_GROUPS)}; chunks with other labels are removed before ranking", file=out)
    print(f"   answer sentence ({len(ANSWER.split())} words): {ANSWER}\n", file=out)
    results = []
    for strategy in STRATEGIES:
        r = ask(docs, strategy, args.size, args.overlap, args.max_words)
        results.append(r)
        print(f"-- {strategy_label(strategy, args.size, args.overlap, args.max_words)}: "
              f"{r['indexed']} chunks searched, {r['filtered_out']} filtered out by access label", file=out)
        for k, t in enumerate(r["top"], 1):
            c = t["chunk"]
            line = (f"   #{k} {t['score']:.3f}  {c.chunk_id:<32} answer words {t['answer_words']:>2}/{r['answer_len']}"
                    f"  {'INTACT' if t['intact'] else ''}")
            print(line.rstrip(), file=out)
        print(f"   top-1 text: {r['top'][0]['chunk'].text}", file=out)
        print(f"   answer intact in top-1: {'yes' if r['top1_intact'] else 'NO'}\n", file=out)
    return results


# ---------------------------------------------------------------- step: revision
def revision_diff(old_doc, new_doc, strategy, size, overlap, max_words):
    old = chunks_for(old_doc, strategy, size, overlap, max_words)
    new = chunks_for(new_doc, strategy, size, overlap, max_words)
    old_hashes = {c.content_hash for c in old}
    new_hashes = {c.content_hash for c in new}
    return {"old": len(old), "new": len(new),
            "unchanged": sum(c.content_hash in old_hashes for c in new),
            "to_embed": sum(c.content_hash not in old_hashes for c in new),
            "to_delete": sum(c.content_hash not in new_hashes for c in old),
            "chunks": new}


def step_revision(docs, args, out):
    old = next(d for d in docs if d.doc_id == "refund-policy")
    new = load_file(REVISIONS_DIR / "refund-policy.md")
    print(f"== revision: refund-policy v{old.meta['version']} ({len(old.words)} words, effective "
          f"{old.meta['effective_date']}) -> v{new.meta['version']} ({len(new.words)} words, effective "
          f"{new.meta['effective_date']})", file=out)
    print("   the edit: 30 days becomes 45 days, and one sentence is added, both in 'Refund windows'\n", file=out)
    results = {}
    for strategy in STRATEGIES:
        d = revision_diff(old, new, strategy, args.size, args.overlap, args.max_words)
        results[strategy] = d
        print(f"  {strategy_label(strategy, args.size, args.overlap, args.max_words):<32} old {d['old']}, "
              f"new {d['new']}: unchanged {d['unchanged']}, embed {d['to_embed']}, delete {d['to_delete']}",
              file=out)
    print("\n  v4 heading-aware chunks with the metadata copied from the source document:", file=out)
    for c in results["heading"]["chunks"]:
        m = c.meta
        print(f"    {c.chunk_id:<30} {c.content_hash}  access={m['access']} version={m['version']} "
              f"effective={m['effective_date']}  '{c.heading}'", file=out)
    print(file=out)
    return results


# ---------------------------------------------------------------- step: estimate
def atlasmart_estimate(docs=6000, avg_tokens=2000, size=400, overlap=50):
    stride = size - overlap
    total = docs * avg_tokens
    stream = total / stride
    per_doc = expected_count(avg_tokens, size, overlap)
    return {"total_tokens": total, "stride": stride, "stream_estimate": stream, "per_doc": per_doc,
            "all_average_docs": docs * per_doc, "embedded_tokens": stream * size,
            "overhead": size / stride - 1}


def step_estimate(docs, args, out):
    e = atlasmart_estimate()
    print("== estimate: AtlasMart support corpus (assumptions from the topic page)", file=out)
    print(f"   source tokens      6,000 documents x 2,000 tokens = {e['total_tokens']:,}", file=out)
    print(f"   stride             400 - 50 overlap = {e['stride']} tokens", file=out)
    print(f"   stream estimate    {e['total_tokens']:,} / {e['stride']} = {e['stream_estimate']:,.0f} "
          f"chunks (about 34,000)", file=out)
    print(f"   one 2,000-token document: 1 + ceil((2,000 - 400) / 350) = {e['per_doc']} chunks, the last one "
          f"only {2000 - (e['per_doc'] - 1) * e['stride']} tokens", file=out)
    print(f"   if every document were exactly 2,000 tokens: {e['all_average_docs']:,} chunks "
          f"(an upper bound for this average)", file=out)
    print(f"   tokens to embed    {e['stream_estimate']:,.0f} x 400 = {e['embedded_tokens']:,.0f} "
          f"({e['overhead']:.1%} more than the source, the cost of overlap)\n", file=out)
    return e


def main(argv=None, out=sys.stdout):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--step", choices=STEPS + ("all",), default="all")
    p.add_argument("--doc", default="refund-policy", help="document for the ruler step")
    p.add_argument("--size", type=int, default=SIZE, help="fixed-size chunk length in words")
    p.add_argument("--overlap", type=int, default=OVERLAP, help="overlap in words for the overlapping chunker")
    p.add_argument("--max-words", type=int, default=MAX_WORDS, help="largest heading-aware chunk in words")
    args = p.parse_args(argv)
    docs = load_corpus()
    print(f"corpus: {len(docs)} fictional AtlasMart documents, {sum(len(d.words) for d in docs)} words; "
          f"size={args.size} overlap={args.overlap} max_words={args.max_words} (words stand in for tokens)\n",
          file=out)
    steps = {"ruler": step_ruler, "counts": step_counts, "heatmap": step_heatmap, "question": step_question,
             "revision": step_revision, "estimate": step_estimate}
    for name in (STEPS if args.step == "all" else (args.step,)):
        steps[name](docs, args, out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
