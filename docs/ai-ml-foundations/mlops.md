---
title: MLOps
description: "Running ML in production as an engineering discipline: pipelines, registries, experiment tracking, reproducible training, CI/CD and continuous training, drift, governance, and safe rollouts."
domain: "Deep learning, ML lifecycle, and MLOps"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-11-29
coverage_ids:
  - D20-T03
prerequisites:
  - ML lifecycle
  - CI/CD pipeline design and deployment strategies
  - Monitoring, alerting, and on-call
tags:
  - ai-ml-foundations
  - mlops
  - model-monitoring
  - ml-cicd
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# MLOps

> MLOps applies DevOps discipline to systems whose behaviour depends on data as much as on code.
> It automates the path from data to a deployed model, tests data and models as well as software,
> watches for the world drifting away from the training data, and releases new models as carefully
> as new code.

!!! abstract "Page facts"
    **Level:** Intermediate (registries, tracking, and drift types are Level 1-2; quality gates,
    rollout design for event-driven models, and maturity planning are Level 3) · **Status:** Draft ·
    **Time:** 60-75 minutes · **Last verified:** 2026-11-29

## Learning objectives

After this page you should be able to:

- Describe an ML pipeline, the feature, dataset, and model registries, and the experiment tracker.
- List what to version for reproducible training, and why it is still not bit-for-bit guaranteed.
- Name the tests CI/CD for ML adds, and write a quality gate with explicit, per-slice thresholds.
- Distinguish data drift, concept drift, and degradation, and compute a PSI value by hand.
- Choose shadow, canary, A/B, or champion-challenger rollouts, including for an event-driven model.
- Use the "hidden technical debt" lens and a maturity model to plan what to automate next.

## Prerequisites

- [ML lifecycle](ml-lifecycle.md) — the stages this page automates, and AtlasMart's delivery-ETA
  model, which the worked example continues.
- [CI/CD pipeline design and deployment strategies](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md)
  — promotion by digest, canary mechanics and sizing, and shadow traffic.
- [Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md)
  — alert design and routing, reused for drift alerts.

## The problem this solves

A model trained by hand and copied to a server works on launch day. Months later nobody knows which
data trained it, the person who knew the preprocessing has moved team, retraining takes a week, and
accuracy has fallen because carriers changed their behaviour while the code stayed the same. Every
unit test still passes: the failure is in the data and the world. MLOps treats training itself as
versioned, tested, automated software, records every model's lineage, tests data and model quality,
monitors inputs and predictions statistically, and rolls new models out in damage-limiting stages.

## What it is

**MLOps** is the set of practices and platform components for building, deploying, and operating
ML systems reliably. Google Cloud's architecture guidance frames it as continuous integration (CI),
continuous delivery (CD), and **continuous training (CT)**, the last being specific to ML: the
system retrains models automatically as new data arrives. Three things make ML operations different
from ordinary software operations:

| Difference | Consequence for operations |
|---|---|
| Behaviour comes from data as well as code | Data must be versioned, validated, and tested like code |
| Quality is statistical, not pass or fail | Tests use thresholds on metrics over datasets, and slices of them |
| Models decay without any change being deployed | Monitoring must watch inputs and outcomes, and retraining becomes routine |

The building blocks are pipelines, registries, an experiment tracker, CI/CD with data and model
tests, drift monitoring, governance artifacts such as model cards, and comparative rollouts.

## Mental model

Think of a bakery chain: recipe is code, flour is data, loaves are predictions. A good bakery records
which recipe and flour batch made each loaf, tastes every batch against yesterday's best before
sale, tries a new recipe in one shop first, and notices when a new mill's flour behaves differently
though the recipe has not changed.

**Where the analogy breaks:** a loaf can be tasted at once, but a model's quality is known only
when outcomes arrive (days for parcels, months for some fraud), and the world a model predicts can
change its rules entirely (concept drift), which bread never does.

## Key terms

| Term | Meaning on this page |
|---|---|
| ML pipeline | An orchestrated, versioned workflow that validates data, builds features, trains, evaluates, and registers a model |
| Continuous training (CT) | Retraining automatically, on a schedule or a trigger, through the pipeline rather than by hand |
| Experiment tracking | Recording each training run's parameters, code version, data version, metrics, and artifacts |
| Model registry | A versioned store of trained models with lineage, evaluation, approval status, and aliases such as `champion` |
| Data drift | A change in the distribution of model inputs compared with the training data |
| Concept drift | A change in the relationship between inputs and the target: the same inputs now lead to different outcomes |
| Model degradation | A fall in measured model quality over time, whatever the cause |
| Champion / challenger | The model currently in production / a candidate compared against it on the same data |
| Shadow deployment | Running a candidate on live inputs and logging its predictions without using them (see shadow traffic in the glossary) |
| Model card | A short document stating a model's intended use, data, evaluation by relevant groups, and limitations |
| Population stability index (PSI) | A number summarizing how far a binned distribution has moved from a reference distribution |

