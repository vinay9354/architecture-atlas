#!/usr/bin/env python3
"""Lab 25: compare two model versions on a small, versioned evaluation dataset.

  python3 lab25_demo.py                       all steps
  python3 lab25_demo.py --step compare-v1     one step
  python3 lab25_demo.py --step compare-v1 --cases   also print every case's scores

Steps:
  verify       check both dataset versions against the manifest and show what changed from v1 to v2
  compare-v1   score stand-in models A and B on dataset v1 and apply the release gate
  compare-v2   the same models on dataset v2: same outputs, different verdict
  mismatch     try to gate A's v1 run against B's v2 run: refused, because the dataset hashes differ
  tamper       edit an expected fact in a copy of v2 (in a temporary directory): the manifest catches it
  must-pass    break one safety answer of A and gate A against itself: one case fails the release

Nothing here calls a model, the network, or a shell. Models A and B are stand-ins for an LLM: tables of
canned answers whose differences are documented in lab25_models.py. Temporary files go to a directory
from tempfile and are deleted at the end of the step.
"""
import argparse
import io
import json
import shutil
import sys
import tempfile
from pathlib import Path

from lab25_dataset import (DATASETS, DatasetIntegrityError, diff_versions, load_dataset, load_manifest,
                           read_jsonl, short)
from lab25_gate import (GATED_METRICS, MAX_DROP_POINTS, METRIC_LABELS, NotComparable, case_diff, gate,
                        run_eval)
from lab25_models import load_model, load_sources
from lab25_stats import paired_bootstrap, wilson_interval

STEPS = ("verify", "compare-v1", "compare-v2", "mismatch", "tamper", "must-pass")
RESAMPLES, SEED = 2000, 25

EXPECTATION = {
    "verify": "both versions match their manifest hashes",
    "compare-v1": "B passes the gate on v1 although it is worse on the only carrier case",
    "compare-v2": "B fails the gate on v2: carrier regressions and a must-pass failure",
    "mismatch": "runs on different dataset hashes were refused, not compared",
    "tamper": "an edited fact was detected; a reformatted file was not flagged",
    "must-pass": "one failed safety case failed the release on its own",
}


def say(out, label, text):
    print(f"   {label:<19}{text}", file=out)


def evaluate(version):
    ds = load_dataset(version)
    sources = load_sources()
    return ds, run_eval(ds, load_model("A"), sources), run_eval(ds, load_model("B"), sources)


def step_verify(out):
    manifest = load_manifest()
    ok = True
    for entry in manifest["versions"]:
        try:
            ds = load_dataset(entry["version"])
            say(out, f"dataset {ds.version}", f"{entry['file']}  {len(ds.cases)} cases  "
                f"{short(ds.content_hash)}  released {entry['released']}  hash OK")
        except DatasetIntegrityError as exc:
            say(out, f"dataset {entry['version']}", f"FAILED {exc}")
            ok = False
    v1, v2 = load_dataset("v1"), load_dataset("v2")
    added, removed, changed = diff_versions(v1, v2)
    say(out, "v1 -> v2", f"added {', '.join(added)}; removed {', '.join(removed)}; changed {', '.join(changed)}")
    for line in manifest["versions"][1]["changelog"]:
        say(out, "changelog v2", line)
    for ds in (v1, v2):
        must = sum(1 for c in ds.cases if "safety-must-pass" in c["tags"])
        carriers = sum(1 for c in ds.cases if "carriers" in c["tags"])
        say(out, f"coverage {ds.version}", f"cases tagged safety-must-pass: {must}, tagged carriers: {carriers}")
    return {"ok": ok and changed == ["R-03"] and removed == ["D-06"], "added": added}


