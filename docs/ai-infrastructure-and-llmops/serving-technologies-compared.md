---
title: Serving technologies compared
description: "A map of the model-serving landscape by layer: frameworks, inference engines, model servers, serving frameworks, Kubernetes platforms, and GPU enablement, with a selection guide by scenario."
domain: "AI infrastructure, model serving, and LLMOps/GenAIOps"
level: Intermediate
status: Draft
estimated_time: "45-60 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D24-T03
prerequisites:
  - Model serving and inference
  - Kubernetes architecture and workloads
  - MLOps
tags:
  - ai-infrastructure-and-llmops
  - model-serving
  - kubernetes
  - technology-selection
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Serving technologies compared

> "Should we use vLLM or KServe?" is usually the wrong question, because they sit at different layers
> and are often used together. This page places each well-known serving technology in a layered
> stack, says what problem it solves and when to consider it, and records what each project's own
> documentation said on the date it was checked. It ranks nothing.

!!! abstract "Page facts"
    **Level:** Intermediate (the layers and categories are Level 1; mapping technologies to layers and
    scenarios is Level 2; assembling a self-hosted stack with its operational and licensing
    consequences is Level 3) · **Status:** Draft · **Time:** 45-60 minutes ·
    **Last verified:** 2026-12-05

## Learning objectives

After this page you should be able to:

- Name the layers of a model-serving stack (framework, inference engine, model server, serving
  framework or Kubernetes serving platform, gateway, GPU enablement) and what each one owns.
- Place NVIDIA Triton, vLLM, TensorRT-LLM, Hugging Face tools, Ray Serve, KServe, Seldon Core,
  BentoML, MLflow, Kubeflow, the NVIDIA GPU Operator and NeMo, PyTorch, and TensorFlow in that stack.
- Choose which layers a scenario needs before choosing products, and check a project's maintenance
  and licence status before adopting it.

## Prerequisites

- [Model serving and inference](model-serving-and-inference.md) — batching, KV cache, streaming,
  autoscaling signals, and routing: the mechanisms these products implement.
- [Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md)
  — Deployments, operators, and custom resources.
- [MLOps](../ai-ml-foundations/mlops.md) — registries, pipelines, and rollouts that surround serving.

## The problem this solves

The serving landscape is crowded, renamed often, and described in overlapping marketing language:
nearly every project calls itself a "platform" that "serves models at scale". Teams compare tools from
different layers as if they were alternatives, adopt two that do the same job, or miss a layer
entirely (for example a fast engine with no autoscaling or authentication). Projects are also
archived, relicensed, merged, or acquired at a pace that outruns most internal wikis. An architect
needs a stable map of **layers and responsibilities** onto which current products can be placed, and
a habit of checking each project's own documentation for its status on the day of the decision.

## What it is

A **serving stack** is the set of layers between a trained model and its callers. This page uses six
categories:

| Category | Owns | Examples on this page |
|---|---|---|
| Framework | Defining, training, and exporting models; also runs them, without serving-grade scheduling | PyTorch, TensorFlow, Hugging Face Transformers |
| Inference engine | Executing a model fast on accelerators: batching, KV cache, kernels, quantization, parallelism | vLLM, TensorRT-LLM |
| Model server | Loading models and exposing them over HTTP or gRPC with health, metrics, and request batching | NVIDIA Triton Inference Server, TensorFlow Serving, BentoML, MLflow's scoring server |
| Serving framework (orchestration) | Composing models and code, scaling replicas across a cluster, routing | Ray Serve |
| Kubernetes serving platform | Declaring inference services as Kubernetes resources: rollout, autoscaling, traffic, monitoring | KServe, Seldon Core 2; Kubeflow as the wider ML platform |
| Enablement and suites | Making GPUs usable in Kubernetes; vendor suites around model building and deployment | NVIDIA GPU Operator; NVIDIA NeMo and NIM |

