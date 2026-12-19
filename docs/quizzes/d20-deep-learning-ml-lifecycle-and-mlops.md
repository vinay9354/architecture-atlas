---
title: "Quiz: Deep learning, ML lifecycle, and MLOps (D20)"
description: "Twelve self-assessment questions across three levels for deep learning, the ML lifecycle, and MLOps, with hidden answers and links back to the pages."
domain: "Deep learning, ML lifecycle, and MLOps"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - ai-ml-foundations
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Deep learning, ML lifecycle, and MLOps (D20)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions follow
AtlasMart's delivery-ETA model from training through serving, gating, and monitoring, using the D20
pages' illustrative numbers; nothing here tests framework or platform names.

!!! abstract "Quiz facts"
    **Covers:** D20-T01 to D20-T04 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** Why did ReLU replace the sigmoid as the default activation in hidden layers? Use the numbers
behind the vanishing-gradient problem.

??? success "Answer"
    Backpropagation multiplies slopes layer by layer. A sigmoid's slope is at most 0.25, so ten
    sigmoid layers can shrink a gradient by up to 0.25^10, about 0.00000095, and the early layers
    barely learn. ReLU's slope is exactly 1 wherever the neuron is active, so the signal survives
    through deep stacks. Its weakness is dead neurons stuck at 0, which leaky ReLU and GELU avoid.
    ([Neural networks and deep learning](../ai-ml-foundations/neural-networks-and-deep-learning.md))

**2.** AtlasMart's ETA training set includes the newest shipments only if they left at least 14
days before the training cut-off. What trap does that rule avoid, and why does it matter?

??? success "Answer"
    Survivorship (censoring): shipments shipped last week that already have a label are only the
    fast ones, because the slow ones are still in transit. Training on them teaches the model that
    deliveries are faster than they are. A maturity cut-off means nearly every example has had time
    to reach its outcome; lost parcels are excluded and counted, not silently dropped. Detect it by
    comparing the training label distribution with live outcomes.
    ([ML lifecycle](../ai-ml-foundations/ml-lifecycle.md))

**3.** Distinguish data drift, concept drift, and model degradation. Which can you see immediately,
and why is outcome monitoring indispensable?

??? success "Answer"
    Data drift is a change in the input distribution; concept drift is a change in how inputs relate
    to the outcome (the same scan pattern now means a later delivery); degradation is the symptom,
    measured quality falling. Input and prediction distributions are visible immediately; quality
    is known only once labels arrive. Data drift does not always hurt a model, and concept drift can
    hurt it with no visible input change, so only outcomes prove quality.
    ([MLOps](../ai-ml-foundations/mlops.md))

**4.** Distinguish data parallelism from model parallelism, and say when each is used.

??? success "Answer"
    In data parallelism every worker holds the whole model and processes a different slice of each
    batch; gradients are averaged every step so the copies stay identical. In model parallelism the
    model itself is split across devices, by groups of layers (pipeline) or within a layer (tensor),
    because it does not fit on one device or one layer is too slow there. For classical and
    mid-sized models, data parallelism or one larger machine is the usual answer.
    ([ML infrastructure](../ai-ml-foundations/ml-infrastructure.md))

## Level 2 — Apply

**5.** Using the page's ticket phrase "parcel arrived damaged" (keys `[1, 0, 1, 0]`, `[0, 1, 0, 1]`,
`[1, 0, 0, 0]`; values `[4, 0]`, `[0, 4]`, `[2, 2]`; `d_k` = 4), compute the attention output for
"arrived", whose query is `[0, 1, 0, 1]`.

??? success "Answer"
    Scores q·k: parcel 0, arrived 2, damaged 0. Divide by √4 = 2: 0, 1, 0. Exponentials: 1, 2.718,
    1, summing to 4.718. Softmax weights: 0.212, 0.576, 0.212. Output: 0.212 × [4, 0] + 0.576 ×
    [0, 4] + 0.212 × [2, 2] ≈ [1.27, 2.73]. "Arrived" attends mostly to itself here because its
    query matches only its own key; a mask would be applied before softmax in a decoder.
    ([Neural networks and deep learning](../ai-ml-foundations/neural-networks-and-deep-learning.md))

**6.** For carrier B's "hours to first hub scan", the training shares across four bins are 0.40,
0.35, 0.20, and 0.05; last week's are 0.30, 0.35, 0.25, and 0.10. Compute the PSI and apply
AtlasMart's thresholds.

??? success "Answer"
    Terms (a − e) × ln(a ÷ e): −0.10 × ln(0.75) = 0.029; 0 × ln(1) = 0; 0.05 × ln(1.25) = 0.011;
    0.05 × ln(2) = 0.035. PSI ≈ 0.075, below the 0.1 warn threshold, so no action. The threshold
    values are AtlasMart assumptions to be calibrated against weeks where quality did or did not
    fall, and an alert needs 0.2 for two consecutive weeks because 60 checks a week cross lines by
    chance. ([MLOps](../ai-ml-foundations/mlops.md))

**7.** A slower feature store raises the ETA re-scorer's CPU time per event from 10 ms to 20 ms.
With 1 vCPU pods at a 70% target, how many pods do the 70/s peak and the 210/s sale-day peak need,
and what else must change?

??? success "Answer"
    Peak: 70 × 0.020 = 1.4 busy vCPU, ceil(1.4 ÷ 0.7) = 2 pods, still the two-replica floor.
    Sale day: 210 × 0.020 = 4.2 vCPU, ceil(4.2 ÷ 0.7) = 6 pods, above the HPA maximum of 4, so the
    maximum must rise and `scan-events` needs at least 6 partitions (a consumer group cannot use more
    consumers than partitions). If the extra 10 ms were waiting rather than CPU, CPU would understate
    load: scale on consumer lag either way.
    ([ML infrastructure](../ai-ml-foundations/ml-infrastructure.md))

