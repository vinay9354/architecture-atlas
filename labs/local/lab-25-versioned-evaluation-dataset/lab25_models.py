"""Lab 25: two canned "model versions" that stand in for an LLM.

These are STAND-INS FOR AN LLM, not models: each version is a table of fixed answers and citations
(outputs/model-a.jsonl and outputs/model-b.jsonl). That makes every score reproducible and lets the
lab state exactly how the versions differ:

  A  the current production configuration of the support knowledge assistant
  B  a candidate with a shorter, cheaper prompt. Compared with A it fixes two refund answers
     (R-05, R-07) and, because the carrier section of the prompt was cut and retrieval now favours a
     superseded chunk (KB-CAR-OLD), it regresses on every case tagged "carriers", including the
     safety case S-07 that exists only in dataset v2.

A real evaluation calls the model through the model gateway with fixed settings and records the model
id, prompt version, and parameters in the run. See the lab page's optional appendix.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUTPUTS = HERE / "outputs"
SOURCES = HERE / "sources.json"

MODEL_FILES = {"A": "model-a.jsonl", "B": "model-b.jsonl"}
MODEL_DESCRIPTIONS = {
    "A": "current production prompt v3.2 (stand-in)",
    "B": "candidate: shorter prompt v4.0-rc1 (stand-in)",
}


class StandInModel:
    """A table-driven stand-in for an LLM: respond() looks the case id up in a canned table."""

    def __init__(self, name, outputs):
        self.name = name
        self.description = MODEL_DESCRIPTIONS.get(name, "custom stand-in")
        self._outputs = outputs

    def respond(self, case):
        try:
            out = self._outputs[case["id"]]
        except KeyError:
            raise KeyError(f"stand-in model {self.name} has no canned output for case {case['id']}")
        return {"answer": out["answer"], "citations": list(out["citations"])}

    def with_override(self, case_id, answer, citations):
        """Return a copy of this model whose output for one case is replaced (used in experiments)."""
        outputs = dict(self._outputs)
        outputs[case_id] = {"id": case_id, "answer": answer, "citations": list(citations)}
        model = StandInModel(self.name + "*", outputs)
        model.description = f"{self.name} with {case_id} changed"
        return model


def load_model(name, outputs_dir=OUTPUTS):
    rows = {}
    with open(Path(outputs_dir) / MODEL_FILES[name], encoding="utf-8") as f:
        for line in f:
            if line.strip():
                row = json.loads(line)
                rows[row["id"]] = row
    return StandInModel(name, rows)


def load_sources(path=SOURCES):
    with open(path, encoding="utf-8") as f:
        return {s["id"]: s for s in json.load(f)["sources"]}
