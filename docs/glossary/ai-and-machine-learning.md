---
title: "Glossary: AI and machine learning"
description: "68 terms, each with one short definition."
sidebar_label: "AI and machine learning"
sidebar_position: 31
---

## Machine learning

Building software whose behaviour comes from fitting a model to examples instead of hand-written rules.

## Model (ML)

A function with adjustable parameters that maps inputs to a prediction.

## Feature (ML)

One input value given to a model.

## Label

The known correct answer recorded for a training example.

## Inference

Running a trained model on new inputs to get predictions.

## Supervised learning

Learning from examples that each come with a correct answer.

## Foundation model

A large model trained broadly, usually with self-supervision, then adapted to many tasks.

## Knowledge graph

Facts stored as entities linked by named relations, which software can query and reason over.

## Dot product

Multiplying two equal-length vectors element by element and adding the results.

## Cosine similarity

How closely two vectors point the same way, ignoring their lengths.

## Euclidean distance

The straight-line distance between two points.

## Standard deviation

The square root of the average squared distance from the mean, in the data's own units.

## Learning rate

The size of each gradient descent step.

## Loss function

A formula scoring how wrong predictions are, which training minimizes.

## Mean absolute error (MAE)

The average of the absolute prediction errors.

## Target leakage

A feature that carries information not available when the prediction is made, usually because it was recorded after the outcome.

## Overfitting / underfitting

A model that learns noise in its training data and does worse on new data / one too simple to capture the real pattern.

## Bias-variance trade-off

Expected error splits into bias, variance, and irreducible noise, so more flexible models lower bias but raise variance.

## Cross-validation

Repeating training and validation over several splits and averaging the scores, with forward-chaining folds when data is ordered in time.

## Precision / recall

Of the cases a model flags, the share truly positive / of the truly positive cases, the share the model flags.

## PR-AUC

The area under the precision-recall curve, more informative than ROC-AUC when positives are rare.

## Calibration

How closely a model's predicted probabilities match the frequencies actually observed.

## Neural network

A function made of layers of neurons, each taking a weighted sum of its inputs plus a bias and passing it through a non-linear activation, with weights learned from examples.

## Activation function

The non-linear function applied after a neuron's weighted sum (such as sigmoid, tanh, or ReLU), which lets stacked layers model curved relationships.

## Backpropagation

Computing how much each parameter contributed to the loss by applying the chain rule backwards from the output.

## Gradient descent

Repeatedly moving every parameter a small step against its gradient so the loss decreases.

## Embedding

A learned vector standing for a discrete item such as a word piece or a product, arranged so similar items get nearby vectors.

## Attention (self-attention)

A layer in which each position's output is a softmax-weighted average of value vectors, with weights from query-key similarity.

## Transformer

A neural network architecture built from stacked self-attention and feed-forward blocks with residual connections and layer normalization.

## Mixture of Experts

A layer with several expert sub-networks and a router that sends each input to only a few of them, so capacity grows faster than computation per input.

## Model registry

A versioned store of trained models with lineage, evaluation results, approvals, and aliases marking the version in use.

## Data drift

A change in the distribution of a model's inputs compared with its training data.

## Concept drift

A change in how inputs relate to the outcome, so the same inputs now lead to different results.

## Continuous training

Retraining automatically through a pipeline, on a schedule or trigger, instead of by hand.

## Champion / challenger

The model currently serving production / a candidate compared with it on the same data.

## Model card

A short document stating a model's intended use, data, performance by relevant groups, and limitations.

## Population stability index (PSI)

A number summarizing how far a binned distribution has moved from a reference distribution.

## Data parallelism

Every worker holds the full model and processes a different slice of each batch, with gradients averaged every step.

## Model parallelism

Splitting one model across devices by layers or within layers.

## Parameter server

Central servers hold the parameters; workers push gradients and pull updated parameters.

## All-reduce

Every worker contributes a value and every worker receives the combined result, with no central hub.

## Gang scheduling

Starting all pods of a multi-worker job together or none of them.

