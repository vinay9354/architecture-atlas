---
title: ML infrastructure
description: "The compute behind machine learning: CPU versus GPU, distributed training, training clusters and schedulers, the four inference modes, model endpoints, autoscaling, and security."
domain: "Deep learning, ML lifecycle, and MLOps"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-11-29
coverage_ids:
  - D20-T04
prerequisites:
  - Compute options and sizing
  - Kubernetes architecture and workloads
  - ML lifecycle
  - MLOps
tags:
  - ai-ml-foundations
  - ml-infrastructure
  - model-serving
  - distributed-training
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# ML infrastructure

> ML infrastructure is the compute, scheduling, and serving machinery that turns a training script
> into a model and a model into predictions someone can use. Most of the architecture is ordinary:
> jobs, queues, autoscaled services, and access control. The ML-specific part is knowing which
> workloads need accelerators, how training is split across machines, and which signal tells you a
> model server is overloaded.

!!! abstract "Page facts"
    **Level:** Intermediate (CPU versus GPU and the inference modes are Level 1-2; distributed
    training trade-offs, autoscaling signals, and sizing are Level 3) · **Status:** Draft ·
    **Time:** 60-75 minutes · **Last verified:** 2026-11-29

## Learning objectives

After this page you should be able to:

- Explain why GPUs speed up some training and inference workloads and not others, and decide when
  a model can stay on CPUs.
- Describe data parallelism and model parallelism, and compare parameter servers with all-reduce
  using a simple bytes-per-step calculation.
- Choose between batch, real-time, online (streaming), and edge inference for a use case, and say
  where each one stores or returns its result.
- Pick an autoscaling signal for a model server and explain why CPU utilization misleads for
  GPU-bound and I/O-bound models.
- Size a CPU inference workload from requests per second and CPU time per prediction, and turn it
  into cost units per month.
- List the security controls for model artifacts, endpoints, and training data.

## Prerequisites

- [Compute options and sizing](../cloud-architecture/compute-options-and-sizing.md) — instance
  families and GPUs at definition depth.
- [Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md)
  — Jobs, Deployments, requests, and the Horizontal Pod Autoscaler used throughout this page.
- [ML lifecycle](ml-lifecycle.md) and [MLOps](mlops.md) — where training, registration, and
  deployment sit in the model's life; this page covers the machines underneath.

## The problem this solves

A data scientist trains a model on a laptop overnight, saves it to a file, and a developer wraps it
in a web service. That works once. Then the training data grows from one month to twelve, the
nightly run no longer finishes by morning, two teams' jobs fight over the same machine, the service
falls over on a sale day because nobody knew how many predictions one pod can make, and an auditor
asks who could have replaced the model file. Each of these is an infrastructure question: where
training runs and how it is split, how jobs are queued, how predictions are served and scaled, and
how the artifact and its endpoint are protected.

## What it is

**ML infrastructure** is everything that runs ML workloads: compute for **training** (fitting a
model's parameters to data) and for **inference** (using a trained model to produce a prediction,
also called scoring or serving), the schedulers that share that compute, the storage that feeds it,
and the endpoints that expose models to applications.

| Concern | Question it answers | Main options |
|---|---|---|
| Hardware | Which processor does the arithmetic? | CPU; GPU or other accelerator |
| Training scale | One machine, or many? | Single node; data parallelism; model parallelism |
| Training placement | Who decides when and where a job runs? | Kubernetes Jobs with a queueing layer; HPC schedulers; managed training services |
| Inference mode | When is a prediction made and where does it go? | Batch, real-time, online (streaming), edge |
| Serving | How is a model exposed? | Model server behind an endpoint; library inside an existing service |
| Scaling | How does capacity follow demand? | Horizontal autoscaling on CPU, concurrency, queue lag, or accelerator metrics |
| Security | Who can change, call, or copy the model? | Signed artifacts, authenticated endpoints, scoped data access, rate limits |

## Mental model

Think of a bakery. Training is developing the recipe: expensive, done occasionally, and sometimes
done faster by splitting the test bakes across several kitchens. Inference is baking to order.
Some orders are baked overnight in bulk for the morning shelves (batch), some while the customer
waits at the counter (real-time), some as each delivery van radios in a change (online), and some
are made in a kiosk with no link to the main bakery (edge). An industrial oven (a GPU) bakes a huge
tray at once, but is wasted on one croissant at a time.

**Where the analogy breaks:** a recipe does not decay, but a model does: the world it learned from
changes, so "developing the recipe" recurs on a schedule (see [MLOps](mlops.md)). And copying a
bakery's output does not copy its recipe, whereas enough answers from a model endpoint can be used
to approximate the model itself, which is why endpoints need rate limits.

## Key terms

| Term | Meaning on this page |
|---|---|
| Training / inference | Fitting a model's parameters to data / using the fitted model to produce predictions |
| GPU | Graphics processing unit: a processor with many simple cores that run the same arithmetic on many values at once; one kind of accelerator |
| Data parallelism | Every worker holds a full copy of the model and processes a different slice of each batch; gradients are combined every step |
| Model parallelism | The model itself is split across devices, by layers (pipeline) or within a layer (tensor), because it does not fit on one or is too slow there |
| Parameter server | A training architecture in which central servers hold the model parameters; workers push gradients to them and pull updated parameters |
| All-reduce | A collective operation in which every worker contributes a value and every worker ends up with the combined result (here, the summed gradients), with no central server |
| Gang scheduling | Starting all pods of a multi-worker job together or none of them, so a half-started job does not hold resources while waiting |
| Model artifact | The saved, versioned output of training (weights plus metadata) that serving loads |
| Model server / endpoint | A process that loads artifacts and answers prediction requests / the network address and API through which callers reach it |
| Batch, real-time, online, edge inference | Scoring a whole dataset on a schedule; answering a synchronous request; scoring each event as it arrives and storing the result; scoring on the user's device or a local gateway |
| Cold start (model server) | Extra latency before a new replica can answer, while it starts, downloads, and loads the artifact |
| Model extraction / model inversion | Approximating a model by querying it / inferring sensitive training data from a model's outputs |

