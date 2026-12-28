---
title: "Generative AI, LLMs, prompt engineering, and context engineering"
description: "Large language models changed what software can do and introduced new architecture decisions: LLM fundamentals, model choice, prompting, and context engineering."
---

Large language models (LLMs) changed what software can do and introduced a new set of architecture
decisions: managed versus self-hosted, open versus proprietary, model routing and fallback, cost per
token, latency versus accuracy. This section covers LLM fundamentals (tokens, context windows,
sampling, alignment, hallucination), those architecture decisions, and the practice of prompt and
context engineering, keeping the two clearly distinct.

## What you will learn here

- Explain tokenization, context windows, sampling parameters, and why models hallucinate
- Make model selection, hosting, routing, and fallback decisions with cost and latency numbers
- Design prompts, structured outputs, and tool calls that can be tested and versioned
- Engineer context: select, prioritize, truncate, and retrieve what the model needs

**Prerequisites:** [AI and ML foundations](../ai-and-machine-learning/index.md).

## Lessons

- [LLM fundamentals](./llm-fundamentals.md): how large language models turn text into tokens, predict the next token, and are trained and tuned, and why tokens, context windows, sampling, and hallucination shape every design.
- [LLM architecture decisions](./llm-architecture-decisions.md): choosing how to host, select, route, and govern LLMs: managed versus self-hosted, open versus proprietary, model gateways, cascades and fallback, residency, and version lifecycle.
- [Prompt and context engineering](./prompt-and-context-engineering.md): prompt engineering designs the instructions; context engineering selects, orders, compresses, and budgets everything else the model sees, then validates what comes back.
