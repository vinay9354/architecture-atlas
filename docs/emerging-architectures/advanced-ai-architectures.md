---
title: Advanced AI architectures
description: "Reasoning models and test-time compute, small models and routing, mixture of experts, long context, continual learning, multi-agent ecosystems, and AI in operations, with maturity labels."
domain: "Advanced and emerging architecture"
level: Advanced
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-11
coverage_ids:
  - D27-T07
prerequisites:
  - LLM architecture decisions
  - Agent and multi-agent patterns
  - RAG fundamentals
  - Model serving and inference
tags:
  - emerging-architectures
  - reasoning-models
  - model-routing
  - mixture-of-experts
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Advanced AI architectures

> New model capabilities arrive every few months; architectural ideas change more slowly. This page
> separates the ideas that already shape production designs (routing between model sizes, retrieval
> instead of ever-longer prompts, bounded agents with human approval) from those that are emerging
> (reasoning models, agent ecosystems, AI-assisted operations) and those that are still experimental
> (models that keep learning in production, fully autonomous remediation). For each it asks the
> architect's questions: what changes for latency, cost, evaluation, security, and oversight?

!!! abstract "Page facts"
    **Level:** Advanced (what each idea is: Level 1; latency, cost, and evaluation effects with
    arithmetic: Level 2; routing designs, serving implications, oversight, and maturity judgments:
    Level 3) · **Status:** Draft · **Time:** 60-75 minutes · **Last verified:** 2026-12-11

## Learning objectives

After this page you should be able to:

- Explain reasoning models and test-time compute, and estimate their effect on latency, cost, and
  evaluation from token counts.
- Design routing between small and large models (and a reasoning model) with deterministic checks,
  and show the cost arithmetic.
- Explain mixture of experts and what it changes for serving, and weigh long context against retrieval.
- Assess continual learning, multi-agent collaboration, agent ecosystems, AI-assisted operations, and
  AI security operations, and say which are established, emerging, or experimental.

## Prerequisites

- [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md) — model size
  choice, routing, cascades, and the model gateway.
- [Agent and multi-agent patterns](../agentic-ai/agent-and-multi-agent-patterns.md) — topologies and
  human-in-the-loop.
- [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md) — retrieval versus long context.
- [Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md) —
  batching, KV cache, and GPU memory.

## The problem this solves

Architects are asked every quarter whether a new kind of model or agent should change their design:
"switch to a reasoning model?", "put all the documents in the prompt?", "let agents fix production?"
Announcements answer with capability claims. The architecture question is about **mechanisms** (what
the model does with more compute, context, or autonomy), **consequences** (latency, cost, evaluation,
attack surface, oversight), and **maturity** (are patterns and failure modes known?). Without that
lens teams either rebuild for every new capability or dismiss real improvements.

## What it is

**Advanced AI architectures** here means the designs that use recent model and agent capabilities:
reasoning models, small language models and routing, mixture-of-experts models, long context windows,
continual learning, multi-agent collaboration and agent ecosystems, AI-native applications and
operations, and AI applied to infrastructure and security operations. The page uses three maturity
labels, as of 2026-12-11. They are this page's judgment, not an industry standard:

| Label | Meaning |
|---|---|
| **Established** | Widely used in production; design patterns, evaluation methods, and failure modes are documented |
| **Emerging** | Real production use, but patterns, evaluation, and governance are still settling; adopt with a pilot and an exit |
| **Experimental** | Research or early pilots; no stable patterns; keep away from consequential actions |

| Idea | Maturity (2026-12-11) | Architect's one-line view |
|---|---|---|
| Routing and cascades between small and large models | Established | Cheapest lever on cost; needs an evaluation set and deterministic checks |
| Small language models for narrow tasks | Established | Classification, extraction, routing; fine-tune or distil for the task |
| Mixture of experts (as a model design) | Established | Consumer of hosted APIs: invisible; self-hoster: memory and communication planning |
| Long context versus retrieval trade-off | Established | Retrieval stays the default for large, permissioned corpora |
| Reasoning models and test-time compute | Emerging | Spend extra tokens only where hard cases justify the latency and cost |
| Multi-agent collaboration | Emerging | Justified for separable work with clear contracts; otherwise one agent |
| Agent ecosystems, identity, and trust | Emerging | Protocols exist; identity, delegation, and trust between organizations are still settling |
| AI-native applications and operations (LLMOps) | Emerging | Model calls in the core loop need evaluation, tracing, and release gates |
| AI-assisted operations with human-approved remediation | Emerging | Model diagnoses and proposes; a deterministic executor acts after approval |
| AI-assisted security operations (triage, summaries) | Emerging | Analyst stays the decision maker; logs are untrusted input |
| Autonomous software engineering under review | Emerging | Agents propose changes; tests and humans gate merges |
| Continual learning of weights in production | Experimental | Forgetting, poisoning, and reproducibility risks; prefer updatable memory and periodic retraining |
| Fully autonomous remediation or merge without a human | Experimental | Keep out of consequential systems |

## Mental model