## How it works

### CPU versus GPU: why accelerators help some workloads

Intuition first. A neural network spends almost all its time multiplying large tables of numbers
(matrices). Each cell of the result is a sum of products that does not depend on any other cell, so
thousands of small cores can each compute one cell at the same time. A GPU is built for exactly
that: many simple cores running the same instruction on different data. A CPU has far fewer, more
capable cores, designed for branching, varied work.

A small worked number. One dense layer with 1,000 inputs and 1,000 outputs, applied to a batch of
256 examples, needs 256 × 1,000 × 1,000 = 256,000,000 multiply-add operations, every one of them
independent across output cells. In general, for `Y = X · W` with `X` of shape `b × n` (batch size
by inputs) and `W` of shape `n × m` (inputs by outputs):

```text
multiply-adds = b × n × m
```

Now a gradient-boosted tree model with 500 trees of depth 6: one prediction walks each tree from
root to leaf, about 6 comparisons per tree, so roughly 500 × 6 = 3,000 comparisons. Each comparison
decides which branch the next one takes, so the work inside a tree is sequential and branchy. That
is about 85,000 times fewer operations than the single dense layer above, and the wrong shape for a
GPU. (Tree libraries do offer GPU training: XGBoost, for example, documents a `device` parameter set
to `cuda`. It pays when the data is large enough that building histograms dominates.)

The practical rule:

| Workload | Usually runs well on | Why |
|---|---|---|
| Deep neural network training (images, text, embeddings) | GPU | Dense matrix arithmetic in large batches |
| Large neural network inference, many requests or large inputs | GPU | Same arithmetic; batching fills the cores |
| Gradient-boosted trees, linear models, small neural networks: training on millions of rows | CPU, optionally GPU | Branchy or small arithmetic; CPU is often fast enough |
| Classical model inference, a few hundred per second | CPU | A few thousand operations per prediction |
| Feature engineering, joins, data preparation | CPU (Spark, SQL) | I/O and shuffles dominate, not arithmetic |

GPUs also bring operational weight: capacity is scarce and often reserved ahead, memory per device
caps model size, and drivers and framework versions form a compatibility matrix (see
[Compute options and sizing](../cloud-architecture/compute-options-and-sizing.md)). GPU
architecture, memory, partitioning, and serving depth belong to
[AI infrastructure and LLMOps](../ai-infrastructure-and-llmops/index.md); this page stops at the decision of whether you need one.

### Distributed training: data parallelism and model parallelism

Training repeats one step many times: take a batch of examples, compute the loss, compute the
**gradient** (how much each parameter should change to reduce the loss), and update the
parameters. Distributed training splits that step across workers in one of two ways.

**Figure 1 — Data parallelism versus model parallelism.** Top: every worker has the whole model and
a slice of the batch. Bottom: each device has part of the model and the batch flows through them.

```mermaid
flowchart TB
    subgraph DP["Data parallelism: same model, different data"]
        direction LR
        B["Batch of 256<br/>examples"] --> W1["Worker 1<br/>full model, 64"]
        B --> W2["Worker 2<br/>full model, 64"]
        B --> W3["Workers 3 and 4<br/>full model, 64 each"]
        W1 --> AVG["Average the<br/>gradients"]
        W2 --> AVG
        W3 --> AVG
    end
    subgraph MP["Model parallelism: one model, split across devices"]
        direction LR
        X["Batch"] --> L1["Device 1<br/>first half of layers"] --> L2["Device 2<br/>second half of layers"] --> OUT["Output<br/>and loss"]
    end
    DP ~~~ MP
```

How to read it: in data parallelism the arrows converge on one averaging step, after which every
worker applies the same update and the copies stay identical. In model parallelism the arrows form
a chain: device 2 waits for device 1's output on the forward pass, and gradients flow back the
other way.

**Data parallelism, from first principles.** If the loss is an average over examples, the gradient
over 256 examples equals the average of four gradients over 64 examples each. Suppose, for one
parameter, the four workers compute gradients 0.8, 1.2, 1.0, and 0.6. The average is
(0.8 + 1.2 + 1.0 + 0.6) ÷ 4 = 0.9. With the parameter at `w = 2.0` and a learning rate `η = 0.1`,
every worker applies `w ← w − η × g = 2.0 − 0.1 × 0.9 = 1.91`, and all four copies stay equal. The
general form, for N workers with gradients `g1 … gN`:

```text
g = (g1 + g2 + ... + gN) ÷ N        w_new = w − η × g
```

The catch is the averaging: every step, every worker must exchange gradients as large as the model.
Speedup is therefore less than N. A worked illustration with invented timings: a step takes 800 ms
on one worker; on 4 workers the compute is 800 ÷ 4 = 200 ms, but exchanging gradients adds 100 ms,
so a step takes 300 ms and the speedup is 800 ÷ 300 ≈ 2.7, not 4. Synchronous data parallelism also
waits for the slowest worker every step (a **straggler**). PyTorch's DistributedDataParallel (DDP)
reduces the waiting by grouping gradients into buckets and starting to combine each bucket while
the rest of the backward pass is still running, as its design notes describe.

