---
title: "Exercise: design a GPU inference cluster"
description: "Size and design a self-hosted open-weight LLM cluster for AtlasMart's two assistants in the EU: throughput and KV-cache arithmetic, batching, autoscaling, fallback, isolation, and hosted versus self-hosted break-even."
domain: "Architecture problem-solving exercises"
level: Advanced
status: Draft
estimated_time: "75-90 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D29-T05
prerequisites:
  - The architecture design method
  - GPU infrastructure and distributed training
  - Model serving and inference
  - LLM architecture decisions
tags:
  - system-design-exercises
  - gpu
  - model-serving
  - llmops
  - level-2-apply
  - level-3-architect
---

# Exercise: design a GPU inference cluster

> Renting tokens from a hosted API is a variable cost that is easy to reason about. Running your
> own model turns it into a fixed cost that is only cheap when the GPUs stay busy, and an
> operational duty that is only safe when a fallback exists. The design question is not just "how
> many GPUs?" but "at what throughput, utilization, and volume does this beat the API, and what
> happens at 10:00 on the busiest day when it does not keep up?".

!!! abstract "Page facts"
    **Level:** Advanced · **Status:** Draft · **Time:** 75-90 minutes (50 minutes to attempt, the
    rest to compare) · **Last verified:** 2026-12-05 · **Hardware and throughput:** symbols and
    illustrative values only, as on [GPU infrastructure and distributed training](../ai-infrastructure-and-llmops/gpu-infrastructure-and-distributed-training.md).

## Problem statement

