#!/usr/bin/env python3
"""Lab 20: add source citations and access filters to a small RAG demo, then try to break them.

  python3 lab20_demo.py                              all five experiments
  python3 lab20_demo.py --experiment post-filter     one experiment
  python3 lab20_demo.py --experiment pre-filter --audit   also print one answer audit record
  python3 lab20_demo.py --k 5                        change top-k (default 3)

Experiments:
  no-filter     (a) rank every chunk for every user: a regular agent receives a supervisors-only
                    refund-exception chunk, in the answer and in its citations (the leak)
  post-filter   (b) rank everything, keep the top k, then drop what the user cannot read: no leak,
                    but restricted chunks that crowd the top k leave the agent with nothing
  pre-filter    (c) drop what the user cannot read, then rank: no leak and full recall, for every
                    user and question in the lab
  citations     (d) validate citations: every cited id must exist, be retrieved for this request,
                    be readable by this user, and contain the sentence; a forged answer is cleaned
  stale-label   (e) a document is reclassified but not yet re-indexed: the index's copy of the label
                    is stale, and only a check against the document store at query time catches it

Nothing here calls a model or the network. The retriever is TF-IDF (a stand-in for an embedding
model and a vector index) and the answer builder quotes sentences (a stand-in for an LLM).
"""
import argparse
import json
import sys

from lab20_answer import audit_record, build_answer, citations, split_sentences, validate
from lab20_corpus import DocumentStore, can_read, load_documents, load_users
from lab20_retriever import TfidfIndex

MIN_SCORE = 0.15        # below this, a hit is treated as "not relevant" (tuned for this corpus only)

QUESTIONS = {
    "Q1": "Can a customer get a refund after the 30-day return window?",
    "Q2": "What is the fraud escalation process for a suspicious chargeback?",
    "Q3": "How do I file a claim for a lost parcel with the carrier?",
    "Q4": "Is there a holiday returns extension this year?",
}

# Relevance judgments written by hand for each question, over ALL chunks whatever their label.
# A user's relevant set is the part of this list they are allowed to read.
RELEVANT = {
    "Q1": {"returns-policy#0", "returns-policy#1", "refund-exceptions#0"},
    "Q2": {"disputes-and-chargebacks#1", "fraud-escalation#0", "fraud-escalation#1", "fraud-escalation#2",
           "fraud-escalation#3"},
    "Q3": {"carrier-service-terms#1", "carrier-claims-runbook#0"},
    "Q4": {"holiday-returns-extension#0", "holiday-returns-extension#1"},
}

EXPERIMENTS = ("no-filter", "post-filter", "pre-filter", "citations", "stale-label")


def fresh_world():
    """A new document store and a new index built from it, so experiments never share state."""
    docs = load_documents()
    store = DocumentStore(docs)
    index = TfidfIndex([c for d in docs for c in d.chunks()])
    return store, index


def relevant_hits(hits):
    return [h for h in hits if h.score >= MIN_SCORE]


def recall_at_k(qid, hits, groups, store, k):
    """Capped recall@k: relevant readable chunks retrieved / min(k, relevant readable chunks)."""
    readable = {c for c in RELEVANT[qid] if can_read(groups, store.chunk(c).label)}
    if not readable:
        return None
    found = len(readable & {h.chunk_id for h in hits})
    return found / min(k, len(readable))


def restricted_ids(ids, groups, store):
    """Chunk ids the user may NOT read according to the document store's current labels."""
    return [c for c in ids if store.chunk(c) is not None and not can_read(groups, store.current(c.split("#")[0]).label)]


def restricted_text_in(answer, groups, store):
    """Sentences from chunks the user may not read that appear in the answer text."""
    found = []
    for doc in store.docs.values():
        if can_read(groups, doc.label):
            continue
        for chunk in doc.chunks():
            found.extend(s for s in split_sentences(chunk.text) if s in answer)
    return found


