"""Lab 19: load the bundled AtlasMart policy documents (fictional) into word streams.

Each Markdown file starts with a small metadata header between two `---` lines (doc_id, title,
owner, access, version, effective_date, source). The body uses `#` and `##` headings and blank-line
paragraphs. Parsing keeps the structure the chunkers need: where each heading, paragraph, and
sentence starts and ends, measured in words.

Words stand in for tokens in this lab: a real tokenizer usually produces more tokens than there are
words, so count with your embedding model's own tokenizer in a real pipeline.
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
CORPUS_DIR = HERE / "corpus"
REVISIONS_DIR = HERE / "corpus-revisions"
SENTENCE_END = (".", "?", "!")


class Document:
    """One parsed document: metadata plus a word stream with structural boundaries."""

    def __init__(self, meta, blocks):
        self.meta = meta
        self.doc_id = meta["doc_id"]
        self.words = []            # every word of the body, headings included (without the # marks)
        self.heading_starts = []   # word index where each heading starts
        self.headings = []         # (start index, heading text)
        self.paragraph_starts = [] # word index where each block (heading or paragraph) starts
        self.sentence_ends = set() # word index of the last word of each sentence
        for kind, text in blocks:
            start = len(self.words)
            block_words = text.split()
            self.words.extend(block_words)
            self.paragraph_starts.append(start)
            if kind == "heading":
                self.heading_starts.append(start)
                self.headings.append((start, text))
                self.sentence_ends.add(len(self.words) - 1)   # a heading is a sentence of its own
            else:
                for i, w in enumerate(block_words):
                    if w.endswith(SENTENCE_END) or i == len(block_words) - 1:
                        self.sentence_ends.add(start + i)

    def sections(self):
        """(start, end) word ranges, one per heading; a section runs until the next heading."""
        starts = list(self.heading_starts) or [0]
        if starts[0] != 0:
            starts.insert(0, 0)
        ends = starts[1:] + [len(self.words)]
        return list(zip(starts, ends))

    def heading_at(self, index):
        """Text of the last heading at or before word `index`."""
        current = ""
        for start, text in self.headings:
            if start <= index:
                current = text
        return current

    def sentences(self):
        """(start, end) word ranges of every sentence, end exclusive."""
        out, start = [], 0
        for end in sorted(self.sentence_ends):
            out.append((start, end + 1))
            start = end + 1
        return out

    def text(self, start=0, end=None):
        return " ".join(self.words[start:end])


def parse(text):
    """Parse one Markdown document with a `---` metadata header into a Document."""
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        raise ValueError("document must start with a --- metadata header")
    meta, i = {}, 1
    while lines[i].strip() != "---":
        name, _, value = lines[i].partition(":")
        meta[name.strip()] = value.strip()
        i += 1
    for required in ("doc_id", "title", "access", "version"):
        if required not in meta:
            raise ValueError(f"metadata field {required!r} is missing")
    blocks, para = [], []
    for line in lines[i + 1:] + [""]:
        stripped = line.strip()
        if stripped.startswith("#"):
            if para:
                blocks.append(("paragraph", " ".join(para)))
                para = []
            blocks.append(("heading", stripped.lstrip("#").strip()))
        elif stripped:
            para.append(stripped)
        elif para:
            blocks.append(("paragraph", " ".join(para)))
            para = []
    return Document(meta, blocks)


def load_file(path):
    return parse(Path(path).read_text(encoding="utf-8"))


def load_corpus(directory=CORPUS_DIR):
    """All documents in the corpus folder, sorted by file name."""
    return [load_file(p) for p in sorted(Path(directory).glob("*.md"))]
