"""Smoke test for Lab 18 (keyword, vector, and hybrid retrieval): BM25, a character n-gram stand-in for
an embedding model, reciprocal rank fusion, and retrieval metrics."""
import importlib
import io
import math
import py_compile
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / "labs" / "local" / "lab-18-keyword-vector-and-hybrid-retrieval"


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


class Lab18Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = load("lab18_data")
        cls.ret = load("lab18_retrievers")
        cls.met = load("lab18_metrics")
        cls.cmp = load("lab18_compare")
        cls.docs = cls.data.load_corpus()
        cls.queries = cls.data.load_queries()
        cls.retrievers = cls.cmp.build(cls.docs)
        cls.per_query, cls.summary = cls.cmp.evaluate(cls.retrievers, cls.queries)

    def test_sources_compile(self):
        for p in LAB.glob("*.py"):
            py_compile.compile(str(p), doraise=True)

    def test_dataset_is_consistent(self):
        ids = {d["id"] for d in self.docs}
        self.assertEqual(len(self.docs), 30)
        self.assertEqual(len(self.queries), 20)
        self.assertEqual({q["type"] for q in self.queries}, set(self.cmp.TYPES))
        for q in self.queries:
            self.assertTrue(q["relevant"] and q["relevant"] <= ids, q["id"])

    def test_bm25_saturates_term_frequency_and_normalizes_length(self):
        docs = [{"id": "one", "text": "refund"}, {"id": "two", "text": "refund refund"},
                {"id": "long", "text": "refund parcel parcel parcel parcel parcel"},
                {"id": "other", "text": "locker code"}]
        bm25 = self.ret.BM25(docs)
        one, two, long_ = (bm25.score("refund", i) for i in range(3))
        self.assertGreater(two, one)
        self.assertLess(two, 2 * one)                 # the second mention adds less than the first
        self.assertLess(long_, one)                   # same tf, longer document, lower score
        flat = self.ret.BM25(docs, b=0.0)
        self.assertAlmostEqual(flat.score("refund", 0), flat.score("refund", 2))   # b = 0: no length effect

    def test_vector_stand_in_helps_typos_not_synonyms(self):
        index = self.ret.CharNgramIndex([{"id": "a", "text": "refund"}, {"id": "b", "text": "broken"}])

        def cos(x, y):
            vx, vy = index.embed(x), index.embed(y)
            return sum(w * vy.get(h, 0.0) for h, w in vx.items())

        self.assertGreater(cos("refnd", "refund"), 0.2)        # typo still overlaps
        self.assertGreater(cos("refunded", "refund"), 0.2)     # word form overlaps
        self.assertEqual(cos("smashed", "broken"), 0.0)        # a synonym shares no n-grams

    def test_rrf_uses_ranks_not_scores(self):
        fused = dict(self.ret.rrf([[("a", 99.0), ("b", 1.0)], [("b", 0.9), ("c", 0.8)]], k=60))
        self.assertAlmostEqual(fused["b"], 1 / 62 + 1 / 61)
        self.assertAlmostEqual(fused["a"], 1 / 61)
        self.assertGreater(fused["b"], fused["a"])            # found by both beats first in one

    def test_metrics_match_the_topic_page_example(self):
        ranked = ["s18", "s28", "s02", "s04", "s13"]
        relevant = {"s02", "s18"}
        self.assertEqual(self.met.recall_at_k(ranked, relevant, 5), 1.0)
        self.assertEqual(self.met.precision_at_k(ranked, relevant, 5), 0.4)
        self.assertEqual(self.met.reciprocal_rank(ranked, relevant), 1.0)
        ndcg = self.met.ndcg_at_k(ranked, {"s02": 2, "s18": 1}, 5)
        self.assertAlmostEqual(ndcg, 2.0 / (2 + 1 / math.log2(3)), places=6)

    def test_hybrid_recall_at_5_is_at_least_each_single_method(self):
        overall = {m: self.summary[m]["all"]["recall"] for m in self.cmp.METHODS}
        self.assertGreaterEqual(overall["hybrid"], overall["bm25"])
        self.assertGreaterEqual(overall["hybrid"], overall["vector"])

    def test_bm25_wins_on_exact_code_queries(self):
        bm25, vector = self.summary["bm25"]["exact"], self.summary["vector"]["exact"]
        self.assertGreaterEqual(bm25["recall"], vector["recall"])
        self.assertGreater(bm25["mrr"], vector["mrr"])

    def test_vector_stand_in_wins_on_typos(self):
        self.assertGreater(self.summary["vector"]["typo"]["recall"], self.summary["bm25"]["typo"]["recall"])

    def test_cli_report(self):
        out = io.StringIO()
        self.assertEqual(self.cmp.main([], out=out), 0)
        text = out.getvalue()
        self.assertIn("recall@5 by query type", text)
        self.assertIn("MRR@10 by query type", text)
        out = io.StringIO()
        self.assertEqual(self.cmp.main(["--explain", "q01"], out=out), 0)
        self.assertIn("s07", out.getvalue())


if __name__ == "__main__":
    unittest.main()
