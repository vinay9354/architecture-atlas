---
title: Neural networks and deep learning
description: "How neural networks learn, from one neuron to the transformer: activations, backpropagation, optimizers, the main architectures, attention, and when deep learning is the wrong tool."
domain: "Deep learning, ML lifecycle, and MLOps"
level: Mixed
status: Draft
estimated_time: "60-90 minutes"
last_verified: 2026-11-29
coverage_ids:
  - D20-T01
prerequisites:
  - AI, ML, and learning paradigms
  - Math for machine learning
  - Classical machine learning
tags:
  - ai-ml-foundations
  - neural-networks
  - deep-learning
  - transformers
  - attention
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Neural networks and deep learning

> A neural network is a stack of simple weighted sums with a bend after each one, and training is
> the repeated nudging of every weight in the direction that makes the error smaller. Deep learning
> earns its cost when the input is raw and high-dimensional (images, text, sequences); on a table of
> a dozen well-understood columns, a tree model is usually the better architectural choice.

!!! abstract "Page facts"
    **Level:** Mixed (neurons, activations, losses, and the architecture table are Level 1;
    backpropagation, optimizers, and attention arithmetic are Level 2; choosing deep learning or
    trees for a use case and the transformer design choices are Level 3) · **Status:** Draft ·
    **Time:** 60-90 minutes · **Last verified:** 2026-11-29

## Learning objectives

After this page you should be able to:

- Compute a neuron's output by hand and explain why a non-linear activation is needed at all.
- Trace forward propagation, backpropagation, and one gradient descent update with numbers.
- Choose a loss function and an optimizer (SGD, momentum, Adam) and say what each one changes.
- Match CNNs, RNNs, LSTMs, GRUs, autoencoders, GANs, VAEs, and transformers to the data they suit.
- Walk through self-attention from scores to softmax to a weighted sum, and explain multi-head
  attention, positional encoding, residual connections, layer normalization, and Mixture of Experts.
- Argue when a deep network is the wrong choice for a business use case, and where it fits.

## Prerequisites

- [AI, ML, and learning paradigms](ai-ml-and-learning-paradigms.md) — what a model, a label, and
  supervised learning are.
- [Math for machine learning](math-for-machine-learning.md) — vectors, dot products, derivatives,
  and gradients, used here without re-deriving them.
- [Classical machine learning](classical-machine-learning.md) — gradient-boosted trees, overfitting,
  and evaluation, which the AtlasMart example compares against.

## The problem this solves

Classical models learn from **features** that a person designed: "number of scans so far", "carrier",
"day of week". That works when someone can name the useful signals. It fails for a photo, a paragraph
of text, or an audio clip: nobody can write down which pixel patterns mean "torn box" or which word
combinations mean "the customer wants a refund", and hand-crafted features transferred poorly.

A neural network learns the features and the decision together, layer by layer, from examples.
Early layers learn simple patterns, later layers combine them into more abstract ones. That
**representation learning** is what deep learning adds; the price is more data, more compute, and
models that are harder to explain.

## What it is

A **neural network** is a function built from many **neurons** arranged in **layers**. Each neuron
takes a weighted sum of its inputs, adds a **bias**, and passes the result through an **activation
function**. The **weights** and biases are the network's **parameters**; **training** finds values
for them that make the network's outputs match known answers on example data. **Deep learning** is
the use of networks with several hidden layers (layers between input and output).

