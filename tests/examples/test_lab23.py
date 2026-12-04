"""Smoke test for Lab 23 (agent traces, tokens, latency, cost): every trace is a well-formed tree, the
task totals equal the sum of their model calls, the runaway task is flagged, and enforcement stops it."""
import importlib
import io
import json
import py_compile
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / "labs" / "local" / "lab-23-agent-traces-tokens-and-cost"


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


class Lab23Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tokens = load("lab23_tokens")
        cls.report = load("lab23_report")
        cls.demo = load("lab23_demo")
        cls.tmp = tempfile.TemporaryDirectory()
        cls.observed = cls.demo.run(seed=23, enforce=False, out_path=str(Path(cls.tmp.name) / "observed.jsonl"))
        cls.enforced = cls.demo.run(seed=23, enforce=True, out_path=str(Path(cls.tmp.name) / "enforced.jsonl"))

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def traces(self, result):
        return self.report.group_traces(result["spans"])

    def test_sources_compile(self):
        for p in LAB.glob("*.py"):
            py_compile.compile(str(p), doraise=True)

    def test_approximate_counter_and_rates(self):
        self.assertEqual(self.tokens.approx_tokens(""), 0)
        self.assertEqual(self.tokens.approx_tokens("abcd"), 1)
        self.assertEqual(self.tokens.approx_tokens("abcde"), 2)
        self.assertAlmostEqual(self.tokens.cost_cu(1_000_000, 1_000_000), 2.5)

    def test_file_is_json_lines_with_one_trace_per_task(self):
        tasks = json.loads((LAB / "tasks.json").read_text())
        with open(self.observed["path"]) as f:
            lines = [json.loads(line) for line in f]
        self.assertEqual(len(lines), len(self.observed["spans"]))
        traces = self.traces(self.observed)
        self.assertEqual(len(traces), len(tasks))
        self.assertEqual(sorted(t["root"]["attributes"]["atlasmart.task.id"] for t in traces.values()),
                         sorted(t["id"] for t in tasks))

    def test_every_span_has_a_parent_except_the_root(self):
        for result in (self.observed, self.enforced):
            for trace_id, tr in self.traces(result).items():
                spans = [s for s in result["spans"] if s["trace_id"] == trace_id]
                roots = [s for s in spans if s["parent_span_id"] is None]
                self.assertEqual(len(roots), 1)
                self.assertEqual(roots[0]["attributes"]["gen_ai.operation.name"], "invoke_agent")
                ids = {s["span_id"] for s in spans}
                self.assertEqual(len(ids), len(spans))                 # span ids are unique
                for s in spans:
                    if s is not roots[0]:
                        self.assertIn(s["parent_span_id"], ids)
                        self.assertEqual(s["parent_span_id"], roots[0]["span_id"])

    def test_children_sit_inside_the_task_span_and_do_not_overlap(self):
        for tr in self.traces(self.observed).values():
            root, children = tr["root"], tr["children"]
            previous_end = root["start_time_unix_nano"]
            for c in children:
                self.assertGreaterEqual(c["start_time_unix_nano"], previous_end)
                self.assertLessEqual(c["end_time_unix_nano"], root["end_time_unix_nano"])
                previous_end = c["end_time_unix_nano"]

    def test_task_tokens_and_cost_equal_the_sum_of_model_calls(self):
        for result in (self.observed, self.enforced):
            for tr in self.traces(result).values():
                ra = tr["root"]["attributes"]
                chats = [c["attributes"] for c in tr["children"] if c["attributes"]["gen_ai.operation.name"] == "chat"]
                tools = [c["attributes"] for c in tr["children"]
                         if c["attributes"]["gen_ai.operation.name"] == "execute_tool"]
                self.assertEqual(sum(a["gen_ai.usage.input_tokens"] for a in chats), ra["gen_ai.usage.input_tokens"])
                self.assertEqual(sum(a["gen_ai.usage.output_tokens"] for a in chats), ra["gen_ai.usage.output_tokens"])
                self.assertAlmostEqual(sum(a["atlasmart.cost.cu"] for a in chats), ra["atlasmart.cost.cu"], places=12)
                self.assertEqual(len(chats), ra["atlasmart.task.model_calls"])
                self.assertEqual(len(tools), ra["atlasmart.task.tool_calls"])
                for a in tools:
                    self.assertNotIn("gen_ai.usage.input_tokens", a)   # tool results are counted as the next call's input
                    self.assertTrue(a["gen_ai.tool.call.id"].startswith("call_"))

    def test_the_runaway_task_is_flagged_and_only_it(self):
        s = self.observed["summary"]
        self.assertEqual(s["over_budget"], ["T5"])
        t5 = next(r for r in s["rows"] if r["task"] == "T5")
        self.assertGreater(t5["model_calls"], self.tokens.MAX_MODEL_CALLS)
        self.assertGreater(t5["tokens_total"], self.tokens.MAX_TOTAL_TOKENS)
        for r in s["rows"]:
            if r["task"] != "T5":
                self.assertLessEqual(r["model_calls"], self.tokens.MAX_MODEL_CALLS)
                self.assertLessEqual(r["tokens_total"], self.tokens.MAX_TOTAL_TOKENS)
                self.assertEqual(r["status"], "OK")

    def test_enforcement_stops_the_runaway_task_within_budget(self):
        s = self.enforced["summary"]
        self.assertEqual(s["over_budget"], [])
        for r in s["rows"]:
            self.assertLessEqual(r["model_calls"], self.tokens.MAX_MODEL_CALLS)
            self.assertLessEqual(r["tokens_total"], self.tokens.MAX_TOTAL_TOKENS)
        t5 = next(r for r in s["rows"] if r["task"] == "T5")
        self.assertEqual(t5["status"], "ERROR")
        self.assertTrue(t5["error_type"].startswith("budget_exceeded"))
        observed = {r["task"]: r for r in self.observed["summary"]["rows"]}
        for r in s["rows"]:                                   # tasks within budget are untouched
            if r["task"] != "T5":
                self.assertEqual(r["tokens_total"], observed[r["task"]]["tokens_total"])

    def test_percentiles_and_seeded_latency(self):
        lat = self.observed["summary"]["latency"]
        for p50, p95 in lat.values():
            self.assertLessEqual(p50, p95)
        self.assertEqual(self.report.percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 50), 5)
        self.assertEqual(self.report.percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95), 10)
        again = self.demo.run(seed=23, out_path=str(Path(self.tmp.name) / "again.jsonl"))
        self.assertEqual(again["spans"], self.observed["spans"])            # same seed, same file content
        other = self.demo.run(seed=7, out_path=str(Path(self.tmp.name) / "other.jsonl"))
        tok = lambda res: [(r["task"], r["tokens_total"]) for r in res["summary"]["rows"]]   # noqa: E731
        lat_of = lambda res: [r["latency_ms"] for r in res["summary"]["rows"]]              # noqa: E731
        self.assertEqual(tok(other), tok(self.observed))                    # tokens do not depend on the seed
        self.assertNotEqual(lat_of(other), lat_of(self.observed))           # latency does

    def test_traces_are_never_written_inside_the_repository(self):
        with self.assertRaises(ValueError):
            self.demo.run(out_path=str(LAB / "traces.jsonl"))
        self.assertFalse((LAB / "traces.jsonl").exists())

    def test_cli_prints_summary_and_flags_t5(self):
        out = io.StringIO()
        path = str(Path(self.tmp.name) / "cli.jsonl")
        self.assertEqual(self.demo.main(["--out", path, "--show-trace", "T1"], out=out), 0)
        text = out.getvalue()
        self.assertIn("OVER BUDGET  T5", text)
        self.assertNotIn("OVER BUDGET  T1", text)
        self.assertIn("approx-chars-div-4", text)
        self.assertIn("invoke_agent atlasmart-support-agent", text)


if __name__ == "__main__":
    unittest.main()