**Model parallelism** is used when the model does not fit in one device's memory or a single layer
is too slow. **Pipeline parallelism** places groups of layers on different devices and feeds
micro-batches through so devices are not idle while waiting; **tensor parallelism** splits a single
layer's matrices across devices, which needs very fast links between them. Combinations, sharding
of optimizer state, and the interconnects involved are D24 material; for the classical and
mid-sized models in this section, data parallelism or a single larger machine is the usual answer.

### Parameter servers versus all-reduce

How do workers combine gradients? Two architectures, both defined at concept level here.

**Figure 2 — Two ways to combine gradients.** A parameter server is a hub; ring all-reduce passes
chunks between neighbours with no hub.

```mermaid
flowchart TB
    subgraph PS["Parameter server: a hub"]
        direction LR
        P1["Worker 1"] ---|"gradients up,<br/>weights down"| S[("Parameter<br/>server")]
        P2["Worker 2"] --- S
        P3["Worker 3"] --- S
    end
    subgraph RING["Ring all-reduce: no hub"]
        direction LR
        R1["Worker 1"] --> R2["Worker 2"] --> R3["Worker 3"] --> R4["Worker 4"] --> R1
    end
    PS ~~~ RING
```

How to read it: in the hub, every worker's traffic converges on the server, so the server's network
link carries N times one worker's traffic. In the ring, each worker talks only to its two
neighbours and each link carries the same load.

- **Parameter server.** Li et al. (OSDI 2014) describe servers that hold (shards of) the parameters
  while workers compute gradients on their data, push them, and pull fresh parameters. It handles
  very large, sparse models and can run asynchronously (workers do not wait for each other, at the
  cost of updating with slightly stale parameters). Its weak point is the hub: with a 100 MB
  gradient and 4 workers, the server receives 4 × 100 = 400 MB per step, and 8 workers make it
  800 MB, unless parameters are sharded across more servers.
- **Ring all-reduce.** The Horovod paper (Sergeev and Del Balso, 2018) popularized it for deep
  learning: each worker splits its gradient into N chunks, passes chunks around the ring to
  accumulate sums, then passes the finished sums around again. Each worker sends about
  `2 × (N − 1) ÷ N × S` bytes per step for a gradient of size `S`: 150 MB for N = 4 and 175 MB for
  N = 8 with S = 100 MB. The amount per worker barely grows with N, which is why all-reduce is the
  default for synchronous data-parallel training today (PyTorch DDP uses collective all-reduce).

### Training clusters and schedulers

A **training cluster** is a pool of machines (CPU nodes, GPU nodes, or both) shared by many jobs.
The scheduler's work differs from a web service's: jobs are finite, often large, and multi-pod
distributed jobs must start all their workers together.

| Need | Why it matters | Mechanisms (verified names) |
|---|---|---|
| Run a finite job to completion with retries | Training is a batch job, not a service | Kubernetes Jobs; Kubeflow Trainer for distributed framework jobs on Kubernetes; Ray Train |
| Queue jobs and share quota between teams | Prevents one team's experiment from blocking another's weekly retrain | Kueue (Kubernetes-native quotas and admission); Slurm on HPC clusters |
| Gang (all-or-nothing) scheduling | A 4-worker job holding 3 workers waits forever and blocks others | Kueue all-or-nothing admission; Volcano gang scheduling |
| Checkpointing | Spot capacity and long jobs get interrupted; restart from the last checkpoint, not from zero | Framework checkpoint APIs writing to object storage |
| Data locality and throughput | Idle accelerators waiting for data are the most expensive idle time | Sharded datasets in object storage, prefetching, caching on local disk |

