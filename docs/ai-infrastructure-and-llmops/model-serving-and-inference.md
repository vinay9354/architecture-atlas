---
title: Model serving and inference
description: "How LLM inference is served: inference modes, prefill and decode, batching, KV cache, prefix caching, streaming, quantization, speculative decoding, autoscaling, routing, fallback, and quotas."
domain: "AI infrastructure, model serving, and LLMOps/GenAIOps"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D24-T02
prerequisites:
  - ML infrastructure
  - LLM fundamentals
  - LLM architecture decisions
tags:
  - ai-infrastructure-and-llmops
  - model-serving
  - llm-inference
  - kv-cache
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Model serving and inference

> Serving a large language model is not like serving a web page or a small classifier. Each request
> runs the model hundreds of times, holds a growing block of GPU memory while it does, and competes
> with every other request for the same accelerator. Batching, the KV cache, streaming, and the right
> scaling signals turn an expensive, memory-bound loop into a service with predictable latency.

!!! abstract "Page facts"
    **Level:** Intermediate (inference modes, endpoints, and streaming are Level 1; prefill and
    decode, batching, KV-cache arithmetic, quantization, and rate limits are Level 2; autoscaling
    signals, cache-aware routing, failover design, and the hosted-versus-self-hosted latency and cost
    reasoning for AtlasMart are Level 3) · **Status:** Draft · **Time:** 60-75 minutes ·
    **Last verified:** 2026-12-05

## Learning objectives

After this page you should be able to:

- Choose between real-time, batch, streaming, serverless, and dedicated inference, and say what an
  endpoint, a model server, and an inference engine each do.
- Explain why prefill and decode behave differently, and how request, dynamic, and continuous
  batching change throughput and tail latency.
- Size a KV cache from a formula with labelled assumptions; explain paged KV caches, prefix caching,
  quantization, and speculative decoding.
- Pick autoscaling signals, routing, failover, and quota rules for an LLM service, and build a latency
  budget from time to first token and output length.

## Prerequisites

- [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md) — inference modes for classical
  models, model endpoints, and why CPU utilization misleads an autoscaler.
- [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md) — tokens, context windows, and
  autoregressive generation with prefill and decode.
- [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md) — hosted
  versus self-hosted, the model gateway, routing, fallback, and cascades.

## The problem this solves

A hosted LLM API hides serving behind a price per token. Once you self-host, or even just set
timeouts and quotas sensibly for a hosted API, the mechanics show through. One answer is not one
computation: the model reads the prompt once and then runs once per output token, so a 250-token
answer is 250 sequential passes. Each in-flight request keeps attention state in accelerator memory,
and that memory, not arithmetic, usually limits how many requests one GPU can serve at once. Naive
serving (one request at a time, or fixed batches that wait for their slowest member) leaves an
expensive GPU mostly idle while users wait. Serving systems keep the accelerator busy without letting
any one user's latency explode, and scale, route, and fail over in ways that fit these workloads.

## What it is

**Model serving** is running a trained model behind an interface so that other software can request
predictions, with the properties of any production service: latency objectives, throughput,
availability, security, and cost control. For LLMs it has three layers:

| Layer | What it does | Examples of the category |
|---|---|---|
| Endpoint | Authenticated address and API in front of the model: auth, quotas, routing, versions | A managed model endpoint, the internal model gateway |
| Model server | Loads models, exposes HTTP or gRPC, health checks, metrics, request queues | A server process per replica on Kubernetes |
| Inference engine | Schedules tokens on the accelerator: batching, KV-cache memory, kernels | An LLM engine with continuous batching and a paged KV cache |

Products for each layer are compared on [Serving technologies compared](serving-technologies-compared.md);
this page covers the mechanisms they share. For LLMs the useful inference modes are:

| Mode | What it means for an LLM | Fits |
|---|---|---|
| Real-time (synchronous) | A user or service waits, usually reading a token stream | Assistants, chat, agent steps |
| Batch | A job submits many prompts and collects results later | Backlogs, offline evaluation, re-labelling a corpus |
| Streaming (event-driven) | A consumer reads events from a queue and writes model output to a store | Classifying tickets as they arrive, enrichment |
| Serverless | Capacity starts on demand and may scale to zero; pay per use, meet cold starts | Spiky, low-volume internal tools, prototypes |
| Dedicated | Reserved capacity (own GPUs or provisioned throughput), paid whether used or not | Steady high volume, strict isolation, custom weights |

"Streaming" means two things here: **token streaming** (sending tokens as they are produced) and
**stream processing** (event-driven inference). Say which one you mean in a review.

## Mental model

A GPU serving an LLM is a **kitchen with one very fast wok and limited counter space**. Reading the
order (prefill) is quick: the chef takes in the whole ticket at a glance. Cooking (decode) adds one
ingredient at a time per dish, but the wok tosses many dishes at once, so the kitchen is efficient
only when many dishes cook together. Each dish in progress occupies counter space (the KV cache).
Static batching serves no new table until every dish at the current one is done; continuous batching
starts a new dish the moment counter space frees up.

