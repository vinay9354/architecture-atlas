"""Smoke test for Lab 19 (chunking and embedding similarity): chunk counts, overlap, headings, answer intactness."""
import importlib
import io
import py_compile
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / "labs" / "local" / "lab-19-chunking-and-similarity"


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


class Lab19Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.corpus = load("lab19_corpus")
        cls.chunkers = load("lab19_chunkers")
        cls.embed = load("lab19_embed")
        cls.viz = load("lab19_visualize")
        cls.docs = cls.corpus.load_corpus()
        cls.size, cls.overlap, cls.max_words = cls.viz.SIZE, cls.viz.OVERLAP, cls.viz.MAX_WORDS

    def test_sources_compile(self):
        for p in LAB.glob("*.py"):
            py_compile.compile(str(p), doraise=True)

    def test_corpus_has_labelled_documents(self):
        self.assertEqual(len(self.docs), 5)
        labels = {d.meta["access"] for d in self.docs}
        self.assertEqual(labels, {"all-support", "supervisors", "team-logistics"})
        for d in self.docs:
            self.assertTrue(d.heading_starts and d.heading_starts[0] == 0)   # every document opens with a title
        with self.assertRaises(ValueError):
            self.corpus.parse("# no metadata header\n\ntext\n")

    def test_chunk_counts_follow_the_formula(self):
        for d in self.docs:
            n = len(d.words)
            fixed = self.chunkers.fixed_size(d, self.size)
            over = self.chunkers.fixed_size(d, self.size, self.overlap)
            self.assertEqual(len(fixed), self.chunkers.expected_count(n, self.size))
            self.assertEqual(len(over), self.chunkers.expected_count(n, self.size, self.overlap))
        rows = self.viz.counts(self.docs, self.size, self.overlap, self.max_words)
        totals = tuple(sum(r[s] for r in rows) for s in self.viz.STRATEGIES)
        self.assertEqual(totals, (21, 24, 21))
        self.assertEqual(self.chunkers.expected_count(2000, 400, 50), 6)

    def test_fixed_chunks_partition_and_overlap_chunks_share_words(self):
        stride = self.size - self.overlap
        for d in self.docs:
            fixed = self.chunkers.fixed_size(d, self.size)
            self.assertEqual(sum(len(c) for c in fixed), len(d.words))          # no gaps, no shared words
            over = self.chunkers.fixed_size(d, self.size, self.overlap)
            for a, b in zip(over, over[1:]):
                self.assertEqual(b.start - a.start, stride)
                self.assertEqual(d.words[b.start:a.end], d.words[a.end - self.overlap:a.end])
                self.assertEqual(a.end - b.start, self.overlap)
            self.assertEqual((over[0].start, over[-1].end), (0, len(d.words)))
        with self.assertRaises(ValueError):
            self.chunkers.fixed_size(self.docs[0], 10, 10)

    def test_heading_aware_chunks_never_cross_a_heading(self):
        for max_words in (25, self.max_words, 100):
            for d in self.docs:
                chunks = self.chunkers.heading_aware(d, max_words)
                self.assertFalse(any(self.chunkers.crosses_heading(d, c) for c in chunks))
                self.assertTrue(all(len(c) <= max_words for c in chunks))
                self.assertEqual([c.start for c in chunks[1:]], [c.end for c in chunks[:-1]])  # contiguous
                self.assertEqual((chunks[0].start, chunks[-1].end), (0, len(d.words)))
        # the same documents DO get headings inside fixed-size chunks
        self.assertTrue(any(self.chunkers.crosses_heading(d, c)
                            for d in self.docs for c in self.chunkers.fixed_size(d, self.size)))

    def test_access_labels_flow_into_every_chunk(self):
        for strategy in self.viz.STRATEGIES:
            for c in self.chunkers.chunk_corpus(self.docs, strategy, self.size, self.overlap, self.max_words):
                doc = next(d for d in self.docs if d.doc_id == c.doc_id)
                self.assertEqual((c.meta["access"], c.meta["version"]), (doc.meta["access"], doc.meta["version"]))

    def test_stand_in_embedding(self):
        self.assertEqual(self.embed.ngrams("Refund"), ["<re", "ref", "efu", "fun", "und", "nd>"])
        model = self.embed.HashedNgramTfidf(["refund within 30 days", "carrier claim"])
        v = model.vector("refund within 30 days")
        self.assertAlmostEqual(self.embed.cosine(v, v), 1.0, places=9)
        self.assertEqual(v, model.vector("refund within 30 days"))                 # deterministic
        self.assertGreater(self.embed.cosine(v, model.vector("refunds within days")),
                           self.embed.cosine(v, model.vector("carrier claim")))

    def test_answer_intact_only_with_heading_aware_chunks(self):
        results = {s: self.viz.ask(self.docs, s, self.size, self.overlap, self.max_words)
                   for s in self.viz.STRATEGIES}
        self.assertTrue(results["heading"]["top1_intact"])
        self.assertFalse(results["fixed"]["top1_intact"])
        self.assertFalse(results["overlap"]["top1_intact"])
        full = results["heading"]["answer_len"]
        self.assertEqual(results["heading"]["top"][0]["answer_words"], full)
        for s in ("fixed", "overlap"):
            self.assertLess(results[s]["top"][0]["answer_words"], full)          # split across a boundary
            self.assertGreater(results[s]["top"][0]["answer_words"], 0)          # ...but the right region
        for r in results.values():                                               # filter before ranking
            self.assertTrue(all(t["chunk"].meta["access"] == "all-support" for t in r["top"]))
            self.assertGreater(r["filtered_out"], 0)

    def test_revision_reembeds_less_with_heading_aware_chunks(self):
        out = io.StringIO()
        diff = self.viz.step_revision(self.docs, self._args(), out)
        self.assertLess(diff["heading"]["to_embed"], diff["fixed"]["to_embed"])
        self.assertEqual((diff["heading"]["to_embed"], diff["heading"]["to_delete"]), (1, 1))
        self.assertTrue(all(c.meta["version"] == "4" for c in diff["heading"]["chunks"]))

    def test_atlasmart_estimate(self):
        e = self.viz.atlasmart_estimate()
        self.assertEqual((e["total_tokens"], e["stride"], e["per_doc"]), (12_000_000, 350, 6))
        self.assertAlmostEqual(e["stream_estimate"], 34_000, delta=500)

    def test_cli_runs_every_step(self):
        out = io.StringIO()
        self.assertEqual(self.viz.main([], out=out), 0)
        text = out.getvalue()
        self.assertEqual(text.count("answer intact in top-1: yes"), 1)
        self.assertEqual(text.count("answer intact in top-1: NO"), 2)
        self.assertIn("every document matches the formula: True", text)

    def _args(self):
        return SimpleNamespace(size=self.size, overlap=self.overlap, max_words=self.max_words, doc="refund-policy")


if __name__ == "__main__":
    unittest.main()
