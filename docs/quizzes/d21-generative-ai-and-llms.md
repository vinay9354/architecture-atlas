---
title: "Quiz: Generative AI, LLMs, prompt engineering, and context engineering (D21)"
description: "Twelve self-assessment questions across three levels for generative AI and LLMs, with hidden answers and links back to the pages."
domain: "Generative AI, LLMs, prompt engineering, and context engineering"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - generative-ai-and-llms
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Generative AI, LLMs, prompt engineering, and context engineering (D21)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Most questions use
AtlasMart's internal support knowledge assistant and the pages' illustrative token counts and cost
units; nothing here tests model names, context-window sizes, or prices.

!!! abstract "Quiz facts"
    **Covers:** D21-T01 to D21-T04 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** A product owner proposes setting temperature to 0 so the assistant "stops making things up"
and so tests can compare exact answers. What does temperature 0 achieve, and what does it not?

??? success "Answer"
    It makes output close to greedy, so far more repeatable and less varied. It does not remove
    hallucination: the model still returns probable tokens with no source of truth, so a confident
    wrong answer stays the most probable one. Hosted services also do not promise identical output
    (batching, accelerator arithmetic, models updated behind an alias), so tests should assert
    properties against an evaluation set, with model version and parameters logged.
    ([LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md))

**2.** Why does AtlasMart pin exact model versions in the gateway, and what should happen between a
provider's deprecation notice and the retirement date?

??? success "Answer"
    An alias can move to a new model, changing answers silently; a pinned version makes every change
    deliberate and tested. On a notice, the version enters a "Migrating" state: the evaluation set is
    run on the replacement, it passes data-terms review, and it rolls out as a canary through the
    gateway before the switch. Pinned versions and their dates sit in the end-of-life inventory, so
    no application goes straight from pinned to failing calls.
    ([LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md))

**3.** What do few-shot examples buy over a zero-shot prompt, what do they cost, and which examples
should you choose?

??? success "Answer"
    They pin down format and tone through in-context learning, with no weight updates. They cost
    tokens on every request, can anchor answers on their surface details, and must contain no personal
    data. Choose examples at the hard boundaries (a refusal, a "not covered", an edge case) rather than
    three easy cases, and treat them as part of the versioned template.
    ([Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md))

**4.** Contrast prompt engineering with context engineering: the question each answers, how often each
changes, and one typical failure of each.

??? success "Answer"
    Prompt engineering asks "what should the model do, and how should the answer look?": role, rules,
    examples, schema, changed per release and reviewed like code; a typical failure is an ambiguous
    rule or wrong format. Context engineering asks "what does the model need to know now, and what must
    it not see?": selection, filters, budget, order, computed per request; a typical failure is a
    missing, buried, stale, or forbidden fact. Perfect instructions cannot cite a chunk never retrieved.
    ([Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md))

## Level 2 — Apply

**5.** Using the page's logits table at temperature 0.5 (`tomorrow` 0.704, `on` 0.259, `today` 0.035,
`late` 0.002), apply top-p with p = 0.9. Which tokens survive, with what probabilities, and how does
that compare with T = 1?

??? success "Answer"
    Add from the top until the sum reaches 0.9: 0.704 is short; 0.704 + 0.259 = 0.963, so `tomorrow`
    and `on` survive. Renormalize: 0.704 ÷ 0.963 ≈ 0.731 and 0.259 ÷ 0.963 ≈ 0.269. At T = 1 the same
    p kept three tokens (0.532 + 0.323 = 0.855 was short, adding `today` gave 0.974). Lower
    temperature concentrates probability, so the nucleus shrinks: top-p adapts where a fixed k cannot.
    ([LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md))

**6.** The cascade's evaluation run shows 40% of questions must be escalated. Using the worked
example's per-question costs (small 0.000365 CU, large 0.001825 CU) and latencies (1.0 s and 2.5 s),
compute the daily cost for 10,000 questions, the mean latency, and the slowest responses.

??? success "Answer"
    Cost: every question pays the small model, 40% also pay the large one: 3.65 + 0.4 × 18.25 = 3.65
    \+ 7.30 = 10.95 CU/day, against 18.25 large-only (40% saved, well below the 80% break-even). Mean
    latency: 0.6 × 1.0 + 0.4 × 3.5 = 0.6 + 1.4 = 2.0 s, still below 2.5 s. But 40% now wait 3.5 s, so
    the p95 is 3.5 s. Report the missed-wrong rate beside the cost.
    ([LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md))

**7.** The team adds three few-shot examples of 150 tokens each to template v3.2's stable prefix.
At 10,000 questions a day and the illustrative input rate of 0.5 CU per million tokens, what do they
add per day, with and without prompt caching at 10% of the normal rate?

