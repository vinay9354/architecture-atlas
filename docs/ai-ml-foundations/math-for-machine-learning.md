---
title: Math for machine learning
description: "The mathematics behind ML from first principles: vectors and matrices, statistics, cosine similarity and Euclidean distance, gradients, gradient descent, and loss functions."
domain: "AI and machine learning foundations"
level: Beginner
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-11-29
coverage_ids:
  - D19-T03
prerequisites:
  - AI, ML, and learning paradigms
tags:
  - ai-ml-foundations
  - linear-algebra
  - statistics
  - gradient-descent
  - level-1-understand
  - level-2-apply
---

# Math for machine learning

> Machine learning runs on a small toolkit: lists of numbers (vectors), averages and spreads
> (statistics), a way to say how wrong a prediction is (a loss), and a way to make it less wrong step
> by step (gradient descent). An architect does not derive these, but must read them well enough to
> know when a metric, a similarity score, or a training run is misleading.

!!! abstract "Page facts"
    **Level:** Beginner (each concept is explained with intuition, a tiny worked example, then the
    formula; no math background assumed) · **Status:** Draft · **Time:** 60-75 minutes ·
    **Last verified:** 2026-11-29

## Learning objectives

After this page you should be able to:

- Describe vectors, matrices, and tensors by their shape, and compute a dot product by hand.
- Compute mean, median, variance, and standard deviation, and explain covariance and correlation.
- Choose between cosine similarity and Euclidean distance, and say when each misleads.
- Explain derivatives, gradients, gradient descent, and the learning rate in plain language.
- Compute MAE, MSE, RMSE, and cross-entropy, and explain why one extreme value separates the median
  and MAE from the mean and RMSE.

## Prerequisites

- [AI, ML, and learning paradigms](ai-ml-and-learning-paradigms.md) — what a model, a feature, a
  label, and training are, and the AtlasMart ETA use case used throughout this page.

