---
title: Classical machine learning
description: "Regression, classification, clustering, trees and gradient boosting, features, splits, overfitting, tuning, interpretability, and how to evaluate a model against a baseline."
domain: "AI and machine learning foundations"
level: Intermediate
status: Draft
estimated_time: "75-90 minutes"
last_verified: 2026-11-29
coverage_ids:
  - D19-T02
prerequisites:
  - AI, ML, and learning paradigms
  - Math for machine learning
tags:
  - ai-ml-foundations
  - classical-machine-learning
  - model-evaluation
  - feature-engineering
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Classical machine learning

> Classical machine learning fits a function to rows of past examples so it can predict a number or
> a category for new rows. The algorithm is rarely the hard part: framing the target, keeping the
> future out of the features, splitting data the way production will see it, and proving the model
> beats a simple baseline on a metric the business cares about decide whether a project succeeds.

!!! abstract "Page facts"
    **Level:** Intermediate (problem types, model families, and metrics are Level 1-2; splits, leakage,
    segment-level evaluation, and the offline-to-online path are Level 3) · **Status:** Draft ·
    **Time:** 75-90 minutes · **Last verified:** 2026-11-29

## Learning objectives

After this page you should be able to:

- Frame a business question as a problem type and pick a first model family; explain trees,
  random forests, and gradient boosting, and why boosted trees lead on tabular data.
- Engineer, select, and normalize features, and spot target leakage before it reaches a report.
- Split data into training, validation, and test sets (by time when predicting the future), and use
  cross-validation, tuning, and the bias-variance picture without fooling yourself.
- Evaluate a model against a baseline with metrics that match the business cost: MAE and RMSE, the
  confusion matrix, precision and recall, PR-AUC for imbalanced data, calibration, and online tests.

## Prerequisites

- [AI, ML, and learning paradigms](ai-ml-and-learning-paradigms.md) — supervised and unsupervised
  learning, labels, and what "training" means.
- [Math for machine learning](math-for-machine-learning.md) — mean, variance, distance, loss
  functions, and gradient descent, used here without re-deriving.

## The problem this solves

