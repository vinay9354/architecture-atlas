"""Approximate token counting and cost units for Lab 23.

APPROXIMATE COUNTER, NOT A TOKENIZER. Real models use subword tokenizers, and the same text gives
different counts on different models, languages, and identifiers. Here one token is taken as four
characters, rounded up, so the lab needs no model and gives the same numbers everywhere. Use the
target model's own token counter, or the usage figures the provider returns, in a real system.

Cost is in cost units (CU) at the course's ILLUSTRATIVE rates, not real prices:
p_in = 0.5 CU and p_out = 2 CU per million tokens.
"""
import math

COUNTER_NAME = "approx-chars-div-4"     # recorded on every span so nobody mistakes it for a real count
CHARS_PER_TOKEN = 4

P_IN_CU_PER_MILLION = 0.5               # illustrative, not a price
P_OUT_CU_PER_MILLION = 2.0              # illustrative, not a price

# Per-task limits from the AtlasMart agent assumptions (Phase 7B)
MAX_MODEL_CALLS = 8
MAX_TOOL_CALLS = 12
MAX_TOTAL_TOKENS = 30_000


def approx_tokens(text):
    """Characters divided by four, rounded up; 0 for empty text."""
    return math.ceil(len(text) / CHARS_PER_TOKEN) if text else 0


def cost_cu(input_tokens, output_tokens):
    """Estimated cost in cost units at the illustrative rates."""
    return (input_tokens * P_IN_CU_PER_MILLION + output_tokens * P_OUT_CU_PER_MILLION) / 1_000_000