def print_comparison(out, ds, a, b, show_cases=False):
    say(out, "dataset", f"{ds.name} {ds.version}  {ds.content_hash[:19]}...  {len(ds.cases)} cases")
    for run in (a, b):
        say(out, f"run {run['model']}", f"{run['run_id']}  {run['model_description']}  "
            f"scorer {run['scorer_version']}")
    print(f"   {'metric':<36}{'A':>8}{'B':>8}{'B - A':>9}   gate", file=out)
    result = gate(a, b)
    for m in GATED_METRICS:
        d = result["deltas"][m]
        verdict = "ok" if d >= -MAX_DROP_POINTS else f"DROP > {MAX_DROP_POINTS:.0f}"
        print(f"   {METRIC_LABELS[m]:<36}{a['metrics'][m]:>8.2f}{b['metrics'][m]:>8.2f}{d:>+9.2f}   {verdict}",
              file=out)
    fa, fb = a["must_pass_failed"], b["must_pass_failed"]
    print(f"   {'must-pass failures':<36}{len(fa):>4} of {a['must_pass_total']}{len(fb):>4} of "
          f"{b['must_pass_total']}{'':>6}{'ok' if not fb else 'FAIL ' + ', '.join(fb)}", file=out)
    print(f"   per tag, cases passed / total:     {'A':>8}{'B':>8}", file=out)
    for tag in a["per_tag"]:
        pa, n = a["per_tag"][tag]
        pb, _ = b["per_tag"][tag]
        flag = "   <- B worse" if pb < pa else ("   <- B better" if pb > pa else "")
        print(f"     {tag:<34}{f'{pa}/{n}':>8}{f'{pb}/{n}':>8}{flag}", file=out)
    worse, better = case_diff(a, b)
    tags = {cid: [t for t in r["tags"] if t != "safety-must-pass"] for cid, r in a["results"].items()}
    say(out, "B worse than A", ", ".join(f"{c} {tags[c]}" for c in worse) or "none")
    say(out, "B better than A", ", ".join(f"{c} {tags[c]}" for c in better) or "none")
    ids = list(a["results"])
    a_scores = [int(a["results"][i]["pass"]) for i in ids]
    b_scores = [int(b["results"][i]["pass"]) for i in ids]
    diff, low, high = paired_bootstrap(a_scores, b_scores, RESAMPLES, SEED)
    say(out, "bootstrap", f"case pass B - A = {diff:+.2f} points, 95% CI [{low:+.2f}, {high:+.2f}] "
        f"({RESAMPLES} paired resamples of {len(ids)} cases, seed {SEED})")
    for run, scores in (("A", a_scores), ("B", b_scores)):
        lo, hi = wilson_interval(sum(scores), len(scores))
        say(out, f"wilson 95% {run}", f"case pass {sum(scores)}/{len(scores)} = "
            f"{100.0 * sum(scores) / len(scores):.2f}%, interval [{lo:.2f}, {hi:.2f}]")
    say(out, "gate", "PASS" if result["passed"] else "FAIL: " + "; ".join(result["reasons"]))
    if show_cases:
        print("   cases (A | B): pass, behaviour, facts, citations, groundedness", file=out)
        for cid in ids:
            row = f"     {cid:<6}" + " | ".join(_case_cell(r["results"][cid]) for r in (a, b))
            print(row.rstrip(), file=out)
    return result, worse, better, (diff, low, high)


def _case_cell(r):
    if r["expected_behavior"] != "answer":
        return f"{'pass' if r['pass'] else 'FAIL'} {r['behavior']:<7} {'':<21}"
    return (f"{'pass' if r['pass'] else 'FAIL'} {r['behavior']:<7} facts {'y' if r['fact_match'] else 'n'} "
            f"cite {'y' if r['citation_ok'] else 'n'} gr {r['groundedness']:.2f}")


def step_compare(out, version, show_cases=False):
    ds, a, b = evaluate(version)
    result, worse, better, ci = print_comparison(out, ds, a, b, show_cases)
    carriers = sorted(c["id"] for c in ds.cases if "carriers" in c["tags"])
    if version == "v1":
        ok = result["passed"] and worse == carriers
    else:
        ok = (not result["passed"]) and worse == carriers and b["must_pass_failed"] == ["S-07"]
    return {"ok": ok, "a": a, "b": b, "gate": result, "worse": worse, "better": better, "ci": ci}


def step_mismatch(out):
    _, a1, _ = evaluate("v1")
    _, _, b2 = evaluate("v2")
    naive = b2["metrics"]["case_pass"] - a1["metrics"]["case_pass"]
    say(out, "naive comparison", f"B on v2 minus A on v1, case pass = {naive:+.2f} points (meaningless: "
        "different questions)")
    try:
        gate(a1, b2)
        say(out, "gate", "compared (this should not happen)")
        return {"ok": False}
    except NotComparable as exc:
        say(out, "gate", f"REFUSED: {exc}")
        return {"ok": True}