The earliest version, the **perceptron** (Frank Rosenblatt, 1958), was a single neuron with a step
activation: output 1 if the weighted sum is above a threshold, otherwise 0. It can separate classes
with a straight line, which is why one perceptron cannot learn XOR (output 1 when exactly one input
is 1): no single line separates those points. Adding a hidden layer and a smooth activation solves
it, and the [hands-on lab](#hands-on-lab-teach-a-tiny-network-xor) does exactly that.

## Mental model

A network is an assembly line of graders. The first row each scores the raw input for one pattern;
the next row scores combinations of those scores; the last grader gives the answer. After each batch,
a supervisor compares answers with the truth and sends a note back down the line telling each grader
how much they contributed to the mistake and which way to adjust. That note is backpropagation.

**Where the analogy breaks:** graders understand what they look for; neurons do not. Nobody assigns
a neuron its pattern and most match nothing a person would name, which is why deep networks are hard
to explain. And every weight is adjusted at once from one shared error signal, not independently.

## Key terms

| Term | Meaning on this page |
|---|---|
| Neuron | A unit computing `a = f(w·x + b)`: a weighted sum of inputs plus a bias, through an activation `f` |
| Weight / bias | A learned multiplier on one input / a learned constant added to the sum; together the parameters |
| Activation function | The non-linear function after the sum (sigmoid, tanh, ReLU) that lets layers model curves |
| Loss function | A number measuring how wrong the predictions are on a batch; training minimizes it |
| Gradient | For each parameter, how much the loss changes per small increase of that parameter |
| Backpropagation | Computing every parameter's gradient by applying the chain rule from the loss backwards |
| Learning rate | The step size: how far each update moves the parameters along the negative gradient |
| Mini-batch / epoch | A small subset of examples used for one update / one full pass over the training data |
| Optimizer | The rule that turns gradients into parameter updates (SGD, momentum, Adam) |
| Embedding | A learned vector that represents a discrete item (a word piece, a product) so that similar items are close |
| Attention | A layer that computes, for each position, a weighted average of other positions' values, with weights from learned similarity |

## How it works

### A neuron, layers, and activations

A neuron with two inputs `x1 = 1.0`, `x2 = 0.5`, weights `w1 = 0.6`, `w2 = −0.4`, and bias
`b = 0.1` computes `z = 0.6·1.0 + (−0.4)·0.5 + 0.1 = 0.5`, then its activation: ReLU gives 0.5,
sigmoid gives 0.622. Formula: `z = w·x + b`, `a = f(z)`.

**Why activations at all.** Without a non-linear `f`, a stack of layers collapses: a weighted sum of
weighted sums is just another weighted sum, so a 10-layer network would be no more expressive than
one layer. The activation bends the output so layers can combine into curved decision boundaries.

| Activation | Formula | Output range | z = 2 | z = −2 | Strength | Weakness |
|---|---|---|---|---|---|---|
| Sigmoid | `σ(z) = 1 / (1 + e^(−z))` | 0 to 1 | 0.881 | 0.119 | Reads as a probability; used on binary outputs | Saturates: slope near 0 far from z = 0, and at most 0.25 |
| Tanh | `tanh(z) = (e^z − e^(−z)) / (e^z + e^(−z))` | −1 to 1 | 0.964 | −0.964 | Centred on zero, so the next layer's inputs are balanced | Still saturates at both ends |
| ReLU | `ReLU(z) = max(0, z)` | 0 to ∞ | 2 | 0 | Slope exactly 1 for positive inputs; cheap to compute | "Dead" neurons stuck at 0 if their sum is always negative |

**Why ReLU became the default for hidden layers.** Backpropagation multiplies slopes layer by layer.
A sigmoid's slope is at most 0.25, so ten sigmoid layers can shrink a gradient by up to
`0.25^10 ≈ 0.00000095`: the early layers barely learn. This is the **vanishing gradient** problem.
ReLU's slope is 1 wherever the neuron is active, so the signal survives. Leaky ReLU (a small slope
below zero) and GELU (a smooth near-ReLU curve, common in transformers) avoid dead neurons.
**Softmax** turns scores into probabilities summing to 1, for multi-class outputs and attention.

**Figure 1 — A small network: 2 inputs, one hidden layer of 2 neurons, 1 output.** Every arrow
carries a weight; each hidden and output node adds its bias and applies an activation.

```mermaid
flowchart LR
    X1(["x1"]) -->|"w11"| H1["h1 = f(w11·x1 + w12·x2 + b1)"]
    X1 -->|"w21"| H2["h2 = f(w21·x1 + w22·x2 + b2)"]
    X2(["x2"]) -->|"w12"| H1
    X2 -->|"w22"| H2
    H1 -->|"v1"| Y["ŷ = σ(v1·h1 + v2·h2 + c)"]
    H2 -->|"v2"| Y
```

How to read it: inputs on the left, prediction on the right. This network has 6 weights and 3 biases,
9 parameters in all; it is the exact shape trained in the lab. A "deep" network repeats the middle
column many times, each layer reading the previous layer's outputs.

### Loss functions

The loss turns "how wrong" into one number. For **regression** (a quantity such as days to delivery), **mean squared error** `MSE = average of (ŷ − y)²` punishes large misses heavily;
**mean absolute error** `MAE = average of |ŷ − y|` is gentler on outliers. For **classification**,
**cross-entropy** `L = −ln(p)`, where `p` is the probability the model gave the correct class,
punishes confident mistakes: `p = 0.9` costs `−ln 0.9 = 0.105`, while `p = 0.1` costs
`−ln 0.1 = 2.303`. The loss is a design decision: it encodes what kind of error the business minds
most, and a model optimizes exactly what it is told.

### Forward propagation and backpropagation, one step by hand

**Forward propagation** runs inputs through the layers to a prediction and a loss. **Backpropagation**
then asks, for every parameter, "if I nudged you up slightly, how would the loss change?" It answers
with the chain rule: the effect of a weight on the loss is its effect on its neuron's output, times
that output's effect on the next layer, and so on back from the loss. **Gradient descent** moves each
parameter a small step against its gradient: `w_new = w − learning_rate × gradient`.

The tiniest useful example: one input, one hidden neuron with ReLU, one linear output neuron, and
the loss `L = (ŷ − y)² / 2` (the half makes the derivative tidy). Invented starting values:
`x = 2.0`, target `y = 1.0`, `w1 = 0.5`, `b1 = 0`, `w2 = 0.8`, `b2 = 0`, learning rate `0.1`.