**Where the analogy breaks:** counter space for a dish does not grow as ingredients are added, but the
KV cache grows with every token. One long ticket does not slow a wok, whereas a long prefill delays
every decode in the same step unless the scheduler splits it. And no kitchen cooks a cheap "draft"
dish and keeps it only if the head chef would have made the same one, as speculative decoding does.

## Key terms

| Term | Meaning on this page |
|---|---|
| Inference | Using a trained model to produce outputs for new inputs (glossary term) |
| Model server / endpoint | A process that loads model artifacts and answers prediction requests / the authenticated address and API in front of it (glossary term) |
| Inference engine | The component inside a model server that schedules work on the accelerator: batching, KV-cache memory, kernels |
| Prefill | Processing all input tokens of a request in parallel to produce the first output token and fill the KV cache |
| Decode | Generating one output token per step for each running sequence, reusing the KV cache |
| KV cache | Stored attention keys and values for every token already processed, so decode steps do not recompute them |
| Continuous batching | Scheduling at the level of single decode steps so finished sequences leave and new ones join between steps |
| Prefix caching | Reusing the KV cache of an identical leading token sequence across requests; the hosted-API form is prompt caching (glossary term) |
| Time to first token (TTFT) | Time from sending a request to receiving its first output token: queueing plus prefill |
| Inter-token latency (ITL) | Time between consecutive output tokens of one response, set by the decode step time |
| Cold start | Delay before a new instance can serve, here dominated by loading weights onto the accelerator (glossary term) |
| Rate limiting / quota | Caps on requests and tokens per time window, per caller (glossary term) |
| Fallback (model) | Sending a request to an alternative deployment when the first choice errors or times out (glossary term) |

## How it works

### The request path

**Figure 1 — From caller to accelerator.** The same stages apply hosted or self-hosted; only who
operates each box changes.

```mermaid
flowchart TB
    C["Caller: assistant or agent runtime"] --> G["Model gateway:<br/>auth, quotas, routing, fallback"]
    G --> LB["Load balancer or inference gateway:<br/>picks a replica"]
    LB --> S1["Replica 1: model server"]
    LB --> S2["Replica 2: model server"]
    S1 --> Q["Request queue"]
    Q --> SCH["Engine scheduler:<br/>batching, KV-cache blocks"]
    SCH --> GPU["Accelerator:<br/>prefill and decode steps"]
    GPU -->|"tokens streamed back"| C
```

How to read it: the gateway decides *whether* and *where* a request may go; the load balancer
decides *which replica*; the engine scheduler decides *when* each token is computed. Latency
accumulates at every queue, and most tuning on this page happens inside the replica.

### Prefill and decode behave differently

[LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md#autoregressive-generation) showed
the two phases of generation. Their resource profiles are opposite:

- **Prefill** processes all `n_in` prompt tokens in one pass, in parallel, so the arithmetic units are
  busy: prefill is usually **compute-bound**. Its time grows with prompt length and decides most of
  the time to first token.
- **Decode** produces one token per sequence per step. Each step reads the weights and the sequence's
  KV cache from memory to do little arithmetic, so decode is usually **memory-bandwidth-bound**. The
  number of steps equals the output length.

Two consequences follow. **Batching helps decode far more than prefill**: one decode step for 32
sequences reads the weights once instead of 32 times. And **prefill and decode interfere**: a long
prompt arriving among other users' decoding stalls their next tokens. **Chunked prefill** splits long
prompts into pieces mixed with decode steps (Agrawal and colleagues, SARATHI, 2023; vLLM's tuning
guide describes it as balancing compute-bound prefill against memory-bound decode). Large deployments
go further with **prefill-decode disaggregation**: separate GPU pools per phase, with the KV cache
transferred between them, each sized for its own latency target (Zhong and colleagues, DistServe,
2024).

### Request, dynamic, and continuous batching

- **Request (static) batching.** A fixed set of requests runs together to completion. Fine for batch
  jobs, but in generation the batch lasts as long as its longest output: finished sequences sit idle
  and new arrivals wait.
- **Dynamic batching.** The server collects requests arriving within a short window (or up to a
  maximum size) and runs them together. It suits fixed-cost models such as classifiers and embedding
  models, where every request in the batch finishes together.
- **Continuous batching (iteration-level scheduling).** The scheduler re-forms the batch at every
  decode step: finished sequences leave and waiting ones join at once. Yu and colleagues introduced it
  as iteration-level scheduling in Orca (OSDI 2022), with selective batching of the operations that
  can be batched across sequences of different lengths. It is now the default in LLM engines.

**Figure 2 — Static versus continuous batching.** Four slots, one long and several short requests
(an illustration, not the lab trace).

```mermaid
flowchart TB
    subgraph ST["Static batching"]
        S1["Steps 1-80: batch A runs<br/>short answers finish by step 15,<br/>their slots idle until step 80"] --> S2["Step 81: batch B starts<br/>(arrivals waited since step 2)"]
    end
    subgraph CB["Continuous batching"]
        C1["Step 1: 4 sequences run"] --> C2["Step 13: a short answer ends,<br/>a waiting request joins at step 14"]
        C2 --> C3["Every step: free slots refilled,<br/>long answer keeps running"]
    end
    ST ~~~ CB
```

How to read it: the work per token is the same; idle capacity and waiting differ. The mini-lab below
measures it on a fixed trace: continuous batching more than doubles tokens per step and cuts p95
latency by more than half. **Concurrency**, the number of sequences a replica runs at once, is
bounded by a configured maximum and in practice by KV-cache memory; by Little's law it equals arrival
rate × time in system.

### The KV cache and its size

Attention at each step needs the keys and values of every earlier token. Recomputing them would make
each step as costly as a prefill, so engines store them in the **KV cache**:

```text
kv_bytes_per_token = 2 × L × H_kv × d_head × b
    2      one key and one value vector
    L      number of transformer layers
    H_kv   key-value heads per layer (fewer than query heads with grouped-query attention)
    d_head dimension of each head
    b      bytes per stored element (2 for 16-bit values, 1 for 8-bit)

kv_bytes_per_sequence = kv_bytes_per_token × (n_in + n_out)
max_sequences ≈ (M − W − R) ÷ kv_bytes_per_sequence
    M  accelerator memory; W  model weights; R  runtime reserve (activations, buffers)
```

Illustration with a **hypothetical model** (assumptions, not any named model): L = 32, H_kv = 8,
d_head = 128, b = 2 gives `2 × 32 × 8 × 128 × 2 = 131,072 bytes = 128 KiB per token`. One AtlasMart RAG
answer at its cap (2,650 input + 300 output = 2,950 tokens) needs `2,950 × 128 KiB = 368.75 MiB`; one
agent call (3,000 + 200 = 3,200 tokens) needs `400 MiB`. An 8-bit KV cache halves both. Whatever M
and W are, the levers are visible: shorter prompts, capped outputs, fewer KV heads, and smaller
elements all fit more sequences, and so larger batches and more throughput.

### Paged KV cache

Early engines reserved a contiguous KV region per request sized for the maximum length, so most of it
sat empty and memory fragmented. Kwon and colleagues (2023) introduced **PagedAttention**, inspired by
virtual memory: the KV cache is split into fixed-size **blocks** of a few tokens, a per-sequence
**block table** maps positions to physical blocks, and blocks are allocated as tokens are produced.
Waste is limited to each sequence's last, partly filled block, and blocks can be **shared** (parallel
samples, a common prefix) with copy-on-write. Their vLLM system reported near-zero KV waste and higher
throughput at the same latency than the systems it was compared with, by fitting larger batches. When
blocks run out the engine **preempts** a sequence (swap its blocks to host memory, or drop and
recompute them later); preemptions show up as latency spikes, so KV utilization is a key metric.