Only arithmetic is assumed. Notation: `·` and `×` multiply, `Σ` means "add up over all items", `√` is
square root, `|x|` is the absolute value (or a vector's length), and `ln` is the natural logarithm.

## The problem this solves

Model reports and ML dashboards are written in mathematics. Without it, an architect cannot tell
whether "RMSE improved by 20%" matters to customers, why a similarity search returns odd neighbours,
or why a training run produced nonsense overnight. The concepts are few, and each is ordinary
arithmetic once the notation is unpacked; AtlasMart's delivery-date (ETA) model is the example.

## What it is

| Area | What it gives you | Where it appears |
|---|---|---|
| Linear algebra | A way to represent data and models as arrays of numbers and combine them | Features, embeddings, neural network layers, GPUs |
| Probability and statistics | A way to describe uncertainty, typical values, and spread | Evaluation, monitoring, drift detection, sampling |
| Similarity and distance | A way to say how alike two items are | Recommendations, search, clustering, nearest neighbours |
| Calculus (derivatives) | A way to say which direction reduces error | Every model trained by gradient descent |
| Optimization and loss | A definition of "wrong" and a procedure to minimize it | Training; choosing what the model is rewarded for |

## Mental model

Think of a model as a **mixing desk** with one slider per input. Each slider (a weight) says how much
that input matters; the output is the inputs multiplied by their slider settings and added up (a dot
product). The **loss** is a meter showing how far the output is from the right answer across many
examples. **Gradient descent** is an engineer who nudges each slider a little in whichever direction
makes the meter drop, again and again, until it stops dropping.

**Where the analogy breaks:** real models have far more sliders than anyone can watch, and the meter
reads past data: driving it to zero can mean memorizing yesterday's recording rather than learning to
mix new ones (overfitting, on [Classical machine learning](classical-machine-learning.md)).

## Key terms

| Term | Meaning on this page |
|---|---|
| Scalar / vector / matrix / tensor | A single number / an ordered list of numbers / a table (rows and columns) / an array with any number of dimensions |
| Dot product | Multiply two equal-length vectors element by element and add the results |
| Norm (length) | The length of a vector: the square root of its dot product with itself |
| Mean / median | The arithmetic average / the middle value when sorted |
| Variance / standard deviation | The average squared distance from the mean / its square root, in the original units |
| Covariance / correlation | Whether two quantities move together / the same, rescaled to lie between −1 and 1 |
| Percentile | The value below which that percentage of observations fall (as in the glossary) |
| Cosine similarity | How closely two vectors point in the same direction, ignoring their lengths |
| Euclidean distance | The straight-line distance between two points |
| Derivative / gradient | The slope of a function at a point / the list of slopes, one per parameter |
| Learning rate | The size of each gradient descent step |
| Loss function | A formula that scores how wrong predictions are; training minimizes it |
| MAE / MSE / RMSE | Mean absolute error / mean squared error / its square root |
| Cross-entropy (log loss) | A loss for predicted probabilities that punishes confident wrong answers heavily |

## How it works

### Vectors, matrices, and tensors

**Intuition.** A model reads numbers, not "carrier B, 200 km, one scan". One shipment as a fixed list
of numbers is a **vector**; many shipments stacked as rows form a **matrix**; more dimensions (each
shipment's last 10 scans, 4 numbers per scan) give a **tensor**.

**Worked example.** One shipment as a vector of three features: distance in hundreds of km, scans so
far, and a weekend-handoff flag: `x = [2, 1, 0]`. Three shipments stacked as a matrix of shape (3, 3):

```text
X = [ [2, 1, 0],
      [5, 3, 1],
      [1, 0, 1] ]
```

A batch of 32 shipments, each with its 10 most recent scans, each scan described by 4 numbers, is a
tensor of shape (32, 10, 4): 32 × 10 × 4 = 1,280 numbers.

**Formula.** A vector of n numbers is written `x = [x1, x2, ..., xn]`; a matrix with m rows and n
columns has shape (m, n); a tensor's shape lists one size per dimension.

**Figure 1 — From scalar to tensor.** Each step adds one dimension; the AtlasMart example is in each box.

```mermaid
flowchart TB
    S["Scalar, shape ()<br/>25: one ETA in hours"] --> V["Vector, shape (3,)<br/>[2, 1, 0]: one shipment"]
    V --> M["Matrix, shape (3, 3)<br/>3 shipments × 3 features"]
    M --> T["Tensor, shape (32, 10, 4)<br/>32 shipments × 10 scans<br/>× 4 values per scan"]
```

How to read it: ML libraries call all of these tensors or arrays; the shape is what matters, and most
"shape mismatch" errors are one box passed where the next was expected.

### The dot product

**Intuition.** A linear model weights each feature and adds them up: "multiply pairwise and add" is
the dot product, the most common operation in ML.

**Worked example.** Weights `w = [6, −1, 12]` (6 hours per 100 km, one hour less per scan already
made, 12 hours for a weekend handoff) and a base of `b = 14` hours. For `x = [2, 1, 0]`:
`w·x = 6×2 + (−1)×1 + 12×0 = 12 − 1 + 0 = 11`, so the prediction is `11 + 14 = 25` hours. Doing the same
for every row of `X` (a matrix-vector product) gives `[11, 39, 18] + 14 = [25, 53, 32]` hours: row two
is `30 − 3 + 12 = 39`, row three `6 + 0 + 12 = 18`.

**Formula.** `a·b = a1×b1 + a2×b2 + ... + an×bn`. Geometrically, `a·b = |a| × |b| × cos(θ)`, where
`|a| = √(a·a)` is the length of `a` and θ is the angle between the vectors. The length of `[3, 4]`
is `√(9 + 16) = 5`. Matrix multiplication is many dot products, which is why GPUs, built to do
many multiply-adds in parallel, suit neural networks
(see [Compute options and sizing](../cloud-architecture/compute-options-and-sizing.md)).

### Probability and distributions

**Intuition.** Probability is a number from 0 (never) to 1 (always) for how often something happens;
a **conditional probability** first narrows the population (late *given* a Friday handoff).

**Worked example (invented week).** Carrier X carried 1,000 parcels and 80 were late: `P(late) =
80 / 1,000 = 0.08`. Of 200 Friday handoffs, 40 were late: `P(late | Friday) = 40 / 200 = 0.20`. The
condition multiplies the risk by 2.5, which is exactly the kind of pattern a model learns.

**Formula.** `P(A) = (cases where A happens) / (all cases)`; `P(A | B) = P(A and B) / P(B)`.

A **distribution** describes how likely each value is; four shapes cover most cases:

| Distribution | Shape | Example |
|---|---|---|
| Normal (Gaussian) | Symmetric bell around the mean | Small measurement noise |
| Right-skewed (long-tailed) | Most values small, a few very large | Delivery delays, request latencies, order values |
| Bernoulli | Two outcomes with probability p and 1 − p | Late or on time for one parcel |
| Poisson | Counts of independent events in an interval | Scan events arriving per minute |

### Mean, median, variance, and standard deviation

**Intuition.** The **mean** is the balance point; the **median** is the middle value, which an extreme
value cannot drag. **Variance** and **standard deviation** say how spread out values are.

**Worked example.** Transit times for 8 invented parcels, in days: `2, 4, 4, 4, 5, 5, 7, 9`.

1. Mean: `(2 + 4 + 4 + 4 + 5 + 5 + 7 + 9) / 8 = 40 / 8 = 5`.
2. Median: the middle of 8 sorted values is the average of the 4th and 5th: `(4 + 5) / 2 = 4.5`.
3. Squared distances from the mean: `9, 1, 1, 1, 0, 0, 4, 16`, which sum to 32.
4. Population variance: `32 / 8 = 4`; standard deviation: `√4 = 2` days.
5. Sample variance (when the 8 parcels are a sample of a larger population): `32 / 7 ≈ 4.571`;
   standard deviation `≈ 2.138` days.

**Formula.** `mean = Σx / n`. `variance = Σ(x − mean)² / n` for a whole population, or divided by
`n − 1` for a sample (the correction compensates for measuring spread around a sample's own mean).
`standard deviation = √variance`. Python's `statistics` module offers both (`pstdev` and `stdev`);
check which one a tool uses before comparing numbers.

### Covariance and correlation

**Intuition.** Do two quantities rise and fall together? **Covariance** says yes (positive), opposite
(negative), or no pattern (near zero), but its size depends on units. **Correlation** rescales it to
between −1 and 1.

**Worked example.** Three shipments: distance `x = [1, 2, 3]` (hundreds of km), transit time
`y = [20, 26, 35]` hours. Means: 2 and 27. Deviations: x `[−1, 0, 1]`, y `[−7, −1, 8]`. Products:
`7, 0, 8`, sum 15. Population covariance `15 / 3 = 5`. Standard deviations: x `√(2/3) ≈ 0.816`,
y `√(114/3) = √38 ≈ 6.164`. Correlation `5 / (0.816 × 6.164) ≈ 0.993`: almost a straight line.

**Formula.** `cov(x, y) = Σ(xi − mean_x)(yi − mean_y) / n`;
`correlation r = cov(x, y) / (sd_x × sd_y)`.

Two cautions. Correlation measures only **straight-line** association (a U-shape can give `r` near 0),
and it is not causation: ice cream sales and late parcels may both rise in a heatwave week.

### Similarity and distance: cosine versus Euclidean

**Intuition.** **Euclidean distance** is the ruler distance between two points. **Cosine
similarity** ignores how long the vectors are and asks only whether they point the same way: 1 means
the same direction, 0 unrelated (at right angles), −1 opposite.

**Worked example.** Purchases per category `[kitchen, garden, toys]` for three invented customers:
`light = [1, 2, 0]`, `heavy = [10, 20, 0]`, `other = [0, 2, 5]`.

| Pair | Dot product | Lengths | Cosine | Euclidean |
|---|---|---|---|---|
| light, heavy | `1×10 + 2×20 + 0 = 50` | `√5 ≈ 2.236`, `√500 ≈ 22.36` | `50 / 50 = 1.000` | `√(81 + 324) ≈ 20.12` |
| light, other | `0 + 4 + 0 = 4` | `√5 ≈ 2.236`, `√29 ≈ 5.385` | `4 / 12.04 ≈ 0.332` | `√(1 + 0 + 25) ≈ 5.10` |

Cosine says `light` and `heavy` have identical taste; Euclidean says `light` is far closer to `other`.
Both are right about different questions: cosine answers "same kind of shopper?", Euclidean "same
amount of shopping?".

**Formula.** `cosine(a, b) = a·b / (|a| × |b|)`; `euclidean(a, b) = √Σ(ai − bi)²`.

**When each misleads:**

- **Cosine hides magnitude.** A one-off buyer and a loyal customer look identical. It is also
  undefined for an all-zero vector (a new customer), which code must handle.
- **Euclidean is dominated by large-scale features.** Shipments `[distance_km, exception_scans]`:
  A `[500, 0]`, B `[510, 3]`, C `[800, 0]`. A to B is `√(100 + 9) ≈ 10.4`, A to C is 300: the 3
  exception scans barely register. **Standardize** each feature first: `z = (x − mean) / sd`.
- **Both weaken in high dimensions**, where distances between random points become similar; learned
  embeddings (D20-T01, D22) are designed to keep useful structure.
- **For vectors of length 1** the two rank alike, since `|a − b|² = 2 − 2 × cos(a, b)`, and cosine
  equals the dot product, which is why vector search often normalizes once and uses the dot product.

**Figure 2 — Choosing a similarity measure.** Answer the questions in order.

```mermaid
flowchart TB
    Q1{"Do features use<br/>different units or scales?"}
    Q1 -->|"yes"| STD["Standardize each feature<br/>z = (x − mean) / sd"]
    Q1 -->|"no"| Q2
    STD --> Q2{"Does magnitude carry meaning<br/>(how much, not just what kind)?"}
    Q2 -->|"yes"| EUC["Euclidean distance"]
    Q2 -->|"no, direction only"| COS["Cosine similarity"]
    COS --> Q3{"Vectors already<br/>normalized to length 1?"}
    Q3 -->|"yes"| DOT["Use the dot product:<br/>same ranking, cheaper"]
```

How to read it: standardization comes first because both measures are distorted by mismatched
scales. The last box is the practical shortcut used by embedding search.

### Derivatives and gradients

**Intuition.** A **derivative** is a slope: if I nudge the input a little, how much does the output
change, and in which direction? A **gradient** is the same idea for a function of many inputs: one
slope per input, collected into a vector that points uphill. Walking against it goes downhill.

**Worked example.** Take `f(w) = (w − 3)²`, a bowl with its bottom at `w = 3`. At `w = 5`, nudge both
ways by 0.001: `f(5.001) = 2.001² = 4.004001` and `f(4.999) = 1.999² = 3.996001`. Slope ≈
`(4.004001 − 3.996001) / 0.002 = 0.008 / 0.002 = 4`. Positive slope: the bottom is to the left.

**Formula.** The derivative of `(w − 3)²` is `2 × (w − 3)`, which gives `2 × 2 = 4` at `w = 5`. For
mean squared error of a line `prediction = w·x + b` over n examples, with error `ei = prediction_i −
y_i`, the gradient has two parts: `dMSE/dw = (2/n) × Σ ei × xi` and `dMSE/db = (2/n) × Σ ei`.

### Gradient descent and optimization

**Intuition.** Stand on a hillside in fog, feel the slope underfoot, take a step downhill, repeat.
The step size is the **learning rate**: too small and you crawl; too large and you overshoot the valley
and climb the other side, further each time.

**Worked example.** Minimize `f(w) = (w − 3)²` from `w = 5` with learning rate `η = 0.1`:

| Step | w | Slope `2(w − 3)` | New w = `w − 0.1 × slope` |
|---|---|---|---|
| 1 | 5 | `2 × 2 = 4` | 4.6 |
| 2 | 4.6 | `2 × 1.6 = 3.2` | 4.28 |
| 3 | 4.28 | `2 × 1.28 = 2.56` | 4.024 |

With `η = 1.1` instead, the first step jumps to `5 − 1.1 × 4 = 0.6` (2.4 below the bottom), the next to
`0.6 + 1.1 × 4.8 = 5.88` (2.88 above): each step overshoots by 1.2 times more, so it **diverges**.

**Formula.** `w_new = w − η × gradient`, applied to every parameter at once, repeated until the loss
stops falling (the model has **converged**).

**Figure 3 — The loss curve for `f(w) = (w − 3)²`.** Gradient descent from `w = 5` visits 4.6, 4.28,
and 4.024 on its way to the bottom at 3.

```mermaid
xychart-beta
    title "Loss f(w) = (w - 3)^2"
    x-axis "w" ["0", "1", "2", "3", "4", "5", "6"]
    y-axis "Loss" 0 --> 9
    line [9, 4, 1, 0, 1, 4, 9]
```

How to read it: the slope is steep far from the bottom and flat near it, so fixed-size learning rates
take big steps early and small ones late. Real loss surfaces have millions of dimensions and can have
flat regions and several valleys (local minima); this one is a single smooth bowl (convex).

**Figure 4 — The training loop.** Every model trained by gradient descent repeats these steps.

```mermaid
flowchart TB
    I["Initialize parameters<br/>(w = 0, b = 0)"] --> P["Predict for a batch<br/>of examples"]
    P --> L["Compute the loss<br/>(for example MSE)"]
    L --> G["Compute the gradient:<br/>slope per parameter"]
    G --> U["Update: w = w − η × gradient"]
    U --> C{"Loss still<br/>falling?"}
    C -->|"yes"| P
    C -->|"no"| S["Stop: converged"]
```

How to read it: **batch** gradient descent uses all examples per step; **stochastic** and
**mini-batch** use one or a few, for noisier but cheaper steps. One pass over the data is an **epoch**.
Gradient-boosted trees (the ETA family) also use the loss's gradient to fit each new tree.

### Loss functions: MAE, MSE, and cross-entropy

**Intuition.** A loss turns many prediction errors into one number to minimize, and its shape decides
what the model cares about. **MAE** treats every hour of error the same. **MSE** squares errors, so one
large miss counts far more than several small ones. **Cross-entropy** scores predicted probabilities.

**Worked example (regression).** Errors of `2, −1, 0, 3` hours: MAE `= (2 + 1 + 0 + 3) / 4 = 1.5`;
MSE `= (4 + 1 + 0 + 9) / 4 = 3.5`; RMSE `= √3.5 ≈ 1.87` hours.

**Worked example (classification).** For a parcel that *was* late, a predicted lateness probability
`p` costs `−ln(p)`: predicting `p = 0.9` costs `0.105`, `p = 0.6`
costs `0.511`, and a confident wrong `p = 0.1` costs `2.303`, over 20 times the first.

**Formula.** With errors `ei` over n examples: `MAE = Σ|ei| / n`; `MSE = Σei² / n`; `RMSE = √MSE`.
Binary cross-entropy for true label `y` (1 late, 0 on time) and predicted probability `p`:
`loss = −[y × ln(p) + (1 − y) × ln(1 − p)]`, averaged over examples. A useful fact: the single constant
that minimizes MSE is the **mean** of the values, and the one that minimizes MAE is the **median**.
The **Huber loss** behaves like MSE for small errors and like MAE for large ones, a compromise.

## Worked example: AtlasMart ETA errors on ten shipments

**Context.** AtlasMart's ETA model (Phase 6 assumption: gradient-boosted trees predicting each
in-transit shipment's delivery time) is checked against ten delivered shipments, an invented sample.
Error = actual minus predicted delivery time in hours, so positive means later than predicted.
Shipment 10 was caught in a depot backlog and arrived two days late.

| Shipment | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Error (hours) | −3 | 2 | −1 | 4 | 0 | 1 | −2 | 3 | 2 | 48 |
| Absolute error | 3 | 2 | 1 | 4 | 0 | 1 | 2 | 3 | 2 | 48 |
| Squared error | 9 | 4 | 1 | 16 | 0 | 1 | 4 | 9 | 4 | 2,304 |

**Step 1 — Mean and median error (bias).** Sum of errors: `−3 + 2 − 1 + 4 + 0 + 1 − 2 + 3 + 2 + 48 =
54`, so the mean error is `54 / 10 = 5.4` hours. Sorted: `−3, −2, −1, 0, 1, 2, 2, 3, 4, 48`; the
median is the average of the 5th and 6th values, `(1 + 2) / 2 = 1.5` hours.

**Step 2 — Standard deviation.** Deviations from the mean 5.4: `−8.4, −3.4, −6.4, −1.4, −5.4, −4.4,
−7.4, −2.4, −3.4, 42.6`. Squared: `70.56, 11.56, 40.96, 1.96, 29.16, 19.36, 54.76, 5.76, 11.56,
1,814.76`, summing to `2,060.4`. Population variance `206.04`, standard deviation `≈ 14.35` hours
(sample standard deviation, dividing by 9, `≈ 15.13`).

**Step 3 — MAE.** Sum of absolute errors 66, so `MAE = 6.6` hours. The median absolute error is 2.

**Step 4 — RMSE.** Sum of squared errors 2,352, so `MSE = 235.2` and `RMSE = √235.2 ≈ 15.34` hours.
Check: `MSE = variance + mean² = 206.04 + 5.4² = 206.04 + 29.16 = 235.2`.

**Step 5 — Remove shipment 10 and compare.**

| Measure | All 10 | Without shipment 10 (9) | What it says |
|---|---|---|---|
| Mean error | 5.4 h | 0.7 h | One parcel makes the model look biased by 5 hours |
| Median error | 1.5 h | 1.0 h | Typical bias barely moves |
| Standard deviation (population) | 14.35 h | 2.21 h | Spread is dominated by one value |
| MAE | 6.6 h | 2.0 h | Moves, but less than RMSE |
| Median absolute error | 2 h | 2 h | The typical customer's experience is unchanged |
| RMSE | 15.34 h | 2.31 h | Over 6 times larger because of one parcel |

**What the two stories are.** The median (1.5 h) and median absolute error (2 h) say the model is
good for the typical customer: nine of ten parcels arrived within 4 hours of the prediction. The mean
(5.4 h) and RMSE (15.3 h) say the model is biased late and erratic. Both are true: the first describes
the usual case, the second is driven by the tail. Squaring makes the 48-hour miss contribute 2,304 of
the 2,352 squared-error total, 98%.

**What AtlasMart does with this.**

1. **Report several numbers, never one.** The ETA dashboard shows MAE, median absolute error, the
   share within a 4-hour window (assumption), and mean signed error per carrier.
2. **Investigate the tail.** A 48-hour miss is a depot backlog the scans could not reveal; the
   carrier-delay alert on [AI, ML, and learning paradigms](ai-ml-and-learning-paradigms.md) catches it.
3. **Choose the training loss deliberately.** The constant correction minimizing MSE is the mean,
   5.4 h (MSE 206.04, MAE 8.52); minimizing MAE gives the median, 1.5 h (MSE 221.25, MAE 6.4). MSE
   training shifts every ETA later to hedge rare backlogs; MAE (or Huber) keeps typical predictions
   sharp and leaves the tail to the "likely window".
4. **Compare with the baseline the same way**: the carrier's promise gets the same table.

## Real-world architecture example

These ideas appear in four places in any ML-backed system. **Evaluation:** model reports must say which
statistic they use, for the same reason latency SLOs use percentiles. **Similarity search:** a
recommender stores products as embedding vectors and finds neighbours by cosine similarity or dot
product (the [recommendation engine exercise](../system-design-exercises/recommendation-engine.md);
vector search is D22). **Monitoring:** drift detection compares a feature's serving distribution with
its training distribution using means, standard deviations, and percentiles ([MLOps](mlops.md)).
**Infrastructure:** training is mostly matrix multiplication and gradient steps, so its cost scales
with rows × epochs ([ML infrastructure](ml-infrastructure.md)). Standardization statistics are part of
the model: compute them on training data only, version them with the model, and apply the same values
in serving, or the model suffers training/serving skew
([case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md)).

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Median and percentiles for reporting | Data is long-tailed (delays, latencies, order values) | You need totals, such as total hours of lateness for a cost model |
| MAE as metric or loss | Every hour of error costs about the same; outliers are not to be chased | Large misses are disproportionately costly |
| MSE or RMSE | Large errors are much worse than small ones | One bad parcel would set the whole model's behaviour |
| Cross-entropy | The model outputs probabilities that will be thresholded or ranked | The target is a quantity, not a class |
| Cosine similarity | Direction (kind) matters, not amount; text and embedding vectors | Magnitude is meaningful; zero vectors are common |
| Euclidean distance | Absolute differences matter and features are standardized | Features are on very different scales, or dimensions are very many |
| Mini-batch gradient descent | Data is large; each step must be cheap | Data is tiny; full batches are cheap and stable |

## Failure modes and anti-patterns

- **Mean on long-tailed data.** "Average delay 5.4 hours" while most parcels are within 2. Detect:
  mean far from median. Prevent: report median and percentiles alongside.
- **One parcel sets RMSE.** A model change looks worse because of one backlog. Detect: compare RMSE
  with and without the top 1% of errors. Prevent: pair RMSE with MAE and inspect the tail.
- **Unscaled or leaky standardization.** Kilometres swamp counts, or scaling statistics include the
  test set. Prevent: standardize with training-set statistics only, stored with the model.
- **Divergent training.** Loss grows to infinity or NaN (not a number). Prevent: lower the learning
  rate; check for unscaled inputs.
- **Correlation read as causation.** Prevent: ask what else changes with it; test with experiments.
- **Mixing population and sample formulas.** Two tools disagree. Prevent: state `n` or `n − 1`.

## Security considerations

- **Robust statistics resist poisoning.** If an attacker or a faulty carrier feed turned shipment 10's
  48 hours into 10,000, the mean error would become `(54 − 48 + 10,000) / 10 = 1,000.6` hours while the
  median stayed 1.5. Use medians and clipped values where inputs come from outside parties.
- **Validate numeric inputs.** A single NaN or infinite value from a feed makes the mean, the
  gradient, and every later parameter NaN. Reject non-finite values at ingestion.
- **Small-group statistics can reveal individuals** (a mean over three customers in a postcode).
  Suppress groups below a minimum size ([Data security and privacy](../security-architecture/data-security-and-privacy.md)).
- **Embeddings can encode personal information.** Treat customer embeddings as personal data (D25).

## Performance, reliability, and cost

- **Dot products scale linearly.** Comparing one vector with n others of d dimensions costs n × d
  multiply-adds. For illustration, if each of 50,000 products had a 64-dimensional embedding
  (illustrative, not a design decision), one brute-force search is 50,000 × 64 = 3.2 million
  multiply-adds, and 185 searches/s at peak is about 592 million per second, which is why
  recommenders usually precompute or index neighbours instead of scanning per request.
- **Gradient descent cost is rows × passes.** One full pass over the ETA training set reads 21.9
  million rows; with mini-batches of 1,000 rows (assumption) that is 21,900 update steps per epoch.
- **Reliability and cost:** a diverged run must never ship, so gate releases on evaluation against the
  baseline ([MLOps](mlops.md)). Exact medians need sorting; streaming monitors use approximate
  percentiles, which is fine when stated.

## Hands-on lab: dot products, similarity, and gradient descent from scratch

Local, about 20 minutes, Python 3.10 or later, standard library only. The script computes the
similarity table, fits `transit_hours = w × distance + b` by gradient descent on five invented
shipments, and recomputes the worked example's statistics.

```python
"""Dot product, cosine similarity, Euclidean distance, and gradient descent from scratch.

Standard library only. All data is invented for the example.
"""
import math
import statistics as st
import sys

LEARNING_RATE = float(sys.argv[1]) if len(sys.argv) > 1 else 0.05
STEPS = int(sys.argv[2]) if len(sys.argv) > 2 else 200


def dot(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


def norm(a):
    return math.sqrt(dot(a, a))


def cosine(a, b):
    return dot(a, b) / (norm(a) * norm(b))


def euclidean(a, b):
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b, strict=True)))


# Part 1: two customers' purchases per category [kitchen, garden, toys].
light = [1, 2, 0]
heavy = [10, 20, 0]
other = [0, 2, 5]
print(f"dot(light, heavy)      = {dot(light, heavy)}")
print(f"cosine(light, heavy)   = {cosine(light, heavy):.3f}   euclidean = {euclidean(light, heavy):.2f}")
print(f"cosine(light, other)   = {cosine(light, other):.3f}   euclidean = {euclidean(light, other):.2f}")

# Part 2: fit transit_hours = w * distance + b, distance in hundreds of km.
xs = [1, 2, 3, 4, 5]
ys = [20, 26, 31, 38, 44]
w, b = 0.0, 0.0
n = len(xs)
for step in range(STEPS + 1):
    errors = [(w * x + b) - y for x, y in zip(xs, ys)]
    mse = sum(e * e for e in errors) / n
    if step in (0, 1, 2, 3, 10, 50, 100, STEPS):
        print(f"step {step:4}  w = {w:7.3f}  b = {b:7.3f}  MSE = {mse:10.3f}")
    grad_w = 2 / n * sum(e * x for e, x in zip(errors, xs))   # dMSE/dw
    grad_b = 2 / n * sum(errors)                               # dMSE/db
    w -= LEARNING_RATE * grad_w
    b -= LEARNING_RATE * grad_b
print(f"prediction for 600 km: {w * 6 + b:.1f} hours")

# Part 3: the worked example's ETA errors in hours (actual minus predicted).
errs = [-3, 2, -1, 4, 0, 1, -2, 3, 2, 48]
mae = st.mean(abs(e) for e in errs)
rmse = math.sqrt(st.mean(e * e for e in errs))
print(f"mean {st.mean(errs):.1f}  median {st.median(errs):.1f}  population sd {st.pstdev(errs):.2f}  "
      f"MAE {mae:.1f}  RMSE {rmse:.2f}")
```

1. Save it as `ml_math.py` and run `python3 ml_math.py`. Output from Python 3.14.7:

    ```text
    dot(light, heavy)      = 50
    cosine(light, heavy)   = 1.000   euclidean = 20.12
    cosine(light, other)   = 0.332   euclidean = 5.10
    step    0  w =   0.000  b =   0.000  MSE =   1083.400
    step    1  w =  10.740  b =   3.180  MSE =     58.055
    step    2  w =   8.712  b =   2.820  MSE =     22.958
    step    3  w =   9.023  b =   3.104  MSE =     21.082
    step   10  w =   8.633  b =   4.294  MSE =     16.608
    step   50  w =   7.331  b =   8.994  MSE =      4.365
    step  100  w =   6.568  b =  11.751  MSE =      0.924
    step  200  w =   6.103  b =  13.427  MSE =      0.185
    prediction for 600 km: 50.0 hours
    mean 5.4  median 1.5  population sd 14.35  MAE 6.6  RMSE 15.34
    ```

2. Check step 1 by hand: at `w = b = 0` the errors are `−20, −26, −31, −38, −44`, so `grad_b =
   (2/5) × (−159) = −63.6`, `grad_w = (2/5) × (−537) = −214.8`, giving `w = 10.74`, `b = 3.18`.
3. Run `python3 ml_math.py 0.1 20`. The learning rate doubles and training diverges:

    ```text
    step    1  w =  21.480  b =   6.360  MSE =   2000.421
    step    2  w =  -8.112  b =  -1.440  MSE =   3713.453
    step   20  w = -4673.427  b = -1288.427  MSE = 279125249.854
    ```

4. Run `python3 ml_math.py 0.05 2000`. The fit settles at `w = 6.000`, `b = 13.800`, `MSE = 0.160`,
   the exact least-squares line for these points.
5. Delete the `48` from `errs` and rerun: the last line becomes `mean 0.7  median 1.0  population sd
   2.21  MAE 2.0  RMSE 2.31`, matching Step 5 of the worked example.
6. Stretch: change the target 31 to 67 (a backlog parcel, 36 hours late) and refit with MSE; then
   replace `e` with its sign (`math.copysign(1, e)`) in both gradients to fit MAE, and compare.

??? question "Hint: why does the MAE fit in step 6 ignore the outlier?"
    The MSE gradient grows with each error, so the 36-hour miss drags the line up for every
    shipment: with `0.05 2000` the fit becomes `w = 6.000`, `b = 21.000`. The MAE gradient uses only
    the sign, so that point pushes no harder than any other: with `0.01 5000` the fit is about
    `w = 6.00`, `b = 14.00`, near the clean line, as the median ignores an extreme value. MAE needs a
    smaller learning rate because its gradient does not shrink near the minimum. Caveat: an outlier at
    the end of the distance range (a leverage point) can pull even the MAE line.

## Knowledge check

1. Compute the dot product of `[2, 0, 1]` and `[3, 4, 5]`, and the length of `[6, 8]`.
2. Two customers have cosine similarity 1.0 but Euclidean distance 20. What does that say, and which
   measure finds "shoppers with similar taste"?
3. After a retrain an ETA model's RMSE rose from 6 to 9 hours while its MAE fell. Explain, and say
   what you would look at next.
4. Distance and transit time correlate at 0.99 in a sample. Name two things this does not tell you.
5. Training loss goes 1,083, 2,000, 3,713, 6,912. What is wrong and what is the first fix?

??? success "Answers"
    1. `2×3 + 0×4 + 1×5 = 11`; length `√(36 + 64) = 10`.
    2. They buy the same mix of categories in very different amounts. For taste, cosine (direction);
       Euclidean would group customers by volume instead.
    3. Typical errors got smaller but a few got much larger, since squaring amplifies big misses. Look
       at the largest errors: a carrier, region, or new pattern the retrained model handles badly.
    4. That distance causes transit time (both might follow from something else, such as route type),
       and any non-linear pattern, such as a jump in time beyond a depot's range.
    5. Training is diverging: each step overshoots further. Lower the learning rate, and check that
       inputs are on sensible scales.

## Architecture discussion questions

1. Customer service wants one "ETA accuracy" number weekly. Which would you give them, which would
   the ML team track, and how would you keep the two from being confused?
2. On sale days the share of backlog parcels rises. Argue for training the ETA model with MAE, MSE, or
   Huber loss, and how the "likely time window" should change on those days.
3. Where should feature standardization statistics live (training code, model artifact, feature
   store), and what goes wrong in each placement?

## Summary

Data and models are arrays of numbers (vectors, matrices, tensors) described by their shapes, and the
dot product is the core operation. The mean is pulled by extremes and the median is not; standard
deviation measures spread; correlation measures straight-line co-movement, not causation. Cosine
similarity compares direction and Euclidean distance compares position: standardize first and know
which question you are asking. Gradients give the downhill direction and gradient descent walks it,
with a learning rate neither too small nor too large. MSE and RMSE punish large misses, MAE treats all
errors alike, and cross-entropy punishes confident wrong probabilities. In AtlasMart's ETA errors one
late parcel moves the mean and RMSE far more than the median and MAE, so report several measures and
choose the training loss deliberately.

## Related topics

- **Before:** [AI, ML, and learning paradigms](ai-ml-and-learning-paradigms.md)
- **Alongside:** [Classical machine learning](classical-machine-learning.md) — evaluation, overfitting,
  and the algorithms these formulas train; [Neural networks and deep learning](neural-networks-and-deep-learning.md)
  — backpropagation, which computes gradients through many layers; [MLOps](mlops.md) — drift
  monitoring with distribution statistics; [ML infrastructure](ml-infrastructure.md);
  [Capacity estimation](../performance-and-scalability/capacity-estimation.md) — percentiles and load
  arithmetic.
- **Next:** [embeddings and vector search](../rag-and-vector-search/index.md);
  [AI evaluation metrics](../ai-security-and-governance/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| Ian Goodfellow, Yoshua Bengio, and Aaron Courville, [*Deep Learning*](https://www.deeplearningbook.org/), MIT Press, 2016, chapters 2-4 | Book, authors' online edition (linear algebra, probability, numerical optimization) | 2026-11-29 |
| [Linear regression: Gradient descent](https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent) — Google Machine Learning Crash Course | Official course (gradient descent, convergence) | 2026-11-29 |
| [Linear regression: Loss](https://developers.google.com/machine-learning/crash-course/linear-regression/loss) — Google Machine Learning Crash Course | Official course (MAE, MSE, RMSE, sensitivity to outliers) | 2026-11-29 |
| [Logistic regression: Loss and regularization](https://developers.google.com/machine-learning/crash-course/logistic-regression/loss-regularization) — Google Machine Learning Crash Course | Official course (log loss) | 2026-11-29 |
| [statistics — Mathematical statistics functions](https://docs.python.org/3/library/statistics.html) — Python documentation | Official documentation (mean, median, `pstdev` versus `stdev`) | 2026-11-29 |
| [Measures of Location](https://www.itl.nist.gov/div898/handbook/eda/section3/eda351.htm) — NIST/SEMATECH e-Handbook of Statistical Methods | Government reference (mean, median, skewed data) | 2026-11-29 |
| [Measures of Scale](https://www.itl.nist.gov/div898/handbook/eda/section3/eda356.htm) — NIST/SEMATECH e-Handbook of Statistical Methods | Government reference (variance, standard deviation, robustness) | 2026-11-29 |
| [Pairwise metrics, Affinities and Kernels](https://scikit-learn.org/stable/modules/metrics.html) — scikit-learn user guide | Official documentation (cosine similarity as a normalized dot product) | 2026-11-29 |

## Review notes

- Canonical page for D19-T03. Every inventory item has intuition, a worked number, and a formula. In
  depth: vectors and the dot product; mean, median, variance, and standard deviation; cosine versus
  Euclidean; gradients and gradient descent; MAE, MSE, RMSE, and cross-entropy. Defined with one small
  example each: tensors, probability, distributions (a table row each), covariance and correlation,
  and optimization in general (convexity and local minima named only). Calculus is limited to slopes.
- `|a − b|² = 2 − 2 cos(a, b)` for unit vectors and "the mean minimizes MSE, the median minimizes
  MAE" are standard results, shown numerically, not proved.
- Lab output is from Python 3.14.7, pasted verbatim (trimmed in step 3); step 5 and the hint's numbers
  were produced by running the stated edits. All datasets are invented.
- New AtlasMart assumptions: the ten-shipment error sample; a 4-hour "within window" dashboard
  measure; mini-batches of 1,000 rows (21,900 steps per epoch); a 64-dimensional embedding used only
  to illustrate search arithmetic, not a design decision for the recommendation exercise.
