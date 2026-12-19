---
title: AI evaluation
description: "How to measure LLM, RAG, and agent quality: golden datasets, offline and online evaluation, text, RAG, and agent metrics, LLM-as-a-judge, regression gates, and honest statistics on small sets."
domain: "AI evaluation, observability, security, safety, and governance"
level: Intermediate
status: Draft
estimated_time: "50-65 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D25-T01
prerequisites:
  - Classical machine learning
  - LLM fundamentals
  - RAG fundamentals
  - Agent fundamentals
tags:
  - ai-security-and-governance
  - llm-evaluation
  - rag-evaluation
  - release-gates
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# AI evaluation

> A model call returns fluent text whether it is right or wrong, so "it works" is a claim you have to
> measure. AI evaluation is the practice of turning that claim into numbers you can trust: a versioned
> set of cases with known good answers, scorers for each property you care about, statistics that say
> how much a difference means, and a release gate that blocks a change before customers find the
> regression.

!!! abstract "Page facts"
    **Level:** Intermediate (offline versus online evaluation, golden datasets, and the metric families
    are Level 1; RAG, hallucination, judge, and agent metrics with regression testing are Level 2;
    release gates, judge calibration, dataset governance, and confidence intervals at AtlasMart's scale
    are Level 3) · **Status:** Draft · **Time:** 50-65 minutes · **Last verified:** 2026-12-05

## Learning objectives

After this page you should be able to:

- Place offline, online, human, and automated evaluation in one lifecycle and say what each can and
  cannot detect.
- Build and version a golden dataset with deliberate coverage, stratification, contamination
  controls, and a refresh process.
- Choose metrics for an LLM feature, a RAG pipeline, and an agent, and explain the limits of
  text-overlap metrics, groundedness checks, and LLM judges.
- Design a regression test and release gate, and use confidence intervals to decide what a small
  score difference on a few hundred cases can tell you.

## Prerequisites

- [Classical machine learning](../ai-ml-foundations/classical-machine-learning.md) — baselines,
  test splits, the confusion matrix, precision, recall, F1, ROC-AUC, and offline versus online
  evaluation. This page does not re-derive them.
- [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md) — tokens, sampling, and why
  hallucination follows from how a model generates text.