## How it works

### ML pipelines and registries

An **ML pipeline** is the training process written as an orchestrated DAG, exactly like a data
pipeline (see [Batch, streaming, ETL/ELT, and pipelines](../data-engineering-and-analytics/batch-streaming-etl-elt-and-pipelines.md)),
with steps that are specific to ML. Around it sit four stores, each answering one question:

| Store | Question it answers | Holds |
|---|---|---|
| Feature registry (part of a feature store) | "How is this feature computed, and who uses it?" | Feature definitions, owners, versions, online and offline locations |
| Dataset registry or versioned tables | "Exactly which rows trained this model?" | Snapshot ids or versions of training and evaluation sets |
| Experiment tracker | "What did we try, and how did each attempt score?" | Runs with parameters, metrics, artifacts, code version |
| Model registry | "Which model is in production, where did it come from, and who approved it?" | Model versions, lineage to runs and data, evaluation, aliases, approvals |

**Figure 1 — An ML training pipeline and the stores around it.** Solid arrows are pipeline steps in
order; dashed arrows are reads from and writes to the registries.

```mermaid
flowchart TB
    TR["Trigger<br/>schedule or alert"] --> DV["Validate data<br/>schema, ranges, volume"]
    DV --> FB["Build features<br/>point-in-time"]
    FB --> TN["Train candidate"]
    TN --> EV["Evaluate on frozen holdout<br/>overall and per slice"]
    EV --> GT{"Quality gate"}
    GT -->|"pass"| RG["Register version"]
    GT -->|"fail"| ST["Stop and report"]
    FR[("Feature registry")] -.-> FB
    DS[("Dataset snapshots")] -.-> FB
    TN -.-> XT[("Experiment tracker")]
    EV -.-> XT
    RG -.-> MR[("Model registry")]
    MR -.->|"champion for comparison"| EV
```

How to read it: the gate compares the candidate with the current champion fetched from the model
registry, on the same frozen holdout. A failed gate stops the pipeline and nothing reaches
production; a passed gate registers a version, which then enters the rollout stages described below.

### Experiment tracking, versioning, and reproducible training

A training run is **reproducible** when someone else can rerun it later and get the same model, or
one that is statistically equivalent. That requires recording everything the run depended on:

| What | How it is pinned | What breaks without it |
|---|---|---|
| Code (features, training) | Git commit of the pipeline | "Which version of the feature logic?" |
| Data | Table snapshot ids (time travel) or a versioned dataset | Retraining silently uses newer rows |
| Feature definitions | Feature registry version | Training and serving compute different values |
| Environment | Container image digest with library versions | A library upgrade changes results |
| Parameters and random seeds | Logged in the experiment tracker | Cannot tell why two runs differ |
| Model artifact | Content digest in the registry | Cannot prove which file is serving |

Even then, parallel and floating-point non-determinism (especially on GPUs) can make runs differ
slightly. The practical standard is a **run fingerprint** (a hash of the pinned inputs, as in the
lab) plus evaluation results that agree within a stated tolerance.

### CI/CD for ML: what gets tested

Breck and colleagues' *ML Test Score* paper lists 28 tests and monitoring needs drawn from
production systems, covering data, model development, infrastructure, and monitoring; Google Cloud's
guidance adds data validation, model quality evaluation, and model validation to CI.

| Test | Runs when | Example check | On failure |
|---|---|---|---|
| Unit tests on feature code | Every commit (CI) | `hours_since_last_scan` uses UTC and handles a shipment with no scans | Block the merge |
| Pipeline smoke run | Every commit to pipeline code | Train on a 1% sample end to end in minutes | Block the merge |
| Data validation | Every pipeline run | Schema, null rates, value ranges, row volume, freshness | Stop the run; alert the data owner |
| Training/serving consistency | Daily | Recompute a sample of served features offline and compare | Block the next training run |
| Model quality gate | Every training run | Beat the champion and the baseline overall and per slice | Do not register |
| Serving contract and latency | Before rollout | Valid input gives an output in range; p99 latency on a benchmark | Do not deploy |
| Live comparison | After deployment | Shadow and canary analysis | Abort the rollout |

The pipeline code itself goes through ordinary CI/CD: reviewed, tested, built into an image, and
promoted by digest. Google Cloud calls automating that layer, the pipeline as a deployable
artifact, the step from level 1 to level 2 (Figure 2).

### Continuous training and monitoring

**Continuous training** retrains on a schedule, on a trigger (a drift or quality alert, enough new
labels), or both; either way the new model passes the same gate and rollout as a hand-trained one.

**Monitoring** an ML system covers four layers:

| Layer | Signals | Available |
|---|---|---|
| Service | Latency, errors, throughput, saturation | Immediately |
| Data | Missing values, out-of-range values, input distribution shift | Immediately |
| Predictions | Output distribution shift, share of fallback answers | Immediately |
| Outcomes | Error metrics once labels arrive (MAE, precision, recall), business metrics | After label delay |

