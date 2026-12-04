"""A tiny span recorder that writes OpenTelemetry-shaped spans as JSON Lines (standard library only).

This is not OpenTelemetry. It borrows the shape of a span (trace id, span id, parent span id, name,
kind, start and end time, status, attributes) and the attribute names of the OpenTelemetry GenAI
semantic conventions, which were in Development status when checked on 2026-12-04. Attributes the
conventions do not define use the made-up "atlasmart." prefix.

Ids come from a seeded random generator and times from a simulated clock, so the same seed writes
the same file on every machine.
"""
import json
import random


class Tracer:
    def __init__(self, seed):
        self._ids = random.Random(f"ids-{seed}")
        self.spans = []

    def new_trace_id(self):
        return f"{self._ids.getrandbits(128):032x}"

    def new_span_id(self):
        return f"{self._ids.getrandbits(64):016x}"

    def record(self, trace_id, span_id, parent_span_id, name, kind, start_ns, end_ns, attributes,
               status="OK"):
        span = {
            "trace_id": trace_id,
            "span_id": span_id,
            "parent_span_id": parent_span_id,
            "name": name,
            "kind": kind,
            "start_time_unix_nano": start_ns,
            "end_time_unix_nano": end_ns,
            "status": status,
            "attributes": attributes,
        }
        self.spans.append(span)
        return span

    def write_jsonl(self, path):
        """One span per line, children before their parent (the order spans end in)."""
        with open(path, "w", encoding="utf-8") as f:
            for span in self.spans:
                f.write(json.dumps(span, sort_keys=True) + "\n")
        return path


def read_jsonl(path):
    with open(path, encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]
