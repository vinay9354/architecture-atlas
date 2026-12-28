---
title: "AI and machine learning foundations"
description: "What a model is, how it is trained and evaluated, how it fails, and the lifecycle, operations, and infrastructure around it."
---

Before designing AI systems you need to know what a model is, how it is trained, how it fails, and
what the lifecycle around it looks like. This section covers AI/ML/deep-learning distinctions and
learning paradigms, classical machine learning, the mathematics that matters (vectors, similarity,
gradients, probability), neural networks and transformers, the ML lifecycle, MLOps, and ML
infrastructure. The mathematics is explained from first principles for readers without a math degree.

## What you will learn here

- Distinguish AI, ML, deep learning, and generative AI, and the learning paradigms
- Explain classical algorithms and evaluation, overfitting, and bias-variance
- Use vectors, dot products, cosine similarity, and gradient descent intuitively
- Describe how neural networks and transformers work and why attention matters
- Design an ML lifecycle with registries, monitoring, drift detection, and retraining

**Prerequisites:** [Foundations](../foundations/index.md); no prior ML knowledge assumed.

## Lessons

- [AI, ML, and learning paradigms](./learning-paradigms.md): what AI, machine learning, deep learning, and generative AI are, how symbolic and learned approaches differ, the learning paradigms, and how to choose rules or a model.
- [Classical machine learning](./classical-machine-learning.md): regression, classification, clustering, trees and gradient boosting, features, splits, overfitting, tuning, interpretability, and how to evaluate a model against a baseline.
- [Math for machine learning](./math-for-machine-learning.md): the mathematics behind ML from first principles: vectors and matrices, statistics, cosine similarity and Euclidean distance, gradients, gradient descent, and loss functions.
- [Neural networks and deep learning](./deep-learning.md): how neural networks learn, from one neuron to the transformer: activations, backpropagation, optimizers, the main architectures, attention, and when deep learning is the wrong tool.
- [ML lifecycle](./ml-lifecycle.md): the stages a production model passes through, from framing the decision and preparing data to training, evaluation, deployment, batch and online serving, monitoring, retraining, and retirement.
- [MLOps](./mlops.md): running ML in production as an engineering discipline: pipelines, registries, experiment tracking, reproducible training, CI/CD and continuous training, drift, governance, and safe rollouts.
- [ML infrastructure](./ml-infrastructure.md): the compute behind machine learning: CPU versus GPU, distributed training, training clusters and schedulers, the four inference modes, model endpoints, autoscaling, and security.
