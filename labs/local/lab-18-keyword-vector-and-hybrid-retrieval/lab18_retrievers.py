"""Three retrievers over the same snippets: BM25, a hashed character n-gram "vector" stand-in, and
hybrid retrieval by reciprocal rank fusion (RRF). Standard library only.

The vector retriever is NOT an embedding model. It is a local stand-in that turns text into hashed
character n-gram TF-IDF vectors and ranks by cosine similarity. It captures spelling overlap, so it
helps with typos and word forms (refund, refunded); it knows nothing about meaning, so it cannot match
true synonyms (smashed, damaged). A real embedding model would be called where `CharNgramIndex.embed`
is.
"""
import math
import re
import zlib
from collections import Counter

STOPWORDS = frozenset(
    "a about after all also an and any are as at be been before but by can cannot could did do does "
    "for from get gets got has have how i if in into is it its long me my no not of on once only or "
    "our so some still take than that the their them then there these they this to too was we were "
    "what when where which who why will with would you your".split())
TOKEN = re.compile(r"[a-z0-9]+")


def tokenize(text):
    """Lowercase, split on anything that is not a letter or digit, drop a few stopwords.

    No stemming, on purpose: BM25 here treats "refund" and "refunded" as different terms.
    "TRK-4014" becomes the two tokens "trk" and "4014".
    """
    return [t for t in TOKEN.findall(text.lower()) if t not in STOPWORDS]


class BM25:
    """Okapi BM25 (Robertson and Zaragoza, 2009) with the usual k1 and b parameters."""

    def __init__(self, docs, k1=1.2, b=0.75):
        self.k1, self.b = k1, b
        self.ids = [d["id"] for d in docs]
        self.tfs = [Counter(tokenize(d["text"])) for d in docs]
        self.lengths = [sum(tf.values()) for tf in self.tfs]
        self.avgdl = sum(self.lengths) / len(self.lengths)
        n = len(docs)
        df = Counter(term for tf in self.tfs for term in tf)
        # Robertson-Sparck Jones idf with 1 added inside the log so it never goes negative.
        self.idf = {t: math.log(1 + (n - f + 0.5) / (f + 0.5)) for t, f in df.items()}

    def term_score(self, term, i):
        """One query term's contribution to document i."""
        tf = self.tfs[i].get(term, 0)
        if tf == 0:
            return 0.0
        norm = self.k1 * (1 - self.b + self.b * self.lengths[i] / self.avgdl)
        return self.idf[term] * tf * (self.k1 + 1) / (tf + norm)

    def score(self, query, i):
        return sum(self.term_score(t, i) for t in set(tokenize(query)))

    def search(self, query, top_k=10):
        """Return [(doc_id, score)] for documents sharing at least one term, best first."""
        scored = [(self.ids[i], self.score(query, i)) for i in range(len(self.ids))]
        scored = [s for s in scored if s[1] > 0]
        return sorted(scored, key=lambda s: (-s[1], s[0]))[:top_k]


def char_ngrams(token, sizes=(3, 4)):
    """Character n-grams of one token padded with boundary marks: 'refund' -> '<re', 'ref', ..."""
    padded = f"<{token}>"
    return [padded[i:i + n] for n in sizes for i in range(len(padded) - n + 1)]


class CharNgramIndex:
    """Hashed character n-gram TF-IDF vectors with cosine similarity: a local stand-in for an
    embedding model. It captures spelling overlap, not meaning."""

    def __init__(self, docs, dim=2 ** 14, sizes=(3, 4)):
        self.dim, self.sizes = dim, sizes
        self.ids = [d["id"] for d in docs]
        counts = [self._hashed_counts(d["text"]) for d in docs]
        n = len(docs)
        df = Counter(h for c in counts for h in c)
        self.idf = {h: math.log((1 + n) / (1 + f)) + 1 for h, f in df.items()}
        self.default_idf = math.log(1 + n) + 1   # for n-grams no snippet contains
        self.vectors = [self._weight(c) for c in counts]

    def _hashed_counts(self, text):
        # crc32 is stable across runs (Python's hash() is salted per process).
        grams = (g for tok in tokenize(text) for g in char_ngrams(tok, self.sizes))
        return Counter(zlib.crc32(g.encode("utf-8")) % self.dim for g in grams)

    def _weight(self, counts):
        vec = {h: (1 + math.log(c)) * self.idf.get(h, self.default_idf) for h, c in counts.items()}
        norm = math.sqrt(sum(v * v for v in vec.values())) or 1.0
        return {h: v / norm for h, v in vec.items()}

    def embed(self, text):
        """Sparse unit vector for a query. A real system would call an embedding model here."""
        return self._weight(self._hashed_counts(text))

    def search(self, query, top_k=10):
        """Return [(doc_id, cosine)] best first, skipping documents with no overlap."""
        q = self.embed(query)
        scored = []
        for doc_id, vec in zip(self.ids, self.vectors):
            cos = sum(w * vec.get(h, 0.0) for h, w in q.items())
            if cos > 0:
                scored.append((doc_id, cos))
        return sorted(scored, key=lambda s: (-s[1], s[0]))[:top_k]


def rrf(rankings, k=60, top_k=10):
    """Reciprocal rank fusion (Cormack, Clarke, and Buettcher, 2009).

    rankings: lists of (doc_id, score), each best first. Scores are ignored; only ranks count:
    fused(d) = sum over lists of 1 / (k + rank of d in that list), rank starting at 1.
    """
    fused = Counter()
    for ranking in rankings:
        for rank, (doc_id, _score) in enumerate(ranking, start=1):
            fused[doc_id] += 1.0 / (k + rank)
    return sorted(fused.items(), key=lambda s: (-s[1], s[0]))[:top_k]


class Hybrid:
    """Run BM25 and the vector stand-in, take each one's top `window`, and fuse them with RRF."""

    def __init__(self, bm25, vectors, k=60, window=20):
        self.bm25, self.vectors, self.k, self.window = bm25, vectors, k, window

    def search(self, query, top_k=10):
        return rrf([self.bm25.search(query, self.window), self.vectors.search(query, self.window)],
                   k=self.k, top_k=top_k)
