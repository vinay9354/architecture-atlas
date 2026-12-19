---
title: ML lifecycle
description: "The stages a production model passes through, from framing the decision and preparing data to training, evaluation, deployment, batch and online serving, monitoring, retraining, and retirement."
domain: "Deep learning, ML lifecycle, and MLOps"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-11-29
coverage_ids:
  - D20-T02
prerequisites:
  - AI, ML, and learning paradigms
  - Classical machine learning
  - Batch, streaming, ETL/ELT, and pipelines
tags:
  - ai-ml-foundations
  - ml-lifecycle
  - model-serving
  - feature-engineering
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# ML lifecycle

> A model is not a file you train once; it is a product with a lifecycle. It starts with a business
> decision that a prediction could improve, passes through data preparation, training, and
> evaluation against a simple baseline, is deployed behind a serving path, and is then watched,
> retrained, rolled back when it misbehaves, and finally retired when it stops earning its keep.

!!! abstract "Page facts"
    **Level:** Intermediate (stages and vocabulary are Level 1-2; choosing batch or online serving,
    version consistency across paths, and retirement criteria are Level 3) · **Status:** Draft ·
    **Time:** 60-75 minutes · **Last verified:** 2026-11-29

## Learning objectives

After this page you should be able to:

- Frame an ML use case as a decision, test whether ML is needed, and name the baseline to beat.
- Spot label leakage and survivorship while preparing a training set.
- Split forecasting data by time and evaluate a model against a baseline with MAE, per segment.
- Choose batch scoring, online scoring, or both, and keep both paths on one model version.
- Write a registry entry, a rollback procedure, and a retirement criterion for a real model.

## Prerequisites

- [AI, ML, and learning paradigms](ai-ml-and-learning-paradigms.md) — supervised learning, labels,
  features, and what "training" means.
- [Classical machine learning](classical-machine-learning.md) — regression, gradient-boosted trees,
  overfitting, and evaluation metrics.
- [Batch, streaming, ETL/ELT, and pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md)
  — the Bronze, Silver, and Gold layers, idempotent tasks, and validation this page reuses.
- [Case study 13: Real-time fraud detection pipeline](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md)
  — feature stores, training/serving skew, and label delay in depth; this page links to it rather
  than repeating it.

## The problem this solves

ML projects rarely fail because the algorithm was wrong. They fail because nobody said which
decision the prediction would change, the training data quietly contained the answer, production
fed the model different inputs from training, or it decayed for months unnoticed. Treating ML as a
lifecycle replaces the one-off notebook with stages that each have an owner, an output, and a check:
a framed decision with a baseline, a reproducible dataset, a registered version, a serving path with
a fallback, monitoring against outcomes, and a written rule for retraining, rollback, and switch-off.

## What it is

The **ML lifecycle** is the sequence of stages a model passes through from idea to retirement:

1. **Problem framing and feasibility** — the decision, the prediction, the success measure, and
   whether data, labels, and constraints make ML worth it.
2. **Data collection, ingestion, cleaning, and preprocessing** — getting examples and labels into
   the platform and turning them into model inputs.
3. **Feature engineering** — turning raw fields into signals; a **feature store** shares them.
4. **Training, validation, and evaluation** — fitting, tuning, and testing on unseen data against a
   baseline.
5. **Registration, deployment, and serving** — recording the approved version, releasing it, and
   producing predictions in **batch** (scheduled, many entities) or **online** (per event or request).
6. **Monitoring, retraining, versioning, rollback, and retirement** — watching outcomes, refreshing
   the model, going back to the last good version, and switching it off when it no longer pays.

The stages form a loop, not a line: outcomes observed in production become the labels for the next
training run, and monitoring decides when the loop turns. How the loop is automated (pipelines,
registries, continuous training, rollout strategies) is the subject of [MLOps](mlops.md).

## Mental model

A model is like a town's weather forecast service. First someone asks what the forecast is for
(harvest timing? road gritting?), which decides what to predict and how accurate it must be. Then it
needs recorded weather (data), a forecaster who learns patterns (training), a check against
"tomorrow like today" (the baseline), a daily bulletin (batch) plus storm updates (online), and a
habit of comparing yesterday's forecast with what happened (monitoring).

**Where the analogy breaks:** weather does not react to the forecast, but a model's predictions can
change the outcomes it later learns from (a shipment flagged as late may be expedited, so it arrives
on time, and the next model learns that such shipments are not late). Business data also changes
abruptly when a carrier reorganizes its network, which climate rarely does overnight.

## Key terms

