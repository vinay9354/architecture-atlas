---
title: "Quiz: AI and machine learning foundations (D19)"
description: "Twelve self-assessment questions across three levels for AI and ML foundations, with hidden answers and links back to the pages."
domain: "AI and machine learning foundations"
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

# Quiz: AI and machine learning foundations (D19)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use
AtlasMart's delivery-ETA model and the other candidate ML problems from the D19 pages, with the
pages' invented evaluation figures; nothing here tests library names or versions.

!!! abstract "Quiz facts"
    **Covers:** D19-T01 to D19-T03 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** AtlasMart's first learned ETA is a lookup table: the average actual transit time per
combination of carrier, origin, destination, service level, and weekday. Why is that machine
learning, while the rule "carrier B adds two days at weekends" is not?

??? success "Answer"
    The table's values are fitted from labelled examples (delivered shipments with actual times) and
    generalize to new shipments: induction from data, just without scan history. The weekend rule is
    written by a person from what they know, which is symbolic AI applied by deduction. The
    distinction is where the behaviour comes from, not how complex it is; both must still beat the
    carrier's promise on the same held-out weeks.
    ([AI, ML, and learning paradigms](../ai-ml-foundations/ai-ml-and-learning-paradigms.md))

**2.** Self-supervised and unsupervised learning both train without human labels. What separates
them, and how does transfer learning use the result of self-supervision?

??? success "Answer"
    Unsupervised learning finds structure in inputs alone (clusters, outliers) with no answer to
    predict. Self-supervised learning manufactures labels from the data itself by hiding part of an
    input and predicting it (a masked word, the next product in a session), so it can learn from far
    more data than anyone could label. Transfer learning then adapts those learned representations to
    a new task with a much smaller labelled set, such as a few thousand routed tickets.
    ([AI, ML, and learning paradigms](../ai-ml-foundations/ai-ml-and-learning-paradigms.md))

**3.** What are the validation set and the test set each for, why is the test set used only once,
and why does the ETA model split by time rather than at random?

??? success "Answer"
    The validation set compares models and settings, so it is looked at often and slowly becomes
    "seen"; the test set estimates final performance once per release decision, because picking the
    best of many tries against it inflates the score. The ETA model predicts the future, so a random
    split would put the same week's disruptions in training and test. Training holds only shipments
    delivered before the cut-off, as on a real training day.
    ([Classical machine learning](../ai-ml-foundations/classical-machine-learning.md))

**4.** Vector search systems often normalize every vector to length 1 and then rank by the plain
dot product. Why is that equivalent to cosine similarity, and when would you not want it?

??? success "Answer"
    Cosine is the dot product divided by both lengths; once lengths are 1, it is just the dot
    product, which is cheaper. For unit vectors Euclidean distance ranks the same way too, since
    `|a − b|² = 2 − 2 × cos(a, b)`. Do not use it when magnitude carries meaning (how much, not
    just what kind, such as a loyal customer versus a one-off buyer), and handle all-zero vectors,
    for which cosine is undefined.
    ([Math for machine learning](../ai-ml-foundations/math-for-machine-learning.md))

## Level 2 — Apply

**5.** A late-delivery alert is tested on 1,000 shipments, 100 of them actually late. It flags 150,
of which 80 are really late. Compute accuracy, precision, recall, and F1, and say what accuracy
hides here.

??? success "Answer"
    TP = 80, FP = 70, FN = 20, TN = 900 − 70 = 830. Accuracy = (80 + 830) ÷ 1,000 = 91%.
    Precision = 80 ÷ 150 ≈ 0.53; recall = 80 ÷ 100 = 0.80; F1 = 2 × 0.53 × 0.80 ÷ 1.33 ≈ 0.64.
    Always answering "on time" scores 90% while catching nothing, so accuracy barely separates the
    model from uselessness on imbalanced classes. Set the threshold from the cost of a missed late
    parcel versus a wasted review.
    ([Classical machine learning](../ai-ml-foundations/classical-machine-learning.md))

**6.** Five ETA errors (actual minus predicted, hours) are 1, −2, 0, 3, and 30. Compute the mean,
median, MAE, median absolute error, and RMSE, and say which numbers describe the typical customer.

??? success "Answer"
    Mean = 32 ÷ 5 = 6.4 h; median = 1 h (sorted −2, 0, 1, 3, 30). MAE = (1 + 2 + 0 + 3 + 30) ÷ 5 =
    7.2 h; median absolute error = 2 h. RMSE = √((1 + 4 + 0 + 9 + 900) ÷ 5) = √182.8 ≈ 13.5 h. The
    median and median absolute error describe the typical customer; the mean and RMSE are driven by
    the one 30-hour miss (900 of the 914 squared-error total). Report several numbers, never one.
    ([Math for machine learning](../ai-ml-foundations/math-for-machine-learning.md))

**7.** The ETA lookup table has 10,080 combinations and about 21.9 million labelled rows. A planner
asks to add hour of dispatch (24 values) as another key. What happens to the table, and what does
that tell you about the next approach?

??? success "Answer"
    10,080 × 24 = 241,920 cells, so the average falls from about 2,170 rows per cell to
    21,900,000 ÷ 241,920 ≈ 90, and many cells will hold far fewer or none; sparse cells fall back to
    the promise or give noisy averages. Every new key multiplies the cells. Gradient-boosted trees
    handle interactions between categories and numbers (including scan gaps) without enumerating
    combinations, which is why they are the next rung of the ladder.
    ([AI, ML, and learning paradigms](../ai-ml-foundations/ai-ml-and-learning-paradigms.md))

