---
title: "Case study 22: Model-serving platform on Kubernetes with GPU scheduling and autoscaling"
description: "Orbitell Media serves open-weight LLMs and embedding models for six product teams on shared Kubernetes GPU pools, with token-aware autoscaling, priority classes, and evaluation-gated canaries."
domain: "End-to-end case studies"
level: "Advanced"
status: Draft
estimated_time: "90-120 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D24-T02
  - D24-T01
  - D24-T03
  - D24-T04
  - D11-T02
  - D20-T04
  - D17-T01
prerequisites:
  - ML infrastructure
  - Kubernetes architecture and workloads
  - Model serving and inference
  - LLM architecture decisions
tags:
  - case-study
  - gpu-scheduling
  - model-serving
  - autoscaling
  - llmops
---

# Case study 22: Model-serving platform on Kubernetes with GPU scheduling and autoscaling

> A media company wants its product teams to use open-weight language and embedding models on
> content it is not allowed to send to outside AI providers. Starting a model server on a GPU is
> the easy part. The hard part is sharing a small, expensive, slow-to-grow pool of GPUs between
> six teams with different deadlines, scaling on the signals that actually predict latency,
> replacing a model without degrading answers, and surviving the day a GPU node dies mid-sentence.

!!! abstract "Case facts"
    **Level:** Advanced (Level 3 throughout) · **Time:** 90-120 minutes · **Status:** Draft ·
    **Last verified:** 2026-12-05 · **Kubernetes:** v1.37 documentation (checked 2026-12-05)

The case follows the [design method](../system-design-exercises/design-method.md) and applies
[ML infrastructure](../ai-ml-foundations/ml-infrastructure.md),
[MLOps](../ai-ml-foundations/mlops.md),
[Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md),
[Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md), and
[GPU infrastructure and distributed training](../ai-infrastructure-and-llmops/gpu-infrastructure-and-distributed-training.md).
Every number is a labelled **Orbitell assumption** or arithmetic from one. Hardware figures are
symbols with illustrative values, never specifications of a real product. Cost units (CU) are
illustrative, not prices.

## Business context and outcome

Orbitell Media (fictional, `orbitell.example`) publishes news, video, and podcasts, and licenses
a large archive of third-party footage and articles. Six product teams want language models: a
**newsroom assistant** (drafts on unpublished stories), **subscriber support chat**, **search and
discovery** (embeddings), **trust and safety** (comment moderation), **localization** (overnight
subtitle translation), and **archive and rights** (tagging licensed material). A pilot on a hosted
LLM API was stopped by legal: archive licences and embargo terms forbid processing by third-party
AI providers. Three teams then rented GPUs separately, each idle most of the day.

Outcomes agreed with the Chief Technology Officer (CTO), the General Counsel, and the platform lead:

- **G-1:** one internal platform serves generation, embedding, and classification models to all
  six teams through one API, inside Orbitell's cloud tenancy.
- **G-2:** interactive features meet a latency objective at the busiest hour, also after losing a
  GPU node.
- **G-3:** a new model version reaches users only through evaluation gates; a bad one is
  withdrawn within minutes.
- **G-4:** GPU spend is visible per team, and utilization rises well above the pilot's.
- **G-5:** one team's burst cannot starve another team's interactive feature.

## Stakeholders and users

| Stakeholder | What they need | Role in decisions |
|---|---|---|
| Six product teams (about 60 engineers) | A stable model API, predictable latency, their own adapters | Platform customers |
| Journalists, editors (about 900), subscribers | Fast answers; content never leaves Orbitell | End users |
| General Counsel and rights team | Licensed and embargoed content stays inside Orbitell (C-1) | **Veto on any external processing** |
| Platform group (6 engineers, assumption) | Something operable with GPU-aware tooling | Build and run the platform |
| Model quality group (3 engineers) | Evaluation sets, gates, rollback authority | **Owns promotion decisions** |
| CTO and finance | One platform instead of three GPU islands; spend per team | **Decision maker for architecture** |

## Functional requirements

1. **FR-1** Teams call an OpenAI-compatible chat API with streaming, an embeddings API, and a
   classify API.
2. **FR-2** A request names a **model alias** (`chat-general`, `chat-general@v6`); the platform
   maps aliases to versions, and a pinned version lives 30 days after a change.
3. **FR-3** Teams attach a fine-tuned **adapter** (low-rank adaptation, LoRA) to a shared base model.
4. **FR-4** Overnight batch jobs use the same API in a batch tier, with a deadline.
5. **FR-5** New model versions pass offline evaluation, shadow traffic, and a staged canary with
   automatic rollback.
6. **FR-6** Each team has a token budget, a concurrency limit, a priority tier, and daily usage
   reports (tokens, GPU-hours).

## Non-functional requirements (measurable targets)

| ID | Attribute | Target | How measured |
|---|---|---|---|
| NFR-1 | Interactive latency | Time to first token (TTFT) p95 ≤ 1.5 s; inter-token latency (ITL) p95 ≤ 80 ms at the busiest hour | Gateway and engine histograms per model alias |
| NFR-2 | Availability | 99.9% of interactive requests per month succeed or fail fast with a retryable error | Gateway success ratio; synthetic prompts every minute |
| NFR-3 | Failure tolerance | Losing one GPU node keeps NFR-1 within 10 minutes | Game day each quarter |
| NFR-4 | Batch | Overnight batch done by 06:00 local on 99% of nights | Job completion records |
| NFR-5 | Release safety | No promotion with any must-pass failure; automatic rollback ≤ 10 minutes after an online gate breach | Release records; rollback drills |
| NFR-6 | Isolation | A team over its limits gets `429` with retry advice; other teams' TTFT p95 unchanged | Per-team gateway metrics during load tests |
| NFR-7 | Data boundary | **0** requests or logs containing content leave Orbitell's tenancy | Egress policy; flow-log review |
| NFR-8 | Utilization | Average busy fraction of the generation pool ≥ 40% over a week (pilot: far lower) | Engine busy-time and DCGM metrics |

