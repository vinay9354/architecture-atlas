"""Lab 17, stage 1: ingest the local corpus and cut it into overlapping chunks.

Each corpus file is Markdown with a tiny front-matter block between two `---` lines:

    ---
    id: REF-01
    title: Refund timelines
    access: all-support
    updated: 2026-11-10
    ---

The body is split into sentences, and sentences are packed greedily into chunks of at most
`max_words` words. Each new chunk repeats the last `overlap_sentences` sentences of the previous one,
so a fact that straddles a boundary is still whole in at least one chunk. A chunk id is
`<document id>#<n>`, which is what citations point to.

Standard library only. The `access` label is stored on every chunk but not enforced in this lab
(Lab 20 filters on it).
"""
import re
from pathlib import Path

CORPUS_DIR = Path(__file__).resolve().parent / "corpus"
REQUIRED_FIELDS = ("id", "title", "access")
_SENTENCE_END = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9])")


def parse_document(text, source="<string>"):
    """Return {'id', 'title', 'access', 'updated', 'body', 'source'} from one Markdown file's text."""
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        raise ValueError(f"{source}: missing front matter")
    try:
        end = lines.index("---", 1)
    except ValueError:
        raise ValueError(f"{source}: front matter is not closed") from None
    meta = {}
    for line in lines[1:end]:
        name, sep, value = line.partition(":")
        if sep:
            meta[name.strip()] = value.strip()
    missing = [f for f in REQUIRED_FIELDS if not meta.get(f)]
    if missing:
        raise ValueError(f"{source}: missing field(s) {missing}")
    meta["body"] = "\n".join(lines[end + 1:]).strip()
    meta["source"] = source
    return meta


def load_corpus(corpus_dir=CORPUS_DIR):
    """Load every *.md file in the folder, sorted by file name so runs are deterministic."""
    docs = [parse_document(p.read_text(encoding="utf-8"), p.name) for p in sorted(Path(corpus_dir).glob("*.md"))]
    ids = [d["id"] for d in docs]
    if len(ids) != len(set(ids)):
        raise ValueError(f"duplicate document ids in {corpus_dir}")
    return docs


def split_sentences(text):
    """Split prose into sentences: paragraphs first, then after . ! or ? followed by a capital or digit."""
    sentences = []
    for paragraph in re.split(r"\n\s*\n", text):
        paragraph = " ".join(paragraph.split())
        if paragraph:
            sentences.extend(s.strip() for s in _SENTENCE_END.split(paragraph) if s.strip())
    return sentences


def chunk_document(doc, max_words=60, overlap_sentences=1):
    """Pack a document's sentences into chunks of at most max_words words (a single longer
    sentence becomes its own chunk). Consecutive chunks share overlap_sentences sentences."""
    if max_words < 1 or overlap_sentences < 0:
        raise ValueError("max_words must be >= 1 and overlap_sentences >= 0")
    sentences = split_sentences(doc["body"])
    chunks, start = [], 0
    while start < len(sentences):
        end, words = start, 0
        while end < len(sentences):
            n = len(sentences[end].split())
            if end > start and words + n > max_words:
                break
            words += n
            end += 1
        chunks.append(sentences[start:end])
        if end >= len(sentences):
            break
        # step back for the overlap, but always move forward by at least one sentence
        start = max(end - overlap_sentences, start + 1)
    return [
        {
            "chunk_id": f"{doc['id']}#{i}",
            "doc_id": doc["id"],
            "title": doc["title"],
            "access": doc["access"],
            "updated": doc.get("updated", ""),
            "sentences": sents,
            "text": " ".join(sents),
        }
        for i, sents in enumerate(chunks, start=1)
    ]


def ingest(corpus_dir=CORPUS_DIR, max_words=60, overlap_sentences=1):
    """Load the corpus and return (documents, chunks)."""
    docs = load_corpus(corpus_dir)
    chunks = [c for d in docs for c in chunk_document(d, max_words, overlap_sentences)]
    return docs, chunks