The first three warn early; only the fourth proves quality, and with slow labels distribution
monitoring is the only signal for weeks, false alarms included.

### Drift and degradation

**Data drift** (covariate shift) is a change in the inputs' distribution: a carrier picks up later,
so "hours from pickup to first hub scan" grows. **Concept drift** is a change in how inputs relate
to the outcome: the scan pattern that meant "tomorrow" now means "in two days" because a hub closed.
**Model degradation** (often called model drift) is the symptom: measured quality falls. Data drift
does not always degrade a model, and concept drift can degrade it with no visible input change, so
outcome monitoring is indispensable.

**Measuring data drift with PSI.** Intuition first: split a feature's values into bins, compare the
share of values in each bin at training time and now, and add up how much the shares moved, giving
more weight to bins whose share changed by a large factor. A small invented example for carrier K's
"hours from pickup to first hub scan":

| Bin (hours) | Training share e | Last week share a | a − e | ln(a / e) | (a − e) × ln(a / e) |
|---|---|---|---|---|---|
| under 6 | 0.40 | 0.20 | −0.20 | ln(0.50) = −0.693 | 0.139 |
| 6 to 12 | 0.35 | 0.30 | −0.05 | ln(0.857) = −0.154 | 0.008 |
| 12 to 24 | 0.20 | 0.30 | +0.10 | ln(1.50) = 0.405 | 0.041 |
| 24 or more | 0.05 | 0.20 | +0.15 | ln(4.00) = 1.386 | 0.208 |
| **Total** | 1.00 | 1.00 | | | **0.395** |

Each term is positive (both factors share a sign), so PSI is 0 only when nothing moved:

```text
PSI = sum over bins of (a_i − e_i) × ln(a_i / e_i)
```

where `ln` is the natural logarithm and `e_i`, `a_i` are reference and current shares; an empty bin
needs a small floor value. Thresholds such as "0.1 look, 0.2 alert" are conventions, not laws:
AtlasMart labels them assumptions and calibrates them against weeks where quality did or did not
fall. Statistical tests (two-sample Kolmogorov-Smirnov, chi-squared) answer the same question with
significance levels, but on large samples they flag tiny, harmless shifts.

### Quality metrics and explainability

Keep three tiers of metrics, none standing in for another: **offline** (MAE; precision and recall),
**business** (complaint contacts, notification opt-outs), and **operational** (latency, errors,
cost). Report offline metrics per **slice** (carrier, destination region): an average hides groups
served badly. Slices are also where **fairness** review starts: if ETAs are systematically worse for
some regions, customers there get less reliable information, and whether that is acceptable is a
product and policy decision.

