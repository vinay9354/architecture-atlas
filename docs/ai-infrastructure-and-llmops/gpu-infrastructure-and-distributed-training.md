---
title: GPU infrastructure and distributed training
description: "Why GPUs, how to budget GPU memory for weights, KV cache, and training state, sharing and scheduling GPUs on Kubernetes, data, tensor, and pipeline parallelism, checkpoints, and utilization."
domain: "AI infrastructure, model serving, and LLMOps/GenAIOps"
level: Intermediate
status: Draft
estimated_time: "50-65 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D24-T01
prerequisites:
  - ML infrastructure
  - LLM fundamentals
  - LLM architecture decisions
  - Kubernetes architecture and workloads
tags:
  - ai-infrastructure-and-llmops
  - gpu
  - distributed-training
  - kubernetes
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# GPU infrastructure and distributed training

> A GPU is a machine for moving numbers from memory into thousands of arithmetic units and back.
> Whether a model trains in hours or weeks, and whether an endpoint answers ten users or a thousand,
> usually depends less on how fast those units compute than on how much memory the model needs and
> how fast that memory can be read. Architects who can do that arithmetic in symbols can size a
> cluster, spot a waste of money, and say no to a GPU project with numbers instead of opinions.

!!! abstract "Page facts"
    **Level:** Intermediate (why GPUs exist and the memory hierarchy are Level 1; memory budgets,
    Kubernetes GPU scheduling, and partitioning are Level 2; parallelism choices, interconnect-aware
    placement, checkpoint strategy, and the AtlasMart fine-tuning decision are Level 3) ·
    **Status:** Draft · **Time:** 50-65 minutes · **Last verified:** 2026-12-05

## Learning objectives

After this page you should be able to:

- Explain why GPUs suit neural networks, and why token generation is usually memory-bound.
- Budget GPU memory for serving (weights, KV cache, overhead) and training (weights, gradients,
  optimizer state, activations) from formulas with labelled assumptions.
- Choose whole GPUs, partitions, or time-slicing, and explain device plugins and DRA on Kubernetes.
- Combine data, tensor, and pipeline parallelism and sharded optimizers on the interconnect hierarchy.
- Plan checkpoints and weight distribution, and measure GPU utilization without being misled.

## Prerequisites

- [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md) — CPU versus GPU, data parallelism,
  all-reduce, training clusters, and gang scheduling; not repeated here.