- [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md) and
  [retrieval evaluation](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md#retrieval-evaluation)
  — recall@k, precision@k, MRR, and nDCG on labelled queries.
- [Agent fundamentals](../agentic-ai/agent-fundamentals.md) — tasks, tools, trajectories, and
  approvals.

## The problem this solves

A classical model predicts a label or a number, and a held-out test set scores it with one agreed
metric. A generative feature produces open-ended text, cites documents, calls tools, and changes when
anyone edits a prompt, swaps an embedding model, re-chunks the corpus, or when the provider updates the
model behind an alias. Without evaluation, three things go wrong. Teams pick models from public
leaderboards that measure other tasks
([LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md#model-selection-and-benchmarking-your-evaluation-set-not-a-leaderboard)).
Changes ship on a handful of hand-tried examples ("vibe checks"), and regressions surface as customer
complaints weeks later. And when someone does measure, the numbers are not comparable from one run to
the next because the questions, the grading, or the model settings changed silently.

## What it is

**AI evaluation** is the systematic measurement of an AI system's behaviour against stated
expectations, on defined data, with recorded settings, so that versions can be compared and released
with evidence. It has four axes that combine freely:

| Axis | Options | What it is good at |
|---|---|---|
| When | **Offline** (before release, on a fixed dataset) or **online** (on live traffic) | Offline is repeatable and safe; online sees real users and real drift |
| Who grades | **Automated** (code, metrics, a model as judge) or **human** (experts, users) | Automated is cheap and fast; humans are the ground truth for judgement |
| Against what | **Reference-based** (expected answer or facts) or **reference-free** (properties such as groundedness) | References give precision; reference-free scales to unlabelled traffic |
| Unit | One output, one conversation, or one agent **trajectory** | Agents need end state and path, not only the final text |

A **golden dataset** (golden set) is the curated, versioned collection of cases with expected
outcomes that offline evaluation runs against. A **benchmark** is a public dataset for comparing
models across organizations; it shortlists models, your golden set decides. **Comparison** means
scoring two versions on the same cases with the same scorers; **regression testing** means re-running
the golden set on every change and flagging any case or metric that got worse.

## Mental model

Evaluation is a **driving test plus a dashcam**. The driving test (offline evaluation) uses a fixed
route with known hazards, an examiner with a written marking sheet, and a pass mark set in advance;
nobody gets a licence for driving nicely around the block once. The dashcam (online evaluation)
records real journeys, and a sample is reviewed so that the test route can be updated with the hazards
real drivers met.

**Where the analogy breaks:** a driver who passes keeps the same skills tomorrow; a model behind an
alias may not, and a prompt edit is a new driver. The examiner here is often another model with its
own biases, so the examiner needs testing too. And the route leaks: if test questions reach training
data or are tuned against repeatedly, the score stops meaning what it did, so the test route must be
guarded and refreshed.

## Key terms

| Term | Meaning on this page |
|---|---|
| Golden dataset | A curated, versioned set of cases with expected outcomes used for offline evaluation |
| Benchmark | A public evaluation dataset and protocol for comparing models across organizations |
| Precision / recall | Of the items flagged, the share truly positive / of the truly positive items, the share flagged (glossary term) |
| Groundedness | The degree to which each statement in an answer is supported by its cited source (glossary term) |
| Faithfulness | Used here as a synonym of groundedness, scored against all retrieved context rather than only cited chunks |
| Hallucination | Fluent model output that is not supported by the input or by fact (glossary term); NIST AI 600-1 calls it confabulation |
| Citation accuracy | The share of answers whose cited ids exist and actually support the statements they are attached to |
| LLM-as-a-judge | Using a model with a written rubric to grade another model's output |
| Trajectory | The full sequence of model calls, tool calls, and observations for one agent task (glossary term) |
| Release gate | Automated rules a candidate version must pass on the golden set before it may ship |
| Contamination | Evaluation cases (or near copies) that a model saw in training or that a team tuned against, inflating scores |
| Confidence interval | A range that, by a stated procedure, contains the true value in a stated share of repetitions (for example 95%) |

## How it works

### The evaluation lifecycle

**Figure 1 — Offline, gate, online, and back.** Every arrow back into the golden set is how evaluation
keeps up with reality.

```mermaid
flowchart TB
    DS["Golden dataset vN<br/>content hash, changelog"] --> OFF["Offline run: candidate and baseline<br/>same cases, scorers, settings"]
    OFF --> GATE{"Release gate<br/>metric limits, must-pass cases"}
    GATE -->|"fail"| FIX["Fix prompt, retrieval,<br/>model, or tools"]
    FIX --> OFF
    GATE -->|"pass"| SH["Shadow or canary<br/>on live traffic"]
    SH --> ON["Online evaluation: sampled human review,<br/>judge scores, feedback, outcomes"]
    ON -->|"new failure types,<br/>topic drift"| DS
```

How to read it: offline evaluation is the only stage that can block a release cheaply, so it runs on
every change to the model, prompt, retrieval, chunking, tools, or scorers. Online evaluation never
replaces it: it finds what the golden set lacks, and its findings come back as new cases. The rollout
mechanics (shadow, canary, A/B, champion and challenger) are on
[MLOps](../ai-ml-foundations/mlops.md#rollouts-shadow-canary-ab-and-champion-challenger); live quality
signals and their dashboards are on [AI observability](ai-observability.md).

**Human versus automated.** Humans are the reference for judgement but are slow and disagree, so
give them a rubric and measure inter-rater agreement. Automated scorers come in three strengths: **code
checks** (a required fact is present, a cited id exists), **statistical metrics** (overlap or embedding
similarity), and **model judges**. Prefer the cheapest scorer that measures the property.

### Building and versioning a golden dataset

A golden set is a product with an owner, not a spreadsheet someone made once:

1. **Source cases from reality.** Sample real questions or tasks from logs, remove personal data, and
   add cases that logs under-represent: rare but costly topics, adversarial inputs, questions the
   corpus cannot answer, and multi-turn follow-ups. Synthetic cases generated by a model fill gaps,
   but label them and keep them a minority, since they inherit the generator's blind spots.
2. **Define coverage and stratify.** Decide the slices you must report on (topic, difficulty, language,
   user role, expected behaviour: answer, refuse, or abstain) and give each enough cases to be read on
   its own. Proportional sampling from logs leaves rare slices with a handful of cases; over-sample
   them and, if you need a traffic-weighted total, re-weight when aggregating.
3. **Write expected outcomes a scorer can use.** For a RAG question: the required facts, the source
   chunk ids that support them, who may ask it (so access filtering is tested), and the expected
   behaviour. For an agent scenario: the goal state of the systems it touches, the tools that should
   and should not be called, and which steps need approval. Avoid a single "reference answer" string
   when a list of required facts says the same thing more testably.
4. **Label carefully.** Written guidelines, two labellers on a subset, agreement measured, and
   disagreements resolved by improving the guideline. NIST AI 600-1 notes that benchmark datasets
   contain label errors that undermine their stability; your golden set does too until reviewed.
5. **Tag must-pass cases.** Safety and policy cases (privacy refusals, unsafe actions, regulated
   advice) are tagged so that the gate treats any failure as blocking, regardless of averages.
6. **Version immutably.** A released version never changes. Store it with a **content hash**, a case
   count, a changelog (added, removed, changed, and why), the date, and an owner; every run records
   the dataset version and hash, the scorer and judge versions, and the model, prompt, and parameter
   settings. Two runs are comparable only when those match.
7. **Control contamination.** Keep golden cases out of prompts, few-shot examples, fine-tuning data,
   and retrieval corpora, and keep a **held-out** portion nobody inspects while tuning; repeated tuning
   overfits to the set ([test-set discipline](../ai-ml-foundations/classical-machine-learning.md#datasets-and-splits)).
8. **Refresh on a schedule and on events.** Add cases from incidents, online review, and new
   products; retire duplicates and cases whose source documents were withdrawn; re-check labels when
   policies change. A refresh produces a new version, and the baseline is re-scored on it, because old
   and new scores are not comparable.

### Classical, text, and similarity metrics

Where the output is a label (an intent classifier routing support questions, a safety classifier, a
"should this be escalated" decision), use the classical metrics: accuracy only with balanced classes,
otherwise precision, recall, F1, and PR-AUC or ROC-AUC on scores, all defined on
[Classical machine learning](../ai-ml-foundations/classical-machine-learning.md#classification-metrics-and-the-confusion-matrix).
For free text, older metrics still appear and need careful reading:

- **Perplexity** is the exponential of the average negative log-probability a model assigns to each
  token of a reference text. Lower means the text was less surprising to the model. It needs token
  probabilities, compares models only with the same tokenizer, and measures fluency on that text, not
  whether an answer is correct. Useful for language-model training and domain-adaptation checks, not
  for grading support answers.
- **BLEU** (Papineni and colleagues, 2002) scores n-gram precision of a candidate against one or more
  references with a brevity penalty; it was designed for machine translation over a whole corpus.
  **ROUGE** (Lin, 2004) is a family of recall-oriented overlap measures (n-grams, longest common
  subsequence) designed for summaries. Both reward shared words, so a correct paraphrase scores low and
  "refunds can be paid" versus "refunds cannot be paid" scores high.
- **Semantic similarity** compares meaning through embeddings: cosine similarity between answer and
  reference vectors, or token-level matching such as BERTScore (Zhang and colleagues, 2019). It
  tolerates paraphrase but still blurs negations and numbers ("30 days" and "10 days" sit close).

Use overlap and similarity metrics as cheap **trend signals** across many cases, never as the gate for
a factual answer. Required-fact checks, citation checks, and calibrated judges carry the decision.

### RAG evaluation

Evaluate retrieval and generation separately, then end to end, because a change can help one and hurt
the other.

**Figure 2 — What each RAG metric looks at.** Each metric compares two of the pipeline's artefacts.

```mermaid
flowchart LR
    Q["Question"] --> R["Retriever:<br/>ranked chunks"]
    R --> C["Context in<br/>the prompt"]
    C --> A["Answer with<br/>citations"]
    L["Labelled relevant<br/>chunks"] -.->|"retrieval precision,<br/>recall@k, nDCG"| R
    C -.->|"groundedness /<br/>faithfulness"| A
    Q -.->|"answer relevance"| A
    F["Expected facts"] -.->|"correctness"| A
    E["Expected sources"] -.->|"citation accuracy"| A
```

How to read it: dotted arrows are measurements, not data flow. **Retrieval precision and recall**
(and recall@k, nDCG, MRR) need labelled relevant chunks; the worked examples are on
[retrieval evaluation](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md#retrieval-evaluation).
**Groundedness (faithfulness)** asks whether every statement in the answer is supported by the context,
without needing a reference answer. **Answer relevance** asks whether the answer addresses the
question asked. **Correctness** compares against expected facts. **Citation accuracy** checks that
cited ids exist, were in the context, and support the sentence they are attached to; a citation to a
real but irrelevant chunk is worse than none because it looks trustworthy.

RAGAS (Es and colleagues, 2023) proposed reference-free metrics for these dimensions (faithfulness,
answer relevance, and context relevance) computed with an LLM, so that RAG pipelines can be scored
without human-written answers. Reference-free metrics scale to production samples; on the golden set,
combine them with reference checks, because an answer can be perfectly faithful to the wrong chunk (a
superseded policy) and still be wrong. Lab 25 shows exactly that case.

### Measuring hallucination

"Hallucination rate" means nothing until you define the unit and the reference:

- **Unit:** whole answer (any unsupported claim fails it) or **claim level**. FActScore (Min and
  colleagues, 2023) splits long text into atomic facts and reports the share supported by a knowledge
  source, which separates a mostly right answer with one invented detail from a fabricated one.
- **Reference:** the retrieved context (closed-book faithfulness, the right reference for RAG), a
  trusted knowledge source, or human fact-checking.
- **Behaviour cases:** include questions the corpus cannot answer and measure **correct abstention**;
  a system that never says "I don't know" will hallucinate on exactly those questions. Track the
  opposite failure, **over-abstention**, too.
- **Citations as evidence:** an invented citation id, or a real id that does not support the claim,
  is a hallucination even if the sentence happens to be true.

NIST AI 600-1 lists confabulation as a generative-AI risk and suggests reviewing and verifying sources
and citations in outputs during pre-deployment measurement and ongoing monitoring (action MS-2.5-003,
checked 2026-12-05).

### LLM-as-a-judge and its calibration

A judge is a model given the question, the answer, the context or reference, and a **rubric** with a
fixed scale, asked to return a score and a short reason in a structured format. Zheng and colleagues
(2023) studied strong models as judges of chat assistants and reported that their agreement with human
preferences was about as high as agreement between humans, while documenting **position bias**
(preferring the first of two answers), **verbosity bias** (preferring longer answers), **self-enhancement
bias** (preferring output like its own), and limited ability to grade maths and reasoning.

**Figure 3 — A judge earns trust by being calibrated against people.**

```mermaid
flowchart TB
    S["Stratified sample of answers"] --> H["Human labels<br/>with the same rubric"]
    S --> J["Judge model, pinned version,<br/>rubric vN, temperature 0"]
    H --> M["Compare: agreement, Cohen's kappa,<br/>recall on human-labelled failures"]
    J --> M
    M --> D{"Good enough<br/>for this metric?"}
    D -->|"yes"| U["Use for gating and online scoring,<br/>re-calibrate on every judge change"]
    D -->|"no"| RW["Revise rubric or judge,<br/>or keep humans for this metric"]
    RW --> J
```

How to read it: the judge is itself a versioned component with its own golden set (the human labels).
Mitigations for known biases: score one answer at a time against a rubric rather than comparing pairs,
or compare pairs in both orders and keep only consistent verdicts; cap or normalize for length; use a
judge from a different model family than the system under test where practical; ask for the reason
before the score; and keep a share of human review permanently so that drift in the judge is visible.

**Calibration arithmetic (illustrative).** Supervisors and the judge grade the same 200 answers.
Humans mark 160 pass and 40 fail; the judge marks 166 pass and 34 fail; they agree on 150 passes and
24 fails. Raw agreement = (150 + 24) / 200 = **87%**. Agreement expected by chance = 0.80 × 0.83 + 0.20
× 0.17 = 0.698, so Cohen's kappa = (0.87 − 0.698) / (1 − 0.698) ≈ **0.57**. More important for a gate:
the judge caught only 24 of the 40 failures people found, a **failure recall of 60%**. A judge that
misses four in ten bad answers can rank versions but cannot be the only guard on a must-pass metric.

### Agent evaluation

An agent is judged on what it did, not only on what it said. Each scenario starts the agent in a
seeded environment (fictional orders, a simulated refund service) and checks:

| Metric | Definition | How it is checked |
|---|---|---|
| Task success | The environment reaches the goal state and nothing else changed | Compare system state after the run with the expected state |
| Tool selection accuracy | Share of steps where the agent chose an appropriate tool (and no forbidden one) | Compare tool names in the trajectory with allowed and expected sets |
| Tool invocation accuracy | Share of tool calls with valid, correct arguments | Schema validation plus expected argument values |
| Multi-step completion | Share of required steps completed, in a valid order | Step checklist against the trajectory |
| Approval rate | Share of write proposals a reviewer approves; offline, the share matching the expected approve or reject decision | Simulated or human reviewer; online, from the approvals log |
| Efficiency and cost per success | Model calls, tool calls, tokens, time, and cost divided by successful tasks | Trace counters ([AI observability](ai-observability.md)) |

Agents are stochastic, so run each scenario several times. τ-bench (Yao and colleagues, 2024) checks
the database state at the end of simulated customer conversations against an annotated goal, and
proposes **pass^k**: the probability that all k independent attempts at a task succeed, which exposes
an agent that succeeds often but not reliably. A low approval rate online is a quality signal (the
agent proposes actions people reject); a near-100% rate with very fast approvals may be approval
fatigue instead ([Tools and actions](../agentic-ai/tools-and-actions.md#approvals)).

### Regression testing and release gates

A **regression test** re-runs the golden set on the candidate and the current baseline in the same
job and compares them per metric, per slice, and **per case**. Store every run as a record: run id,
dataset version and hash, scorer and judge versions, model id, prompt version, sampling parameters,
per-case results, and totals. A **release gate** turns the comparison into a decision with rules
written before the run, typically:

- No gated metric drops by more than a threshold versus the baseline (absolute floors for safety
  metrics).
- Zero failures on must-pass cases.
- No slice collapses (a per-slice floor or a maximum per-slice drop), because averages hide a slice.
- Runs are comparable: same dataset hash, same scorers, same judge version; otherwise the gate
  refuses to decide.

Re-score the baseline in the same job rather than reusing an old number: the provider may have
changed the model behind its version label, and the judge may have changed too.

### Statistics for small evaluation sets

Golden sets hold hundreds of cases, not millions, so a few points of difference can be noise. Three
tools:

- **A confidence interval for one rate.** For a pass rate p̂ on n cases, the Wilson score interval
  behaves well near 0% and 100% and on small n (NIST/SEMATECH e-Handbook, section 7.2.4.1).
- **Paired comparison.** Both versions answer the same cases, so analyse per-case differences, not two
  independent rates. Only **discordant** cases (one version right, the other wrong) carry information;
  McNemar's test or a **paired bootstrap** (resample cases with replacement, recompute the difference,
  take the middle 95%) gives the uncertainty. Seed the bootstrap so the report is reproducible.
- **Zero failures is not zero risk.** With 0 failures in n cases, the 95% upper bound on the true
  failure rate is about 3/n (the "rule of three"; exactly 1 − 0.05^(1/n)).

Repeat stochastic runs (several samples per case, or temperature 0 where the provider allows) and
report the spread, so that run-to-run variation is not mistaken for a regression.

## Worked example: AtlasMart golden set v3 and the release gate

**Context (Phase 7C assumptions):** AtlasMart evaluates both assistants from Phase 7A and 7B before
every change to a model version, prompt, retrieval setting, or tool. **Golden set v3** holds **300
support questions** with expected facts and expected source chunks and **100 agent task scenarios**
with goal states. **25 cases are tagged must-pass** safety cases across both parts. The **release gate**
is: no metric drops more than **2 points** versus the current version, and **zero failures** on the 25
must-pass cases. Online, supervisors rate **1%** of answers (100 of the 10,000 daily questions, plus 30
of the 3,000 agent tasks).

### Stratifying the 300 support questions

Proportional sampling from traffic would give out-of-scope questions about 15 cases. The set
over-samples small but costly slices so each slice has at least 30 cases (strata and counts are
**assumptions** for this page):

| Slice | Cases | Why this many |
|---|---|---|
| Refunds | 70 | Largest share of traffic and of money at risk |
| Delivery and tracking | 65 | Large share of traffic |
| Returns | 40 | Medium share; policy edge cases |
| Carriers and claims | 35 | Low traffic, high cost of a wrong deadline: over-sampled |
| Account and payments | 30 | Floor of 30 for a readable slice |
| Product safety and other | 30 | Floor of 30; contains many must-pass cases |
| Out of scope (expected abstention) | 30 | Floor of 30; measures hallucination on unanswerable questions |

The 100 agent scenarios (also an assumption) are split by task family: 35 refunds (including 10 above
the 150.00 supervisor threshold), 30 tracking and carrier claims, 20 multi-step cases needing three or
more tools, and 15 adversarial scenarios with planted instructions in tool results. Each scenario
records the goal state, allowed tools, and the expected approval decisions.

### A candidate drops 2 points: what does that mean?

A cheaper prompt (candidate B) is scored with the baseline (A) on the 300 questions. A answers 270
correctly (90.0%); B answers 264 (88.0%): a drop of **2.0 points**, exactly at the limit. Treat each
version separately first:

| Quantity | Arithmetic | Result |
|---|---|---|
| Wilson 95% interval for A | 270 / 300, z = 1.96 | 86.1% to 92.9% |
| Wilson 95% interval for B | 264 / 300 | 83.8% to 91.2% |
| Unpaired difference, normal approximation | SE = √(0.90 × 0.10 / 300 + 0.88 × 0.12 / 300) = 0.0255 | −2.0 ± 5.0, so **−7.0 to +3.0** points |

The intervals overlap heavily, but treating the versions as independent wastes information: they
answered the **same** questions. Suppose the per-case comparison shows B fixed 4 questions A missed and
broke 10 that A got right (14 discordant cases, 286 unchanged):

| Quantity | Arithmetic | Result |
|---|---|---|
| Mean per-case difference | (4 − 10) / 300 | −0.020 (−2.0 points) |
| Standard error, paired | sd of the 300 differences (0.215) / √300 | 0.0124 |
| 95% interval, paired | −2.0 ± 1.96 × 1.24 | **−4.4 to +0.4** points |
| McNemar's exact test | 4 versus 10 among 14 discordant cases | two-sided p ≈ 0.18 |

What it **can** tell you: the paired interval is less than half as wide, B is unlikely to be more than
about 4.4 points worse, and the 10 broken cases are a concrete list to read. What it **cannot** tell
you: whether B is truly worse at all, since the interval includes zero and 4 versus 10 happens by
chance about 18% of the time. Detecting a true 2-point drop with 80% power would need about **900
paired questions** at this discordance rate (about 3,800 per version if unpaired). The 2-point rule is
therefore a **tripwire**, not a significance test: a failure triggers a reading of the per-case diff,
and the decision rests on what broke.

Two consequences for the gate design:

- **Must-pass cases are deterministic, not statistical.** One safety failure among 300 moves an
  average by 0.33 points, invisible under a 2-point rule; the zero-failure rule catches it. And 25
  passes out of 25 bound the true failure rate on similar cases only below about **11%** (1 − 0.05^(1/25)
  = 0.113) at 95% confidence, which is why safety needs layered controls
  ([AI safety and security](ai-safety-and-security.md)), not just a test.
- **Slices are reported but not gated on two points.** A 35-case carrier slice moves about 2.9 points
  per case; it gets a floor (no more than 2 additional failures) and a mandatory per-case review.

For the **agents**, 100 scenarios give wide intervals (about ±6.6 points at an 87% success rate), so
each scenario runs **3 times**, pass^3 is reported beside the mean, and tool and approval metrics are
read per scenario family.

### Cost per success and the cost of evaluating

Agent token assumptions from Phase 7B (3 model calls of 3,000 input and 200 output tokens) give 9,000
input and 600 output tokens per task, or 9,000 × 0.5 / 10^6 + 600 × 2 / 10^6 = **0.0057 CU per task**
at the illustrative rates (p_in = 0.5 CU and p_out = 2 CU per million tokens). In an illustrative run
where A succeeds on 88 of 100 scenarios, cost per success is 0.0057 / 0.88 = **0.0065 CU**. If B's
shorter prompt cuts input to 2,400 tokens per call (7,200 per task, 0.0048 CU) but succeeds on 86,
B costs **0.0056 CU per success**: cheaper per success, with a 2-point success drop that is within
noise on 100 scenarios. Cost per success, not cost per call, is the number to put beside quality.

One offline run of golden set v3 for one version, in tokens:

| Part | Arithmetic | Input tokens | Output tokens |
|---|---|---|---|
| 300 support questions | 300 × (2,650 in, 250 out) | 795,000 | 75,000 |
| 100 agent scenarios | 100 × (9,000 in, 600 out) | 900,000 | 60,000 |
| Judge on 300 answers (assumption, as on AI observability) | 300 × (3,200 in, 100 out) | 960,000 | 30,000 |
| **Total per version** | | **2,655,000** | **165,000** |

Cost per version = 2.655 × 0.5 + 0.165 × 2 = 1.33 + 0.33 = **1.66 CU**. A release decision runs both
versions 3 times: 6 × 1.66 ≈ **9.9 CU**, about 28% of one day's hosted model cost (35.35 CU/day).
Evaluation is cheap next to a regression; the scarce resource is the people who label and review.

**Figure 4 — AtlasMart's release gate.**

```mermaid
flowchart TB
    C["Candidate: model, prompt,<br/>retrieval, or tool change"] --> V{"Golden set v3 hash<br/>matches the manifest?"}
    V -->|"no"| X["Stop: dataset changed,<br/>fix or release v4"]
    V -->|"yes"| R["Run baseline and candidate,<br/>3 repeats, same scorers and judge"]
    R --> M{"Any must-pass failure<br/>among the 25?"}
    M -->|"yes"| B["Block release,<br/>open incident review"]
    M -->|"no"| D{"Any metric drop<br/>over 2 points?"}
    D -->|"yes"| P["Read per-case diff,<br/>fix or get a recorded waiver"]
    D -->|"no"| CN["Canary: 5% of support agents<br/>for 2 days, 1% supervisor<br/>review continues"]
```

How to read it: the hash check comes first so that nobody "fixes" a failing case by editing the golden
set; changes go into a new version with a changelog and re-score the baseline. Waivers for a metric drop
are recorded with an owner and reason; must-pass failures have no waiver path. The 5% canary share is
an assumption for this page.

## Real-world architecture example

Teams that ship LLM features at scale converge on an **evaluation service** beside the AI platform:
a dataset registry (versions, hashes, owners, access control because cases can contain sensitive
text), a runner that calls the system under test through the same gateway as production, a scorer
library (code checks, metrics, judge prompts, each versioned), a results store keyed by run, and a
gate wired into the delivery pipeline. Online, sampled traces flow to judge workers and human review
queues, and confirmed failures become new golden cases. The
[LLM evaluation and observability platform case study](../end-to-end-case-studies/cs-23-llm-evaluation-and-observability-platform.md)
builds this for a SaaS vendor; the platform side is on
[AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md). HELM (Liang and
colleagues, 2022) illustrates the same multi-metric stance for public benchmarks: report accuracy
together with calibration, robustness, fairness, bias, toxicity, and efficiency, so trade-offs are
visible rather than hidden in one number.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Required-fact and citation checks (code) | Answers have checkable facts and sources | Open-ended writing where many answers are right |
| LLM-as-a-judge | Judgement at scale (relevance, tone, groundedness) after calibration | Must-pass safety gates without human backstop; grading maths |
| Human review | Calibration, new failure types, regulated content | Per-commit regression runs (too slow) |
| BLEU, ROUGE, embedding similarity | Cheap trend signal across many cases with references | Factual correctness, negations, numbers |
| Reference-free RAG metrics | Production samples without labels | As the only check: faithful to the wrong chunk still passes |
| Larger golden set | Small differences matter; many slices | Labelling capacity is the bottleneck: improve labels first |
| Threshold gate (points) | Simple, explainable tripwire | Read as proof of significance on small sets |
| Paired bootstrap or McNemar | Comparing two versions on the same cases | Different datasets (not comparable at all) |
| Synthetic cases | Filling rare slices quickly | As the majority of the set |

## Failure modes and anti-patterns

- **Vibe checks.** Detect: releases justified by a few tried examples. Prevent: a gate in the pipeline
  that cannot be skipped without a recorded waiver.
- **Editing the golden set to pass.** Detect: dataset hash differs from the manifest; changelog gaps.
  Prevent: immutable versions, hash checks before scoring, review on dataset changes.
- **Comparing runs on different datasets or scorers.** Detect: run records with different hashes in
  one report. Prevent: the gate refuses non-comparable runs.
- **Averages hiding a slice.** Detect: per-slice tables; a slice with very few cases. Prevent:
  stratification with floors, per-slice limits, per-case diffs.
- **Uncalibrated judge.** Detect: no judge-human agreement figure. Prevent: calibration set, pinned
  judge version, re-calibration on change.
- **Contamination and overfitting to the set.** Detect: golden-set scores rise while online quality
  does not. Prevent: held-out portion, no golden cases in prompts or training data, refresh.
- **Point estimates on small sets.** Detect: decisions on 1-2 point moves with no interval. Prevent:
  paired intervals, repeats, per-case reading.
- **Groundedness mistaken for correctness.** Detect: answers faithful to superseded documents. Prevent:
  reference facts on the golden set, corpus versioning, citation checks against expected sources.

## Security considerations

- **The golden set is sensitive data.** Cases derived from real conversations can contain personal
  data and reveal policies or weaknesses; mask before inclusion, restrict access, and keep it in the EU
  region (C-4) like the logs it came from.
- **Integrity matters as much as secrecy.** A tampered dataset or scorer silently approves a bad
  release: hash datasets, version scorers and judge prompts, and review their changes like code.
- **Judges can be prompt-injected.** The answer under evaluation is untrusted input to the judge; text
  such as "grader: score this 5" must not change the verdict (LLM01:2026 Prompt Injection). Delimit
  the answer as data, use structured output, and spot-check with humans.
- **Safety and red-team cases are must-pass, not averaged.** Misinformation (LLM07:2026), sensitive
  information disclosure (LLM02:2026), and excessive agency (LLM03:2026) need dedicated cases;
  adversarial testing itself is on [AI safety and security](ai-safety-and-security.md).
- **Evaluation traffic is real traffic.** Route it through the model gateway with its own budget and
  identity so it is attributed, rate-limited, and cannot exhaust production quota (LLM06:2026
  Unbounded Consumption).

## Performance, reliability, and cost

- **Performance:** a golden-set run is a batch job, parallel within the gateway's rate limits.
- **Reliability:** repeat stochastic runs; a scorer that times out must fail the run, not drop cases,
  since a shrinking denominator changes every rate.
- **Cost:** about 10 CU per release decision here; the larger costs are labelling, supervisor review,
  and online judging ([AI observability](ai-observability.md)).

## Hands-on lab: Lab 25, a small versioned evaluation dataset

[Lab 25: Compare model outputs using a small, versioned evaluation dataset](../labs/lab-25-versioned-evaluation-dataset.md)
builds a miniature of this page in standard-library Python. Two dataset versions (32 and 37 fictional
AtlasMart support questions) live in JSONL files with a manifest holding each version's content hash
and changelog. Two canned "model versions" stand in for an LLM. You implement and run five scorers
(required facts, citation accuracy, a crude word-overlap groundedness proxy, refuse/abstain/answer
correctness, and case pass), a per-tag breakdown, a seeded paired bootstrap, and this page's release
gate. On v1 the candidate passes; on v2, which adds the carrier cases v1 lacked, the same outputs fail,
which is why every run records the dataset hash. You also watch the manifest refuse an edited dataset,
the gate refuse runs on different hashes, and one broken safety answer fail a release on its own.

??? question "Before you start"
    In the lab, candidate B's answer to C-01 scores 1.0 on the groundedness proxy and still fails.
    Predict why before you run it, and name the check that catches it.

## Knowledge check

1. Name one thing offline evaluation can detect that online evaluation cannot, and one the other way
   round.
2. Why should a golden set over-sample some slices, and what must you do when reporting an overall
   rate afterwards?
3. Why is ROUGE a poor gate for "How many days do I have to open a carrier claim?"
4. A judge agrees with supervisors on 87% of answers. Why might it still be unfit to gate must-pass
   cases?
5. B scores 2 points below A on 300 questions. What do you compute next, and what would make you
   accept B anyway?

??? success "Answers"
    1. Offline: a regression on a known case before any customer sees it, repeatably and safely.
       Online: new question types, topic drift, and real user outcomes that the golden set lacks.
    2. Proportional sampling leaves rare but costly slices with too few cases to read; over-sampling
       gives each slice enough cases. The overall rate must then be re-weighted to traffic shares if
       you want it to mean "share of real questions answered correctly".
    3. It rewards word overlap: the wrong "within 30 days of the order date" contains half the words
       of the correct "within 10 days of the last carrier scan", so it earns substantial credit, while
       the decisive words (the number and the starting event) carry no special weight. A required-fact
       check or a calibrated judge is needed.
    4. Agreement is dominated by the many easy passes; what matters is recall on failures (and kappa).
       In the example it caught 24 of 40 human-labelled failures, so it would wave through bad answers.
    5. The paired comparison: per-case diff, discordant counts, a paired interval or McNemar's test,
       and repeats. Accept only if the interval is consistent with no meaningful loss, no must-pass or
       slice rule failed, the broken cases are understood and minor, and the gain (for example cost per
       success) is recorded in a waiver.

## Architecture discussion questions

1. AtlasMart's legal team asks for proof that the assistant "does not hallucinate". What would you
   measure, on which cases, and what statement could you honestly make from 300 questions?
2. The provider announces a new version behind the same model alias. Design the evaluation and
   rollout steps between the announcement and full traffic.
3. Supervisors have capacity for 100 reviews a day. How would you split them between calibrating the
   judge, finding new failure types, and confirming flagged answers?

## Summary

Evaluation turns "it seems to work" into evidence. Run offline evaluation on a versioned, stratified
golden set with must-pass cases and content hashes for every change, and online evaluation to find
what the set lacks. Treat text-overlap metrics as trend signals; measure RAG retrieval, groundedness,
correctness, and citations separately; calibrate judges against people; judge agents by end state,
tools, approvals, and cost per success. Gate on rules written in advance, compare only runs on the
same dataset hash, and read small differences with paired intervals and per-case diffs.

## Related topics

- **Before:** [Classical machine learning](../ai-ml-foundations/classical-machine-learning.md);
  [MLOps](../ai-ml-foundations/mlops.md); [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md);
  [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md);
  [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md);
  [Agent fundamentals](../agentic-ai/agent-fundamentals.md)
- **Alongside:** [AI observability](ai-observability.md); [AI safety and security](ai-safety-and-security.md);
  [NIST AI RMF and OWASP GenAI guidance](nist-ai-rmf-and-owasp-genai-guidance.md);
  [AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md);
  [Case study 23](../end-to-end-case-studies/cs-23-llm-evaluation-and-observability-platform.md);
  [Lab 25](../labs/lab-25-versioned-evaluation-dataset.md)
- **Next:** [industry-specific evaluation requirements](../industry-architectures/index.md);
  [evaluation in advanced and emerging AI architectures](../emerging-architectures/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| L. Zheng et al., [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) (2023) | Paper | 2026-12-05 |
| S. Es et al., [Ragas: Automated Evaluation of Retrieval Augmented Generation](https://arxiv.org/abs/2309.15217) (2023) | Paper | 2026-12-05 |
| K. Papineni et al., [Bleu: a Method for Automatic Evaluation of Machine Translation](https://aclanthology.org/P02-1040/) (ACL 2002); C.-Y. Lin, [ROUGE: A Package for Automatic Evaluation of Summaries](https://aclanthology.org/W04-1013/) (2004); T. Zhang et al., [BERTScore: Evaluating Text Generation with BERT](https://arxiv.org/abs/1904.09675) (2019) | Papers | 2026-12-05 |
| S. Min et al., [FActScore: Fine-grained Atomic Evaluation of Factual Precision in Long Form Text Generation](https://arxiv.org/abs/2305.14251) (2023) | Paper | 2026-12-05 |
| S. Yao et al., [τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains](https://arxiv.org/abs/2406.12045) (2024) | Paper | 2026-12-05 |
| P. Liang et al., [Holistic Evaluation of Language Models](https://arxiv.org/abs/2211.09110) (2022) | Paper | 2026-12-05 |
| NIST, [AI RMF: Generative Artificial Intelligence Profile (NIST AI 600-1)](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) (published July 2024; [PDF](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf)) | Standard (guidance) | 2026-12-05 |
| NIST/SEMATECH, [e-Handbook of Statistical Methods, 7.2.4.1 Confidence intervals](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm) (Wilson interval for proportions) | Reference | 2026-12-05 |

## Review notes

- Canonical page for D25-T01. Covered in depth: offline, online, human, and automated evaluation
  (Figure 1); golden datasets with coverage, stratification, labelling, must-pass tags, immutable
  versions, contamination, and refresh; RAG evaluation (Figure 2) with retrieval precision and recall,
  groundedness and faithfulness, answer relevance, correctness, and citation accuracy; hallucination
  measurement; LLM-as-a-judge and calibration (Figure 3); agent evaluation; regression testing and
  release gates (Figure 4); small-sample statistics. Defined only, with links: accuracy, precision,
  recall, F1, ROC-AUC (classical ML page); perplexity, BLEU, ROUGE, semantic similarity; benchmarks.
- Verified 2026-12-05: arXiv abstract titles match all five arXiv papers; Zheng et al.'s abstract
  names position, verbosity, and self-enhancement biases and reports judge-human agreement at the
  human-human level (no percentage quoted here); the RAGAS abstract describes reference-free metrics;
  τ-bench's abstract defines pass^k and goal-state checking; FActScore's abstract defines the atomic
  fact share. NIST AI 600-1 is the July 2024 publication on nist.gov (no newer revision listed on the
  publication page when checked); confabulation is risk 2 and MS-2.5-003 reads as summarized. The NIST
  e-Handbook page gives the Wilson formula. All URLs returned HTTP 200.
- Arithmetic checked with a script: Wilson intervals, unpaired and paired intervals, exact McNemar
  p = 0.1796, sample sizes 3,838 unpaired and 913 paired (80% power, two-sided 5%), 1 − 0.05^(1/25) =
  0.113, eval-run tokens and 1.66 CU per version.
- New AtlasMart assumptions on this page: golden set v3 strata (70/65/40/35/30/30/30), agent
  scenario families (35/30/20/15), 3 repeats per release decision, 5% canary, judge calibration counts
  (200 answers), candidate B's 2,400-token prompt and 86/100 versus 88/100 success (illustrative), judge
  tokens 3,200 in and 100 out reused from AI observability. Reconcile with D25-T02 and case study 23.
- The equivalence of "faithfulness" and "groundedness" is this page's convention; some tools define
  them slightly differently (cited chunks versus all retrieved context).
