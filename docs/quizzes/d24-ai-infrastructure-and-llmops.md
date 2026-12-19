---
title: "Quiz: AI infrastructure, model serving, and LLMOps/GenAIOps (D24)"
description: "Twelve self-assessment questions across three levels for AI infrastructure and LLMOps, with hidden answers and links back to the pages."
domain: "AI infrastructure, model serving, and LLMOps/GenAIOps"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - ai-infrastructure-and-llmops
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: AI infrastructure, model serving, and LLMOps/GenAIOps (D24)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use
AtlasMart's hosted-model traffic (19,000 calls and 35.35 CU a day at illustrative rates), the
illustrative 80 GB GPU, and the release gate from the D24 pages; nothing here tests product names,
benchmarks, or prices.

!!! abstract "Quiz facts"
    **Covers:** D24-T01 to D24-T04 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** Two teams want to share one GPU: each serves a small model with its own latency target. Explain
the difference between hardware partitioning (MIG) and time-slicing, and say which fits here.

??? success "Answer"
    MIG partitions a supported GPU into instances, each with dedicated compute and memory, so memory
    and faults are isolated in hardware, at the cost of fixed partition profiles. Time-slicing lets
    workloads interleave on one device with no memory or fault isolation: one workload can exhaust the
    shared memory or crash the context. Two teams with latency targets cross a trust boundary, so use
    MIG (if the models fit a profile); keep time-slicing for notebooks and one trusted owner.
    ([GPU infrastructure and distributed training](../ai-infrastructure-and-llmops/gpu-infrastructure-and-distributed-training.md))

**2.** In a design review someone says "we will stream the model". Name the two things that phrase can
mean, and explain which latency measurements token streaming improves and which it does not.

??? success "Answer"
    Token streaming (sending tokens to the caller as they are produced) or stream processing
    (event-driven inference that reads events from a queue and writes output to a store); say which.
    Token streaming improves time to first token as the user perceives it: AtlasMart's first words
    appear after about 1.0 s instead of about 3.5 s. It does not shorten total generation time, which
    is set by output length and inter-token latency, so the output cap still matters.
    ([Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md))

**3.** In a self-hosted LLM stack, which layer should own token batching, which should own replica
autoscaling, and which should own per-team token quotas? What goes wrong when ownership overlaps?

??? success "Answer"
    Batching belongs in the inference engine (it schedules tokens on the accelerator); scaling in the
    Kubernetes serving layer (on queue depth and KV utilization); per-team quotas in the gateway, which
    sees every caller across all backends including hosted fallbacks, while engines know nothing of
    teams or budgets. Overlap produces "two schedulers fighting": a server batching around an engine
    that already batches, or two autoscalers on the same pods. One owner per responsibility.
    ([Serving technologies compared](../ai-infrastructure-and-llmops/serving-technologies-compared.md))

**4.** Distinguish MLOps, LLMOps, and GenAIOps by what each versions and releases, and explain why the
release unit for most LLM features is a configuration bundle rather than model weights.

??? success "Answer"
    MLOps versions data, features, training code, and trained model artifacts. LLMOps versions
    prompts, the model pin, decoding parameters, retrieval configuration, and guardrail rules.
    GenAIOps adds agents, tools, multimodal pipelines, and their policies. Most organizations never
    train the large model, so behaviour changes come from configuration that changes independently;
    the bundle captures every part's version under one alias so a change can be gated and rolled back.
    ([AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md))

## Level 2 — Apply

**5.** AtlasMart considers adapting the illustrative 8-billion-parameter model (`Ψ = 8 × 10^9`) on
2.4 × 10^8 training tokens, on 80 GB GPUs at 4 × 10^14 FLOP/s and MFU 0.4. Show whether a full
fine-tune fits one GPU, what fits instead, and how many GPU-hours one run needs.