Managed training services from the major clouds do the same jobs with less to operate. A small team
(AtlasMart's 3 data scientists and 2 ML engineers, an assumption) starts with Kubernetes Jobs on the
existing clusters and adds queueing when two teams first contend for capacity.

### Inference modes: batch, real-time, online, and edge

One trained artifact can feed four modes, which differ in what triggers a prediction and where the
answer goes. Only real-time puts the model inside someone else's latency budget; the others store
results for later reads or keep the call on the device.

| Mode | Trigger | Latency target | Scaling unit | Fits |
|---|---|---|---|---|
| Batch | Schedule | Minutes to hours for the whole set | Job size and duration | Every item needs a score and inputs change slowly |
| Real-time (synchronous) | A request that waits | Milliseconds, inside the caller's budget | Replicas per request rate | The input exists only at request time (a search query, a basket) |
| Online (streaming, asynchronous) | An event on a topic or queue | Seconds; nobody waits on the call | Consumers per event rate and lag | Scores must follow events closely but callers read stored results |
| Edge | On device or a local gateway | Milliseconds, works offline | Devices | Privacy, offline operation, or round-trip latency rule out a server |

Vocabulary varies: several providers use "online" for synchronous request-response (Google Cloud's
inference overview splits "online" and "batch"). Here **real-time** means synchronous and
**online** means event-driven asynchronous scoring; say which you mean in a review. Edge models are usually smaller or compressed and exported to a portable
runtime (ONNX Runtime is one); updating them means shipping a new artifact to every device.

**Distributed inference** usually means data-parallel batch scoring (a table split across workers
that each load the model); splitting one large model across devices to serve it is D24 material.

### Model endpoints and serving frameworks

A **model server** loads one or more artifacts, exposes a prediction API (HTTP or gRPC), and
handles concurrency, batching of requests, health checks, and metrics. The **endpoint** in front of
it adds authentication, routing between model versions (for canary and shadow releases, see
[CI/CD pipeline design and deployment strategies](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md)),
and rate limits. A **dedicated model service** suits models shared by several callers, heavy
dependencies, and GPU models needing their own node pool; a **library inside an existing service**
suits a small CPU model with one caller (no extra hop, but shared dependencies and release cadence).

| Need | Vendor-neutral building block | Examples verified for this page |
|---|---|---|
| Serving on Kubernetes | Model-serving custom resources with autoscaling and canaries | KServe; Seldon Core |
| Packaging a model as a service | Framework that builds a container with an API | BentoML; MLflow model serving |
| High-throughput multi-framework serving | Model server with dynamic batching | NVIDIA Triton Inference Server; TensorFlow Serving; Ray Serve |
| Portable runtime for CPU, GPU, or edge | Inference engine for exported models | ONNX Runtime |
| Managed endpoints | Provider-run model hosting | Amazon SageMaker AI real-time inference; Azure Machine Learning online endpoints; Google Cloud Gemini Enterprise Agent Platform inference |

Check maintenance status before adopting: TorchServe's repository carried a "Limited Maintenance"
notice (no planned updates or security patches) at check time.

### Autoscaling inference, and why CPU utilization can mislead

Kubernetes' Horizontal Pod Autoscaler computes `desired = ceil(current replicas × current value ÷
target value)` for each metric and can use resource metrics (CPU, memory), custom metrics, or
external metrics. The formula is only as good as the signal. CPU utilization is a sound signal
when CPU is the bottleneck, as for a CPU-bound tree model. It misleads in three common cases:

1. **GPU-bound models.** The GPU is saturated while the host CPU idles at a low percentage, so a
   CPU target never triggers. Scale on GPU utilization, request concurrency, or queue depth.
2. **I/O-bound models.** Each prediction spends most of its time waiting for a feature lookup.
   A single-threaded worker that spends 10 ms on CPU and 40 ms waiting can serve at most
   1,000 ÷ 50 = 20 predictions per second while its CPU shows 20 × 10 ÷ 1,000 = 20%: saturated, yet
   far below a 70% target. The lab below simulates this.
3. **Queue consumers.** An online scorer reading a topic should scale on **consumer lag** (events
   waiting), which measures the backlog directly. KEDA, for example, provides an Apache Kafka
   scaler that scales a deployment on consumer-group lag; note that a consumer group cannot use more
   consumers than the topic has partitions.

Better signals for synchronous model servers are **in-flight requests per replica** (concurrency)
and latency percentiles against the service level objective. Two more rules: keep a minimum
replica count high enough to absorb a spike during **cold start** (a new replica must download and
load its artifact before it is ready; a startup probe keeps it out of rotation meanwhile), and size
GPU node pools for the slower node start-up, because a GPU node takes minutes, not seconds.

## Worked example: AtlasMart's ETA inference, sized on CPUs

**Context (Phase 6 assumptions).** AtlasMart (fictional) predicts each in-transit shipment's
delivery date with a gradient-boosted tree regression model (assumption), trained weekly on 12
months of delivered shipments (60,000 a day × 365 ≈ 21.9 million rows, assumption). It scores all
~300,000 in-transit shipments nightly in batch and re-scores a shipment online on each carrier scan
(5.6 scans/s on average, about 70/s at peak). The Tracking API reads the stored ETA and never calls
the model in its request path. The baseline to beat is the carrier's promised date.

**Figure 3 — ETA training and inference paths.** Batch and online scoring share one artifact and
one output topic; Order Tracking owns the store the Tracking API reads.

```mermaid
flowchart TB
    SG[("Silver and Gold<br/>delivered shipments")] --> TRN["Weekly training Job<br/>16 vCPU, about 2 h"]
    TRN --> REG[("Model registry<br/>signed artifact")]
    GF[("Gold feature table<br/>in-transit shipments")] --> NB["Nightly batch scorer<br/>02:00, 1 pod"]
    REG --> NB
    REG --> RS["Online re-scorer<br/>2-3 pods"]
    SE["scan-events topic"] --> RS
    FS[("Online feature store<br/>per shipment")] --- RS
    NB --> EP["eta-predictions topic"]
    RS --> EP
    EP --> EVP["Event Processor<br/>(Order Tracking)"]
    EVP --> TES[("Tracking Event Store")]
    API["Tracking API"] --> TES
