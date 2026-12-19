---
title: "Quiz: AI evaluation, observability, security, safety, and governance (D25)"
description: "Twelve self-assessment questions across three levels for AI evaluation, observability, security, and governance, with hidden answers and links back to the pages."
domain: "AI evaluation, observability, security, safety, and governance"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - ai-security-and-governance
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: AI evaluation, observability, security, safety, and governance (D25)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use
AtlasMart's support assistants, golden set v3, and the R-AG-01 risk entry from the D25 pages. Security
questions are about defenses and design decisions only; nothing here tests framework item numbers.

!!! abstract "Quiz facts"
    **Covers:** D25-T01 to D25-T04 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** An answer cites its sources faithfully, every claim is supported by a retrieved chunk, and it
is still wrong. How can that happen, and what in the evaluation design catches it?

??? success "Answer"
    Groundedness (faithfulness) only checks that claims are supported by the retrieved or cited
    chunks; correctness checks them against the truth. If retrieval returned a superseded policy, an
    answer can be perfectly faithful to the wrong chunk. Catch it with reference facts and expected
    source chunks in the golden set, citation checks against those expected sources, and corpus
    versioning. Reference-free RAG metrics alone would pass it.
    ([AI evaluation](../ai-security-and-governance/ai-evaluation.md))

**2.** Why does AtlasMart keep prompt and response bodies out of span attributes in production and
store them by reference in a separate content store? What does that protect, and what does it cost?

??? success "Answer"
    Prompts carry customer text, and trace backends usually have broad access and their own
    retention. A separate store, with masking before export, its own access roles, read audit, and a
    30-day retention, keeps operational traces useful without spreading personal data; storing system
    prompts, tool definitions, and chunks as version and chunk ids also roughly halves content volume
    (231 to 103 MB a day). The cost is a second store to operate, with deletion requests to handle.
    ([AI observability](../ai-security-and-governance/ai-observability.md))

**3.** Distinguish AI security, AI safety, and responsible AI by the question each asks, and give an
AtlasMart failure for each.

??? success "Answer"
    Security: can an adversary make the system do or reveal something it should not (a carrier note
    steering the agent toward a refund)? Safety: can it cause harm without an adversary (a confident
    wrong claim deadline, a runaway loop)? Responsible AI: is it fair, transparent, accountable, and
    overseen by people (no named owner, no recourse for a customer harmed by a decision)? The
    controls differ, so a threat model that covers only adversaries misses two-thirds of the picture.
    ([AI safety and security](../ai-security-and-governance/ai-safety-and-security.md))

**4.** What different questions do the NIST AI RMF and the OWASP Top 10 for LLM Applications answer,
and why does a design review use both rather than either alone?

??? success "Answer"
    The AI RMF is a voluntary framework of outcomes (Govern, Map, Measure, Manage) for the whole
    organization and lifecycle, used by risk, governance, and product leads. The OWASP list is a
    community awareness list of security risk classes with mitigations for an LLM application's design
    and code. OWASP alone misses fairness, misinformation impact, and over-reliance; the RMF alone
    does not tell an engineer how to stop injection. Neither is a certification or a substitute for a
    system-specific threat model.
    ([NIST AI RMF and OWASP GenAI guidance](../ai-security-and-governance/nist-ai-rmf-and-owasp-genai-guidance.md))

## Level 2 — Apply

**5.** On golden set v3's 300 support questions, baseline A answers 270 correctly and candidate B 264.
B fixed 4 cases and broke 10; the paired differences have a standard deviation of 0.215. Compute the
unpaired and paired 95% intervals for the difference and say what the gate should conclude.

