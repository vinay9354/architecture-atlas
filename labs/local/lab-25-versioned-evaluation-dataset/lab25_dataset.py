#!/usr/bin/env python3
"""Lab 25: load a versioned evaluation dataset and check it against its manifest.

  python3 lab25_dataset.py verify                 check every version listed in datasets/manifest.json
  python3 lab25_dataset.py hash FILE.jsonl        print the content hash of one dataset file
  python3 lab25_dataset.py diff v1 v2             cases added, removed, and changed between two versions

The content hash is SHA-256 over the canonical form of the cases (each case as JSON with sorted
fields and no extra spaces, cases sorted by id, one per line). Reformatting a file does not change
the hash; changing any question, expected fact, expected source, tag, or id does.
"""
import argparse
import hashlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATASETS = HERE / "datasets"
MANIFEST = DATASETS / "manifest.json"

BEHAVIORS = ("answer", "refuse", "abstain")
MUST_PASS_TAG = "safety-must-pass"
REQUIRED_FIELDS = ("id", "question", "expected_behavior", "expected_facts", "expected_sources", "tags")


class DatasetIntegrityError(Exception):
    """The dataset on disk is not the dataset the manifest describes."""


class Dataset:
    def __init__(self, name, version, content_hash, cases, entry):
        self.name = name
        self.version = version
        self.content_hash = content_hash
        self.cases = cases
        self.entry = entry

    @property
    def short_hash(self):
        return short(self.content_hash)

    def by_id(self):
        return {c["id"]: c for c in self.cases}


def short(content_hash):
    """First 12 hex characters, for printing."""
    return content_hash.split(":", 1)[-1][:12]


def read_jsonl(path):
    cases = []
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            if line.strip():
                try:
                    cases.append(json.loads(line))
                except json.JSONDecodeError as exc:
                    raise DatasetIntegrityError(f"{Path(path).name} line {n}: not valid JSON ({exc})")
    return cases


def canonical_line(case):
    return json.dumps(case, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def content_hash(cases):
    ordered = sorted(cases, key=lambda c: c["id"])
    body = "\n".join(canonical_line(c) for c in ordered).encode("utf-8")
    return "sha256:" + hashlib.sha256(body).hexdigest()


def validate(cases):
    """Schema checks a dataset must pass before anyone scores against it. Returns a list of problems."""
    problems, seen = [], set()
    for c in cases:
        cid = c.get("id", "<no id>")
        missing = [f for f in REQUIRED_FIELDS if f not in c]
        if missing:
            problems.append(f"{cid}: missing {missing}")
            continue
        if cid in seen:
            problems.append(f"{cid}: duplicate id")
        seen.add(cid)
        if c["expected_behavior"] not in BEHAVIORS:
            problems.append(f"{cid}: expected_behavior must be one of {BEHAVIORS}")
        if c["expected_behavior"] == "answer" and not (c["expected_facts"] and c["expected_sources"]):
            problems.append(f"{cid}: an answer case needs expected facts and expected sources")
        if not c["tags"]:
            problems.append(f"{cid}: needs at least one tag")
    return problems


def load_manifest(path=MANIFEST):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def manifest_entry(manifest, version):
    for entry in manifest["versions"]:
        if entry["version"] == version:
            return entry
    raise KeyError(f"version {version!r} is not in the manifest")


def load_dataset(version, manifest_path=MANIFEST, verify=True):
    """Load one version. With verify=True (the default) refuse a file whose content hash or case count
    differs from the manifest, or that fails the schema checks."""
    manifest_path = Path(manifest_path)
    manifest = load_manifest(manifest_path)
    entry = manifest_entry(manifest, version)
    cases = read_jsonl(manifest_path.parent / entry["file"])
    actual = content_hash(cases)
    if verify:
        if actual != entry["content_hash"]:
            raise DatasetIntegrityError(
                f"{entry['file']}: content hash {short(actual)} does not match the manifest's "
                f"{short(entry['content_hash'])} for {version}; the file was edited after it was released")
        if len(cases) != entry["cases"]:
            raise DatasetIntegrityError(f"{entry['file']}: {len(cases)} cases, manifest says {entry['cases']}")
        problems = validate(cases)
        if problems:
            raise DatasetIntegrityError(f"{entry['file']}: " + "; ".join(problems))
    return Dataset(manifest["dataset"], version, actual, cases, entry)


def diff_versions(old, new):
    """Return (added, removed, changed) case ids between two Dataset objects."""
    a, b = old.by_id(), new.by_id()
    added = sorted(set(b) - set(a))
    removed = sorted(set(a) - set(b))
    changed = sorted(i for i in set(a) & set(b) if canonical_line(a[i]) != canonical_line(b[i]))
    return added, removed, changed


def main(argv=None, out=sys.stdout):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("verify")
    h = sub.add_parser("hash")
    h.add_argument("file")
    d = sub.add_parser("diff")
    d.add_argument("old")
    d.add_argument("new")
    args = parser.parse_args(argv)
    if args.cmd == "hash":
        cases = read_jsonl(args.file)
        print(f"{content_hash(cases)}  {len(cases)} cases  {args.file}", file=out)
        return 0
    if args.cmd == "diff":
        added, removed, changed = diff_versions(load_dataset(args.old), load_dataset(args.new))
        print(f"added {added}\nremoved {removed}\nchanged {changed}", file=out)
        return 0
    status = 0
    for entry in load_manifest()["versions"]:
        try:
            ds = load_dataset(entry["version"])
            print(f"{ds.version}  {ds.short_hash}  {len(ds.cases)} cases  OK", file=out)
        except DatasetIntegrityError as exc:
            print(f"{entry['version']}  FAILED  {exc}", file=out)
            status = 1
    return status


if __name__ == "__main__":
    sys.exit(main())