Gateways (authentication, quotas, routing between models) sit above all of these and are covered on
[LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md#the-model-gateway)
and the [AI gateway exercise](../system-design-exercises/ai-gateway.md). Managed services, such as
Hugging Face Inference Endpoints or a cloud provider's model hosting, collapse several layers into
one product you do not operate.

## Mental model

Think of the stack as **a car**. The framework is the design studio where the engine is designed; the
inference engine is the engine; the model server is the chassis and dashboard that make the engine
drivable (controls, gauges, a standard connector); the serving framework or Kubernetes platform is
the fleet manager that decides how many cars run, where, and which version; the GPU Operator is the
road and fuel network; the gateway is the toll booth and dispatcher. You compare engines with
engines and fleet managers with fleet managers, never an engine with a fleet manager.

**Where the analogy breaks:** real products straddle layers. vLLM ships its own OpenAI-compatible
server, so it is an engine and a simple model server at once; Triton is a model server that can host
vLLM or TensorRT-LLM as a backend; KServe can run vLLM inside its resources; Ray Serve can embed vLLM.
Use the layers to ask "who owns this responsibility in our stack?", not to force each product into
one box.

## Key terms

| Term | Meaning on this page |
|---|---|
| Model server / endpoint | A process that loads model artifacts and answers prediction requests / the authenticated address and API in front of it (glossary term) |
| Inference engine | The component that executes a model on accelerators with serving-grade scheduling (batching, KV cache, kernels) |
| Backend (of a model server) | A plug-in that runs one framework or engine inside a multi-framework model server |
| Serving runtime | In Kubernetes serving platforms, the container image and configuration used to run a model format |
| CustomResourceDefinition (CRD) | A Kubernetes API extension that adds a new resource type (glossary term) |
| Operator | A controller that manages an application through custom resources (glossary term) |
| OpenAI-compatible API | An HTTP interface that mirrors a widely used chat-completions request shape, so clients can switch servers |
| Maintenance mode / archived | A project that accepts only small fixes / a repository made read-only by its owner |

## How it works

### The layered stack

**Figure 1 — Layers of a self-hosted serving stack.** Requests flow down; each layer can be a
different project, or one project can span several.

```mermaid
flowchart TB
    GW["Gateway layer<br/>model gateway, inference gateway"] --> K8S["Kubernetes serving platform or serving framework<br/>KServe, Seldon Core 2, Ray Serve on KubeRay"]
    K8S --> MS["Model server<br/>Triton, TensorFlow Serving, BentoML, MLflow scoring server,<br/>or an engine's built-in server"]
    MS --> ENG["Inference engine<br/>vLLM, TensorRT-LLM"]
    ENG --> FW["Framework and model format<br/>PyTorch, TensorFlow, Hugging Face Transformers"]
    FW ~~~ EN["Enablement<br/>NVIDIA GPU Operator on Kubernetes nodes"]
    LC["Lifecycle around the stack<br/>MLflow, Kubeflow, NeMo"] -.-> MS
```

How to read it: the gateway and the Kubernetes layer are about **operating** inference (who may call,
how many replicas, which version gets traffic); the server and engine are about **executing** it;
the framework is where the model came from. Enablement sits underneath the whole stack, and lifecycle
tools feed it models from the side.

### Frameworks: PyTorch, TensorFlow, Hugging Face Transformers

- **PyTorch** describes itself as "an optimized tensor library for deep learning using GPUs and CPUs"
  (docs for 2.15 were current on the check date). It is where most open-weight LLMs are defined and
  trained, and most engines load PyTorch-format weights or convert from them. Its own serving
  project, **TorchServe**, was **archived on 7 August 2025** with a notice that it is no longer
  actively maintained: do not start new deployments on it.
- **TensorFlow** describes itself as "an end-to-end platform for machine learning". Its serving
  component, **TensorFlow Serving**, is "a flexible, high-performance serving system for machine
  learning models, designed for production environments" with built-in integration for TensorFlow
  models. Consider it when your models are TensorFlow SavedModels, especially classical deep-learning
  models rather than LLMs.
- **Hugging Face Transformers** now describes itself as "the model-definition framework" for text,
  vision, audio, and multimodal models, defining each model once in PyTorch for both training and
  inference, with engines building on those definitions. It is the common source format, not a
  production server.

When to consider a framework directly for serving: prototypes, offline batch scoring, or small
models with low volume. For interactive LLM traffic, an engine adds the scheduling this page's
companion describes.

### Inference engines: vLLM and TensorRT-LLM

- **vLLM** describes itself as "a fast and easy-to-use library for LLM inference and serving". Its
  documentation lists PagedAttention, continuous batching, chunked prefill, prefix caching, many
  quantization formats (including GPTQ and AWQ), speculative decoding, tensor, pipeline, data,
  expert, and context parallelism, and an OpenAI-compatible API server, on NVIDIA and AMD GPUs and
  several CPU families. It began at UC Berkeley's Sky Computing Lab and is maintained by a broad
  community. Consider it when you self-host open-weight LLMs and want a widely integrated engine:
  KServe, Ray Serve LLM, Triton, and NVIDIA Dynamo all document vLLM integrations.
- **TensorRT-LLM** (now mostly written "TensorRT LLM" in its own documentation) is "NVIDIA's
  comprehensive open-source library for accelerating and optimizing inference performance of the
  latest large language models (LLMs) on NVIDIA GPUs". Its documentation describes a high-level
  Python LLM API "architected on PyTorch", paged attention with in-flight batching, quantization,
  speculative decoding, and a `trtllm-serve` command. Consider it when the fleet is NVIDIA-only and
  the team will invest in NVIDIA-specific tuning.

Hugging Face's own engine, **Text Generation Inference (TGI)**, is in **maintenance mode** and its
repository was **archived on 21 March 2026**; its documentation recommends vLLM and SGLang as engines
going forward. Treat it as legacy.

### Model servers: Triton, TensorFlow Serving, BentoML, MLflow

- **NVIDIA Triton Inference Server** is "an open source inference serving software that streamlines
  AI inferencing". It serves models from many frameworks through **backends** (TensorRT, PyTorch,
  ONNX, OpenVINO, Python, RAPIDS FIL, and others, with TensorRT-LLM and vLLM backends documented),
  offers dynamic batching and concurrent model execution, reads models from a file-system **model
  repository**, and speaks HTTP/REST and gRPC protocols based on the community KServe inference
  protocol. Its README gave the current release as 2.75.0 (the 26.11 NGC container) on the check date
  and noted that it is part of NVIDIA AI Enterprise. NVIDIA's newer **Dynamo** documentation (v1.7.1
  on the check date) lists Triton as one of its backends beside vLLM, SGLang, and TensorRT-LLM; the
  Triton documentation itself did not mention a rename. Consider Triton for **many models of
  different frameworks** behind one server, including classical and embedding models.