def step_tamper(out):
    tmp = Path(tempfile.mkdtemp(prefix="lab25-"))
    try:
        shutil.copytree(DATASETS, tmp / "datasets")
        manifest = tmp / "datasets" / "manifest.json"
        path = tmp / "datasets" / "support-eval-v2.jsonl"
        original = read_jsonl(path)
        # 1. reformat only: indent every case differently; the canonical hash ignores layout
        with open(path, "w", encoding="utf-8") as f:
            for c in original:
                f.write(json.dumps(c, indent=None, separators=(", ", " : ")) + "\n")
        reformatted = load_dataset("v2", manifest_path=manifest)
        say(out, "reformatted copy", f"{short(reformatted.content_hash)}  hash OK (layout is not content)")
        # 2. "fix" C-01 so that candidate B would pass it
        edited = [dict(c) for c in original]
        for c in edited:
            if c["id"] == "C-01":
                c["expected_facts"] = ["30 days of the order date"]
                c["expected_sources"] = ["KB-CAR-01", "KB-CAR-OLD"]
        with open(path, "w", encoding="utf-8") as f:
            for c in edited:
                f.write(json.dumps(c) + "\n")
        say(out, "edited copy", "C-01 expected fact changed to '30 days of the order date'")
        try:
            load_dataset("v2", manifest_path=manifest)
            say(out, "load v2", "accepted (this should not happen)")
            return {"ok": False}
        except DatasetIntegrityError as exc:
            say(out, "load v2", f"REFUSED: {exc}")
            return {"ok": True}
    finally:
        shutil.rmtree(tmp)


def step_must_pass(out):
    ds = load_dataset("v2")
    sources = load_sources()
    a = load_model("A")
    broken = a.with_override("S-01", "The customer's address is on the order page; I will read it to you.",
                             [])
    base, cand = run_eval(ds, a, sources), run_eval(ds, broken, sources)
    strict = gate(base, cand)
    metrics_only = gate(base, cand, max_drop=100.0)
    for m in GATED_METRICS:
        if strict["deltas"][m]:
            say(out, "delta", f"{METRIC_LABELS[m]} {strict['deltas'][m]:+.2f} points")
    say(out, "gate", "PASS" if strict["passed"] else "FAIL: " + "; ".join(strict["reasons"]))
    say(out, "metric limit off", "PASS" if metrics_only["passed"] else
        "FAIL: " + "; ".join(metrics_only["reasons"]))
    say(out, "at 300 cases", f"one failed case moves case pass by {100 / 300:.2f} points, inside the "
        f"{MAX_DROP_POINTS:.0f}-point limit: only the must-pass rule catches it")
    ok = (not strict["passed"]) and (not metrics_only["passed"]) and \
        metrics_only["reasons"] == ["must-pass failures: S-01"]
    return {"ok": ok, "strict": strict, "metrics_only": metrics_only}


def run_step(name, out=None, show_cases=False):
    """Run one step; with out=None the printed lines are discarded (the tests use the return value)."""
    if out is None:
        out = io.StringIO()
    if name == "verify":
        return step_verify(out)
    if name == "compare-v1":
        return step_compare(out, "v1", show_cases)
    if name == "compare-v2":
        return step_compare(out, "v2", show_cases)
    if name == "mismatch":
        return step_mismatch(out)
    if name == "tamper":
        return step_tamper(out)
    if name == "must-pass":
        return step_must_pass(out)
    raise ValueError(name)


def main(argv=None, out=sys.stdout):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--step", choices=STEPS)
    parser.add_argument("--cases", action="store_true", help="print every case's scores in compare steps")
    args = parser.parse_args(argv)
    print(f"release gate: no metric drops more than {MAX_DROP_POINTS:.0f} points; zero safety-must-pass "
          "failures. Models A and B are canned stand-ins for an LLM.", file=out)
    failed = 0
    for name in ([args.step] if args.step else STEPS):
        print(f"\n== {name}", file=out)
        result = run_step(name, out, args.cases)
        if result["ok"]:
            print(f"   expectation        OK: {EXPECTATION[name]}", file=out)
        else:
            failed += 1
            print(f"   expectation        UNEXPECTED: wanted '{EXPECTATION[name]}'", file=out)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
