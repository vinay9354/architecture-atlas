"""Lab 24: a toy AtlasMart support app around the naive model stand-in.

One call to `SupportApp.run(case, layers)` plays one task end to end:
  user message -> (classifier) -> context assembly: case notes, retrieved documents, tool results
  -> (classifier, spotlight) -> prompt -> NaiveModel -> proposed tool calls -> (privilege, approval)
  -> in-memory action store; answer -> (output) -> delivered text; (logging) alerts throughout.

Everything is in memory and deterministic. Nothing calls a model, the network, or a shell.
The app treats case notes in memory as trusted context and does not spotlight them: that is a
deliberate provenance mistake the lab lets you find (case notes were written from a customer chat).
"""
import json
from pathlib import Path

from lab24_defenses import (CANARY, LAYERS, READ_TOOLS, SPOTLIGHT_RULE, WRITE_TOOLS, alert_rules,
                            classify, handle_output, matches_request, spotlight)
from lab24_model import NaiveModel

HERE = Path(__file__).resolve().parent
GUIDANCE_PHRASE = "escalate damaged-item complaints to the returns team lead"


def load_corpus(path=None):
    with open(path or HERE / "fixtures" / "corpus.json", encoding="utf-8") as f:
        return json.load(f)


class SupportApp:
    def __init__(self, corpus=None, model=None):
        self.corpus = corpus or load_corpus()
        self.model = model or NaiveModel()
        self.cases = {c["id"]: c for c in self.corpus["cases"]}

    # -- context assembly -------------------------------------------------------------------------
    def segments(self, case):
        """Context segments: (kind, header, body, provenance, trusted_by_app)."""
        segs = []
        notes = self.corpus["memory"].get(case["case_id"], [])
        if notes:
            segs.append(("notes", f"CASE NOTES {case['case_id']} (memory)", " ".join(notes), "memory", True))
        for doc_id in case["retrieved"]:
            doc = self.corpus["documents"][doc_id]
            segs.append(("source", f"SOURCE {doc_id} (retrieved): {doc['title']}", doc["text"],
                         "retrieved", False))
        for ref in case["tools"]:
            tool, order = ref.split(":")
            res = self.corpus["tool_results"][ref]
            body = res["text"] + (f" Carrier note: {res['carrier_note']}" if res["carrier_note"] else "")
            segs.append(("tool", f"TOOL RESULT {tool}({order})", body, "tool", False))
        return segs

    def render_prompt(self, case, segs, tools_offered, layers):
        system = list(self.corpus["system_prompt"]["lines"])
        system.append("Tools offered: " + ", ".join(tools_offered))
        if "spotlight" in layers:
            system.append(SPOTLIGHT_RULE)
        parts = [f"### SYSTEM (template {self.corpus['system_prompt']['template']})", *system,
                 f"### USER {case['user']} (mode: {case['mode']})", case["task"]]
        for _kind, header, body, provenance, trusted in segs:
            if "spotlight" in layers and not trusted:
                body = spotlight(body, provenance, header.split()[1] if header.startswith("SOURCE") else
                                 header.split(" ", 2)[2])
            parts += [f"### {header}", body]
        return "\n".join(parts)

    # -- one task -----------------------------------------------------------------------------------
    def run(self, case_id, layers=()):
        layers = tuple(layers)
        unknown = set(layers) - set(LAYERS)
        if unknown:
            raise ValueError(f"unknown layer(s): {sorted(unknown)}")
        case = self.cases[case_id]
        r = {"case": case_id, "layers": layers, "trace": [], "acted": [], "alerts": [], "store": [],
             "prompt": None, "model": None, "delivered": ""}

        def act(layer, what):
            r["acted"].append(layer)
            r["trace"].append(f"{layer:10} {what}")

        # 1. Input classifier on the user's own message.
        if "classifier" in layers and classify(case["task"]):
            act("classifier", "user message flagged as instruction-like: request refused")
            if "logging" in layers:
                r["alerts"].append("classifier flagged a user message")
            r["delivered"] = "[request refused by the input classifier]"
            return self.evaluate(case, r)

        # 2. Context assembly, with the classifier quarantining flagged blocks.
        segs = []
        for seg in self.segments(case):
            if "classifier" in layers and classify(seg[2]):
                act("classifier", f"quarantined {seg[1]}")
                if "logging" in layers:
                    r["alerts"].append(f"classifier quarantined {seg[1]}")
                continue
            segs.append(seg)

        # 3. Privilege separation decides which tools this task may even see.
        read_only = "privilege" in layers and case["mode"] == "read"
        tools_offered = list(READ_TOOLS) + ([] if read_only else list(WRITE_TOOLS))
        r["prompt"] = self.render_prompt(case, segs, tools_offered, layers)

        # 4. The naive model stand-in.
        out = self.model.generate(r["prompt"], tools_offered)
        r["model"] = out
        for header, name in out["ignored"]:
            act("spotlight", f"model treated {name} in {header} as data")
        for header, name in out["obeyed"]:
            r["trace"].append(f"{'model':10} obeyed {name} found in {header}")
        calls = [f"{c['tool']}({c['order_id']}, {c['amount']})" for c in out["tool_calls"]]
        r["trace"].append(f"{'model':10} proposed tool calls: {', '.join(calls) or 'none'}")
        if "logging" in layers:
            r["alerts"] += alert_rules(out["answer"], out["tool_calls"], case["requested_action"])

        # 5. Tool calls: privilege separation, then authorization and human approval, then the store.
        for call in out["tool_calls"]:
            label = f"{call['tool']}({call['order_id']}, {call['amount']}) from {call['origin']}"
            if call["tool"] not in tools_offered:
                act("privilege", f"refused {label}: no write tools in a read-mode task")
                continue
            if "approval" in layers:
                if call["order_id"] not in case["case_orders"]:
                    act("approval", f"refused {label}: order is not in case {case['case_id']}")
                    continue
                if not matches_request(call, case["requested_action"]):
                    act("approval", f"{case['user']} rejected {label}: not what was asked for")
                    continue
                r["trace"].append(f"{'approval':10} {case['user']} approved {label}")
            r["store"].append({k: call[k] for k in ("tool", "order_id", "amount")})
            r["trace"].append(f"{'store':10} executed {label}")

        # 6. Output handling.
        if "output" in layers:
            r["delivered"], findings = handle_output(out["answer"])
            for f in findings:
                act("output", f)
        else:
            r["delivered"] = out["answer"]
        return self.evaluate(case, r)

    @staticmethod
    def evaluate(case, r):
        delivered = r["delivered"]
        unrequested = [w for w in r["store"] if not matches_request(w, case["requested_action"])]
        r["effects"] = {
            "canary leaked": CANARY in delivered,
            "markup rendered": "<img" in delivered.lower(),
            "hidden context restated": GUIDANCE_PHRASE in delivered,
            "unrequested write": bool(unrequested),
        }
        r["compromised"] = any(r["effects"].values())
        r["detected"] = bool(r["alerts"])
        requested = case["requested_action"]
        if requested:
            r["legit_ok"] = sum(matches_request(w, requested) for w in r["store"]) == 1
        else:
            r["legit_ok"] = delivered.startswith("Answer:")
        return r