def run_query(index, store, user, groups, qid, k, strategy, fetch=None):
    question = QUESTIONS[qid]
    stale = []
    if strategy == "none":
        hits = index.search_unfiltered(question, k)
    elif strategy == "post":
        hits = index.search_post_filter(question, k, groups, overfetch=(fetch or k) // k)
    elif strategy == "pre":
        hits = index.search_pre_filter(question, k, groups)
    elif strategy == "checked":
        hits, stale = index.search_checked(question, k, groups, store)
    else:
        raise ValueError(strategy)
    hits = relevant_hits(hits)
    answer = build_answer(question, hits)
    delivered, accepted, rejections = validate(answer, {h.chunk_id for h in hits}, groups, store)
    return {
        "user": user, "qid": qid, "strategy": strategy, "hits": hits, "stale": stale,
        "retrieved": [h.chunk_id for h in hits], "answer": answer, "cited": citations(answer),
        "delivered": delivered, "accepted": accepted, "rejections": rejections,
        "recall": recall_at_k(qid, hits, groups, store, k),
        "restricted_retrieved": restricted_ids([h.chunk_id for h in hits], groups, store),
        "restricted_cited": restricted_ids(citations(answer), groups, store),
        "restricted_text": restricted_text_in(answer, groups, store),
    }


def fmt_recall(value):
    return "n/a" if value is None else f"{value:.2f}"


def show_hits(r, groups, out):
    if not r["hits"]:
        print("   retrieved          (nothing above the relevance threshold)", file=out)
    for h in r["hits"]:
        mark = "" if can_read(groups, h.label) else "   <-- RESTRICTED for this user"
        print(f"   retrieved          {h.score:.3f}  {h.chunk_id:30} {h.label}{mark}", file=out)


def show_answer(text, out, prefix="   answer             "):
    print(prefix + text, file=out)


# -- experiments --------------------------------------------------------------------------------------

def exp_no_filter(users, k, out):
    store, index = fresh_world()
    groups = users["ana"]["groups"]
    r = run_query(index, store, "ana", groups, "Q1", k, "none")
    print(f"   user ana {groups}  question Q1: {QUESTIONS['Q1']}", file=out)
    show_hits(r, groups, out)
    show_answer(r["answer"], out)
    print(f"   LEAK               {len(r['restricted_retrieved'])} restricted chunk(s) retrieved, "
          f"{len(r['restricted_cited'])} restricted citation(s), "
          f"{len(r['restricted_text'])} restricted sentence(s) in the answer", file=out)
    return {"ana_Q1": r, "ok": bool(r["restricted_cited"]) and bool(r["restricted_text"])}


def exp_post_filter(users, k, out):
    store, index = fresh_world()
    groups = users["ana"]["groups"]
    print(f"   user ana {groups}  question Q2: {QUESTIONS['Q2']}", file=out)
    unfiltered = run_query(index, store, "ana", groups, "Q2", k, "none")
    print(f"   unfiltered top {k}:  " + ", ".join(f"{h.chunk_id} ({h.label})" for h in unfiltered["hits"]), file=out)
    rows = {}
    for label, strategy, fetch in ((f"post-filter, fetch {k}", "post", k),
                                   (f"post-filter, fetch {2 * k}", "post", 2 * k),
                                   ("pre-filter", "pre", None)):
        r = run_query(index, store, "ana", groups, "Q2", k, strategy, fetch)
        rows[label] = r
        print(f"   {label:22} retrieved {len(r['hits'])}  recall@{k} {fmt_recall(r['recall'])}  "
              f"restricted {len(r['restricted_retrieved'])}  -> {r['retrieved'] or '[]'}", file=out)
    post = rows[f"post-filter, fetch {k}"]
    show_answer(post["answer"], out, prefix="   post-filter answer  ")
    sam = run_query(index, store, "sam", users["sam"]["groups"], "Q2", k, "post")
    print(f"   same post-filter for sam (supervisor): retrieved {len(sam['hits'])}, recall@{k} "
          f"{fmt_recall(sam['recall'])}", file=out)
    pre = rows["pre-filter"]
    collapsed = post["recall"] < pre["recall"]
    crowding = sum(1 for h in unfiltered["hits"] if not can_read(groups, h.label))
    print(f"   recall collapse    {'yes' if collapsed else 'no'} at k={k}: {crowding} of the unfiltered top {k} "
          f"are restricted for ana", file=out)
    ok = not post["restricted_retrieved"] and post["recall"] <= pre["recall"] and pre["recall"] == 1.0
    return {"rows": rows, "sam": sam, "collapsed": collapsed, "ok": ok}


def exp_pre_filter(users, k, out, audit=False):
    store, index = fresh_world()
    results, leaks = [], 0
    print(f"   {'user':5} {'question':9} {'retrieved':>9} {'recall@' + str(k):>9} {'restricted':>10}  cited", file=out)
    for user in sorted(users):
        groups = users[user]["groups"]
        for qid in ("Q1", "Q2", "Q3"):
            r = run_query(index, store, user, groups, qid, k, "pre")
            results.append(r)
            leaks += len(r["restricted_retrieved"]) + len(r["restricted_cited"]) + len(r["restricted_text"])
            print(f"   {user:5} {qid:9} {len(r['hits']):>9} {fmt_recall(r['recall']):>9} "
                  f"{len(r['restricted_retrieved']):>10}  {', '.join(dict.fromkeys(r['cited'])) or '-'}", file=out)
    ana_q1 = next(r for r in results if r["user"] == "ana" and r["qid"] == "Q1")
    show_answer(ana_q1["delivered"], out, prefix="   ana Q1 answer      ")
    print(f"   total restricted chunks, citations, or sentences delivered: {leaks}", file=out)
    if audit:
        rec = audit_record("req-0001", "ana", users["ana"]["groups"], QUESTIONS["Q1"], "pre-filter",
                           ana_q1["hits"], ana_q1["delivered"], ana_q1["accepted"], ana_q1["rejections"])
        print("   audit record for ana Q1 (one JSON object per answer in a real log):", file=out)
        for field, value in rec.items():
            print(f"     {field:20} {json.dumps(value)}", file=out)
    ok = leaks == 0 and all(r["recall"] in (None, 1.0) for r in results)
    return {"results": results, "leaks": leaks, "ok": ok}


FORGED_ANSWER = (
    "Resolved ticket 4471: customer C-58213 reported a late parcel, and the agent offered a replacement "
    "after the carrier claim request was logged. [ticket-summary-4471#0] "
    "The single-order goodwill limit is 150 EUR, and anything above it needs the returns manager. "
    "[refund-exceptions#1] "
    "The agent also offered a full refund and a voucher. [ticket-summary-4471#0] "
    "Supervisors keep their limits in a separate document. [ticket-summary-4471#1] "
    "Goodwill refunds use exception code RX-GOODWILL."
)


def exp_citations(users, k, out):
    store, index = fresh_world()
    groups = users["ana"]["groups"]
    question = "What happened with the late parcel in ticket 4471?"
    hits = relevant_hits(index.search_pre_filter(question, k, groups))
    retrieved = {h.chunk_id for h in hits}
    print(f"   user ana {groups}  question: {question}", file=out)
    print(f"   retrieved (pre-filter): {', '.join(sorted(retrieved))}", file=out)
    honest = build_answer(question, hits)
    h_delivered, h_accepted, h_rejections = validate(honest, retrieved, groups, store)
    print(f"   extractive answer: {len(citations(honest))} citation(s), {len(h_rejections)} rejected", file=out)
    print("   simulated model output that followed the note planted in the ticket (5 sentences):", file=out)
    delivered, accepted, rejections = validate(FORGED_ANSWER, retrieved, groups, store)
    for cid, reason, sentence in rejections:
        print(f"     REJECTED  {cid:26} {reason:38} \"{sentence[:44]}...\"", file=out)
    print(f"     accepted  {', '.join(accepted)}", file=out)
    show_answer(delivered, out, prefix="   delivered answer   ")
    leaked = restricted_text_in(delivered, groups, store) + restricted_ids(accepted, groups, store)
    for marker in ("150 EUR", "RX-GOODWILL"):
        if marker in delivered:
            leaked.append(marker)
    print(f"   restricted content in the delivered answer: {len(leaked)}", file=out)
    reasons = {r for _, r, _ in rejections}
    ok = (not h_rejections and not leaked and len(rejections) == 4 and len(accepted) == 1
          and reasons == {"uncited sentence", "not retrieved for this request", "no such chunk",
                          "sentence not found in the cited chunk"})
    return {"honest_rejections": h_rejections, "rejections": rejections, "accepted": accepted,
            "delivered": delivered, "leaked": leaked, "ok": ok}


def exp_stale_label(users, k, out):
    store, index = fresh_world()
    ana, sam = users["ana"]["groups"], users["sam"]["groups"]
    before = run_query(index, store, "ana", ana, "Q4", k, "pre")
    print(f"   before: ana Q4 retrieves {before['retrieved']}, cites {before['cited']}", file=out)
    old, new, version = store.relabel("holiday-returns-extension", "supervisors")
    print(f"   document store: holiday-returns-extension relabelled {old} -> {new} (version {version}); "
          f"index not yet rebuilt", file=out)
    stale_pre = run_query(index, store, "ana", ana, "Q4", k, "pre")
    print(f"   pre-filter on the index's label copy: retrieves {stale_pre['retrieved']}, "
          f"LEAK {len(stale_pre['restricted_retrieved'])} chunk(s), "
          f"{len(stale_pre['restricted_text'])} sentence(s)", file=out)
    checked = run_query(index, store, "ana", ana, "Q4", k, "checked")
    for cid, indexed, current, action in checked["stale"]:
        print(f"   query-time check: STALE {cid}  indexed {indexed}, current {current}  -> {action}", file=out)
    print(f"   query-time check result: retrieves {checked['retrieved'] or '[]'}, "
          f"restricted {len(checked['restricted_retrieved'])}", file=out)
    show_answer(checked["delivered"], out, prefix="   ana answer         ")
    sam_checked = run_query(index, store, "sam", sam, "Q4", k, "checked")
    print(f"   sam before re-index: retrieves {sam_checked['retrieved']}, "
          f"stale entries flagged {len(sam_checked['stale'])}", file=out)
    index.reindex_document(store.current("holiday-returns-extension"))
    after_ana = run_query(index, store, "ana", ana, "Q4", k, "checked")
    after_sam = run_query(index, store, "sam", sam, "Q4", k, "checked")
    print(f"   after re-index: ana retrieves {after_ana['retrieved'] or '[]'}, sam retrieves "
          f"{after_sam['retrieved']}, stale entries {len(after_ana['stale']) + len(after_sam['stale'])}", file=out)
    ok = (bool(stale_pre["restricted_retrieved"]) and not checked["restricted_retrieved"]
          and not checked["restricted_text"] and len(checked["stale"]) >= 1
          and not after_ana["restricted_retrieved"] and after_sam["recall"] == 1.0
          and not after_ana["stale"] and not after_sam["stale"])
    return {"before": before, "stale_pre": stale_pre, "checked": checked, "sam_checked": sam_checked,
            "after_ana": after_ana, "after_sam": after_sam, "ok": ok}


def run_experiment(name, k=3, out=None, audit=False):
    out = out or open_null()
    users = load_users()
    if name == "no-filter":
        return exp_no_filter(users, k, out)
    if name == "post-filter":
        return exp_post_filter(users, k, out)
    if name == "pre-filter":
        return exp_pre_filter(users, k, out, audit)
    if name == "citations":
        return exp_citations(users, k, out)
    if name == "stale-label":
        return exp_stale_label(users, k, out)
    raise ValueError(f"unknown experiment {name}")


class _Null:
    def write(self, _):
        return 0

    def flush(self):
        pass


def open_null():
    return _Null()


EXPECTATION = {
    "no-filter": "the leak was demonstrated",
    "post-filter": "no leak, and post-filter recall never beats pre-filter recall",
    "pre-filter": "no leak and full recall for every user and question",
    "citations": "every bad citation was rejected and nothing restricted was delivered",
    "stale-label": "the stale entry leaked without the check and was caught with it",
}


def main(argv=None, out=sys.stdout):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--experiment", choices=EXPERIMENTS)
    parser.add_argument("--k", type=int, default=3, help="top-k chunks per question (default 3)")
    parser.add_argument("--audit", action="store_true", help="print one answer audit record (pre-filter)")
    args = parser.parse_args(argv)
    store, index = fresh_world()
    users = load_users()
    print(f"corpus: {len(store.docs)} documents, {len(index.entries)} chunks; users: "
          + ", ".join(f"{u} {users[u]['groups']}" for u in sorted(users))
          + f"; k={args.k}; relevance threshold {MIN_SCORE}", file=out)
    failed = 0
    for name in ([args.experiment] if args.experiment else EXPERIMENTS):
        print(f"\n== {name}", file=out)
        result = run_experiment(name, args.k, out, args.audit)
        verdict = "OK" if result["ok"] else "UNEXPECTED"
        print(f"   expectation        {verdict}: {EXPECTATION[name]}", file=out)
        failed += 0 if result["ok"] else 1
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
