"""Smoke test for Lab 17 (basic RAG pipeline): retrieval quality, real citations, and the "I don't know" path."""
import importlib
import io
import math
import py_compile
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / "labs" / "local" / "lab-17-basic-rag-pipeline"


def load(name):
    """Import a lab module by name, making sure it comes from THIS lab's folder.

    Several labs reuse module names (for example tracking_api.py in Labs 10 and 11). When the whole
    suite runs in one process, a module cached by another lab's test would otherwise be reused here.
    """
    lab = str(LAB)
    if lab in sys.path:
        sys.path.remove(lab)
    sys.path.insert(0, lab)  # the lab modules import each other by name
    cached = sys.modules.get(name)
    if cached is not None and not str(getattr(cached, "__file__", "")).startswith(lab):
        for mod_name, mod in list(sys.modules.items()):
            mod_file = str(getattr(mod, "__file__", "") or "")
            if mod_file.startswith(str(LAB.parent)) and not mod_file.startswith(lab):
                del sys.modules[mod_name]
    return importlib.import_module(name)


KNOWN_QUESTIONS = {
    "How long does a card refund take to reach the customer's bank?": "REF-01",
    "A parcel has had no tracking scan for 48 hours. What should I do?": "CAR-01",
    "Can a customer cancel an order that is already packed?": "CAN-01",
    "Does the customer need to send back a damaged low-value item?": "DMG-01",
    "Can I change the delivery address after the shipping label is created?": "ADR-01",
    "How many days does a customer have to return an item?": "RET-01",
    "Can a gift card be exchanged for cash?": "GFT-01",
    "The customer wants a different size of the same product. How does an exchange work?": "EXC-01",
}
OFF_TOPIC = ("What is the best pizza topping?", "Which football team won the league?")


class Lab17Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.ingest = load("lab17_ingest")
        cls.vectors = load("lab17_vectors")
        cls.rag = load("lab17_pipeline")
        cls.p = cls.rag.Pipeline()

    def test_sources_compile(self):
        for path in LAB.glob("*.py"):
            py_compile.compile(str(path), doraise=True)

    def test_corpus_and_chunks(self):
        self.assertTrue(8 <= len(self.p.docs) <= 12)
        self.assertEqual(len({c["chunk_id"] for c in self.p.chunks}), len(self.p.chunks))
        self.assertEqual({c["doc_id"] for c in self.p.chunks}, {d["id"] for d in self.p.docs})
        for c in self.p.chunks:
            self.assertTrue(c["chunk_id"].startswith(c["doc_id"] + "#"))
        with self.assertRaises(ValueError):
            self.ingest.parse_document("no front matter here")
        with self.assertRaises(ValueError):
            self.ingest.parse_document("---\nid: X-01\n---\nbody")      # title and access missing

    def test_overlap_repeats_the_boundary_sentence(self):
        doc = {"id": "T-01", "title": "t", "access": "all-support",
               "body": "One two three. Four five six. Seven eight nine. Ten eleven twelve."}
        chunks = self.ingest.chunk_document(doc, max_words=6, overlap_sentences=1)
        for a, b in zip(chunks, chunks[1:]):
            self.assertEqual(a["sentences"][-1], b["sentences"][0])
        self.assertEqual(chunks[-1]["sentences"][-1], "Ten eleven twelve.")

    def test_vectors_have_length_one_and_cosine_matches_dot(self):
        for v in self.p.index.vectors:
            self.assertAlmostEqual(math.sqrt(sum(w * w for w in v.values())), 1.0, places=9)
        a, b = self.p.index.vectors[0], self.p.index.vectors[1]
        self.assertAlmostEqual(self.vectors.cosine(a, b), self.vectors.dot(a, b), places=9)
        self.assertEqual(self.p.embedder.embed("zebra quokka"), {})     # unknown words: zero vector

    def test_known_questions_retrieve_the_right_document_in_top_3(self):
        for question, doc_id in KNOWN_QUESTIONS.items():
            _, hits = self.p.retrieve(question, k=3)
            self.assertIn(doc_id, [h["doc_id"] for h in hits], question)

    def test_exact_search_ranks_every_chunk(self):
        _, hits = self.p.retrieve("refund", k=len(self.p.chunks))
        self.assertEqual(len(hits), len(self.p.chunks))
        scores = [h["score"] for h in hits]
        self.assertEqual(scores, sorted(scores, reverse=True))

    def test_answers_carry_citations_that_exist(self):
        for question, doc_id in KNOWN_QUESTIONS.items():
            r = self.p.answer(question)
            self.assertEqual(r["status"], "answered", question)
            self.assertTrue(r["citations"], question)
            hit_numbers = {h["n"]: h for h in r["hits"]}
            for c in r["citations"]:
                self.assertIn(c["chunk_id"], self.p.by_id)                        # the chunk exists
                self.assertIn(c["quote"], self.p.by_id[c["chunk_id"]]["text"])    # quoted verbatim
                self.assertEqual(hit_numbers[c["n"]]["chunk_id"], c["chunk_id"])  # [n] is that source
                self.assertIn(f"[{c['n']}] ({c['chunk_id']},", r["prompt"])       # and it was in the prompt
                self.assertIn(f"[{c['n']}]", r["answer"])
            self.assertIn(doc_id, {c["doc_id"] for c in r["citations"]}, question)

    def test_off_topic_questions_take_the_i_dont_know_path(self):
        for question in OFF_TOPIC:
            r = self.p.answer(question)
            self.assertEqual(r["status"], "idk", question)
            self.assertEqual(r["citations"], [])
            self.assertTrue(r["answer"].startswith("I don't know"))
            self.assertLess(r["best_score"], self.rag.DEFAULT_THRESHOLD)

    def test_threshold_controls_the_i_dont_know_path(self):
        q = "How long does a card refund take to reach the customer's bank?"
        self.assertEqual(self.p.answer(q, threshold=0.99)["status"], "idk")
        self.assertEqual(self.p.answer(q, threshold=0.0)["status"], "answered")

    def test_word_overlap_stand_in_misses_unseen_synonyms(self):
        seen = self.p.answer("The parcel arrived damaged, what now?")
        unseen = self.p.answer("The parcel arrived smashed, what now?")
        self.assertEqual(seen["hits"][0]["doc_id"], "DMG-01")
        self.assertGreater(seen["best_score"], unseen["best_score"])

    def test_cli_runs_the_demo(self):
        out = io.StringIO()
        self.assertEqual(self.rag.main([], out=out), 0)
        text = out.getvalue()
        self.assertIn("not a semantic embedding", text)
        self.assertEqual(text.count("A (answered"), 5)
        self.assertEqual(text.count("A (idk"), 2)
        stats = io.StringIO()
        self.assertEqual(self.rag.main(["--stats"], out=stats), 0)
        self.assertIn("dense float32 size", stats.getvalue())


if __name__ == "__main__":
    unittest.main()