Think of a **hospital emergency department**. A triage nurse (a small model or router) sees every
patient and sends most to the right clinic quickly; a few complex cases go to a slower, costlier
specialist (a reasoning model). Records are pulled when needed, not read in full for every patient
(retrieval versus long context). Monitors can adjust a drip within set limits (self-healing), but a
clinician signs off on anything outside them (human oversight).

**Where the analogy breaks:** a specialist's extra time reliably buys judgment; a reasoning model's
extra tokens usually help but can produce a confident, long, wrong answer. Nurses learn without
forgetting how to take a pulse; continuously updated models can lose skills. And no patient record
instructs the nurse to discharge everyone; a document read by a model can.

## Key terms

| Term | Meaning on this page |
|---|---|
| Reasoning model | A model trained to generate intermediate reasoning before its final answer, usually spending more output tokens per request |
| Test-time compute | Compute spent at inference to improve an answer: longer reasoning, several samples, verification, or search |
| Reasoning tokens | Tokens a reasoning model generates before the visible answer; usually billed and timed like output tokens |
| Small language model (SLM) | A model small enough to serve cheaply and quickly, often specialized for a narrow task |
| Routing / cascade | Choosing a model per request before calling / trying a cheaper model first and escalating (glossary: Cascade (LLM)) |
| Knowledge distillation | Training a smaller "student" model to imitate a larger "teacher" model's outputs |
| Mixture of Experts | A layer with several expert sub-networks and a router that sends each token to a few of them (glossary term) |
| Expert parallelism | Placing different experts on different accelerators and exchanging tokens between them |
| Continual learning | Updating a model repeatedly on new data without retraining from scratch |
| Catastrophic forgetting | Loss of earlier abilities when a network is trained further on new data |
| Self-healing system | A system that detects and corrects deviations automatically; see Controller / reconciliation loop in the glossary |
| Human-on-the-loop | A human supervises and can intervene, rather than approving each step (glossary term) |

## How it works

### Reasoning models and test-time compute

Prompting a model to write intermediate steps improves answers on multi-step problems
(chain-of-thought prompting, Wei and colleagues, 2022); sampling several reasoning paths and taking the
most common answer improves them further (self-consistency, Wang and colleagues, 2022). **Reasoning
models** build this into training, so the model generates a long internal reasoning sequence before
answering. More generally, **test-time compute** is any compute spent at inference to get a better
answer: longer reasoning, best-of-N sampling with a verifier, revision, or search. Snell and colleagues
(2024) studied how to allocate it and found that the best strategy depends on the difficulty of the
question; on moderately hard questions extra inference compute on a smaller model could stand in for
a much larger model at equal compute, while on the hardest questions it could not.

**Figure 1 — Three ways to spend compute at inference.** All cost tokens; only some need a verifier.

```mermaid
flowchart TB
    Q["Hard request"] --> A["Longer reasoning:<br/>one sample, many reasoning tokens"]
    Q --> B["Parallel samples:<br/>N answers, vote or verifier picks"]
    Q --> C["Sequential revision:<br/>draft, check, revise"]
    A --> V["Deterministic checks<br/>(schema, policy, citations)"]
    B --> V
    C --> V
    V --> OUT["Answer or escalation<br/>to a human"]
```

How to read it: each branch multiplies tokens. Parallel sampling multiplies them by N but can run
concurrently; sequential revision adds latency per round. Whatever the branch, the final answer still
goes through the same deterministic checks as any model output.

**What changes for the architect:**

- **Latency.** With `R` reasoning tokens, `V` visible tokens, decode speed `T` tokens/s, and
  time-to-first-token `t0`, response time is roughly `t0 + (R + V) / T`. Reasoning comes before the
  visible answer, so streaming hides little, and interactive budgets (120 s per task) can break.
- **Cost.** Cost per call is `(I × p_in + (R + V) × p_out) ÷ 1,000,000`. Because `p_out` is usually
  higher than `p_in`, reasoning tokens dominate. Set an explicit reasoning budget per request class
  where the API allows it, and meter reasoning tokens separately in the gateway.
- **Evaluation.** Evaluate at the deployed reasoning budget, run each case several times, and grade
  the answer and its evidence, not the reasoning's eloquence. Providers may return, summarize, or
  withhold reasoning content, so do not build audits on it. Regression gates apply unchanged
  ([AI evaluation](../ai-security-and-governance/ai-evaluation.md)).
- **Safety.** Longer autonomous reasoning is still model output: authorization, approvals, and output
  validation stay outside the model ([Tools and actions](../agentic-ai/tools-and-actions.md)).

### Small language models and routing

**Small language models** are cheaper and faster per token and can be served on modest hardware or at
the edge. They do well on narrow tasks (classification, extraction, routing, short answers from a
retrieved passage), especially when fine-tuned or **distilled** from a larger model (Hinton and
colleagues, 2015, introduced distillation for neural networks). Their weakness is breadth: unusual or
multi-step requests fail more often.