??? success "Answer"
    Mixed-precision Adam needs 16 bytes per parameter: 16 × 8 × 10^9 = 128 GB plus activations, so
    plain data parallel does not fit 80 GB. ZeRO stage 3 or FSDP over 4 GPUs: 128 ÷ 4 = 32 GB plus
    activations, which fits with activation checkpointing. LoRA: 2Ψ + 16 × 0.005Ψ = 16 + 0.64 GB, one
    GPU. Compute 6ΨD = 6 × 8×10^9 × 2.4×10^8 = 1.152 × 10^19 FLOPs; ÷ (1.6×10^14 × 3,600) = 20
    GPU-hours, 20 × 40 = 800 CU per run (an upper bound for LoRA).
    ([GPU infrastructure and distributed training](../ai-infrastructure-and-llmops/gpu-infrastructure-and-distributed-training.md))

**6.** Support asks to raise the answer cap from 300 to 600 tokens. Using the page's latency budget
(retrieval 300 ms, gateway 20 ms, TTFT 700 ms, decode 100 tokens/s), what happens to first words and
to a full-length answer, and which timeout setting must change?

??? success "Answer"
    First words are unchanged at 300 + 20 + 700 ≈ 1.0 s. A full-length answer goes from a 3,000 ms
    decode (≈ 4.0 s total) to 600 ÷ 100 = 6,000 ms, so 300 + 20 + 700 + 6,000 ≈ 7.0 s. The idle-based
    stream timeout (no token for 5 s) still works, but the total ceiling, set just above 4 s, must
    rise above 7 s or long answers are truncated. Output length dominates latency and cost, so the
    cap is a control on both; ask whether the longer answers earn it.
    ([Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md))

**7.** At the busiest hour (15% of daily traffic) AtlasMart sends 1,500 RAG calls of about 3.2 s and
1,350 agent calls of about 2.7 s. Estimate the sequences in flight and the break-even factor for two
self-hosted GPUs, and say what the first number implies.

??? success "Answer"
    Little's Law: 1,500 ÷ 3,600 × 3.2 ≈ 1.3 and 1,350 ÷ 3,600 × 2.7 ≈ 1.0, so about two sequences are
    generating at any moment. Two always-on GPUs at 40 CU per GPU-hour cost 2 × 24 × 40 = 1,920 CU a
    day against 35.35 CU hosted: break-even near 1,920 ÷ 35.35 ≈ 54 times today's tokens, and only if
    measured per-GPU throughput could carry that peak. Two sequences means tiny batches, far below
    what continuous batching can use, so dedicated GPUs would sit mostly idle.
    ([Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md))

**8.** One release-gate bundle evaluation uses 2,995,000 input and 180,000 output tokens. Compute the
cost per gate run and per month at 40 runs, then at 80 runs, against 1,060 CU a month of production
tokens.

??? success "Answer"
    One bundle: 2.995 × 0.5 + 0.18 × 2 ≈ 1.50 + 0.36 = 1.86 CU. Each run scores current and candidate,
    so 3.72 CU. At 40 runs: 3.72 × 40 ≈ 149 CU a month, about 14% of 1,060. At 80 runs: about 298 CU,
    about 28%. Still cheaper than shipping a citation regression, but worth controlling: cap judge
    output length, and do not cache results across runs to save money, because provider and judge
    drift is exactly what re-scoring both bundles in one run guards against.
    ([AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md))

## Level 3 — Architect

**9.** A product manager asks to fine-tune an open-weight model on 200,000 resolved tickets so answers
"sound like our best agents". Give your recommendation and what a strong answer contains.