## Workload assumptions and capacity estimates

| # | Orbitell assumption | Value |
|---|---|---|
| O-1 | Product teams on the platform | 6 |
| O-2 | Interactive generation: requests a day; average input / output tokens; output cap | 120,000; 1,800 / 300; 600 |
| O-3 | Busiest hour share of daily interactive traffic | 15% |
| O-4 | Overnight batch (00:00 to 06:00): input / output tokens a night | 60 M / 12 M |
| O-5 | Embeddings: indexing tokens a day; queries a day × tokens per query | 50 M; 2 M × 20 |
| O-6 | Moderation: comments a day, small classifier model | 1.5 M |
| O-7 | Chat model (hypothetical open-weight decoder): parameters P; bytes per weight b_w; layers L; key-value heads H_kv; head size d_head; bytes per cached value b_kv | 24 × 10⁹; 2; 40; 8; 128; 2 |
| O-8 | GPU memory M per GPU (symbol with an illustrative value, not a product specification); usable fraction u | 80 GB; 0.9 |
| O-9 | Node shapes: LLM pool 2 GPUs per node; shared pool 1 partitionable GPU per node | |
| O-10 | Measured output throughput of one chat replica on 2 GPUs at the NFR-1 latency: interactive T_out / batch T_batch; target busy fraction ρ | 2,000 / 3,000 tokens/s; 0.7 |
| O-11 | Typical TTFT; typical ITL | 0.5 s; 40 ms |
| O-12 | GPU cost unit (Phase 7C assumption); CPU cost unit | 1 GPU-hour = **40 CU**; 1 vCPU-hour = 1 CU |
| O-13 | New GPU node ready (median); weight read bandwidth from object storage / node-local disk | 7 min; 1 GB/s / 4 GB/s |
| O-14 | Reserved GPU capacity; anything above is on-demand and **not guaranteed** | 6 GPUs |

O-10 is the number most likely to be wrong: it must come from Orbitell's own load test. Every
result below is a formula first, so it can be redone when the measurement changes.

### Interactive load at the busiest hour

