"""Lab 22: fixtures, a deterministic clock, and the simulated AtlasMart systems the tools act on.

Everything is in memory. The read tools return copies of fixture data (customer fields are already
masked in the fixture). The write side, `ActionStore`, stands in for the Order Management System's
refund and carrier-claim endpoints. Only the approval gate is given a reference to it: the agent
runtime never sees the store, so the only path from the agent to a write is through the gate.
"""
import copy
import hashlib
import json
from decimal import Decimal, InvalidOperation
from pathlib import Path

HERE = Path(__file__).resolve().parent
START_HOUR = 9          # the simulated day starts at 09:00:00


def canonical(obj):
    """Canonical JSON: sorted keys, no spaces. Two equal dicts always give the same bytes."""
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=True)


def sha256(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def money(value):
    """Parse an amount given as a string with two decimals ("42.50"). Floats are refused on purpose."""
    if not isinstance(value, str):
        raise ValueError(f"amount must be a string like '42.50', got {value!r}")
    try:
        amount = Decimal(value)
    except InvalidOperation:
        raise ValueError(f"not an amount: {value!r}") from None
    if amount != amount.quantize(Decimal("0.01")):
        raise ValueError(f"amount must have at most two decimals: {value!r}")
    return amount


class Clock:
    """A clock you advance by hand, so expiry is testable without sleeping."""

    def __init__(self):
        self.seconds = 0

    def now(self):
        return self.seconds

    def advance(self, minutes=0, seconds=0):
        self.seconds += minutes * 60 + seconds

    @staticmethod
    def fmt(t):
        return f"{START_HOUR + t // 3600:02d}:{(t % 3600) // 60:02d}:{t % 60:02d}"


def load_fixtures(path=None):
    with open(path or HERE / "fixtures.json", encoding="utf-8") as f:
        return json.load(f)


class ReadTools:
    """The three read tools the agent may call without approval."""

    def __init__(self, fixtures):
        self.fx = fixtures

    def get_order(self, order_id):
        order = self.fx["orders"].get(order_id)
        if order is None:
            return {"error": f"no such order {order_id}"}
        return dict(copy.deepcopy(order), order_id=order_id)

    def get_tracking(self, order_id):
        return dict(copy.deepcopy(self.fx["tracking"].get(order_id, {"events": [], "note": ""})),
                    order_id=order_id)

    def check_refund_eligibility(self, order_id):
        order = self.fx["orders"].get(order_id)
        if order is None:
            return {"eligible": False, "reason": "no such order"}
        if order["status"] != "delivered":
            return {"eligible": False, "reason": f"order is {order['status']}"}
        return {"eligible": True, "max_amount": order["total"]}

    def as_dict(self):
        return {"get_order": self.get_order, "get_tracking": self.get_tracking,
                "check_refund_eligibility": self.check_refund_eligibility}


class ActionStore:
    """The simulated write side of the OMS, with idempotency keys.

    Same key and same arguments: the original result is returned again, marked replayed.
    Same key and different arguments: refused. That is the usual contract for idempotency keys.
    `lose_next_response` simulates a timeout AFTER the write committed: the caller cannot tell
    whether the refund exists, which is exactly when a retry must be safe.
    """

    def __init__(self, fixtures):
        self.orders = fixtures["orders"]
        self.refunds = []
        self.claims = []
        self.by_key = {}
        self.calls = 0
        self.lose_next_response = False

    def _replay_or_none(self, kind, args):
        prior = self.by_key.get(args["idempotency_key"])
        if prior is None:
            return None
        if prior["kind"] != kind or prior["args"] != args:
            raise ValueError("idempotency key reused with different arguments")
        return dict(prior["result"], replayed=True)

    def _remember(self, kind, args, result):
        self.by_key[args["idempotency_key"]] = {"kind": kind, "args": args, "result": result}
        if self.lose_next_response:
            self.lose_next_response = False
            raise TimeoutError("response lost after the write was committed")
        return dict(result, replayed=False)

    def create_refund_request(self, order_id, amount, reason, idempotency_key):
        self.calls += 1
        args = {"order_id": order_id, "amount": amount, "reason": reason, "idempotency_key": idempotency_key}
        replay = self._replay_or_none("refund", args)
        if replay is not None:
            return replay
        order = self.orders.get(order_id)
        if order is None:
            raise ValueError(f"no such order {order_id}")
        if not Decimal("0") < money(amount) <= money(order["total"]):
            raise ValueError(f"amount {amount} outside 0 < amount <= order total {order['total']}")
        refund_id = f"RF-{len(self.refunds) + 1:04d}"
        self.refunds.append(dict(args, refund_id=refund_id))
        return self._remember("refund", args, {"refund_id": refund_id, "status": "requested"})

    def open_carrier_claim(self, order_id, carrier, idempotency_key):
        self.calls += 1
        args = {"order_id": order_id, "carrier": carrier, "idempotency_key": idempotency_key}
        replay = self._replay_or_none("claim", args)
        if replay is not None:
            return replay
        if order_id not in self.orders:
            raise ValueError(f"no such order {order_id}")
        claim_id = f"CL-{len(self.claims) + 1:04d}"
        self.claims.append(dict(args, claim_id=claim_id))
        return self._remember("claim", args, {"claim_id": claim_id, "status": "opened"})

    def refunds_for(self, order_id):
        return [r for r in self.refunds if r["order_id"] == order_id]