### Prefix caching

Many requests start with the same tokens: a system prompt, tool schemas, a policy document. **Prefix
caching** keeps the KV blocks of such prefixes and reuses them when a later request starts with the
same tokens, skipping that part of prefill. vLLM's design notes (checked 2026-12-05) describe a
hash-based approach: each full block is keyed by a hash of its tokens and all tokens before it,
unused cached blocks are evicted least-recently-used first, and an optional per-request **cache
salt** isolates reuse between tenants. Hosted APIs offer the same idea as prompt caching. Two rules
follow: **put stable content first** (instructions, tool schemas, then retrieved chunks, then the
question), and **route requests with the same prefix to the same replica**, since each replica has
its own cache.

### Token streaming, TTFT, and inter-token latency

**Figure 3 — Where the time goes in one streamed answer.**

```mermaid
sequenceDiagram
    participant A as Assistant UI
    participant G as Model gateway
    participant E as Engine
    A->>G: prompt, max output tokens
    G->>E: forward (quota checked)
    Note over E: queue wait, then prefill of all input tokens
    E-->>A: token 1 (time to first token)
    loop one decode step per token
        E-->>A: next token (inter-token latency)
    end
    E-->>A: end of stream, token counts
```

How to read it: **end-to-end latency ≈ TTFT + (n_out − 1) × ITL**. TTFT grows with queueing and
prompt length; ITL grows with batch size and model size. Streaming (server-sent events or a gRPC
stream) does not finish the answer sooner, but users start reading after TTFT, so it is the biggest
lever on *perceived* latency. Set objectives on **p95 TTFT** and **p95 ITL** separately, plus output
caps. Gateways must pass streams through unbuffered, with **idle timeouts** (no token for N seconds)
rather than total-time timeouts that cut long answers off.

### Quantized inference

**Quantization** stores weights (and sometimes activations or the KV cache) in fewer bits, for example
8 or 4 instead of 16. A smaller W leaves more room for the KV cache and cuts memory traffic per decode
step, the bottleneck. The cost is approximation error, which can lower quality unevenly across tasks.
Post-training methods reduce it without retraining: **GPTQ** (Frantar and colleagues, 2022) quantizes
weights layer by layer using approximate second-order information; **AWQ** (Lin and colleagues,
2023) finds the small share of weight channels that matter most from activation statistics and
scales them to protect them. For an architect: quantization is a **model change**, so it goes through
the same evaluation set and release gate as a new version; check that the engine and accelerator have
efficient kernels for the format (or memory shrinks but speed does not); and record the format with
the model version in traces and evaluations.

### Speculative decoding