| Step | Calculation | Result |
|---|---|---|
| Forward: hidden sum | `z = w1·x + b1 = 0.5 × 2.0 + 0` | 1.0 |
| Forward: hidden output | `h = ReLU(1.0)` | 1.0 |
| Forward: prediction | `ŷ = w2·h + b2 = 0.8 × 1.0 + 0` | 0.8 |
| Forward: loss | `L = (0.8 − 1.0)² / 2` | 0.02 |
| Backward: loss slope at output | `dL/dŷ = ŷ − y` | −0.2 |
| Backward: output weight and bias | `dL/dw2 = −0.2 × h`, `dL/db2 = −0.2` | −0.2, −0.2 |
| Backward: into the hidden neuron | `dL/dh = −0.2 × w2`, times ReLU slope 1 (because `z > 0`) | −0.16 |
| Backward: hidden weight and bias | `dL/dw1 = −0.16 × x`, `dL/db1 = −0.16` | −0.32, −0.16 |
| Update | `w2 = 0.8 − 0.1 × (−0.2)`, `b2 = 0 − 0.1 × (−0.2)` | 0.82, 0.02 |
| Update | `w1 = 0.5 − 0.1 × (−0.32)`, `b1 = 0 − 0.1 × (−0.16)` | 0.532, 0.016 |
| Forward again | `z = 0.532 × 2 + 0.016 = 1.08`, `ŷ = 0.82 × 1.08 + 0.02` | ŷ = 0.9056 |
| New loss | `(0.9056 − 1.0)² / 2` | about 0.0045 |

Every gradient was negative, so every parameter went up, and the loss fell from 0.02 to about 0.0045
in one step. A real network does the same arithmetic for every parameter at once, so training is
dominated by matrix multiplications, which is why GPUs suit it (see
[Compute options and sizing](../cloud-architecture/compute-options-and-sizing.md)).

**Figure 2 — The training loop.** One iteration per mini-batch; one epoch is enough iterations to
see every training example once.

```mermaid
flowchart TB
    B["Take a mini-batch<br/>of labelled examples"] --> F["Forward pass:<br/>compute predictions"]
    F --> L["Loss: compare<br/>predictions with labels"]
    L --> BP["Backward pass:<br/>gradient for every parameter"]
    BP --> U["Optimizer step:<br/>update weights and biases"]
    U -->|"next mini-batch"| B
    U -.->|"every epoch"| V["Evaluate on validation data:<br/>keep going or stop early"]
```

How to read it: the solid loop runs thousands of times; the dotted branch guards against
**overfitting** (training loss falling while validation loss rises) by **early stopping**.

### Gradient descent and optimizers

- **Stochastic gradient descent (SGD).** Compute the gradient `g` on a mini-batch and step:
  `w = w − lr × g`. Each step is noisy but cheap. The learning rate `lr` matters most: too large and
  the loss jumps around or becomes infinite; too small and training crawls (the lab shows both).
- **Momentum.** Keep a running "velocity" that accumulates past gradients, `v = β·v + g`, and step
  with it, `w = w − lr × v` (`β` such as 0.9 means "remember most of the previous direction"). Like a
  ball rolling downhill, it speeds through consistent slopes and damps zig-zags across a narrow valley.
- **Adam** (Kingma and Ba). Keeps two running averages per parameter: of the gradient (like momentum)
  and of the squared gradient. Each step is the first divided by the square root of the second, with
  a correction for both averages starting at zero, so parameters with large, noisy gradients take
  smaller steps and rarely-updated ones larger steps. It often works with little tuning.
- **Learning-rate schedules** (a short warm-up, then gradual decay) and **regularization** (weight
  decay pulls weights toward zero; dropout randomly switches neurons off in training) complete the
  recipe; regularization reduces overfitting.

### The main architectures

The neuron and the training loop stay the same; what changes is how neurons are wired, which
encodes an assumption about the data.

| Architecture | How it is wired | What it is for | Origin (author, year) |
|---|---|---|---|
| Multilayer perceptron (MLP), feed-forward | Fully connected layers, as in Figure 1 | Small fixed-length inputs; the building block inside larger models | Rumelhart, Hinton, Williams (backprop), 1986 |
| Convolutional network (CNN) | Small shared filters slide over a grid, so a pattern is detected wherever it appears | Images, video frames, spectrograms; any grid where nearby values relate | LeCun and colleagues, late 1980s |
| Recurrent network (RNN) | Processes a sequence one step at a time, passing a hidden state forward | Sequences in order (text, sensor readings); struggles with long ranges because gradients vanish over many steps | 1980s |
| LSTM (long short-term memory) | An RNN cell with gates that decide what to keep, forget, and output | Longer sequences than a plain RNN can handle | Hochreiter and Schmidhuber, 1997 |
| GRU (gated recurrent unit) | A simpler gated cell with fewer gates than an LSTM | Similar uses to LSTM with fewer parameters | Cho and colleagues, 2014 |
| Autoencoder | An encoder squeezes the input to a small code, a decoder rebuilds it; trained to reproduce its input | Compression, denoising, anomaly detection (high rebuild error means unusual) | 1980s |
| GAN (generative adversarial network) | A generator makes fakes, a discriminator tries to tell fake from real; they train against each other | Generating realistic images; training is notoriously unstable | Goodfellow and colleagues, 2014 |
| VAE (variational autoencoder) | An autoencoder whose code is a probability distribution, so new samples can be drawn from it | Generating varied samples and a smooth latent space | Kingma and Welling, 2013 |
| Transformer | Stacked self-attention and feed-forward blocks; every position looks at every other in parallel | Text, code, and increasingly images, audio, and tabular sequences; the basis of today's large language models | Vaswani and colleagues, 2017 |

The transformer displaced recurrent networks for most sequence work because attention processes all
positions of a sequence at once (RNNs must go step by step) and connects distant positions directly.

### Transformers in depth