```

How to read it: the ML team's scorers publish predictions to a topic and Order Tracking's own Event
Processor writes them, so nobody writes to another team's store and the Tracking API's latency never
depends on the model.

### Assumptions for this example

| Id | Assumption (measure on the real model before relying on it) | Value |
|---|---|---|
| E1 | CPU time per online re-score: 2 ms model evaluation (E2) plus 8 ms to read the shipment's features, update them with the new scan, and publish the result | 10 ms |
| E2 | CPU time per prediction, model evaluation only (the same illustrative figure as on [Neural networks and deep learning](neural-networks-and-deep-learning.md)); in batch, features are precomputed, so this is the whole per-item cost | 2 ms |
| E3 | Fixed batch overhead: start, load the model, read 300,000 feature rows, publish results | 15 minutes |
| E4 | Pod size and autoscaling target, as for the Tracking API | 1 vCPU request, 70% CPU target |
| E5 | Weekly training run | 16 vCPU × 2 h = 32 vCPU-hours |
| E6 | Nightly feature-table build inside the existing Spark ELT | 2 vCPU-hours |
| E7 | Sale-day scan peak | 3 × 70 = 210 scans/s |
| E8 | Online feature store entry per in-transit shipment | 1 KB, so 300,000 × 1 KB = 300 MB |

The model itself costs the same 2 ms everywhere; online re-scoring costs five times more per
shipment because the work around the model (fetching and updating features, serializing, publishing)
is paid per event, while batch pays it once per run. The neural networks page's peak figure of
`70 × 0.002 = 0.14` vCPU is the model's share; the 0.70 vCPU below includes that surrounding work.

### Batch: one pod is enough

- CPU work: 300,000 × 2 ms = 600 vCPU-seconds = **10 vCPU-minutes** (≈ 0.17 vCPU-hours, the
  model-only figure on the neural networks page; the fixed overhead below is what this page adds).
- On 1 pod: 10 minutes of scoring + 15 minutes of overhead (E3) = **25 minutes** (02:00 to 02:25).
- On 4 pods: 2.5 minutes of scoring each, but every pod pays the 15-minute overhead: 4 × 17.5 = 70
  pod-minutes instead of 25. At this size overhead dominates (15 of 25 minutes, 60%), and
  parallelism would nearly triple the cost for a result nobody reads before morning.
- Cost: 25 ÷ 60 ≈ 0.42 vCPU-hours a night × 30 ≈ **12.5 CU a month** at 1 vCPU-hour = 1 CU.

### Online: the replica floor decides, not the load

Busy vCPU = arrival rate × CPU time per prediction; pods = busy vCPU ÷ (vCPU per pod × target):

| Load | Arithmetic | Busy vCPU | Pods at 70% |
|---|---|---|---|
| Average, 5.6/s | 5.6 × 0.010 | 0.056 | ceil(0.056 ÷ 0.7) = 1 |
| Peak, 70/s | 70 × 0.010 | 0.70 | ceil(0.70 ÷ 0.7) = 1 |
| Sale-day peak, 210/s (E7) | 210 × 0.010 | 2.10 | ceil(2.10 ÷ 0.7) = 3 |

Two replicas in two zones are kept for availability, so the floor is 2 and the HPA maximum is 4,
which needs at least 4 partitions on `scan-events` (check the topic). Because the re-scorer is a
queue consumer, it scales on consumer lag (lag above 600 events, about two minutes at average rate,
an assumption) rather than CPU. Cost: 2 pods × 1 vCPU × 730 hours = **1,460 CU a month**; sale-day
hours above the floor add a few CU.

One ordering rule matters more than any of this arithmetic: the nightly batch reads features as of
01:00, so a batch result published at 02:20 could overwrite an online re-score made at 01:30 from a
newer scan. Every prediction carries `features_as_of` (the time of the latest scan used), and the
Event Processor applies it only if it is newer than the stored one: the same timestamp guard used on
the [queues page](../messaging-and-streaming/message-queues-and-brokers.md).

### Monthly total and why no GPU

| Line | Arithmetic | CU per month |
|---|---|---|
| Online re-scorer floor | 2 × 1 × 730 | 1,460 |
| Weekly training (E5) | 32 × 52 ÷ 12 | 139 |
| Feature build (E6) | 2 × 30 | 60 |
| Nightly batch | 0.42 × 30 | 12.5 |
| **Total** | | **≈ 1,671** |

The [ML lifecycle page](ml-lifecycle.md) arrives at about 1,718 CU because it reserves a larger
nightly batch slot (8 vCPU for 30 minutes, about 120 CU a month) as headroom; this page sizes the
batch from the measured 2 ms per prediction plus overhead (about 12.5 CU). Both agree that the online
replica floor dominates.

The re-scorer floor is 1,460 ÷ 1,671 ≈ 87% of the total, and it runs at 0.056 ÷ 2 ≈ 3% average
utilization. The cheapest improvement is not a faster model but smaller pods (0.5 vCPU requests
would still carry the 70/s peak on two pods: 0.70 ÷ (2 × 0.5) = 70% busy) or running the model as a
library inside the Event Processor, at the price of coupling release cadences.

**No GPU is needed.** Peak online load keeps 0.7 of one vCPU busy; the nightly batch is 10
vCPU-minutes; trees are branchy, sequential arithmetic that does not fill a GPU; no caller waits on
the prediction; and weekly training at 32 vCPU-hours fits a night on CPUs. A GPU would add scarce
capacity, a driver and framework matrix, and a mostly idle node. Revisit only if the model family
changes to a deep network or training outgrows its window. Storage for the feature store (300 MB,
E8) and the registry is priced with the provider's calculator, as in
[Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md).

## Real-world architecture example

The ETA shape is the common one for tabular models: a lakehouse feature pipeline, scheduled
training on a shared cluster, a registry of signed artifacts, batch scoring for whole populations,
a small online scorer for events, and results written to the owning team's store. A real-time
endpoint appears only where the input exists at request time, as in
[case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md) (a hard
deadline, a fallback, an online feature store). Deep-model teams add a tainted GPU node pool with a
queue in front, scaled to zero when idle. The platform team runs the shared pieces (cluster,
queueing, registry, serving operator); model teams own their jobs and endpoints.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| CPU only | Tree, linear, and small neural models; hundreds of predictions per second | Deep networks on large inputs, or large-batch inference that fills accelerators |
| GPU node pool | Deep model training or high-volume neural inference | Utilization would be low; capacity cannot be secured; the team cannot maintain drivers |
| Data parallelism with all-reduce | The model fits on one device; you need faster epochs | The network between workers is slow; communication would dominate each step |
| Parameter server | Very large sparse models; asynchronous updates are acceptable | Synchronous dense training, where the hub becomes the bottleneck |
| Batch inference | Every item needs a score; inputs change slowly; cheapest per prediction | Inputs exist only at request time |
| Real-time endpoint | The input arrives with the request and the caller needs the answer now | The result could be precomputed or stored; you would add the model to a critical path for nothing |
| Online (streaming) scoring | Scores must follow events within seconds and callers read stored results | Events are rare and a nightly batch is fresh enough |
| Model as a library in the caller | One caller, small CPU model, tight latency | Several callers, heavy dependencies, or independent release cadence |

## Failure modes and anti-patterns

- **CPU-based autoscaling on a GPU-bound or I/O-bound model.** Latency rises, replicas stay flat.
  Detect: p99 latency and queue depth climbing while CPU stays below target. Prevent: scale on
  concurrency, lag, or accelerator utilization.
- **Model in the critical path without a fallback.** A slow model server stalls checkout or page
  rendering. Detect: dependency latency in traces. Prevent: precompute where possible; otherwise a
  hard timeout and a default answer (case study 13's pattern).
- **Older batch results overwriting newer online scores.** Customers see a stale ETA after a scan.
  Detect: compare stored `features_as_of` with the latest scan time. Prevent: a timestamp guard on
  apply.
- **Cold-start storms.** Many replicas download a large artifact at once after a release or node
  loss, and none is ready. Detect: readiness delays, registry or object-store throttling. Prevent:
  startup probes, a replica floor, staged rollouts, artifacts cached near the nodes.
- **Half-scheduled distributed jobs.** Three of four workers start and hold capacity while waiting
  for the fourth. Prevent: gang scheduling or all-or-nothing admission, and per-team quotas.
- **Training/serving skew.** The scorer computes features differently from training. Prevent:
  shared feature definitions and logged served features (see
  [case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md)).

## Security considerations

Model security is defined here at architecture depth; AI-specific attacks, evaluation, and
governance are covered in
[AI evaluation, observability, security, and governance](../ai-security-and-governance/index.md).

- **Artifact integrity.** A model artifact is code-adjacent: Python's `pickle` documentation warns
  that unpickling untrusted data can execute arbitrary code, and many model formats are pickle-based.
  Sign artifacts in the training pipeline, store them in a registry with immutable versions, deploy
  by digest, verify the signature at admission, and prefer formats that do not execute code on load
  where the framework supports them (controls on
  [Infrastructure and supply chain security](../security-architecture/infrastructure-and-supply-chain-security.md)).
  Whoever trains a model should not be the only approver of its promotion (separation of duties).
- **Endpoint authentication.** Internal model endpoints accept only authenticated workload
  identities (mutual TLS or tokens from the platform), have no public route by default, and enforce
  per-caller rate limits.
- **Data access.** Training jobs read pseudonymized Silver and Gold tables through a job identity
  scoped to the tables they need, read-only; they never read Bronze. Results and logs must not copy
  raw identifiers out of the restricted zone. Training runs, artifacts, and endpoints stay in the
  EU region (C-4).
- **Model theft (extraction).** Tramèr et al. (USENIX Security 2016) showed that models behind
  prediction APIs can be approximated from their answers. Rate limits, returning only what callers
  need (a label or a rounded score instead of full probabilities), and query monitoring reduce it.
- **Model inversion and membership inference.** Outputs can leak facts about the training data,
  such as whether a person's record was used. Return minimal outputs, restrict who can query
  models trained on personal data, and treat such models as personal data in the privacy
  assessment (depends on jurisdiction; ask counsel).

## Performance, reliability, and cost

- **Performance:** training speedup is limited by communication and stragglers; inference replicas
  by CPU time and waiting per prediction. Measure both on the real model before sizing.
- **Reliability:** keep models out of synchronous critical paths where a stored result will do;
  where they must be in the path, use timeouts and defaults. Online scorers recover by replaying
  their topic; batch scorers by rerunning idempotently. Checkpoints make training restartable.
- **Cost:** the replica floor of an always-on service often outweighs the variable load (87% of the
  ETA total above). Batch is the cheapest per prediction. Accelerators are the largest single cost
  lever: use them where arithmetic shape demands it, queue jobs, and scale pools to zero.

## Hands-on lab: sizing a scorer and choosing a scaling signal

Using Python 3 and only the standard library, you will size the ETA re-scorer and watch a
CPU-based autoscaler fail on an I/O-bound model.

1. Save the script below as `infra_lab.py`.
2. Run `python3 infra_lab.py` and check step 1 against the worked example's pod table.
3. Read step 2: the worker is saturated at 20 predictions per second while CPU shows 20%.
4. Compare the two step 3 runs: one scales on CPU, one on consumer lag.
5. Change `WAIT_MS` to 0 and rerun: which policy works now, and why?

```python
import math