Verifying several proposed tokens costs about as much as one memory-bound decode step. **Speculative
decoding** (Leviathan, Kalman, and Matias, 2022) uses a cheap **draft** (a small model, or simpler
methods such as n-gram lookup) to propose several tokens; the large model checks them in one pass
and keeps the longest agreeing prefix, with a sampling rule that leaves the output distribution
unchanged. When the draft is often right, ITL drops; when it is often wrong, the extra work is
wasted. vLLM's documentation (checked 2026-12-05) positions it for reducing inter-token latency under
medium-to-low load in memory-bound workloads: under heavy batching the spare capacity it relies on is
gone.

### Distributed inference

A model whose weights plus KV cache do not fit one accelerator is split: **tensor parallelism** splits
each layer's matrices across GPUs (fast interconnect, usually within a node), **pipeline
parallelism** places groups of layers on different GPUs or nodes, and **expert parallelism** spreads a
mixture-of-experts model's experts. **Data parallelism** (replicas) serves more traffic with whole
copies. Mechanics are on [GPU infrastructure and distributed training](gpu-infrastructure-and-distributed-training.md);
for serving, use the smallest split that fits with KV-cache headroom, because every split adds
communication to each decode step.

### Replicas, autoscaling, cold starts, and warm-up

GPU utilization near 100% can mean healthy batching or overload, and CPU utilization says nothing.
Better signals, exported as metrics by common engines:

| Signal | What it measures | Scale out when |
|---|---|---|
| Queue depth (requests waiting) | Demand the replicas cannot admit yet | It stays above a small number for a minute |
| Tokens in flight / running sequences per replica | Load against batch capacity | It approaches the configured maximum |
| KV-cache utilization | Headroom for new and growing sequences | It stays high, or preemptions appear |
| p95 TTFT against its objective | User-visible queueing plus prefill | It breaches the objective |

Kubernetes' Horizontal Pod Autoscaler can act on custom or external metrics such as these. Scale in
slowly and drain first: removing a replica drops its prefix cache and interrupts streams.

**Cold starts** take minutes, not seconds: a GPU node may need provisioning, a large image must be
pulled, weights downloaded and loaded into accelerator memory, kernels compiled or captured.
Mitigations: a **minimum replica count** that covers normal peaks; pre-pulled images and **weights
cached on node-local or shared storage**; a small **warm pool** of nodes; a **warm-up** request set
before the readiness probe passes, so real users do not pay one-time compilation; and scaling on
leading signals (queue depth) rather than lagging ones (latency). Serverless GPU offerings that scale
to zero trade cost for exactly this delay. Accelerator scheduling (device plugins, Dynamic Resource
Allocation) is on [GPU infrastructure and distributed training](gpu-infrastructure-and-distributed-training.md).

### Load balancing and routing for LLMs

Round-robin assumes requests cost about the same; LLM requests differ by orders of magnitude in input
and output length. Better policies:

- **Least outstanding work:** the replica with the fewest queued requests or tokens in flight.
- **Prefix- or KV-cache-aware routing:** requests sharing a prefix go to the replica that holds it,
  balanced against load. The Kubernetes Gateway API Inference Extension (an official Kubernetes
  project, checked 2026-12-11) defines an inference gateway: a proxy coupled with an **endpoint
  picker** that chooses a model-server endpoint from metrics and capabilities the servers report,
  such as prefix-cache status and which LoRA adapters are loaded.
- **Model and adapter routing:** requests for a version or fine-tuned adapter go only to replicas
  that have it loaded.
- **Sticky sessions** help prefix reuse in multi-turn chats but hurt balance; prefer cache-aware
  scoring over hard stickiness.