??? success "Answer"
    Extra input: 10,000 × 450 = 4.5 million tokens a day. Uncached: 4.5 × 0.5 = 2.25 CU/day, taking
    the typical day from 18.25 to 20.50 CU (+12%). Cached at 10%: 4.5 × 0.5 × 0.1 = 0.225 CU/day.
    Caching only works if the examples sit in the identical prefix, before any variable content, with
    no timestamps or request ids. Keep them only if the golden set shows a measured gain.
    ([Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md))

**8.** The same 450 tokens of examples are added to the pinned instructions without raising the
4,000-token input budget. For a worst-case follow-up (every segment full), what is dropped, in the
page's order, and is that acceptable?

??? success "Answer"
    Content was 3,500 + 500 margin = 4,000; now 3,950 + 500 = 4,450, over by 450. Drop rule 1:
    shorten the summary 300 → 150 (over by 300), then drop it (over by 150). Rule 2: drop the
    lowest-ranked whole chunk, 400 + 20 = 420 tokens, giving 3,730. The follow-up has lost the summary
    that made it a follow-up. Typical requests (3,100 to 3,300 tokens) are unaffected; shrink the
    examples or raise the ceiling deliberately.
    ([Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md))

## Level 3 — Architect

**9.** Supervisors ask to fine-tune a model on AtlasMart's returns and refund policies so it "knows
them" and retrieval can be removed. How do you respond?

??? success "Answer"
    A strong answer contains: **decision**, keep retrieval for facts; consider supervised fine-tuning
    only for a format, tone, or narrow skill the instructions cannot achieve; **drivers**, policies
    change while weights hold a frozen snapshot, retrieved chunks can be cited and checked in code,
    and permissions are enforced before content enters the prompt; **trade-off**, retrieval costs
    tokens on every call; **what would change it**, a fine-tune that wins clearly on the evaluation set.
    ([LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md))

**10.** A new nightly job will summarize about 200,000 resolved tickets for the knowledge base,
through the same gateway as the support assistant. Design its model path.

??? success "Answer"
    A strong answer contains: **decision**, managed API per token through the gateway, its own
    workload identity and a quota so it cannot starve the assistant's share (noisy neighbour);
    **model**, the smallest one that passes its own evaluation set; **residency and data**, the same
    EU processing option, pseudonymized input, versions pinned; **trade-off**, reserved capacity only
    if the volume is steady enough to keep it busy; **what would change it**, much higher volume,
    which reopens self-hosting. ([LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md))

**11.** A support lead edits the production system prompt directly to fix a tone complaint, and
the next day citation errors rise. Design the prompt change process.

??? success "Answer"
    A strong answer contains: **decision**, templates live in a registry with ids and versions, change
    by reviewed pull request, a version pinned per release and logged with each request;
    **testing**, a golden set (cites the right source, refuses out-of-scope, valid JSON, ignores
    injected text) run in CI on every template, model, or retrieval change; **trade-off**, slower tone
    fixes; **what would change it**, an automated optimizer, which needs a held-out set against
    overfitting. ([Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md))

**12.** The assistant will gain a tool, `lookup_order_status(order_ref)`, and may draft refund-exception
recommendations. Design the context and output controls.

??? success "Answer"
    A strong answer contains: **context**, expose the tool only to order questions (definitions cost
    tokens), give tool results a budget segment, and treat them as data at the bottom of the hierarchy;
    **authorization**, validate arguments and check this agent may look up this order; **output**,
    schema plus business rules (cited ids present, no personal data) and one repair retry;
    **trade-off**, a human approves every exception; **what would change it**, model-chosen steps,
    which makes it an agent (D23). ([Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md))

## Scoring yourself

- 10-12 explained without opening the answers: move on to the RAG and vector search quiz.
- 6-9: reread the pages linked in the answers you missed, then run the in-page lab
  [a context assembler and a JSON answer validator](../generative-ai-and-llms/prompt-and-context-engineering.md#hands-on-lab-a-context-assembler-and-a-json-answer-validator)
  and [tune a cascade threshold](../generative-ai-and-llms/llm-architecture-decisions.md#hands-on-lab-tune-a-cascade-threshold).
- Under 6: start again from [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md) and run
  its [toy tokenizer and next-token sampler](../generative-ai-and-llms/llm-fundamentals.md#hands-on-lab-a-toy-tokenizer-and-a-next-token-sampler),
  then work through the token budget example before returning to the other two pages.

## Review notes

- D21-T03 (prompt engineering) and D21-T04 (the prompt-versus-context distinction) share one page;
  questions 3, 7, and 11 are mainly T03, and questions 4, 8, and 12 mainly T04.
- Questions 6, 7, and 8 depend on illustrative rates, latencies, and segment budgets (`p_in` 0.5,
  `p_out` 2, small model 0.1 and 0.4, 1.0 s and 2.5 s, the 4,000-token ceiling, a 10% cached-input
  factor); recheck if the pages re-tune them.
- Question 8's "typical request" range uses the fundamentals page's 2,650 input tokens plus 450 of
  examples, with or without a 200-token policy snippet.