## Model server / endpoint

A process that loads model artifacts and answers prediction requests / the authenticated address and API in front of it.

## Model extraction

Approximating a model by querying its prediction API and learning from the answers.

## Collaborative filtering

Recommending from many users' behaviour patterns rather than item content.

## Candidate generation

A cheap first stage that narrows a catalogue to a few hundred items to rank.

## Precision@k / recall@k

The share of the top k that is relevant / the share of all relevant items that appear in the top k.

## Popularity bias

A recommender's tendency to over-recommend already popular items.

## Feedback loop (recommender)

Recommendations shape the behaviour later used to train them.

## A/B test

Randomly splitting users between variants to measure a change's effect. See [Can you trust the result of an A/B test?](../learn/system-design/trustworthy-experiments.mdx).

## Assignment unit

The person, account or other unit that gets one version for the duration of an experiment.

## Exposure (experiment)

A record that the assigned unit actually encountered the version it was offered.

## Sample ratio mismatch

An observed split between experiment groups that is too far from the planned split to be reasonably explained by random assignment alone.

## Guardrail metric

A measure of harm or cost that must stay within an agreed limit even if an experiment's primary metric improves.

## Exploration slot

A list position reserved for items with little data, so they can earn exposure.

## Deep learning

Machine learning with neural networks of many layers, in which later layers combine the simple signals that earlier ones found. See [How neural networks learn](../learn/ai-and-machine-learning/deep-learning.mdx).

## Regression / classification

Predicting a number, such as a price / predicting a category, such as "late" or "on time". See [Learning from tables with lines, trees and groups](../learn/ai-and-machine-learning/classical-machine-learning.mdx).

## Decision tree

A model that sorts cases with a series of yes-or-no questions and answers with the average, or the most common result, of the training cases in the same group. See [Learning from tables with lines, trees and groups](../learn/ai-and-machine-learning/classical-machine-learning.mdx).

## Accuracy

The share of all predictions that are correct. It says little when one outcome is much more common than the other. See [Precision, recall and the threshold](../learn/ai-and-machine-learning/precision-and-recall.mdx).

## Decision threshold

The score from which a model's output counts as a yes. Raising it usually gives fewer false alarms and more missed cases. See [Precision, recall and the threshold](../learn/ai-and-machine-learning/precision-and-recall.mdx).

## Confusion matrix

A table that counts predictions against what really happened, so hits, misses, and false alarms can be read separately. See [Precision, recall and the threshold](../learn/ai-and-machine-learning/precision-and-recall.mdx).

## Training, validation, and test set

Three separate parts of the data: one to learn from, one to compare models and settings, and one kept back to estimate how good the chosen model is. See [Testing a model honestly](../learn/ai-and-machine-learning/testing-a-model.mdx).

## Federated learning

Training a shared model on many devices or in many companies that keep their data and send only changes to the model. Those changes can still reveal something about the data. See [When a computer should learn from examples](../learn/ai-and-machine-learning/learning-paradigms.mdx).

## Softmax

A calculation that turns a list of scores into positive shares that add up to 1, with the highest score getting the largest share. See [Attention and transformers](../learn/generative-ai/attention-and-transformers.mdx).

## Checkpoint (training)

A saved state of a training job, with its parameters and its position in the data, from which the job continues after a failure. See [Training on many GPUs](../learn/generative-ai/training-on-many-gpus.mdx).

## Near-duplicate

A record that differs from another only in a name, a date or a few words. If one is used for training and the other for the test, the test becomes too easy. See [What belongs in training data](../learn/generative-ai/what-belongs-in-training-data.mdx).

## Group split

Dividing data so that connected records, such as one conversation, always stay on the same side. See [What belongs in training data](../learn/generative-ai/what-belongs-in-training-data.mdx).

## Selective labels

Outcomes that are known only for some cases because a decision hid the others, such as orders that were blocked. See [Testing a model honestly](../learn/ai-and-machine-learning/testing-a-model.mdx).
