"""Lab 20: an extractive answer builder with citations, a citation validator, and an audit record.

The answer builder is a LOCAL STAND-IN for an LLM: it never writes new text. It quotes the retrieved
sentences that share the most words with the question and puts the chunk id after each one:

    Customers can return most items within 30 days of delivery for a full refund. [returns-policy#0]

A real model paraphrases, merges sources, and can cite a chunk it never saw. That is why the
validator below does not trust the answer: every sentence must carry a citation, every cited id must
exist, must be one of the chunks retrieved for THIS request, must still be readable by THIS user, and
the sentence must actually appear in the cited chunk (exact match works because answers here are
extractive; with a real model you would use a looser support check, see D25).
"""
import re

from lab20_corpus import can_read
from lab20_retriever import tokenize

CITATION = re.compile(r"\[([a-z0-9-]+#\d+)\]")
SENTENCE_END = re.compile(r"(?<=[.!?])\s+")
NO_ANSWER = "I could not find this in the documents you can access."


def split_sentences(text):
    return [s.strip() for s in SENTENCE_END.split(text) if s.strip()]


def build_answer(question, hits, max_sentences=2):
    """Quote the best-matching sentences from the retrieved chunks, each followed by its citation."""
    q_terms = set(tokenize(question))
    scored = []
    for rank, hit in enumerate(hits):
        for pos, sentence in enumerate(split_sentences(hit.text)):
            overlap = len(q_terms & set(tokenize(sentence)))
            if overlap:
                scored.append((-overlap, rank, pos, sentence, hit.chunk_id))
    scored.sort()
    picked = scored[:max_sentences]
    if not picked:
        return NO_ANSWER
    picked.sort(key=lambda s: (s[1], s[2]))        # keep the retrieval order in the final text
    return " ".join(f"{sentence} [{cid}]" for _, _, _, sentence, cid in picked)


def citations(answer):
    return CITATION.findall(answer)


def split_cited_sentences(answer):
    """Split an answer into (sentence text without citations, [cited ids]) pairs."""
    parts = []
    for piece in re.split(r"(?<=[.!?\]])\s+(?=[A-Z])", answer.strip()):
        if piece:
            ids = CITATION.findall(piece)
            parts.append((CITATION.sub("", piece).strip(), ids))
    return parts


def validate(answer, retrieved_ids, groups, store):
    """Check every sentence of an answer. Returns (delivered_answer, accepted_ids, rejections).

    rejections is a list of (cited id or "-", reason, sentence). Sentences that fail are removed;
    if nothing survives, the delivered answer is the refusal text.
    """
    if answer == NO_ANSWER:
        return answer, [], []
    kept, accepted, rejections = [], [], []
    for sentence, ids in split_cited_sentences(answer):
        if not ids:
            rejections.append(("-", "uncited sentence", sentence))
            continue
        problem = None
        for cid in ids:
            chunk = store.chunk(cid)
            if chunk is None:
                problem = (cid, "no such chunk")
            elif cid not in retrieved_ids:
                problem = (cid, "not retrieved for this request")
            elif not can_read(groups, store.current(chunk.doc_id).label):
                problem = (cid, "user may not read it")
            elif sentence not in chunk.text:
                problem = (cid, "sentence not found in the cited chunk")
            if problem:
                break
        if problem:
            rejections.append((problem[0], problem[1], sentence))
            continue
        kept.append(sentence + " " + " ".join(f"[{cid}]" for cid in ids))
        accepted.extend(ids)
    return (" ".join(kept) if kept else NO_ANSWER), accepted, rejections


def audit_record(request_id, user, groups, question, strategy, hits, answer, accepted, rejections, stale=()):
    """What a production system would append to its answer audit log for every request."""
    return {
        "request_id": request_id,
        "user": user,
        "groups": sorted(groups),
        "question": question,
        "strategy": strategy,
        "retrieved": [{"chunk": h.chunk_id, "label": h.label, "score": round(h.score, 3)} for h in hits],
        "cited": accepted,
        "rejected_citations": [{"chunk": c, "reason": r} for c, r, _ in rejections],
        "stale_entries": [{"chunk": c, "indexed_label": a, "current_label": b} for c, a, b, _ in stale],
        "answer_chars": len(answer),
    }