- **BentoML** is "a Python library for building online serving systems optimized for AI apps and model
  inference": Python service definitions with type hints become REST APIs, dependencies and models are
  packaged into container images, and it supports adaptive batching and multi-model composition.
  BentoML **joined Modular** (announced 10 February 2026); Modular's announcement says the open-source
  project continues under Apache 2.0 with the same docs and contribution process. Consider it when a
  Python team wants to package model plus pre- and post-processing code as a deployable service.
- **MLflow** packages models in a standard format and can serve them: `mlflow models serve` starts a
  local REST scoring server and `mlflow models build-docker` builds an image; its deployment docs list
  managed targets (Amazon SageMaker, Azure Machine Learning, Databricks) and Kubernetes. MLflow is
  primarily a lifecycle tool (tracking and model registry; its current MLflow 3 docs add an LLMs and
  agents section), so its serving suits simple models and handover to another platform rather than high-volume LLM
  serving.

### Serving frameworks: Ray Serve

**Ray Serve** is "a scalable model serving library for building online inference APIs", framework
agnostic and "particularly well suited for model composition and multi-model serving", built on the
Ray distributed runtime and deployed on Kubernetes through the KubeRay operator. Its **Ray Serve LLM**
layer exposes an OpenAI-compatible API over engine backends such as vLLM and SGLang, with multi-node
deployment, autoscaling, multi-LoRA serving, prefix-aware routing, and prefill-decode disaggregation.
Consider it when inference is **Python logic around several models** (retrieve, rerank, generate),
when the team already runs Ray for data or training, or when one framework should own scaling across
nodes. **NVIDIA Dynamo** ("a datacenter scale distributed inference serving framework" in its
repository description) is a newer entrant in this category, outside this page's inventory: its
documentation covers KV-aware routing, disaggregated serving, and KV-cache offloading on Kubernetes.

### Kubernetes serving platforms: KServe, Seldon Core 2, Kubeflow

- **KServe** calls itself a "Standardized Distributed Generative and Predictive AI Inference Platform"
  and had **joined the CNCF as an incubating project** on the check date. Its core resource,
  **InferenceService**, is a CRD that deploys a model with autoscaling, networking, health checks,
  versioning, and traffic management; InferenceGraph chains models. For generative AI it documents
  vLLM and llm-d backends, an OpenAI-compatible protocol, and KV-cache offloading. Its architecture
  page (version 0.21) separates a control plane from a data plane and offers a **Standard mode**
  (plain Deployments, which it highly recommends for LLM serving) and a **Knative mode** with
  scale-to-zero. Consider it when you want Kubernetes-native, declarative inference with a
  community-governed API.
- **Seldon Core 2** is "a Kubernetes-native framework for deploying and managing machine learning (ML)
  and Large Language Model (LLM) systems at scale". Its README highlights composable pipelines that
  stream data between components over Kafka, and experiments that route traffic between candidate
  models for A/B tests and shadow deployments. It is distributed under the **Business Source License**:
  check whether your intended production use needs a commercial agreement before adopting it.
  Consider it for data-centric inference pipelines and experiment routing on Kubernetes.
- **Kubeflow** describes itself as "the Cloud Native AI platform", composed of modular open-source
  projects, and was a **CNCF graduated project** on the check date. Its subprojects include Pipelines,
  Trainer, Katib (hyperparameter tuning), Notebooks, the Spark Operator, and **Kubeflow Hub (formerly
  Model Registry)**. KServe is listed under the **Kubeflow Ecosystem** rather than as a
  subproject. Consider Kubeflow when you want a Kubernetes-native ML
  platform across training and pipelines, with KServe as its serving layer.

### Enablement and vendor suites: NVIDIA GPU Operator, NeMo, NIM

- **NVIDIA GPU Operator** uses the Kubernetes operator framework to "automate the management of all
  NVIDIA software components needed to provision GPU": drivers, the Kubernetes device plugin, the
  container toolkit, automatic node labelling, and DCGM-based monitoring. It is not a serving tool: it
  is what makes GPU nodes schedulable for every serving tool above. Device plugins and Dynamic Resource
  Allocation are on [GPU infrastructure and distributed training](gpu-infrastructure-and-distributed-training.md).