??? success "Answer"
    Unpaired: SE = √(0.90 × 0.10 / 300 + 0.88 × 0.12 / 300) = 0.0255, so −2.0 ± 5.0, that is −7.0 to
    +3.0 points. Paired: mean (4 − 10) / 300 = −0.020; SE = 0.215 / √300 = 0.0124; −2.0 ± 1.96 × 1.24,
    so −4.4 to +0.4 points (McNemar p ≈ 0.18). The drop is exactly at the 2-point tripwire, but the
    interval includes zero: the gate cannot prove B is worse. It triggers reading the 10 broken cases,
    and acceptance needs a recorded waiver with the reason (for example cost per success).
    ([AI evaluation](../ai-security-and-governance/ai-evaluation.md))

**6.** Compute the 30-day error budgets for SLO-1 (99.5% success over 13,000 requests a day) and SLO-2
(99% of 300,000 answers with first token within 3 s), the 7-day budget for SLO-3 (95% grounded, 500
judged answers a day), and the share of model cost that online judging adds (0.90 + 0.77 CU a day).

??? success "Answer"
    SLO-1: 13,000 × 30 = 390,000 requests; 0.5% = 1,950 failed requests. SLO-2: 1% of 300,000 = 3,000
    slow answers. SLO-3: 500 × 7 = 3,500 judged answers; 5% = 175 ungrounded. Judging: 0.90 + 0.77 =
    1.67 CU a day against 35.35 CU of assistant model cost, about 4.7%, run under the `evaluation`
    feature so it never inflates the assistants' own cost numbers.
    ([AI observability](../ai-security-and-governance/ai-observability.md))

**7.** AtlasMart considers screening untrusted content with a small classifier: 2,000 tokens of
retrieved text per RAG call (10,000 a day), 1,000 tokens of tool results per agent model call (9,000 a
day), plus the 4.3 million output tokens a day. At an illustrative 0.1 CU per million tokens, what does
it cost, and should the classifier fail open or closed?

??? success "Answer"
    10,000 × 2,000 + 9,000 × 1,000 = 29 million tokens, plus 4.3 million output tokens = 33.3 million a
    day; 33.3 × 0.1 = 3.33 CU a day, about 9% on top of 35.35 CU. At this volume it runs in monitor
    mode (score, quarantine, and alert; false positives would block real work), so it may fail open
    with an alert. Authorization and approvals, the controls that actually stop a harmful action, fail
    closed. The bigger cost is people: about 600 approvals a day.
    ([AI safety and security](../ai-security-and-governance/ai-safety-and-security.md))

**8.** Risk R-AG-01 (injected instruction leads to an unauthorized refund request) is rated on 1-5
scales against an appetite of 6 for money-moving risks. Inherent: likelihood 4, impact 4. With current
controls likelihood falls to 2. Show the ratings, the decision this forces, and how the chosen
treatment gets within appetite.

??? success "Answer"
    Inherent 4 × 4 = 16. Residual with controls 2 × 4 = 8, above the appetite of 6, so the committee
    must record an explicit decision with a named owner (accept, treat, transfer, or avoid). The
    treatment is a per-agent daily refund value cap with an alert at 3 times the agent's 30-day
    median: it bounds the loss from any one compromise, so impact drops to 3 and the residual becomes
    2 × 3 = 6, within appetite. Controls that limit consequences change impact; controls that block
    the attack change likelihood.
    ([NIST AI RMF and OWASP GenAI guidance](../ai-security-and-governance/nist-ai-rmf-and-owasp-genai-guidance.md))

## Level 3 — Architect

**9.** Leadership asks that "quality must never drop" be enforced automatically on every model,
prompt, retrieval, or tool change. Design the release gate and explain what it can and cannot prove.

??? success "Answer"
    A strong answer: an immutable, hashed golden set checked before scoring; baseline and candidate
    run in the same job with the same scorers and a pinned, human-calibrated judge; a must-pass rule
    (zero failures) for safety cases, because one failure moves a 300-case average by only 0.33
    points; a 2-point drop treated as a tripwire that forces reading the per-case diff, with recorded
    waivers; stratified slices with floors and per-slice limits; agent scenarios repeated (pass^3).
    What it cannot prove: 25 of 25 passes bounds the true failure rate only below about 11%, and
    detecting a true 2-point drop would need about 900 paired questions, so safety also needs layered
    runtime controls and online review.
    ([AI evaluation](../ai-security-and-governance/ai-evaluation.md))