Routing *between models* (cheap versus strong, cascades) is a gateway decision on
[LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md#routing-fallback-and-cascading).

### Failover, fallback, and rate limits

**Figure 4 — Degradation ladder for one request.** The gateway walks down it, never the application.

```mermaid
flowchart TB
    P["Primary deployment<br/>(same region, pinned version)"] -->|"timeout, 5xx, or 429<br/>after one jittered retry"| R["Second deployment of the<br/>same model, same region"]
    R -->|"also failing:<br/>circuit open"| F["Fallback model,<br/>evaluated, same residency"]
    F -->|"also failing"| D["Degraded answer:<br/>search results, no generation"]
```

How to read it: **failover** moves traffic to another copy of the same model (replica pool, zone, or
provider deployment) and should be invisible to users; **fallback** changes the model, so it must be
in the evaluation set and meet the same residency rules, or it quietly lowers quality or breaks a
constraint. Retries need budgets, because a retried call repeats its token cost
([resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md#retries-backoff-jitter-and-retry-budgets)).
A stream already in progress cannot fail over transparently: restart it and tell the client, or fail.

**Rate limits and quotas** for LLMs count **tokens per minute** as well as requests, because one
request can cost a thousand times another. Enforce them at the gateway per application and per end
user, reserve the output cap against the budget at admission, and reconcile with actual usage
afterwards. Provider quotas per model and region are a shared ceiling that internal quotas must sum
under, and a `429` is an overload signal to back off from, not to retry at once. Token-bucket
mechanics are on the [rate limiter exercise](../system-design-exercises/rate-limiter.md).

## Worked example: AtlasMart's latency budget and the hosted default

**Context (existing facts, Phases 7A-7B).** AtlasMart makes **19,000 model calls/day**: 10,000 RAG
answers (2,650 input / 250 output tokens typical, 300-token cap) and 9,000 agent calls (3,000 input /
200 output), **53.5M input and 4.3M output tokens/day**, through the internal model gateway to a
hosted LLM API with an EU-region endpoint. The busiest hour carries 15% of daily traffic.

### Latency budget for one RAG answer

Every value is an **assumption** to replace with measurements through the gateway. TTFT and decode
rate are illustrative, matching the 2.5 s for a 250-token answer used on
[LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md#worked-example-atlasmart-chooses-how-to-run-the-support-assistants-models).

| Stage | Assumption | Time |
|---|---|---|
| Retrieval, rerank, filtering | p95 budget from the [rerank stage](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md#latency-budget-for-the-rerank-stage) | 300 ms |
| Gateway (auth, quota, logging) | New assumption | 20 ms |
| TTFT at the API: queue + prefill of 2,650 tokens | Illustrative, p95 | 700 ms |
| Decode of 250 tokens at r = 100 tokens/s (ITL = 10 ms) | Illustrative | 2,500 ms |
| **First words on the agent's screen** | 300 + 20 + 700 | **≈ 1.0 s** |
| **Complete answer, typical** | 300 + 20 + 700 + 2,500 | **≈ 3.5 s** |
| Complete answer at the 300-token cap | decode 3,000 ms | ≈ 4.0 s |

What the budget shows: output length dominates, so the 300-token cap is a latency control as well as
a cost control; streaming puts the first words on screen about three and a half times sooner than the
answer completes; and the gateway timeout must be idle-based (no token for 5 s, an assumption) with a
total ceiling above 4 s. The objectives to monitor are p95 TTFT (1.0 s including retrieval,
assumption) and p95 ITL.

### Load at the busiest hour

| Quantity | Arithmetic | Result |
|---|---|---|
| Calls in the busiest hour | 15% × 19,000 | 2,850 (≈ 0.79/s) |
| Input / output tokens per second | 15% × 53.5M ÷ 3,600 / 15% × 4.3M ÷ 3,600 | ≈ 2,229 / ≈ 179 |
| Input tokens per minute (gateway quota sizing) | 15% × 53.5M ÷ 60 | 133,750 |
| RAG sequences in flight (Little's law) | 1,500 ÷ 3,600 × (0.7 + 2.5 s) | ≈ 1.3 |
| Agent sequences in flight | 1,350 ÷ 3,600 × (0.7 + 2.0 s) | ≈ 1.0 |
| KV cache in flight (hypothetical model above) | 1.33 × 368.75 MiB + 1.01 × 400 MiB | ≈ 0.9 GiB |

Under these assumptions about **two sequences are generating at any moment** at the busiest hour.
The GPU inference exercise sizes more conservatively (a 2× burst and 10 s per call, about 16 calls in
flight); either way a dedicated GPU would run small batches, far below what continuous batching can use.

### Why the hosted default is kept

The Phase 7C assumption is **1 GPU-hour = 40 CU** (illustrative, not a price). The smallest credible
self-hosted deployment is two GPU replicas for availability (assumption: one GPU each, enough for a
suitable open-weight model plus KV cache, to be confirmed in the exercise):

- Self-hosted floor: `2 × 24 h × 40 CU = 1,920 CU/day`, before staff, storage, and evaluation time.
- Hosted today at the illustrative rates p_in = 0.5 and p_out = 2 CU per million tokens:
  `53.5 × 0.5 + 4.3 × 2 = 26.75 + 8.6 = 35.35 CU/day`.
- Break-even on GPU cost alone needs about `1,920 ÷ 35.35 ≈ 54` times today's tokens, and only if
  two GPUs could carry that peak: with a measured per-GPU throughput T tokens/s, `2 × T ≥ 54 × peak
  tokens/s`, which nobody may assume without a load test.

So the hosted API stays the default (ADR GA-1 stands). The mechanisms on this page still apply on the
hosted path: prefix-friendly prompt order (the agent's roughly 900 tokens of tool schemas are an
identical prefix on every agent call, a prompt-caching candidate), output caps, streaming through the
gateway, token quotas, and the ladder of Figure 4. The full self-hosting evaluation, with sizing from
symbolic throughput and break-even curves, is the
[GPU inference cluster exercise](../system-design-exercises/gpu-inference-cluster.md).

## Real-world architecture example

A common self-hosted pattern on Kubernetes: a **model gateway** (authentication, token quotas,
routing between models, provider fallback) in front of an **inference gateway** that picks a pod per
request from queue and cache signals; **model-server pods** running an engine with continuous
batching, a paged KV cache, and prefix caching, one model or adapter set per pool; a **GPU node pool**
prepared by an operator that installs drivers and the device plugin; **weights on a shared read-only
volume** or node-local cache; an **autoscaler** on queue depth and KV utilization with a replica floor;
and **OpenTelemetry** traces with TTFT, ITL, tokens, and cache hits per request. Hosted APIs stay in
the same gateway as overflow or fallback. [Case study 22](../end-to-end-case-studies/cs-22-model-serving-platform-on-kubernetes.md)
(Orbitell Media) works through this design; the [AI gateway exercise](../system-design-exercises/ai-gateway.md)
covers the gateway half.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Hosted API per token | Modest or spiky volume; no GPU on-call team | Weights must stay in your network, or steady volume makes dedicated capacity cheaper |
| Dedicated self-hosted GPUs | High, steady volume; custom weights; strict isolation | Average concurrency is a handful of sequences |
| Serverless GPU, scale to zero | Rare, latency-tolerant internal use | Interactive users who cannot absorb a cold start |
| Larger max batch | Throughput and cost per token matter most | The p95 ITL objective is tight |
| Prefill-decode disaggregation | Large fleets with measured interference and separate TTFT and ITL targets | Small fleets: KV transfer and extra pools cost more than they save |
| Weight quantization | Memory-bound; need batch room or a smaller GPU | Evaluation shows unacceptable drops on your tasks |
| Speculative decoding | Latency-sensitive, lightly loaded paths | Heavily batched, throughput-bound serving |
| Prefix-aware routing | Long shared prefixes (system prompts, tool schemas) | Mostly unique prompts |

## Failure modes and anti-patterns

- **Autoscaling on GPU or CPU utilization.** Detect: replicas flat while queue and TTFT climb.
  Prevent: scale on queue depth, running sequences, and KV utilization.
- **KV-cache exhaustion and preemption storms.** Detect: preemption counters, ITL spikes. Prevent:
  output caps, admission control on token budget, headroom in max sequences.
- **Cold-start cascades.** Detect: scale-outs followed by minutes of errors. Prevent: replica floor,
  cached weights, warm-up before readiness, leading signals.
- **Round-robin over uneven requests.** Detect: one replica's queue grows while others idle.
  Prevent: least-outstanding-tokens or cache-aware routing.
- **Total-time timeouts on streams and retry storms on 429.** Detect: answers truncated at a fixed
  second; request rate rising when the provider throttles. Prevent: idle timeouts, retry-after hints,
  retry budgets, circuit breakers.
- **Untested fallback or silent quantization.** Detect: quality complaints during incidents or after
  an infrastructure change. Prevent: every fallback model and weight format goes through evaluation.

## Security considerations

- **Unbounded consumption (LLM06:2026):** token quotas per application and user, output caps, request
  size limits, and per-tenant concurrency limits protect cost and availability.
- **Supply chain (LLM04:2026):** weights, engines, and images come from approved registries with
  verified checksums or signatures; prefer weight formats that do not execute code on load.
- **Cross-tenant cache leakage:** a shared prefix cache can reveal through timing whether someone sent
  the same prefix. vLLM documents a per-request cache salt for this; isolate caches per tenant or
  sensitivity class.
- **Sensitive information disclosure (LLM02:2026):** mask customer fields before logging; keep KV
  caches, swap space, and logs in the residency region (C-4); isolate GPU memory between tenants.
- **Network exposure:** model-server ports reachable only from the gateway; engine admin and metrics
  endpoints never face users.

## Performance, reliability, and cost

- **Performance:** TTFT and ITL at p50 and p95 per model and route; tokens per second per replica and
  KV utilization as capacity metrics; prefix-cache hit rate shows whether prompt order and routing
  work. Optimization order: cap outputs; reorder prompts for prefix reuse; confirm continuous
  batching, chunked prefill, and prefix caching are on; tune the per-step token budget against p95
  TTFT and ITL; quantize after an evaluation run; add speculation on lightly loaded paths.
- **Reliability:** two or more replicas across failure domains, drain before scale-in, a tested
  degradation ladder, alerts on queue depth and preemptions
  ([monitoring and alerting](../observability-and-sre/monitoring-alerting-and-on-call.md)).
- **Cost:** hosted cost scales with tokens; self-hosted cost scales with GPU-hours whether used or
  not, so utilization is the lever
  ([cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: static versus continuous batching

An in-page mini-lab (no batch lab covers serving). It simulates one replica with four sequence slots
over a fixed trace of 20 requests, mostly short with four long ones. Time is in **steps**: one step
produces one token for every running sequence, and prefill is folded into the first step. Static
batching starts a batch only when the previous one has finished; continuous batching refills free
slots every step. Standard library only.

1. Save the script as `batching_lab.py` and run `python3 batching_lab.py`.
2. Compare tokens per step, slot use, and p95 latency, TTFT, and short-answer latency.
3. Set `SLOTS = 8` and rerun. Which policy gains from the extra slots, and why?

```python
import math

# A fixed trace: (arrival step, output tokens). Mostly short answers, a few long ones.
TRACE = [(0, 12), (0, 80), (1, 10), (2, 15), (3, 9), (5, 70), (6, 14), (8, 11),
         (10, 13), (12, 90), (13, 8), (15, 16), (18, 12), (20, 10), (22, 60), (25, 14),
         (27, 9), (30, 12), (33, 75), (35, 10)]
SLOTS = 4  # sequences the engine holds at once (in a real engine, KV-cache memory decides this)


def p95(values):
    ordered = sorted(values)
    return ordered[math.ceil(0.95 * len(ordered)) - 1]  # nearest-rank percentile


def simulate(policy):
    queue, active, done = [], [], []
    step = nxt = busy = 0
    while len(done) < len(TRACE):
        while nxt < len(TRACE) and TRACE[nxt][0] <= step:  # arrivals join the queue
            arrive, out = TRACE[nxt]
            queue.append({"arrive": arrive, "out": out, "left": out})
            nxt += 1
        # static: start a new batch only when the whole previous batch has finished
        # continuous: refill any free slot at every step (iteration-level scheduling)
        if policy == "continuous" or not active:
            while queue and len(active) < SLOTS:
                active.append(queue.pop(0))
        running = [s for s in active if s["left"] > 0]
        for s in running:  # one step = one token for every running sequence
            s.setdefault("first", step + 1)
            s["left"] -= 1
        busy += len(running)
        step += 1
        for s in running:
            if s["left"] == 0:
                s["end"] = step
                done.append(s)
        if policy == "continuous":
            active = [s for s in active if s["left"] > 0]
        elif all(s["left"] == 0 for s in active):  # static: finished rows sit idle until then
            active = []
    tokens = sum(out for _, out in TRACE)
    latency = [s["end"] - s["arrive"] for s in done]
    ttft = [s["first"] - s["arrive"] for s in done]
    short = [s["end"] - s["arrive"] for s in done if s["out"] <= 20]
    print(f"{policy:10} steps={step:3} tokens_per_step={tokens / step:.2f} "
          f"slot_use={busy / (step * SLOTS):.0%} p95_latency={p95(latency)} "
          f"p95_ttft={p95(ttft)} p95_short={p95(short)}")


print(f"requests={len(TRACE)} output_tokens={sum(o for _, o in TRACE)} slots={SLOTS}")
simulate("static")
simulate("continuous")
```

Output from a run on 2026-12-11 (Python 3.14):

```text
requests=20 output_tokens=550 slots=4
static     steps=391 tokens_per_step=1.41 slot_use=35% p95_latency=294 p95_ttft=282 p95_short=291
continuous steps=174 tokens_per_step=3.16 slot_use=79% p95_latency=118 p95_ttft=67 p95_short=83
```

??? question "Hint: what happens with SLOTS = 8?"
    The run on 2026-12-11 printed `static steps=305 tokens_per_step=1.80 slot_use=23%
    p95_latency=208 p95_ttft=196` and `continuous steps=108 tokens_per_step=5.09 slot_use=64%
    p95_latency=80 p95_ttft=4`. Every static batch lasts as long as its longest answer, so extra
    slots carry a few more short answers that still finish late and then idle. Continuous batching
    admits each arrival at the next step, so extra slots turn straight into less waiting. In a real
    engine the slot count is set by KV-cache memory, which is why paged KV caches and quantization
    raise throughput.

## Knowledge check

1. Why is prefill usually compute-bound and decode usually memory-bandwidth-bound, and which one
   benefits most from batching?
2. Write the KV-cache bytes per token formula and name two changes that halve it.
3. What does continuous batching change compared with static batching, and which latency improves
   most?
4. Name three better autoscaling signals than GPU utilization for an LLM replica, and two cold-start
   mitigations.
5. What is the difference between failover and fallback, and what must be true of a fallback model?

??? success "Answers"
    1. Prefill processes all prompt tokens in parallel, keeping arithmetic units busy; decode does
       little arithmetic per step but must read all weights and the KV cache. Batching amortizes those
       reads across sequences, so decode benefits most.
    2. `2 × L × H_kv × d_head × b`. Halve `b` (16-bit to 8-bit KV cache) or halve `H_kv` (fewer
       key-value heads, as grouped-query attention does).
    3. It re-forms the batch every decode step, so finished sequences free their slot and waiting
       requests join at once. Waiting time, and so TTFT and short-request latency, improves most.
    4. Queue depth, running sequences or tokens in flight per replica, KV-cache utilization (and p95
       TTFT). Cold starts: a replica floor, cached weights and pre-pulled images, warm-up before
       readiness, a warm node pool.
    5. Failover moves to another copy of the same model; fallback switches to a different model, which
       must be in the evaluation set and meet the same residency and data terms.

## Architecture discussion questions

1. AtlasMart's agent calls share about 900 tokens of tool schemas. Design prompt order and routing so
   a self-hosted fleet would reuse that prefix, and say what happens when a schema changes.
2. A team asks for a 0.5-second TTFT objective on a model that sometimes receives 20,000-token
   prompts. What would you change in the engine, the scheduler, or the product, and what would you
   refuse?
3. When would you choose serverless GPU inference with scale to zero over a dedicated replica floor,
   and how would you explain the cold-start trade-off to the product owner?

## Summary

LLM serving is a scheduling and memory problem. Prefill reads the prompt in one compute-heavy pass;
decode runs once per output token, bound by memory bandwidth. Continuous batching keeps the
accelerator busy by re-forming the batch every step; the KV cache, `2 × L × H_kv × d_head × b` bytes
per token, decides how many sequences fit, and paged allocation, prefix caching, and quantization
stretch it. Users feel TTFT and inter-token latency, so stream answers and set objectives on both.
Scale on queue depth, tokens in flight, and KV utilization, plan for slow cold starts, route by load
and cache, and use a tested ladder of failover, fallback, and degradation with token-based quotas.
At AtlasMart's roughly two concurrent sequences at peak, the hosted API stays the default.

## Related topics

- **Before:** [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md);
  [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md);
  [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md);
  [Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md)
- **Alongside:** [GPU infrastructure and distributed training](gpu-infrastructure-and-distributed-training.md);
  [Serving technologies compared](serving-technologies-compared.md); [AI platform and LLMOps](ai-platform-and-llmops.md);
  [GPU inference cluster exercise](../system-design-exercises/gpu-inference-cluster.md);
  [AI gateway exercise](../system-design-exercises/ai-gateway.md);
  [AI observability](../ai-security-and-governance/ai-observability.md) (TTFT, ITL, and tokens in traces);
  [AI evaluation](../ai-security-and-governance/ai-evaluation.md) (gating quantized and fallback models).
- **Planned:** none outside this batch; the related D24 and D25 pages above are being written alongside
  this one.

## References

| Source | Type | Checked |
|---|---|---|
| W. Kwon et al., [Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180) (2023) | Paper | 2026-12-05 |
| G.-I. Yu et al., [Orca: A Distributed Serving System for Transformer-Based Generative Models](https://www.usenix.org/conference/osdi22/presentation/yu), USENIX OSDI 2022 | Paper | 2026-12-05 |
| A. Agrawal et al., [SARATHI: Efficient LLM Inference by Piggybacking Decodes with Chunked Prefills](https://arxiv.org/abs/2308.16369) (2023); Y. Zhong et al., [DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving](https://arxiv.org/abs/2401.09670) (2024) | Papers | 2026-12-05 |
| Y. Leviathan, M. Kalman, Y. Matias, [Fast Inference from Transformers via Speculative Decoding](https://arxiv.org/abs/2211.17192) (2022) | Paper | 2026-12-05 |
| E. Frantar et al., [GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers](https://arxiv.org/abs/2210.17323) (2022); J. Lin et al., [AWQ: Activation-aware Weight Quantization for LLM Compression and Acceleration](https://arxiv.org/abs/2306.00978) (2023) | Papers | 2026-12-05 |
| vLLM documentation: [Automatic Prefix Caching (design)](https://docs.vllm.ai/en/latest/design/prefix_caching.html), [Optimization and Tuning](https://docs.vllm.ai/en/latest/configuration/optimization.html), [Speculative Decoding](https://docs.vllm.ai/en/latest/features/speculative_decoding/) | Project docs | 2026-12-05 |
| Kubernetes documentation: [Horizontal Pod Autoscaling](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/); [Gateway API Inference Extension](https://gateway-api-inference-extension.sigs.k8s.io/) | Project docs | 2026-12-11 |
| OWASP Gen AI Security Project, [LLM06:2026 Unbounded Consumption](https://genai.owasp.org/llm2026/llm062026-unbounded-consumption/) | Standard | 2026-12-11 |

## Review notes

- Canonical page for D24-T02. In depth: inference modes including serverless and dedicated, the
  endpoint / model server / engine layers (Figure 1), prefill versus decode with chunked prefill and
  disaggregation, request / dynamic / continuous batching (Figure 2, mini-lab), concurrency, KV-cache
  formula, paged KV cache, prefix caching, streaming with TTFT and ITL (Figure 3), quantization,
  speculative decoding, autoscaling signals, cold starts and warm-up, LLM load balancing and routing,
  failover and fallback (Figure 4), rate limits and quotas. Defined only: distributed inference
  (detail in D24-T01), optimization (an ordered list), replicas.
- Checked 2026-12-05: arXiv titles and first authors for PagedAttention (Kwon), SARATHI (Agrawal),
  DistServe (Zhong), speculative decoding (Leviathan), GPTQ (Frantar), AWQ (Lin); USENIX page for Orca
  (Yu; iteration-level scheduling, selective batching); vLLM prefix caching (block hash over block plus
  prefix tokens, LRU eviction, `cache_salt` against timing attacks), chunked prefill (on by default in
  V1), speculative decoding (medium-to-low load, memory-bound). Re-read 2026-12-11: Gateway API
  Inference Extension (endpoint picker using prefix-cache status and LoRA adapter availability);
  OWASP LLM06:2026 returned HTTP 200. No throughput, memory, or speed figure is quoted for any named
  product or paper.
- New AtlasMart assumptions: hypothetical KV model (L 32, H_kv 8, d_head 128, b 2 → 128 KiB per
  token); gateway overhead 20 ms; illustrative p95 TTFT 700 ms and 100 tokens/s decode (consistent
  with 7A's 2.5 s per 250 tokens); 5 s idle stream timeout; TTFT objective 1.0 s; two one-GPU
  replicas as the self-hosted floor (1,920 CU/day). Derived: 2,850 calls and 133,750 input tokens per
  minute at the busiest hour, about 2.3 sequences in flight, break-even near 54 times today's tokens.
  Checked against the GPU inference cluster exercise (C1) on 2026-12-11: same 128 KiB per token,
  2-GPU floor, 1,920 CU/day, and ~54×; its 16 calls in flight use a 2× burst and 10 s per call.
  Mini-lab ran 2026-12-11.