**8.** A new ETA challenger scores the page's invented values except carrier C, which improves to
11.5 h. Run the quality gate: overall MAE, the three checks, and which carriers the model serves.

??? success "Answer"
    Overall: (600k × 6.9 + 450k × 8.8 + 300k × 11.5 + 90k × 13.0 + 360k × 9.0) ÷ 1.8M = 15.96M ÷
    1.8M ≈ 8.87 h. Beats champion by 2%: 8.87 ≤ 8.99, pass. Beats baseline by 15%: 8.87 ≤ 12.33,
    pass. No carrier more than 5% worse: C's 11.5 ≤ 11.55, pass (narrowly). It is registered and
    enters a 7-day shadow. Carrier K (13.0 h against its 11.0 h promise) stays on the promise.
    ([MLOps](../ai-ml-foundations/mlops.md))

## Level 3 — Architect

**9.** The ETA tree model has plateaued. Design how deep learning could improve it without
replacing the trees.

??? success "Answer"
    A strong answer contains: **decision**, a small recurrent or transformer encoder turns each
    shipment's scan sequence into an embedding, added as extra columns to the trees, which stay the
    decision-maker; **drivers**, explainability and CPU serving for the trees, raw sequences for the
    encoder; **trade-offs**, embeddings versioned with their encoder and recomputed on retrain,
    shared preprocessing against skew, possibly GPU training; **what would change it**, no measured
    gain over the trees on the same held-out weeks and per carrier.
    ([Neural networks and deep learning](../ai-ml-foundations/neural-networks-and-deep-learning.md))

**10.** Customer service wants a second model: the probability that a shipment will lead to a
"where is my order?" contact, so agents can contact customers first. Frame it and design its
serving and monitoring.

??? success "Answer"
    A strong answer contains: **framing**, agents decide whom to contact proactively, using a contact
    probability, judged by fewer contacts per 1,000 orders; baseline: "ETA past the promise";
    **serving**, a nightly batch list is enough, so no online path and no always-on floor;
    **monitoring**, the label is a contact that proactive outreach prevents: a feedback loop, so
    keep a held-out group uncontacted and log who was contacted; **retirement**, a written criterion
    against the baseline. ([ML lifecycle](../ai-ml-foundations/ml-lifecycle.md))

**11.** Finance notes that the ETA model's always-on online scorer (1,460 CU) is about 85% of its
monthly cost. Should AtlasMart move to hourly micro-batches?

??? success "Answer"
    A strong answer contains: **the question**, which decisions need seconds of freshness (the
    "running late" notice and shown date, which already change only on a 1-day move); **options**,
    hourly micro-batch (most cost removed, ETAs up to an hour stale), 0.5 vCPU pods (two still carry
    the 70/s peak at 70%), or the model as a library in the Event Processor (coupled releases);
    **trade-off**, freshness and independence against cost; **what would change it**, measured
    customer or contact impact of hour-old ETAs. ([ML lifecycle](../ai-ml-foundations/ml-lifecycle.md)
    and [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md))

**12.** The recommendation service needs a real-time "recommended for you" model endpoint (185
requests per second at peak) that looks up user features per request. Design its scaling and
protection.

??? success "Answer"
    A strong answer contains: **scaling**, an I/O-bound server saturates at low CPU, so scale on
    in-flight requests per replica with latency against the SLO, not CPU; a replica floor that covers
    cold start (startup probes); **fallback**, best sellers on timeout; **security**, authenticated
    workload identities only, no public route, per-caller rate limits and minimal outputs against
    extraction, artifacts signed and loaded by digest, EU-only (C-4); **what would change it**, a GPU
    model, which adds accelerator utilization as a signal.
    ([ML infrastructure](../ai-ml-foundations/ml-infrastructure.md))

## Scoring yourself

- 10-12 explained without opening the answers: move on to the generative AI and LLM quiz.
- 6-9: reread the pages linked in the answers you missed, then run the in-page lab
  [drift check, quality gate, and run fingerprint](../ai-ml-foundations/mlops.md#hands-on-lab-drift-check-quality-gate-and-run-fingerprint).
- Under 6: start again from [ML lifecycle](../ai-ml-foundations/ml-lifecycle.md) and follow its
  worked example end to end, then do the
  [sizing a scorer](../ai-ml-foundations/ml-infrastructure.md#hands-on-lab-sizing-a-scorer-and-choosing-a-scaling-signal)
  lab before returning to [Neural networks and deep learning](../ai-ml-foundations/neural-networks-and-deep-learning.md).

## Review notes

- Question 8 depends on the MLOps page's gate thresholds (2%, 15%, 5%) and invented challenger
  values, and on the classical ML page's carrier volumes; recheck if either is re-tuned.
- Question 7 depends on the infrastructure page's E1 (10 ms), E4 (1 vCPU, 70%), and HPA 2-4; the
  20 ms figure is a quiz-only scenario.
- Question 11 cites the lifecycle page's 1,460 CU floor and 85% share of about 1,718 CU; the
  infrastructure page totals 1,671 CU (87%), a difference that page explains. The answer avoids
  depending on either total.
- The lifecycle and infrastructure pages describe the same ETA serving design with different
  details (nightly batch at 05:30 versus 02:00, `eta-updated` versus `eta-predictions`, `as_of`
  versus `features_as_of`); no question depends on them.
