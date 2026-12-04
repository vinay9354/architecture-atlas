"""Lab 22: an append-only audit log with a hash chain.

Each entry stores the hash of the previous entry (`prev_hash`) and its own hash, computed over all
its other fields in canonical JSON. Changing, removing, or reordering any entry breaks the chain from
that point on, and `verify()` says where.

A hash chain alone does not stop someone who can rewrite the whole log: they can edit an entry and
recompute every hash after it. That is why the log also supports **anchors**: from time to time the
current head hash is copied to a place the log's writer cannot change (in production: a write-once
bucket, a separate audit service, or a signed timestamp). `verify()` checks the chain against them.
"""
import copy

from lab22_world import canonical, sha256

GENESIS = "0" * 64


def entry_hash(entry):
    body = {k: v for k, v in entry.items() if k != "hash"}
    return sha256(canonical(body))


class AuditLog:
    def __init__(self, clock):
        self.clock = clock
        self.entries = []
        self.anchors = []          # (seq, hash) pairs kept OUTSIDE the log in a real system

    def append(self, event, actor, approval_id=None, **details):
        entry = {
            "seq": len(self.entries) + 1,
            "at": self.clock.fmt(self.clock.now()),
            "event": event,
            "actor": actor,
            "approval_id": approval_id,
            "details": copy.deepcopy(details),
            "prev_hash": self.entries[-1]["hash"] if self.entries else GENESIS,
        }
        entry["hash"] = entry_hash(entry)
        self.entries.append(entry)
        return entry

    def head(self):
        return self.entries[-1]["hash"] if self.entries else GENESIS

    def anchor(self):
        self.anchors.append((len(self.entries), self.head()))
        return self.anchors[-1]

    def events(self, approval_id=None):
        return [e["event"] for e in self.entries if approval_id is None or e["approval_id"] == approval_id]


def verify(entries, anchors=()):
    """Return a list of problems as (seq, reason). An empty list means the log verifies."""
    problems = []
    prev = GENESIS
    for i, e in enumerate(entries, start=1):
        if e.get("seq") != i:
            problems.append((i, f"sequence gap: expected seq {i}, found {e.get('seq')}"))
        if e.get("prev_hash") != prev:
            problems.append((i, "prev_hash does not match the previous entry"))
        if entry_hash(e) != e.get("hash"):
            problems.append((i, "entry hash does not match its contents"))
        if problems:
            break                       # nothing after the first break in the chain can be trusted
        prev = e.get("hash")
    for seq, anchored in anchors:
        if seq > len(entries):
            problems.append((seq, "anchored entry is missing (log truncated)"))
        elif entries[seq - 1].get("hash") != anchored:
            problems.append((seq, "hash differs from the anchored head"))
    return problems


def rehash_from(entries, start_index):
    """What an attacker with write access does after editing entry `start_index`: recompute the chain."""
    prev = entries[start_index - 1]["hash"] if start_index > 0 else GENESIS
    for e in entries[start_index:]:
        e["prev_hash"] = prev
        e["hash"] = entry_hash(e)
        prev = e["hash"]