- **Requests:** 120,000 × 15% ÷ 3,600 = **5 requests/s**.
- **Tokens:** output 5 × 300 = **1,500 tokens/s**; input (prefill) 5 × 1,800 = 9,000 tokens/s.
- **In flight (Little's law):** duration ≈ TTFT + output × ITL = 0.5 + 300 × 0.04 = 12.5 s, so
  5 × 12.5 ≈ **63 sequences** generating at once.

### Memory: weights and KV cache from a formula

The key-value (KV) cache stores, for every token of every live sequence, one key and one value
vector per layer and KV head:

```text
KV bytes per token = 2 × L × H_kv × d_head × b_kv
                   = 2 × 40 × 8 × 128 × 2 = 163,840 bytes ≈ 0.164 MB
Worst-case sequence (1,800 in + 600 cap) = 2,400 tokens × 163,840 ≈ 0.393 GB
Weights W = P × b_w = 24 × 10⁹ × 2 bytes = 48 GB
KV budget, one GPU   = u × M − W = 0.9 × 80 − 48 = 24 GB  → 24 ÷ 0.393 ≈ 61 sequences
KV budget, two GPUs  = 0.9 × 160 − 48 = 96 GB             → 96 ÷ 0.393 ≈ 244 sequences
```

The fraction u covers activations and workspace; paged KV-cache allocation (Kwon et al.,
PagedAttention) keeps fragmentation low. Splitting the model across two GPUs (**tensor
parallelism**, TP = 2) quadruples the KV budget, which long newsroom documents need (see
[GPU infrastructure and distributed training](../ai-infrastructure-and-llmops/gpu-infrastructure-and-distributed-training.md)).

### Replicas and GPU-hours

```text
replicas_peak = ceil(peak output tokens/s ÷ (T_out × ρ)) + 1 spare for one node loss
              = ceil(1,500 ÷ (2,000 × 0.7)) + 1 = ceil(1.07) + 1 = 3 replicas = 6 GPUs
```

At the peak each replica carries about 63 ÷ 3 = 21 sequences, far inside its 244-sequence KV
budget, so **throughput, not memory, sets the replica count** for interactive traffic.

| Pool | Profile (assumption) | GPU-hours a day |
|---|---|---|
| LLM, interactive | 3 replicas × 8 business hours + 2 replicas × 16 hours, 2 GPUs each | (24 + 32) × 2 = **112** |
| LLM, batch | 12 M ÷ 3,000 tokens/s ≈ 4,000 s ≈ 1.1 replica-hours, run on the night floor | 0 extra (absorbed) |
| LLM, warm standby node | 1 node × 2 GPUs × 10 business hours | 20 |
| Shared (embeddings, reranker, moderation, small models) | 2 nodes × 1 partitioned GPU × 24 hours | 48 |
| Development and evaluation | 1 time-sliced GPU × 10 hours | 10 |
| **Total** | | **190** |

Batch fits the floor: at an assumed 2% of daily traffic per night hour (about 200 output
tokens/s), two floor replicas have 2 × 2,000 × 0.7 − 200 = 2,600 tokens/s spare, so 12 M output
tokens take about 1.3 hours. At an assumed 20,000 tokens/s per partition, 90 M embedding tokens
take 1.25 partition-hours: the shared pool is sized by **model count and availability**, not load.

## Constraints and assumptions

- **C-1** Licensed archive material, unpublished stories, and embargoed content may not be
  processed by third-party AI providers (licence and embargo terms, owned by the General Counsel).
- **C-2** One cloud region with three availability zones; managed Kubernetes on version 1.37; the
  platform group's GitOps flow from
  [case study 11](cs-11-enterprise-kubernetes-platform-with-gitops.md) is reused.
- **C-3** GPUs are scarce: 6 GPUs are reserved (O-14); on-demand capacity is often unavailable at
  short notice, and new GPU nodes take minutes (O-13).
- **C-4** Only open-weight models whose licences permit Orbitell's commercial use, approved by
  legal per model version.
- **C-5** Nine months to general availability.

## Architecture options considered

| Option | Summary | Strengths | Weaknesses |
|---|---|---|---|
| A. Each team runs its own GPU servers | Status quo: three GPU islands | Full team control | Idle GPUs, three ways to fail, no shared evaluation or quotas |
| B. Managed inference endpoints in Orbitell's cloud account | Provider-run model hosting that deploys open-weight models on GPUs inside the tenancy | No GPU drivers or schedulers to run; provider autoscaling | Less control of engine settings, sharing, and priority between teams; per-endpoint capacity; see the alternatives section |
| C. Shared Kubernetes serving platform with GPU pools, inference gateway, and gates (**chosen**) | Platform-owned model servers on dedicated GPU node pools; one gateway with per-team limits; evaluation-gated releases | Packing and priority across teams; one release process; reuses the Kubernetes platform | GPU drivers, operators, and capacity are Orbitell's problem; needs GPU-aware skills |

## Chosen architecture and rationale

Option C. The rule in one sentence: **teams own prompts and adapters; the platform owns GPUs,
model servers, routing, and promotion**, and every request is admitted against a team's budget
and priority before it reaches a GPU.

**Figure 1 — System context (C4 level 1).** The platform sits between products and GPU capacity.

```mermaid
flowchart TB
    APPS["Six product teams' services<br/>newsroom, support, search, moderation"]
    BATCH["Batch pipelines<br/>localization, archive tagging"]
    QUAL["Model quality group<br/>evaluation and promotion"]
    PLAT["Orbitell model-serving platform<br/>models.orbitell.example, internal"]
    REG["Model registry and weight store<br/>approved open-weight models"]
    K8S["Managed Kubernetes<br/>GPU and CPU node pools"]
    FIN["FinOps reporting<br/>tokens and GPU-hours per team"]
    APPS -->|"chat, embed, classify"| PLAT
    BATCH -->|"batch tier, deadlines"| PLAT
    QUAL -->|"gates, promote, roll back"| PLAT
    PLAT -->|"pull weights by digest"| REG
    PLAT -->|"schedule model servers"| K8S
    PLAT -->|"usage records"| FIN
```

How to read it: no arrow leads to an outside AI provider; C-1 is enforced by egress policy.

**Figure 2 — Containers (C4 level 2).** Admission, model servers, and platform control.

```mermaid
flowchart TB
    subgraph EDGE["Admission and routing"]
        GW["Inference gateway<br/>auth, team quotas, priority"]
        EPP["Endpoint picker<br/>queue and KV-cache aware"]
    end
    subgraph SERVE["Model servers on GPU pools"]
        LLM["chat-general replicas<br/>engine with paged KV cache,<br/>adapters loaded on demand"]
        EMB["embed-search, rerank,<br/>moderation replicas"]
    end
    subgraph CTRL["Platform control"]
        CAT[("Model catalog<br/>aliases, versions, owners")]
        ROLL["Release controller<br/>shadow, canary, rollback"]
        AS["Autoscalers<br/>pods on serving metrics,<br/>nodes on pending pods"]
        OBS["Metrics, traces, usage"]
    end
    EDGE ~~~ SERVE
    SERVE ~~~ CTRL
    GW --> EPP
    EPP --> LLM
    EPP --> EMB
    ROLL --> CAT
    CAT ~~~ AS
    AS ~~~ OBS
    GW --> CAT
    AS --> LLM
    LLM --> OBS
    GW --> OBS
```

How to read it: the gateway decides **whether** a request runs (team, budget, tier), the endpoint
picker **where** (shortest queue, free KV cache), the release controller **which version**.

- **Inference engine:** continuous batching (new sequences join the running batch every step),
  paged KV-cache allocation, prefix caching for shared system prompts; exports serving metrics.
- **Model server:** chat and embeddings APIs, streaming, health checks, adapter loading.
- **Kubernetes serving framework:** a custom resource per model deployment (weights by digest, GPU
  request, autoscaling signal, canary split), reconciled by an operator.

The table maps generic roles to projects whose owners' documentation (checked 2026-12-05)
describes them: a recognition aid, not a ranking (see
[Serving technologies compared](../ai-infrastructure-and-llmops/serving-technologies-compared.md)).

| Role | Projects whose documentation describes it (checked 2026-12-05) |
|---|---|
| Inference engine with paged KV cache and continuous batching | vLLM |
| Multi-framework model server | NVIDIA Triton Inference Server |
| Kubernetes serving framework (custom resources, canary, scale to zero, model caching) | KServe (its site describes generative and predictive serving, and joining CNCF as an incubating project); Ray Serve |
| Model-aware, load-aware routing for self-hosted models | Kubernetes Gateway API Inference Extension (InferencePool and an endpoint picker) |
| Event-driven pod autoscaling on external metrics | KEDA |
| GPU driver, container toolkit, device plugin, monitoring, partition manager | NVIDIA GPU Operator |

### GPU node pools and how GPUs are requested

Three tainted node pools, labelled by GPU feature discovery with GPU model and partition type:

| Pool | Nodes | How a pod gets a GPU | Who runs there |
|---|---|---|---|
| `gpu-llm` | 2 GPUs each, 2 to 4 nodes (+1 standby in business hours) | Whole GPUs through the **device plugin** extended resource (`nvidia.com/gpu: 2`) | `chat-general` replicas (TP = 2), batch on the same replicas |
| `gpu-shared` | 1 GPU each, 2 nodes, GPUs split into hardware partitions | Partition-sized extended resources advertised by the GPU Operator's partition manager | Embedding, reranker, moderation, small models |
| `gpu-dev` | 1 GPU, business hours | **Time-sliced** replicas of one GPU | Notebooks, evaluation runs |

**Device plugins** (stable since Kubernetes v1.26) advertise devices to the kubelet; pods ask for
whole integer counts, which cannot be overcommitted or shared between containers. **Dynamic
Resource Allocation (DRA)** uses claims instead: a pod references a ResourceClaim against a
DeviceClass, drivers publish ResourceSlices, and CEL expressions select devices. Checked on
kubernetes.io on 2026-12-05 (v1.37 documentation, the latest release): the feature gates page lists
`DynamicResourceAllocation` as stable from v1.34 and locked on from v1.35; prioritized lists and
admin access are stable from v1.36; device taints and extended-resource mapping (a DeviceClass can
serve pods that still request an extended resource name) are stable in v1.37; **partitionable
devices** and **consumable capacity** (sharing a device across claims) are **beta** in v1.36. The
DRA concept page also states a limitation that shapes this design: **the scheduler does not
preempt pods to free DRA-allocated devices**. ADR-01 records the choice.

### GPU sharing and partitioning choices

| Choice | Isolation | Favor when | Avoid when |
|---|---|---|---|
| Whole GPU per replica | Full | Large models, strict latency | Small models that leave most of a GPU idle |
| Hardware partitions (for example MIG on supported NVIDIA GPUs) | Dedicated compute and memory per partition, with fault isolation, as the GPU Operator documentation describes | Several small models needing predictable latency | Partition sizes do not fit the model; GPU lacks support |
| Time-slicing | **None**: the GPU Operator documentation states no memory or fault isolation between replicas, and per-container GPU metrics are not attributed | Development, notebooks, bursty low-priority work | Anything with a latency objective or another team's data |
| Several models or adapters in one server process | Process-level only | Many adapters on one base model (FR-3) | Untrusted code or models from different trust levels |
| DRA shared claims or partitionable devices | Driver-defined | Later: once beta features mature and preemption limits are acceptable | Today on the latency-critical pool (ADR-01) |

### Model weights and cold starts

A cold replica's time to ready is a sum, and each term has its own fix:

```text
t_ready = t_node + t_image + t_weights + t_warmup
t_weights = W ÷ read bandwidth = 48 GB ÷ 1 GB/s ≈ 48 s from object storage,
                                 48 GB ÷ 4 GB/s ≈ 12 s from node-local disk
t_node ≈ 7 min when no GPU node is free (O-13)
```

- **Weights are not in images.** Images hold the engine and server; weights live in the weight
  store by digest, so an engine patch does not re-ship 48 GB and a model change rebuilds nothing.
- **Node-local cache.** A cache agent on every `gpu-llm` node pre-pulls the *active* and *canary*
  versions, so a rescheduled replica loads in seconds.
- **Warm-up before ready.** The startup probe passes only after weights are loaded, execution
  graphs captured, and a fixed prompt answered.
- **The node term dominates.** A standby node in business hours turns 7 minutes into about one;
  at night the two-replica floor absorbs one loss (NFR-3).

### Autoscaling on LLM signals

GPU utilization is a poor signal for generation: it can read high while latency is fine, or low
while requests queue for KV-cache space. Orbitell scales pods on **queue depth per replica** with
**KV-cache utilization** as a guard, and alerts on TTFT. vLLM exports these as
`vllm:num_requests_waiting`, `vllm:kv_cache_usage_perc`, and `vllm:time_to_first_token_seconds`
(metrics design page, checked 2026-12-05). The Horizontal Pod Autoscaler computes
`desired = ceil(current × current value ÷ target value)`; with a target of 4 waiting per replica:

```text
3 replicas, 21 waiting in total → 7 per replica → ceil(3 × 7 ÷ 4) = ceil(5.25) = 6 replicas
```

The pod autoscaler is capped at the pool maximum (4 replicas, 8 GPUs); beyond it, admission
control takes over (Figure 7). The node autoscaler adds a node only for a pending pod, and waits
30 minutes (assumption) before scale-down, because a released GPU node may not come back.
**Scale to zero** saves GPU-hours but turns the first request into a cold start of tens of
seconds (weights cached) to minutes (no node): allowed only for batch models and long-tail
adapters; interactive aliases keep a floor of two.

### Multi-model hosting and priority

| PriorityClass (assumption) | Value | Preemption | Workloads |
|---|---|---|---|
| `serving-critical` | 100,000 | May preempt lower classes | Interactive LLM replicas, online moderation |
| `serving-standard` | 50,000 | May preempt lower classes | Embeddings, reranker, adapters' dedicated replicas |
| `batch-flex` | 1,000 | `preemptionPolicy: Never` (non-preempting, stable since v1.24) | Batch-only replicas, evaluation runs |
| `dev-best-effort` | 0 | Never | Notebooks on the time-sliced pool |

Adapters (FR-3) load into shared `chat-general` replicas on first use and are evicted by least
recent use: six teams share one copy of the base weights.

**Figure 3 — Deployment.** One region, three zones; GPU pools spread across zones where the
provider has capacity.

```mermaid
flowchart TB
    subgraph REGION["Cloud region, managed Kubernetes 1.37"]
        subgraph CPU["CPU node pool, zones a b c"]
            GWD["Gateway x3, endpoint pickers x2"]
            CTL["Serving operator, release controller,<br/>autoscalers, metrics stack"]
            GWD ~~~ CTL
        end
        subgraph LLMP["gpu-llm pool, tainted"]
            N1["Node a: 2 GPUs<br/>chat-general replica"]
            N2["Node b: 2 GPUs<br/>chat-general replica"]
            N3["Node c: 2 GPUs, peak or standby"]
        end
        subgraph SHP["gpu-shared pool, tainted"]
            S1["Node a: partitioned GPU"]
            S2["Node b: partitioned GPU"]
        end
        CPU ~~~ LLMP
        LLMP ~~~ SHP
    end
    WS[("Weight store<br/>object storage, by digest")]
    GWD --> N1
    GWD --> N2
    GWD --> S1
    N1 -->|"private endpoint only"| WS
```

How to read it: replicas of one model sit in different zones so one zone outage leaves a
replica; the reserved floor (6 GPUs) is the two `gpu-llm` nodes plus the two shared GPUs.

## Request and data flow walkthrough

### Happy path: a newsroom draft request

**Figure 4 — An editor asks for three headline drafts.** The request is admitted, routed to the
least-loaded replica, and streamed back.

```mermaid
sequenceDiagram
    participant A as Newsroom service
    participant G as Inference gateway
    participant P as Endpoint picker
    participant R as chat-general replica b
    participant U as Usage store
    A->>G: POST chat, model chat-general, adapter newsroom-style, stream
    G->>G: team newsroom, tier critical, 4,200 of 9,000 tokens/min used
    G->>P: pick endpoint for chat-general v6
    P->>P: replica a 6 waiting, replica b 1 waiting and KV 40 percent
    P-->>G: replica b
    G->>R: forward request
    R->>R: prefix cache hit on system prompt, prefill, join running batch
    R-->>G: first token after 0.7 s
    R-->>G: tokens stream at about 40 ms each
    R-->>A: final chunk, 2,050 input and 180 output tokens
    G->>U: team, alias, version, tokens, latency
```

How to read it: the gateway admits or refuses with `429`; queueing happens inside the engine,
where it is measured and drives scaling. Budget at p95: gateway and picker 15 ms, queue wait
300 ms, prefill 600 ms (prefix cache skips the system prompt), inside the 1.5 s TTFT of NFR-1.

### Failure path: a GPU node fails mid-stream

**Figure 5 — Node a loses a GPU while 21 sequences are streaming.** Requests that have not sent a
token are retried; streams already under way end with a resumable error.

```mermaid
sequenceDiagram
    participant A as Client service
    participant G as Inference gateway
    participant R1 as Replica a
    participant R2 as Replica b
    participant K as Kubernetes and GPU health
    R1--xG: connection reset during generation
    G->>G: 9 requests had sent no token, 12 had
    G->>R2: retry the 9 unsent requests
    R2-->>A: normal streams for the 9
    G-->>A: for the 12, error event stream_interrupted with tokens sent so far
    A->>G: continue request with partial answer as prefix
    G->>R2: prefill prompt plus partial answer, then generate
    K->>K: GPU health check fails, node tainted and drained
    K->>K: replacement replica scheduled on standby node
    Note over K: weights from node cache, ready in about 1 minute
```

How to read it: generation has no side effects, so a request with no output yet is retried once
elsewhere. Re-sending a half-streamed answer would show duplicate text, so the gateway ends it
with a typed error and the client continues (the partial text becomes a prefix, one extra
prefill) or restarts. The device fault is reported by the GPU Operator's monitoring; the picker
drops the replica when readiness fails. At night, with no standby, the other floor replica
carries the load while the node autoscaler requests a replacement.

### Failure path: a bad model version

**Figure 6 — Release states for `chat-general` v7.** Every arrow forward is a gate; every state
can fall back to the previous version.

```mermaid
stateDiagram-v2
    [*] --> Registered
    Registered --> OfflineEval: licence approved, weights signed
    OfflineEval --> Rejected: any must-pass failure or a metric drop over 2 points
    OfflineEval --> Shadow: gates pass
    Shadow --> Canary5: 24 h shadow, no regressions
    Shadow --> Rejected: shadow comparison fails
    Canary5 --> Canary25: online gates hold for 2 h
    Canary25 --> Active: online gates hold for 24 h
    Canary5 --> RolledBack: gate breach for 10 min
    Canary25 --> RolledBack: gate breach for 10 min
    RolledBack --> [*]
    Active --> [*]
```

How to read it: **offline gates** use golden sets (500 newsroom prompts, 300 support
conversations, 40 must-pass safety cases, assumption) scored as in
[AI evaluation](../ai-security-and-governance/ai-evaluation.md), plus TTFT and throughput within
10% of v6. **Shadow** scores v7 on a 1% copy of live requests and discards its answers. **Online
gates:** error rate, TTFT, length drift, refusal and guardrail rates, thumbs-down rate. A
quantized v7 build once passed offline gates but raised refusals on embargo-related prompts at 5%
canary; the controller set its alias weight to 0% inside the 10-minute window.

### Failure path: a burst that exhausts the GPUs

A breaking story triples newsroom and support traffic; no on-demand GPUs are available (C-3).

**Figure 7 — Admission when the pool cannot grow.** Capacity is protected for the critical tier;
everything else waits, degrades, or is refused with advice.

```mermaid
flowchart TB
    B["Queue per replica above target,<br/>pod autoscaler wants more"] --> N{"Node autoscaler<br/>gets a GPU node?"}
    N -->|"yes, about 7 min"| UP["Add replicas, done"]
    N -->|"no capacity"| P1["Preempt batch-flex and<br/>dev pods on gpu-llm"]
    P1 --> P2["Pause batch tier<br/>deadline monitor alerts at 04:00"]
    P2 --> Q{"Critical queue<br/>still above target?"}
    Q -->|"no"| OK["Serve critical, batch resumes later"]
    Q -->|"yes"| D1["Lower output cap 600 to 300<br/>for standard tier"]
    D1 --> D2["Shed standard tier with 429<br/>and retry-after"]
    D2 --> D3["Route non-restricted support chat<br/>to a smaller model alias"]
```

How to read it: the order is fixed in advance (ADR-04): deferrable work first, then quality of
non-critical work, then non-critical requests. Overflow to a hosted API is barred for restricted
content by C-1 (gateway patterns: [case study 18](cs-18-multi-model-ai-gateway.md)).

### Failure path: a GPU driver or operator upgrade

**Figure 8 — Blue-green node-pool upgrade.** The driver, container toolkit, engine version, and
model build form one tested combination, never upgraded separately in production.

```mermaid
flowchart TB
    M["Compatibility matrix updated:<br/>driver, toolkit, engine, model build"] --> ST["Staging pool upgraded,<br/>validator and smoke evaluation"]
    ST --> NP["New gpu-llm-green pool,<br/>one node, new driver image"]
    NP --> C1["Canary replica on green:<br/>performance gate and 5% traffic"]
    C1 --> OKG{"Gates hold<br/>for 24 h?"}
    OKG -->|"no"| RB["Drain green, keep blue,<br/>open a vendor case"]
    OKG -->|"yes"| MV["Move replicas one at a time,<br/>disruption budget keeps 2 ready"]
    MV --> KEEP["Keep blue pool at zero nodes<br/>for 48 h, then delete"]
```

How to read it: an in-place driver upgrade restarts every GPU workload on a node, and a
driver-engine mismatch crash-loops every replica at once. The green node runs at night.

## Data model and storage decisions

| Store | Contents | Retention | Notes |
|---|---|---|---|
| Model catalog | Alias → version → weight digest, licence approval, owner, state (Figure 6), gate results | Life of the platform | Git-backed; the release controller writes state changes through pull requests |
| Weight store | Weights and adapters by digest, signatures, model cards | Active versions plus the two previous | Private endpoint only; encrypted at rest |
| Node-local cache | Weights of *active* and *canary* versions | Until evicted | Rebuilt from the weight store; never authoritative |
| Usage store | Per request: team, alias, version, tokens, latency, outcome, trace id | 13 months (assumption) | No prompt or response text; a separate 1% sample (30 days, embargo-tagged excluded) feeds quality review |

## API and integration contracts

- **Chat:** OpenAI-compatible; `model` is an alias; optional `adapter`; header `x-orbitell-team`
  must match the caller's workload identity. Interrupted streams end with `event: error`,
  `code: stream_interrupted`, and `tokens_sent`.
- **Embeddings, classify, batch:** batched input up to 256 items with the resolved version in the
  response; batch takes a JSON Lines file and a deadline, retries are idempotent per line id.
- **Model deployment request:** a pull request with alias, weight digest, licence ticket, GPU
  shape, autoscaling target, and priority class. Pinned aliases (`@v6`) return `410` with the
  replacement named after 30 days.

## Security and trust boundaries

- **Data boundary (C-1, NFR-7).** No internet egress from GPU nodes; model servers accept traffic
  only from the gateway; prompts are logged only in the embargo-excluding 1% sample.
- **Model supply chain (OWASP LLM04 Supply Chain).** Catalog-approved, signed weights by digest,
  in formats that cannot execute code when loaded; signed images admitted by policy (see
  [Infrastructure and supply-chain security](../security-architecture/infrastructure-and-supply-chain-security.md)).
- **Adapters (OWASP LLM05 Data and Model Poisoning).** Team adapters are trained on team data;
  each passes the same safety must-pass cases before it can load into a shared replica.
- **Unbounded consumption (OWASP LLM06).** Per-team token budgets and concurrency limits, output
  caps, and maximum prompt length at the gateway; a looping caller exhausts its own budget only.
- **Tenancy and identity.** Callers use workload identity mapped to a team and tier; teams get no
  exec or log access to shared model servers; team-owned models run in team namespaces with a
  ResourceQuota on `requests.nvidia.com/gpu`, as the Kubernetes quota documentation shows.

## Reliability, failover, and disaster recovery

| Failure | Detection | What happens | User impact |
|---|---|---|---|
| GPU or node fault | GPU health metrics, readiness | Figure 5; standby or autoscaled replacement | 12 resumable errors at peak; TTFT recovers within NFR-3 |
| Zone outage | Node and probe failures | Replicas in other zones carry load; admission sheds standard tier until replacements run | Degraded quality for standard tier |
| Bad model version | Online gates | Figure 6 rollback by alias weight | Up to 10 minutes of canary traffic affected |
| Weight store unreachable | Pull errors | Cached weights keep running replicas alive; new versions blocked | None until a node is replaced |
| Region loss | Provider status | Rebuild in a second region from Git and the replicated weight store; GPU capacity there is not reserved (RTO 24 h, assumption) | Features fall back to non-AI flows |

## Scaling and performance strategy

- **Bottleneck: GPUs.** At 10× interactive traffic: ceil(15,000 ÷ 1,400) + 1 = 12 replicas, 24
  GPUs, a capacity-reservation conversation months ahead.
- **Levers first:** prefix caching; a smaller model for simple support intents (see
  [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md));
  quantized weights that free KV memory, admitted only through Figure 6. The endpoint picker
  avoids replicas above 85% KV usage (assumption), which long newsroom prompts reach first.

## Observability and operations

- **Signals:** per alias and version, TTFT and ITL histograms, queue depth, KV usage, prefix-cache
  hits, tokens, errors, refusals (see [AI observability](../ai-security-and-governance/ai-observability.md));
  per GPU, utilization, memory, and device errors from the GPU Operator's exporter; per team,
  tokens against budget, `429` counts, GPU-hours.
- **Alerts and runbooks:** TTFT burn rate against NFR-1, GPU pods pending over 10 minutes, batch
  deadline risk at 04:00, any device error; runbooks to drain a GPU node, roll back an alias, and
  apply the Figure 7 order by hand.

## Deployment and release strategy

Platform components use the GitOps pipeline of
[CI/CD pipeline design](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md);
models follow Figure 6 with the model quality group's approval; drivers and operators follow
Figure 8, quarterly or for security fixes.

## Cost model

Token volumes first (O-2, O-4, O-5): generation **276 M input and 48 M output tokens a day**
(216 M + 60 M in; 36 M + 12 M out), embeddings 90 M tokens a day.

Platform cost at the Phase 7C assumption **1 GPU-hour = 40 CU** (illustrative) and 1 vCPU-hour =
1 CU:

| Line | Per day | Per month (× 30) |
|---|---|---|
| GPU: 190 GPU-hours × 40 CU | 7,600 CU | 228,000 CU |
| CPU: about 32 vCPU (gateway, pickers, controllers, metrics, cache agents) × 24 h | 768 CU | 23,040 CU |
| **Total** | **8,368 CU** | **251,040 CU** |

Showback by pool: the generation pool (132 GPU-hours = 5,280 CU a day) serves 48 M output tokens,
about **110 CU per million output tokens** including their input; the shared pool costs 1,920 CU a
day for embeddings and classification.

**Break-even against a hosted API** at the illustrative rates p_in = 0.5 CU and p_out = 2 CU per
million tokens (not prices): each output token with its r = 1,800 ÷ 300 = 6 input tokens costs
(6 × 0.5 + 2) ÷ 10⁶ = 5 × 10⁻⁶ CU, so a GPU-hour breaks even at

```text
t_gpu* = 40 ÷ (3,600 × ρ × 5 × 10⁻⁶) ≈ 3,175 output tokens/s per GPU at ρ = 0.7
Orbitell: 2,000 ÷ 2 = 1,000 per GPU at the peak, far less averaged over the day
```

On these rates the hosted path is much cheaper (276 × 0.5 + 48 × 2 = 234 CU a day against 5,280),
but the two rates are not calibrated against each other: the formula transfers, the verdict does
not. Orbitell self-hosts because of C-1. The driver is **output tokens per GPU-hour**, raised by
batch on the floor, adapters on one base model, and a smaller night floor; the standby node (20 of
190 GPU-hours) is the price of NFR-3. See
[Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md).

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Measured T_out far below the assumption | Medium | High | Load test before reserving capacity; formula-based sizing redone |
| No on-demand GPUs during a burst | High | High | Figure 7 shedding order; reservation for the floor; smaller model alias |
| Driver and engine mismatch after an upgrade | Medium | High | Compatibility matrix, green pool, canary node |
| A quantized or new model degrades quality subtly | Medium | Medium | Offline and online gates; must-pass safety cases; 30-day pins |

## Architecture Decision Records

### ADR-01: Whole GPUs through the device plugin now, DRA later for the shared pool

- **Context.** The critical pool relies on priority preemption to reclaim GPUs from batch and dev
  pods; the DRA concept page (checked 2026-12-05) states the scheduler does not preempt for DRA
  devices; sharing features in DRA (partitionable devices, consumable capacity) are beta in v1.36.
- **Decision.** `gpu-llm` and `gpu-shared` use device-plugin extended resources (whole GPUs and
  hardware partitions); DRA is piloted on `gpu-dev`.
- **Consequences.** Mature, preemptible scheduling today; partition layouts are fixed per node.
  Revisit when DRA preemption or consumable capacity changes status; extended-resource mapping
  (stable in v1.37) lets existing pod specs move without rewrites.

### ADR-02: Scale on queue depth with a KV-cache guard, route by engine metrics

- **Context.** GPU utilization does not predict TTFT for continuous-batching engines.
- **Decision.** Pod autoscaling on waiting requests per replica (target 4); endpoint picker routes
  on queue and KV usage; TTFT is the alerting objective.
- **Consequences.** Needs engine metrics scraped every second; the target is re-tuned after each
  engine upgrade.

### ADR-03: Weights out of images, cached on nodes, interactive floors never zero

- **Context.** O-13: weights take 12 to 48 s to load, nodes 7 minutes to appear.
- **Decision.** Weights by digest in the weight store, pre-pulled to node caches; interactive
  aliases have a floor of two replicas; scale to zero only for batch models and long-tail adapters.
- **Consequences.** Floor and standby cost 84 GPU-hours a day beyond the busy-hour need (standby
  20 plus the off-peak floor 2 × 2 × 16 = 64); cold starts disappear from interactive paths.

### ADR-04: Fixed degradation order when GPUs run out

- **Context.** C-3: bursts can exceed what can be bought in minutes.
- **Decision.** Figure 7 order: preempt batch and dev, pause batch, cap output, shed standard
  tier, route to a smaller model; never overflow restricted traffic outside the tenancy.
- **Consequences.** Product teams know in advance what degrades; batch deadlines can be missed on
  news-heavy nights (NFR-4 allows 1%).

## Alternative designs and why they were rejected

**Managed inference endpoints in Orbitell's cloud account (Option B).** Provider-run hosting
deploys open-weight models onto managed GPU instances in the customer's account and region, which
can satisfy C-1. Service names verified on their owners' pages on 2026-12-05, for recognition only:

| Provider | Service documentation page |
|---|---|
| AWS | Real-time inference - Amazon SageMaker AI |
| Microsoft | Online endpoints for real-time inference - Azure Machine Learning |
| Google Cloud | Overview of getting inferences on Agent Platform - Gemini Enterprise Agent Platform |

Rejected for phase 1 because Orbitell needs cross-team priority and preemption on one pool,
adapters on one base model, and engine settings an endpoint-per-model service may not expose
(questions to check, not claims about any product). It **wins when** no team can run GPU drivers
and operators, when each model's traffic fills its own endpoint, or when GPU capacity is easier
to obtain through the service. **A hosted LLM API** wins for any workload outside C-1, such as
support answers on public topics; Orbitell keeps it as a later routing option.

## Questions for the learner

1. The load test gives T_out = 1,200 tokens/s per replica. Recompute replicas, GPU-hours, and CU
   per million output tokens.
2. Double the output cap to 1,200 tokens. Which changes first: KV budget, replicas, or queue depth?
3. Trust and safety wants moderation in the critical tier. What changes in Figure 7 and the
   shared pool?
4. DRA gains scheduler preemption. Write the follow-up actions that supersede ADR-01.
5. Design the editor's handling of `stream_interrupted` so nobody sees duplicated text.

## Related topics

- **Before:** [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md); [MLOps](../ai-ml-foundations/mlops.md); [Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md); [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md); [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md).
- **Alongside:** [Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md); [Serving technologies compared](../ai-infrastructure-and-llmops/serving-technologies-compared.md); [GPU infrastructure and distributed training](../ai-infrastructure-and-llmops/gpu-infrastructure-and-distributed-training.md); [AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md); [Exercise: GPU inference cluster](../system-design-exercises/gpu-inference-cluster.md); [Case study 18: multi-model AI gateway](cs-18-multi-model-ai-gateway.md); [Case study 23: LLM evaluation and observability platform](cs-23-llm-evaluation-and-observability-platform.md); [Case study 11: enterprise Kubernetes platform](cs-11-enterprise-kubernetes-platform-with-gitops.md); [Platform engineering](../devops-and-platform-engineering/platform-engineering.md); [Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md).
- **Next:** [Advanced AI architectures](../emerging-architectures/advanced-ai-architectures.md):
  mixture-of-experts and long-context serving.

## References

| Source | Type | Checked |
|---|---|---|
| Kubernetes documentation: [Dynamic Resource Allocation](https://kubernetes.io/docs/concepts/scheduling-eviction/dynamic-resource-allocation/); [Feature gates](https://kubernetes.io/docs/reference/command-line-tools-reference/feature-gates/); [Device plugins](https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/device-plugins/) | Official documentation, v1.37 (DRA and sub-feature stages, preemption limitation, extended-resource rules) | 2026-12-05 |
| Kubernetes documentation: [Pod priority and preemption](https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/); [Resource quotas](https://kubernetes.io/docs/concepts/policy/resource-quotas/); [Horizontal Pod Autoscaling](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/) | Official documentation (non-preempting classes, GPU quotas, scaling formula) | 2026-12-11 |
| NVIDIA, [About the NVIDIA GPU Operator](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/overview.html) and [Time-slicing GPUs in Kubernetes](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/gpu-sharing.html) | Vendor documentation (operator components, partition and time-slicing isolation) | 2026-12-05 |
| Woosuk Kwon et al., [Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180) (2023) | Research paper (paged KV cache) | 2026-12-05 |
| vLLM, [Metrics](https://docs.vllm.ai/en/latest/design/metrics.html) | Project documentation (queue, KV-cache, TTFT metric names) | 2026-12-05 |
| [KServe](https://kserve.github.io/website/) and [Kubernetes Gateway API Inference Extension](https://gateway-api-inference-extension.sigs.k8s.io/) | Project documentation (serving framework features; InferencePool and endpoint picker) | 2026-12-05 |
| AWS, [Real-time inference - Amazon SageMaker AI](https://docs.aws.amazon.com/sagemaker/latest/dg/realtime-endpoints.html); Microsoft, [Online endpoints for real-time inference](https://learn.microsoft.com/en-us/azure/machine-learning/concept-endpoints-online); Google Cloud, [Overview of getting inferences on Agent Platform](https://cloud.google.com/vertex-ai/docs/predictions/overview) | Provider documentation (managed inference alternative; names only) | 2026-12-05 |
| OWASP Gen AI Security Project, [Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/) | Industry guidance (LLM04, LLM05, LLM06) | 2026-12-05 |

## Review notes

- Template H2s in order, then Related topics, References, Review notes. Eight Mermaid figures:
  context, containers, deployment, happy path, node failure mid-stream, bad version (states),
  burst admission, driver upgrade. Check Figures 2 and 3 (stacked subgraphs) at phone width.
- Kubernetes checked 2026-12-05 on v1.37 docs (latest 1.37.3, 2026-11-25): the DRA concept page
  shows "Stable since v1.35" (gate locked); the feature gates table lists stable from v1.34, as the
  v1.34 release blog says. Recheck sub-feature stages each minor release.
- Hardware values are illustrative symbols (O-7, O-8, O-10), not product specifications. Recheck:
  163,840 bytes per token, 61 and 244 sequences, 5 requests/s, 63 in flight, 3 replicas, 190
  GPU-hours, 8,368 CU a day, 251,040 CU a month, 110 CU per million output tokens, 3,175 tokens/s.
- Left to D24-T01: CUDA, interconnects, distributed training. Batch-page links (D24 topics, AI
  evaluation and observability, case studies 18 and 23, the GPU inference exercise) resolve; the content validator checks them.
