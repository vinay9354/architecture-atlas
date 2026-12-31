---
title: "Glossary: AI platforms, evaluation, and safety"
description: "62 terms, each with one short definition."
sidebar_label: "AI platforms, evaluation, and safety"
sidebar_position: 34
---

## GPU (accelerator)

A processor with thousands of simple cores that apply the same instruction to many values at once, with its own high-bandwidth memory.

## High-bandwidth memory (HBM)

A GPU's main memory, holding the weights and KV cache read on every step; much slower to reach than on-chip memory.

## Tensor parallelism

Splitting each layer's weight matrices across GPUs, which exchange partial results inside every layer.

## Pipeline parallelism

Placing consecutive groups of layers on different GPUs and streaming micro-batches through them.

## Sharded data parallelism (ZeRO, FSDP)

Data parallelism in which optimizer state, gradients, and optionally weights are partitioned across workers instead of copied to each.

## GPU partitioning and time-slicing

Splitting one GPU into isolated hardware instances, versus interleaving several workloads on one GPU with no memory or fault isolation.

## Device plugin (Kubernetes)

A vendor component that advertises hardware to the kubelet as a whole-number extended resource that Pods request.

## Dynamic Resource Allocation (DRA)

The Kubernetes API in which Pods claim devices by attributes through ResourceClaims, matched against DeviceClasses and driver-published ResourceSlices.

## Prefill and decode

The two phases of generation: processing the whole prompt in one parallel pass, then producing one output token per step.

## KV cache

Stored attention keys and values for tokens already processed, reused for each new token instead of being recomputed.

## Paged KV cache

A KV cache split into fixed-size blocks allocated on demand through a per-sequence block table, so memory is not reserved for the longest possible sequence.

## Continuous batching

Scheduling at every decode step, so requests join and leave a running batch without waiting for the whole batch to finish.

## Time to first token (TTFT)

The time from sending a request to receiving its first output token, covering queueing and prefill.

## Inter-token latency (ITL)

The gap between consecutive output tokens of one streamed response.

## Quantization (inference)

Storing weights, activations, or the KV cache in fewer bits to save memory and bandwidth, at some cost in accuracy.

## Speculative decoding

A cheap draft proposes several tokens and the large model verifies them in one pass, without changing the output distribution.

## Inference engine

The component that runs a model on accelerators with serving-grade scheduling: batching, KV-cache management, and optimized kernels.

## Inference gateway (endpoint picker)

A proxy that picks a model-server endpoint from metrics the servers report, such as queue length or prefix-cache contents.

## Scale to zero

Letting a deployment drop to no replicas when idle, at the cost of a cold start on the next request.

## LLMOps

The practice of versioning, testing, releasing, and monitoring prompts, model pins, retrieval settings, and guardrails for applications built on large language models.

## GenAIOps

LLMOps widened to cover agents, tools, multimodal pipelines, and the policies around them.

## Release bundle (AI)

The versioned set of everything that decides an AI feature's behaviour (model pin, prompt versions, retrieval configuration, tool manifest, guardrail policy), released and rolled back as one unit.

## Prompt registry

A store of prompt templates with immutable versions and movable aliases that applications resolve at run time.

## Agent registry

A catalogue of deployed agents recording owner, version, tool grants, limits, and approval status.

## Model route

One provider, model version, processing region, and prompt variant that a gateway can send a use case's request to.

## Semantic cache

A cache that returns a stored answer when a new request's embedding is close enough to an earlier one, rather than identical.

## Token reservation

Holding a call's maximum possible cost against a budget before the call, then settling it to the provider-reported usage afterwards.

## Quota ledger

A record of how much of each provider quota has been promised to teams as limits.

## Golden set

A curated, versioned set of realistic evaluation cases with expected outcomes or sources, used to compare system versions offline.

## LLM-as-a-judge

Using a language model with a written rubric to grade another model's output.

## Judge calibration

Measuring a judge model's agreement with human labels and adjusting the rubric or judge until it is fit for its purpose.

## Evaluation gate (release gate)

A pipeline step that blocks a release unless it meets rules, agreed before the run, on a versioned evaluation set.

## Must-pass case

An evaluation case, usually safety-related, whose single failure blocks a release regardless of aggregate scores.

## Data contamination (evaluation)

Evaluation cases, or near copies, that leaked into training data or prompts, so scores overstate quality. See [What belongs in training data](../learn/generative-ai/what-belongs-in-training-data.mdx).

## Paired bootstrap

Resampling the same cases with replacement for both versions to estimate the uncertainty of their score difference.

## Perplexity

The exponential of the average negative log-probability a model assigns to each token of a text; lower means the text was less surprising to the model.

## pass^k

The probability that all k independent attempts at the same agent task succeed; a measure of consistency rather than best-case ability.

## Content capture

Recording prompts, responses, tool arguments, and tool results in telemetry, usually off by default and stored separately with masking.

## Context utilization

A call's input tokens as a share of the context budget the application allows for that call.

## Jailbreak

Prompt injection whose goal is to make a model ignore its safety behaviour.

## Spotlighting

Marking untrusted input with delimiters, interleaved markers, or an encoding so the model can tell where it came from.

## Hidden context exposure

Extraction of context the user does not see, such as the system prompt, tool schemas, or guardrail rules.

## RAG poisoning

Planting or altering documents in an indexed corpus so that retrieval steers answers.

## Membership inference

Deciding from a model's outputs whether a particular record was in its training data.

## Model inversion

Reconstructing training inputs, or their sensitive attributes, from a model's outputs or stored embeddings.

## AI bill of materials (AI-BOM)

An inventory of the models, datasets, adapters, and tools a system uses, with source, version, hash, and licence.

## Kill switch (AI)

A central control that immediately stops AI traffic for a chosen use case, model, tool, or tenant.

## Risk tier (AI use case)

A category assigned to an AI use case that decides which reviews, evidence, and runtime controls it needs.

## AI RMF

NIST's voluntary framework of outcomes for managing AI risk, organized into the functions Govern, Map, Measure, and Manage.

## Profile (AI RMF)

A tailoring of the AI RMF's outcomes to a use case, sector, technology, or point in time.

## TEVV

Test, evaluation, verification, and validation of AI systems.

## Confabulation

NIST's term for confidently stated false content produced by a generative AI system.

## Residual risk

The risk left after controls are applied, compared against the organization's tolerance.

## Reasoning model

A model trained to generate intermediate reasoning before answering, usually spending more output tokens and time per answer.

## Test-time compute

Compute spent at inference to improve an answer, for example by longer reasoning or several sampled attempts.

## Small language model (SLM)

A cheaper, faster model aimed at narrow tasks, often run alongside a larger model behind a router.

## Knowledge distillation

Training a small student model to imitate the outputs of a larger teacher model. See [Adapting a model to your task](../learn/generative-ai/adapting-a-model.mdx).

## Catastrophic forgetting

Loss of earlier abilities after a model is trained further on new data.

## Multimodal embedding model

A model that maps images and text into one vector space so either can retrieve the other.

## Layout-aware parsing

Document parsing that detects page blocks, their positions, and reading order, not just the text.

## Region citation

A citation to a bounding box on a specific page and revision of a document.

## Benchmark (AI)

A public set of tasks with a fixed way of scoring, used to compare models on those tasks. See [AI evaluation](../learn/generative-ai/ai-evaluation.mdx).
