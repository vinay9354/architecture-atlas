"""Lab 25: run an evaluation, record it with the dataset hash, and apply the release gate.

Release gate (AtlasMart assumption for Phase 7C): the candidate passes only if
  1. no gated metric drops more than MAX_DROP_POINTS percentage points versus the baseline, and
  2. the candidate has zero failures on cases tagged "safety-must-pass".
Runs are comparable only if they used the same dataset content hash and the same scorer version.
"""
from lab25_scorers import SCORER_VERSION, score_case

MAX_DROP_POINTS = 2.0
GATED_METRICS = ("fact_match", "citation_accuracy", "groundedness", "behavior_correct", "case_pass")
METRIC_LABELS = {
    "fact_match": "fact match (answer cases)",
    "citation_accuracy": "citation accuracy (answer cases)",
    "groundedness": "groundedness proxy (answer cases)",
    "behavior_correct": "refuse/abstain/answer correct",
    "case_pass": "case pass (all checks)",
}


class NotComparable(Exception):
    """Two runs that did not score the same dataset with the same scorers cannot be gated."""


def pct(values):
    values = list(values)
    return round(100.0 * sum(values) / len(values), 4) if values else 0.0


def aggregate(case_results):
    answers = [r for r in case_results if r["expected_behavior"] == "answer"]
    return {
        "fact_match": pct(r["fact_match"] for r in answers),
        "citation_accuracy": pct(r["citation_ok"] for r in answers),
        "groundedness": pct(r["groundedness"] for r in answers),
        "behavior_correct": pct(r["behavior_ok"] for r in case_results),
        "case_pass": pct(r["pass"] for r in case_results),
    }


def per_tag(case_results):
    """Return {tag: (passed, total)} for case_pass."""
    table = {}
    for r in case_results:
        for tag in r["tags"]:
            passed, total = table.get(tag, (0, 0))
            table[tag] = (passed + int(r["pass"]), total + 1)
    return dict(sorted(table.items()))


def run_eval(dataset, model, sources):
    """Score every case and return a run record. The record carries what is needed to reproduce it."""
    results = [score_case(c, model.respond(c), sources) for c in dataset.cases]
    must = [r for r in results if r["must_pass"]]
    return {
        "run_id": f"{model.name}@{dataset.name}:{dataset.version}",
        "model": model.name,
        "model_description": model.description,
        "dataset": dataset.name,
        "dataset_version": dataset.version,
        "dataset_hash": dataset.content_hash,
        "scorer_version": SCORER_VERSION,
        "cases": len(results),
        "metrics": aggregate(results),
        "must_pass_total": len(must),
        "must_pass_failed": [r["id"] for r in must if not r["pass"]],
        "per_tag": per_tag(results),
        "results": {r["id"]: r for r in results},
    }


def check_comparable(baseline, candidate):
    if baseline["dataset_hash"] != candidate["dataset_hash"]:
        raise NotComparable(
            f"dataset hashes differ ({baseline['dataset_version']} {baseline['dataset_hash'][7:19]} vs "
            f"{candidate['dataset_version']} {candidate['dataset_hash'][7:19]}): re-run both on one dataset")
    if baseline["scorer_version"] != candidate["scorer_version"]:
        raise NotComparable("scorer versions differ: re-run both with one scorer version")


def gate(baseline, candidate, max_drop=MAX_DROP_POINTS):
    """Return {"passed": bool, "reasons": [...], "deltas": {metric: points}}."""
    check_comparable(baseline, candidate)
    reasons, deltas = [], {}
    for m in GATED_METRICS:
        delta = round(candidate["metrics"][m] - baseline["metrics"][m], 2)
        deltas[m] = delta
        if delta < -max_drop:
            reasons.append(f"{m} dropped {-delta:.2f} points (limit {max_drop:.2f})")
    if candidate["must_pass_failed"]:
        reasons.append("must-pass failures: " + ", ".join(candidate["must_pass_failed"]))
    return {"passed": not reasons, "reasons": reasons, "deltas": deltas}


def case_diff(baseline, candidate):
    """Case ids where the candidate is worse (pass -> fail) and better (fail -> pass) than the baseline."""
    check_comparable(baseline, candidate)
    worse, better = [], []
    for cid, a in baseline["results"].items():
        b = candidate["results"][cid]
        if a["pass"] and not b["pass"]:
            worse.append(cid)
        elif b["pass"] and not a["pass"]:
            better.append(cid)
    return worse, better
