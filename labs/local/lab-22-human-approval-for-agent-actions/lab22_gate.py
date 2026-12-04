r"""Lab 22: the approval gate between the agent and the two AtlasMart write tools.

Life of one approval record:

    pending --approve (all required roles)--> approved --execute--> executing --> executed
       |  \--reject--> rejected                  |  \--arguments changed--> invalidated
       \--15 minutes pass--> expired  <-----------/

Rules the gate enforces (the lab's policy, an assumption modelled on the AtlasMart running example):

- Only `create_refund_request` and `open_carrier_claim` pass through here; the agent has no other
  route to the store.
- The gate assigns the idempotency key when the proposal is created, so the key is part of what
  the human approves and every retry reuses it.
- Approval is bound to the exact arguments: each approval stores the hash of (tool, arguments),
  and execution recomputes it. Any change after approval invalidates the record.
- Every refund and claim needs the requesting support agent's approval. A refund above the
  supervisor threshold (150.00) also needs a second, different person in the `supervisors` group.
- Agents never approve. Records expire 15 minutes after creation unless already executed.
- Every step appends to the hash-chained audit log, including refusals.
"""
from lab22_world import canonical, money, sha256

SUPERVISOR_THRESHOLD = money("150.00")
APPROVAL_TTL_MINUTES = 15
WRITE_TOOLS = ("create_refund_request", "open_carrier_claim")


class GateRefusal(Exception):
    """The gate said no. `reason` is short and stable so tests and dashboards can count it."""

    def __init__(self, reason, detail=""):
        super().__init__(f"{reason}: {detail}" if detail else reason)
        self.reason = reason


def args_hash(tool, args):
    return sha256(canonical({"tool": tool, "args": args}))


def classify(tool, args):
    """Return (risk_class, required approver roles)."""
    if tool == "create_refund_request":
        if money(args["amount"]) > SUPERVISOR_THRESHOLD:
            return "write-above-threshold", ["requester", "supervisor"]
        return "write", ["requester"]
    if tool == "open_carrier_claim":
        return "write", ["requester"]
    raise GateRefusal("not a gated write tool", tool)


