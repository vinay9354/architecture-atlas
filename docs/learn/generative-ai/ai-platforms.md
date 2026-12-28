---
title: "AI infrastructure, model serving, and LLMOps"
description: "Serving models is a systems problem: GPUs are expensive, memory-bound, and awkward to schedule."
---

Serving models is a systems problem: GPUs are expensive, memory-bound, and awkward to schedule.
This section covers GPU architecture and distributed training, model serving and inference
optimization (batching, KV cache, quantization, streaming, autoscaling), the serving technology
landscape (Triton, vLLM, TensorRT-LLM, KServe, Ray, BentoML, and more), and the platform layer
(registries, gateways, prompt management, experiment tracking, LLMOps).

## What you will learn here

- Explain why inference is memory-bound and what KV cache and batching do about it
- Design a serving architecture with routing, fallback, quotas, and autoscaling
- Compare serving technologies on the dimensions that matter for your workload
- Build an AI platform with multi-tenancy, isolation, and CI/CD for models

**Prerequisites:** [Containers and Kubernetes](../cloud-and-platforms/containers-and-kubernetes.md) and [Generative AI and LLMs](./llms.md).

## Lessons

- [GPU infrastructure and distributed training](./gpus-and-distributed-training.md): why GPUs, how to budget GPU memory for weights, KV cache, and training state, sharing and scheduling GPUs on Kubernetes, data, tensor, and pipeline parallelism, checkpoints, and utilization.
- [Model serving and inference](./model-serving.md): how LLM inference is served: inference modes, prefill and decode, batching, KV cache, prefix caching, streaming, quantization, speculative decoding, autoscaling, routing, fallback, and quotas.
- [Serving technologies compared](./serving-technologies.md): a map of the model-serving landscape by layer: frameworks, inference engines, model servers, serving frameworks, Kubernetes platforms, and GPU enablement, with a selection guide by scenario.
- [AI platform and LLMOps](./ai-platform-and-llmops.md): the internal AI platform as a product: registries, model gateway, embedding and vector services, prompt management, agent runtime, evaluation, observability, policy, AI CI/CD, and tenancy.
