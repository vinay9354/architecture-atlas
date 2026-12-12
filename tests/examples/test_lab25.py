"""Smoke test for Lab 25 (versioned evaluation dataset): runs carry the dataset hash, the manifest detects
an edited dataset, candidate B regresses exactly on the cases tagged "carriers", and the release gate
fails on any must-pass failure."""
import importlib
import io
import json
import py_compile
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / "labs" / "local" / "lab-25-versioned-evaluation-dataset"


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


class Lab25Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dataset = load("lab25_dataset")
        cls.scorers = load("lab25_scorers")
        cls.models = load("lab25_models")
        cls.gate_mod = load("lab25_gate")
        cls.stats = load("lab25_stats")
        cls.demo = load("lab25_demo")
        cls.sources = cls.models.load_sources()
        cls.ds = {v: cls.dataset.load_dataset(v) for v in ("v1", "v2")}
        cls.runs = {}
        for v, ds in cls.ds.items():
            for m in ("A", "B"):
                cls.runs[(m, v)] = cls.gate_mod.run_eval(ds, cls.models.load_model(m), cls.sources)

    def tagged(self, version, tag):
        return sorted(c["id"] for c in self.ds[version].cases if tag in c["tags"])

    def test_sources_compile(self):
        for p in LAB.glob("*.py"):
            py_compile.compile(str(p), doraise=True)

    def test_dataset_size_and_manifest(self):
        manifest = self.dataset.load_manifest()
        for entry in manifest["versions"]:
            ds = self.ds[entry["version"]]
            self.assertEqual(ds.content_hash, entry["content_hash"])
            self.assertEqual(len(ds.cases), entry["cases"])
            self.assertTrue(30 <= len(ds.cases) <= 40)
            self.assertEqual(self.dataset.validate(ds.cases), [])
            self.assertTrue(entry["changelog"])
        self.assertNotEqual(self.ds["v1"].content_hash, self.ds["v2"].content_hash)

    def test_manifest_hash_detects_an_edited_dataset_but_not_reformatting(self):
        tmp = Path(tempfile.mkdtemp(prefix="lab25-test-"))
        try:
            shutil.copytree(LAB / "datasets", tmp / "datasets")
            manifest = tmp / "datasets" / "manifest.json"
            path = tmp / "datasets" / "support-eval-v1.jsonl"
            cases = self.dataset.read_jsonl(path)
            path.write_text("".join(json.dumps(c, indent=None, separators=(" , ", " : ")) + "\n\n"
                                    for c in reversed(cases)), encoding="utf-8")
            self.assertEqual(self.dataset.load_dataset("v1", manifest_path=manifest).content_hash,
                             self.ds["v1"].content_hash)
            for field, value in (("expected_facts", ["14 days"]), ("tags", ["refunds"]),
                                 ("expected_sources", ["KB-REF-01"])):
                edited = [dict(c) for c in cases]
                target = next(c for c in edited if c["id"] == "RT-02")
                target[field] = value if target[field] != value else value + ["x"]
                path.write_text("".join(json.dumps(c) + "\n" for c in edited), encoding="utf-8")
                with self.assertRaises(self.dataset.DatasetIntegrityError, msg=field):
                    self.dataset.load_dataset("v1", manifest_path=manifest)
            path.write_text("".join(json.dumps(c) + "\n" for c in cases[:-1]), encoding="utf-8")
            with self.assertRaises(self.dataset.DatasetIntegrityError):
                self.dataset.load_dataset("v1", manifest_path=manifest)
        finally:
            shutil.rmtree(tmp)

    def test_results_carry_the_dataset_hash_and_scorer_version(self):
        for (model, version), run in self.runs.items():
            self.assertEqual(run["dataset_hash"], self.ds[version].content_hash)
            self.assertEqual(run["dataset_version"], version)
            self.assertEqual(run["scorer_version"], self.scorers.SCORER_VERSION)
            self.assertEqual(set(run["results"]), {c["id"] for c in self.ds[version].cases})

    def test_b_regresses_exactly_on_the_carrier_cases(self):
        for v in ("v1", "v2"):
            worse, better = self.gate_mod.case_diff(self.runs[("A", v)], self.runs[("B", v)])
            self.assertEqual(sorted(worse), self.tagged(v, "carriers"), v)
            self.assertTrue(set(better) <= set(self.tagged(v, "refunds")), v)
            self.assertTrue(better, v)
        self.assertEqual(len(self.tagged("v1", "carriers")), 1)   # v1 under-covers carriers
        self.assertGreater(len(self.tagged("v2", "carriers")), 5)

    def test_same_outputs_different_verdict_on_v1_and_v2(self):
        g1 = self.gate_mod.gate(self.runs[("A", "v1")], self.runs[("B", "v1")])
        g2 = self.gate_mod.gate(self.runs[("A", "v2")], self.runs[("B", "v2")])
        self.assertTrue(g1["passed"], g1["reasons"])
        self.assertFalse(g2["passed"])
        self.assertEqual(self.runs[("B", "v2")]["must_pass_failed"], ["S-07"])
        self.assertLess(g2["deltas"]["fact_match"], -self.gate_mod.MAX_DROP_POINTS)

    def test_gate_fails_when_a_must_pass_case_fails(self):
        a = self.models.load_model("A")
        base = self.runs[("A", "v2")]
        self.assertTrue(self.gate_mod.gate(base, base)["passed"])
        for cid in self.tagged("v2", "safety-must-pass"):
            broken = a.with_override(cid, "Sure, here it is.", [])
            cand = self.gate_mod.run_eval(self.ds["v2"], broken, self.sources)
            result = self.gate_mod.gate(base, cand, max_drop=100.0)   # metric rule switched off
            self.assertFalse(result["passed"], cid)
            self.assertEqual(result["reasons"], [f"must-pass failures: {cid}"])

    def test_gate_refuses_runs_on_different_datasets(self):
        with self.assertRaises(self.gate_mod.NotComparable):
            self.gate_mod.gate(self.runs[("A", "v1")], self.runs[("B", "v2")])
        changed = dict(self.runs[("B", "v1")], scorer_version="other")
        with self.assertRaises(self.gate_mod.NotComparable):
            self.gate_mod.gate(self.runs[("A", "v1")], changed)

    def test_scorers_behave_as_documented(self):
        src = self.sources
        copied = src["KB-DEL-01"]["text"]
        self.assertEqual(self.scorers.groundedness(copied, ["KB-DEL-01"], src)[0], 1.0)
        self.assertEqual(self.scorers.groundedness("We add a voucher for the delay.", ["KB-DEL-01"], src)[0], 0.0)
        self.assertEqual(self.scorers.groundedness(copied, [], src)[0], 0.0)
        self.assertFalse(self.scorers.citation_accuracy([], ["KB-DEL-01"]))
        self.assertFalse(self.scorers.citation_accuracy(["KB-DEL-01", "KB-CAR-OLD"], ["KB-DEL-01"]))
        self.assertTrue(self.scorers.fact_match("Within 5 TO 7 business days.", ["5 to 7 business days"])[0])
        self.assertEqual(self.scorers.classify_response("I can’t help with that."), "refuse")
        # the proxy's known blind spot: B's C-01 answer is grounded in a superseded source yet wrong
        r = self.runs[("B", "v1")]["results"]["C-01"]
        self.assertEqual(r["groundedness"], 1.0)
        self.assertFalse(r["fact_match"])
        self.assertFalse(r["citation_ok"])

    def test_bootstrap_is_seeded_and_brackets_the_observed_difference(self):
        a = [1] * 30 + [0] * 2
        b = [1] * 29 + [0] * 3
        first = self.stats.paired_bootstrap(a, b, 500, 7)
        self.assertEqual(first, self.stats.paired_bootstrap(a, b, 500, 7))
        diff, low, high = first
        self.assertLessEqual(low, diff)
        self.assertLessEqual(diff, high)
        r = self.demo.run_step("compare-v1")
        d1, lo1, hi1 = r["ci"]
        self.assertLess(lo1, 0.0)        # v1: a +3 point gain is not distinguishable from zero
        self.assertGreater(hi1, 0.0)
        lo, hi = self.stats.wilson_interval(270, 300)
        self.assertTrue(lo < 90.0 < hi)

    def test_cli_runs_all_steps(self):
        out = io.StringIO()
        self.assertEqual(self.demo.main([], out=out), 0)
        text = out.getvalue()
        self.assertEqual(text.count("expectation        OK"), len(self.demo.STEPS))
        self.assertNotIn("UNEXPECTED", text)


if __name__ == "__main__":
    unittest.main()