??? success "Answer"
    Recommendation: probably not now. Drivers: fine-tuning teaches style and format, which prompts
    and curated examples fix more cheaply, while facts change monthly and belong in retrieval with
    citations; tickets hold personal data a model can memorize, and erasure would mean retraining;
    training is affordable once (about 4,000 CU for five runs) but serving on two always-on GPUs is
    1,920 CU a day, about 54 times the hosted bill; no one runs GPUs on call. Revisit when the
    evaluation set shows a win prompting cannot reach and volume has grown well over an order of
    magnitude, or a managed EU fine-tuning option exists.
    ([GPU infrastructure and distributed training](../ai-infrastructure-and-llmops/gpu-infrastructure-and-distributed-training.md))

**10.** Suppose the GPU inference evaluation does conclude "self-host". How would you run the
technology selection so that the decision survives review?

??? success "Answer"
    Fill the layer table first (gateway, Kubernetes serving layer, model server, inference engine,
    enablement, lifecycle) and compare only within a layer, never an engine against a platform. Test
    candidates with AtlasMart's own model, prompts, output lengths, and latency objectives, not vendor
    charts. Record each project's status and licence on the decision date in the ADR. Keep the
    existing gateway as the single entry point with the hosted API as fallback. Accept new costs:
    weights as a supply-chain artifact stored in the EU region, the same release gate for quantized
    variants, and GPU on-call. Would change: managed endpoints that meet residency remove most layers.
    ([Serving technologies compared](../ai-infrastructure-and-llmops/serving-technologies-compared.md))

**11.** During a sale the hosted provider starts returning 429s and timeouts. Design the gateway's
behaviour so users keep getting answers without quietly breaking quality or residency.

??? success "Answer"
    The gateway, not the application, walks a degradation ladder: one jittered retry under a retry
    budget (a retry repeats token cost, and a 429 means back off, respecting retry-after hints), then
    failover to a second deployment of the same pinned model in the same region, then fallback to a
    different model only if it is in the evaluation set and meets the same residency, then a degraded
    answer (search results, no generation). Streams in progress restart and tell the client.
    Per-team token quotas keep batch work from starving the support path. Trade-off: degraded answers
    during the event. Would change: a tested second provider with enough quota shortens the ladder.
    ([Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md))

**12.** Twelve internal teams want to build on AtlasMart's model gateway, RAG platform, and agent
runtime. What should the central AI platform provide, where is soft isolation enough, and what would
force hard isolation?

??? success "Answer"
    Provide a thin platform run as a product: the AI gateway with team identity on every call,
    per-team quotas and budgets, a model allowlist per data class, and an evaluated fallback; a prompt
    registry with aliases that only the pipeline moves; an evaluation service with the gate rules as
    code; agent and tool registries with owners, risk classes, and limits; a golden-path template.
    Soft isolation suffices for compute namespaces and a shared vector cluster with an index per
    corpus and pre-filtering. Hard isolation (dedicated indexes, keys, or clusters) is forced by a
    tenant with regulated data or contractual separation. Trade-off: a platform team to fund.
    ([AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md))

## Scoring yourself

- 10-12 explained without opening the answers: work through the
  [GPU inference cluster exercise](../system-design-exercises/gpu-inference-cluster.md) to apply the
  break-even method end to end.
- 6-9: reread the pages linked in the answers you missed, then compare two model versions with
  [Lab 25](../labs/lab-25-versioned-evaluation-dataset.md) to make the release gate concrete.
- Under 6: start again from
  [Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md) and
  redo its latency budget and Little's Law arithmetic by hand before moving on.

## Review notes

- Questions 5 to 8 depend on illustrative assumptions (the 80 GB GPU, MFU 0.4, 1 GPU-hour = 40 CU,
  TTFT 700 ms, 100 tokens/s, judge call sizes, 40 gate runs a month); re-check them if Phase 7C
  numbers are re-tuned.
- Question 6's 7.0 s and question 8's 80-run figures (about 298 CU, 28%) are derived here from the
  pages' inputs; the pages themselves state only the 300-token and 40-run cases.
- The model-serving review notes mention "about 2.3 sequences in flight" while the body says "about
  two" (1.3 + 1.0); question 7 uses the body's per-path figures.