**8.** In the ETA test month, carrier K's 90,000 shipments score MAE 15.0 h with the model against
11.0 h with the carrier promise. If the ETA service serves the promise for K, what are the new
overall MAE and within-±1-day share?

??? success "Answer"
    The model's total absolute error is 16.5M hours. Replace K's 90k × 15 = 1.35M with 90k × 11 =
    0.99M: 16.14M ÷ 1.8M ≈ 8.97 h (from 9.2). Within ±1 day: the model's 1,659.3k minus K's 78% ×
    90k = 70.2k, plus K's baseline 90% × 90k = 81k, gives 1,670.1k ÷ 1,800k ≈ 92.8% (from 92.2%).
    A per-segment fallback improves the total and, more importantly, stops K's customers getting
    worse estimates than before. ([Classical machine learning](../ai-ml-foundations/classical-machine-learning.md))

## Level 3 — Architect

**9.** Operations want "AI" to decide how many temporary pickers to schedule per warehouse shift.
Choose an approach and justify it.

??? success "Answer"
    A strong answer contains: **decision**, rules around models around optimization: a supervised
    demand forecast (classical ML on tabular history with calendar and lag features) feeding an
    optimization that picks staffing under shift and cost constraints, with rules guarding the
    output; **drivers**, the objective and constraints can be written down, while demand must be
    learned; **trade-off**, two components to operate, each beating a baseline (same week last year);
    **what would change it**, too little history, or stable demand that a lookup table already meets.
    ([AI, ML, and learning paradigms](../ai-ml-foundations/ai-ml-and-learning-paradigms.md))

**10.** Design the promotion gate a new weekly ETA model must pass before customers see its
estimates.

??? success "Answer"
    A strong answer contains: **offline**, a time-based split with the test month used once, the
    carrier promise as baseline on the same rows, MAE plus the share delivered after the predicted
    window (the costly direction), and no carrier with enough volume worse than its own baseline;
    **online**, shadow scoring then a canary per carrier; **fallback**, the promise per segment,
    recorded with each ETA; **trade-off**, slower releases and some good models held back; **what
    would change it**, label delay or volume too small for per-segment gates.
    ([Classical machine learning](../ai-ml-foundations/classical-machine-learning.md))

**11.** The recommendation service will find similar products by comparing embedding vectors.
Choose the similarity measure and the search approach, using the page's illustrative 50,000
products, 64 dimensions, and 185 searches per second at peak.

??? success "Answer"
    A strong answer contains: **decision**, normalize embeddings once and rank by dot product (cosine,
    since taste is direction, not volume), with precomputed or indexed neighbours rather than a scan;
    **drivers**, brute force is 50,000 × 64 = 3.2 million multiply-adds per search, about 592 million
    per second at 185/s; **trade-off**, an index or precomputation trades freshness or exactness for
    cost; **edge cases**, zero vectors for new customers fall back to best sellers; **what would
    change it**, a catalogue small enough to scan, or magnitude that matters.
    ([Math for machine learning](../ai-ml-foundations/math-for-machine-learning.md))

**12.** A data scientist proposes replacing the gradient-boosted ETA model with a neural network
reading raw scan sequences. What would you require before agreeing?

??? success "Answer"
    A strong answer contains: **default**, keep boosted trees, because the inputs are tabular, they
    train on CPU (no GPUs are planned in production), and they explain per feature; **evidence
    required**, the network beats the trees on the same held-out weeks, overall and per carrier,
    with no leakage from post-prediction scans; **costs weighed**, GPU training, lower
    explainability, new serving and on-call; **what would change it**, raw inputs carrying signal
    the features cannot (label photos, free-text scan notes) and a measured gain worth that cost.
    ([AI, ML, and learning paradigms](../ai-ml-foundations/ai-ml-and-learning-paradigms.md) and
    [Classical machine learning](../ai-ml-foundations/classical-machine-learning.md))

## Scoring yourself

- 10-12 explained without opening the answers: move on to the deep learning, ML lifecycle, and
  MLOps quiz.
- 6-9: reread the pages linked in the answers you missed, then run the in-page lab
  [baselines, two models, and a confusion matrix](../ai-ml-foundations/classical-machine-learning.md#hands-on-lab-baselines-two-models-and-a-confusion-matrix).
- Under 6: start again from [AI, ML, and learning paradigms](../ai-ml-foundations/ai-ml-and-learning-paradigms.md),
  then work through every worked number on [Math for machine learning](../ai-ml-foundations/math-for-machine-learning.md)
  by hand before running its lab.

## Review notes

- Question 8 depends on the classical ML page's invented per-carrier table (totals 16.5M hours and
  1,659.3k within ±1 day); recheck if that table is re-tuned.
- Question 7 uses the paradigms page's 10,080 combinations and 21.9 million rows; the 24-value
  dispatch-hour key is a quiz-only scenario.
- Question 11 uses the math page's 64-dimensional embedding, which that page labels as an
  illustration, not a design decision for the recommendation exercise.
- Questions 5 and 6 use new invented numbers in the shape of the pages' examples; they are not
  AtlasMart facts.
