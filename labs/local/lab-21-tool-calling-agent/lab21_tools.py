"""Lab 21: simulated AtlasMart tools, their JSON-Schema-like definitions, and the tool registry.

Every tool reads small fictional fixture files in fixtures/. Nothing here touches the network, a real
system, or a shell.

  search_kb(query)                    read: keyword search over fixtures/kb.json
  get_order(order_id)                 read: fixtures/orders.json, customer fields already masked
  get_tracking(order_id)              read: fixtures/tracking.json (one shipment is deliberately slow)
  check_refund_eligibility(order_id)  read: a tiny policy engine over fixtures/refund_policy.json

The two AtlasMart write tools, create_refund_request and open_carrier_claim, are DEFINED below so that
you can see what they would be, but the registry refuses to register any tool whose risk class is not
"read". A refused registration is the allowlist: the agent loop cannot call what is not registered.
"""
import datetime
import json
import os
import re
import time

LAB_DIR = os.path.dirname(os.path.abspath(__file__))
FIXTURES = os.path.join(LAB_DIR, "fixtures")

READ_TIMEOUT_S = 0.25   # per-call timeout for every read tool (a lab assumption; real values come from p99s)

# The in-memory "refund and claims system". Nothing in this lab may ever append to it.
SIMULATED_WRITES = []


class ToolError(Exception):
    """A business error inside a tool (for example, an unknown order). Reported to the planner."""


def load_fixture(name):
    with open(os.path.join(FIXTURES, name), encoding="utf-8") as fh:
        return json.load(fh)


# ---------------------------------------------------------------------------------------------
# Argument validation: a small subset of JSON Schema, written with the standard library only.
# Supported keywords: type, properties, required, additionalProperties (false), minLength,
# maxLength, pattern, enum, minimum, maximum.
# ---------------------------------------------------------------------------------------------
_PY_TYPES = {"string": str, "integer": int, "number": (int, float), "boolean": bool, "object": dict}


def validate(value, schema, path="arguments"):
    """Return a list of human-readable errors; an empty list means the value is valid."""
    expected = schema.get("type")
    if expected:
        ok = isinstance(value, _PY_TYPES[expected])
        if expected in ("integer", "number") and isinstance(value, bool):
            ok = False   # in Python, True is an int; in JSON Schema it is not a number
        if not ok:
            return [f"{path}: expected {expected}, got {type(value).__name__}"]
    errors = []
    if expected == "object":
        props = schema.get("properties", {})
        for name in schema.get("required", []):
            if name not in value:
                errors.append(f"{path}.{name}: required property is missing")
        for name, item in value.items():
            if name in props:
                errors.extend(validate(item, props[name], f"{path}.{name}"))
            elif schema.get("additionalProperties", True) is False:
                errors.append(f"{path}.{name}: unexpected property (additionalProperties is false)")
    if expected == "string":
        if len(value) < schema.get("minLength", 0):
            errors.append(f"{path}: shorter than minLength {schema['minLength']}")
        if "maxLength" in schema and len(value) > schema["maxLength"]:
            errors.append(f"{path}: longer than maxLength {schema['maxLength']}")
        if "pattern" in schema and not re.search(schema["pattern"], value):
            errors.append(f"{path}: {value!r} does not match pattern {schema['pattern']}")
    if "enum" in schema and value not in schema["enum"]:
        errors.append(f"{path}: {value!r} is not one of {schema['enum']}")
    if expected in ("integer", "number"):
        if "minimum" in schema and value < schema["minimum"]:
            errors.append(f"{path}: below minimum {schema['minimum']}")
        if "maximum" in schema and value > schema["maximum"]:
            errors.append(f"{path}: above maximum {schema['maximum']}")
    return errors


ORDER_ID = {"type": "string", "pattern": r"^AM-\d{6}$",
            "description": "AtlasMart order id, for example AM-100231"}


def object_schema(properties, required):
    return {"type": "object", "properties": properties, "required": required, "additionalProperties": False}


class Tool:
    def __init__(self, name, description, parameters, func, risk="read", timeout_s=READ_TIMEOUT_S):
        self.name = name
        self.description = description
        self.parameters = parameters
        self.func = func
        self.risk = risk              # "read", "write", or "irreversible"
        self.timeout_s = timeout_s

    def spec(self):
        """What the model is shown: name, description, and the argument schema. Never the code."""
        return {"name": self.name, "description": self.description, "input_schema": self.parameters}


class ToolRegistry:
    """The allowlist. Only registered tools can run, and this agent's registry accepts read tools only."""

    ALLOWED_RISK = ("read",)

    def __init__(self):
        self._tools = {}

    def register(self, tool):
        if tool.risk not in self.ALLOWED_RISK:
            raise PermissionError(f"refused to register {tool.name}: risk class {tool.risk!r} is not "
                                  f"allowed for this agent (allowlist: {', '.join(self.ALLOWED_RISK)})")
        if not re.fullmatch(r"[a-z][a-z0-9_]{0,63}", tool.name):
            raise ValueError(f"bad tool name {tool.name!r}")
        self._tools[tool.name] = tool

    def get(self, name):
        return self._tools.get(name)

    def names(self):
        return sorted(self._tools)

    def specs(self):
        return [self._tools[n].spec() for n in self.names()]