**Explainability** answers "why did the model say this?" **Global** explanations describe the model
as a whole (which features matter most on average; tree libraries report split-based importance).
**Local** explanations attribute one prediction to its features; SHAP, from Lundberg and Lee, assigns
each feature a contribution based on Shapley values from game theory, such that the contributions
add up to the difference between this prediction and the average prediction. For the ETA, customer
service sees the top three contributions ("no hub scan for 30 hours", "weekend delivery", "carrier
K"). Explanations describe the model, not the world: a feature with a large attribution is not
necessarily a cause.

### Governance and model cards

**Governance** records who approved a version, on what evidence, for which use, and who is
accountable: registry lineage and approvals plus a **model card** per version. Mitchell and
colleagues proposed model cards as short documents stating intended and out-of-scope uses, training
and evaluation data, performance broken down by relevant groups, and limitations; Gebru and
colleagues' *Datasheets for Datasets* does the same for data. For the ETA model the card names the owner, the decision it serves, per-carrier and
per-region MAE, known limitations (new carriers have no history), and the retirement criterion.
Regulatory obligations for automated decisions and high-risk systems depend on jurisdiction; ask
counsel rather than inferring them from a framework.

### Rollouts: shadow, canary, A/B, and champion-challenger

| Strategy | What the candidate does | Answers | Typical duration |
|---|---|---|---|
| Offline champion-challenger | Scored on the same frozen holdout as the champion | Is it better on historical data? | One pipeline run |
| Shadow | Scores live inputs; predictions logged, never used | Does it behave and score well on live data, with no customer impact? | Until enough labels mature |
| Canary | Serves a small share of real decisions | Do customer-facing effects and operations stay healthy? | Days, for slow labels |
| A/B test | Serves a randomized share for a business measurement | Does it improve a business metric? | Long enough for statistical power |
| Online champion-challenger | Serves a fixed small share permanently, rotating new challengers | Is the champion still the best available model? | Ongoing |

Canary mechanics, sizing, and abort criteria are the same as for code (see
[CI/CD pipeline design](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md#deployment-strategies-compared)),
with two ML-specific twists. First, the split should be **sticky per entity** (per shipment, per
customer) so that one entity does not see predictions from two models alternately. Second, a model
consuming events rather than HTTP requests cannot use a mesh's weighted routing; the split is done
inside the service by hashing the entity id, and the batch path must apply the same hash.

### The hidden technical debt lens

Sculley and colleagues (NeurIPS 2015) argue that ML systems accumulate technical debt quickly
because the model is a small part of a large system. Their risk factors, as review questions:

| Debt (from the paper) | Review question |
|---|---|
| Entanglement ("changing anything changes everything") | If one feature changes, which models and thresholds must be revalidated? |
| Hidden feedback loops | Do our predictions influence the data we later train on? |
| Undeclared consumers | Who else reads our predictions, and would they notice a new version? |
| Data dependencies | Which upstream tables and signals do we rely on, and who owns them? |
| Glue code and pipeline jungles | Is the path from raw data to features one versioned pipeline, or many scripts? |
| Configuration debt | Are thresholds, features, and schedules reviewed and tested like code? |
| Changes in the external world | What monitoring tells us the world has moved? |

### MLOps maturity

**Figure 2 — MLOps maturity levels as described by Google Cloud.** Each level automates one more
layer; AtlasMart's ETA model targets level 1 with parts of level 2.

```mermaid
flowchart TB
    L0["Level 0: manual process<br/>notebooks, hand-off of a model file,<br/>rare releases, no monitoring"]
    L1["Level 1: ML pipeline automation<br/>continuous training on new data,<br/>automated data and model validation"]
    L2["Level 2: CI/CD pipeline automation<br/>pipeline code built, tested, and deployed<br/>automatically, many pipelines"]
    L0 -->|"automate training and validation"| L1
    L1 -->|"automate building and releasing the pipeline itself"| L2
```

How to read it: level 0 deploys a model, level 1 a pipeline that produces models, level 2
pipelines through CI/CD. Move up only as fast as model count and release frequency demand.

## Worked example: AtlasMart's ETA model pipeline

**Context.** The delivery-ETA model from the [ML lifecycle page](ml-lifecycle.md) (weekly training
on 12 months, about 21.9 million rows; nightly batch over about 300,000 shipments; re-scoring on scan
events, 5.6/s average, 70/s peak) gets an automated pipeline, run by 3 data scientists and 2 ML
engineers on shared platform pieces in the existing Kubernetes clusters. Thresholds are
**assumptions**.

### The weekly pipeline and its gate

**Figure 3 — From weekly training to production for one ETA model version.** Each stage has an
explicit exit criterion; failure at any stage leaves the champion serving.

```mermaid
flowchart TB
    T["Sunday trigger<br/>after Gold publishes"] --> V["Data validation<br/>volume, nulls, ranges"]
    V --> TR["Train challenger<br/>12 months of shipments"]
    TR --> G{"Quality gate<br/>vs champion and baseline"}
    G -->|"fail"| KC["Keep champion<br/>report to team"]
    G -->|"pass"| SH["Shadow 7 days<br/>all shipments, both paths"]
    SH --> SE{"Shadow MAE on<br/>matured labels"}
    SE -->|"worse"| KC
    SE -->|"better"| CN["Canary: 10% of shipments<br/>by shipment-id hash"]
    CN --> CE{"Guardrails<br/>7 days"}
    CE -->|"breach"| KC
    CE -->|"healthy"| P["Promote: challenger<br/>becomes champion"]
```

How to read it: the diamonds are decisions made by rules written before the run. Shadow measures
accuracy; the canary measures what changes when customers see the new ETAs.

**Data validation** (each run, assumptions): rows for the newest training week within ±20% of the
same week's count a year earlier; null rate of carrier and service level 0%; scan gaps between 0 and
720 hours; all 12 carriers present. A failure stops the run; the champion keeps serving.

**Quality gate** on the most recent 30 days, held out and scored by both models (the split from
[Classical machine learning](classical-machine-learning.md#worked-example-atlasmarts-delivery-eta-model),
whose test month gave the champion 9.2 h MAE, more precisely 16.5M ÷ 1.8M ≈ 9.17 h, against the
carrier promise's 14.5 h). The challenger's values are invented:

| Carrier (4 of 12) | Promise MAE (h) | Champion MAE (h) | Challenger MAE (h) | Limit: 1.05 × champion |
|---|---|---|---|---|
| A | 12.0 | 7.0 | 6.9 | 7.35 |
| B | 15.0 | 9.0 | 8.8 | 9.45 |
| C | 18.0 | 11.0 | **11.8** | 11.55 |
| K | 11.0 | 15.0 | 13.0 | 15.75 |
| **All** (with the other 8 at 9.0) | 14.5 | 9.17 | 8.92 | |

| Check (threshold is an assumption) | Values | Result |
|---|---|---|
| Challenger beats champion by at least 2% | 8.92 ≤ 0.98 × 9.17 = 8.99 | Pass |
| Challenger beats carrier-promise baseline by at least 15% | 8.92 ≤ 0.85 × 14.5 = 12.33 | Pass |
| No carrier more than 5% worse than champion | C: 11.8 > 11.55 | **Fail** |
| Carriers still worse than their own promise | K: 13.0 ≥ 11.0 | K stays on the promise fallback |

The challenger total is shipment-weighted with the classical page's volumes:
`(600k × 6.9 + 450k × 8.8 + 300k × 11.8 + 90k × 13.0 + 360k × 9.0) / 1.8M = 16.05M / 1.8M ≈ 8.92` h.
Better overall and better for K, it still would give carrier C's customers worse ETAs, so it is not
registered. The last rule never blocks promotion; it decides which carriers the model serves, and K
stays on its promise until a model beats it.

### Shadow, then canary, on the ETA service

When a challenger passes, the ETA scorer loads **both** models. In **shadow**, the challenger scores
every scan event and the nightly batch scores every shipment twice; its ETAs go to a shadow table,
never to the Tracking Event Store. Both models score the same shipments, so the comparison is
**paired**, which removes shipment-to-shipment noise. Even carrier K, 5% of shipments, starts about
60,000 × 0.05 × 7 = 21,000 shipments a week. If the per-shipment difference between the two models'
errors has a standard deviation of 6 hours (assumption), the average difference wobbles by about
`6 / √21,000 = 6 / 145 ≈ 0.04` hours, far below the 0.18-hour (2% of 9.2 h) improvements the gate
cares about. The constraint is **label delay**: errors are known only on delivery, so shadow
evaluation closes about 5 days after the shadow week (assumption: almost all deliver within 5 days).

The **canary** then lets the challenger's ETAs reach customers for 10% of shipments, chosen by
`hash(shipment_id) mod 100 < 10`, applied identically by the scorer and the nightly batch, so each
shipment sees one model throughout: about 6,000 new shipments a day. The split is a versioned
configuration value in Git applied by Argo CD, so rollback is a one-line revert; Argo Rollouts still
governs releases of the scorer's code. Canary guardrails over 7 days (assumptions):

- "Running late" notifications per 1,000 canary shipments no more than 20% above the stable group.
- Shown-date changes per shipment (flapping) no more than 10% above the stable group.
- Scorer errors and p99 latency within the service's normal alert thresholds.

Promotion moves the registry alias `champion`; the old champion stays loadable for rollback.

### Drift alerts per carrier

A weekly monitoring job computes PSI for the five most important input features per carrier
(12 × 5 = 60 values) against the training window, plus the rolling 7-day MAE on matured labels per
carrier. Rules (assumptions):

| Signal | Warn | Alert | Routed to |
|---|---|---|---|
| PSI of a feature for a carrier | 0.1 | 0.2 for two consecutive weeks | ML team queue (business hours) |
| Carrier's 7-day MAE vs its holdout MAE at training | 1.25 × | 1.5 × | ML team queue; triggers an off-cycle retrain |
| Carrier's 7-day MAE vs its promise baseline | | Not better | Automatic fallback to the promise for that carrier; page the ML on-call |

The "two consecutive weeks" rule exists because 60 checks a week will cross a threshold by chance
now and then. In the lab below, carrier K's "hours to first hub scan" moves enough to give
PSI 0.312: an alert. Together with K's error on matured labels rising above its promise, it matches
the classical ML page's diagnosis (K's new depot network put inputs where the model had never seen
them), and the remedy is a retrain with recent weeks emphasized and a depot feature, not waiting
for the next scheduled run.

## Real-world architecture example

Most organizations assemble MLOps from an orchestrator, a tracker with a model registry, optionally
a feature store, and their existing CI/CD, GitOps, and metrics stack, from a managed platform or
open-source components on Kubernetes. The architectural decisions are where training data may be
processed (here, the EU only), whether the registry or Git says what is in production (AtlasMart:
the registry alias, mirrored into Git), and who owns the shared platform versus each model.

Names verified on each owner's documentation on 2026-11-29; capabilities and limits change, so check
current documentation before choosing.

| Concern | Amazon SageMaker AI | Azure Machine Learning | Google Cloud Gemini Enterprise Agent Platform | Open source |
|---|---|---|---|---|
| ML pipelines | Pipelines | Machine learning pipelines | Agent Platform Pipelines | Kubeflow Pipelines |
| Experiment tracking | Managed MLflow | MLflow integration | Agent Platform Experiments | MLflow Tracking |
| Model registry | Model Registry | Model registration in the workspace | Model Registry | MLflow Model Registry (aliases such as `@champion`) |
| Feature store | Feature Store | Managed feature store | Feature Store | Feast |
| Model monitoring | Model Monitor | Model monitoring | Model Monitoring | Monitoring jobs in the pipeline plus the metrics stack |

Google Cloud's former Vertex AI documentation URLs now redirect to Gemini Enterprise Agent Platform
pages; older material uses the Vertex AI names.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Managed ML platform | Small team, no platform engineers to spare, cloud-native estate | Strict portability needs; the platform does not run where data must stay |
| Open-source stack on Kubernetes | A platform team already runs Kubernetes and GitOps; several teams share it | Nobody owns upgrades and on-call for the stack |
| Scheduled vs trigger-based retraining | Scheduled: steady drift, cheap training. Trigger: episodic drift, trusted monitoring | Scheduled: costly training, stable world. Trigger: noisy alerts that churn retrains |
| Shadow before canary | Labels arrive within days; paired comparison is cheap | The model's output changes user behaviour that shadow cannot observe (then A/B) |
| A/B test | The question is business impact, and there is traffic for statistical power | The question is "is anything broken?" (canary) |
| Per-slice gates | Some groups matter independently (carriers, regions) | Slices are too small for stable estimates; widen or pool them |

## Failure modes and anti-patterns

- **Unreproducible model.** Nobody can identify its data or code. Detect: registry entry without
  snapshot ids or commit. Prevent: no registration without a complete run fingerprint.
- **Gate on the average only, or on a moving holdout.** One carrier regresses unseen, or the two
  models are scored on different data. Prevent: slice thresholds on one frozen holdout per run.
- **Alert fatigue from drift checks.** Dozens of PSI checks fire weekly and get ignored. Prevent:
  persistence rules, calibration against quality, routing to a queue rather than paging.
- **Automatic retraining on poisoned or broken data.** A broken upstream feed trains a broken model
  automatically. Prevent: data validation before training and the quality gate after it.
- **Non-sticky canary.** One shipment's ETA alternates between models. Prevent: hash on entity id
  in every scoring path.
- **Undeclared consumers.** Warehouse planning reads the ETA table and breaks on a new version.
  Prevent: published contracts and a consumer list in the model card.

## Security considerations

- **The registry is a release channel.** Write access to the `champion` alias is a production deploy
  right; restrict it to the pipeline identity and audited approvers, and record every change.
- **Artifact integrity.** Models are loaded by digest from the registry; unsafe serialization
  formats can run code on load, so only registry artifacts produced by the pipeline are loadable.
- **Data poisoning.** Anyone who can write training tables can shape the model; table write access
  is limited to pipeline identities, and data validation plus slice gates limit silent damage.
- **Shadow outputs are real data:** same access rules and retention as production ETAs, EU only (C-4).
- **Model cards and explanations** contain no personal data. Deeper AI security (model extraction,
  membership inference) is in [AI safety and security](../ai-security-and-governance/ai-safety-and-security.md).

## Performance, reliability, and cost

- **Performance:** shadow doubles prediction work, but at an illustrative 2 ms per prediction the
  online peak is 70 × 0.002 = 0.14 vCPU per model, which the two scorer replicas absorb; the nightly
  batch runs twice in shadow weeks (4 CU more per night, from the lifecycle page).
- **Reliability:** every stage fails safe to the champion; the per-carrier fallback to the promise
  is automatic; drift alerts go to a queue, while only the fallback trigger pages.
- **Cost:** the weekly pipeline (about 32 CU) and monitoring job are small next to the always-on
  scorer; the platform components (tracker, registry, orchestrator) are shared across models, so
  their cost should be allocated per model or per team (see
  [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: drift check, quality gate, and run fingerprint

Standard-library Python 3 only: save as `mlops_lab.py` and run `python3 mlops_lab.py`. It computes
PSI per carrier, applies the worked example's gate, and fingerprints a training run.

```python
import hashlib, json, math, random

random.seed(11)
EDGES = [6, 12, 24]  # hours from pickup to first hub scan: <6, 6-12, 12-24, >=24

def shares(hours):
    counts = [0, 0, 0, 0]
    for h in hours:
        counts[sum(h >= e for e in EDGES)] += 1
    return [max(c / len(hours), 0.001) for c in counts]  # floor avoids log(0)

def psi(expected, actual):
    return sum((a - e) * math.log(a / e) for e, a in zip(expected, actual))

# Step 1: a training window and last week's window per carrier (K changed its depot network)
train = {c: [random.expovariate(1 / 8) for _ in range(5000)] for c in ("A", "B", "K")}
live = {"A": [random.expovariate(1 / 8) for _ in range(800)],
        "B": [random.expovariate(1 / 9) for _ in range(800)],
        "K": [random.expovariate(1 / 14) for _ in range(800)]}

# Step 2: PSI per carrier against labelled thresholds (assumption: warn 0.1, alert 0.2)
for c in train:
    e, a = shares(train[c]), shares(live[c])
    value = psi(e, a)
    level = "ALERT" if value >= 0.2 else "warn" if value >= 0.1 else "ok"
    print(c, "train", [round(x, 2) for x in e], "live", [round(x, 2) for x in a],
          "PSI", round(value, 3), level)

# Step 3: the quality gate on one frozen holdout (MAE in hours, invented values)
holdout = {"baseline": 14.5, "champion": 9.17, "challenger": 8.92}
per_carrier = {"A": (12.0, 7.0, 6.9), "B": (15.0, 9.0, 8.8),  # (baseline, champion, challenger)
               "C": (18.0, 11.0, 11.8), "K": (11.0, 15.0, 13.0)}
checks = {"beats champion by >= 2%": holdout["challenger"] <= 0.98 * holdout["champion"],
          "beats baseline by >= 15%": holdout["challenger"] <= 0.85 * holdout["baseline"],
          "no carrier > 5% worse than champion": all(ch <= 1.05 * cp for _, cp, ch in per_carrier.values())}
for name, ok in checks.items():
    print("gate:", name, "PASS" if ok else "FAIL")
print("promote to shadow:", all(checks.values()))
print("carriers kept on the promise:", [c for c, (b, _, ch) in per_carrier.items() if ch >= b])

# Step 4: a reproducibility fingerprint for the training run
run = {"code": "git:4f2a9c1", "data_snapshot": "silver.shipments@snap-8812",
       "features": "eta_features:v7", "params": {"trees": 400, "depth": 6}, "seed": 11}
print("run fingerprint:", hashlib.sha256(json.dumps(run, sort_keys=True).encode()).hexdigest()[:16])
```

Output from a run with Python 3 on 2026-11-29:

```text
A train [0.53, 0.25, 0.16, 0.05] live [0.55, 0.23, 0.19, 0.03] PSI 0.019 ok
B train [0.54, 0.24, 0.17, 0.05] live [0.5, 0.25, 0.19, 0.06] PSI 0.007 ok
K train [0.54, 0.24, 0.17, 0.05] live [0.33, 0.23, 0.26, 0.18] PSI 0.312 ALERT
gate: beats champion by >= 2% PASS
gate: beats baseline by >= 15% PASS
gate: no carrier > 5% worse than champion FAIL
promote to shadow: False
carriers kept on the promise: ['K']
run fingerprint: 41bd7ec42c2442af
```

Then try:

1. Raise B's live mean from 9 hours in steps (`1 / 10`, `1 / 11`, ...) and find where it crosses
   the warn threshold.
2. Reduce every live sample from 800 to 50 values and rerun with seeds 1 to 4. What happens to PSI
   for A, whose distribution did not change?
3. Change `"depth": 6` to `7` and compare the fingerprint. Then reorder the keys in `run`. Which
   change alters the fingerprint, and why does `sort_keys=True` matter?

??? question "Hint: what the variations should show"
    A larger B mean shifts values into the upper bins, so PSI rises with the shift; in runs on
    2026-11-29 it was 0.036, 0.066, 0.11, and 0.175 for means of 10 to 13 hours, crossing 0.1 at
    about 12. With 50 samples, A's PSI ranged from 0.008 to 0.151 across seeds 1 to 4, one false
    "warn" for an unchanged carrier, which is why drift thresholds need enough data and persistence.
    Any pinned-input change alters the fingerprint; reordering keys does not, because the JSON is
    serialized with sorted keys before hashing.

## Knowledge check

1. Every unit test passes and nothing was deployed, yet the model's error has doubled over a month.
   Name two possible causes and the monitoring signal that distinguishes them.
2. Why does a quality gate compare champion and challenger on one frozen holdout instead of each
   model's own evaluation report?
3. Shadow evaluation of the ETA model needs only a week of traffic for a precise comparison, yet
   takes nearly two weeks. Why?
4. Why can a canary for the ETA scorer not be implemented with service-mesh traffic weights, and
   what replaces them?
5. Which item in a model card would have prevented the "undeclared consumer" failure, and who
   should read the card before a new version ships?

??? success "Answers"
    1. Data drift (inputs moved, visible in PSI) or concept drift (the input-outcome relationship
       changed: error rises on matured labels with little input shift). A broken feed is a third,
       caught by data validation.
    2. Holdouts differ in difficulty; scoring both on the same rows isolates the model difference.
    3. Sample size is ample after a week; label delay adds about 5 days before errors are known.
    4. It consumes events, not HTTP requests, and the split must be sticky per shipment across
       batch and online paths: a shipment-id hash inside both paths replaces traffic weights.
    5. A list of known consumers and the intended use; the consumers listed, plus the model owner
       and approver, review it before rollout.

## Architecture discussion questions

1. A second model is coming (the [recommendation engine exercise](../system-design-exercises/recommendation-engine.md)).
   Which MLOps components become shared platform services now, and which stay per model?
2. The data science team wants to retrain daily instead of weekly. What evidence would justify it,
   what does it change in the gate, shadow, and canary durations, and what does it cost?
3. Should the registry alias or a Git commit be the source of truth for "the model in production"?
   Argue both, considering audit, rollback, and the two serving paths.

## Summary

MLOps adds continuous training to CI and CD because ML behaviour depends on data and decays without
code changes. A pipeline validates data, builds features, trains, evaluates, and registers, with
registries and a tracker giving every model a lineage; reproducibility pins code, data, features,
environment, parameters, and seeds. CI/CD for ML adds data validation and per-slice quality gates.
Monitoring covers service, data, predictions, and outcomes; PSI measures data drift, only outcomes
reveal concept drift. Model cards carry governance; new models pass offline champion-challenger,
shadow, and sticky canary stages; the debt lens and maturity levels guide what to automate next.

## Related topics

- **Before:** [ML lifecycle](ml-lifecycle.md);
  [CI/CD pipeline design and deployment strategies](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md);
  [Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md)
- **Alongside:** [ML infrastructure](ml-infrastructure.md) — training and serving compute;
  [Classical machine learning](classical-machine-learning.md) — evaluation metrics;
  [Case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md) — skew
  checks, label delay, and a shadow-then-canary rollout for a request-path model;
  [Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md)
  — lineage and catalogs; [Kubernetes architecture and workloads](../containers-and-kubernetes/kubernetes-architecture-and-workloads.md)
  — where the open-source stack runs.
- **Next:** [AI infrastructure and LLMOps](../ai-infrastructure-and-llmops/index.md);
  [AI evaluation, observability, security, and governance](../ai-security-and-governance/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| D. Sculley et al., [Hidden Technical Debt in Machine Learning Systems](https://papers.nips.cc/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html) (NeurIPS 2015) | Research paper (ML-specific technical debt risk factors) | 2026-11-29 |
| Google Cloud Architecture Center, [MLOps: Continuous delivery and automation pipelines in machine learning](https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning) | Architecture guide (CI, CD, CT; maturity levels 0, 1, 2; feature store; validation) | 2026-11-29 |
| Eric Breck et al., [The ML Test Score: A Rubric for ML Production Readiness and Technical Debt Reduction](https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/) (IEEE Big Data 2017) | Research paper (28 tests and monitoring needs) | 2026-11-29 |
| Margaret Mitchell et al., [Model Cards for Model Reporting](https://arxiv.org/abs/1810.03993) (arXiv 1810.03993); Timnit Gebru et al., [Datasheets for Datasets](https://arxiv.org/abs/1803.09010) (arXiv 1803.09010) | Research papers (model and dataset documentation) | 2026-11-29 |
| Scott Lundberg and Su-In Lee, [A Unified Approach to Interpreting Model Predictions](https://papers.nips.cc/paper/2017/hash/8a20a8621978632d76c43dfd28b67767-Abstract.html) (NeurIPS 2017) | Research paper (SHAP additive feature attributions) | 2026-11-29 |
| MLflow, [Model Registry](https://mlflow.org/docs/latest/ml/model-registry/) and [Tracking](https://mlflow.org/docs/latest/ml/tracking/) | Official project documentation (lineage, versions, aliases; experiment runs) | 2026-11-29 |
| [Kubeflow Pipelines overview](https://www.kubeflow.org/docs/components/pipelines/overview/) and [Feast introduction](https://docs.feast.dev/) | Official project documentation (open-source pipelines and feature store) | 2026-11-29 |
| [What is Amazon SageMaker AI?](https://docs.aws.amazon.com/sagemaker/latest/dg/whatis.html); [What is Azure Machine Learning?](https://learn.microsoft.com/en-us/azure/machine-learning/overview-what-is-azure-machine-learning); [Introduction to machine learning on Gemini Enterprise Agent Platform](https://cloud.google.com/vertex-ai/docs/start/introduction-unified-platform) | Vendor documentation (platform names and capabilities) | 2026-11-29 |

## Review notes

- Canonical page for D20-T03. Depth: pipelines and stores, reproducibility, CI/CD tests, drift with
  a PSI example, per-slice gates, rollouts for an event-driven model, the debt lens, maturity.
  Defined only: explainability (no worked attribution), governance beyond model cards, A/B test
  design, and drift tests other than PSI (KS, chi-squared named only).
- Figures: pipeline and stores; maturity levels (Google Cloud's levels 0-2, paraphrased); ETA rollout.
- Product names were checked on owner documentation on 2026-11-29: AWS page titles read "... -
  Amazon SageMaker AI" (What is, Pipelines, Model Registry, Feature Store, Model Monitor, managed
  MLflow); Azure Learn titles for pipelines, managed feature store, model monitoring, MLflow, and
  model management; Google Cloud's `vertex-ai/docs` URLs redirect to Gemini Enterprise Agent
  Platform pages (Pipelines, Experiments, Feature Store, Model Monitoring; Model Registry on the
  introduction page). No limits or prices are quoted.
- New AtlasMart assumptions: gate thresholds (2% vs champion, 15% vs baseline, 5% per carrier), the
  challenger's invented MAEs (8.92 h overall; A, B, C, K; champion, promise, volumes, and carrier K
  reused from the classical ML page), validation rules (±20% volume, 0-720 h scan gaps), 6-hour standard deviation of paired error differences, 5-day delivery for
  label maturity, 7-day shadow and canary, 10% hash-based canary, canary guardrails (20%
  notifications, 10% flapping), PSI thresholds 0.1/0.2 with a two-week persistence rule, MAE ratio
  alerts 1.25×/1.5×, five monitored features per carrier.
- Lab output is from running the code as printed (seeded synthetic data).