- **NVIDIA NeMo** is now described as "a modular software suite of APIs and libraries that help
  developers manage the AI agent lifecycle", spanning NeMo microservices (data preparation,
  customization, evaluation, guardrails), the NeMo Framework, and libraries. The suite has been
  **reorganized**: the original `NVIDIA/NeMo` repository now resolves to `NVIDIA-NeMo/Speech`, which
  says it pivoted in 2026 to audio, speech, and multimodal LLMs, with v2.7.3 as the final pre-split
  release; the NeMo Framework user guide is speech-focused and lists separate libraries (Megatron
  Bridge, AutoModel, Curator, Evaluator, Export and Deploy, RL, Run). For deployment NVIDIA documents
  **NIM** containerized microservices and a **NIM Operator** for Kubernetes. Consider the suite when
  you customize or deploy models within an NVIDIA AI Enterprise environment.

### Managed: Hugging Face Inference Endpoints

**Inference Endpoints** is "a managed service to deploy your AI model to production" from the Hugging
Face Hub, with autoscaling, logs and metrics, and integrated support for open-source engines (vLLM,
TGI) or a custom container. It removes the Kubernetes and GPU layers from your responsibility; check
region, data terms, and networking against your residency constraints as for any hosted service.

### Comparison by category

**Figure 2 — What each technology is, by category.** Read across rows; position within a row means
nothing.

```mermaid
flowchart LR
    T["Serving technologies"] --> F["Frameworks:<br/>PyTorch, TensorFlow,<br/>HF Transformers"]
    T --> E["Engines:<br/>vLLM, TensorRT-LLM<br/>(TGI: maintenance mode)"]
    T --> S["Model servers:<br/>Triton, TF Serving,<br/>BentoML, MLflow"]
    T --> O["Serving frameworks:<br/>Ray Serve"]
    T --> K["Kubernetes platforms:<br/>KServe, Seldon Core 2,<br/>Kubeflow"]
    T --> N["Enablement and suites:<br/>GPU Operator, NeMo, NIM"]
```

How to read it: one box per category, so compare only within a box. The table below adds what each
solves, where it sits, and the status found on its official page.

