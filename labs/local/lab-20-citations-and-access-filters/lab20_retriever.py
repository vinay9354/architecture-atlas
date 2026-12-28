"""Lab 20: a local stand-in retriever and the four ways to apply access control to it.

TF-IDF vectors with cosine similarity are a LOCAL STAND-IN for an embedding model and a vector index:
they score shared words, not meaning. "refund" and "money back" look unrelated to it. That is enough
here, because this lab is about WHERE the access filter runs, not about ranking quality (Lab 18
compares keyword, vector, and hybrid retrieval).

Each index entry keeps a copy of the chunk's access label and document version taken when it was
indexed, as a vector database keeps filterable metadata next to each vector.

Retrieval strategies:
  search_unfiltered   rank everything, return the top k                       (experiment a: the leak)
  search_post_filter  rank everything, take the top k (or k x overfetch), THEN drop what the user
                      cannot read                                             (experiment b)
  search_pre_filter   drop what the user cannot read, THEN rank and take k    (experiment c)
  search_checked      pre-filter on the index copy of the label, then re-check every hit against the
                      document store's CURRENT label and version              (experiment e)
"""
import math
import re

from lab20_corpus import can_read

STOP_WORDS = frozenset("""
a an and are as at be because before but by can do does for from has have how i if in is it its
my of on or our should so that the their them then they this to was what when where which who
will with within your you
""".split())


def tokenize(text):
    return [w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in STOP_WORDS]


class Entry:
    def __init__(self, chunk, vector):
        self.chunk_id = chunk.chunk_id
        self.doc_id = chunk.doc_id
        self.label = chunk.label          # copy taken at index time
        self.version = chunk.version      # copy taken at index time
        self.text = chunk.text
        self.vector = vector


class Hit:
    def __init__(self, entry, score):
        self.entry = entry
        self.score = score

    @property
    def chunk_id(self):
        return self.entry.chunk_id

    @property
    def label(self):
        return self.entry.label

    @property
    def text(self):
        return self.entry.text


class TfidfIndex:
    def __init__(self, chunks):
        self.entries = {}
        self._build(chunks)

    def _build(self, chunks):
        chunks = list(chunks)
        self._chunks = {c.chunk_id: c for c in chunks}
        n = len(self._chunks)
        df = {}
        for c in self._chunks.values():
            for term in set(tokenize(c.text)):
                df[term] = df.get(term, 0) + 1
        self.idf = {t: math.log((n + 1) / (d + 1)) + 1.0 for t, d in df.items()}
        self.entries = {cid: Entry(c, self._vector(c.text)) for cid, c in self._chunks.items()}

    def _vector(self, text):
        counts = {}
        for term in tokenize(text):
            counts[term] = counts.get(term, 0) + 1
        vec = {t: (1.0 + math.log(c)) * self.idf.get(t, 0.0) for t, c in counts.items()}
        norm = math.sqrt(sum(v * v for v in vec.values())) or 1.0
        return {t: v / norm for t, v in vec.items()}

    def reindex_document(self, doc):
        """Replace a document's entries with fresh ones (new label and version copied in)."""
        kept = [c for c in self._chunks.values() if c.doc_id != doc.doc_id]
        self._build(kept + doc.chunks())

    def rank(self, query, allow=None):
        """Score every entry the predicate allows (all of them if allow is None), best first."""
        q = self._vector(query)
        hits = []
        for entry in self.entries.values():
            if allow is not None and not allow(entry):
                continue
            score = sum(w * entry.vector.get(t, 0.0) for t, w in q.items())
            if score > 0:
                hits.append(Hit(entry, score))
        hits.sort(key=lambda h: (-h.score, h.chunk_id))
        return hits

    # -- the four strategies ------------------------------------------------------------------------

    def search_unfiltered(self, query, k):
        return self.rank(query)[:k]

    def search_post_filter(self, query, k, groups, overfetch=1):
        candidates = self.rank(query)[:k * overfetch]
        return [h for h in candidates if can_read(groups, h.label)][:k]

    def search_pre_filter(self, query, k, groups):
        return self.rank(query, allow=lambda e: can_read(groups, e.label))[:k]

    def search_checked(self, query, k, groups, store):
        """Pre-filter on the index's label copy, then confirm each hit against the document store.

        Returns (hits, stale) where stale lists entries whose label or version no longer matches the
        store. A stale hit is dropped if the user cannot read the CURRENT label; either way it is
        reported so the document can be re-indexed.
        """
        hits, stale = [], []
        for hit in self.search_pre_filter(query, k, groups):
            doc = store.current(hit.entry.doc_id)
            if doc is None:
                stale.append((hit.chunk_id, hit.label, None, "document deleted"))
                continue
            if (doc.label, doc.version) != (hit.label, hit.entry.version):
                allowed = can_read(groups, doc.label)
                stale.append((hit.chunk_id, hit.label, doc.label,
                              "kept: still readable" if allowed else "dropped: no longer readable"))
                if not allowed:
                    continue
            hits.append(hit)
        return hits, stale