Many decisions rest on an estimate, traditionally a hand-written rule ("the carrier promises two
days, so say two days"). Rules ignore most of the signal: the same carrier is slower into some
regions, on Mondays, and after a missed scan. Classical machine learning learns those combinations
from examples, but a model is always confident: without disciplined evaluation a team can ship one
worse than the rule it replaced, or one that scored brilliantly only because it was shown the answer.

## What it is

**Machine learning** (ML) here means **supervised learning** on **tabular** data plus a few
unsupervised techniques. Each **example** (row) has **features** (inputs such as carrier) and, when
supervised, a **label** or **target** (the answer, such as actual delivery hours). **Training** searches for parameters that make predictions close to the labels on a
**training set**; **inference** (scoring) applies the trained model to new rows. "Classical" means
linear models, trees and their ensembles, nearest neighbours, support vector machines, Naive Bayes,
and clustering: they train on CPUs, need far less data than neural networks (see
[Neural networks and deep learning](neural-networks-and-deep-learning.md)), and remain the strongest
default for tabular business data.

| Problem type | Output | AtlasMart-style example |
|---|---|---|
| Regression | A number | Hours until a parcel is delivered |
| Classification | A category, usually with a probability | Will this parcel miss its promised date? |
| Clustering | Groups of similar rows, no labels | Delivery regions that behave alike |
| Anomaly detection | A flag or score for unusual rows | A carrier depot whose scans suddenly stop |
| Recommendation | A ranked list of items per user | "Customers also bought" |
| Time-series forecasting | Future values of a sequence | Parcels per day next week |

## Mental model

A model is an apprentice estimator given a ledger of past jobs: it learns which details matter and by
how much, then estimates new jobs. You judge it by hiding some finished jobs and comparing its
estimates with what happened and with what the old rule of thumb would have said.

**Where the analogy breaks:** a human notices when the world changes and can say "I don't know"; a
model extrapolates silently. It also learns from every column it is given, including columns filled
in after the job finished, which no apprentice would mistake for a clue. Guarding against that is the
evaluator's job.

## Key terms

| Term | Meaning on this page |
|---|---|
| Feature / label | An input column / the value to be predicted, known for historical rows |
| Baseline (model) | The simplest credible predictor (a business rule, the mean, last week's value) a model must beat; not the performance-testing baseline in the glossary |
| Target leakage | A feature carrying information unavailable at prediction time, usually recorded after the outcome |
| Training / validation / test set | Data to fit parameters / to choose models and settings / to estimate final performance once |
| Overfitting / underfitting | Learning noise so new data scores worse / being too simple for the real pattern |
| Hyperparameter | A setting chosen before training (tree depth, learning rate, k), not learned from data |
| Cross-validation | Repeating training and validation over several splits and averaging the scores |
| Calibration | Whether predicted probabilities match observed frequencies |
| Training/serving skew | A model receiving different feature values in production than in training (glossary term) |
| Point-in-time join | Attaching to each training row the feature values as of its timestamp (glossary term) |

## How it works

### Model families and how to choose one

**Figure 1 — Choosing a problem type and a first model family.** Start from what the model must
output; for tabular rows begin with a linear baseline, then try gradient-boosted trees.

```mermaid
flowchart LR
    Q{"What must the<br/>model output?"} -->|"a number"| R["Regression"]
    Q -->|"a category"| C["Classification"]
    Q -->|"groups, no labels"| K["Clustering<br/>(k-means)"]
    Q -->|"rare, unusual rows"| A["Anomaly detection"]
    Q -->|"ranked items per user"| RS["Recommendation"]
    Q -->|"future of a series"| TS["Forecasting"]
    R --> D{"What is<br/>the data?"}
    C --> D
    D -->|"tabular rows"| T["Linear or logistic baseline,<br/>then gradient-boosted trees"]
    D -->|"images, text, audio"| N["Neural networks<br/>(deep learning page)"]
```

How to read it: the first branch is the business question, not the algorithm. Only regression and
classification continue to the data-type branch; the other problem types are described below.

| Family | How it predicts | Strengths | Weaknesses |
|---|---|---|---|
| Linear regression | `y = w1·x1 + w2·x2 + ... + b`, weights fitted to minimize squared error | Fast, explainable, a good baseline | Misses interactions and curves unless engineered |
| Logistic regression | A linear score `z` squashed to a probability by `σ(z) = 1 / (1 + e^(−z))` | Explainable, often reasonably calibrated | Same linearity limits |
| Decision tree | A sequence of yes/no questions ending in a leaf value | Readable, handles mixed types | A single deep tree overfits badly |
| Random forest | Average of many trees, each on a bootstrap sample with random feature subsets | Robust, little tuning | Larger and slower to score than one tree |
| Gradient-boosted trees | Trees added one at a time, each correcting the errors of the sum so far | Usually the most accurate on tabular data | More hyperparameters; overfits if over-trained |
| k-nearest neighbours (KNN) | Average or vote of the k most similar training rows | No training step, intuitive | Slow at scale, needs scaled features, weak in many dimensions |
| Support vector machine (SVM) | The boundary with the widest margin between classes, optionally in a transformed space (kernel) | Strong on small, clean, high-dimensional data | Scales poorly to millions of rows |
| Naive Bayes | Bayes' rule, assuming features are independent given the class | Very fast, little data needed, good for text | Independence assumption gives poorly calibrated probabilities |

### Decision trees, random forests, and gradient boosting

A **decision tree** splits rows on the question that makes the resulting groups purest. For
classification, purity is often measured by **Gini impurity**, the chance that two rows drawn at
random from a node have different labels. A node with 6 on-time and 4 late parcels has
`Gini = 1 − (0.6² + 0.4²) = 1 − 0.52 = 0.48`; a node of only on-time parcels has 0. The tree keeps the
split with the lowest weighted impurity in its children (for regression, the lowest variance). Left
alone it memorizes the training set; depth limits and a minimum leaf size stop it. A **random
forest** averages trees trained on bootstrap samples (rows drawn with replacement) with random feature
subsets per split, so their mistakes partly cancel.

**Gradient boosting** builds trees in sequence: start with a crude guess, then train small trees on
what is still wrong. Predict the mean, say 40 hours; a parcel that took 50 hours has a **residual** of
`50 − 40 = 10`; a shallow tree trained on residuals predicts, say, 8 for it; add only a fraction, the
**learning rate** (0.1): `40 + 0.1 × 8 = 40.8`; recompute residuals and repeat for hundreds of trees.
As a formula, `F_m(x) = F_(m−1)(x) + η · h_m(x)`, where `h_m` is the new tree and `η` the learning
rate. For squared error the residual is the negative gradient of the loss, hence the name. Two widely
used libraries: **XGBoost** documents its objective as a training loss plus a regularization term on
tree complexity, which guards against overfitting (Chen and Guestrin, 2016); **LightGBM** documents
histogram-based split finding (continuous values bucketed into bins to cut training time and memory)
and leaf-wise tree growth (Ke et al., 2017). scikit-learn has its own histogram-based boosting
estimators. All run on CPUs, which is why AtlasMart's ETA model needs no GPU.

### Clustering, anomaly detection, and recommendations

**Clustering** groups rows without labels. **k-means** assigns each row to the nearest of `k`
centres, moves each centre to the mean of its rows, and repeats until assignments settle. You choose
`k`, features need comparable scales, and nothing guarantees the groups mean anything to the business.
DBSCAN (density-based) finds irregular shapes and leaves outliers unassigned.

**Anomaly detection** flags rows unlike the rest. The simplest form is a **z-score**,
`z = (x − mean) / std`: with a depot mean of 400 scans per hour and standard deviation 50, an hour with
150 scans has `z = (150 − 400) / 50 = −5`. Isolation forests and one-class SVMs score many features at
once. Labels are scarce, so evaluation uses known incidents and the alerts a human can review per day.

**Recommendations** rank items per user. **Collaborative filtering** uses many users' behaviour
("people who bought A also bought B") and needs no item understanding, but cannot recommend a new
item nobody has bought (cold start). **Content-based** methods use item attributes and the user's
history, so they handle new items but recommend more of the same. Production systems combine both;
the [recommendation engine exercise](../system-design-exercises/recommendation-engine.md) goes deeper.

### Time series: trend, seasonality, and leakage

A **time series** (parcels per day) has a **trend** (long-run direction), **seasonality** (a
repeating pattern of fixed period, such as quiet Sundays or a pre-holiday peak), and noise. Tree
models capture these through features such as day of week and **lag features** (the value 7 days
ago). Leakage is easiest here: a centred 7-day average includes
three future days, and a "carrier on-time rate" computed over the whole year includes the months you
test on. Every feature for a row predicted at time `t` must be computable from data before `t`.
Evaluation follows a **rolling forecasting origin**: train before a cut-off, test after it, move the
cut-off forward, repeat (time series cross-validation in Hyndman and Athanasopoulos).

### Features: engineering, selection, extraction, and normalization

| Activity | What it means | Example |
|---|---|---|
| Feature engineering | Creating informative columns from raw data with domain knowledge | `hours_since_last_scan`, destination public holiday |
| Encoding | Turning categories into numbers | One column per carrier (one-hot), or the carrier's mean delay computed on training folds only |
| Feature selection | Keeping the useful subset | Drop a feature whose permutation importance is near zero |
| Feature extraction | Deriving fewer new features that summarize many | Principal component analysis (PCA) over 40 correlated depot statistics |
| Normalization (scaling) | Putting numeric features on comparable ranges | Needed for KNN, SVM, k-means, regularized linear models; not for trees |

For distances from 50 to 1,250 km (mean 500, standard deviation 300), an 800 km parcel becomes
`(800 − 50) / (1,250 − 50) = 0.625` with **min-max scaling** and `(800 − 500) / 300 = 1.0` with
**standardization**. Compute such statistics **on the training set only**, or the test period leaks
into training, and run the same feature code in training and serving to avoid training/serving skew
([case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md)).

### Datasets and splits

The **training set** fits parameters. The **validation set** compares models and settings; you look
at it often, so it slowly becomes "seen". The **test set** estimates final performance once; reusing
it makes the estimate optimistic. A **random split** suits independent rows from a stable world. When
the model predicts the future, split **by time**, or next Tuesday's disruption lands in both training
and test; split **by entity** when one customer's rows could land on both sides.

**Figure 2 — A time-based split for AtlasMart's 12 months of delivered shipments.**

```mermaid
flowchart TB
    TR["Training<br/>months 1-10<br/>about 18.3M rows,<br/>delivered before cut-off T1"] --> VA["Validation<br/>month 11<br/>about 1.8M rows"]
    VA --> TE["Test<br/>month 12<br/>about 1.8M rows,<br/>used once"]
    TE --> PR["Production<br/>shipments from<br/>next week onward"]
```

How to read it: arrows mean "is earlier than". Training holds only shipments **delivered** before
cut-off T1, because on a real training day parcels in transit have no label yet. The test month is
the closest offline imitation of next week.

### Overfitting, underfitting, and bias-variance

**Underfitting** is a model too simple for the pattern: it scores badly on training and validation
alike. **Overfitting** is a model so flexible it learns noise: training error keeps falling while
validation error rises. **Bias** is error from wrong assumptions (a line cannot bend); **variance** is
sensitivity to the particular training sample (a deep tree trained on another month looks very
different). For squared error, `expected error = bias² + variance + irreducible noise`; flexibility
lowers bias and raises variance, and nothing removes the noise (a flat tyre is not predictable).

**Figure 3 — Error versus model complexity (illustrative, not data).** First line training, second
validation error.

```mermaid
xychart-beta
    title "Error versus model complexity (illustrative shape)"
    x-axis "Model complexity (for example tree depth)" [1, 2, 3, 4, 5, 6, 7, 8]
    y-axis "Error" 0 --> 10
    line [9.0, 6.5, 4.8, 3.6, 2.8, 2.1, 1.5, 1.0]
    line [9.4, 7.2, 5.8, 5.2, 5.3, 5.9, 6.8, 8.0]
```

How to read it: on the left both errors are high (underfitting). Training error falls forever;
validation error bottoms out and climbs (overfitting). Choose the validation minimum. Remedies for
overfitting: more data, shallower trees, regularization, or **early stopping** (stop adding boosting
rounds when validation error stops improving).

### Cross-validation and hyperparameter tuning

**k-fold cross-validation** divides training data into `k` folds (say 5), trains on four, scores the
fifth, rotates, and averages, giving a steadier estimate and the spread between folds. For
time-ordered data use forward-chaining folds (train on earlier periods, validate on the next);
scikit-learn's `TimeSeriesSplit` implements this. **Hyperparameter tuning** searches settings such as
depth and learning rate. **Grid search** tries every combination: 3 learning rates × 4 depths = 12
settings × 5 folds = 60 training runs. **Random search** often finds good regions with fewer runs;
**Bayesian optimization** picks the next setting from results so far. Picking the best of hundreds
of settings inflates the winner's score, which is why the untouched test set exists.

### Evaluation basics: always start with a baseline

A metric value means nothing alone: "MAE of 9 hours" is excellent if today's rule achieves 20 and
useless if it achieves 7. Before training, compute the **baseline** (the rule in use today, the mean
or majority class, or the same day last week) and report every model beside it on the same rows and
metric. Google's Rules of ML advises starting with simple heuristics for this reason: they set the
bar and expose pipeline bugs.

### Regression metrics: MAE, RMSE, and MAPE

Four parcels have errors (predicted minus actual) of +2, −4, +1, and +9 hours.

- **Mean absolute error (MAE)**, `mean(|ŷ − y|)`: `(2 + 4 + 1 + 9) / 4 = 4` hours, easy to explain.
- **Root mean squared error (RMSE)**, `√mean((ŷ − y)²)`: `√((4 + 16 + 1 + 81) / 4) = √25.5 ≈ 5.05`
  hours. The single 9-hour miss pulls it above MAE; use it when large misses cost disproportionately.
- **Mean absolute percentage error (MAPE)**, `mean(|ŷ − y| / |y|)` as a percentage, is unit-free.
  Its pitfalls (Hyndman and Athanasopoulos): undefined when
  an actual is zero and explosive near zero (a 2-hour local delivery predicted at 4 hours is a 100%
  error; a 50-hour parcel predicted at 52 is 4%); over-forecasts are penalized without limit while an
  under-forecast cannot exceed 100%; and it needs a unit with a meaningful zero.

### Classification metrics and the confusion matrix

A classifier outputs a probability; a **threshold** turns it into a decision. Invented example:
1,000 shipments, 100 actually late; the model flags 120, of which 70 are really late.

**Figure 4 — Confusion matrix for a late-delivery alert (invented counts).**

| | Predicted late | Predicted on time | Total |
|---|---|---|---|
| **Actually late** | True positive (TP) = 70 | False negative (FN) = 30 | 100 |
| **Actually on time** | False positive (FP) = 50 | True negative (TN) = 850 | 900 |
| **Total** | 120 | 880 | 1,000 |

How to read it: rows are reality, columns are the model's decisions; the diagonal is correct.

- **Accuracy** `= (TP + TN) / all = 920 / 1,000 = 92%`. Always answering "on time" scores
  `900 / 1,000 = 90%` while catching nothing, so accuracy misleads on imbalanced classes.
- **Precision** `= TP / (TP + FP) = 70 / 120 ≈ 0.583`: of the alerts raised, how many were right.
- **Recall** (true positive rate) `= TP / (TP + FN) = 70 / 100 = 0.70`: late parcels caught.
- **F1** `= 2 × P × R / (P + R) = 2 × 0.583 × 0.70 / (0.583 + 0.70) ≈ 0.64`, the harmonic mean, for
  when both errors matter roughly equally. Raising the threshold usually trades recall for precision.

### ROC-AUC versus PR-AUC for imbalanced data

Sweeping the threshold traces two curves. The **ROC curve** plots recall against the **false
positive rate** `FPR = FP / (FP + TN)`; **ROC-AUC** is its area (1.0 perfect, 0.5 random). The
**precision-recall curve** plots precision against recall; **PR-AUC** (average precision) is its area,
and a random model scores the positive rate, not 0.5. In the example `FPR = 50 / 900 ≈ 0.056`. Keep
the same recall and FPR but make late parcels rarer, 100 in 10,000: false positives become
`(50 / 900) × 9,900 = 550` and precision falls to `70 / 620 ≈ 0.11`. The ROC point did not move, yet
nine alerts in ten are wrong. When positives are rare, PR curves show what alert users experience
(Saito and Rehmsmeier, 2015; Google's Machine Learning Crash Course gives the same advice).

### Calibration

A model is **calibrated** when its probabilities mean what they say: of parcels given a 0.8 chance of
being late, about 80% should be late. If 200 parcels scored 0.8 and 120 were late (60%), the model is
overconfident, which matters whenever a probability is used as a number (expected cost, a displayed
confidence). Check with a **reliability diagram** (predicted bucket against observed frequency) and
the Brier score; fix with Platt scaling or isotonic regression on held-out data (scikit-learn).

### Offline versus online evaluation, and matching the business cost

**Offline evaluation** scores held-out history: cheap and repeatable, but a proxy. **Online
evaluation** measures real outcomes with live traffic: **shadow mode** (score live requests, show
nothing), then a **canary** or **A/B test** on a business metric, using the mechanics on
[CI/CD pipeline design](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md)
(champion-challenger and drift are on [MLOps](mlops.md)).

The metric must match the cost of each error. Promising "Tuesday" for a Thursday arrival produces a
"where is my order?" contact; arriving early rarely does. MAE treats both directions alike, so the
team also reports the **share delivered after the predicted window**. For an alerting classifier, set
the threshold from the cost of a missed case versus a wasted review, not by maximizing F1.

### Interpretability

- **Global importance** ranks features across the model. scikit-learn warns that trees'
  impurity-based importance favours high-cardinality features; **permutation importance** (shuffle
  one feature on validation data and measure the score drop) is more trustworthy.
- **Local explanations** answer "why this prediction?". **SHAP** (SHapley Additive exPlanations;
  Lundberg and Lee, 2017) gives each feature a contribution based on Shapley values from game theory,
  and the contributions add up to the gap between this prediction and the average. Example: average
  ETA 40 h; carrier +6 h, destination region +3 h, Monday dispatch −1 h, giving 48 h.
- **Inherently interpretable models** (linear models, shallow trees) may be preferable when decisions
  must be justified. Explanations describe the model, not the world: predictive is not causal.

## Worked example: AtlasMart's delivery-ETA model

**Context (assumption, Phase 6):** a regression model predicts each in-transit shipment's delivery
from carrier, origin and destination region, service level, day of week, and scan history. It is
trained weekly on 12 months of delivered shipments in Silver/Gold (60,000/day × 365 ≈ 21.9 million
rows), batch-scored nightly for ~300,000 shipments, and re-scored on each scan (5.6/s average, 70/s
peak). The Tracking API reads the stored ETA, never the model. Gradient-boosted trees on CPU.

### Framing

The target is **hours from prediction time until the delivered scan**, so one model serves the
nightly batch and every re-score; the customer-facing date and window derive from it. A late-or-not
classifier was rejected as primary because support also needs the estimate itself.

### Features and the leakage trap

| Feature | Available at prediction time? |
|---|---|
| Carrier, service level, origin and destination region | Yes, from the order and label |
| Day of week and week of year at dispatch, destination public holiday | Yes |
| Scans so far, last scan type, hours since last scan | Yes, from scans **before** the prediction time |
| Carrier on-time rate over the previous 28 days | Yes, if computed only from parcels delivered before the prediction time |
| Timestamp of the delivered scan, or total scans in the parcel's life | **No: leakage** |

In an early experiment (invented) a data scientist added `hours_between_first_and_last_scan` over
each parcel's full scan history in Silver. Validation MAE fell below 2 hours, too good to be true: the
last scan is the delivered scan, so the feature contained the answer and cannot exist for parcels in
transit. The fix is structural: training features come from a **point-in-time join** against the scan
stream as of each prediction time, using the same feature code as serving.

### Split and baseline

The split follows Figure 2; a month is taken as 30 days, so the test month holds 60,000 × 30 =
1,800,000 shipments (assumption). Tuning used forward-chaining folds inside months 1-10 and early
stopping on month 11. The **baseline is the carrier's promised date**, the rule customers see today.
Metrics: **MAE in hours** and the **share delivered within ±1 day (24 hours) of the estimate**.

### Evaluation on the test month

All figures are invented (assumption); four carriers shown, eight grouped.

| Carrier | Shipments | Baseline MAE (h) | Model MAE (h) | Baseline within ±1 day | Model within ±1 day |
|---|---|---|---|---|---|
| A | 600,000 | 12.0 | 7.0 | 88% | 96% |
| B | 450,000 | 15.0 | 9.0 | 82% | 93% |
| C | 300,000 | 18.0 | 11.0 | 75% | 89% |
| K | 90,000 | 11.0 | **15.0** | 90% | **78%** |
| Other 8 carriers | 360,000 | 16.0 | 10.0 | 80% | 91% |
| **All** | **1,800,000** | **14.5** | **9.2** | **82.8%** | **92.2%** |

Totals are shipment-weighted. Baseline MAE: `(600k × 12 + 450k × 15 + 300k × 18 + 90k × 11 +
360k × 16) / 1,800k = 26.1M / 1.8M = 14.5` hours. Model MAE: `(600k × 7 + 450k × 9 + 300k × 11 +
90k × 15 + 360k × 10) / 1.8M = 16.5M / 1.8M ≈ 9.2` hours. Within ±1 day: `1,491k / 1,800k ≈ 82.8%` (baseline) and `1,659.3k / 1,800k ≈ 92.2%` (model).
Overall the model cuts MAE by about 37% (`(14.5 − 9.2) / 14.5`), but on carrier K it is **worse than
the promise it replaces**, and K's 5% share of shipments vanishes in the total.

### What the architect does about carrier K

1. **Make segment checks a promotion gate:** overall MAE better than baseline *and* no carrier with
   enough volume worse than its own baseline.
2. **Find the cause before tuning.** K's scan patterns show (assumption) that K changed its depot
   network in month 11, adding a sort step the model never saw: input drift, not a modelling bug.
3. **Serve a fallback per segment.** Until a retrained model beats K's baseline, the ETA service stores
   the carrier promise for K (a configuration rule, recorded with each ETA so support sees the source).
4. **Retrain with recent data emphasized** plus a feature for the new network (the depot identifier
   in the scan), and re-evaluate on a later month.
5. **Monitor per carrier online,** in shadow and canary, so the next carrier change is caught in days.

## Real-world architecture example

Most production classical ML looks like this ETA service: a tabular model retrained on a schedule
from the lakehouse, scores precomputed in batch and refreshed by events, and an API that reads stored
values so a model outage degrades freshness, not availability. Demand forecasting and churn
propensity share the skeleton. The architect's variations are batch versus per-event scoring
([ML infrastructure](ml-infrastructure.md)), where features are computed (a feature store, as in case
study 13), and how evaluation gates promotion ([ML lifecycle](ml-lifecycle.md)). Libraries verified
for this page: scikit-learn, XGBoost, LightGBM, and SHAP.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Linear or logistic model | You need a baseline, explainability, or very fast scoring | Strong non-linear interactions dominate and accuracy matters |
| Gradient-boosted trees | Tabular, mixed-type data, accuracy matters, CPU budget | Inputs are images, audio, or free text |
| KNN | Small data, a quick similarity baseline | Millions of rows or many features |
| Time-based split | Forecasts, ETAs, anything deployed forward in time | Too little history to hold out a representative window |
| MAE / RMSE | Error cost grows linearly / large misses are much worse | The cost is asymmetric (add a directional metric) |
| MAPE | Targets far from zero and stakeholders insist on percentages | Targets can be zero or near zero |
| ROC-AUC / PR-AUC | Classes roughly balanced / positives rare and precision matters | Using ROC-AUC alone on rare positives |
| SHAP explanations | Per-prediction reasons for support or review | They would be read as causal or expose sensitive logic |

## Failure modes and anti-patterns

- **Target leakage.** Detect: results too good, one feature dominating importance. Prevent:
  point-in-time features and a "known at prediction time?" field in the feature catalogue.
- **Random split on temporal data.** Detect: offline scores far above the first production weeks.
  Prevent: time-based splits and forward-chaining cross-validation.
- **No baseline, or aggregate-only evaluation.** A model ships worse than the rule, or one segment
  regresses while the total improves (carrier K). Prevent: baseline and per-segment gates in every
  report.
- **Test-set reuse.** Detect: the test score creeps up across iterations. Prevent: touch it once per
  release decision.
- **Accuracy on imbalanced classes, uncalibrated probabilities used as numbers.** Prevent: confusion
  matrix at the operating threshold, PR-AUC, and a reliability diagram.
- **Preprocessing fitted on all data.** Prevent: fit scalers and encoders inside the training fold
  (a pipeline object).

## Security considerations

- **Training data is an attack surface.** A faulty or malicious carrier feed can shift what the
  model learns (data poisoning); validate feeds and alert on sudden per-carrier distribution changes.
- **Minimize personal data.** The model needs destination region, not address or identity; customer
  ids are pseudonymized before Silver
  ([Data security and privacy](../security-architecture/data-security-and-privacy.md)), and training
  stays in the EU region (constraint C-4).
- **Models and explanations leak.** Membership inference (guessing whether a record was in training)
  and model inversion are known risks, and SHAP values for an abuse model teach adversaries what to
  change; limit bulk access to scores and explanations.
- **Fairness and harm.** Larger ETA errors for some regions mean worse promises there, and region can
  correlate with protected characteristics; report error per region. Regulation depends on
  jurisdiction; ask counsel.

## Performance, reliability, and cost

- **Performance:** scoring boosted trees is a walk down each tree, cheap per row on CPU, so the
  nightly ~300,000 shipments and the 70/s scan peak are modest; measure your own model. Training cost
  scales with rows, trees, and tuning runs (the 60-run grid costs 60 trainings).
- **Reliability:** the Tracking API reads stored ETAs, so a failed run or scorer outage leaves
  estimates stale, not missing; the carrier promise is the documented fallback.
- **Cost:** compute is counted in CU ([Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md));
  retraining and search dominate, so cap the search budget before buying larger nodes. No GPU needed.

## Hands-on lab: baselines, two models, and a confusion matrix

One standard-library Python script on 20 invented shipments (distance in units of 100 km, carrier
promise, actual hours). Save it as `eta_lab.py` and run `python3 eta_lab.py`.

1. Split by time: train on days 1-7, test on days 8-9.
2. Fit a least-squares line: `w = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)²`, `b = ȳ − w·x̄`.
3. Predict with k-nearest neighbours (k = 3) on distance.
4. Compare MAE and RMSE with the carrier-promise baseline.
5. Turn the line into a "late" alert at two margins and print the confusion matrix and F1.

```python
"""Tiny delivery-time models, standard library only (invented data)."""
import math

# (ship_day, distance in 100 km, carrier promise h, actual h), in ship-date order
rows = [(1, 1.0, 24, 22), (1, 4.0, 48, 50), (2, 2.5, 24, 30), (2, 7.0, 72, 70),
        (3, 5.5, 48, 55), (3, 1.5, 24, 25), (4, 3.0, 48, 36), (4, 6.0, 72, 64),
        (5, 2.0, 24, 28), (5, 8.0, 72, 82), (6, 4.5, 48, 51), (6, 3.5, 48, 41),
        (7, 0.5, 24, 18), (7, 5.0, 48, 58), (8, 2.0, 24, 27), (8, 6.5, 72, 74),
        (8, 4.0, 48, 46), (9, 1.0, 24, 21), (9, 7.5, 72, 85), (9, 3.0, 48, 40)]

# Step 1: time-based split -- train on days 1-7, test on days 8-9
train = [r for r in rows if r[0] <= 7]
test = [r for r in rows if r[0] >= 8]

# Step 2: least-squares line y = w*x + b (one feature, closed form)
mx = sum(r[1] for r in train) / len(train)
my = sum(r[3] for r in train) / len(train)
w = (sum((r[1] - mx) * (r[3] - my) for r in train)
     / sum((r[1] - mx) ** 2 for r in train))
b = my - w * mx
print(f"linear model: hours = {w:.2f} * distance + {b:.2f}")

# Step 3: k-nearest neighbours (k=3): average actual hours of the 3 closest distances
def knn(x, k=3):
    return sum(r[3] for r in sorted(train, key=lambda r: abs(r[1] - x))[:k]) / k

# Step 4: MAE and RMSE against the carrier-promise baseline
preds = {"baseline (promise)": [r[2] for r in test],
         "linear regression": [w * r[1] + b for r in test],
         "k-NN (k=3)": [knn(r[1]) for r in test]}
print(f"{'model':<20}{'MAE h':>8}{'RMSE h':>8}")
for name, p in preds.items():
    errs = [pi - r[3] for pi, r in zip(p, test)]
    mae = sum(abs(e) for e in errs) / len(errs)
    rmse = math.sqrt(sum(e * e for e in errs) / len(errs))
    print(f"{name:<20}{mae:>8.2f}{rmse:>8.2f}")

# Step 5: "late" alert if predicted hours exceed the promise by more than margin
for margin in (0, -5):
    pairs = [(r[3] > r[2], p - r[2] > margin)
             for r, p in zip(test, preds["linear regression"])]
    tp = sum(late and alert for late, alert in pairs)
    fp = sum(alert and not late for late, alert in pairs)
    fn = sum(late and not alert for late, alert in pairs)
    tn = len(pairs) - tp - fp - fn
    prec, rec = tp / max(tp + fp, 1), tp / max(tp + fn, 1)
    print(f"margin {margin:>3} h: TP={tp} FP={fp} FN={fn} TN={tn} precision={prec:.2f}"
          f" recall={rec:.2f} F1={2 * prec * rec / ((prec + rec) or 1):.2f}")
```

Output from a run on 2026-11-29 (deterministic; no randomness):

```text
linear model: hours = 8.52 * distance + 12.12
model                  MAE h  RMSE h
baseline (promise)      5.17    6.57
linear regression       3.41    4.69
k-NN (k=3)              5.17    7.20
margin   0 h: TP=2 FP=0 FN=1 TN=3 precision=1.00 recall=0.67 F1=0.80
margin  -5 h: TP=3 FP=2 FN=0 TN=1 precision=0.60 recall=1.00 F1=0.75
```

The line beats the promise on both metrics; k-NN ties it on MAE and loses on RMSE, because its three
neighbours for the 750 km parcel average 72 hours against an actual 85. Loosening the margin to −5
hours catches every late parcel at the price of two false alarms.

??? question "Hint: why does the more flexible k-NN lose here?"
    k-NN only averages labels it has seen, so it cannot predict beyond the largest training values,
    and with 14 rows it is noisy (high variance); the line extrapolates the trend. With more data the
    ranking could flip, which is why you compare models on held-out data against the baseline.

## Knowledge check

1. A model predicting support contacts about parcels scores 97% accuracy. What do you ask first?
2. Why must the scaler's mean and standard deviation be computed on the training set only?
3. Validation MAE improves from 9 to 1.5 hours after adding one feature. First hypothesis, and check?
4. A late-parcel classifier has the same ROC-AUC on two datasets, but users of the second complain
   that most alerts are wrong. How can both be true?
5. Why did the AtlasMart team add a per-carrier gate even though overall MAE fell by about 37%?

??? success "Answers"
    1. What fraction of parcels lead to a contact. If 3% do, always predicting "no contact" also scores
       97%; ask for precision, recall, PR-AUC, and the confusion matrix at the operating threshold.
    2. Statistics from all data include the test period, so the future leaks into training and
       offline scores become optimistic.
    3. Target leakage: the feature probably carries information recorded after prediction time. Check
       when each value becomes available, rebuild it point-in-time, and see whether the gain survives.
    4. ROC uses the false positive rate, which stays small when negatives are plentiful; with rarer
       late parcels the same FPR yields far more false positives per true positive. A PR curve shows it.
    5. Aggregates hide segments. Carrier K was worse than its own carrier promise, and its 5% share
       barely moved the total; without the gate those customers would get worse estimates than before.

## Architecture discussion questions

1. Product wants a single delivery date instead of a window. Which metric joins the promotion gate,
   and how do you set the date so "delivered after the promised date" stays acceptable?
2. Should the per-carrier fallback live inside the model or in the ETA service's configuration? Argue
   both and choose.
3. The data scientists propose daily instead of weekly retraining to react to carrier changes. What
   would you need from evaluation, monitoring, and cost before agreeing?

## Summary

Classical ML predicts numbers or categories from tabular features and groups or flags rows without
labels; gradient-boosted trees on CPU are the usual first serious model after a linear baseline. Most
failures are not algorithmic: leakage, random splits on temporal data, preprocessing fitted on all
data, and tuning against the test set inflate offline scores. Evaluation starts from a baseline, uses
metrics that match the business cost (MAE or RMSE, precision and recall at a threshold, PR-AUC for
rare positives, calibrated probabilities), breaks results down by segment, and finishes online.

## Related topics

- **Before:** [AI, ML, and learning paradigms](ai-ml-and-learning-paradigms.md);
  [Math for machine learning](math-for-machine-learning.md)
- **Alongside:** [Neural networks and deep learning](neural-networks-and-deep-learning.md);
  [ML lifecycle](ml-lifecycle.md); [MLOps](mlops.md) — drift and champion-challenger;
  [ML infrastructure](ml-infrastructure.md);
  [Recommendation engine exercise](../system-design-exercises/recommendation-engine.md);
  [Case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md) — feature
  stores and training/serving skew;
  [Batch, streaming, ETL/ELT, and pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md).
- **Next:** [AI evaluation, observability, security, and governance](../ai-security-and-governance/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| scikit-learn User Guide: [Metrics and scoring](https://scikit-learn.org/stable/modules/model_evaluation.html), [Probability calibration](https://scikit-learn.org/stable/modules/calibration.html), [Cross-validation](https://scikit-learn.org/stable/modules/cross_validation.html) (including `TimeSeriesSplit`), [Tuning hyper-parameters](https://scikit-learn.org/stable/modules/grid_search.html), [Ensembles](https://scikit-learn.org/stable/modules/ensemble.html), [Permutation feature importance](https://scikit-learn.org/stable/modules/permutation_importance.html) | Official documentation | 2026-11-29 |
| [XGBoost: Introduction to Boosted Trees](https://xgboost.readthedocs.io/en/stable/tutorials/model.html); T. Chen and C. Guestrin, [XGBoost: A Scalable Tree Boosting System](https://arxiv.org/abs/1603.02754) (KDD 2016) | Official documentation and paper | 2026-11-29 |
| [LightGBM: Features](https://lightgbm.readthedocs.io/en/stable/Features.html); G. Ke et al., [LightGBM: A Highly Efficient Gradient Boosting Decision Tree](https://papers.nips.cc/paper/2017/hash/6449f44a102fde848669bdd9eb6b76fa-Abstract.html) (NeurIPS 2017) | Official documentation and paper | 2026-11-29 |
| S. Lundberg and S.-I. Lee, [A Unified Approach to Interpreting Model Predictions](https://papers.nips.cc/paper/2017/hash/8a20a8621978632d76c43dfd28b67767-Abstract.html) (NeurIPS 2017); [SHAP documentation](https://shap.readthedocs.io/en/latest/) | Paper and official documentation | 2026-11-29 |
| Google Machine Learning Crash Course: [ROC and AUC](https://developers.google.com/machine-learning/crash-course/classification/roc-and-auc), [Accuracy, precision, recall](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall); [Rules of Machine Learning](https://developers.google.com/machine-learning/guides/rules-of-ml) | Course and guide | 2026-11-29 |
| T. Saito and M. Rehmsmeier, [The Precision-Recall Plot Is More Informative than the ROC Plot When Evaluating Binary Classifiers on Imbalanced Datasets](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0118432) (PLOS ONE, 2015) | Paper | 2026-11-29 |
| R. J. Hyndman and G. Athanasopoulos, *Forecasting: Principles and Practice* (3rd ed.), sections [5.8 Evaluating point forecast accuracy](https://otexts.com/fpp3/accuracy.html) and [5.10 Time series cross-validation](https://otexts.com/fpp3/tscv.html) | Book (free online) | 2026-11-29 |
| A. Géron, *Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow* (O'Reilly); C. Huyen, *Designing Machine Learning Systems* (O'Reilly, 2022), chapters on training data, features, and evaluation | Books | 2026-11-29 |

## Review notes

- Canonical page for D19-T02, also carrying the roadmap's "evaluation basics" (baselines,
  MAE/RMSE/MAPE, confusion matrix, precision/recall/F1, ROC-AUC versus PR-AUC, calibration, offline
  versus online, business cost). Defined only: SVM, KNN, Naive Bayes (table rows); clustering;
  anomaly detection (isolation forest and one-class SVM named without citation); recommendations
  (concept level, deferred to the exercise); classical forecasting methods; feature extraction (PCA);
  Bayesian optimization; Platt scaling and isotonic regression.
- Checked on the cited pages on 2026-11-29: XGBoost's loss-plus-regularization objective; LightGBM's
  histogram algorithm and leaf-wise growth; scikit-learn's `TimeSeriesSplit`, impurity-importance
  warning, and Brier score; Google MLCC's PR-curve advice; the MAPE pitfalls in FPP3 section 5.8.
- New AtlasMart numbers (all labelled): target "hours until delivered scan"; a 30-day test month of
  1,800,000 shipments and about 18.3 million training rows; the per-carrier table; carrier K's depot
  change; the "below 2 hours" leaked MAE; the 28-day on-time feature. Other examples and the lab data
  are generic invented data; Figure 3 is an illustrative shape, as its caption says.