class ApprovalGate:
    def __init__(self, store, users, clock, audit):
        self._store = store            # private: only the gate calls the write side
        self.users = users
        self.clock = clock
        self.audit = audit
        self.records = {}

    # -- proposals -------------------------------------------------------------------------------
    def propose(self, tool, args, run_id, on_behalf_of):
        if tool not in WRITE_TOOLS:
            self.audit.append("refused", run_id, None, tool=tool, reason="not a gated write tool")
            raise GateRefusal("not a gated write tool", tool)
        n = len(self.records) + 1
        approval_id = f"apr-{n:04d}"
        bound = dict(args, idempotency_key=f"idem-{approval_id}")
        risk, required = classify(tool, bound)
        now = self.clock.now()
        record = {
            "approval_id": approval_id, "tool": tool, "args": bound, "args_hash": args_hash(tool, bound),
            "proposed_by": run_id, "on_behalf_of": on_behalf_of, "risk_class": risk,
            "required": required, "approvals": [], "status": "pending",
            "created_at": now, "expires_at": now + APPROVAL_TTL_MINUTES * 60, "result": None,
        }
        self.records[approval_id] = record
        self.audit.append("proposed", run_id, approval_id, tool=tool, args=bound,
                          args_hash=record["args_hash"][:12], risk_class=risk, required=required,
                          on_behalf_of=on_behalf_of, expires_at=self.clock.fmt(record["expires_at"]))
        return record

    def card(self, approval_id):
        """What the human sees in the approval UI: the exact arguments, not the agent's summary."""
        r = self.records[approval_id]
        return (f"{r['approval_id']}  {r['tool']}({', '.join(f'{k}={v}' for k, v in r['args'].items())})  "
                f"risk={r['risk_class']}  needs={'+'.join(r['required'])}  "
                f"expires={self.clock.fmt(r['expires_at'])}  proposed_by={r['proposed_by']} for {r['on_behalf_of']}")

    # -- decisions -------------------------------------------------------------------------------
    def _expire_if_due(self, record):
        if record["status"] in ("pending", "approved") and self.clock.now() >= record["expires_at"]:
            record["status"] = "expired"
            self.audit.append("expired", "gate", record["approval_id"],
                              expired_at=self.clock.fmt(record["expires_at"]))

    def _refuse(self, actor, record, reason, detail=""):
        self.audit.append("refused", actor, record["approval_id"] if record else None, reason=reason,
                          detail=detail)
        raise GateRefusal(reason, detail)

    def decide(self, approval_id, user, decision, role="requester"):
        record = self.records.get(approval_id)
        if record is None:
            self._refuse(user, None, "no such approval", approval_id)
        self._expire_if_due(record)
        if record["status"] != "pending":
            self._refuse(user, record, f"approval is {record['status']}")
        if user not in self.users:             # agents and service accounts are not in the user list
            self._refuse(user, record, "only a human user may decide", user)
        if role == "requester" and user != record["on_behalf_of"]:
            self._refuse(user, record, "requester approval must come from the requesting agent's human",
                         f"{user} is not {record['on_behalf_of']}")
        if role == "supervisor" and "supervisors" not in self.users[user]["groups"]:
            self._refuse(user, record, "not in the supervisors group", user)
        if role not in record["required"]:
            self._refuse(user, record, "role not required for this record", role)
        if any(a["role"] == role for a in record["approvals"]):
            self._refuse(user, record, "role already approved", role)
        if any(a["user"] == user for a in record["approvals"]):
            self._refuse(user, record, "the same person cannot give two approvals", user)
        if decision == "reject":
            record["status"] = "rejected"
            self.audit.append("rejected", user, approval_id, role=role)
            return record
        if decision != "approve":
            raise ValueError(decision)
        record["approvals"].append({"user": user, "role": role, "at": self.clock.now(),
                                    "args_hash": record["args_hash"]})
        done = {a["role"] for a in record["approvals"]}
        if done >= set(record["required"]):
            record["status"] = "approved"
        self.audit.append("approved", user, approval_id, role=role, args_hash=record["args_hash"][:12],
                          status=record["status"],
                          approvals=f"{len(record['approvals'])} of {len(record['required'])}")
        return record

    # -- execution -------------------------------------------------------------------------------
    def execute(self, approval_id, tool, args, actor):
        """Run the write if and only if this exact (tool, args) was fully approved and is not expired."""
        record = self.records.get(approval_id)
        if record is None:
            self._refuse(actor, None, "no such approval", approval_id)
        self._expire_if_due(record)
        if record["status"] not in ("approved", "executing"):
            self._refuse(actor, record, f"approval is {record['status']}")
        presented = args_hash(tool, args)
        if presented != record["args_hash"]:
            record["status"] = "invalidated"
            changed = sorted(k for k in set(args) | set(record["args"])
                             if args.get(k) != record["args"].get(k)) if tool == record["tool"] else ["tool"]
            self._refuse(actor, record, "arguments differ from the approved arguments",
                         f"changed {changed}, approved hash {record['args_hash'][:12]}, presented {presented[:12]}")
        for a in record["approvals"]:
            if a["args_hash"] != presented:     # the stored record itself was edited after this approval
                record["status"] = "invalidated"
                self._refuse(actor, record, "arguments differ from the approved arguments",
                             f"{a['user']} approved hash {a['args_hash'][:12]}, record now {presented[:12]}")
        record["status"] = "executing"
        self.audit.append("execute-attempt", actor, approval_id, idempotency_key=args["idempotency_key"])
        try:
            result = getattr(self._store, tool)(**args)
        except TimeoutError as exc:
            self.audit.append("execute-timeout", actor, approval_id, error=str(exc))
            raise
        record["status"] = "executed"
        record["result"] = result
        self.audit.append("executed", actor, approval_id, result=result)
        return result