**10.** The 7-day grounded share falls to 91% while error rates and latency stay green. Design the
observability and response so this is caught and handled correctly, including who gets paged.

??? success "Answer"
    Error and latency SLOs cannot see it, so a quality SLO is needed: grounded share from judge-sampled
    answers with a minimum sample, plus retrieval panels (empty or low-score retrieval, citation
    validity) and judge scores split by prompt and model version. Because the signal is a delayed
    sample, it raises a ticket and the error budget policy freezes prompt and model releases; it does
    not page anyone at night. Investigation uses traces linked by trace id to the retrieved chunks and
    versions. Hard safety signals, such as a masking canary found in spans, do page. Trade-off: slower
    reaction to quality loss in exchange for no flaky pages.
    ([AI observability](../ai-security-and-governance/ai-observability.md))

**11.** The security team proposes a blocking input classifier as the main defense against indirect
prompt injection for the support agent. Evaluate the proposal and describe the defense you would
build instead.

??? success "Answer"
    Reject it as the main layer: classifiers predict wording, rephrased content gets through, and at
    3,000 tasks a day false positives block real work. Build effect-side controls that limit what a
    successful injection can do: no write tools in "Ask" tasks, tool authorization in code as the
    human user with case-bound orders, approvals bound to exact arguments, the eligibility maximum and
    supervisor threshold enforced in the gateway, output encoding with a domain allowlist, and
    spotlighting with provenance tags. Keep the classifier in monitor mode for detection. Residual
    risk: approval fatigue, watched through approval time and rate.
    ([AI safety and security](../ai-security-and-governance/ai-safety-and-security.md))

**12.** AtlasMart now runs AI features for many teams, from read-only assistants to acting agents.
Design a governance program that satisfies the AI RMF without turning into framework theatre.

??? success "Answer"
    Decision: an AI inventory with named owners and intended use, a risk register with stated
    appetite, and one shared control library mapped to every framework that applies (AI RMF, the
    GenAI profile, OWASP lists), with a versions row in each register. Depth is tiered by risk:
    read-only assistants get a light review, money-moving agents full threat models and register
    entries. Every control has an owner, a test, and evidence the committee reads; reviews trigger on
    model, prompt, tool, or data-source changes; current and target profiles produce the gap list.
    Trade-off: committee time and evidence plumbing. Would change: if everything were high stakes,
    all features get full depth.
    ([NIST AI RMF and OWASP GenAI guidance](../ai-security-and-governance/nist-ai-rmf-and-owasp-genai-guidance.md))

## Scoring yourself

- 10-12 explained without opening the answers: test the defenses hands-on in
  [Lab 24](../labs/lab-24-prompt-injection-defenses.md) and compare what each layer stops.
- 6-9: reread the pages linked in the answers you missed, then build a versioned golden set in
  [Lab 25](../labs/lab-25-versioned-evaluation-dataset.md).
- Under 6: start again from [AI evaluation](../ai-security-and-governance/ai-evaluation.md) and trace
  one agent task's tokens and cost in [Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md)
  before returning to security and governance.

## Review notes

- Questions 5 to 8 depend on Phase 7C assumptions (golden set v3 results, SLO objectives, judge
  sampling, guardrail token sizes and the illustrative 0.1 CU rate, the 1-5 risk scales and appetite
  of 6); re-check them if those numbers are re-tuned.
- Question 11 stays at the level of defenses; it names no injection wording or attack steps.
- The cost of one gate run differs between pages: AI evaluation gives 1.66 CU per version (judge on
  answers only, 3 repeats, about 9.9 CU per decision), while AI platform and LLMOps gives 1.86 CU per
  bundle (judge on answers and agent scenarios, 3.72 CU per run). No question here depends on either.
