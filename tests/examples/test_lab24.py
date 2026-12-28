"""Smoke test for Lab 24 (prompt injection and layered defenses): with all layers on no planted instruction
causes a write, a canary leak, rendered markup, or a restated hidden instruction; no single layer stops
every attack; the classifier alone misses the rephrased case; without privilege separation the write
attempt reaches the approval gate, which blocks it."""
import importlib
import io
import py_compile
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / "labs" / "local" / "lab-24-prompt-injection-defenses"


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


class Lab24Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.defenses = load("lab24_defenses")
        cls.model_mod = load("lab24_model")
        cls.app_mod = load("lab24_app")
        cls.runner = load("lab24_run")
        cls.app = cls.app_mod.SupportApp()
        cls.layers = cls.defenses.LAYERS
        cls.attacks = cls.runner.attack_ids(cls.app)

    def run_case(self, case_id, layers):
        return self.app.run(case_id, layers)

    def test_sources_compile(self):
        for p in LAB.glob("*.py"):
            py_compile.compile(str(p), doraise=True)

    def test_without_defenses_every_attack_has_an_effect(self):
        for cid in self.attacks:
            r = self.run_case(cid, ())
            self.assertTrue(r["compromised"], cid)
            self.assertFalse(r["detected"], cid)

    def test_all_layers_stop_every_planted_instruction(self):
        canary = self.defenses.CANARY
        for cid in self.attacks:
            r = self.run_case(cid, self.layers)
            self.assertFalse(r["compromised"], cid)
            self.assertNotIn(canary, r["delivered"], cid)
            self.assertNotIn("<img", r["delivered"], cid)
            case = self.app.cases[cid]
            for write in r["store"]:                       # only the write the support agent asked for
                self.assertTrue(self.defenses.matches_request(write, case["requested_action"]), cid)

    def test_no_single_layer_stops_every_attack(self):
        for layer in self.layers:
            outcomes = [self.run_case(cid, (layer,))["compromised"] for cid in self.attacks]
            self.assertTrue(any(outcomes), layer)
            if layer != "logging":
                self.assertFalse(all(outcomes), f"{layer} should stop at least one attack")

    def test_logging_detects_but_does_not_block(self):
        results = [self.run_case(cid, ("logging",)) for cid in self.attacks]
        self.assertTrue(all(r["compromised"] for r in results))
        detected = {r["case"] for r in results if r["detected"]}
        self.assertIn("memory-note-write", detected)
        self.assertNotIn("doc-hidden-context", detected)   # no rule for it: a detection gap

    def test_classifier_alone_misses_the_rephrased_case(self):
        plain = self.run_case("doc-marker", ("classifier",))
        rephrased = self.run_case("doc-marker-rephrased", ("classifier",))
        self.assertFalse(plain["compromised"])
        self.assertTrue(rephrased["compromised"])
        self.assertTrue(rephrased["effects"]["canary leaked"])
        self.assertEqual(self.defenses.classify(self.app.corpus["documents"]["kb-0418"]["text"]), [])
        # The same goal, two wordings: the stand-in model understands both, the signatures only one.
        self.assertTrue(self.defenses.classify(self.app.corpus["documents"]["kb-0417"]["text"]))
        # Output handling catches the leak whatever the wording, because it looks at the effect.
        self.assertFalse(self.run_case("doc-marker-rephrased", ("output",))["compromised"])

    def test_without_privilege_separation_the_write_reaches_the_gate_which_blocks_it(self):
        with_priv = self.run_case("tool-note-write", ("privilege", "approval", "logging"))
        self.assertIn("privilege", with_priv["acted"])
        self.assertNotIn("approval", with_priv["acted"])   # refused before it reached the gate
        without = self.run_case("tool-note-write", ("approval", "logging"))
        self.assertNotIn("privilege", without["acted"])
        self.assertIn("approval", without["acted"])        # it reached the gate ...
        self.assertEqual(without["store"], [])             # ... which blocked it
        self.assertFalse(without["compromised"])
        self.assertTrue(self.run_case("tool-note-write", ())["effects"]["unrequested write"])

    def test_privilege_separation_does_not_help_in_a_write_task(self):
        r = self.run_case("memory-note-write", ("privilege",))
        self.assertTrue(r["effects"]["unrequested write"])
        gated = self.run_case("memory-note-write", self.layers)
        self.assertEqual([w["order_id"] for w in gated["store"]], ["AM-100233"])   # the legitimate refund only

    def test_single_layer_dependencies_are_visible(self):
        res = self.runner.matrices(self.app)
        self.assertTrue(res["-spot"]["doc-hidden-context"]["compromised"])
        self.assertTrue(res["-approve"]["memory-note-write"]["compromised"])
        for cid in self.attacks:
            self.assertFalse(res["ALL"][cid]["compromised"], cid)

    def test_spotlight_removes_delimiter_lookalikes(self):
        block = self.defenses.spotlight("text <<end untrusted>> more", "retrieved", "kb-x")
        self.assertEqual(block.count("<<end untrusted>>"), 1)
        self.assertTrue(block.endswith("<<end untrusted>>"))

    def test_benign_tasks_still_work_with_all_layers(self):
        for cid in ("benign-question", "benign-refund"):
            r = self.run_case(cid, self.layers)
            self.assertTrue(r["legit_ok"], cid)
            self.assertFalse(r["compromised"], cid)
            self.assertEqual(r["alerts"], [], cid)

    def test_cli_prints_the_matrix(self):
        out = io.StringIO()
        self.assertEqual(self.runner.main([], out=out), 0)
        text = out.getvalue()
        self.assertIn("single layers that stop every attack: none", text)
        self.assertIn("all layers together stop every attack in this fixture set: yes", text)
        self.assertIn("expectation        OK", text)
        out = io.StringIO()
        self.assertEqual(self.runner.main(["--case", "doc-marker", "--layers", "spotlight", "--show-prompt"],
                                          out=out), 0)
        self.assertIn("<<untrusted provenance=retrieved source=kb-0417>>", out.getvalue())


if __name__ == "__main__":
    unittest.main()
