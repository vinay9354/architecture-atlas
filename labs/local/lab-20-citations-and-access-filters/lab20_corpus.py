"""Lab 20: the bundled corpus, its access labels, the simulated users, and the document store.

Every document in corpus/ is a short fictional AtlasMart support document with a small header:

    ---
    id: returns-policy
    title: Returns and refunds policy
    label: all-support          (or "supervisors", or "team-<name>")
    version: 3
    ---

Chunks are paragraphs: chunk n of a document has the id "<doc-id>#<n>". Real pipelines cut chunks of
a few hundred tokens with overlap (Lab 19); paragraphs keep this lab's chunks readable.

Access rule used throughout the lab: a user may read a chunk if the chunk's document label is one of
the user's groups. The document store holds the CURRENT label and version of every document; the
retrieval index (lab20_retriever.py) keeps its own copy taken when the document was indexed.
"""
import json
import os

LAB_DIR = os.path.dirname(os.path.abspath(__file__))
CORPUS_DIR = os.path.join(LAB_DIR, "corpus")
USERS_FILE = os.path.join(LAB_DIR, "users.json")


class Document:
    def __init__(self, doc_id, title, label, version, paragraphs):
        self.doc_id = doc_id
        self.title = title
        self.label = label
        self.version = version
        self.paragraphs = paragraphs

    def chunks(self):
        return [Chunk(f"{self.doc_id}#{n}", self.doc_id, self.label, self.version, text)
                for n, text in enumerate(self.paragraphs)]


class Chunk:
    def __init__(self, chunk_id, doc_id, label, version, text):
        self.chunk_id = chunk_id
        self.doc_id = doc_id
        self.label = label
        self.version = version
        self.text = text


def parse_document(text):
    """Parse the small header and split the body into paragraphs (blank-line separated)."""
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        raise ValueError("document must start with a --- header")
    end = lines.index("---", 1)
    meta = {}
    for line in lines[1:end]:
        name, _, value = line.partition(":")
        meta[name.strip()] = value.strip()
    for required in ("id", "title", "label", "version"):
        if required not in meta:
            raise ValueError(f"document header is missing '{required}'")
    body = "\n".join(lines[end + 1:])
    paragraphs = [" ".join(p.split()) for p in body.split("\n\n") if p.strip()]
    return Document(meta["id"], meta["title"], meta["label"], int(meta["version"]), paragraphs)


def load_documents(corpus_dir=CORPUS_DIR):
    docs = []
    for name in sorted(os.listdir(corpus_dir)):
        if name.endswith(".md"):
            with open(os.path.join(corpus_dir, name), encoding="utf-8") as fh:
                docs.append(parse_document(fh.read()))
    return docs


def load_users(path=USERS_FILE):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def can_read(groups, label):
    """The lab's whole access policy: the document's label must be one of the user's groups."""
    return label in groups


class DocumentStore:
    """The source of truth for documents and their access labels (the document management system).

    relabel() changes a label and bumps the version, as a reclassification would. It does NOT touch
    the retrieval index: re-indexing is a separate, later step, which is how stale entries happen.
    """

    def __init__(self, docs):
        self.docs = {d.doc_id: d for d in docs}

    def current(self, doc_id):
        return self.docs.get(doc_id)

    def chunk(self, chunk_id):
        doc_id, _, n = chunk_id.partition("#")
        doc = self.docs.get(doc_id)
        if doc is None or not n.isdigit() or int(n) >= len(doc.paragraphs):
            return None
        return doc.chunks()[int(n)]

    def relabel(self, doc_id, new_label):
        doc = self.docs[doc_id]
        old = doc.label
        doc.label = new_label
        doc.version += 1
        return old, new_label, doc.version