| Term | Meaning on this page |
|---|---|
| Baseline | The simplest non-ML answer a model must beat, such as a rule, an average, or the current process |
| Label | The true outcome for a training example, known only after the fact (here, the actual delivery date) |
| Label leakage | A feature that contains information unavailable at prediction time, making offline scores look better than production |
| Feature store (online / offline) | A system that serves the latest feature values per key at low latency (online) and keeps full feature history for training (offline) from shared definitions |
| Training/serving skew | A model receiving different feature values in production than it was trained on, because of different code, data, or timing |
| Validation set / test set | Held-out data used to choose settings / held-out data used once to estimate production quality |
| MAE (mean absolute error) | The average size of the prediction errors, ignoring their sign, in the target's units |
| Model registry | A versioned store of trained models with their metadata, lineage, and an alias marking the version in use |
| Batch scoring / online scoring | Scoring many entities on a schedule and storing results / scoring one entity on request or on an event |
| Retirement criterion | A written condition under which a model is switched off and replaced by a fallback |

## How it works

### The lifecycle and its feedback loop

**Figure 1 — The ML lifecycle with its feedback loop.** Each box produces an artifact the next one
consumes; the dashed arrows are the loop that keeps a model current.

```mermaid
flowchart TB
    F["Problem framing<br/>decision, target, baseline"] --> FS["Feasibility<br/>data, labels, constraints"]
    FS --> D["Collect, ingest,<br/>clean, preprocess"]
    D --> FE["Feature engineering<br/>shared definitions"]
    FE --> T["Train, validate,<br/>evaluate vs baseline"]
    T --> R["Register version<br/>and deploy"]
    R --> S["Serve<br/>batch and online"]
    S --> M["Monitor inputs,<br/>outputs, outcomes"]
    M -.->|"outcomes become labels"| D
    M -.->|"retrain trigger"| T
    M -.->|"bad version"| RB["Roll back<br/>to previous version"]
    RB --> S
    M -.->|"criterion met"| RT["Retire<br/>fallback takes over"]
```

How to read it: solid arrows are the first pass. Monitoring has four exits: new labels, a retrain
trigger, a rollback, and retirement. A project with no arrows out of monitoring has a model, not a
lifecycle.

### Problem framing and feasibility

Start from the decision, not the algorithm. Write three sentences: **who decides what, using which
prediction, and how we will know it helped.** "Customer service decides which late parcels to chase,
using a predicted delivery date, and we will know it helped if complaint contacts per 1,000 orders
fall" is a framing; "use ML on our tracking data" is not.

Then ask whether ML is needed at all. Google's *Rules of Machine Learning* opens by advising teams
not to fear launching without ML, and to build metrics first. A rule or lookup table is cheaper to
build, explain, and operate; ML earns its place when the pattern is too complex for rules, labels
are plentiful, errors are tolerable, and the baseline leaves measurable value on the table.

Feasibility checks before any training:

| Question | What a "no" means |
|---|---|
| Is there a baseline, and is it measured? | Nobody can tell whether the model helps; measure the current process first |
| Do labels exist, and how long after the prediction do they arrive? | Without labels, supervised learning is off; long label delay slows every feedback loop |
| Is every candidate feature available at prediction time, with the same meaning? | Leakage or skew; offline scores will not survive production |
| What latency and volume does the decision need? | Decides batch versus online serving and the cost |
| Can an error harm someone, and can the output be explained to them? | Needs fairness review, explanation, and a human in the loop (see [MLOps](mlops.md)) |
| May the data be used for this purpose? | Privacy, consent, and residency come first; this depends on jurisdiction, ask counsel |

### Data collection, ingestion, cleaning, and preprocessing

**Collection** decides which examples exist (logged events, operational tables, labelled data);
**ingestion** moves them in with ordinary pipeline machinery (see the
[pipelines page](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md)). Two
ML-specific traps appear here:

- **Survivorship and censoring.** A training set of "delivered shipments" from the last week
  contains only the fast ones; the slow ones are still in transit. Cut the window so that nearly
  every example has had time to reach its outcome.
- **Selection by the current process.** If an existing rule already acted on some cases, their
  outcomes reflect the action, not the natural course (case study 13 discusses the same effect for
  declined payments).

**Cleaning** removes duplicates (a redelivered scan), impossible values (delivery before pickup),
inconsistent codes, and out-of-scope records (test shipments), each as a counted, versioned rule.
**Preprocessing** encodes categories, scales numbers when the algorithm needs it (trees do not),
fills missing values by a stated rule, and joins tables. The rule that prevents most production
surprises: **preprocessing is code shared by training and serving**, never re-implemented.

### Feature engineering and feature stores

