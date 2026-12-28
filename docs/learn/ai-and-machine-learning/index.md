---
title: AI and machine learning
description: How machines learn from examples, and what it takes to run a trained model for years.
---

Machine learning finds rules in examples instead of having them written by hand. These lessons explain how that works, with as
little mathematics as possible, and then what surrounds a model in production. For language models and agents, go on to
[generative AI](../generative-ai/index.md).

## How machines learn

- [When a computer should learn from examples](./learning-paradigms.mdx): what machine learning is, the kinds of learning, and how to decide between a written rule, a small table, a trained model and a ready-made one.
- [The mathematics behind machine learning](./math-for-machine-learning.mdx): four ideas carry most of machine learning, and each is shown with a few houses and numbers that you can check by hand.
- [Learning from tables with lines, trees and groups](./classical-machine-learning.mdx): how the methods behind most business models work, from a straight line to boosted trees, shown on six flats, and how to choose one.
- [Testing a model honestly](./testing-a-model.mdx): how to find out whether a model will work on new cases, and the four mistakes that make a useless model look excellent.
- [Precision, recall and the threshold](./precision-and-recall.mdx): why “92% correct” can hide a useless alarm, how to count its two kinds of mistakes, and how to set the threshold from what each mistake costs.
- [How neural networks learn](./deep-learning.mdx): what a neuron, a layer and training are, worked through on networks small enough to calculate by hand, and when such a network is the wrong choice.
- [Networks for images, sequences and text](./neural-network-types.mdx): what sets convolutional, recurrent and attention networks apart, and how to use a network that others have trained instead of starting from zero.

## From an experiment to a product

- [From a business question to a model in use](./ml-lifecycle.mdx): the steps around the training itself, from the decision that a prediction should change to the day when the model is switched off, with the traps in each.
- [Releasing a new model safely](./mlops.mdx): how to rebuild any model you ever released, compare a new one with the old one fairly, and bring it to customers in small steps.
- [When a model gets worse](./model-drift.mdx): why a model decays although nobody changed it, how to notice it before the customers do, and when to train again or fall back to the simple way.
- [Serving predictions](./ml-infrastructure.mdx): when to calculate a prediction, how many machines that takes, why processor load can mislead the autoscaler, and how to protect the model.
