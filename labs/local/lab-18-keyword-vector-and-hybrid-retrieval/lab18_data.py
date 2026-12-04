"""Load the Lab 18 corpus and labelled queries from the two Markdown files next to this module."""
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
HEADING = re.compile(r"^## (s\d\d) · (.+)$")


def load_corpus(path=HERE / "corpus.md"):
    """Return a list of {"id", "title", "text"} dicts, one per `## sNN · title` section."""
    docs, current = [], None
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        match = HEADING.match(line)
        if match:
            current = {"id": match.group(1), "title": match.group(2), "lines": []}
            docs.append(current)
        elif current is not None and line.strip():
            current["lines"].append(line.strip())
    for doc in docs:
        doc["text"] = " ".join(doc.pop("lines"))
    return docs


def load_queries(path=HERE / "queries.md"):
    """Return a list of {"id", "type", "text", "relevant"} dicts from the Markdown table."""
    queries = []
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) == 4 and re.fullmatch(r"q\d\d", cells[0]):
            queries.append({"id": cells[0], "type": cells[1], "text": cells[2],
                            "relevant": set(cells[3].split())})
    return queries