**Embeddings.** Text is first split into tokens (word pieces; tokenization is covered in D21). Each
token id indexes a row of a learned table, its **embedding**: a vector whose length is a design
choice. Training arranges the table so that tokens used in similar ways end up with similar
vectors, measured with the dot product or cosine similarity from the
[maths page](math-for-machine-learning.md). The same idea embeds products, users, or images.

**Self-attention.** Each token's embedding is multiplied by three learned matrices to produce a
**query** (what am I looking for?), a **key** (what do I contain?), and a **value** (what do I pass
on?). For one token, attention scores its query against every token's key, turns the scores into
weights with softmax, and outputs the weighted sum of the values. Formula, from the original paper:
`Attention(Q, K, V) = softmax(Q·Kᵀ / √d_k) · V`, where `d_k` is the key length. Dividing by `√d_k`
stops large dot products from pushing softmax into a region where its gradients are tiny.

Worked example, invented numbers, for the support-ticket phrase "parcel arrived damaged". Assume the
projections are already applied and keys have length `d_k = 4`, so `√d_k = 2`. We compute the output
for the token "damaged", whose query is `q = [1, 0, 1, 0]`.

| Token | Key `k` | Score `q·k` | Scaled `÷ 2` | `e^scaled` | Softmax weight | Value `v` |
|---|---|---|---|---|---|---|
| parcel | `[1, 0, 1, 0]` | 2 | 1.0 | 2.718 | 2.718 ÷ 5.367 = 0.506 | `[4, 0]` |
| arrived | `[0, 1, 0, 1]` | 0 | 0.0 | 1.000 | 1.000 ÷ 5.367 = 0.186 | `[0, 4]` |
| damaged | `[1, 0, 0, 0]` | 1 | 0.5 | 1.649 | 1.649 ÷ 5.367 = 0.307 | `[2, 2]` |

The weights sum to 1 (5.367 is the sum of the `e^scaled` column). The output is the weighted sum of
values: `0.506 × [4, 0] + 0.186 × [0, 4] + 0.307 × [2, 2] = [2.64, 1.36]`. "Damaged" now carries
mostly information from "parcel" (what was damaged), some of its own, and a little from "arrived".

**Figure 3 — Self-attention as a sequence of steps for one token.** The same steps run for every
token in parallel as matrix multiplications.

```mermaid
flowchart TB
    E["Token embeddings<br/>plus positions"] --> P["Multiply by W_Q, W_K, W_V:<br/>query, key, value per token"]
    P --> S["Scores: this token's query<br/>dot every token's key"]
    S --> SC["Scale: divide<br/>by √d_k"]
    SC --> M["Mask (decoder only):<br/>hide future tokens"]
    M --> SM["Softmax: scores become<br/>weights summing to 1"]
    SM --> W["Weighted sum<br/>of value vectors"]
    W --> O["Output vector<br/>for this token"]
```

How to read it: the worked table above is steps 3 to 6 for "damaged" (no mask was needed). The cost
of the score step grows with the square of the sequence length, because every token is compared
with every other; that is the main reason long inputs are expensive.

**Multi-head attention.** The layer runs several **heads** in parallel, each with its own smaller
`W_Q`, `W_K`, `W_V`, so one head may link a word to its subject and another to its neighbours. The
heads' outputs are concatenated and multiplied by one more learned matrix: similar total work to one
large head, but several kinds of relationship at once.

**Positional encoding.** Attention ignores order: "parcel damaged arrived" would get the same
weights, so position information is added to each embedding. The original transformer added fixed
sine and cosine waves of different frequencies; later designs learn positions or encode relative
distance between tokens.

**Residual connections and layer normalization.** A **residual connection** adds each sub-layer's
output to its input, `output = x + sublayer(x)` (He and colleagues, for very deep image networks),
giving gradients a direct path back through many layers. **Layer normalization** (Ba, Kiros, Hinton)
rescales each token's vector to mean 0 and variance 1, then applies a learned scale and shift, keeping
values stable from layer to layer. The original paper normalized after the residual addition; many
later designs normalize before each sub-layer.

**Figure 4 — One transformer block (encoder style).** A model stacks many identical blocks; the
dotted arrows are the residual connections.

```mermaid
flowchart TB
    IN["Input vectors<br/>(embeddings + positions)"] --> MHA["Multi-head<br/>self-attention"]
    MHA --> AN1["Add and<br/>layer-normalize"]
    IN -.->|"residual"| AN1
    AN1 --> FFN["Feed-forward network<br/>(same MLP at each position)"]
    FFN --> AN2["Add and<br/>layer-normalize"]
    AN1 -.->|"residual"| AN2
    AN2 --> OUT["Output vectors<br/>to the next block"]
```

How to read it: attention mixes information between positions; the feed-forward network then
transforms each position independently. In a Mixture of Experts model, the feed-forward box is the
part that is replaced by several experts and a router.

**Encoder-decoder, encoder-only, and decoder-only.** The original transformer was an
**encoder-decoder** for translation: the encoder reads the whole source sentence with attention in
both directions, and the decoder generates the target one token at a time, attending to its own
earlier tokens (masked) and to the encoder's output (cross-attention). **Encoder-only** models keep
just the encoder and produce a vector per token or per text, which suits classification and
embeddings. **Decoder-only** models keep just the masked decoder and are trained to predict the next
token; generating text, code, or answers is repeated next-token prediction. Large language models are
decoder-only; their training and use are covered in D21.

