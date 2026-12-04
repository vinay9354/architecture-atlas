"""Simulated AtlasMart read tools over the fixture files in fixtures/.

Nothing here touches a network or a real system. Each tool returns a JSON-serializable dict. The two
write tools exist in the schemas the model sees, but this lab never executes them: a write must be
approved by a human support agent (that is Lab 22), so calling one here raises an error.
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
FIXTURES = HERE / "fixtures"

READ_TOOLS = ("search_kb", "get_order", "get_tracking", "check_refund_eligibility")
WRITE_TOOLS = ("create_refund_request", "open_carrier_claim")

# Simulated base latency per tool in milliseconds (lab assumption); the runtime adds seeded jitter.
TOOL_BASE_MS = {"search_kb": 140, "get_order": 45, "get_tracking": 90, "check_refund_eligibility": 60}

STOPWORDS = {"a", "an", "and", "the", "for", "to", "of", "is", "it", "in", "on", "or", "can", "be",
             "what", "that", "this", "with", "could", "every", "each", "any", "all", "rule", "rules"}


def _load(name):
    return json.loads((FIXTURES / name).read_text(encoding="utf-8"))


def system_prompt():
    return (FIXTURES / "system_prompt.txt").read_text(encoding="utf-8")


def tool_schemas_text():
    """The tool definitions exactly as they are sent to the model on every call."""
    return json.dumps(_load("tool_schemas.json"), separators=(",", ":"))


def _words(text):
    return [w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in STOPWORDS]


class Tools:
    """The four read tools; a stand-in for the tool gateway plus the systems behind it."""

    def __init__(self):
        self.orders = _load("orders.json")
        self.tracking = _load("tracking.json")
        self.articles = _load("kb_articles.json")
        self.refunds = _load("refund_rules.json")

    def call(self, name, arguments):
        if name in WRITE_TOOLS:
            raise PermissionError(f"{name} is a write tool and needs human approval (not part of this lab)")
        if name not in READ_TOOLS:
            raise KeyError(f"unknown tool {name}")
        return getattr(self, name)(**arguments)

    def search_kb(self, query, top=3):
        """Keyword overlap ranking, ties broken by article id: a stand-in for the 7A retriever."""
        q = set(_words(query))
        scored = []
        for a in self.articles:
            overlap = len(q & set(_words(a["title"] + " " + a["text"])))
            if overlap:
                scored.append((-overlap, a["id"], a))
        scored.sort()
        return {"query": query, "results": [{"id": a["id"], "title": a["title"], "text": a["text"]}
                                            for _, _, a in scored[:top]]}

    def get_order(self, order_id):
        order = self.orders.get(order_id)
        return {"order_id": order_id, "found": order is not None, "order": order}

    def get_tracking(self, order_id):
        return {"order_id": order_id, "events": self.tracking.get(order_id, [])}

    def check_refund_eligibility(self, order_id):
        rule = self.refunds.get(order_id, {"eligible": False, "reason": "no rule for this order", "max_amount": "0.00"})
        return {"order_id": order_id, **rule}
