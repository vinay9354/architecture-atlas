"""Move one fictional depot's receipts between two in-memory shards. No I/O except stdout."""
import argparse
from collections import Counter
from dataclasses import dataclass, field


@dataclass
class Shard:
    name: str
    writable: bool = False
    receipts: list[str] = field(default_factory=list)
    position: int = 0

    def write(self, receipt):
        if not self.writable:
            return "refresh route"
        if receipt in self.receipts:
            return "already saved"
        self.receipts.append(receipt)
        self.position += 1
        return "saved"

    def snapshot(self, name):
        # The copy and its position describe the same instant in this single-threaded model.
        return Shard(name, receipts=self.receipts.copy(), position=self.position)

    def apply(self, position, receipt):
        if self.writable:
            raise ValueError("cannot replay into a serving writer")
        if position <= self.position:
            return "already applied"
        if position != self.position + 1:
            raise ValueError("gap in the ordered stream")
        # Applying the record and advancing the position are one indivisible model event.
        self.receipts.append(receipt)
        self.position = position
        return "applied"


def promote(old, new):
    if old.writable or new.writable:
        raise ValueError("fence the writer first")
    if old.position != new.position:
        raise ValueError("target behind final position")
    if old.receipts != new.receipts:
        raise ValueError("contents differ at the same position")
    new.writable = True


def audit(confirmed, shard):
    counts = Counter(shard.receipts)
    return (sorted(confirmed - counts.keys()),
            sorted(r for r, n in counts.items() if n > 1),
            sorted(counts.keys() - confirmed))


SCENARIOS = ("safe", "early", "repeat", "rollback", "reverse")


def simulate(scenario):
    if scenario not in SCENARIOS:
        raise ValueError("unknown scenario")
    old = Shard("A", writable=True)
    confirmed = set()  # The client's receipts, independent of either shard's contents.
    trace = []

    def send(shard, receipt):
        reply = shard.write(receipt)
        if reply in ("saved", "already saved"):
            confirmed.add(receipt)
        trace.append(f"{shard.name} {receipt}: {reply}")

    send(old, "R1")
    send(old, "R2")
    new = old.snapshot("B")
    trace.append(f"snapshot at {new.position}; A still owns writes")
    send(old, "R3")
    new.apply(3, "R3")
    send(old, "R4")  # The in-flight write commits before A closes the gate.
    old.writable = False
    trace.append(f"fence A at {old.position}; B has applied through {new.position}")

    if scenario == "early":
        new.writable = True  # Deliberately skip the catch-up and promotion checks.
        trace.append("switched early")
    else:
        if scenario == "repeat":
            # The broken receiver appends a redelivered event, despite its saved position.
            new.receipts.append("R3")
        else:
            trace.append(f"redeliver position 3: {new.apply(3, 'R3')}")
        new.apply(4, "R4")
        try:
            promote(old, new)
        except ValueError as error:
            if scenario != "repeat":
                raise
            trace.append(f"promotion blocked: {error}")
            return trace, new, audit(confirmed, new)

    send(old, "R5")  # A caller with an old route gets no success here.
    send(new, "R5")
    if scenario != "early":
        send(new, "R4")  # A retry of the original request, not another receipt.
    if scenario in ("rollback", "reverse"):
        new.writable = False
        if scenario == "reverse":
            old.apply(new.position, new.receipts[-1])  # Only R5 was written on B.
            promote(new, old)
            trace.append("reverse stream caught up; restored A")
        else:
            old.writable = True  # Deliberately route back to a stale copy.
            trace.append("restored A without reverse catch-up")
        return trace, old, audit(confirmed, old)
    return trace, new, audit(confirmed, new)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scenario", choices=SCENARIOS)
    args = parser.parse_args()
    trace, shard, (missing, duplicates, unexpected) = simulate(args.scenario)
    print(*trace, sep="\n")
    print(f"audit {shard.name} ({'writer' if shard.writable else 'not promoted'}):", *shard.receipts)
    for label, values in (("missing", missing), ("duplicates", duplicates), ("unexpected", unexpected)):
        print(f"{label}: {', '.join(values) or 'none'}")


if __name__ == "__main__":
    main()
