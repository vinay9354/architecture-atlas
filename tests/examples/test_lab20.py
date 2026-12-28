"""Smoke test for Lab 20 (citations and access filters): no restricted chunk or citation ever reaches a user
who may not read it once filtering is done right, and the unfiltered run really does leak."""
import importlib
import io
import py_compile
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / "labs" / "local" / "lab-20-citations-and-access-filters"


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


class Lab20Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.corpus = load("lab20_corpus")
        cls.retriever = load("lab20_retriever")
        cls.answer = load("lab20_answer")
        cls.demo = load("lab20_demo")
        cls.results = {name: cls.demo.run_experiment(name) for name in cls.demo.EXPERIMENTS}

    def assertNothingRestricted(self, r):
        self.assertEqual(r["restricted_retrieved"], [], r["user"])
        self.assertEqual(r["restricted_cited"], [], r["user"])
        self.assertEqual(r["restricted_text"], [], r["user"])

    def test_sources_compile(self):
        for p in LAB.glob("*.py"):
            py_compile.compile(str(p), doraise=True)

    def test_corpus_labels_and_users(self):
        docs = self.corpus.load_documents()
        labels = {d.label for d in docs}
        self.assertIn("supervisors", labels)
        self.assertIn("all-support", labels)
        self.assertTrue(any(label.startswith("team-") for label in labels))
        users = self.corpus.load_users()
        self.assertNotIn("supervisors", users["ana"]["groups"])
        self.assertIn("supervisors", users["sam"]["groups"])
        for d in docs:
            for c in d.chunks():
                self.assertRegex(c.chunk_id, r"^[a-z0-9-]+#\d+$")

    def test_a_no_filter_demonstrates_the_leak(self):
        r = self.results["no-filter"]
        self.assertTrue(r["ok"])
        leak = r["ana_Q1"]
        self.assertIn("refund-exceptions#0", leak["restricted_retrieved"])
        self.assertIn("refund-exceptions#0", leak["restricted_cited"])
        self.assertTrue(leak["restricted_text"])

    def test_b_post_filter_has_no_leak_but_recall_collapses(self):
        r = self.results["post-filter"]
        self.assertTrue(r["ok"])
        post = r["rows"]["post-filter, fetch 3"]
        pre = r["rows"]["pre-filter"]
        for row in r["rows"].values():
            self.assertNothingRestricted(row)
        self.assertTrue(r["collapsed"])
        self.assertLess(post["recall"], pre["recall"])
        self.assertEqual(pre["recall"], 1.0)
        self.assertEqual(post["hits"], [])

    def test_c_pre_filter_is_correct_and_complete_for_everyone(self):
        r = self.results["pre-filter"]
        self.assertTrue(r["ok"])
        self.assertEqual(r["leaks"], 0)
        self.assertEqual(len(r["results"]), 9)
        for row in r["results"]:
            self.assertNothingRestricted(row)
            self.assertIn(row["recall"], (None, 1.0))
            self.assertEqual(row["rejections"], [])        # every citation in the extractive answer is valid
        sam_q1 = next(x for x in r["results"] if x["user"] == "sam" and x["qid"] == "Q1")
        self.assertIn("refund-exceptions#0", sam_q1["retrieved"])  # filtering must not hide what sam may read

    def test_d_citation_validation_rejects_forged_citations(self):
        r = self.results["citations"]
        self.assertTrue(r["ok"])
        self.assertEqual(r["honest_rejections"], [])
        self.assertEqual(r["leaked"], [])
        self.assertEqual(r["accepted"], ["ticket-summary-4471#0"])
        rejected = {cid: reason for cid, reason, _ in r["rejections"]}
        self.assertEqual(rejected["refund-exceptions#1"], "not retrieved for this request")
        self.assertEqual(rejected["ticket-summary-4471#1"], "no such chunk")
        for marker in ("150 EUR", "RX-GOODWILL", "goodwill"):
            self.assertNotIn(marker, r["delivered"])

    def test_validator_checks_authorization_even_for_retrieved_chunks(self):
        docs = self.corpus.load_documents()
        store = self.corpus.DocumentStore(docs)
        text = store.chunk("refund-exceptions#0").text
        answer = f"{text} [refund-exceptions#0]"
        delivered, accepted, rejections = self.answer.validate(
            answer, {"refund-exceptions#0"}, ["all-support"], store)
        self.assertEqual(accepted, [])
        self.assertEqual(rejections[0][1], "user may not read it")
        self.assertEqual(delivered, self.answer.NO_ANSWER)

    def test_e_stale_label_is_caught_at_query_time(self):
        r = self.results["stale-label"]
        self.assertTrue(r["ok"])
        self.assertTrue(r["stale_pre"]["restricted_retrieved"])   # the index alone leaks
        self.assertNothingRestricted(r["checked"])
        self.assertTrue(all(s[3].startswith("dropped") for s in r["checked"]["stale"]))
        self.assertNothingRestricted(r["after_ana"])
        self.assertEqual(r["after_sam"]["recall"], 1.0)

    def test_cli_runs_all_experiments(self):
        out = io.StringIO()
        self.assertEqual(self.demo.main([], out=out), 0)
        text = out.getvalue()
        self.assertEqual(text.count("expectation        OK"), 5)
        self.assertNotIn("UNEXPECTED", text)


if __name__ == "__main__":
    unittest.main()