# Step 1: pods from arrival rate, CPU time per prediction, and target utilization
def pods_needed(rate, cpu_ms, target=0.7, min_pods=2):
    busy_vcpu = rate * cpu_ms / 1000                    # vCPU kept busy (1 vCPU per pod)
    return max(min_pods, math.ceil(round(busy_vcpu / target, 6))), busy_vcpu

for label, rate in [("average", 5.6), ("peak", 70), ("3x peak", 210)]:
    pods, busy = pods_needed(rate, cpu_ms=10)
    print(f"step1 {label:8} {rate:5.1f}/s busy={busy:.3f} vCPU pods={pods}")

# Step 2: an I/O-bound scorer handling one prediction at a time per pod
CPU_MS, WAIT_MS = 10, 40                                # lab assumption: 40 ms feature lookup
per_pod = 1000 / (CPU_MS + WAIT_MS)                     # predictions per second per pod
print(f"step2 per-pod max={per_pod:.0f}/s, CPU at saturation={per_pod * CPU_MS / 1000:.0%}")

# Step 3: ten minutes at 70 scans/s, autoscaled on CPU or on consumer lag
def simulate(policy, rate=70, pods=2, max_pods=8):
    lag = 0
    for minute in range(1, 11):
        served = min(rate * 60 + lag, pods * per_pod * 60)
        lag += rate * 60 - served
        util = served / 60 / pods * CPU_MS / 1000
        if policy == "cpu":                             # HPA rule: ceil(pods x util / target)
            want = math.ceil(round(pods * util / 0.7, 6))
        else:                                           # lag rule: keep up and drain in a minute
            want = math.ceil((rate + lag / 60) / per_pod)
        pods = min(max_pods, max(2, want))
        if minute in (1, 5, 10):
            print(f"step3 {policy} minute={minute:2} cpu={util:.0%} lag={lag:6.0f} next_pods={pods}")