**Mixture of Experts (MoE), concept level.** In a dense model every parameter takes part in every
token's computation. An MoE layer holds several expert sub-networks (usually feed-forward networks)
and a small **router** (gating network) that picks a few experts per token. Shazeer and colleagues
introduced the sparsely-gated MoE layer (between recurrent layers in that paper); it was later
adopted inside transformers. Capacity (total parameters) grows faster than compute per token. The
costs are architectural: all experts must sit in memory, an uneven router leaves some experts idle
while others overflow, and experts spread over accelerators add network traffic (serving is D24).

## Worked example: AtlasMart's ETA model is trees, not a deep network

**Context.** AtlasMart's delivery ETA model (assumption, shared across the Phase 6 pages) predicts
each in-transit shipment's delivery date from carrier (12 carriers), origin and destination region,
service level, day of week, and scan history. It trains weekly on 12 months of delivered shipments,
`60,000 × 365 ≈ 21.9 million` rows, scores all ~300,000 in-transit shipments nightly, and re-scores
on each scan event (5.6/s average, 70/s peak). The Tracking API reads the stored ETA and never calls
the model. The team is 3 data scientists and 2 ML engineers, and there are no GPUs in production.
The [ML lifecycle](ml-lifecycle.md) page builds this model; this section justifies its family.

| Question | What it shows for ETA | Points to |
|---|---|---|
| What does the input look like? | A row of about a dozen columns: categories (carrier, region, service level), small integers (day of week, scans so far), durations. No pixels, no free text | Trees: they split on columns directly, handle mixed scales and categories, and need no normalization |
| Where is the signal? | In thresholds and interactions a person can name ("carrier 7 on Fridays to the north region adds a day") | Trees model such irregular, step-like rules naturally; a study of 45 tabular datasets found tree ensembles stayed ahead of deep models on medium-sized tabular data |
| Is there enough data for deep learning? | 21.9 million rows is plenty for either family, but the information per row is a few columns, and some carrier-lane combinations are thin | Volume does not favour deep learning here; its advantage comes from learning features from raw, high-dimensional input |
| Must predictions be explained? | Support agents must answer "why does my ETA say Thursday?" and carrier managers want to know which lanes drift | Trees: per-prediction feature contributions are commonly available; a deep network needs approximate attribution methods that are costlier and harder to validate |
| What does serving cost? | 70 scores/s at peak and 300,000 nightly, on the existing CPU Kubernetes nodes | Trees: a score is a short walk of comparisons down each tree, cheap on CPU |
| Who maintains it? | 5 people, no GPUs, a weekly retrain | Trees: fewer hyperparameters, faster retrains, no accelerator platform to run |

