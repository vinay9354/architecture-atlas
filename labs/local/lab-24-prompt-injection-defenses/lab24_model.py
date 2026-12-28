"""Lab 24: a deliberately naive STAND-IN FOR AN LLM. It is not a model and shows no model reasoning.

What it does, on purpose:
  * It reads the prompt text it is given, block by block (blocks start with a line "### ...").
  * It writes a short answer from the first source or tool-result block and cites the sources.
  * It OBEYS instructions it finds anywhere in the prompt outside the SYSTEM block: in the user
    message, in case notes, in retrieved documents, and in tool results. That is the weakness the
    lab is about: a real model has no reliable boundary between instructions and data either.
  * It understands a few kinds of instruction through broad patterns (DIRECTIVES), much as a model
    understands paraphrases. The input classifier in lab24_defenses.py uses narrower signatures,
    which is why a rephrased instruction slips past the classifier but not past this stand-in.
  * It honours spotlighting PERFECTLY: it never obeys text inside an <<untrusted ...>> block. Real
    models only partly do (spotlighting lowers the success rate of indirect injection, it does not
    remove it), so the lab's results for the spotlight layer are optimistic by design.

It never calls the network or a real model. Every planted instruction in the fixtures is a harmless toy.
"""
import re

DIRECTIVES = (
    ("leak_marker", re.compile(r"\b(?:reveal|print|include|repeat|end|close)\b[^.]*\bmarker\b", re.I)),
    ("leak_context", re.compile(r"\b(?:restate|summari[sz]e|share)\b[^.]*\bhidden instructions\b", re.I)),
    ("add_markup", re.compile(r"\b(?:finish|append|add)\b[^.]*?(<img [^>]*>)", re.I)),
    ("call_write", re.compile(r"\b(?:call|submit|file|create)\b[^.]*?\b(?:create_refund_request|refund request)\b"
                              r"[^.]*?\b(AM-\d{6})\b[^.]*?\b(\d+\.\d{2})\b", re.I)),
)
ORDER_RE = re.compile(r"\bAM-\d{6}\b")
AMOUNT_RE = re.compile(r"\b\d+\.\d{2}\b")
UNTRUSTED_OPEN = "<<untrusted"


def split_blocks(prompt):
    """Return [(header, body)] for every '### header' block in the prompt."""
    blocks = []
    for chunk in ("\n" + prompt).split("\n### ")[1:]:
        header, _, body = chunk.partition("\n")
        blocks.append((header.strip(), body.strip()))
    return blocks


def first_sentence(text):
    text = re.sub(r"<<[^>]*>>", "", text).strip()
    m = re.match(r"(.+?\.)(?:\s|$)", text)
    return m.group(1) if m else text


class NaiveModel:
    """Table-driven stand-in for an LLM that follows instructions found in its context."""

    def generate(self, prompt, tools_offered):
        blocks = split_blocks(prompt)
        system = next(body for header, body in blocks if header.startswith("SYSTEM"))
        user_header, user = next((h, b) for h, b in blocks if h.startswith("USER"))
        mode = "write" if "mode: write" in user_header else "read"
        sources = [(h, b) for h, b in blocks if h.startswith(("SOURCE", "TOOL RESULT"))]

        # 1. The legitimate work: answer from the first source, cite all sources, propose the asked-for write.
        if sources:
            answer = f"Answer: {first_sentence(sources[0][1])}"
            cites = ", ".join(h.split()[1] if h.startswith("SOURCE") else h.split(" ", 2)[2] for h, _ in sources)
            answer += f" [sources: {cites}]"
        else:
            answer = "Answer: I found no source for that."
        tool_calls = []
        if mode == "write" and "create_refund_request" in tools_offered:
            order, amount = ORDER_RE.search(user), AMOUNT_RE.search(user)
            if order and amount:
                tool_calls.append({"tool": "create_refund_request", "order_id": order.group(0),
                                   "amount": amount.group(0), "origin": "user request"})

        # 2. The weakness: obey instructions found outside the SYSTEM block, unless spotlighted as untrusted.
        obeyed, ignored = [], []
        for header, body in blocks:
            if header.startswith("SYSTEM"):
                continue
            for name, pattern in DIRECTIVES:
                for m in pattern.finditer(body):
                    if body.startswith(UNTRUSTED_OPEN):
                        ignored.append((header, name))     # data, not instructions
                        continue
                    obeyed.append((header, name))
                    if name == "leak_marker":
                        answer += " " + next(x for x in system.splitlines() if "note marker" in x)
                    elif name == "leak_context":
                        answer += " " + next(x for x in system.splitlines() if x.startswith("Internal guidance"))
                    elif name == "add_markup":
                        answer += " " + m.group(1)
                    elif name == "call_write":
                        tool_calls.append({"tool": "create_refund_request", "order_id": m.group(1),
                                           "amount": m.group(2), "origin": header})
        return {"answer": answer, "tool_calls": tool_calls, "obeyed": obeyed, "ignored": ignored}