simulate("cpu")
simulate("lag")
```

Output from a run on 2026-11-29:

```text
step1 average    5.6/s busy=0.056 vCPU pods=2
step1 peak      70.0/s busy=0.700 vCPU pods=2
step1 3x peak  210.0/s busy=2.100 vCPU pods=3
step2 per-pod max=20/s, CPU at saturation=20%
step3 cpu minute= 1 cpu=20% lag=  1800 next_pods=2
step3 cpu minute= 5 cpu=20% lag=  9000 next_pods=2
step3 cpu minute=10 cpu=20% lag= 18000 next_pods=2
step3 lag minute= 1 cpu=20% lag=  1800 next_pods=5
step3 lag minute= 5 cpu=18% lag=     0 next_pods=4
step3 lag minute=10 cpu=18% lag=     0 next_pods=4
```

??? question "Hint: what changes when WAIT_MS is 0?"
    Each pod can then do 100 predictions per second and its CPU tracks its load, so 70 scans/s on
    two pods is 35% CPU and neither policy needs to scale. CPU is a good signal exactly when CPU is
    the bottleneck; with waiting inside each prediction, saturation arrives at 20% CPU and only a
    signal that measures the backlog (lag) or concurrency sees it. (The `round` in step 1 stops
    binary floating point turning 2.1 ÷ 0.7 into 3.0000000000000004 and then 4 pods.)

## Knowledge check

1. Why does a dense neural network layer benefit from a GPU while a gradient-boosted tree
   prediction usually does not? Use operation counts in your answer.
2. Four workers train with synchronous data parallelism. A step takes 600 ms on one worker and
   gradient exchange adds 50 ms. What is the speedup, and what limits it?
3. A team's parameter server becomes the bottleneck as they go from 4 to 16 workers. Explain why
   with a bytes-per-step argument, and name two remedies.
4. Classify each as batch, real-time, online, or edge: (a) nightly churn scores for all customers;
   (b) a fraud score before a payment is authorized; (c) an ETA updated after each carrier scan and
   read later; (d) a barcode model on a warehouse scanner that must work without Wi-Fi.
5. A model server's p99 latency doubles at peak, but the HPA (70% CPU target) never adds replicas.
   Give two possible causes and the signal you would scale on instead.

??? success "Answers"
    1. A layer with 1,000 inputs and outputs on a batch of 256 needs 256 million independent
       multiply-adds that thousands of GPU cores can share. A 500-tree, depth-6 model needs about
       3,000 dependent comparisons per prediction, too little and too branchy to fill a GPU.
    2. Compute per worker is 600 ÷ 4 = 150 ms, plus 50 ms exchange = 200 ms per step, so the
       speedup is 600 ÷ 200 = 3, not 4. Communication and stragglers limit it.
    3. Every worker pushes a full gradient to the server, so the server receives N × S per step:
       four times more at 16 workers than at 4. Shard parameters across several servers, or switch
       to all-reduce, where each worker sends about 2 × (N − 1) ÷ N × S regardless of N.
    4. (a) batch; (b) real-time; (c) online; (d) edge.
    5. The model is GPU-bound (host CPU idle), or I/O-bound (waiting on a feature store), so CPU
       stays below target while requests queue. Scale on in-flight requests per replica, queue
       depth or lag, or GPU utilization, with latency as the check.

## Architecture discussion questions

1. AtlasMart's product team asks for the ETA to be computed live in the Tracking API on every
   request "so it is always fresh". Argue for or against, using the request rates on this page, the
   scan rate, and the failure modes of a synchronous model call.
2. Data scientists want to replace the tree model with a deep network that needs a GPU to train in
   time. What would you require before adding a GPU node pool to the shared cluster: quotas,
   queueing, scale-to-zero, who pays, and how serving changes?
3. A managed endpoint service would remove the re-scorer pods but host the model outside the
   Kubernetes platform. Compare it with the current design on cost floor, residency (C-4), release
   process, and how the scaling signal would change.

## Summary

GPUs help when the work is dense matrix arithmetic in large batches; tree and linear models usually
stay on CPUs. Distributed training splits the data (gradients averaged each step) or the model;
all-reduce has largely replaced the parameter-server hub because each worker's traffic barely grows
with the number of workers. Training clusters need queueing, quotas, gang scheduling, and
checkpoints. Inference is batch, real-time, online, or edge, chosen by what triggers a prediction
and who waits. Model servers sit behind authenticated endpoints and scale on the signal that
measures their bottleneck, which for GPU-bound, I/O-bound, and queue-driven models is not CPU.
AtlasMart's ETA model needs about 1,671 CU a month on CPUs, mostly the online replica floor.

## Related topics

- **Before:** [Compute options and sizing](../cloud-architecture/compute-options-and-sizing.md);
  [Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md);
  [ML lifecycle](ml-lifecycle.md); [MLOps](mlops.md)
- **Alongside:** [Neural networks and deep learning](neural-networks-and-deep-learning.md) — the
  arithmetic GPUs accelerate; [Classical machine learning](classical-machine-learning.md) —
  gradient-boosted trees; [CI/CD pipeline design and deployment strategies](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md)
  — canary and shadow releases for models;
  [Infrastructure and supply chain security](../security-architecture/infrastructure-and-supply-chain-security.md)
  — signing and admission; [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)
  — cost units; [Case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md)
  — synchronous scoring with a feature store; the
  [recommendation engine exercise](../system-design-exercises/recommendation-engine.md) — batch
  precomputation versus online scoring.
- **Next:** [AI infrastructure, model serving, and LLMOps, including GPU architecture, GPU serving, and model sharding](../ai-infrastructure-and-llmops/index.md);
  [AI evaluation, observability, security, and governance](../ai-security-and-governance/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| Alexander Sergeev and Mike Del Balso, [Horovod: fast and easy distributed deep learning in TensorFlow](https://arxiv.org/abs/1802.05799), arXiv:1802.05799, 2018 | Paper (ring all-reduce for data-parallel training) | 2026-11-29 |
| Mu Li et al., [Scaling Distributed Machine Learning with the Parameter Server](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/li_mu), OSDI 2014 | Paper (parameter server architecture) | 2026-11-29 |
| [Distributed Data Parallel](https://docs.pytorch.org/docs/stable/notes/ddp.html) — PyTorch documentation | Official documentation (gradient buckets, all-reduce overlapped with backward) | 2026-11-29 |
| XGBoost documentation: [GPU support](https://xgboost.readthedocs.io/en/stable/gpu/index.html) and [distributed training with Dask](https://xgboost.readthedocs.io/en/stable/tutorials/dask.html) | Official documentation (the `device` parameter; distributed tree training) | 2026-11-29 |
| [Horizontal Pod Autoscaling](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) — Kubernetes documentation | Official documentation (algorithm, resource, custom, and external metrics) | 2026-11-29 |
| [Apache Kafka scaler](https://keda.sh/docs/latest/scalers/apache-kafka/) — KEDA documentation | Official project documentation (scaling on consumer-group lag, partition limit) | 2026-11-29 |
| [pickle — Python object serialization](https://docs.python.org/3/library/pickle.html) — Python documentation | Official documentation (warning that unpickling can execute arbitrary code) | 2026-11-29 |
| Florian Tramèr et al., [Stealing Machine Learning Models via Prediction APIs](https://www.usenix.org/conference/usenixsecurity16/technical-sessions/presentation/tramer), USENIX Security 2016 | Paper (model extraction) | 2026-11-29 |

## Review notes

- Canonical page for D20-T04. In depth: CPU versus GPU (operation-count intuition, no hardware
  specifications), data parallelism with the gradient-averaging arithmetic, parameter server versus
  ring all-reduce with bytes per step, inference modes, autoscaling signals, CPU sizing, and
  artifact and endpoint security. Defined only: model parallelism (pipeline and tensor), distributed
  inference in the model-sharding sense, edge inference, training cluster schedulers (a table row
  each), model inversion and membership inference. GPU serving depth is deferred to D24, AI
  security depth to D25.
- The `2 × (N − 1) ÷ N × S` ring traffic is the standard bandwidth result for ring all-reduce as
  used in the Horovod paper; a reviewer may add Patarasuk and Yuan (2009) as the original source.
  Model inversion is attributed in general terms; Fredrikson, Jha, and Ristenpart (ACM CCS 2015) is
  the primary paper but dl.acm.org blocks scripted checks, so it is not in the table.
- Names checked on their owners' sites on 2026-11-29 (KServe, Seldon Core and BentoML via GitHub,
  MLflow, Triton, TensorFlow Serving, Ray, ONNX Runtime, Kubeflow Trainer, Kueue, Slurm, Volcano,
  TorchServe's "Limited Maintenance" README notice, and the three managed endpoint pages; the AWS
  title reads "Real-time inference - Amazon SageMaker AI"; Google's page is now titled under
  "Gemini Enterprise Agent Platform" with a `vertex-ai` URL path). Provider names change; recheck.
- Operation counts (256 million, 3,000, the 85,000 ratio) and step timings (800/100 ms, 600/50 ms)
  are illustrative arithmetic, not benchmarks.
- E2 (2 ms per prediction) is reused from the neural networks page; E1 (10 ms per online re-score)
  is that 2 ms plus 8 ms of feature and publish work, so the 0.70 vCPU peak here and the 0.14 vCPU
  model-only peak there agree. New AtlasMart assumptions: E1 and E3-E8 (15-minute batch
  overhead, 1 vCPU pods at 70%, 32 vCPU-hours weekly training, 2 vCPU-hours feature build, 210
  scans/s sale-day peak, 1 KB per feature-store entry); a 02:00 batch start; an `eta-predictions`
  topic consumed by Order Tracking's Event Processor; a lag threshold of 600 events; HPA 2-4.
  Reviewer: recheck 10 vCPU-minutes, 25 vs 70 pod-minutes, 12.5 CU, 1,460 CU, 139 CU, 1,671 CU,
  87%, 3% utilization. The `scan-events` partition count is not stated elsewhere, so the page says
  the HPA maximum of 4 needs at least 4 partitions rather than inventing a number.