AtlasMart (fictional) is an online retailer in one EU cloud region with the constraint that EU
customer data stays in the EU (C-4). It runs two LLM applications for its 400 support agents: the
**support knowledge assistant** (10,000 RAG questions a day) and the **support agent assistant**
(3,000 agent tasks a day, three model calls each). Every model call goes through the internal
**model gateway** to a hosted LLM API with an EU-region endpoint
([LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md#the-model-gateway)).
Together they send **53.5M input and 4.3M output tokens a day**, about **35.35 CU/day** at the
course's illustrative rates.

The chief technology officer asks the platform team to **evaluate self-hosting**: serve an
open-weight model on GPUs in the EU region for both assistants, sized for today's volume with the
busiest hour carrying 15% of the day's traffic. Reasons offered: control of model versions, prompts
that never leave AtlasMart's network, and an expectation that volume will grow. The hosted API stays
the default until the numbers say otherwise.

Design the **GPU inference cluster**: serving engine, capacity and memory sizing, autoscaling, model
weight distribution, routing through the existing gateway, fallback to the hosted API, GPU node
pools and isolation, release of new model versions, observability, and a break-even analysis
between hosted and self-hosted in cost units (CU). The platform team (5 engineers, assumption) would
own it, with the ML team (2 ML engineers) owning model choice and evaluation.

## How to use this exercise

1. **Attempt first.** Read the problem statement, requirements, and scale assumptions only.
2. **Time box.** 50 minutes, following the twelve steps of the [design method](design-method.md)
   and its [additional decisions for AI systems](design-method.md#additional-decisions-for-ai-systems).
   Produce at least: peak tokens per second, GPUs needed in symbols and in one illustrative
   instantiation, the KV-cache memory check, a container diagram, the request path with fallback,
   an autoscaling signal and cold-start plan, and a break-even line in CU.
3. **Use the hints only when stuck,** one at a time; each is stronger than the last.
4. **Then compare** with the reference solution and score yourself against the rubric. "Stay on
   the hosted API, with this cluster designed and a trigger to build it" is a defensible conclusion
   if the arithmetic supports it; "self-host because it is cheaper" without a utilization figure
   is not.

## Requirements

### Functional requirements

1. **FR-1 Serve.** Answer both assistants' model calls with streaming output through the existing
   gateway API; applications do not change.
2. **FR-2 Route and fall back.** The gateway routes a configurable share of each application's
   calls to the self-hosted pool and falls back to the hosted EU API on overload, errors, or
   timeouts.
3. **FR-3 Release models.** A new model version or configuration goes live only after passing the
   evaluation gate, then through a canary.
4. **FR-4 Scale.** Capacity follows demand within the day, including a cold-start plan for new GPU
   nodes.
5. **FR-5 Observe and meter.** Per-call traces, tokens, latency, and cost per application; GPU and
   engine health.
6. **FR-6 Isolate.** The serving pool runs only approved images and weights, is reachable only from
   the gateway, and keeps prompts and outputs in the EU region.
7. **FR-7 Report.** Monthly cost per million tokens, hosted versus self-hosted, against the
   break-even.

### Non-functional requirements

| ID | Requirement | Target |
|---|---|---|
| NFR-1 | Time to first token (assumption) | p95 ≤ 1.5 s at the busiest hour |
| NFR-2 | Output speed per sequence (assumption) | p50 ≥ 20 tokens/s, so a 250-token answer streams in about 12 s |
| NFR-3 | Availability of the model route (assumption) | 99.9% including fallback; a GPU or zone loss degrades to the hosted API, not to errors |
| NFR-4 | Scale-up (assumption) | A new GPU replica serves within 15 minutes; overflow goes to the hosted API meanwhile |
| NFR-5 | Residency | Engine, weights, logs, and traces in the EU region (C-4) |
| NFR-6 | Quality | The self-hosted model passes the release gate (Phase 7C assumption): no metric more than 2 points below the current model on golden set v3 (300 support questions, 100 agent scenarios), zero failures on the 25 must-pass safety cases |
| NFR-7 | Cost | Show cost per million tokens and the break-even; self-hosting is recommended only below the hosted cost or for a stated non-cost reason |

### Clarifying questions a good candidate asks

- Which model? (Here: one open-weight model whose licence permits this use, chosen by evaluation;
  no specific model is assumed. Its size enters only as the symbol `Ψ`.)
- Must both assistants move together? (Here: no; routing is per application, so the RAG assistant
  can move first.)
- Is the hosted API still allowed as fallback? (Here: yes; it already has EU processing terms.)
- Are tool-calling and structured output needed? (Here: yes for the agent assistant; the engine and
  model must support them, which the evaluation must cover.)
- Is there a GPU reservation in the region? (Here: on-demand GPU capacity is not guaranteed; a
  small reservation is possible, assumption.)
- Who is on call? (Here: nobody runs GPUs today; this is a staffing cost even if no CU line shows it.)

## Scale assumptions

### Stated assumptions

Values from earlier pages are cited; new ones are **exercise assumptions**. Hardware values are
illustrative symbols, not product specifications, and rates are not prices.

| Id | Assumption | Value |
|---|---|---|
| E1 | Daily volume (Phases 7A and 7B) | 19,000 model calls: 53.5M input, 4.3M output tokens |
| E2 | Average call | 53.5M ÷ 19,000 ≈ 2,816 input, 4.3M ÷ 19,000 ≈ 226 output tokens |
| E3 | Busiest hour (Phase 7C) | 15% of the day |
| E4 | Burst inside the busiest hour (assumption) | 2× the hour's average for a few minutes |
| E5 | Growth (assumption) | 3× by year 2 |
| E6 | Hosted rates (illustrative) | `p_in = 0.5` CU and `p_out = 2` CU per million tokens |
| E7 | GPU cost (Phase 7C assumption) | 1 GPU-hour = `c_gpu = 40` CU |
| E8 | Per-GPU throughput | `T` tokens/s (input plus output, on AtlasMart's mix, within NFR-1 and NFR-2); **illustrative `T = 5,000`**, to be measured |
| E9 | Target load per GPU (assumption) | `ρ = 0.7` of `T`, leaving headroom for bursts and long prompts |
| E10 | Illustrative GPU and model (as on the topic page) | `M = 80` GB; `Ψ = 8 × 10^9` parameters at 16 bits (16 GB); KV cache `κ = 2 · L · n_kv · d_head · b_kv` with `L = 32`, `n_kv = 8`, `d_head = 128`, `b_kv = 2`, so 128 KiB per token |
| E11 | Mean time in the engine per call (assumption) | `W = 10` s (first token plus streaming 226 tokens) |
| E12 | Context limit configured (assumption) | 16,384 tokens per call |

### The estimate

- **Peak token rate:** busiest hour = 0.15 × 53.5M = 8.025M input and 0.15 × 4.3M = 0.645M output
  tokens. Per second: **2,229 input + 179 output ≈ 2,408 tokens/s**; burst 2× ≈ **4,817 tokens/s**.
  Calls: 0.15 × 19,000 = 2,850 an hour = **0.79/s**, burst **1.58/s**. Year 2 (3×): 7,225 tokens/s,
  burst 14,450.
- **GPUs for load:**

    ```text
    G_load = ceil( λ_tokens ÷ (T · ρ) )
    year 1 burst: ceil( 4,817 ÷ (5,000 × 0.7) ) = ceil(1.38) = 2
    year 2 burst: ceil( 14,450 ÷ 3,500 )        = ceil(4.13) = 5
    ```

- **Where T comes from.** Prefill and decode cost differently, so measure them on the real mix. With
  prefill rate `P` (input tokens/s) and aggregate decode rate `D` (output tokens/s across the batch),
  one call costs `g = n_in ÷ P + n_out ÷ D` GPU-seconds, and `T = (n_in + n_out) ÷ g`. Illustrative
  `P = 10,000` and `D = 700` give `g = 0.282 + 0.323 = 0.605` s and `T ≈ 5,030`, which is where E8
  comes from. Check: 1.58 calls/s × 0.605 s ≈ 0.96 GPUs busy at burst, the same as 4,817 ÷ 5,000.
- **In flight (Little's law):** 1.58/s × 10 s ≈ **16 calls** at burst, about 48 in year 2.
- **KV-cache check:** an average call holds 3,042 tokens × 128 KiB ≈ **0.40 GB**; 16 calls ≈ 6.4 GB.
  Per GPU, `0.9 × 80 − 16 = 56` GB is free for cache, about 140 average calls or three calls at the
  16,384-token limit (2.1 GB each) plus the rest. **Memory is not the constraint here; throughput
  is.** With a model several times larger, or without grouped-query attention, redo this line first.
- **Availability floor:** two zones need at least one replica each, so **2 GPUs always on**. With one
  zone lost, one GPU carries `T · ρ = 3,500` tokens/s, above the 2,408 average of the busiest hour;
  the burst above that spills to the hosted API.
- **Hosted cost today:** `53.5 × 0.5 + 4.3 × 2 = 26.75 + 8.6 =` **35.35 CU/day**; blended
  `35.35 ÷ 57.8 ≈ 0.612` CU per million tokens.
- **Self-hosted floor:** `2 × 24 × 40 =` **1,920 CU/day**, about 54 times the hosted bill, before
  scale-out, CPU, storage, and people.

## Hints

??? question "Hint 1: which resource runs out first?"
    Compute three numbers for the busiest minute: tokens per second against `T`, calls in flight
    against the KV-cache budget, and replicas needed for zone failure. Whichever is largest sets the
    floor. At AtlasMart's volume one of them dominates by a wide margin.

??? question "Hint 2: what does an idle GPU cost?"
    The busiest hour is 15% of the day, so the average hour is `1/24 ≈ 4.2%`. Capacity sized for
    the peak is busy about `4.2 ÷ 15 ≈ 28%` of its peak capacity on average, before any floor. Write
    self-hosted cost per million tokens as a function of `T` and utilization `u`, and set it equal to
    the hosted rate.

??? question "Hint 3: the shape of a good answer"
    A serving engine with continuous batching and a paged KV cache on a tainted GPU node pool across
    two zones; the existing model gateway routes a share of traffic to it and spills to the hosted
    API on queue time or errors; autoscaling on waiting requests and KV-cache usage, not on device
    activity; weights pinned by digest in EU object storage and cached on nodes; a release gate with
    the golden set and a canary through the gateway; a break-even showing that, at these numbers,
    the cluster stays designed but not built.

## Reference solution

### The twelve steps, briefly

| Step | Decision |
|---|---|
| 1 Problem | Decide whether and how to serve both assistants from GPUs AtlasMart runs, without hurting availability or quality |
| 2 Requirements | FR-1 to FR-7; NFR-3 (fallback), NFR-6 (quality gate), and NFR-7 (cost) shape the design more than raw volume |
| 3 Estimate | 2,408 tokens/s at peak, 4,817 at burst; 2 GPUs for load and 2 for availability; 16 calls in flight; 1,920 CU/day floor versus 35.35 CU/day hosted |
| 4 Boundaries | Platform team owns the pool, engine, autoscaling, and gateway routes; ML team owns model choice, evaluation, and release approval; application teams unchanged |
| 5 Contracts | The gateway's internal chat API unchanged; engine speaks an HTTP chat-completions style API inside the cluster; streaming on both legs |
| 6 Data | Weights and engine images in EU object storage and registry, pinned by digest; no prompt storage in the engine; traces and metrics per the observability rules |
| 7 Style | Gateway-fronted model pool with fallback (a router plus a capacity pool), not a new client-facing service |
| 8 Deployment | One EU region, two zones, dedicated GPU node pool (min 2, max 6 nodes of one GPU each, assumption) |
| 9 Security | Tainted pool, gateway-only ingress, no egress except storage, signed images and checksummed weights, EU only |
| 10 Resilience | Spill to hosted API on queue time, errors, or a zone loss; circuit breaker per route |
| 11 Operations | Engine metrics, DCGM device metrics, traces, cost per million tokens, release gate and canary |
| 12 Decisions | Break-even table; recommendation to keep the hosted default and build only when a trigger fires |

### Containers

**Figure 1 — Container diagram of the self-hosted route.** The gateway decides, per call, whether the
pool or the hosted API answers.

```mermaid
flowchart TB
    subgraph APPS["Applications (unchanged)"]
        RAG["Support knowledge<br/>assistant"] ~~~ AGT["Support agent<br/>assistant"]
    end
    GW["Model gateway<br/>routes, quotas, spill, metering"]
    subgraph POOL["GPU node pool, two zones"]
        E1["Serving engine replica<br/>zone A, 1 GPU"] ~~~ E2["Serving engine replica<br/>zone B, 1 GPU"]
    end
    HOST["Hosted LLM API<br/>EU endpoint (fallback)"]
    AS["Autoscaler<br/>waiting requests, KV usage"]
    OBJ[("EU object storage<br/>weights by digest")]
    OBS[("Metrics, traces,<br/>DCGM exporter")]
    APPS --> GW
    GW --> POOL
    GW --> HOST
    OBJ --> POOL
    POOL --> OBS
    OBS --> AS
    AS --> POOL
```

How to read it: applications see only the gateway. The pool holds identical engine replicas; the
hosted API is always configured as the second target. The autoscaler reads engine metrics, not CPU
or "GPU utilization". Weights flow from storage to nodes, never from the internet at start-up.

### Serving engine

Choose an engine that provides, at least (feature names verified on the vLLM documentation on
2026-12-05; other engines are compared on [Serving technologies compared](../ai-infrastructure-and-llmops/serving-technologies-compared.md)):

- **Continuous batching:** iteration-level scheduling, introduced by Orca (Yu et al., OSDI 2022),
  lets new requests join and finished ones leave the batch at every decode step instead of waiting
  for the whole batch. With calls whose outputs range from a few tokens to 300, this is what keeps
  `D` high.
- **Paged KV cache:** PagedAttention (Kwon et al., 2023) allocates the cache in fixed-size blocks, so
  memory is not lost to fragmentation and more sequences fit; it also allows sharing cache blocks
  between requests.
- **Prefix caching:** both assistants send long identical prefixes (system prompt, the agent's
  tool schemas). Reusing their cached keys and values saves prefill work, which is most of this
  workload's tokens (2,229 of 2,408 tokens/s are input).
- **Streaming, structured output, and tool calling** as the agent assistant uses today.
- **Prometheus metrics** for waiting and running requests, KV-cache usage, time to first token,
  inter-token latency, and preemptions.

One model per replica, one GPU per replica: the illustrative model fits one GPU, so no tensor
parallelism and no cross-GPU traffic. A model too large for one GPU would use tensor parallelism
across the GPUs of one node, as the [topic page](../ai-infrastructure-and-llmops/gpu-infrastructure-and-distributed-training.md#data-tensor-and-pipeline-parallelism)
explains, and change every cost line below.

### Routing, spill, and fallback through the gateway

The gateway already authenticates callers, applies quotas, and meters tokens. It gains a **route**
per application with two targets: `self-hosted` (weight `w`) and `hosted-eu` (weight `1 − w`, and
always the fallback).

**Figure 2 — A burst: queueing, spill to the hosted API, and scale-up.**

```mermaid
sequenceDiagram
    participant A as Support assistant
    participant G as Model gateway
    participant E as Engine pool
    participant H as Hosted EU API
    participant S as Autoscaler
    A->>G: chat call, 2,800 input tokens
    G->>E: route self-hosted
    E-->>G: stream tokens, first token 0.6 s
    S->>E: waiting requests above threshold for 60 s
    S->>S: request one more GPU node
    A->>G: next chat call
    G->>G: pool queue time estimate above 1 s
    G->>H: spill to hosted, same prompt
    H-->>G: stream tokens
    G-->>A: stream, route recorded as spill
    S-->>E: new replica ready after node, image, weights
    G->>E: spill ends, route self-hosted
```

How to read it: the gateway spills **before** a user waits, using the engine's waiting-request
count and its own queue-time estimate against NFR-1; spill also happens on 5xx, timeouts, and an
open circuit breaker. Spilled calls use the hosted model, so its prompts and evaluation results
must stay current: NFR-6 applies to both targets. A call never switches target mid-stream; if a
stream breaks, the application sees an error and retries, as today.

**Migration path:** `w` starts at 0 (shadow: send copies of 1% of calls and compare offline), then
5%, 25%, and 100% for the RAG assistant, then the agent assistant, each step gated by the release
gate and a week of online metrics (assumption).

### Capacity, autoscaling, and warm capacity

- **Floor:** 2 replicas, one per zone (availability, not load).
- **Ceiling:** 6 replicas (year-2 burst needs 5, plus one for upgrades), assumption.
- **Signal:** scale out when `vllm:num_requests_waiting` stays above 2 per replica for 60 s or KV
  usage `vllm:kv_cache_usage_perc` stays above 0.8 (assumption); scale in after 30 minutes below
  half of target (GPU start-up is slow, so scale in cautiously). An event-driven autoscaler such as
  KEDA's Prometheus scaler can feed these to the Horizontal Pod Autoscaler; a node autoscaler adds
  the GPU node.
- **Why not device activity:** a decode-heavy engine reports high engine activity at low and high
  load alike (see [measuring utilization](../ai-infrastructure-and-llmops/gpu-infrastructure-and-distributed-training.md#measuring-utilization)).
- **Cold start, in symbols:** `t_ready = t_node + t_image + Ψ · b_w ÷ B_pull + t_warm`. The node
  takes minutes, so NFR-4's 15 minutes is mostly node provisioning; with weights pre-cached on the
  node image or a local volume, the weight term disappears. Illustrative: 16 GB at
  `B_pull = 1 GB/s` is 16 s.
- **Warm pool or spill?** A warm idle GPU node costs the same 40 CU/hour as a running replica, so a
  "warm pool" here means **running the floor** and letting the hosted API absorb the minutes of
  scale-up. A scheduled scale-out 30 minutes before the known busiest hour (assumption: weekday
  mornings) is cheaper than permanent headroom.

### Model weights and releases

- **Storage:** weights in EU object storage, registered in the model registry with licence, source,
  checksum, and evaluation results ([MLOps](../ai-ml-foundations/mlops.md)); engine images in the
  container registry pinned by digest.
- **Distribution:** a node-level cache (pre-pulled when the node joins) so replicas start from local
  disk; all replicas of a release load the same digest.
- **Release:** a change to weights, quantization, engine version, or engine settings (batch limits,
  context limit) is a release: run golden set v3 offline against the current model, require the
  NFR-6 gate, then canary through the gateway at 5% with online metrics, then promote. Rollback is a
  gateway weight change back to the previous route, not a redeploy.

### GPU node pool and isolation

**Figure 3 — Deployment in the EU region.**

```mermaid
flowchart TB
    subgraph ZA["Zone A"]
        GA["GPU node, taint gpu=serving<br/>engine replica, cached weights"]
        CA["General node pool<br/>gateway replicas"]
    end
    subgraph ZB["Zone B"]
        GB["GPU node, taint gpu=serving<br/>engine replica, cached weights"]
        CB["General node pool<br/>gateway replicas"]
    end
    ZA ~~~ ZB
    CA --> GA
    CA --> GB
    CB --> GA
    CB --> GB
```

How to read it: gateway replicas in both zones can reach engine replicas in both zones, so losing
one GPU node loses half the pool, not a zone's traffic. Controls:

- **Dedicated pool:** taint plus toleration and node affinity, so only the serving engine lands on
  GPU nodes; device drivers, device plugin, and DCGM exporter installed by the GPU operator, versions
  pinned with the engine image. Whole GPUs, no time-slicing (no memory or fault isolation between
  slices).
- **Network:** namespace network policy admits only the gateway; egress only to the object storage
  endpoint and telemetry collectors. The engine's own API and metrics are never exposed outside the
  cluster.
- **Identity and supply chain (LLM04):** images signed and verified at admission; weights accepted
  only with a matching checksum from the registry; weight formats that cannot execute code on load.
- **Data:** the engine does not log prompts; trace bodies follow the observability rules (30 days,
  customer fields masked, Phase 7C assumption); everything stays in the EU region.
- **Abuse (LLM06):** the gateway's per-application token quotas and per-agent limits apply to both
  targets, and the agent assistant's per-task limits (8 model calls, 30,000 tokens) still bound runs.

### Observability

| Layer | Signals | Used for |
|---|---|---|
| Gateway | Calls, tokens in and out, route taken (self-hosted, spill, fallback), latency, errors per application | Metering, spill rate, SLOs |
| Engine | Waiting and running requests, KV-cache usage, time to first token, inter-token latency, preemptions | Autoscaling, NFR-1 and NFR-2 |
| Device | DCGM engine, tensor, and DRAM activity, memory used, health events | Capacity planning, failing GPUs |
| Traces | One trace per model call across gateway and engine (OpenTelemetry, as on [AI observability](../ai-security-and-governance/ai-observability.md)) | Debugging slow calls |
| Cost | GPU-hours × 40 CU ÷ tokens served; hosted CU for spilled tokens | FR-7 report, break-even tracking |

The measured `T` (tokens served per GPU-second at the SLO) replaces the illustrative 5,000 in
every formula after the first week of shadow traffic.

### Break-even: hosted versus self-hosted

**In symbols.** Hosted cost per million tokens is the blended rate
`p_blend = (V_in · p_in + V_out · p_out) ÷ (V_in + V_out)`. A GPU at average utilization `u` of `T`
serves `3,600 · T · u` tokens an hour, so self-hosted cost per million tokens is
`c_gpu · 10^6 ÷ (3,600 · T · u)`. They are equal at:

```text
T · u  =  c_gpu · 10^6 ÷ (3,600 · p_blend)
```

**Instantiated with the illustrative values:**

| Quantity | Arithmetic | Year 1 |
|---|---|---|
| Hosted cost per day | 26.75 + 8.6 | 35.35 CU |
| Blended hosted rate | 35.35 ÷ 57.8 | 0.612 CU per million tokens |
| Self-hosted floor per day | 2 GPUs × 24 × 40 | 1,920 CU |
| Daily capacity of the floor at `T = 5,000` | 2 × 5,000 × 86,400 | 864M tokens |
| Utilization of the floor | 57.8M ÷ 864M | 6.7% |
| Self-hosted cost per million tokens, as sized | 1,920 ÷ 57.8 | 33.2 CU (54× hosted) |
| Best case, `u = 1` | 40 × 10^6 ÷ (3,600 × 5,000) | 2.22 CU (3.6× hosted) |
| Break-even `T · u` | 40 × 10^6 ÷ (3,600 × 0.612) | about 18,200 tokens/s per GPU |
| Year 2 (3×) self-hosted with scale-out | about 2,300 CU/day (floor plus extra replicas in busy hours, assumption) versus 106 CU hosted | about 22× hosted |

Reading it: under these illustrative rates self-hosting never breaks even on tokens alone, because
even a fully busy GPU at `T = 5,000` costs 3.6 times the hosted rate, and AtlasMart's daily shape
(busiest hour 15%) caps average utilization near 28% of peak capacity even with perfect
autoscaling. Break-even needs `T · u` of about 18,200: for example a much smaller or quantized model
with `T` near 36,000 at `u = 0.5`, or a hosted rate several times higher than the illustrative
one. Staff time (on call for GPUs, about one engineer's share, not priced here) only widens the
gap. Real prices and a measured `T` can change the answer, so recompute with the
[FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md) method before deciding.

**Recommendation.** Keep the hosted API as the default (ADR GA-1 stands). Keep this design ready and
run a two-week, one-GPU shadow pilot only when one trigger fires: measured `T · u` above the
break-even, a non-cost requirement (prompts may not leave AtlasMart's network, a fine-tuned model
that wins on golden set v3, or the hosted model being withdrawn without an EU replacement), or
volume growth that fills GPUs around the clock, for example batch workloads in the troughs.

## Alternatives and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Hosted API only (current, reference recommendation) | Volume modest and diurnal; acceptable EU model terms | Weights or prompts must stay inside your network |
| Reserved capacity on a managed platform | Steady high volume, no GPU skills in-house | Utilization would be as low as here: same idle cost, less control |
| Managed GPU endpoint for an open-weight model | You want your own weights without running nodes and drivers | You need custom engines, node-level control, or the lowest unit cost |
| Self-hosted pool with hosted spill (reference design) | Busy GPUs, need for control, a team on call | Low utilization; no evaluation discipline for two models |
| Self-hosted only, no fallback | Air-gapped or legally required | Anything else: one bad release or GPU shortage becomes an outage |
| Smaller or quantized model | Quality verified on the golden set; raises `T` and lowers memory | Quality loss unmeasured |
| MIG partitions for a small model | Several small models (embeddings, rerankers) share a device with isolation | An LLM that needs the whole device's memory and bandwidth |
| Separate pools for prefill and decode | Very large volume where the two phases interfere | Two replicas: the extra moving parts cost more than they save |

## Failure modes and how the design handles them

- **GPU node or device fails.** Detect: device health events, engine readiness probe. Handle: the
  device plugin marks it unhealthy, the replica is rescheduled, the gateway's circuit breaker spills
  its share to hosted meanwhile.
- **Zone loss.** Handle: the surviving replica carries up to 3,500 tokens/s; the rest spills;
  autoscaler adds a node in the surviving zone if capacity exists.
- **No GPU capacity in the region during scale-out.** Detect: pending Pods and node-provisioning
  errors. Handle: spill continues; a small reservation covers the floor (assumption); never depend
  on on-demand GPUs for availability.
- **KV-cache exhaustion from long prompts.** Detect: KV usage near 1 and preemptions. Prevent: the
  16,384-token context limit, per-agent and per-task limits, scaling on KV usage.
- **Cold start during a spike.** Handle: spill to hosted; scheduled pre-scaling before the busy
  hour; cached weights.
- **Spill storm exhausts the hosted quota.** Detect: hosted 429s rising together with spill. Prevent:
  the hosted quota covers 100% of peak traffic, since the pool can disappear; alert on spill rate.
- **Quality regression from a new model, quantization, or engine version.** Prevent: the release gate
  on golden set v3 and the canary; rollback by gateway weight.
- **Driver and engine mismatch after a node-image upgrade.** Prevent: pinned driver, toolkit, and
  engine sets; upgrade one zone at a time with the other zone and the hosted API carrying traffic.
- **Tampered or wrong weights.** Prevent: checksum and signature checks at load; weights only from
  the EU registry.
- **Idle pool burning CU.** Detect: the FR-7 report shows utilization below the break-even. Handle:
  the decision is reviewed monthly; turning the route off is a gateway change.

## Evaluation rubric

| Area | Weak answer | Strong answer |
|---|---|---|
| Requirements | "Buy GPUs and run the model" | Asks which model and licence, tool-calling needs, fallback rules, capacity reservations, and who is on call |
| Estimation | No numbers, or GPUs from a benchmark | 2,408 and 4,817 tokens/s, `G = ceil(λ ÷ (T · ρ))` with `T` labelled, `T` derived from prefill and decode rates, Little's law, KV-cache check from the formula |
| Engine | "A web server with the model" | Continuous batching, paged KV cache, prefix caching, streaming, metrics |
| Scaling | CPU or GPU-activity autoscaling | Waiting requests and KV usage, slow scale-in, cold-start formula, spill while scaling, scheduled pre-scaling |
| Resilience | Self-hosted only | Gateway spill and fallback to the hosted EU API, two zones, circuit breaker, hosted quota sized for full traffic |
| Release | Swap weights in place | Release gate on golden set v3, canary by gateway weight, rollback without redeploy |
| Isolation | Shared nodes, open egress | Tainted pool, gateway-only ingress, egress allow-list, signed images, checksummed weights, EU only |
| Cost | Ignored, or "self-hosting is cheaper" | Break-even in symbols and CU, utilization of the floor, diurnal cap, staff cost noted, a clear recommendation with triggers |

## Extensions

1. **Multi-adapter serving.** The ML team wants three LoRA adapters (tone per team) on one base model.
   How do engine support for several adapters, memory, and the release gate change?
2. **Embeddings and reranking.** Move the embedding model and a cross-encoder reranker onto the pool.
   Would you use MIG partitions, a separate small-GPU pool, or CPUs, and what numbers decide?
3. **Fill the troughs.** Offline evaluation runs and nightly summarization could use the pool between
   18:00 and 08:00. Recompute `u` and the break-even.
4. **Second region.** Add disaster recovery in another EU region. What replicates (weights, images,
   routes), and does the hosted fallback make a second GPU pool unnecessary?
5. **Customer-facing assistant.** A customer chat assistant would multiply volume tenfold. Redo the
   estimate and the break-even, and say which NFRs tighten.

## Related topics

- [The architecture design method](design-method.md) — the twelve steps used above.
- [GPU infrastructure and distributed training](../ai-infrastructure-and-llmops/gpu-infrastructure-and-distributed-training.md)
  — memory budgets, the memory-bound decode argument, sharing and scheduling GPUs;
  [Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md) —
  batching, KV cache, quantization, and GPU autoscaling in depth;
  [Serving technologies compared](../ai-infrastructure-and-llmops/serving-technologies-compared.md).
- [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md) — the hosting
  decision, ADR GA-1, and the model gateway; [AI gateway exercise](ai-gateway.md) — quotas and
  fallback across providers; [AI platform exercises](ai-platform-exercises.md).
- [Case study 22: model-serving platform on Kubernetes](../end-to-end-case-studies/cs-22-model-serving-platform-on-kubernetes.md)
  — the same pattern where utilization justifies it; [AI evaluation](../ai-security-and-governance/ai-evaluation.md)
  — golden set v3 and the release gate; [AI observability](../ai-security-and-governance/ai-observability.md).
- [Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md)
  — taints, tolerations, and autoscaling; [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md).

## References

| Source | Type | Checked |
|---|---|---|
| W. Kwon et al., [Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180) (2023) | Paper (paged KV cache, vLLM) | 2026-12-05 |
| G.-I. Yu et al., [Orca: A Distributed Serving System for Transformer-Based Generative Models](https://www.usenix.org/conference/osdi22/presentation/yu), OSDI 2022 | Paper (iteration-level scheduling, continuous batching) | 2026-12-05 |
| vLLM documentation: [overview](https://docs.vllm.ai/en/latest/), [Production Metrics](https://docs.vllm.ai/en/latest/usage/metrics/), [Automatic Prefix Caching](https://docs.vllm.ai/en/latest/design/prefix_caching/), [Parallelism and Scaling](https://docs.vllm.ai/en/latest/serving/parallelism_scaling/) | Official project documentation (features, metric names, parallelism guidance) | 2026-12-05 |
| Kubernetes documentation: [Schedule GPUs](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/), [Dynamic Resource Allocation](https://kubernetes.io/docs/concepts/scheduling-eviction/dynamic-resource-allocation/), [Horizontal Pod Autoscaling](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/), [Node Autoscaling](https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/) | Official documentation | 2026-12-05 |
| KEDA, [Prometheus scaler](https://keda.sh/docs/latest/scalers/prometheus/) | Official project documentation (scaling on Prometheus queries) | 2026-12-05 |
| NVIDIA, [Time-Slicing GPUs in Kubernetes](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/gpu-sharing.html) and [DCGM feature overview](https://docs.nvidia.com/datacenter/dcgm/latest/user-guide/feature-overview.html) | Vendor documentation (no isolation between time-sliced replicas, device activity metrics) | 2026-12-05 |
| OWASP Gen AI Security Project, [LLM06:2026 Unbounded Consumption](https://genai.owasp.org/llm2026/llm062026-unbounded-consumption/) | Standard | 2026-12-05 |

## Review notes

- Full exercise for the D29-T05 inventory items "model hosting" and "distributed GPU inference"; H2s
  follow the [MCP server platform exercise](mcp-server-platform.md). Three Mermaid figures
  (containers, burst-and-spill sequence, two-zone deployment); check Figure 1 at phone width.
- Reused facts: 19,000 calls, 53.5M and 4.3M tokens a day, 35.35 CU/day, `p_in = 0.5` and
  `p_out = 2`, the model gateway, C-4, the agent's per-task limits, 1 GPU-hour = 40 CU, busiest hour
  15%, golden set v3 and the release gate, 30-day masked trace bodies (Phase 7C assumptions), ADR
  GA-1, and the illustrative GPU and model from the D24-T01 page.
- New exercise assumptions: 5 platform engineers; 2× burst; 3× growth; `T = 5,000` with `P = 10,000`
  and `D = 700`; `ρ = 0.7`; `W = 10` s; 16,384-token context limit; NFR targets (1.5 s, 20 tokens/s,
  99.9%, 15 minutes); pool min 2, max 6; autoscaling thresholds (2 waiting per replica, KV 0.8,
  60 s, 30 minutes); `B_pull = 1 GB/s`; migration steps 1% shadow, 5%, 25%, 100% with a week each; a
  small GPU reservation; year-2 self-hosted about 2,300 CU/day. Reviewer: recheck 2,816 and 226,
  2,229 + 179 = 2,408, 4,817, 0.79 and 1.58 calls/s, 7,225 and 14,450, 2 and 5 GPUs, 0.605 s and
  5,030, 16 and 48 in flight, 0.40 GB, 6.4 GB, 56 GB, 2.1 GB, 0.612, 864M, 6.7%, 33.2, 2.22,
  18,200, 22×.
- vLLM metric names (`vllm:num_requests_waiting`, `vllm:kv_cache_usage_perc`, time to first token,
  preemptions) read on the Production Metrics page on 2026-12-05; metric names change between
  releases, so pin them to the engine version deployed. No other engine is named here: D24-T03
  compares them. No GPU product, model, or real throughput is named.
- Links to batch 7C pages (D24 topics, D25 AI evaluation and observability, case study 22, the AI
  gateway exercise, the AI platform exercises collection) assume the batch paths.