A **feature** is a measurable input such as "carrier", "hours since the last scan", or "this
carrier's on-time rate over the last 7 days". Good features encode domain knowledge the algorithm
cannot discover by itself, such as public holidays or a hub's cut-off time. Two properties matter
more than cleverness:

1. **Point-in-time correctness.** A training example must see each feature as it was at the moment
   the prediction would have been made. Using the carrier's on-time rate computed over a period
   that includes the shipment's own delivery leaks the answer.
2. **One definition for training and serving.** The same feature computed by two code paths drifts
   apart; the result is training/serving skew.

A **feature store** packages both: shared definitions, an offline store with point-in-time joins
for training, and an online store with the latest value per key. Case study 13 covers it in depth
([online and offline consistency](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md#online-and-offline-consistency-trainingserving-skew)).
It pays off when several models share features or online and offline values must match at low
latency; one batch model reading Silver tables usually does not need one.

### Training, validation, and evaluation

**Training** fits parameters to examples; **validation** compares candidate settings (tree depth,
number of trees) on held-out data; the **test set** is used once, at the end, to estimate production
quality (choosing settings on it makes the estimate optimistic). For forecasts, **split by time**:
train on older data, validate on the next period, test on the most recent. A random split lets the
model learn from next month to predict last month; scikit-learn's `TimeSeriesSplit` implements the
time-ordered pattern.

**Evaluation** answers "better than what, by how much, for whom?" Intuition first: if a forecast is
off by 1 day, 0 days, and 2 days on three shipments, the typical miss is 1 day. That average size
of miss is the **mean absolute error**:

```text
MAE = (|prediction_1 − actual_1| + ... + |prediction_n − actual_n|) / n
    = (1 + 0 + 2) / 3 = 1.0 day
```

MAE is in the target's own units, which makes it easy to explain, and one large miss does not
dominate it as much as it would a squared-error metric. Always report the baseline's MAE on the same
examples, and report it per segment (per carrier here): an average improvement can hide a segment
where the model is worse than the baseline.

### Registration, deployment, and versioning

A candidate that passes evaluation is **registered** in a **model registry** with its version, code
commit, dataset snapshot, feature definitions, parameters, evaluation report, and approval.
Deployment means pointing the serving paths at version N, usually by moving an alias such as
`production` through the normal delivery pipeline. **Code**, **data**, and **model** are versioned
together because any one changes predictions, and every stored prediction carries the model version
that produced it, which makes per-version monitoring, audits, and rollback possible.

### Serving: batch, online, or both

**Batch scoring** scores every entity on a schedule and stores the results; **online scoring**
computes a prediction when a request or event arrives, either written to a store (this page's ETA)
or returned inside a request path (case study 13's fraud score).

| Property | Batch scoring | Online scoring (event or request) |
|---|---|---|
| Freshness | As of the last run (hours) | Seconds after the triggering event |
| Cost shape | A short burst of compute per run | Always-on replicas sized for peak and availability |
| Failure impact | A late run leaves yesterday's results in place | A down scorer leaves stale results, or blocks a request if called inline |
| Feature access | Full tables in the lakehouse | Latest values per key, at low latency |
| Fits | Many entities, slow-changing inputs, results read often | Inputs that change per event, decisions that cannot wait for the next run |

Many systems use **both**. The rule is then that both paths load the **same model version and
feature code**, and each stored result carries the time its inputs were valid, so an older batch
result never overwrites a newer online one.

### Monitoring, retraining, rollback, and retirement

**Monitoring** watches the service (latency, errors), the data (missing values, ranges, distribution
shifts), and the outcome (error once labels arrive); drift is covered on the [MLOps page](mlops.md).
**Retraining** runs on a schedule, a trigger, or both. **Rollback** moves the alias back to the
previous version; it is fast only if that version is still loadable, its features still exist, and
both serving paths switch together.

**Retirement** is the stage most often forgotten. A written criterion, agreed at launch, says when
the model is switched off: it no longer beats its baseline, its decision no longer exists, a better
source replaces it, or it costs more than it earns. Retiring means routing to the fallback, removing
serving paths and pipelines, archiving the registry entry, and deleting retained training data.

**Figure 2 — States of one model version.** A version moves forward only through checks and can
always fall back to the previous production version.

```mermaid
stateDiagram-v2
    [*] --> Candidate: training run completes
    Candidate --> Rejected: fails evaluation gate
    Candidate --> Registered: passes gate
    Registered --> Shadow: deployed beside production
    Shadow --> Canary: shadow results acceptable
    Canary --> Production: canary criteria met
    Canary --> Registered: canary aborted
    Production --> Archived: replaced by newer version
    Archived --> Production: rollback
    Production --> Retired: retirement criterion met
    Rejected --> [*]
    Retired --> [*]
```

How to read it: shadow and canary are the rollout stages explained on the [MLOps page](mlops.md).
Rollback is the edge from Archived back to Production, which is why the previous version is kept
loadable rather than deleted when a new one is promoted.

## Worked example: AtlasMart's delivery-ETA model end to end

**Context.** AtlasMart (fictional) ships 60,000 one-parcel orders a day through 12 carriers, with
about 300,000 shipments in transit, 480,000 scan events a day (about 5.6/s, peak 70/s), and a
Tracking API serving 1.2 million reads a day that today shows the carrier's promised date. New
**assumptions**: a gradient-boosted tree regression model on CPU, weekly training, a nightly batch,
online re-scoring on scan events, and a team of 3 data scientists and 2 ML engineers, with the
platform team running shared pieces on the existing Kubernetes clusters.

### Step 1 — Frame the decision

| Framing question | Answer |
|---|---|
| Who decides what? | The tracking page decides **which delivery date and window to show**; the notification service decides **whether to send a "running late" message**; customer service decides which shipments to chase |
| Which prediction? | Hours from prediction time until the delivered scan, for each in-transit shipment; the shown date and window derive from it |
| Baseline | The carrier's promised delivery date (assumption) |
| Success measure | MAE in hours and share delivered within ±1 day of the estimate, better than the baseline overall and per carrier |
| Guardrail | The shown date must not flap: it changes only when a new prediction differs by at least 1 day (assumption) |

The alert rule belongs in the framing because it is where an error reaches a customer: one
"running late" message when the prediction moves at least 1 day past both the promised date and the
date last shown, at most once per shipment per day (assumption). A model that jitters by a day
every few hours would make that rule noisy, which is why flapping is a guardrail metric.

**Is ML needed?** A lookup table of average transit days per carrier, lane, and weekday would be a
reasonable first version, and the lab below builds exactly that. ML is justified only if it beats
both the carrier promise and the lookup table, mainly by using scan history (a parcel that missed
its hub scan is late, whatever the table says).

### Step 2 — Data from Silver and Gold

| Source table (layer) | Used for | Notes |
|---|---|---|
| `silver_shipments` | One row per shipment: carrier, service level, ship time, actual delivery time (the label) | Built nightly from the Tracking Event Store extract |
| `silver_scans` | Scan history per shipment: hub scans, gaps between scans | From the `scan-events` topic via Bronze |
| `silver_orders` | Destination region (coarse), order time | From OMS CDC; customer ids already pseudonymized |
| `gold_carrier_performance` | Carrier and lane on-time rates over trailing windows | Joined **as of** each shipment's prediction time |

The training set is 12 months of delivered shipments: 60,000 per day × 365 days ≈ 21.9 million rows.
Only shipments delivered before the training cut-off carry a label; to limit survivorship, the
newest shipments are included only if they left at least 14 days before the cut-off (assumption),
so nearly all have reached an outcome. Lost parcels are excluded and counted.
The model needs no customer identity, only a coarse destination region.

### Step 3 — Train weekly, evaluate against the baseline

Training runs every Sunday after the nightly ELT has published Gold. Assumed cost: 16 vCPU for
2 hours = 32 CU per run, about 32 × 4.3 ≈ 138 CU a month at the illustrative rate. The split, the
features, and the evaluation are worked through on
[Classical machine learning](classical-machine-learning.md#worked-example-atlasmarts-delivery-eta-model)
and are reused here: months 1-10 train (about 18.3 million rows), month 11 validates, and month 12
(1,800,000 shipments) is the test month, used once.

| Test month (invented, from the classical ML page) | Carrier-promise baseline | Model |
|---|---|---|
| MAE, all carriers | 14.5 h | 9.2 h |
| Delivered within ±1 day of the estimate | 82.8% | 92.2% |
| MAE, carrier K (5% of shipments) | 11 h | **15 h** |

The model cuts MAE by about 37% overall, yet for carrier K, which changed its depot network in month
11, it is worse than the promise it replaces. That is why evaluation is reported per carrier, why
the gate on the [MLOps page](mlops.md) has per-carrier rules, and why the ETA service can store the
carrier promise for one carrier while the model serves the others.

### Step 4 — Serve in two paths that write one stored ETA

**Figure 3 — Batch and online scoring paths for the ETA model.** Both paths write ETA records that
the Tracking API reads; neither path is inside a customer's request.

```mermaid
flowchart TB
    subgraph BATCH["Nightly batch path (05:30)"]
        direction LR
        G[("Silver and Gold<br/>tables")] --> BJ["Batch scoring job<br/>300,000 shipments"]
        BJ --> L["ETA loader<br/>100 records/s"]
    end
    subgraph ONLINE["Online path (per scan event)"]
        direction LR
        SE["scan-events topic<br/>5.6/s avg, 70/s peak"] --> SC["ETA scorer service<br/>2 replicas"]
        OF[("Latest scan features<br/>per shipment")] --> SC
    end
    BATCH ~~~ ONLINE
    L --> EP["Tracking Event Processor<br/>keeps newer as-of time"]
    SC --> EP
    EP --> TS[("Tracking Event Store<br/>shipment ETA columns")]
    TS --> API["Tracking API<br/>1.2M reads/day"]
    REG[("Model registry<br/>alias: production")] -.-> BJ
    REG -.-> SC
```

How to read it: the two subgraphs are independent producers of the same `eta-updated` record. The
Tracking Event Processor, which already owns the Tracking Event Store, applies a record only if its
`as_of` time is newer than the stored one, so a batch result computed from 05:00 data never
overwrites a scan-triggered result from 05:40. The dotted lines show both paths reading the model
version from the same registry alias.

**Batch path.** After Gold is published, a job reads the 300,000 in-transit shipments, assembles
features, and scores them (assumed 8 vCPU for 30 minutes = 4 CU a night, about 120 CU a month,
almost all of it feature assembly: at an illustrative 2 ms of CPU per prediction, from the
[neural networks page](neural-networks-and-deep-learning.md), scoring itself is 300,000 × 0.002 =
600 vCPU-seconds). An
ETA loader publishes the results at 100 records/s (assumption), protecting the Tracking Event
Store: 300,000 ÷ 100 = 3,000 s = 50 minutes, finished well before the morning traffic.

**Online path.** The ETA scorer consumes `scan-events`, updates the shipment's latest scan features,
re-scores it, and publishes a record; the processor always refreshes `as_of` but changes the shown
date only when the prediction moves by at least 1 day (the flapping guardrail). At 2 ms of CPU per
prediction the peak needs 70 × 0.002 = 0.14 vCPU, plus feature updates. Two replicas of 1 vCPU are deployed anyway, in different zones, for
availability: 2 × 730 hours = 1,460 CU a month. The availability floor, not the load, sets the
online path's cost, and it is ten times the weekly training's.

**Tracking API.** It reads the ETA with the shipment, as before: 1.2 million reads a day and no model
calls. If both paths fail, stored ETAs simply age; when an ETA's `as_of` time is more than 24 hours
old (assumption), the API shows the carrier's promised date instead. The tracking page's
availability therefore never depends on the model.

### Step 5 — Version, roll back, retire

- **Versioning.** Each ETA record carries `model_version` and `as_of`; each registry entry records
  the code commit, Silver snapshot ids, feature definition version, and evaluation report.
- **Rollback.** Move the `production` alias to the previous version; the scorer reloads it (minutes)
  and the next nightly batch uses it. Both paths read the alias, so they cannot disagree for longer
  than one reload.
- **Retirement criterion (assumption).** If the model's 4-week rolling MAE for a carrier is not at
  least 10% lower than that carrier's promise baseline, ETAs for that carrier revert to the promised
  date. If that holds for all carriers for 8 consecutive weeks, or carriers start sending reliable
  ETAs in their own feeds, the model is retired: both paths removed, the registry entry archived with
  its documentation, and the training snapshots deleted on their retention schedule.

## Real-world architecture example

Arrival-time estimates are a common shape in retail, logistics, food delivery, and ride-hailing: a
model trained offline on history, a batch estimate for planning, and event-driven updates as the
entity moves. What varies is whether the estimate sits in a request path (then latency and fallback
dominate, as in case study 13), whether operations act on it (then explanations and per-segment
accuracy matter), and how fast labels arrive (days for parcels, minutes for a ride). Stored
predictions read by the product are the cheapest, most robust variant when minutes are fresh enough.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| No ML (rule or lookup table) | The pattern is simple, labels are scarce, or explanation must be exact | The rule leaves measurable value that a model can capture with available data |
| Batch scoring only | Inputs change slowly; results are read many times; cost matters | A single event (a missed scan) changes the answer and someone acts within minutes |
| Online scoring in the request path | The decision is made per request and cannot wait (fraud authorization) | A stored result read by the product would do; it adds latency and a hard dependency |
| Event-driven re-scoring to a store | Freshness in seconds to minutes; the reader must stay independent of the model | Events are rare and a nightly batch is fresh enough |
| Feature store | Several models share features; online and offline values must match | One batch model reading lakehouse tables; the platform cost outweighs the benefit |
| Time-based split | Forecasting, or any data with trends or seasonality | Truly independent examples with no time order (rare in business data) |

## Failure modes and anti-patterns

- **Solution looking for a problem.** A model is built with no decision attached. Detect: nobody
  can say what changes when the prediction changes. Prevent: the three-sentence framing and a
  measured baseline before any training.
- **Label leakage.** `hours_between_first_and_last_scan`, computed over the full scan history,
  contains the delivered scan (the classical ML page's example). Detect: offline scores too good to
  be true. Prevent: point-in-time joins and
  a review of every feature's availability time.
- **Survivorship in labels.** Recent slow shipments are missing from training. Detect: the training
  label distribution is faster than live outcomes. Prevent: a maturity cut-off for training examples.
- **Training/serving skew.** Serving computes "hours since last scan" in local time, training in
  UTC. Detect: a daily comparison of served and recomputed features. Prevent: shared feature code
  (see case study 13).
- **Path version skew.** The batch job runs version 7 while the scorer runs version 8, so ETAs jump
  every night. Detect: count of stored ETAs per `model_version`. Prevent: both paths read one alias.
- **No retirement criterion.** A model that no longer beats the promise keeps running for years.
  Prevent: a written criterion with a per-segment fallback, reviewed in the monthly model review.

## Security considerations

- **Data minimization.** The ETA model uses a coarse destination region, never addresses or
  customer ids; pseudonymization before Silver means training never sees direct identifiers.
- **Constraint C-4.** Training data, the registry, and both serving paths stay in the EU region.
- **Model artifacts are code.** Many serialization formats execute code on load; scikit-learn's
  persistence documentation warns against loading untrusted pickle files. Load models only from the
  registry, with artifacts identified by digest (see
  [CI/CD pipeline design](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md)).
- **Training data integrity.** Whoever can write `silver_scans` can steer the model; table write
  access is limited to pipeline identities, and training records the snapshot ids it read.
- **Workload identities.** The batch job reads Silver and Gold; the scorer reads `scan-events` and
  writes `eta-updated`; neither can read the other's inputs.

## Performance, reliability, and cost

- **Performance:** batch time usually goes to feature assembly (joins over Silver) more than to
  prediction; measure both, and measure scan-event-to-stored-ETA time, not only the model call.
- **Reliability:** the Tracking API never waits for the model; stale ETAs fall back to the promise
  after 24 hours. Model failures become "less accurate", not "page down".
- **Cost:** monthly about 138 CU (training) + 120 CU (batch) + 1,460 CU (online replicas)
  ≈ 1,718 CU, all illustrative. The always-on online path is 85% of it; if seconds of freshness
  were not needed, an hourly micro-batch would remove most of that cost.

## Hands-on lab: beat the baseline, then serve the result

Standard-library Python 3 only: save as `eta_lab.py`, run `python3 eta_lab.py`. It builds a synthetic
history (three carriers, eight weeks), splits it by time, compares a lookup-table "model" with the
carrier promise, monitors each carrier, and updates a batch result from a scan event. It works in
days with three carriers to stay small; C3's week-8 slowdown plays the role of carrier K.

```python
import random
from collections import defaultdict

random.seed(7)
CARRIERS = {"C1": (2, 0.4), "C2": (3, 1.0), "C3": (4, 0.6)}  # promise days, mean extra days

def make_rows(weeks, slow_c3_from=None):
    rows = []
    for week in weeks:
        for _ in range(300):
            c = random.choice(list(CARRIERS))
            promise, extra = CARRIERS[c]
            weekend = random.random() < 2 / 7
            delay = extra + (0.8 if weekend else 0.0)
            if slow_c3_from and c == "C3" and week >= slow_c3_from:
                delay += 1.5  # the carrier changes its network: concept drift
            rows.append((week, c, weekend, promise, promise + max(0, round(random.gauss(delay, 0.7)))))
    return rows

def mae(pairs):
    return sum(abs(p - a) for p, a in pairs) / len(pairs)

# Steps 1-2: data, a time-based split (train weeks 1-6, test weeks 7-8), and the baseline
data = make_rows(range(1, 9), slow_c3_from=8)
train, test = [r for r in data if r[0] <= 6], [r for r in data if r[0] >= 7]
print("rows train/test:", len(train), len(test))
print("baseline MAE (carrier promise):", round(mae([(r[3], r[4]) for r in test]), 3))

# Step 3: 'train' a lookup model: mean actual days per (carrier, weekend), fallback = promise
sums = defaultdict(lambda: [0, 0])
for _, c, wk, _, actual in train:
    sums[(c, wk)][0] += actual
    sums[(c, wk)][1] += 1
model = {k: s / n for k, (s, n) in sums.items() if n >= 20}
predict = lambda c, wk, promise: model.get((c, wk), promise)
print("model MAE:", round(mae([(predict(r[1], r[2], r[3]), r[4]) for r in test]), 3))

# Step 4: per-carrier monitoring: degradation (retrain) versus worse than baseline (fall back)
for c in CARRIERS:
    w7, w8 = ([r for r in test if r[1] == c and r[0] == w] for w in (7, 8))
    m7 = mae([(predict(c, r[2], r[3]), r[4]) for r in w7])
    m8 = mae([(predict(c, r[2], r[3]), r[4]) for r in w8])
    b8 = mae([(r[3], r[4]) for r in w8])
    action = "fall back" if m8 >= b8 else "retrain" if m8 > 1.5 * m7 else "ok"
    print(c, "model wk7", round(m7, 2), "wk8", round(m8, 2), "baseline wk8", round(b8, 2), "->", action)

# Step 5: batch scoring writes stored ETAs; a scan event re-scores one shipment
eta_store = {f"S{i}": predict("C2", False, 3) for i in range(3)}
print("nightly batch ETAs (days):", {k: round(v, 2) for k, v in eta_store.items()})
eta_store["S1"] = predict("C2", True, 3)  # a scan says it will now arrive at a weekend
print("after scan event, Tracking API reads S1:", round(eta_store["S1"], 2))
```

Output from a run with Python 3 on 2026-11-29:

```text
rows train/test: 1800 600
baseline MAE (carrier promise): 1.205
model MAE: 0.728
C1 model wk7 0.62 wk8 0.51 baseline wk8 0.67 -> ok
C2 model wk7 0.45 wk8 0.58 baseline wk8 1.29 -> ok
C3 model wk7 0.61 wk8 1.51 baseline wk8 2.41 -> retrain
nightly batch ETAs (days): {'S0': 3.99, 'S1': 3.99, 'S2': 3.99}
after scan event, Tracking API reads S1: 4.86
```

Then try:

1. Replace the time split with a random one (`random.shuffle(data)`, then the first 1,800 rows
   train) and compare the model's MAE with the time-split result.
2. Raise the minimum group size from 20 to 500 and explain why the model's MAE becomes exactly the
   baseline's.
3. Move `slow_c3_from` to week 5, rerun, and explain why C3 no longer triggers "retrain".

??? question "Hint: what the variations should show"
    A random split mixes C3's slow week 8 into training, so the test MAE looks better than
    production would see (0.603 against 0.728 in a run on 2026-11-29). With a minimum of 500 no
    group qualifies, so every prediction is the promise and both MAEs are 1.205. With the slowdown
    from week 5, training already contains the new behaviour: retraining on recent data is the remedy
    for this kind of drift.

## Knowledge check

1. A stakeholder asks for "a model that predicts late deliveries". Which three sentences do you ask
   them to complete before anyone trains anything?
2. Why must a delivery-time model's evaluation use a time-based split, and what goes wrong with a
   random one?
3. The model's overall MAE beats the carrier promise, but for one carrier it is worse. What do you
   do in production for that carrier, and why does the overall number not settle it?
4. The batch job and the online scorer each write ETAs. Name two mechanisms that stop them from
   contradicting each other.
5. What makes a rollback take minutes rather than hours, and what makes it impossible?

??? success "Answers"
    1. Who decides what (show a date, send a late notice); using which prediction (delivery date
       and window); how we will know it helped (MAE below the promise per carrier, fewer complaints).
    2. Production predicts the future from the past. A random split lets the model learn from later
       weeks, including a carrier slowdown, so offline error is lower than production can achieve.
    3. Fall back to the carrier promise for that carrier and investigate or retrain; an average over
       12 carriers can hide a segment where customers are misled.
    4. Both paths read the model version from one registry alias, and the store applies a record
       only if its `as_of` time is newer than the stored one.
    5. Minutes: the previous version stays registered and loadable, its features still exist, and
       moving an alias switches both paths. Impossible: the old model was deleted, or a feature it
       needs was removed or redefined.

## Architecture discussion questions

1. Customer service wants ETAs within 5 seconds of every scan at three times today's peak scan
   rate. What changes, and what does it cost compared with the 1,460 CU online floor?
2. A carrier offers its own ETA feed. Design the experiment that decides whether AtlasMart's model
   is retired for that carrier, and say which metric and duration you would commit to in advance.
3. How could the "running late" notification feed back into the outcomes the model learns from,
   and what would you log to detect it?

## Summary

The ML lifecycle runs from framing a decision through data, features, training, evaluation,
registration, serving, and monitoring, then loops through retraining, rollback, and retirement.
Framing names the decision, prediction, success measure, and a measured baseline; feasibility checks
labels, leakage, latency, harm, and permission. Data preparation avoids survivorship and leakage and
is code shared by training and serving. Forecasts are split by time and judged against the baseline
per segment. Batch and online paths share one model version and stored results carry their validity
time. A written retirement criterion with a per-segment fallback closes the loop.

## Related topics

- **Before:** [AI, ML, and learning paradigms](ai-ml-and-learning-paradigms.md);
  [Classical machine learning](classical-machine-learning.md);
  [Batch, streaming, ETL/ELT, and pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md)
- **Alongside:** [MLOps](mlops.md) — automating this lifecycle, drift, gates, and rollouts;
  [ML infrastructure](ml-infrastructure.md) — compute and serving infrastructure;
  [Case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md) — feature
  stores, skew, and label delay in a request-path model;
  [Warehouses, lakes, lakehouses, and data mesh](../data-engineering-and-analytics/warehouses-lakes-lakehouses-and-data-mesh.md)
  — the medallion layers; [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)
  — cost units; the [recommendation engine exercise](../system-design-exercises/recommendation-engine.md).
- **Next:** [AI infrastructure and LLMOps](../ai-infrastructure-and-llmops/index.md);
  [AI evaluation, observability, security, and governance](../ai-security-and-governance/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| Google for Developers, [Introduction to Machine Learning Problem Framing](https://developers.google.com/machine-learning/problem-framing) | Course (whether ML fits, framing, success metrics) | 2026-11-29 |
| Google for Developers, [Rules of Machine Learning](https://developers.google.com/machine-learning/guides/rules-of-ml) | Guide (launch without ML first, metrics first, logging served features) | 2026-11-29 |
| Google for Developers, Machine Learning Crash Course, [Production ML systems: Monitoring pipelines](https://developers.google.com/machine-learning/crash-course/production-ml-systems/monitoring) | Course (data schemas, skew, model age) | 2026-11-29 |
| Google Cloud Architecture Center, [MLOps: Continuous delivery and automation pipelines in machine learning](https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning) | Architecture guide (lifecycle steps, data preparation, model validation) | 2026-11-29 |
| scikit-learn, [`TimeSeriesSplit`](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html) and [Model persistence](https://scikit-learn.org/stable/model_persistence.html) | Official documentation (time-ordered validation; unsafe loading of untrusted pickles) | 2026-11-29 |
| Feast documentation, [Point-in-time joins](https://docs.feast.dev/getting-started/concepts/point-in-time-joins) | Official documentation (open-source feature store) | 2026-11-29 |
| D. Sculley et al., [Hidden Technical Debt in Machine Learning Systems](https://papers.nips.cc/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html) (NeurIPS 2015) | Research paper (feedback loops, data dependencies) | 2026-11-29 |
| Chip Huyen, *Designing Machine Learning Systems* (O'Reilly, 2022) | Book (framing, data, deployment, monitoring) | 2026-11-29 |

## Review notes

- Canonical page for D20-T02. Depth: framing and feasibility, data traps (survivorship, selection,
  leakage), time-based validation and MAE against a baseline, batch versus online serving with one
  version across paths, rollback, retirement. Defined only: feature stores (case study 13),
  monitoring and retraining (MLOps page), data collection methods, and hyperparameter search.
- Three Mermaid figures: lifecycle loop, version states (stateDiagram-v2), batch and online paths
  (stacked subgraphs; check at phone width).
- New AtlasMart assumptions: 14-day maturity cut-off for training examples; month 11 for validation and
  month 12 for test; training 16 vCPU × 2 h (32 CU/run, ≈138 CU/month); batch 8 vCPU × 30 min (4 CU/night,
  ≈120 CU/month); ETA loader at 100 records/s (50 minutes); 2 scorer
  replicas of 1 vCPU (1,460 CU/month); 1-day flapping guardrail; "running late" rule; 24-hour
  stale-ETA fallback; retirement criterion (10% better than the promise over 4 weeks per carrier;
  8 weeks for all carriers). ETAs are applied by the Tracking Event Processor via `eta-updated`
  records with an `as_of` guard (a design choice of this page). Target, split (18.3M/1.8M rows), test
  results (14.5 h vs 9.2 h, 82.8% vs 92.2%), carrier K, and the leakage feature are reused from the
  classical ML page; 2 ms per prediction from the neural networks page.
- The lab's lookup table stands in for gradient-boosted trees; its output is from running the code
  as printed on a seeded synthetic generator, not a benchmark. Rules of ML #1 and #2 are paraphrased.