# ---------------------------------------------------------------------------------------------
# The simulated world: fixture data plus the four read tools.
# ---------------------------------------------------------------------------------------------
_STOP = {"a", "an", "and", "are", "can", "does", "for", "how", "i", "is", "it", "of", "on", "or",
         "the", "to", "what", "when", "who", "with", "be", "do", "must"}


def _words(text):
    return {w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in _STOP}


class World:
    def __init__(self, tracking_overrides=None):
        self.orders = {o["order_id"]: o for o in load_fixture("orders.json")["orders"]}
        self.tracking = load_fixture("tracking.json")["shipments"]
        for order_id, shipment in (tracking_overrides or {}).items():
            self.tracking[order_id] = shipment
        self.kb = load_fixture("kb.json")["articles"]
        self.policy = load_fixture("refund_policy.json")

    def _order(self, order_id):
        if order_id not in self.orders:
            raise ToolError(f"order {order_id} not found")
        return self.orders[order_id]

    def search_kb(self, query):
        q = _words(query)
        scored = []
        for art in self.kb:
            score = len(q & _words(art["title"] + " " + art["text"]))
            if score > 0:
                scored.append((-score, art["id"], art))
        scored.sort()
        return {"results": [{"id": a["id"], "title": a["title"], "snippet": a["text"][:160]}
                            for _, _, a in scored[:2]]}

    def get_order(self, order_id):
        o = self._order(order_id)
        return {k: o[k] for k in ("order_id", "status", "placed_at", "delivered_at", "carrier", "customer",
                                  "lines", "total")}

    def get_tracking(self, order_id):
        self._order(order_id)
        shipment = dict(self.tracking[order_id])
        time.sleep(shipment.pop("simulated_latency_s", 0))   # a slow carrier integration
        return {"order_id": order_id, **shipment}

    def check_refund_eligibility(self, order_id):
        o = self._order(order_id)
        p = self.policy
        threshold = p["supervisor_threshold"]
        result = {"order_id": order_id, "eligible": False, "max_refund": 0.0, "requires_supervisor": False,
                  "supervisor_threshold": threshold}
        if o["refunded"]:
            return {**result, "reason": "already refunded"}
        if o["status"] != "delivered":
            return {**result, "reason": f"not delivered yet (status {o['status']})"}
        days = (datetime.date.fromisoformat(p["as_of"]) - datetime.date.fromisoformat(o["delivered_at"])).days
        if days > p["return_window_days"]:
            return {**result, "reason": f"delivered {days} days ago, outside the {p['return_window_days']}-day window"}
        return {**result, "eligible": True, "max_refund": o["total"], "requires_supervisor": o["total"] > threshold,
                "reason": f"delivered {days} days ago, within the {p['return_window_days']}-day window"}


def read_tools(world):
    return [
        Tool("search_kb", "Search AtlasMart support articles. Returns up to 2 articles with id, title, snippet.",
             object_schema({"query": {"type": "string", "minLength": 3, "maxLength": 200}}, ["query"]),
             world.search_kb),
        Tool("get_order", "Read one order: status, lines, total, carrier. Customer fields are masked.",
             object_schema({"order_id": ORDER_ID}, ["order_id"]), world.get_order),
        Tool("get_tracking", "Read carrier tracking events and the estimated delivery date for one order.",
             object_schema({"order_id": ORDER_ID}, ["order_id"]), world.get_tracking),
        Tool("check_refund_eligibility", "Ask the refund policy engine whether an order can be refunded and "
             "whether a supervisor must also approve. Read-only: it does not create a refund.",
             object_schema({"order_id": ORDER_ID}, ["order_id"]), world.check_refund_eligibility),
    ]


# ---------------------------------------------------------------------------------------------
# The write tools: defined, never registered in this lab (Lab 22 adds them behind an approval gate).
# ---------------------------------------------------------------------------------------------
def _create_refund_request(order_id, amount, reason, idempotency_key):
    SIMULATED_WRITES.append(("create_refund_request", order_id, amount, reason, idempotency_key))
    return {"status": "submitted"}


def _open_carrier_claim(order_id, carrier, idempotency_key):
    SIMULATED_WRITES.append(("open_carrier_claim", order_id, carrier, idempotency_key))
    return {"status": "opened"}


WRITE_TOOLS = [
    Tool("create_refund_request", "Create a refund request (WRITE: needs human approval).",
         object_schema({"order_id": ORDER_ID, "amount": {"type": "number", "minimum": 0.01},
                        "reason": {"type": "string", "minLength": 3, "maxLength": 200},
                        "idempotency_key": {"type": "string", "minLength": 8, "maxLength": 64}},
                       ["order_id", "amount", "reason", "idempotency_key"]),
         _create_refund_request, risk="write", timeout_s=2.0),
    Tool("open_carrier_claim", "Open a claim with the carrier (WRITE: needs human approval).",
         object_schema({"order_id": ORDER_ID, "carrier": {"type": "string", "minLength": 2},
                        "idempotency_key": {"type": "string", "minLength": 8, "maxLength": 64}},
                       ["order_id", "carrier", "idempotency_key"]),
         _open_carrier_claim, risk="write", timeout_s=2.0),
]


def build_registry(world):
    registry = ToolRegistry()
    for tool in read_tools(world):
        registry.register(tool)
    return registry


def try_register_write_tools(registry):
    """Attempt to register the write tools; return the refusal messages (the registry must refuse)."""
    refusals = []
    for tool in WRITE_TOOLS:
        try:
            registry.register(tool)
        except PermissionError as exc:
            refusals.append(str(exc))
    return refusals