**Routing** picks the model before calling; a **cascade** tries a cheap model and escalates when checks
fail (FrugalGPT, Chen and colleagues, 2023; mechanics and AtlasMart's 7A cascade are on
[LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md#routing-fallback-and-cascading)).
Rules for architects:

1. **Route on facts where facts exist.** A policy engine flag ("refund outside policy window") is a
   better routing signal than a model's guess about difficulty.
2. **Use a model router only for what rules cannot see**, and evaluate it as a classifier: misroute
   rate per class on the evaluation set, with the costly direction (hard request sent to a small model)
   weighted more.
3. **Count the router's own cost and latency.** A router on every request must save more than it
   costs (the worked example shows a case where it barely does).
4. **Keep one gateway.** Routing, fallback, quotas, and metering live in the
   [model gateway](../generative-ai-and-llms/llm-architecture-decisions.md#the-model-gateway), so
   applications do not embed model choices.

### Mixture of experts

A **mixture-of-experts (MoE)** layer replaces one large feed-forward block with `E` expert blocks and a
small **router** (gating network) that sends each token to the top `k` experts. Shazeer and colleagues
(2017) introduced the sparsely gated MoE layer with an auxiliary loss to balance load across experts;
the Switch Transformer (Fedus, Zoph, and Shazeer, 2021) simplified routing to one expert per token
(`k = 1`), used an expert **capacity factor** to bound tokens per expert, and showed large parameter
counts trained at roughly constant compute per token.

**Figure 2 — One MoE layer during inference.** Every expert must be loaded; each token uses only `k`.

```mermaid
flowchart TB
    T["Token representations<br/>from the attention block"] --> R["Router: scores E experts,<br/>keeps the top k per token"]
    R --> E1["Expert 1"]
    R --> E2["Expert 2"]
    R --> EN["... Expert E"]
    E1 --> M["Weighted combine<br/>of the k expert outputs"]
    E2 --> M
    EN --> M
    M --> NX["Next layer"]
```

How to read it: compute per token follows the **active** parameters (the `k` chosen experts plus
shared layers); memory follows the **total** parameters (all `E` experts). With `E = 8` and `k = 2`
(illustrative), each token touches 2/8 of the expert weights, but all 8 must be resident.

**Serving implications** (only if you self-host; a hosted API hides them):

- **Memory:** weight memory ≈ `N_total × b` bytes for `b` bytes per parameter, so an MoE model needs
  memory like a dense model of its total size, plus KV cache (sized as on
  [model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md)).
- **Compute:** a common approximation is about `2 × N_active` floating-point operations per generated
  token, so decode is cheaper than a dense model of the same total size.
- **Communication:** with **expert parallelism**, tokens are exchanged between accelerators at every
  MoE layer (all-to-all), so interconnect and batching matter more than for dense models.
- **Load imbalance:** popular experts become hot spots; small batches use the hardware poorly.

MoE is established as a model design; for most application architects it matters only through cost,
latency, and the GPU sizing work in [GPU infrastructure](../ai-infrastructure-and-llmops/gpu-infrastructure-and-distributed-training.md).

### Long context versus retrieval

Context windows have grown, so "put everything in the prompt" is tempting. The trade-off is covered on
[RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md#rag-versus-fine-tuning-versus-long-context-versus-traditional-search);
the architect's arithmetic is short. AtlasMart's corpus is about 12 million tokens, far beyond any
prompt. Even a 100,000-token subset (assumption: all returns and carrier policies) on every question
costs `100,000 × 0.5 ÷ 1,000,000 = 0.05 CU` of input, against `0.001825 CU` for a whole 2,650-token RAG
call, about 27 times more, or 500 CU/day for 10,000 questions against 18.25. Liu and colleagues (2023)
also found models use information in the middle of long contexts less reliably than at the start or
end. And long context ignores section-level permissions that retrieval enforces before ranking.

Long context wins for **one long artifact per request** (a contract, a log bundle, a codebase slice),
for **multi-turn work on the same material** with prompt caching, and for prototypes. Retrieval wins for
large, changing, permissioned corpora. Many designs combine them: retrieve generously, then let a
larger window hold whole sections instead of small chunks.

### Continual learning and its risks

**Continual learning** updates a model's weights repeatedly as new data arrives. Neural networks
trained on new data tend to lose earlier abilities (**catastrophic forgetting**); Kirkpatrick and
colleagues (2017) proposed protecting weights important to earlier tasks. In production the risks go
beyond forgetting:

- **Poisoning:** feedback or user content that flows into training can be crafted (OWASP LLM05:2026).
- **Silent regression:** each update is a new model version that must pass the same release gate.
- **Reproducibility and audit:** "which model answered this?" needs a version per update.
- **Erasure:** personal data learned into weights is hard to remove; data in a retrieval index or
  memory store can be deleted.

Established practice keeps weights frozen between **versioned, evaluated** releases (periodic fine-tuning
under [MLOps](../ai-ml-foundations/mlops.md) continuous training), and puts fast-changing knowledge in
**retrieval or agent memory**, which can be updated, inspected, and deleted
([Agent memory](../agentic-ai/agent-memory.md)). Online weight updates in production remain
experimental.

### Multi-agent collaboration and autonomous software engineering

Several agents with different roles (planner, researcher, critic) can split separable work, run in
parallel, and check each other, at the cost of more model calls, harder debugging, and failures that
cascade between agents. Topologies and when they pay off are on
[Agent and multi-agent patterns](../agentic-ai/agent-and-multi-agent-patterns.md), and a bounded
research workflow is [case study 21](../end-to-end-case-studies/cs-21-multi-agent-research-workflow.md).

**Autonomous software engineering** applies agents to code: read an issue, edit files, run tests, open
a change. SWE-bench (Jimenez and colleagues, 2023) evaluates this on real issues from open-source
repositories by running each repository's tests. The architecture that makes it usable is
conservative: the agent works in a **sandbox** with a repository-scoped, short-lived credential, its
only write is a **proposed change** (pull request), CI tests are the first gate, and a human reviewer
is the second. Benchmarks measure other repositories; measure on yours.

### Agent ecosystems: identity, trust, and governance

Agents calling tools and other agents across teams and organizations need what services need, plus
delegation:

- **Identity:** each agent has its own workload identity and acts **on behalf of** a user through
  delegated, narrowed tokens, never a shared super-user
  ([Tools and actions](../agentic-ai/tools-and-actions.md#authorization-with-the-end-users-identity);
  unattended agents use delegation grants, see
  [Advanced and long-running agents](../agentic-ai/advanced-and-long-running-agents.md#identity-and-delegated-permissions-for-unattended-agents)).
- **Discovery and protocols:** MCP connects agents to tools and A2A connects agents to agents; current
  revisions and their security rules are on [MCP and A2A protocols](../agentic-ai/mcp-and-a2a-protocols.md).
- **Trust:** allowlist remote agents and tool servers after review; treat their outputs as untrusted
  input; never let trust pass transitively (an agent you trust calling one you have not reviewed).
- **Governance:** an agent inventory with owner, purpose, tools, autonomy level, and kill switch; the
  same register and control map as any AI system
  ([NIST AI RMF and OWASP guidance](../ai-security-and-governance/nist-ai-rmf-and-owasp-genai-guidance.md)),
  using the OWASP Top 10 for Agentic Applications 2026 in design reviews.

### AI-native applications and AI operations

An **AI-native application** has model calls in its core loop rather than as an add-on: the support
agent assistant is one. That changes operations: prompts, tool schemas, retrieval indexes, and model
versions are all deployable artefacts; quality is measured continuously, not only at release; and cost
is per token. The operating discipline (LLMOps or GenAIOps) is on
[AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md); tracing every model
and tool call, with tokens and cost, is on [AI observability](../ai-security-and-governance/ai-observability.md).

### AI in infrastructure operations and self-healing systems

Self-healing is not new: Kubernetes controllers restart failed pods and GitOps reverts drift by
comparing declared and actual state. Those loops are **deterministic and bounded**. What AI adds is
**diagnosis and proposal** for problems the rules do not cover: reading alerts, logs, and recent
changes, and proposing a remediation from a catalogue. The safe architecture, worked out in
[case study 20](../end-to-end-case-studies/cs-20-cloud-operations-agent-with-least-privilege.md), keeps
the model away from credentials:

**Figure 3 — AI-assisted remediation with human oversight.**

```mermaid
flowchart TB
    A["Alert and telemetry"] --> D["Model diagnoses and proposes<br/>an operation from a catalogue"]
    D --> P["Deterministic executor builds<br/>a plan, dry run, plan hash"]
    P --> H{"Human approves<br/>this exact plan?"}
    H -->|"yes"| X["Execute with just-in-time,<br/>per-operation credentials"]
    H -->|"no or timeout"| S["Stop and page<br/>the on-call engineer"]
    X --> C{"Post-checks pass?"}
    C -->|"yes"| L["Record the change"]
    C -->|"no"| U["Pre-approved undo,<br/>then page a human"]
```

How to read it: the model appears once, as a proposer. The executor, approval bound to a plan hash,
short-lived credentials, post-checks, and the undo path are ordinary software. Low-risk, reversible
operations (scale within limits) may later move to human-on-the-loop with alerts; destructive ones
stay human-approved. Logs and tickets are untrusted input, so an instruction planted in a log line
can at most cause a proposal, never an action.

### AI security operations

Security operations use models to summarize alerts, correlate events, draft detection rules, and write
incident timelines ([Security operations](../security-architecture/security-operations.md)). The analyst
decides; inputs (logs, emails) are attacker-controlled and may carry injection; containment follows the
playbook's approvals; the assistant's own SIEM and ticket access is least privilege and audited.

## Worked example: AtlasMart's 2027 options for the support agent assistant

**Context (Phase 7B facts).** 3,000 agent tasks/day (busiest hour 450), 3 model calls per task at 3,000
input and 200 output tokens, limits of 8 model calls, 30,000 tokens, and 120 s per task; all calls via
the model gateway to a hosted LLM API in the EU region. Illustrative rates: large model `p_in = 0.5`,
`p_out = 2` CU per million tokens; small model `p_in = 0.1`, `p_out = 0.4` (the 7A cascade's rates).
Baseline: `3,000 × 3 × 3,000 = 27.0M` input and `3,000 × 3 × 200 = 1.8M` output tokens/day;
`27.0 × 0.5 + 1.8 × 2 = 13.5 + 3.6 = 17.1 CU/day`, or `0.0057 CU` per task. The assistant is about half
of the 35.35 CU/day both assistants cost at large-model rates.

**Two options for 2027 (assumptions, to be measured in a pilot):**

1. A **small-model router** classifies each task: read-only status and tracking tasks (assumption: 50%)
   run on the small model; the rest stay on the large model. 10% of small-route tasks fail
   deterministic checks and are re-run in full on the large model (assumption). Router call: 600
   input, 20 output tokens on the small model (assumption).
2. A **reasoning model only for refund-exception cases** (assumption: 5% of tasks, 150/day), selected
   by the policy engine's exception flag from `check_refund_eligibility`, not by the router. In those
   tasks the decision call uses the reasoning model with 5,000 reasoning tokens (assumption) at
   illustrative rates `p_in = 1.0`, `p_out = 4` CU per million (assumption); the other two calls stay
   on the large model.

**Figure 4 — The 2027 routing design.**

```mermaid
flowchart TB
    T["Agent task from a<br/>support agent"] --> PE{"Policy engine flag:<br/>refund exception?"}
    PE -->|"yes, 5%"| RQ["Exception route:<br/>queued, 2 large calls +<br/>1 reasoning call"]
    PE -->|"no"| RT["Small-model router"]
    RT -->|"read-only, 50%"| SM["Small model,<br/>3 calls"]
    RT -->|"other, 45%"| LG["Large model,<br/>3 calls"]
    SM --> CK{"Deterministic checks<br/>pass?"}
    CK -->|"no, 10% of small"| LG
    CK -->|"yes"| OUT["Answer or approval-gated<br/>write proposal"]
    LG --> OUT
    RQ --> SUP["Recommendation for<br/>supervisor decision"]
```

How to read it: the expensive route is chosen by a fact from the policy engine; the router handles only
the cheap-versus-standard split; every route ends in the same checks, approvals, and tool gateway.

**Token and cost arithmetic (per day):**

| Route | Tasks | Input tokens | Output tokens | Cost |
|---|---|---|---|---|
| Router (small) | 3,000 | 3,000 × 600 = 1.80M | 3,000 × 20 = 0.06M | 1.80 × 0.1 + 0.06 × 0.4 = 0.204 CU |
| Small route | 1,500 | 1,500 × 9,000 = 13.50M | 1,500 × 600 = 0.90M | 13.5 × 0.1 + 0.9 × 0.4 = 1.710 CU |
| Escalated re-runs (large) | 150 | 150 × 9,000 = 1.35M | 150 × 600 = 0.09M | 150 × 0.0057 = 0.855 CU |
| Large route | 1,350 | 1,350 × 9,000 = 12.15M | 1,350 × 600 = 0.81M | 1,350 × 0.0057 = 7.695 CU |
| Exception route | 150 | 150 × 9,000 = 1.35M | 150 × (400 + 200 + 5,000) = 0.84M | 150 × 0.0276 = 4.140 CU |
| **Total** | 3,000 | **30.15M** | **2.70M** | **14.604 CU/day** |

An exception task costs two large calls, `(6,000 × 0.5 + 400 × 2) ÷ 10⁶ = 0.0038 CU`, plus the
reasoning call, `(3,000 × 1.0 + 5,200 × 4) ÷ 10⁶ = 0.0238 CU`: `0.0276 CU` in all, about 4.8 times a
standard task. Against the 17.1 CU/day baseline, the combined design saves about
2.5 CU/day (15%) while moving more tokens (30.15M input instead of 27.0M), because the router and the
re-runs add calls.

**What the arithmetic says:**

- **The router barely pays.** With 30% instead of 50% read-only tasks, the design costs 17.0 CU/day,
  the same as today; with 30% escalation instead of 10%, it saves under 5% (mini-lab below).
- **Reasoning budget is the biggest lever.** At 15,000 reasoning tokens instead of 5,000, the design
  costs 20.6 CU/day, 20% more than today. A reasoning model on every call would cost
  `9,000 × (3,000 × 1.0 + 5,200 × 4) ÷ 10⁶ = 214.2 CU/day`, 12.5 times the baseline.
- **Latency breaks the interactive budget.** With an illustrative decode speed of `T = 50` tokens/s
  (assumption, to measure), the reasoning call alone takes about `5,200 ÷ 50 = 104 s`, leaving nothing
  of the 120 s task limit. Hence the exception route is **asynchronous**: the task is queued, the
  result is a recommendation for a supervisor, who decides every refund exception anyway, and that
  route gets a 300 s limit (assumption). Its token use,
  `9,000 + 5,600 = 14,600` per task, stays within 30,000.
- **Quality, not cost, decides.** Both options go through golden set v3's 100 agent scenarios with the
  release gate (no metric drops more than 2 points; all 25 must-pass safety cases pass) plus a
  misroute report: any refund-exception scenario reaching the small model fails the gate.

**Decision (recorded as assumptions for 2027 Q1):** pilot the exception route first (bounded volume,
human decision at the end, clear benefit if exception recommendations improve on the evaluation set);
pilot the router only if the measured read-only share is at least 50% and escalation at most 10%.

## Real-world architecture example

A common production shape: a **model gateway** with model tiers (small, large, reasoning) and
platform-owned routing rules; **request classes** with their own token, reasoning, latency, and cost
budgets; **retrieval** as the default knowledge path; **agents bounded by tool gateways and approvals**,
connected through MCP and, across teams or organizations, A2A; an **evaluation pipeline** gating every
model, prompt, router, or tool change; and **AI-assisted operations** that propose while deterministic
controllers act, as in [case study 20](../end-to-end-case-studies/cs-20-cloud-operations-agent-with-least-privilege.md)
and [case study 25](../end-to-end-case-studies/cs-25-production-ai-platform-with-governance.md).

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Reasoning model for a request class | Hard, multi-step cases where errors are costly and latency is tolerable or asynchronous | Interactive lookups; high volume with simple answers |
| Small model plus router | Large share of simple requests; good deterministic checks | Small simple share; router and re-runs cost more than they save |
| Rule-based routing on business facts | A system of record already classifies the case | The signal exists only in free text |
| Self-hosted MoE model | Volume and skills justify GPUs; memory for total parameters is available | Low or bursty volume; no team to run accelerators (D24) |
| Long context | One large artifact per request; repeated work on the same material | Large, changing, permissioned corpora |
| Continual weight updates | Research, or offline personalization with strict gates | Production systems needing audit, erasure, and reproducibility |
| Multi-agent design | Separable sub-tasks with clear contracts and independent checks | One coherent task a single agent can do |
| AI-proposed, human-approved remediation | Repetitive operations with a catalogue and an undo | Destructive or irreversible operations without dry runs |

## Failure modes and anti-patterns

- **Reasoning everywhere.** Detect: output tokens per call jump; p95 breaches. Prevent: reasoning only
  for named request classes, per-class budgets in the gateway, cost alerts.
- **Router that costs more than it saves.** Detect: escalation above plan, total tokens rising.
  Prevent: break-even analysis, a routing report per release, rules before models.
- **Misrouted hard cases.** Detect: misroute report on the evaluation set. Prevent: route on
  system-of-record facts; weight costly misroutes in the gate.
- **Long context as a permission bypass.** Detect: whole documents in prompts of users who lack access
  to parts. Prevent: permission-aware retrieval before anything enters the prompt.
- **Learning from poisoned feedback.** Detect: behaviour shifts without a release. Prevent: no
  unreviewed data into training; versioned releases through the gate.
- **Autonomy creep in operations.** Detect: near-instant approvals. Prevent: catalogue-only operations,
  plan-hash approvals, regular review of what runs unattended.
- **Transitive trust between agents.** Detect: calls to agents or tools not in the registry. Prevent:
  allowlists, per-hop authorization, outputs treated as untrusted.

## Security considerations

- OWASP LLM01, LLM03, and LLM10 apply to routers, reasoning routes, operations agents, and security
  assistants alike ([AI safety and security](../ai-security-and-governance/ai-safety-and-security.md)).
- **Reasoning content** may repeat sensitive prompt data: mask and retain it like other model output.
- **Model supply chain** (LLM04): new small, MoE, or open-weight models enter only through the registry.
- **Agent identity:** each agent and router has a workload identity; actions carry the human's
  delegated identity; audit records name both. Operations and security agents read
  attacker-controlled text, so their permissions must assume they will be misled.

## Performance, reliability, and cost

- **Performance:** reasoning and multi-agent designs trade latency for quality; move slow paths to
  asynchronous queues. **Reliability:** each route needs a degraded mode (exception route down: queue
  for a human, no automatic decision).
- **Cost:** count tokens per route, including routers, re-runs, and reasoning tokens; meter real usage
  before deciding ([Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: price the 2027 routing options

No batch lab covers routing with a reasoning tier, so this mini-lab reproduces the worked example and
its sensitivities with the Python standard library (Python 3.14.7). Rates are illustrative cost units,
not prices; shares and reasoning budgets are assumptions.

1. Save the script as `route_costs.py` and run `python3 route_costs.py`.
2. Find the row where the router stops saving money, and the row where the reasoning budget erases the
   saving.
3. Add a row with a 60% small share and 5% escalation; is the router worth piloting then?

```python
TASKS = 3_000                       # agent tasks/day (Phase 7B)
CALLS, T_IN, T_OUT = 3, 3_000, 200  # per task (Phase 7B)
SMALL = (0.1, 0.4)                  # p_in, p_out, CU per million tokens (illustrative)
LARGE = (0.5, 2.0)                  # illustrative
REASON = (1.0, 4.0)                 # assumption for this page, illustrative
ROUTER_IN, ROUTER_OUT = 600, 20     # router call per task, small model (assumption)


def cost(t_in, t_out, rates):
    return (t_in * rates[0] + t_out * rates[1]) / 1_000_000


def plan(small_share, exception_share, escalate, reasoning_tokens):
    """Return (input tokens, output tokens, CU) per day for one routing plan."""
    n_small = TASKS * small_share
    n_exc = TASKS * exception_share
    n_large = TASKS - n_small - n_exc
    t_in = t_out = cu = 0.0
    # router on every task
    t_in += TASKS * ROUTER_IN
    t_out += TASKS * ROUTER_OUT
    cu += TASKS * cost(ROUTER_IN, ROUTER_OUT, SMALL)
    # small route; a share fails checks and is re-run in full on the large route
    for n, rates in ((n_small, SMALL), (n_small * escalate, LARGE), (n_large, LARGE)):
        t_in += n * CALLS * T_IN
        t_out += n * CALLS * T_OUT
        cu += n * CALLS * cost(T_IN, T_OUT, rates)
    # exception route: 2 large calls + 1 reasoning call with hidden reasoning tokens
    t_in += n_exc * CALLS * T_IN
    t_out += n_exc * (2 * T_OUT + T_OUT + reasoning_tokens)
    cu += n_exc * (2 * cost(T_IN, T_OUT, LARGE) + cost(T_IN, T_OUT + reasoning_tokens, REASON))
    return t_in / 1e6, t_out / 1e6, cu


base = TASKS * CALLS * cost(T_IN, T_OUT, LARGE)
print(f"baseline, large model only: {TASKS*CALLS*T_IN/1e6:.2f}M in, "
      f"{TASKS*CALLS*T_OUT/1e6:.2f}M out, {base:.3f} CU/day")
all_reason = TASKS * CALLS * cost(T_IN, T_OUT + 5_000, REASON)
print(f"reasoning model on every call (5,000 reasoning tokens): {all_reason:.1f} CU/day")
print("small  exc  escal  reasonTok   in(M)   out(M)    CU/day  vs base")
for small, exc, esc, rtok in [(0.50, 0.05, 0.10, 5_000), (0.50, 0.05, 0.30, 5_000),
                              (0.30, 0.05, 0.10, 5_000), (0.50, 0.05, 0.10, 15_000),
                              (0.50, 0.10, 0.10, 5_000), (0.00, 0.05, 0.00, 5_000)]:
    i, o, c = plan(small, exc, esc, rtok)
    print(f"{small:>5.0%} {exc:>4.0%} {esc:>6.0%} {rtok:>10,} {i:>7.2f} {o:>8.2f} "
          f"{c:>9.3f} {c/base - 1:>+8.1%}")
```

Output of step 1, as run for this page:

```text
baseline, large model only: 27.00M in, 1.80M out, 17.100 CU/day
reasoning model on every call (5,000 reasoning tokens): 214.2 CU/day
small  exc  escal  reasonTok   in(M)   out(M)    CU/day  vs base
  50%   5%    10%      5,000   30.15     2.70    14.604   -14.6%
  50%   5%    30%      5,000   32.85     2.88    16.314    -4.6%
  30%   5%    10%      5,000   29.61     2.66    16.998    -0.6%
  50%   5%    10%     15,000   30.15     4.20    20.604   +20.5%
  50%  10%    10%      5,000   30.15     3.45    17.889    +4.6%
   0%   5%     0%      5,000   28.80     2.61    20.589   +20.4%
```

??? question "Hint: reading the rows"
    Row 3 (30% small) is the router's break-even. Row 4: tripling the reasoning budget turns a 15%
    saving into a 20% increase. Row 5: doubling exceptions also erases the saving, so the exception
    rate is a number to monitor. The last row is a router that sends nothing to the small model.

## Knowledge check

1. Write the formulas for the latency and cost of one reasoning-model call, and name the variable that
   usually dominates both.
2. Why does an MoE model need memory for all its parameters but compute only for some?
3. AtlasMart's long-context idea puts 100,000 policy tokens into each question. Compute the daily input
   cost at the illustrative rate and give two non-cost reasons to prefer retrieval.
4. Why is the refund-exception route selected by the policy engine rather than by the router?
5. In the AI-assisted remediation design, what can an instruction planted in a log line achieve, and
   what stops it from doing more?

??? success "Answers"
    1. Latency ≈ `t0 + (R + V) / T`; cost = `(I × p_in + (R + V) × p_out) ÷ 10⁶`. Reasoning tokens `R`
       usually dominate both because they are output tokens, generated serially and priced higher.
    2. The router may send any token to any expert, so all experts must be resident; each token passes
       through only its top `k` experts, so compute follows the active parameters.
    3. `10,000 × 100,000 × 0.5 ÷ 10⁶ = 500 CU/day` (against 18.25 for RAG at large-model rates).
       Information in the middle of long contexts is used less reliably, and whole documents bypass
       section-level permission filtering; changes also mean resending everything.
    4. The exception flag is a fact from the system of record; the router is a model guess that can
       misroute, and misrouting an exception to the small model is the costly error.
    5. At most a proposal from the catalogue. The deterministic executor, approval bound to the plan
       hash, catalogue-only operations, and just-in-time credentials stop any action the human did not
       approve.

## Architecture discussion questions

1. A provider releases a reasoning model that is cheaper per token than AtlasMart's large model.
   Should it replace the large model on every route? What would you measure first, and what limits
   would you set in the gateway?
2. The operations team wants the support agent assistant to learn from supervisor corrections every
   night. Design a safe alternative that captures the benefit without continual weight updates.
3. A carrier proposes connecting its claims agent to AtlasMart's assistant over A2A. What identity,
   trust, and governance decisions must be made before the first call, and which OWASP agentic risks
   would you review?

## Summary

Durable ideas sit under fast-moving model news. Test-time compute buys quality with tokens and
latency, so reasoning belongs on named request classes with budgets, asynchronous paths, and evaluation
at the deployed budget. Routing between small and large models remains the main cost lever when it
routes on facts and counts its own cost. Mixture of experts changes serving more than application
design. Retrieval stays the default over long context for large, permissioned corpora. Continual weight
updates stay experimental. Multi-agent systems, agent ecosystems, AI-native operations, self-healing,
and AI security operations share one rule: the model proposes, deterministic least-privilege systems
enforce, and humans approve what matters. For AtlasMart, the 2027 design saves about 15% only if three
measured shares hold.

## Related topics

- **Before:** [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md);
  [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md);
  [Agent and multi-agent patterns](../agentic-ai/agent-and-multi-agent-patterns.md);
  [Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md)
- **Alongside:** [MCP and A2A protocols](../agentic-ai/mcp-and-a2a-protocols.md);
  [Advanced and long-running agents](../agentic-ai/advanced-and-long-running-agents.md);
  [AI evaluation](../ai-security-and-governance/ai-evaluation.md);
  [AI observability](../ai-security-and-governance/ai-observability.md);
  [NIST AI RMF and OWASP GenAI guidance](../ai-security-and-governance/nist-ai-rmf-and-owasp-genai-guidance.md);
  [Case study 20](../end-to-end-case-studies/cs-20-cloud-operations-agent-with-least-privilege.md);
  [Case study 21](../end-to-end-case-studies/cs-21-multi-agent-research-workflow.md)
- **Next:** [edge and distributed cloud for on-device small models](edge-and-distributed-cloud.md);
  [cyber resilience and AI-assisted threat hunting](cyber-resilience.md).

## References

| Source | Type | Checked |
|---|---|---|
| C. Snell et al., [Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters](https://arxiv.org/abs/2408.03314) (2024) | Paper | 2026-12-11 |
| J. Wei et al., [Chain-of-Thought Prompting Elicits Reasoning in Large Language Models](https://arxiv.org/abs/2201.11903) (2022) | Paper | 2026-12-11 |
| N. Shazeer et al., [Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer](https://arxiv.org/abs/1701.06538) (2017) | Paper | 2026-12-11 |
| W. Fedus, B. Zoph, N. Shazeer, [Switch Transformers: Scaling to Trillion Parameter Models with Simple and Efficient Sparsity](https://arxiv.org/abs/2101.03961) (2021) | Paper | 2026-12-11 |
| L. Chen, M. Zaharia, J. Zou, [FrugalGPT: How to Use Large Language Models While Reducing Cost and Improving Performance](https://arxiv.org/abs/2305.05176) (2023) | Paper | 2026-12-11 |
| N. F. Liu et al., [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172) (2023) | Paper | 2026-12-11 |
| J. Kirkpatrick et al., [Overcoming catastrophic forgetting in neural networks](https://arxiv.org/abs/1612.00796) (2017) | Paper | 2026-12-11 |
| C. E. Jimenez et al., [SWE-bench: Can Language Models Resolve Real-World GitHub Issues?](https://arxiv.org/abs/2310.06770) (2023) | Paper | 2026-12-11 |

## Review notes

- Canonical page for D27-T07. In depth: reasoning models and test-time compute, small models and
  routing, mixture of experts and serving, long context versus retrieval, continual learning risks,
  multi-agent collaboration, agent identity, trust, ecosystems, and governance, AI-assisted operations
  and self-healing with oversight, and the AtlasMart 2027 arithmetic with a real-run mini-lab. Defined
  only: autonomous software engineering, AI-native applications and operations, AI security
  operations, AI observability, human-agent collaboration, knowledge distillation (Hinton et al.,
  arXiv 1503.02531), and self-consistency (Wang et al., arXiv 2203.11171); both titles checked.
- Maturity labels are this page's judgment as of 2026-12-11, not a cited ranking; no commercial model
  is named. MoE statements use symbols; `2 × N_active` FLOPs per token is labelled an approximation.
- New AtlasMart assumptions: 50% read-only share, 10% escalation, router call 600/20 tokens, 5% refund
  exceptions (150/day), 5,000 reasoning tokens, reasoning rates 1.0/4 CU per million, T = 50 tokens/s,
  a 300 s limit on the asynchronous exception route, a 100,000-token long-context subset. Results:
  30.15M input and 2.70M output tokens/day, 14.604 CU/day against 17.1. Reconcile with D24 pages.
- arXiv abstract titles matched on 2026-12-05; all reference URLs returned HTTP 200 on 2026-12-11.
