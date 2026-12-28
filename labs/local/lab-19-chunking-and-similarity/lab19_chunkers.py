"""Lab 19: three chunkers over a parsed Document (sizes are in words, a stand-in for tokens).

- fixed_size(doc, size)              consecutive windows of `size` words, no overlap
- fixed_size(doc, size, overlap)     windows that start every `size - overlap` words
- heading_aware(doc, max_words)      split at headings first; a section longer than `max_words` is
                                     split recursively at paragraphs, then sentences, then words

Every chunk copies the document's metadata (access label, version, effective date, owner, source),
so a filter on the chunk can enforce what the source system decided about the document.
"""
import hashlib
import math

INHERITED = ("access", "version", "effective_date", "owner", "source", "title")


class Chunk:
    def __init__(self, doc, strategy, index, start, end):
        self.doc_id = doc.doc_id
        self.strategy = strategy
        self.index = index
        self.start, self.end = start, end          # word offsets in the document, end exclusive
        self.text = doc.text(start, end)
        self.heading = doc.heading_at(start)
        self.meta = {name: doc.meta.get(name, "") for name in INHERITED}
        self.chunk_id = f"{doc.doc_id}:v{self.meta['version']}:{strategy}:{index}"
        self.content_hash = hashlib.sha256(self.text.encode("utf-8")).hexdigest()[:12]

    def __len__(self):
        return self.end - self.start

    def __repr__(self):
        return f"Chunk({self.chunk_id}, words {self.start}-{self.end})"


def expected_count(n_words, size, overlap=0):
    """Number of windows fixed_size() produces: 1 + ceil((n - size) / (size - overlap))."""
    if n_words <= size:
        return 1
    return 1 + math.ceil((n_words - size) / (size - overlap))


def fixed_size(doc, size, overlap=0):
    if size <= 0 or not 0 <= overlap < size:
        raise ValueError("need size > 0 and 0 <= overlap < size")
    strategy = "overlap" if overlap else "fixed"
    stride = size - overlap
    chunks, start, n = [], 0, len(doc.words)
    while True:
        end = min(start + size, n)
        chunks.append(Chunk(doc, strategy, len(chunks), start, end))
        if end >= n:
            return chunks
        start += stride


def _pack(pieces, max_words):
    """Greedily merge adjacent (start, end) pieces while the merged piece fits in max_words."""
    out, cur = [], None
    for start, end in pieces:
        if cur and end - cur[0] <= max_words:
            cur = (cur[0], end)
        else:
            if cur:
                out.append(cur)
            cur = (start, end)
    if cur:
        out.append(cur)
    return out


def _split(doc, start, end, max_words, level=0):
    """Recursive splitter: paragraphs, then sentences, then plain word windows."""
    if end - start <= max_words:
        return [(start, end)]
    if level == 0:   # never cut between a heading and the paragraph under it
        glued = {h + len(text.split()) for h, text in doc.headings}
        cuts = [p for p in doc.paragraph_starts if start < p < end and p not in glued]
    elif level == 1:
        cuts = [e + 1 for e in doc.sentence_ends if start < e + 1 < end]
    else:
        cuts = list(range(start + max_words, end, max_words))
    bounds = [start] + sorted(cuts) + [end]
    pieces = list(zip(bounds, bounds[1:]))
    out = []
    for s, e in _pack(pieces, max_words):
        out.extend(_split(doc, s, e, max_words, level + 1) if e - s > max_words else [(s, e)])
    return out


def heading_aware(doc, max_words):
    chunks = []
    for sec_start, sec_end in doc.sections():
        for start, end in _split(doc, sec_start, sec_end, max_words):
            chunks.append(Chunk(doc, "heading", len(chunks), start, end))
    return chunks


def chunk_corpus(docs, strategy, size, overlap, max_words):
    """Chunk every document with one strategy: 'fixed', 'overlap', or 'heading'."""
    out = []
    for doc in docs:
        if strategy == "fixed":
            out.extend(fixed_size(doc, size))
        elif strategy == "overlap":
            out.extend(fixed_size(doc, size, overlap))
        elif strategy == "heading":
            out.extend(heading_aware(doc, max_words))
        else:
            raise ValueError(f"unknown strategy {strategy!r}")
    return out


def crosses_heading(doc, chunk):
    """True if a heading starts strictly inside the chunk (after its first word)."""
    return any(chunk.start < h < chunk.end for h in doc.heading_starts)


def cut_sentences(doc, chunk):
    """Sentences the chunk's end boundary cuts in half (0 or 1 for a contiguous chunk)."""
    return [(s, e) for s, e in doc.sentences() if s < chunk.end < e]