- [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md#autoregressive-generation) —
  tokens and autoregressive generation, which is where the KV cache comes from.
- [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md#decision-1-managed-api-reserved-capacity-or-self-hosted)
  — hosted API versus reserved capacity versus self-hosting.
- [Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md)
  — requests, limits, taints, tolerations, and node pools.

## The problem this solves

Phase 6 stopped at "do we need a GPU at all?". For large models the answer is yes, and new questions
follow. Will the model fit in one device? How many users can one device serve? Can three teams share
one safely? Why do eight GPUs train only three times faster than one? Where do 100 GB checkpoints go,
and how long do new nodes wait for weights? A GPU-hour costs 40 CU against 1 CU for a vCPU-hour in
this course's illustrative rates, so every answer is also a cost decision.

## What it is

**GPU infrastructure** is the hardware, drivers, schedulers, storage, and networks that let models
run on accelerators: GPU nodes and interconnects, the CUDA stack, Kubernetes device allocation,
partitioning, checkpoint and weight storage, and telemetry showing whether devices do useful work.
**Distributed training** spreads one training job over many GPUs, splitting the data (data
parallelism), single layers (tensor parallelism), groups of layers (pipeline parallelism), or the
training state itself (sharded optimizers such as ZeRO and FSDP).

This page uses one **illustrative GPU, not a product**: memory `M = 80 GB`, dense 16-bit peak
`F = 4 × 10^14` FLOP/s, memory bandwidth `B_mem = 2 × 10^12` bytes/s. Real devices differ;
use the owner's current specification page for real figures. GPU-hours convert to cost units with
the Phase 7C assumption **1 GPU-hour = 40 CU** (illustrative, not a price).

## Mental model

A GPU is a **huge kitchen with a narrow pantry door**. Hundreds of cooks (arithmetic units) work in
parallel on identical recipes, and a tiny counter beside each station (on-chip memory) holds what
they are using right now. Everything else sits in the pantry (GPU main memory), and only so many
crates per second fit through the door (memory bandwidth). Training a big model is a banquet: the
cooks are busy, and the door is the second worry. Generating tokens for one customer is making one
sandwich at a time: every sandwich needs a trip through the whole pantry (all the weights) for one
slice of bread. You make it worthwhile by making many sandwiches per trip (batching).

**Where the analogy breaks:** an idle GPU costs as much as a busy one, and a GPU cannot add a
second door: memory size and bandwidth are fixed, so the levers are fewer bytes (smaller or
quantized models), more reuse per byte (batching, fused kernels), or more GPUs (plus communication).

## Key terms

| Term | Meaning on this page |
|---|---|
| GPU (accelerator) | A processor with many simple cores running the same instruction on many values, plus its own high-bandwidth memory |
| High-bandwidth memory (HBM) | The GPU's main memory: large compared with on-chip memory, much slower to reach than on-chip memory, and the source of weights and KV cache on every step |
| Memory-bound / compute-bound | A step limited by bytes moved per second / by arithmetic per second |
| KV cache | Stored attention keys and values of tokens already processed, reused on each new token instead of being recomputed |
| Data parallelism | Every worker holds the full model and processes a different slice of each batch, with gradients averaged every step (glossary term) |
| Model parallelism | Splitting one model across devices by layers (pipeline) or within layers (tensor) (glossary term) |
| Tensor parallelism | Splitting each layer's weight matrices across GPUs, which exchange partial results inside every layer |
| Pipeline parallelism | Placing consecutive groups of layers on different GPUs and streaming micro-batches through them |
| Sharded optimizer (ZeRO, FSDP) | Data parallelism in which optimizer state, gradients, and optionally weights are partitioned across workers instead of replicated |
| All-reduce | Every worker contributes a value and every worker receives the combined result (glossary term) |
| Gang scheduling | Starting all pods of a multi-worker job together or none of them (glossary term) |
| Device plugin / DRA | Kubernetes mechanisms that advertise devices on nodes and allocate them to Pods: a counted extended resource / claims with structured device requests |
| MIG / time-slicing | Hardware partitioning of one GPU into isolated instances / interleaving several workloads on one GPU with no memory or fault isolation |
| Model FLOPs utilization (MFU) | Achieved model arithmetic per second divided by the hardware's peak; the honest efficiency measure for training |

## How it works

### Why GPUs, and the memory hierarchy

A CPU is a **latency** machine: a few powerful cores, deep caches, and branch prediction make one
thread of varied work finish fast. A GPU is a **throughput** machine: many simpler cores grouped
into streaming multiprocessors (SMs) execute the same instruction across many threads, and the
hardware hides memory waits by switching between groups of threads. Neural network layers are
large matrix multiplications whose output cells are independent, which is exactly that shape
([ML infrastructure](../ai-ml-foundations/ml-infrastructure.md#cpu-versus-gpu-why-accelerators-help-some-workloads)
does the operation count).

**Figure 1 — The memory hierarchy a model's bytes travel through.** Each level down is larger and
slower to reach.

```mermaid
flowchart TB
    R["Registers and on-chip SRAM<br/>per SM: tiny, fastest"] --> H["GPU memory (HBM)<br/>M bytes: weights, KV cache, activations"]
    H --> L["Other GPUs in the node<br/>GPU-to-GPU links or PCIe"]
    L --> C["Host CPU memory<br/>over PCIe: offload, staging"]
    C --> N["Other nodes<br/>RDMA network"]
    N --> S[("Local NVMe and object storage<br/>checkpoints, weights, datasets")]
```

How to read it: arithmetic happens only at the top. Every byte a kernel needs must be brought up,
and each step down the chain is slower. Dao and colleagues (2022, *FlashAttention*) made this the
design principle of an attention kernel: by tiling the computation so that intermediate results
stay in on-chip SRAM, it computes exact attention with far fewer reads and writes to HBM. The
general lesson for architects: **count bytes moved, not only operations**.

**Why token generation is memory-bound.** Generating one token for one sequence multiplies the
current token's vector by every weight matrix: about `2Ψ` FLOPs for a model with `Ψ` parameters,
while reading all `Ψ · b_w` bytes of weights (`b_w` = bytes per weight, 2 for 16-bit). Arithmetic
intensity (FLOPs per byte) is about `2Ψ ÷ 2Ψ = 1` for one sequence, and about `n` for a batch of
`n` sequences that share one read of the weights. A device is compute-bound only above its **ridge
point** `F ÷ B_mem`; for the illustrative GPU that is `4 × 10^14 ÷ 2 × 10^12 = 200` FLOPs per byte.
So a decode step with fewer than about 200 sequences in the batch is limited by memory bandwidth, and
each sequence's KV cache adds bytes to read that do not get shared. **Prefill** (processing the
prompt) is different: all `S` prompt tokens go through the weights together, intensity is about `S`,
and long prompts are compute-bound. Serving systems therefore treat the two phases differently
(depth on [Model serving and inference](model-serving-and-inference.md), D24-T02).

A lower bound for one decode step, with `n` sequences of `S` cached tokens and `κ` KV bytes per
token:

```text
t_step ≥ (Ψ · b_w + n · S · κ) ÷ B_mem          tokens/s (all sequences) ≈ n ÷ t_step
```

With the illustrative numbers (mini-lab below), one sequence gets at most about 122 tokens/s; a
batch of 32 gets about 2,239 in total but 70 each: throughput against per-user speed.

### CUDA fundamentals for architects

NVIDIA's **CUDA** platform is the programming model most deep learning frameworks target on NVIDIA
GPUs (other vendors have their own stacks). Concepts worth knowing, from the CUDA Programming Guide:

- A **kernel** is a function that runs on the GPU across a grid of **thread blocks**; each block
  runs on one SM, and threads execute in lock-step groups (warps). Frameworks launch thousands of
  kernels per step; launch overhead and fusion explain why compilers and graph capture help.
- **Streams** let copies and kernels overlap, which is how communication hides behind computation.
- **Libraries** do most of the work: linear algebra (cuBLAS), neural network primitives (cuDNN),
  and collectives across GPUs (NCCL: all-reduce, all-gather, reduce-scatter).
- **The compatibility stack:** the driver lives on the host, the CUDA toolkit and framework in the
  container image, and each framework build supports a range of drivers. The NVIDIA GPU Operator
  installs driver, container toolkit, device plugin, node labelling, and DCGM-based monitoring on
  Kubernetes (its documentation, checked 2026-12-05). Upgrade node and serving images as a pair.

### GPU memory budgeting

**Serving.** The memory one serving replica needs is:

```text
M_need = Ψ · b_w                       weights
       + κ · Σ (tokens held in cache)  KV cache for every sequence in flight
       + A                             activations, runtime, fragmentation
κ      = 2 · L · n_kv · d_head · b_kv  bytes of KV cache per token
```

where `L` is the number of layers, `n_kv` the number of key-value heads (smaller than the number of
query heads in models that use grouped-query attention), `d_head` the dimension per head, and
`b_kv` bytes per cached value; the leading 2 is one key plus one value. Illustration (an
illustrative architecture, not a specific model): `L = 32`, `n_kv = 8`, `d_head = 128`,
`b_kv = 2` gives `κ = 131,072` bytes, **128 KiB per token**. An average AtlasMart model call (2,816
input plus 226 output tokens, from 53.5M and 4.3M tokens over 19,000 calls a day) holds
`3,042 × 128 KiB ≈ 0.40 GB`. With `Ψ = 8 × 10^9` (an illustrative size class) at 16 bits, weights
take 16 GB; reserving 10% of `M = 80 GB` for `A` leaves `72 − 16 = 56 GB` of cache, room for about
**140 average calls** in flight. Two consequences: the cache, not the weights, limits concurrency
for long contexts, and the same model without grouped-query attention (32 KV heads instead of 8)
would fit four times fewer. Serving engines allocate this cache in fixed-size blocks, like
virtual-memory pages, to avoid fragmentation (PagedAttention, on D24-T02).

**Training.** Rajbhandari and colleagues (2019, *ZeRO*) give the accounting for mixed-precision
training with the Adam optimizer: 16-bit weights `2Ψ` bytes, 16-bit gradients `2Ψ`, and optimizer
state `KΨ` with `K = 12` (32-bit master weights, momentum, and variance), so **model states take
`16Ψ` bytes** before any activations. For `Ψ = 8 × 10^9` that is 128 GB, more than one illustrative
GPU holds. **Activations** (intermediate outputs kept for the backward pass) grow with batch size and
sequence length; **activation checkpointing** stores only some of them and recomputes the rest during
the backward pass, trading about one extra forward pass of compute for memory.

### Partitioning and sharing GPUs

A whole GPU for a small model or a notebook wastes most of it. Three verified sharing schemes:

| Scheme | What it does | Isolation | Fits |
|---|---|---|---|
| Whole GPU (default) | One container gets the device exclusively | Full | Training, large-model serving |
| MIG (Multi-Instance GPU) | Supported NVIDIA GPUs are partitioned into instances, each with dedicated compute and memory | Memory and fault isolation in hardware; fixed partition profiles | Several small models or tenants with guaranteed shares |
| Time-slicing | The device plugin advertises several replicas of one GPU; workloads interleave on it | None for memory or faults (NVIDIA GPU Operator documentation) | Development, notebooks, trusted bursty work |
| MPS (Multi-Process Service) | A control daemon and server let several CUDA processes run on one GPU cooperatively | Partial; processes share the server | Many small inference processes of one owner |

Rules of thumb: never time-slice across trust boundaries or between workloads with latency targets,
because one tenant can exhaust the shared memory or crash the context; use MIG when isolation
matters and the model fits a partition; prefer whole GPUs for LLM serving, where batching inside
one engine already shares the device among users far better than slicing it.

### Scheduling GPUs on Kubernetes

**Figure 2 — Two ways a Pod gets a GPU.** Left: device plugin and a counted resource. Right:
Dynamic Resource Allocation with claims.

```mermaid
flowchart TB
    subgraph DP["Device plugin"]
        D1["Vendor plugin DaemonSet<br/>registers with kubelet"] --> D2["Node advertises<br/>nvidia.com/gpu: N"]
        D2 --> D3["Pod sets limit<br/>nvidia.com/gpu: 1"]
        D3 --> D4["Scheduler counts devices,<br/>kubelet assigns one"]
    end
    subgraph DRA["Dynamic Resource Allocation"]
        R1["DRA driver publishes<br/>ResourceSlices with attributes"] --> R2["Admin defines<br/>DeviceClasses"]
        R2 --> R3["Pod references a ResourceClaim<br/>(or ResourceClaimTemplate)"]
        R3 --> R4["Scheduler allocates matching<br/>devices, driver prepares them via CDI"]
    end
    DP ~~~ DRA
```

How to read it: the device plugin path (stable since Kubernetes v1.26) treats GPUs as an integer
count. GPUs go in `limits` (requests, if given, must equal limits), they cannot be overcommitted
through that resource, and a device the plugin reports unhealthy reduces the node's allocatable
count. **Dynamic Resource Allocation** lets a workload claim devices by attributes (model, memory,
partition) through ResourceClaims, with drivers publishing ResourceSlices. On 2026-12-05 the
Kubernetes DRA page showed it as **stable since v1.35**, while the feature gates table lists the
gate as stable from v1.34 and locked on from v1.35; the DRA page also listed as a limitation that the scheduler
does not preempt Pods holding DRA resources. Around either path: a **dedicated GPU node pool** with
a taint and tolerations, node labels for GPU type, gang scheduling and queues for multi-node jobs
([ML infrastructure](../ai-ml-foundations/ml-infrastructure.md#training-clusters-and-schedulers)),
and a node autoscaler that expects GPU nodes to take minutes.

### Multi-GPU nodes and interconnects

Distributed work is only as fast as the slowest link it crosses. Conceptually there are three tiers:

1. **Inside a node:** PCIe and, on many data-centre nodes, a vendor's direct GPU-to-GPU links and
   switches (NVLink is NVIDIA's): the fastest tier between GPUs.
2. **Between nodes:** adapters with **RDMA** (remote direct memory access) on InfiniBand or RDMA
   over Converged Ethernet; with GPUDirect RDMA the adapter reaches GPU memory without the host CPU.
3. **To storage:** object storage or a parallel file system for datasets, checkpoints, and weights.

No bandwidth figures appear here on purpose: take them from the owner's specification page and your
own measurements. What matters is the **ratio**: tensor parallelism exchanges data inside every
layer and needs the fastest tier, pipeline parallelism sends activations once per stage boundary,
and data parallelism exchanges gradients once per step, overlapped with computation.

### Data, tensor, and pipeline parallelism

[ML infrastructure](../ai-ml-foundations/ml-infrastructure.md#distributed-training-data-parallelism-and-model-parallelism)
covers data parallelism and ring all-reduce. The model-parallel forms, from their primary sources:

- **Tensor parallelism** (Shoeybi et al., 2019, *Megatron-LM*): split each transformer layer's
  matrices across GPUs, for example the first projection by columns and the second by rows, so each
  GPU computes part of every layer and a few all-reduce operations per layer combine the results.
  It needs no new compiler, but its per-layer communication confines it to fast links, typically
  inside one node.
- **Pipeline parallelism** (Huang et al., 2018, *GPipe*): place consecutive groups of layers
  (stages) on different devices and split each batch into **micro-batches** that flow through the
  stages, so stages work concurrently. The idle time at the start and end of each batch is the
  **pipeline bubble**; more micro-batches shrink it.
- **Sharded data parallelism** (Rajbhandari et al., *ZeRO*): partition optimizer state (stage 1,
  about 4× less model-state memory per GPU), then gradients (stage 2, about 8×), then weights (stage
  3, memory falls in proportion to the number of data-parallel workers `N_d`), at the cost of
  gathering weights when needed. PyTorch's `fully_shard` (FSDP) applies the same idea: parameters,
  gradients, and optimizer state are sharded, and parameters are all-gathered before each forward and
  backward computation (PyTorch 2.15 documentation, checked 2026-12-05).

**Figure 3 — Composing the three forms on two 4-GPU nodes.** Tensor parallel inside a node,
pipeline across nodes, data parallel across replicas of the whole arrangement.

```mermaid
flowchart LR
    subgraph REP1["Data-parallel replica 1"]
        direction LR
        subgraph N1["Node A: stage 1 (layers 1-16)"]
            A1["GPU 0-3<br/>tensor parallel"]
        end
        subgraph N2["Node B: stage 2 (layers 17-32)"]
            B1["GPU 0-3<br/>tensor parallel"]
        end
        A1 -->|"activations per<br/>micro-batch"| B1
    end
    REP2["Data-parallel replica 2<br/>(same layout, other data)"]
    REP1 <-.->|"gradient all-reduce<br/>once per step"| REP2
```

How to read it: the thick per-layer traffic stays inside a node, the stage boundary carries one
activation tensor per micro-batch between nodes, and replicas synchronize once per step. Narayanan
and colleagues (2021) showed that this placement (tensor within a server, pipeline across servers,
data parallel outermost) is what lets the three compose at thousands of GPUs; serving engines
follow the same rule for models too large for one GPU.

Which to use, in order: if the model and its training state fit one GPU, use plain data parallelism.
If only the state does not fit, shard it (ZeRO or FSDP) before splitting layers. Add tensor
parallelism when single layers are too big or too slow, within a node. Add pipeline stages when
the model does not fit one node.

### Checkpoint storage and distribution

A **checkpoint** is the saved training state needed to resume: for full training with Adam about
`12Ψ` bytes (32-bit master weights and two moments; 16-bit weights are derived from them) plus data
loader position and random seeds. For `Ψ = 8 × 10^9` that is about 96 GB. Practices:

- **Sharded, parallel writes:** write time is `size ÷ aggregate write bandwidth`; PyTorch's
  Distributed Checkpoint saves from many ranks in parallel and reshards on load to a new topology.
- **Interval versus lost work:** a failure loses on average half an interval of every GPU's work;
  write asynchronously and tune the interval to the observed failure rate.
- **Retention and lineage:** the last few checkpoints plus milestones, in object storage in the same
  region (C-4), linked to data snapshot and code version ([MLOps](../ai-ml-foundations/mlops.md)).
- **Serving artifacts are smaller:** export inference weights (`Ψ · b_w`, 16 GB here, or an adapter
  of tens of megabytes) to the model registry. Loading takes about `Ψ · b_w ÷ B_pull`, a cold-start
  cost: cache weights on node-local disk or pre-pull them onto new nodes.

### Measuring utilization

"GPU utilization" in most tools is the fraction of time any kernel was running. DCGM documents this
as *graphics engine activity* and adds finer signals (DCGM feature overview, checked 2026-12-05):
**SM activity** (fraction of time at least one warp was active, averaged over SMs, and a waiting
warp counts as active), **tensor activity** (fraction of cycles the matrix units were busy), and
**DRAM activity** (fraction of cycles reading or writing device memory). A decode-heavy LLM server
can show high engine activity, modest tensor activity, and high DRAM activity: busy, memory-bound,
and still able to serve more users with a larger batch. Measure at three levels (the `6Ψ` FLOPs
per training token is the estimate of Kaplan and colleagues, 2020):

| Level | Measure | Question it answers |
|---|---|---|
| Fleet | GPU-hours allocated ÷ GPU-hours paid for | Are we paying for idle or unallocated devices? |
| Device | Engine, SM, tensor, and DRAM activity (DCGM exporter to Prometheus) | Is the allocated device busy, and on what? |
| Work | MFU for training (`6Ψ` FLOPs per token × tokens/s ÷ `F`); tokens/s and cost per million tokens for serving | Is the busy time producing useful work? |

## Worked example: AtlasMart considers fine-tuning on support tickets

**Context (Phase 7A to 7C facts):** AtlasMart answers 10,000 support questions and 3,000 agent tasks
a day through a hosted LLM API behind its model gateway, at 53.5M input and 4.3M output tokens a
day, about **35.35 CU/day** at the illustrative rates (`53.5 × 0.5 + 4.3 × 2 = 26.75 + 8.6`). The ML
team (3 data scientists, 2 ML engineers) has no GPUs in production. A product manager asks: *"Could
we fine-tune a small open-weight model on our resolved tickets so answers sound like our best
agents?"*

**New assumptions for this example:** 200,000 resolved tickets from 12 months, pseudonymized, 600
tokens each, 2 epochs, so `D = 200,000 × 600 × 2 = 2.4 × 10^8` training tokens; an open-weight model
of the illustrative size class `Ψ = 8 × 10^9`; the illustrative GPU above with MFU `u = 0.4`;
1 GPU-hour = 40 CU (Phase 7C assumption); LoRA adapters of 0.5% of `Ψ`.

### Step 1: does it fit?

| Approach | Memory formula per GPU | Illustrative value | Verdict on `M = 80 GB` |
|---|---|---|---|
| Full fine-tune, plain data parallel | `16Ψ` + activations | 128 GB + activations | Does not fit |
| Full fine-tune, ZeRO stage 3 / FSDP over 4 GPUs | `16Ψ ÷ 4` + activations | 32 GB + activations | Fits with activation checkpointing |
| LoRA (Hu et al., 2021): freeze weights, train small low-rank adapters | `2Ψ + 16Ψ_a` + activations, `Ψ_a = 0.005Ψ` | 16 + 0.64 GB + activations | Fits on one GPU |

### Step 2: how many GPU-hours?

```text
compute    = 6 · Ψ · D = 6 × 8×10^9 × 2.4×10^8 = 1.152 × 10^19 FLOPs
GPU-hours  = compute ÷ (F · u · 3,600) = 1.152×10^19 ÷ (1.6×10^14 × 3,600) = 20
cost       = 20 × 40 CU = 800 CU per training run
```

`6ΨD` is an upper bound for LoRA (no weight gradients for frozen layers). Four tuning runs plus a
final one cost about 4,000 CU once, about 113 days of the hosted bill. LoRA checkpoints are small
(`12Ψ_a ≈ 0.48 GB`); full fine-tune checkpoints about 96 GB.

### Step 3: what it costs to use

A fine-tuned open-weight model must be served on GPUs AtlasMart runs (unless a hosted provider
offers managed fine-tuning with EU processing, which removes the GPU question). Two GPUs for
availability, always on, cost `2 × 24 h × 40 CU =` **1,920 CU/day** against 35.35 CU/day hosted:
about **54 times** today's bill before any staff time, and the
[GPU inference cluster exercise](../system-design-exercises/gpu-inference-cluster.md) shows that
even at full utilization the illustrative per-token cost of self-hosting is above the hosted rate.

### Recommendation: probably not

1. **Wrong tool for the goal.** Fine-tuning teaches style and format; facts change monthly and come
   from retrieval with citations. Prompts and curated examples
   ([context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md)) fix tone cheaply.
2. **Personal data.** Tickets contain customer details; a model can memorize training text, and an
   erasure request would mean retraining. Pseudonymization reduces but does not remove the risk.
3. **Cost shape.** A one-off 4,000 CU is affordable; 1,920 CU/day of serving is not, at today's volume.
4. **Skills.** No one runs GPUs on call today.

Revisit when the evaluation set shows a clear win that prompting cannot reach, and either volume has
grown by well over an order of magnitude or a managed EU fine-tuning option exists.

## Real-world architecture example

Organizations that train and serve their own models usually run **separate GPU pools**. Training
pools favour multi-GPU nodes with fast interconnects, a job queue with quotas and gang admission, and
spot or reserved capacity with frequent checkpoints. Serving pools favour availability: replicas
across zones, weights cached locally, autoscaling on queue depth. A shared object store holds
datasets, checkpoints, and exported weights, and a model registry links each model to its
checkpoint, data snapshot, and evaluation. An operator installs drivers and monitoring per pool, and
upgrades roll pool by pool ([case study 22](../end-to-end-case-studies/cs-22-model-serving-platform-on-kubernetes.md)).

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Hosted API instead of GPUs | Volume is modest or bursty and an acceptable model is offered in the region | Weights must be under your control or volume keeps GPUs busy |
| MIG partitions | Several small models or tenants needing isolation and a guaranteed share | Models that need a whole device's memory; partition profiles do not fit |
| Time-slicing | Notebooks, development, one trusted owner | Different tenants or latency-sensitive serving |
| Dynamic Resource Allocation | Heterogeneous devices, partitions, shared claims, with DRA drivers available | Workloads relying on preemption of device-holding Pods (not supported for DRA resources) |
| Sharded data parallel (ZeRO, FSDP) | The training state does not fit but layers do | Small models: replication is simpler and needs less communication |
| Tensor parallelism | Layers too large or too slow for one GPU, inside one node | Across nodes without very fast links |
| Pipeline parallelism | The model does not fit one node | Small batches that cannot fill the pipeline (large bubble) |
| LoRA instead of full fine-tuning | Adapting style or format, limited GPUs, many variants | The task needs changes the adapter rank cannot express (measure) |

## Failure modes and anti-patterns

- **Buying GPUs for a memory problem you did not compute.** Detect: out-of-memory at the first long
  prompt or larger batch. Prevent: budget weights, KV cache, and overhead from formulas before
  choosing devices.
- **Scaling serving on "GPU utilization".** Detect: activity near 100% at both low and high load.
  Prevent: scale on queue depth, KV-cache usage, and latency; read DRAM and tensor activity.
- **Tensor parallelism across slow links.** Detect: low MFU and high communication time in
  profiles. Prevent: keep tensor groups inside a node; check placement after every scheduler change.
- **Driver and image drift.** Detect: kernels failing after a node-image upgrade. Prevent: pin
  driver, toolkit, and framework as one tested set; roll node pools gradually.
- **Checkpoints that cannot be restored.** Detect: a restore drill fails or loads on only the
  original GPU count. Prevent: resharding-capable checkpoints, scheduled restore tests, retention
  rules.
- **Idle reserved GPUs.** Detect: allocated GPU-hours far below paid GPU-hours. Prevent: queues,
  quotas, scale-to-zero for development pools, fill troughs with batch work.

## Security considerations

- **Supply chain (LLM04:2026).** Open-weight models, adapters, and container images are third-party
  artifacts: pin them by digest and checksum, record their source and licence, scan images, and
  prefer weight formats that cannot execute code when loaded (see the pickle warning on
  [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md)).
- **Data and model poisoning (LLM05:2026).** Fine-tuning data is an attack surface: restrict who can
  add training examples, keep data snapshots immutable, and evaluate every trained model before
  registration.
- **Sensitive data in weights and checkpoints.** A model trained on customer text can reproduce it;
  treat checkpoints and adapters with the classification of their training data, keep them in the
  EU region (C-4), and encrypt them ([data security and privacy](../security-architecture/data-security-and-privacy.md)).
- **Node privilege.** Drivers, device plugins, and monitoring agents are privileged; restrict who
  deploys to GPU pools and keep untrusted tenants off shared devices.
- **Cost abuse (LLM06:2026).** GPU-hour quotas per team and admission control bound runaway jobs.

## Performance, reliability, and cost

- **Performance:** for serving, bytes per token decide speed (quantized weights, grouped-query
  attention, paged KV cache); for training, MFU and communication overlap. Profile before adding GPUs.
- **Reliability:** more GPUs mean more failures per job-hour: checkpoints, gang restarts, and device
  health checks. Serving needs two replicas across zones and a fallback (the hosted API at AtlasMart).
- **Cost:** a GPU-hour is 40 CU against 1 CU for a vCPU-hour; track GPU-hours as a first-class unit
  with showback per team ([FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: estimate memory and GPU-hours with the standard library

No GPU is needed. Save this as `gpu_budget.py` and run it with Python 3; every input is an
illustrative assumption you can change.

```python
# GPU memory and GPU-hour estimator (standard library only; every input is an illustrative assumption).
GB = 1e9

def kv_bytes_per_token(layers, kv_heads, head_dim, bytes_per_value):
    return 2 * layers * kv_heads * head_dim * bytes_per_value      # 2 = one key + one value

def training_states_bytes(params, shards=1, stage=0):
    weights, grads, optim = 2 * params, 2 * params, 12 * params      # ZeRO accounting, mixed-precision Adam
    if stage >= 1: optim /= shards
    if stage >= 2: grads /= shards
    if stage >= 3: weights /= shards
    return weights + grads + optim

P = 8e9                          # parameters (illustrative size class, not a specific model)
M = 80 * GB                      # memory of one illustrative GPU
kv = kv_bytes_per_token(layers=32, kv_heads=8, head_dim=128, bytes_per_value=2)
print(f"KV cache per token: {kv:,.0f} bytes ({kv/1024:.0f} KiB)")
seq = 2_816 + 226                # AtlasMart average call: input + output tokens
print(f"KV cache per average call ({seq:,} tokens): {kv*seq/GB:.2f} GB")
free = 0.9 * M - 2 * P           # keep 10% for activations and runtime
print(f"Serving: weights {2*P/GB:.0f} GB, KV budget {free/GB:.0f} GB, about {free/(kv*seq):.0f} average calls in flight")

for stage, shards in [(0, 1), (1, 4), (2, 4), (3, 4)]:
    b = training_states_bytes(P, shards, stage)
    print(f"Full fine-tune, ZeRO stage {stage} over {shards} GPU(s): {b/GB:.0f} GB of model states per GPU")
adapter = 0.005 * P
print(f"LoRA: frozen weights {2*P/GB:.0f} GB + adapter states {16*adapter/GB:.2f} GB per GPU (plus activations)")

tokens = 200_000 * 600 * 2       # tickets x tokens per ticket x epochs
flops = 6 * P * tokens
peak, mfu = 4e14, 0.4            # illustrative peak FLOP/s and model FLOPs utilization
gpu_hours = flops / (peak * mfu) / 3600
print(f"Training compute: {flops:.3e} FLOPs -> {gpu_hours:.0f} GPU-hours per run -> {gpu_hours*40:,.0f} CU at 40 CU per GPU-hour")

bw = 2e12                        # illustrative memory bandwidth, bytes/s
for n in (1, 32):
    step = (2 * P + n * 3_000 * kv) / bw
    print(f"Decode, batch {n:>2}: memory-bound step >= {step*1000:.1f} ms -> {n/step:,.0f} tokens/s total, {1/step:.0f} per sequence")
```

Output from a run on 2026-12-11:

```text
KV cache per token: 131,072 bytes (128 KiB)
KV cache per average call (3,042 tokens): 0.40 GB
Serving: weights 16 GB, KV budget 56 GB, about 140 average calls in flight
Full fine-tune, ZeRO stage 0 over 1 GPU(s): 128 GB of model states per GPU
Full fine-tune, ZeRO stage 1 over 4 GPU(s): 56 GB of model states per GPU
Full fine-tune, ZeRO stage 2 over 4 GPU(s): 44 GB of model states per GPU
Full fine-tune, ZeRO stage 3 over 4 GPU(s): 32 GB of model states per GPU
LoRA: frozen weights 16 GB + adapter states 0.64 GB per GPU (plus activations)
Training compute: 1.152e+19 FLOPs -> 20 GPU-hours per run -> 800 CU at 40 CU per GPU-hour
Decode, batch  1: memory-bound step >= 8.2 ms -> 122 tokens/s total, 122 per sequence
Decode, batch 32: memory-bound step >= 14.3 ms -> 2,239 tokens/s total, 70 per sequence
```

These are formula bounds, not benchmarks. Try `kv_heads=32` (concurrency falls to a quarter) and a
batch of 128 (total throughput rises, per-sequence speed falls).

??? question "Before you start"
    Stage 1 over 4 GPUs saves 72 GB per GPU, but stages 2 and 3 save only 12 GB each. Which term of
    `2Ψ + 2Ψ + 12Ψ` explains that, and why does it matter more as `N_d` grows?

## Knowledge check

1. Why is generating tokens for a single user usually memory-bound, while processing a long prompt
   is usually compute-bound?
2. Write the KV-cache bytes per token in symbols. Which design choice in the model reduces it
   without reducing the number of layers?
3. Mixed-precision Adam needs how many bytes per parameter for model states, and what does each
   ZeRO stage partition?
4. Why is tensor parallelism normally kept inside one node, and what goes across nodes instead?
5. A serving GPU shows 98% "utilization". Name two other measurements you need before deciding to
   add replicas.

??? success "Answers"
    1. Each decode step reads all weights (and the sequence's KV cache) to produce one token per
       sequence, about 1 FLOP per byte for one sequence, far below the ridge point. A prompt of `S`
       tokens reuses each weight `S` times in one pass.
    2. `κ = 2 · L · n_kv · d_head · b_kv`. Grouped-query attention (fewer key-value heads) or a smaller
       `b_kv` (quantized cache) reduces it.
    3. `16Ψ`: 2 for 16-bit weights, 2 for gradients, 12 for optimizer state. Stage 1 partitions
       optimizer state, stage 2 also gradients, stage 3 also the weights.
    4. It exchanges partial results in every layer, needing the fastest links; pipeline stages and
       data-parallel gradient exchange (less frequent) go across nodes.
    5. Queue depth or waiting requests, KV-cache usage, and latency against the target; DRAM and
       tensor activity show whether a larger batch would still help.

## Architecture discussion questions

1. AtlasMart's data team also wants GPUs for weekly embedding re-indexing. Would you share the
   serving pool, give them MIG partitions, or a separate queue-driven pool, and why?
2. A training job loses about 4% of its GPU-hours to restarts. What would you change first:
   checkpoint interval, asynchronous checkpoints, or health checks, and what data decides?
3. When is it reasonable to accept DRA's lack of preemption, and how would you protect a
   high-priority serving workload without it?

## Summary

GPUs are throughput machines limited mostly by memory size and bandwidth. Budget serving memory as
weights plus KV cache plus overhead, and training memory as `16Ψ` plus activations, from formulas
with labelled assumptions. Share GPUs with MIG where isolation matters, time-slicing only within one
trusted owner. Kubernetes counts GPUs with device plugins and claims them by attributes with DRA
(stable, and always on from v1.35). Shard training state before splitting layers; tensor parallelism inside a
node, pipelines across nodes, data parallelism outermost. Make checkpoints reshardable and tested,
treat weight distribution as cold start, and measure utilization at fleet, device, and work level.
For AtlasMart, fine-tuning is affordable to train and expensive to serve, so it waits.

## Related topics

- **Before:** [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md);
  [Neural networks and deep learning](../ai-ml-foundations/neural-networks-and-deep-learning.md);
  [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md);
  [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md);
  [Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md);
  [Compute options and sizing](../cloud-architecture/compute-options-and-sizing.md)
- **Alongside:** [Model serving and inference](model-serving-and-inference.md);
  [Serving technologies compared](serving-technologies-compared.md);
  [AI platform and LLMOps](ai-platform-and-llmops.md);
  [GPU inference cluster exercise](../system-design-exercises/gpu-inference-cluster.md);
  [Case study 22](../end-to-end-case-studies/cs-22-model-serving-platform-on-kubernetes.md);
  [MLOps](../ai-ml-foundations/mlops.md); [FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)
- **Next:** [AI evaluation, observability, safety, and governance](../ai-security-and-governance/index.md);
  [emerging architectures](../emerging-architectures/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| M. Shoeybi et al., [Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism](https://arxiv.org/abs/1909.08053) (2019); D. Narayanan et al., [Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM](https://arxiv.org/abs/2104.04473) (2021) | Papers (tensor parallelism; composing tensor, pipeline, and data parallelism) | 2026-12-05 |
| Y. Huang et al., [GPipe: Efficient Training of Giant Neural Networks using Pipeline Parallelism](https://arxiv.org/abs/1811.06965) (2018) | Paper (pipeline parallelism, micro-batches) | 2026-12-05 |
| S. Rajbhandari et al., [ZeRO: Memory Optimizations Toward Training Trillion Parameter Models](https://arxiv.org/abs/1910.02054) (2019); PyTorch 2.15 [fully_shard (FSDP)](https://docs.pytorch.org/docs/2.15/distributed.fsdp.fully_shard.html) and [Distributed Checkpoint](https://docs.pytorch.org/docs/2.15/distributed.checkpoint.html) | Paper (`16Ψ` accounting, stages) and official documentation | 2026-12-05 |
| T. Dao et al., [FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness](https://arxiv.org/abs/2205.14135) (2022) | Paper (IO-aware attention, HBM versus SRAM) | 2026-12-05 |
| J. Kaplan et al., [Scaling Laws for Neural Language Models](https://arxiv.org/abs/2001.08361) (2020) | Paper (about `6N` FLOPs per training token) | 2026-12-05 |
| E. Hu et al., [LoRA: Low-Rank Adaptation of Large Language Models](https://arxiv.org/abs/2106.09685) (2021) | Paper (low-rank adapters) | 2026-12-05 |
| Kubernetes documentation: [Schedule GPUs](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/), [Device Plugins](https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/device-plugins/), [Dynamic Resource Allocation](https://kubernetes.io/docs/concepts/scheduling-eviction/dynamic-resource-allocation/) | Official documentation (limits-only GPUs, unhealthy devices, DRA stable since v1.35, no DRA preemption) | 2026-12-05 |
| NVIDIA documentation: [MIG User Guide](https://docs.nvidia.com/datacenter/tesla/mig-user-guide/), [GPU Operator](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/index.html) and [time-slicing](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/gpu-sharing.html), [DCGM feature overview](https://docs.nvidia.com/datacenter/dcgm/latest/user-guide/feature-overview.html), [CUDA Programming Guide](https://docs.nvidia.com/cuda/cuda-programming-guide/), [NCCL](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/index.html), [MPS](https://docs.nvidia.com/deploy/mps/latest/index.html), [GPUDirect RDMA](https://docs.nvidia.com/cuda/gpudirect-rdma/index.html) | Vendor documentation (partitioning, sharing without isolation, operator components, activity metrics) | 2026-12-05 |

## Review notes

- Canonical page for D24-T01. In depth: memory hierarchy (Figure 1), memory-bound decode, memory
  budgets, sharing, Kubernetes device plugins and DRA (Figure 2), parallelism (Figure 3),
  checkpoints, utilization. Defined only: CUDA kernels, streams, and libraries; MPS; GPU clusters
  beyond one paragraph; model sharding (as ZeRO stage 3 and FSDP); interconnect products.
- Verified on 2026-12-05: arXiv abstract titles for all six papers; the ZeRO PDF text for
  `2Ψ + 2Ψ + KΨ = 16Ψ`, `K = 12`, and the 4×, 8×, `N_d` reductions; the Kaplan PDF for `C ≈ 6N`
  per training token; Kubernetes Schedule GPUs (stable since v1.26, limits only, `nvidia.com/gpu`),
  Device Plugins (unhealthy devices reduce allocatable), DRA ("Stable since Kubernetes v1.35", first
  available in v1.30, no scheduler preemption for DRA resources; docs list v1.37 as current);
  NVIDIA time-slicing page ("no memory or fault-isolation between replicas"), MIG guide (isolated
  instances with dedicated compute and memory), GPU Operator components, DCGM activity definitions,
  PyTorch 2.15 `fully_shard` behaviour; Distributed Checkpoint (parallel save, load-time
  resharding) re-read on 2026-12-11. PyTorch `stable` URLs redirect by script, so 2.15 URLs are cited.
- The illustrative GPU (80 GB, `4 × 10^14` FLOP/s, `2 × 10^12` bytes/s), `Ψ = 8 × 10^9`, and the
  architecture (32 layers, 8 KV heads, head dimension 128) are assumptions, not product or model
  specifications. The mini-lab ran on 2026-12-11; output pasted unchanged.
- New AtlasMart assumptions: 200,000 tickets, 600 tokens each, 2 epochs; MFU 0.4; LoRA adapters 0.5%
  of `Ψ`; four tuning runs plus one final (about 4,000 CU, about 113 days of the 35.35 CU/day hosted
  bill); 2 serving GPUs always on (1,920 CU/day, about 54×). Reviewer: recheck 2,816 and 226 average
  tokens per call, 0.40 GB per call, 140 calls in flight, 128/56/44/32 GB, 20 GPU-hours, 800 CU.
- Links to batch 7C pages (D24-T02, D24-T03, D24-T04, the GPU inference cluster exercise, case
  study 22) assume the batch paths.
