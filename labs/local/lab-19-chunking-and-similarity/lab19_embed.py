"""Lab 19: a LOCAL STAND-IN for an embedding model -- hashed character n-gram TF-IDF vectors.

It captures spelling overlap, not meaning: "refund" and "refunded" look similar to it, but "refund"
and "money back" do not. It is here so the lab runs offline and deterministically and so you can
see every step. A real embedding model is a trained neural network (see the embeddings page).

How a text becomes a vector:
1. lower-case, keep letters and digits, split into words
2. wrap each word as <word> and cut it into overlapping character n-grams (n = 3): <re ref efu ...
3. hash each n-gram into one of DIM buckets with CRC-32 (stable across runs, unlike Python's hash())
4. weight each bucket by (1 + log tf) * idf, where idf comes from the chunks being indexed
5. scale the vector to length 1, so the dot product of two vectors is their cosine similarity
"""
import math
import re
import zlib

DIM = 4096
N = 3


def ngrams(text, n=N):
    grams = []
    for word in re.findall(r"[a-z0-9]+", text.lower()):
        padded = f"<{word}>"
        grams.extend(padded[i:i + n] for i in range(max(1, len(padded) - n + 1)))
    return grams


def bucket_counts(text):
    counts = {}
    for gram in ngrams(text):
        b = zlib.crc32(gram.encode("utf-8")) % DIM
        counts[b] = counts.get(b, 0) + 1
    return counts


class HashedNgramTfidf:
    """Fit idf on a list of texts, then turn any text into a unit-length sparse vector (a dict)."""

    def __init__(self, texts):
        self.n_docs = len(texts)
        df = {}
        for text in texts:
            for b in bucket_counts(text):
                df[b] = df.get(b, 0) + 1
        self.idf = {b: math.log((1 + self.n_docs) / (1 + d)) + 1 for b, d in df.items()}
        self.default_idf = math.log(1 + self.n_docs) + 1     # buckets never seen while fitting

    def vector(self, text):
        vec = {b: (1 + math.log(tf)) * self.idf.get(b, self.default_idf)
               for b, tf in bucket_counts(text).items()}
        norm = math.sqrt(sum(v * v for v in vec.values())) or 1.0
        return {b: v / norm for b, v in vec.items()}


def cosine(a, b):
    """Dot product of two unit-length sparse vectors = cosine similarity."""
    if len(a) > len(b):
        a, b = b, a
    return sum(v * b.get(k, 0.0) for k, v in a.items())


def similarity_matrix(vectors):
    return [[cosine(a, b) for b in vectors] for a in vectors]


def rank(query, chunks, model, vectors=None):
    """Chunks sorted by cosine similarity to the query, best first: [(score, chunk)]."""
    vectors = vectors or [model.vector(c.text) for c in chunks]
    q = model.vector(query)
    scored = [(cosine(q, v), i) for i, v in enumerate(vectors)]
    scored.sort(key=lambda t: (-t[0], t[1]))
    return [(score, chunks[i]) for score, i in scored]