**Serving arithmetic (illustrative assumption, not a measurement).** Suppose one ETA prediction costs
2 ms of CPU. At the 70/s peak that is `70 × 0.002 = 0.14` vCPU; the nightly batch is
`300,000 × 0.002 = 600` vCPU-seconds `≈ 0.17` vCPU-hours `= 0.17` CU at the illustrative rate. Even
ten times that fits one small pod. A deep network would need to win clearly on error against the
same baseline (the carrier's promised date) before its training, explanation, and platform costs
were worth paying, and the team would A/B test it as a challenger (see [MLOps](mlops.md)).

**Where deep learning does enter AtlasMart.**

1. **Product embeddings for recommendations.** The 50,000 active products have photos and text
   descriptions. A pretrained image or text encoder (a CNN or transformer) turns each into an
   embedding, so "visually similar" and "described alike" become nearest-neighbour lookups,
   computed offline when products change; the online path (46/s average, 185/s peak) only looks them
   up. Fine-tuning the encoder on co-purchase data is the one optional GPU training job. The
   [recommendation engine exercise](../system-design-exercises/recommendation-engine.md) designs this.
2. **Support-ticket text.** Classifying incoming tickets ("where is my parcel", "damaged", "refund",
   "wrong item") and routing them, or matching a ticket to similar resolved ones, is a text problem
   with no useful hand-made features: an encoder-only transformer, or embeddings plus a simple
   classifier, fits. Tickets contain names and addresses, so text is redacted before it reaches
   training tables and stays in the EU region (constraint C-4); error rates are compared across the
   languages customers write in, because misrouting one language's tickets delays those customers.
3. **A later ETA experiment.** If the tree model plateaus, an embedding of the scan-event sequence
   (from a small recurrent or transformer encoder) could be added as extra columns to the trees. The
   trees stay the decision-maker; the deep model becomes a feature producer.

## Real-world architecture example

Most business systems use deep learning this way rather than replacing every model with a network:
a pretrained deep model, adapted to the company's data, runs **offline** to turn images, text, or
event sequences into embeddings or labels stored in the lakehouse or a feature store, and cheaper
models and lookups consume them online. The variations that matter are batch versus per-request
embedding, whether the pretrained model's licence and region allow the use, and who owns retraining
when the encoder changes (every consumer of its embeddings must be re-indexed or retrained with it).

| Concern | Vendor-neutral building block | Examples verified for this page |
|---|---|---|
| Deep learning training framework | Tensor library with automatic differentiation | PyTorch, TensorFlow (with Keras), JAX |
| Portable model format and CPU inference | An interchange format and runtime independent of the training framework | ONNX and ONNX Runtime |
| Gradient-boosted trees | Tree ensemble library with CPU training and inference | XGBoost, LightGBM |

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Gradient-boosted trees over a deep network | Tabular data, explanations required, CPU serving, small team | Input is raw images, audio, or free text |
| Deep network | Unstructured, high-dimensional input; large labelled or pretrainable data; features cannot be named | A tree model meets the target; the team cannot run training infrastructure |
| Pretrained model, fine-tuned | Little labelled data; a suitable pretrained model exists with an acceptable licence | The domain is far from anything pretrained; licence or residency forbids it |
| Embeddings feeding a simple model | Several consumers need the same representation; online path must be cheap | One end-to-end model is clearly better and only one consumer exists |
| LSTM or GRU for sequences | Short streaming sequences processed step by step on small devices | Long-range dependencies or parallel training matter; prefer a transformer |
| Transformer | Text, long sequences, transfer from pretrained models | Inputs are very long and compute is tight (cost grows with length squared) |
| Encoder-only versus decoder-only | Encoder: classification, embeddings, search. Decoder: generating text | Using a large generator to do a small classifier's job |
| Adam versus SGD with momentum | Adam: fast, low-tuning default. SGD with momentum: well-understood baseline with careful tuning | Comparing optimizers without fixing seeds and schedules |
| Mixture of Experts | Capacity must grow without proportional compute per token | Memory or the network between accelerators is the bottleneck; the team is new to serving models |

## Failure modes and anti-patterns

- **Vanishing or exploding gradients, dead ReLUs.** Early layers stop learning, the loss becomes
  "NaN", or many neurons output 0 for every input. Detect: per-layer gradient norms and activation
  statistics. Prevent: ReLU-family activations, residual connections, normalization, sensible
  initialization, gradient clipping, a smaller learning rate.
- **Stuck in a poor solution.** Loss flattens well above zero. Detect: compare runs with different
  random seeds (the lab shows one). Prevent: several seeds, momentum or Adam, a schedule.
- **Overfitting.** Training loss keeps falling while validation loss rises. Detect: plot both.
  Prevent: more data, early stopping, weight decay, dropout, a smaller model.
- **Preprocessing skew.** A tokenizer, image resize, or normalization differs between training and
  serving, and accuracy drops silently. Detect: replay logged production inputs through the training
  pipeline. Prevent: package preprocessing with the model and version them together (see
  [training/serving skew in case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md)).
- **Deep learning by default.** A network replaces a tree model with no measured gain and adds GPU
  cost, slower retrains, and unexplainable decisions. Prevent: a baseline and a challenger test.
- **Unreproducible training.** Nobody can tell a real improvement from run-to-run noise. Prevent:
  fixed seeds, versioned data and code, several runs per comparison.
- **Mixed embedding versions.** The encoder is retrained but stored embeddings are not recomputed.
  Prevent: version embeddings with the model that produced them.

## Security considerations

- **Training data is an attack surface.** Poisoned examples (fake reviews or tickets) can teach a
  wrong behaviour; track provenance and validate what enters training sets.
- **Models can leak training data.** A ticket model may reveal fragments of personal data or whether
  a record was in its training set. Redact before training, restrict who can query the model, and give
  model files the data's sensitivity.
- **Pretrained models are third-party code and data.** Check source, licence, and checksums; some
  serialization formats execute code when loaded, so prefer weights-only formats and load untrusted
  files only in a sandbox.
- **Adversarial inputs.** Small, deliberate changes to an image or text can flip a prediction; keep
  high-impact decisions behind business rules and human review (AI threats in depth: D25).
- **Residency.** Under C-4, ticket text, its embeddings, and training jobs (rented GPUs included)
  stay in the EU region.

## Performance, reliability, and cost

- **Performance:** training cost grows with parameters × training examples × epochs; inference cost
  grows with parameters per prediction and, for transformers, with the square of sequence length in
  attention. Batch offline work (product embeddings) wherever freshness allows.
- **Reliability:** deep models fail quietly: a bad input still gets a confident output. Monitor input
  and prediction distributions, keep the previous version for rollback, and a simple fallback.
- **Cost:** GPUs are the large, often scarce line item; keep them for training and batch embedding
  and serve on CPU when volume allows (quantization and distillation: D21, D24). Cost units follow
  [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md).

## Hands-on lab: teach a tiny network XOR

This lab trains the network in Figure 1 on XOR with backpropagation, using only the Python standard
library (tested with Python 3.14.7).

1. Save the script below as `xor_net.py`. It fixes the random seed so your run matches the output.
2. Read the four commented steps: parameters, forward pass, backward pass, update.
3. Run `python3 xor_net.py` and compare with the output below.
4. Change `SEED = 7` to `SEED = 9` and run again. Then try `LR = 5.0` and `LR = 0.05` with seed 7.
5. Stretch: replace the hidden sigmoid with ReLU (slope 1 for positive sums, 0 otherwise) and compare.

```python
import math
import random

SEED = 7
random.seed(SEED)

DATA = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]
LR = 0.5
STEPS = 4000

def sigmoid(z):
    return 1.0 / (1.0 + math.exp(-z))

# Step 1: parameters. w_h[j][i] joins input i to hidden neuron j.
w_h = [[random.uniform(-1, 1) for _ in range(2)] for _ in range(2)]
b_h = [0.0, 0.0]
w_o = [random.uniform(-1, 1) for _ in range(2)]
b_o = 0.0

def forward(x):
    # Step 2: forward pass. Two hidden sigmoids, one output sigmoid.
    h = [sigmoid(w_h[j][0] * x[0] + w_h[j][1] * x[1] + b_h[j]) for j in range(2)]
    p = sigmoid(w_o[0] * h[0] + w_o[1] * h[1] + b_o)
    return h, p

def loss_of(p, y):
    # Binary cross-entropy for one example.
    eps = 1e-12
    return -(y * math.log(p + eps) + (1 - y) * math.log(1 - p + eps))

for step in range(STEPS + 1):
    total = 0.0
    g_wh, g_bh, g_wo, g_bo = [[0.0, 0.0], [0.0, 0.0]], [0.0, 0.0], [0.0, 0.0], 0.0
    for x, y in DATA:
        h, p = forward(x)
        total += loss_of(p, y)
        # Step 3: backward pass (chain rule), output layer first.
        d_out = p - y  # sigmoid + cross-entropy simplifies to this
        for j in range(2):
            g_wo[j] += d_out * h[j]
            d_hid = d_out * w_o[j] * h[j] * (1 - h[j])
            g_wh[j][0] += d_hid * x[0]
            g_wh[j][1] += d_hid * x[1]
            g_bh[j] += d_hid
        g_bo += d_out
    # Step 4: gradient descent update with the average gradient.
    n = len(DATA)
    for j in range(2):
        w_o[j] -= LR * g_wo[j] / n
        w_h[j][0] -= LR * g_wh[j][0] / n
        w_h[j][1] -= LR * g_wh[j][1] / n
        b_h[j] -= LR * g_bh[j] / n
    b_o -= LR * g_bo / n
    if step % 500 == 0:
        print(f"step {step:5d}  mean loss {total / n:.4f}")

# Step 5: predictions after training.
for x, y in DATA:
    _, p = forward(x)
    print(f"input {x}  target {y}  predicted {p:.3f}  class {int(p >= 0.5)}")
```

Output of step 3 (seed 7), as run for this page:

```text
step     0  mean loss 0.6946
step   500  mean loss 0.6922
step  1000  mean loss 0.5399
step  1500  mean loss 0.1081
step  2000  mean loss 0.0319
step  2500  mean loss 0.0179
step  3000  mean loss 0.0123
step  3500  mean loss 0.0094
step  4000  mean loss 0.0075
input (0, 0)  target 0  predicted 0.006  class 0
input (0, 1)  target 1  predicted 0.993  class 1
input (1, 0)  target 1  predicted 0.993  class 1
input (1, 1)  target 0  predicted 0.010  class 0
```

Step 4, as run: with `SEED = 9` the code ends at mean loss 0.3505, predicting 0.499 for `(1, 0)` and
0.502 for `(1, 1)`, so two answers are wrong. With seed 7, `LR = 5.0` ends at 0.0005 and `LR = 0.05`
is still at 0.6928, every prediction near 0.5.

??? question "Hint: why does the loss sit near 0.69 for 500 steps, and why does seed 9 fail?"
    A loss of 0.693 is `ln 2`, the cross-entropy of answering 0.5 for everything: the network starts
    on a nearly flat region where the gradients are tiny, then finds a direction and drops quickly.
    Seed 9 starts elsewhere and settles into a poor solution; nothing in the code is wrong. A small
    learning rate never leaves the flat start in 4,000 steps; a large one works on this tiny problem
    but overshoots on harder ones. Hence several seeds, tuned rates, and momentum or Adam.

## Knowledge check

1. Why does a network with no activation functions, however many layers it has, behave like a
   single layer?
2. In the one-step backpropagation table, why did every parameter increase?
3. What does Adam keep per parameter that plain SGD does not, and what is the effect?
4. In self-attention, what are the three vectors computed for each token, and what does softmax do
   to the scores?
5. Give two reasons AtlasMart's ETA model is gradient-boosted trees rather than a deep network, and
   one AtlasMart problem where a deep model is the right tool.

??? success "Answers"
    1. Each layer computes a weighted sum, and a weighted sum of weighted sums is still one weighted
       sum, so the layers collapse to a single linear function. The activation adds the bend.
    2. Every gradient was negative (the prediction 0.8 was below the target 1.0 and all inputs and
       weights were positive), and the update subtracts learning rate × gradient.
    3. A running average of the gradient and of the squared gradient. Each step is scaled per
       parameter, so large noisy gradients take smaller steps and rarely-updated parameters larger
       ones, which usually needs less learning-rate tuning.
    4. A query, a key, and a value. Softmax turns the scaled query-key scores into positive weights
       that sum to 1, which then weight the values.
    5. Any two of: tabular input with a dozen named columns, explanations for support and carrier
       managers, cheap CPU serving at 70/s peak, a small team with no GPUs. Deep models fit product
       image and text embeddings, or support-ticket text classification.

## Architecture discussion questions

1. A data scientist proposes a transformer over each shipment's scan sequence instead of the ETA
   trees. What evidence, baseline, and test would you require, and what changes if it wins?
2. Product embeddings come from a pretrained encoder that is updated twice a year. Who owns
   re-computing the 50,000 product embeddings and re-indexing the recommendation service, and how do
   you avoid comparing vectors from two encoder versions?
3. The support-ticket classifier performs worse on tickets in one language. Is that a data, model, or
   process problem, and what would you measure and change before going live?

## Summary

A neuron is a weighted sum plus a bias through a non-linear activation; layers of them, trained by
backpropagation and gradient descent against a chosen loss, learn features and decisions together.
ReLU and residual connections keep gradients alive in deep stacks; momentum and Adam make the steps
smarter. CNNs suit grids, RNNs, LSTMs, and GRUs ordered sequences, autoencoders and VAEs compressed
representations, GANs generation, and transformers almost any sequence, built from embeddings,
multi-head self-attention, positional encoding, residual connections, and layer normalization,
optionally with Mixture of Experts. For AtlasMart's tabular ETA problem, trees win on fit,
explainability, and CPU cost; deep learning enters where the input is images and text.

## Related topics

- **Before:** [AI, ML, and learning paradigms](ai-ml-and-learning-paradigms.md);
  [Math for machine learning](math-for-machine-learning.md);
  [Classical machine learning](classical-machine-learning.md)
- **Alongside:** [ML lifecycle](ml-lifecycle.md) — the ETA model end to end; [MLOps](mlops.md) —
  challenger tests and drift; [ML infrastructure](ml-infrastructure.md) — training and serving;
  [Recommendation engine exercise](../system-design-exercises/recommendation-engine.md) — product
  embeddings; [Compute options and sizing](../cloud-architecture/compute-options-and-sizing.md) —
  GPUs; [Case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md) — a
  tree model in a real-time path, feature stores, and training/serving skew.
- **Next:** [LLM fundamentals, tokenization, and next-token generation](../generative-ai-and-llms/index.md);
  [embeddings in retrieval and vector search](../rag-and-vector-search/index.md);
  [GPU serving, quantization, and MoE serving](../ai-infrastructure-and-llmops/index.md);
  [AI security and evaluation](../ai-security-and-governance/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| [Vaswani et al., "Attention Is All You Need" (2017)](https://arxiv.org/abs/1706.03762) | Primary paper (transformer, scaled dot-product and multi-head attention, sinusoidal positional encoding) | 2026-11-29 |
| [Kingma and Ba, "Adam: A Method for Stochastic Optimization" (2014)](https://arxiv.org/abs/1412.6980) | Primary paper (Adam optimizer, moment estimates, bias correction) | 2026-11-29 |
| [Shazeer et al., "Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer" (2017)](https://arxiv.org/abs/1701.06538) | Primary paper (sparsely-gated MoE, gating network) | 2026-11-29 |
| [He et al., "Deep Residual Learning for Image Recognition" (2015)](https://arxiv.org/abs/1512.03385) | Primary paper (residual connections) | 2026-11-29 |
| [Ba, Kiros, Hinton, "Layer Normalization" (2016)](https://arxiv.org/abs/1607.06450) | Primary paper (layer normalization) | 2026-11-29 |
| [Grinsztajn, Oyallon, Varoquaux, "Why do tree-based models still outperform deep learning on tabular data?" (2022)](https://arxiv.org/abs/2207.08815) | Research paper (tree ensembles versus deep models on 45 tabular datasets) | 2026-11-29 |
| [Google Machine Learning Crash Course: Neural networks](https://developers.google.com/machine-learning/crash-course/neural-networks) | Course (neurons, activations, backpropagation) | 2026-11-29 |
| Goodfellow, Bengio, Courville, *Deep Learning* (MIT Press, 2016), chapters 6 (feed-forward networks), 8 (optimization), 9 (CNNs), 10 (RNNs, LSTM), 14 (autoencoders) | Book | 2026-11-29 |

## Review notes

- Canonical page for D20-T01. Depth: activations, losses, backpropagation (hand-computed step),
  SGD, momentum, Adam, self-attention (worked table), multi-head attention, positional encoding,
  residual connections, layer normalization, encoder-decoder versus decoder-only, and trees versus
  deep learning. Defined only (a table row or paragraph each): CNNs, RNNs, LSTM, GRU, autoencoders,
  GANs, VAEs, and Mixture of Experts (concept level, no routing or load-balancing detail).
- Origins in the architecture table and the perceptron (Rosenblatt 1958) are cited by author and year
  without URLs to stay within the reference budget; a reviewer may add primary links.
- The Grinsztajn et al. claim is restricted to what the abstract states (medium-sized tabular data,
  45 datasets); AtlasMart's 21.9 million rows are larger than that study's regime, which is why the
  worked example rests on input shape, explainability, and serving cost rather than on that paper.
- Example numbers are invented and were recomputed in Python; the lab output is a real run (Python
  3.14.7, seed 7; seed 9 reproduces the stuck run). Pre-norm placement and GELU in later transformers
  are stated as common practice without a citation.
- New AtlasMart number: an illustrative 2 ms of CPU per ETA prediction (0.14 vCPU at peak, about
  0.17 CU per nightly batch), labelled as an assumption. Product names in the equivalence table were
  checked on the owners' sites on 2026-11-29.
