"""Lab 17, stages 2 and 3: a local stand-in for an embedding model, and an exact vector index.

NOT A SEMANTIC EMBEDDING. `TfidfEmbedder` turns text into a sparse TF-IDF vector over word unigrams
and bigrams. It captures shared words (spelling overlap), not meaning: "broken" and "damaged" are
unrelated to it, and a word it never saw while fitting is ignored. It stands where a real embedding
model would go so that the rest of the pipeline (index, top-k, prompt, citations) can be run and
inspected on a laptop with no network and no model download.

Weighting follows the smoothed formula documented for scikit-learn's TfidfTransformer:
    idf(t) = ln((1 + n) / (1 + df(t))) + 1,  weight = count(t in text) * idf(t),
then every vector is scaled to length 1 (L2 normalization), so cosine similarity equals the dot
product.

`ExactIndex` stores (id, vector, metadata) in memory and answers top-k queries by scoring the query
against EVERY stored vector (exact, "flat" search): perfect recall, cost linear in the number of
vectors. Ties are broken by id so results are deterministic.
"""
import math
import re
from collections import Counter

STOPWORDS = frozenset(
    """a an and are as at be been before but by can could do does for from had has have he her his how
    i if in into is it its may me must my no not of on once one only or our should so than that the
    their them then there these they this those to until up us was we were what when where which while
    who why will with within would you your""".split()
)
_WORD = re.compile(r"[a-z0-9]+")


def normalize_word(word):
    """A deliberately tiny normalizer: fold a few plural forms so 'refunds' matches 'refund'."""
    if len(word) > 4 and word.endswith("ies"):
        return word[:-3] + "y"
    if len(word) > 3 and word.endswith("s") and not word.endswith(("ss", "us", "is")):
        return word[:-1]
    return word


def tokenize(text):
    """Lower-case words with stopwords removed and plurals folded."""
    text = text.lower().replace("'s ", " ").replace("’s ", " ")
    return [normalize_word(w) for w in _WORD.findall(text) if w not in STOPWORDS]


def features(text):
    """Unigrams plus bigrams of consecutive non-stopword tokens ('refund status' -> 'refund_status')."""
    words = tokenize(text)
    return words + [f"{a}_{b}" for a, b in zip(words, words[1:])]


def norm(vector):
    return math.sqrt(sum(v * v for v in vector.values()))


def dot(a, b):
    """Dot product of two sparse vectors stored as {feature: weight} dictionaries."""
    if len(a) > len(b):
        a, b = b, a
    return sum(w * b.get(f, 0.0) for f, w in a.items())


def cosine(a, b):
    """Cosine similarity; 0.0 when either vector is all zeros (nothing in common to measure)."""
    na, nb = norm(a), norm(b)
    return dot(a, b) / (na * nb) if na and nb else 0.0


class TfidfEmbedder:
    """Fit on a list of texts, then embed any text into a sparse, length-1 TF-IDF vector."""

    def __init__(self):
        self.idf = {}
        self.n_texts = 0

    def fit(self, texts):
        df = Counter()
        for text in texts:
            df.update(set(features(text)))
        self.n_texts = len(texts)
        self.idf = {f: math.log((1 + self.n_texts) / (1 + d)) + 1 for f, d in df.items()}
        return self

    @property
    def dimension(self):
        """Length the vectors would have if stored densely: one position per known feature."""
        return len(self.idf)

    def embed(self, text):
        counts = Counter(f for f in features(text) if f in self.idf)   # unknown features are dropped
        vector = {f: c * self.idf[f] for f, c in counts.items()}
        length = norm(vector)
        return {f: w / length for f, w in vector.items()} if length else {}


class ExactIndex:
    """An in-memory vector index with exact (brute-force) cosine search."""

    def __init__(self):
        self.ids, self.vectors, self.metadata = [], [], []

    def __len__(self):
        return len(self.ids)

    def add(self, item_id, vector, metadata=None):
        if item_id in self.ids:
            raise ValueError(f"duplicate id {item_id}")
        length = norm(vector)
        if vector and abs(length - 1.0) > 1e-9:
            raise ValueError(f"{item_id}: vectors must be L2-normalized (length {length:.6f})")
        self.ids.append(item_id)
        self.vectors.append(vector)
        self.metadata.append(metadata or {})

    def search(self, query_vector, k=3):
        """Score the query against every stored vector; return the k best as (score, id, metadata)."""
        scored = [(dot(query_vector, v), i) for i, v in enumerate(self.vectors)]
        scored.sort(key=lambda pair: (-pair[0], self.ids[pair[1]]))
        return [(score, self.ids[i], self.metadata[i]) for score, i in scored[:k]]

    def stats(self, dimension):
        """Sizes for the memory discussion: stored non-zeros versus a dense float32 layout."""
        nonzeros = sum(len(v) for v in self.vectors)
        return {
            "vectors": len(self),
            "dimension": dimension,
            "avg_nonzeros": nonzeros / len(self) if len(self) else 0.0,
            "dense_float32_bytes": len(self) * dimension * 4,
            "sparse_nonzeros": nonzeros,
        }