| Technology | Category | Problem it solves | Where it sits | Status on its official page (checked 2026-12-05) |
|---|---|---|---|---|
| [PyTorch](https://docs.pytorch.org/docs/2.15/index.html) | Framework | Define and train deep-learning models | Source of model weights | Active; docs 2.15 current. [TorchServe](https://github.com/pytorch/serve) archived 7 Aug 2025 |
| [TensorFlow](https://www.tensorflow.org/) / [TF Serving](https://www.tensorflow.org/tfx/guide/serving) | Framework / model server | Train models; serve SavedModels in production | Framework; server layer | Active |
| [HF Transformers](https://huggingface.co/docs/transformers/index) | Framework | One reference definition per model architecture | Source format for engines | Active |
| [HF TGI](https://huggingface.co/docs/text-generation-inference/index) | Inference engine and server | LLM text generation serving | Engine layer | Maintenance mode; [repository](https://github.com/huggingface/text-generation-inference) archived 21 Mar 2026 |
| [vLLM](https://docs.vllm.ai/en/latest/) | Inference engine (with built-in server) | High-throughput LLM inference: paged KV cache, continuous batching | Engine, optionally server | Active; community maintained |
| [TensorRT-LLM](https://nvidia.github.io/TensorRT-LLM/overview.html) | Inference engine | Optimized LLM inference on NVIDIA GPUs | Engine, optionally server | Active; branded "TensorRT LLM" in its docs |
| [Triton](https://docs.nvidia.com/deeplearning/triton-inference-server/user-guide/docs/index.html) | Model server | Many frameworks behind one server with batching | Server layer | Active; [README](https://github.com/triton-inference-server/server) 2.75.0; a backend in [Dynamo](https://docs.nvidia.com/dynamo/latest/) docs |
| [BentoML](https://github.com/bentoml/BentoML) | Model server and packaging framework | Python code plus models as a deployable API | Server layer | Active; [joined Modular](https://www.modular.com/blog/bentoml-joins-modular) Feb 2026, Apache 2.0 |
| [MLflow](https://mlflow.org/docs/latest/ml/deployment/) | Lifecycle platform with model serving | Package, register, and deploy models | Lifecycle; simple server | Active; MLflow 3 docs |
| [Ray Serve](https://docs.ray.io/en/latest/serve/index.html) | Serving framework | Compose and scale Python inference across a cluster | Orchestration layer | Active; [Ray Serve LLM](https://docs.ray.io/en/latest/serve/llm/index.html) |
| [KServe](https://kserve.github.io/website/) | Kubernetes serving platform | Declarative inference services on Kubernetes | Kubernetes layer | Active; CNCF incubating; [architecture](https://kserve.github.io/website/docs/concepts/architecture) v0.21 |
| [Seldon Core 2](https://docs.seldon.ai/seldon-core-2) | Kubernetes serving platform | Pipelines and experiments for ML and LLM systems | Kubernetes layer | Active; Business Source License ([repository](https://github.com/SeldonIO/seldon-core)) |
| [Kubeflow](https://www.kubeflow.org/docs/started/introduction/) | ML platform on Kubernetes | Pipelines, training, tuning, notebooks, model hub | Lifecycle and platform | Active; CNCF graduated; Model Registry renamed Kubeflow Hub ([subprojects](https://www.kubeflow.org/docs/components/)) |
| [GPU Operator](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/index.html) | Enablement | GPU drivers, device plugin, monitoring on Kubernetes nodes | Below every layer | Active |
| [NeMo](https://docs.nvidia.com/nemo/index.html) / [NIM](https://docs.nvidia.com/nim/index.html) | Vendor suite | Build, customize, and deploy models and agents | Lifecycle; NIM at server layer | Active; reorganized ([Speech repository](https://github.com/NVIDIA-NeMo/NeMo), [Framework guide](https://docs.nvidia.com/nemo-framework/user-guide/latest/overview.html)) |
| [HF Inference Endpoints](https://huggingface.co/docs/inference-endpoints/index) | Managed platform | Hosted deployment of Hub models | Replaces the lower layers | Active |

### Selection guide by scenario

Decide the **layers** first, then shortlist within each layer, then test with your own models,
traffic, and evaluation set. No row below names a single winner.

| Scenario | Layers you need | Consider (by category) | Watch out for |
|---|---|---|---|
| Hosted LLM API is acceptable | Gateway only | None of the self-hosted layers | Provider quotas, residency, version retirement |
| Self-host one or two open-weight LLMs on Kubernetes | Engine, server, Kubernetes layer, gateway, enablement | Engine: vLLM or TensorRT-LLM; Kubernetes: KServe, Ray Serve on KubeRay, or plain Deployments; GPU Operator | GPU on-call skills, cold starts, autoscaling signals |
| Many classical and embedding models of mixed frameworks | Server, Kubernetes layer | Triton or TF Serving; KServe or Seldon Core 2 | One server's failure domain hosting many models |
| Python pipelines: retrieve, rerank, generate in one service | Serving framework or packaging framework | Ray Serve; BentoML | Business logic creeping into the serving layer |
| Experiments, shadow and A/B routing between model versions | Kubernetes layer with traffic control | KServe; Seldon Core 2 | Licence terms; evaluation must still gate releases |
| End-to-end ML platform on Kubernetes (training to serving) | Lifecycle platform plus Kubernetes serving | Kubeflow with KServe; MLflow for tracking and registry | Platform team size; many moving parts |
| NVIDIA-standardized enterprise environment | Vendor suite plus enablement | NeMo, NIM, Triton, TensorRT-LLM, GPU Operator | Vendor lock-in; licence and support terms |
| No platform team, need an open-weight model | Managed platform | HF Inference Endpoints or a cloud provider's hosting | Region and data terms (C-4 at AtlasMart) |

**Figure 3 — Choosing layers before products.**

```mermaid
flowchart TB
    Q1{"Does a hosted API meet quality,<br/>residency, and cost needs?"} -->|"yes"| H["Gateway plus hosted API:<br/>no serving stack"]
    Q1 -->|"no"| Q2{"Is there a team to run<br/>GPUs and Kubernetes on call?"}
    Q2 -->|"no"| M["Managed endpoint platform"]
    Q2 -->|"yes"| Q3{"LLM generation, or many<br/>smaller models?"}
    Q3 -->|"LLMs"| L["Engine + server + Kubernetes layer<br/>+ gateway + GPU enablement"]
    Q3 -->|"many smaller models"| S["Multi-framework server<br/>+ Kubernetes layer + gateway"]
```

How to read it: the first two questions decide whether you own a stack at all; only the last one
starts pointing at categories, and products come after that, with a proof of concept.

## Worked example: AtlasMart's layers if the exercise said "self-host"

**Context.** On [Model serving and inference](model-serving-and-inference.md#worked-example-atlasmarts-latency-budget-and-the-hosted-default)
AtlasMart keeps the hosted LLM API as the default: about two sequences are in flight at the busiest
hour, and a two-GPU floor at the illustrative 40 CU per GPU-hour costs 1,920 CU/day against 35.35
CU/day hosted. The [GPU inference cluster exercise](../system-design-exercises/gpu-inference-cluster.md)
evaluates self-hosting an open-weight model in the EU region. Suppose (hypothetically) it concluded
"self-host". Which layers would AtlasMart need, given its existing platform (managed Kubernetes per
environment, GitOps, OpenTelemetry, an internal model gateway)?

**Figure 4 — AtlasMart's self-hosted layers (hypothetical).** Existing components in the top and
bottom rows; new layers between them.

```mermaid
flowchart TB
    subgraph EXIST["Already in place"]
        A["Support assistant and<br/>agent runtime"] --> GW["Model gateway: auth, token quotas,<br/>fallback to hosted EU API"]
    end
    subgraph NEW["New layers to choose"]
        IG["Inference gateway with<br/>endpoint picker"] --> KL["Kubernetes serving layer:<br/>replicas, rollout, autoscaling"]
        KL --> SV["Model server pods<br/>(engine's built-in server or a multi-backend server)"]
        SV --> EN["Inference engine:<br/>continuous batching, paged KV cache"]
    end
    subgraph BASE["Platform base"]
        GP["GPU node pool in the EU region<br/>prepared by a GPU operator"] ~~~ RG["Model registry and<br/>weights storage"]
    end
    GW --> IG
    EN --> GP
    RG -.-> SV
```

How to read it: the gateway stays the single entry point and keeps the hosted API as fallback, so
applications do not change. Everything in the middle row is new and needs an owner on call.

| Layer | Responsibility at AtlasMart | Candidate categories (not a choice) | Questions the evaluation must answer |
|---|---|---|---|
| Gateway (existing) | Auth, per-team token quotas, routing self-hosted versus hosted, fallback | Existing model gateway; an inference gateway or endpoint picker in front of the pods | Does the gateway pass streams and token counts through unchanged? |
| Kubernetes serving layer | Declare the model service, roll out versions by GitOps, scale on queue depth and KV utilization | KServe InferenceService; Ray Serve on KubeRay; plain Deployments plus autoscaler | Which fits GitOps and the platform team's skills? Licence of each? |
| Model server | OpenAI-compatible HTTP, health, metrics, streaming | Engine's built-in server; Triton with an LLM backend | Are the metrics the autoscaler needs exported? |
| Inference engine | Continuous batching, paged KV cache, prefix caching, quantization | vLLM; TensorRT-LLM | Does it support the chosen model and quantization on the chosen GPUs? |
| Enablement | Drivers, device plugin, GPU monitoring | NVIDIA GPU Operator (if NVIDIA GPUs) | Node image and driver upgrade process? |
| Lifecycle | Weights provenance, versions, evaluation results | MLflow registry; Kubeflow Hub | Where do evaluation gate results live with the version? |

Consequences regardless of products: model weights become a supply-chain artifact to verify and
store in the EU region (C-4); traces must carry TTFT, ITL, and token counts per request in the same
OpenTelemetry pipeline; the release gate for a new model version (300-question golden set, no metric
drop above 2 points, zero failures on 25 must-pass safety cases) applies to self-hosted versions and
quantized variants exactly as to hosted ones; and the team needs GPU on-call coverage that it does
not have today.

## Real-world architecture example

A pattern common in published reference designs: an organization standardizes on **one Kubernetes
serving layer** (for example KServe) for every model, with **runtimes per model type**: an LLM engine
for generative models, a multi-framework server for embedding and classical models. A **GPU operator**
prepares node pools; a **model registry** feeds versions through GitOps; an **inference gateway**
routes inside the cluster, and an **AI gateway** outside it applies quotas and falls back to hosted
APIs. [Case study 22](../end-to-end-case-studies/cs-22-model-serving-platform-on-kubernetes.md)
(Orbitell Media) designs such a platform; [AI platform and LLMOps](ai-platform-and-llmops.md) covers
the registries and pipelines around it.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Engine's built-in server only | One or two LLMs, small team, gateway does auth | Many models of mixed frameworks |
| Multi-framework model server | Many models, mixed formats, shared GPUs | A single LLM where an extra layer adds nothing |
| Kubernetes serving platform (CRDs) | Many teams, declarative GitOps, standard rollout | A handful of services the platform team can template |
| Python serving framework | Inference is code around several models | Teams that want only declarative configuration |
| Vendor suite | Already standardized on that vendor's hardware and support | Portability across accelerators matters |
| Managed endpoints | No GPU operations team; moderate volume | Strict residency or isolation the service cannot meet |
| Community-governed open source | Long-lived platform choices | — (still check activity and security response) |
| Source-available licence | Commercial support is wanted anyway | Licence terms conflict with intended production use |

## Failure modes and anti-patterns

- **Comparing across layers.** Detect: an evaluation matrix with vLLM and KServe as rival columns.
  Prevent: fill the layer table first, then compare within a layer.
- **Adopting an archived or maintenance-mode project.** Detect: last release date, archive banner,
  maintenance notices. Prevent: check the official page and repository on the decision date, as this
  page does; record the date in the ADR.
- **Licence surprise.** Detect: legal review after go-live. Prevent: record each component's licence
  in the ADR; flag source-available licences early.
- **Two schedulers fighting.** Detect: an engine batching inside a server that also batches, or two
  autoscalers on the same pods. Prevent: one owner per responsibility (batching in the engine,
  scaling in the Kubernetes layer).
- **Benchmark-driven choice.** Detect: a decision quoting a vendor's tokens-per-second chart.
  Prevent: test with your own model, prompts, output lengths, and latency objectives.
- **Missing enablement or gateway.** Detect: a fast engine reachable without authentication, or GPU
  nodes without monitoring. Prevent: the layer table includes gateway and enablement rows.

## Security considerations

- **Supply chain (LLM04:2026):** every layer is a dependency with its own images and weights. Pin
  versions, verify signatures where offered, scan images, and track security advisories for each
  project; an archived project receives none.
- **Unbounded consumption (LLM06:2026):** engines and servers rarely enforce per-tenant token quotas;
  keep them in the gateway.
- **Exposed management endpoints:** model servers and engines expose metrics, model-control, and
  sometimes model-loading APIs; restrict them to the cluster and to operators, never to callers.
- **Operator privileges:** GPU and serving operators run with broad cluster rights; review their roles
  as part of [infrastructure and supply chain security](../security-architecture/infrastructure-and-supply-chain-security.md).

## Performance, reliability, and cost

- **Performance:** product performance depends on model, hardware, configuration, and traffic shape;
  this page deliberately quotes no benchmark. Measure TTFT, ITL, and throughput at your latency
  objectives with your own traffic.
- **Reliability:** every added layer is another component to upgrade and another failure domain;
  prefer the fewest layers that cover the responsibilities.
- **Cost:** open-source licences cost nothing to download, but people, GPUs, and upgrades do; managed
  services and vendor suites trade that for fees and lock-in
  ([cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: map a stack before choosing products

No batch lab covers product selection, so this is a paper exercise (about 20 minutes, no software).

1. Copy the AtlasMart layer table above. For a workload you know, fill the "Responsibility" column
   for each layer, or write "not needed" with a reason.
2. For each needed layer, list two candidates from the comparison table and record the URL and date
   on which you checked each project's status and licence.
3. Mark every responsibility that two candidates would both claim (batching, scaling, routing) and
   decide which layer owns it.
4. Write the three measurements a proof of concept must produce before choosing (for example p95
   TTFT at peak concurrency, cold-start time, evaluation-set score per quantization format).

??? question "Check your work"
    A good table has exactly one owner per responsibility, a gateway row even when everything else is
    managed, a status date for every product, and measurements tied to your own objectives rather than
    to published benchmarks.

## Knowledge check

1. Why is "vLLM or KServe?" a category error, and how are the two often combined?
2. What does a multi-framework model server such as Triton add that an LLM engine does not?
3. Name two projects in this page's inventory whose status changed recently and what changed.
4. Which layer should own per-team token quotas, and why not the engine?
5. What does the NVIDIA GPU Operator do, and why is it not a serving tool?

??? success "Answers"
    1. vLLM is an inference engine; KServe is a Kubernetes serving platform. KServe can run vLLM as
       the runtime inside an InferenceService.
    2. Many frameworks and model formats behind one server through backends, a model repository,
       dynamic batching for fixed-cost models, and concurrent model execution.
    3. Any two of: TorchServe archived (7 Aug 2025); TGI in maintenance mode and archived (21 Mar
       2026); BentoML joined Modular (Feb 2026, still Apache 2.0); NeMo reorganized, with the original
       repository now NeMo Speech; Kubeflow's Model Registry renamed Kubeflow Hub; KServe joined the
       CNCF as an incubating project.
    4. The gateway: it sees every caller and tenant across all backends, including hosted fallbacks;
       engines schedule tokens but do not know teams or budgets.
    5. It installs and manages GPU drivers, the device plugin, the container toolkit, node labels, and
       monitoring so GPUs can be scheduled; serving tools run on top of the GPUs it enables.

## Architecture discussion questions

1. Your platform team runs KServe for classical models. A product team wants Ray Serve for an LLM
   pipeline. Argue for one platform or two, and say what you would standardize either way.
2. A vendor suite offers one support contract for the whole stack. What would you give up, and how
   would you keep an exit path?
3. How would you write an ADR that stays valid when one of its chosen projects is archived or
   relicensed next year?

## Summary

Serving technologies occupy different layers: frameworks define models (PyTorch, TensorFlow,
Transformers), engines execute them efficiently (vLLM, TensorRT-LLM), model servers expose them
(Triton, TensorFlow Serving, BentoML, MLflow), serving frameworks and Kubernetes platforms operate them
(Ray Serve, KServe, Seldon Core 2, Kubeflow), and enablement makes GPUs usable (GPU Operator), with
vendor suites (NeMo, NIM) and managed platforms (Inference Endpoints) spanning several layers.
Choose layers before products, give every responsibility one owner, check status and licence on each
project's official page on the decision date, and test with your own traffic instead of benchmarks.

## Related topics

- **Before:** [Model serving and inference](model-serving-and-inference.md);
  [Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md);
  [Cloud-native ecosystem tools](../containers-and-kubernetes/cloud-native-ecosystem-tools.md);
  [MLOps](../ai-ml-foundations/mlops.md); [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md)
- **Alongside:** [GPU infrastructure and distributed training](gpu-infrastructure-and-distributed-training.md);
  [AI platform and LLMOps](ai-platform-and-llmops.md);
  [GPU inference cluster exercise](../system-design-exercises/gpu-inference-cluster.md);
  [Case study 22](../end-to-end-case-studies/cs-22-model-serving-platform-on-kubernetes.md);
  [AI safety and security](../ai-security-and-governance/ai-safety-and-security.md)
- **Planned:** none outside this batch.

## References

| Source | Type | Checked |
|---|---|---|
| NVIDIA documentation: [Triton Inference Server](https://docs.nvidia.com/deeplearning/triton-inference-server/user-guide/docs/index.html) and [README](https://github.com/triton-inference-server/server); [TensorRT LLM overview](https://nvidia.github.io/TensorRT-LLM/overview.html); [GPU Operator](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/index.html); [NeMo](https://docs.nvidia.com/nemo/index.html); [NIM](https://docs.nvidia.com/nim/index.html); [Dynamo](https://docs.nvidia.com/dynamo/latest/) | Project docs | 2026-12-05 |
| vLLM, [documentation home](https://docs.vllm.ai/en/latest/) | Project docs | 2026-12-05 |
| Hugging Face documentation: [Transformers](https://huggingface.co/docs/transformers/index), [Text Generation Inference](https://huggingface.co/docs/text-generation-inference/index), [Inference Endpoints](https://huggingface.co/docs/inference-endpoints/index) | Project docs | 2026-12-05 |
| Ray documentation: [Ray Serve](https://docs.ray.io/en/latest/serve/index.html), [Serving LLMs](https://docs.ray.io/en/latest/serve/llm/index.html), [Ray on Kubernetes](https://docs.ray.io/en/latest/cluster/kubernetes/index.html) | Project docs | 2026-12-05 |
| [KServe](https://kserve.github.io/website/) and [System Architecture Overview](https://kserve.github.io/website/docs/concepts/architecture); Kubeflow [Introduction](https://www.kubeflow.org/docs/started/introduction/) and [Subprojects](https://www.kubeflow.org/docs/components/) | Project docs | 2026-12-05 |
| [Seldon Core 2 documentation](https://docs.seldon.ai/seldon-core-2); [BentoML repository](https://github.com/bentoml/BentoML) and Modular, [BentoML joins Modular](https://www.modular.com/blog/bentoml-joins-modular) (10 Feb 2026) | Project docs, announcement | 2026-12-05 |
| [MLflow model serving](https://mlflow.org/docs/latest/ml/deployment/); [PyTorch documentation](https://docs.pytorch.org/docs/2.15/index.html) and [TorchServe repository](https://github.com/pytorch/serve); [TensorFlow Serving](https://www.tensorflow.org/tfx/guide/serving) | Project docs | 2026-12-05 |
| Kubernetes documentation: [Device Plugins](https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/device-plugins/), [Dynamic Resource Allocation](https://kubernetes.io/docs/concepts/scheduling-eviction/dynamic-resource-allocation/) | Project docs | 2026-12-05 |

## Review notes

- Canonical page for D24-T03. Every inventory technology is placed with category, problem, layer, and
  when to consider it: NVIDIA Triton, vLLM, Hugging Face (Transformers, TGI, Inference Endpoints), Ray
  (Ray Serve, Ray Serve LLM, KubeRay), TensorRT-LLM, KServe, Seldon (Core 2), BentoML, MLflow,
  Kubeflow, NVIDIA GPU Operator and NeMo (with NIM), PyTorch (with TorchServe), TensorFlow (with TF
  Serving). NVIDIA Dynamo is mentioned as a related, out-of-inventory serving framework. Defined only:
  TF Serving internals, Kubeflow subprojects other than Hub, NeMo microservices.
- Status facts, read on each owner's page on 2026-12-05: TorchServe repository archived 7 Aug 2025
  ("no longer actively maintained"); TGI docs say maintenance mode and the repository was archived
  21 Mar 2026, recommending vLLM and SGLang; Triton README gives release 2.75.0 (26.11 NGC container),
  part of NVIDIA AI Enterprise, no rename on the Triton docs page; Dynamo docs v1.7.1 list Triton,
  vLLM, SGLang, and TensorRT-LLM backends; TensorRT-LLM docs title "TensorRT LLM"; KServe banner says
  it joined the CNCF (incubating), architecture docs v0.21, Standard mode recommended for LLMs;
  Seldon Core 2 under the Business Source License; Modular's post (10 Feb 2026) says BentoML continues
  under Apache 2.0; Kubeflow is CNCF graduated, Hub formerly Model Registry, KServe under Kubeflow
  Ecosystem; `NVIDIA/NeMo` resolves to `NVIDIA-NeMo/Speech` (2026 pivot, v2.7.3 final pre-split);
  NeMo Framework container documented under Megatron-Bridge from 26.02; PyTorch docs 2.15.
- docs.bentoml.com did not resolve from the checking environment (DNS failure on 2026-12-05 and
  2026-12-11), so the BentoML GitHub README was used as the official page; a reviewer should open
  docs.bentoml.com by hand. No benchmark, throughput, or price is quoted for any product.
- New AtlasMart content: a hypothetical self-hosted layer table only; no new numbers (the release-gate
  figures are the Phase 7C assumptions). Selection outcome deliberately left open.
