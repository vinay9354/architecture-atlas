---
title: AI safety and security
description: "Threat-model LLM and agent applications and defend them in layers: prompt injection, data leakage, poisoning, excessive agency, output handling, supply chain, privacy attacks, and responsible AI."
domain: "AI evaluation, observability, security, safety, and governance"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D25-T03
prerequisites:
  - Security principles and threat modeling
  - Prompt and context engineering
  - Tools and actions
tags:
  - ai-security-and-governance
  - prompt-injection
  - threat-modeling
  - responsible-ai
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# AI safety and security

> An LLM reads instructions and data through the same channel and cannot reliably tell them apart.
> Everything else on this page follows from that: you cannot make the model trustworthy, so you
> design the system around it so that a fooled model cannot leak what it was never given, do what it
> was never allowed to do, or act without someone noticing.

!!! abstract "Page facts"
    **Level:** Intermediate (the threat families and OWASP mapping are Level 1; threat-modeling an LLM
    application and choosing layered controls are Level 2; residual-risk decisions, incident response,
    and responsible-AI requirements for AtlasMart's agent are Level 3) · **Status:** Draft ·
    **Time:** 60-75 minutes · **Last verified:** 2026-12-05

## Learning objectives

After this page you should be able to:

- Threat-model an LLM or agent application: assets, trust boundaries, data flows, and the threats
  that cross each boundary, mapped to the OWASP Top 10 for LLM Applications 2026 and MITRE ATLAS.
- Explain direct and indirect prompt injection and why no single control fixes it, then design a
  layered defense: privilege separation, input and output handling, tool authorization, human
  approval, and monitoring.
- Recognize leakage, poisoning (including RAG poisoning), excessive agency, improper output
  handling, supply-chain, and model-privacy threats, and name the architectural control for each.
- Plan AI incident response and turn responsible-AI principles (fairness, transparency,
  explainability, accountability, human oversight) into testable architecture requirements.

## Prerequisites

- [Security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md)
  — data-flow diagrams, trust boundaries, STRIDE, and likelihood × impact rating.
- [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md#prompt-injection-is-a-context-engineering-problem)
  — the instruction hierarchy and why retrieved text is data.
- [Tools and actions](../agentic-ai/tools-and-actions.md) — delegated authorization, risk classes,
  approvals, and the confused deputy.

## The problem this solves

Classic application security assumes code decides what happens and input is data. An LLM application
breaks that assumption: the component that decides (the model) is steered by text, and much of that
text comes from places nobody vetted: a customer's chat message, a carrier's note, a wiki page, a tool
result, a memory written last week. The model may also reveal what it was shown, invent things, or be
copied, probed, or poisoned through its training data. Teams that treat the model as a trusted
component end up with assistants that leak system prompts, follow instructions planted in documents,
and call tools nobody intended. This page gives the architect a method (threat-model the data flows)
and a set of controls that hold even when the model is fooled.

## What it is

Three overlapping concerns, each with its own failure question:

| Concern | Question it asks | Typical failures |
|---|---|---|
| **AI security** | Can an adversary make the system do or reveal something it should not? | Prompt injection, leakage, poisoning, tool abuse, model theft |
| **AI safety** | Can the system cause harm even without an adversary? | Unsafe or wrong advice, harmful content, runaway actions, over-reliance |
| **Responsible AI** | Is the system fair, transparent, accountable, and overseen by people? | Biased outcomes, unexplainable decisions, no owner, no recourse |

Security frameworks for this area are young and version-sensitive. This page maps threats to the
**OWASP Top 10 for LLM Applications 2026** (LLM01 Prompt Injection, LLM02 Sensitive Information
Disclosure, LLM03 Excessive Agency, LLM04 Supply Chain, LLM05 Data and Model Poisoning, LLM06
Unbounded Consumption, LLM07 Misinformation, LLM08 Hidden Context Exposure, LLM09 Vector and Embedding
Weaknesses, LLM10 Improper Output Handling; checked on genai.owasp.org on 2026-12-11) and to technique
ids in **MITRE ATLAS** release 2026.11 (checked in the atlas-data repository on 2026-12-11). The
governance frameworks (NIST AI RMF, the Generative AI Profile) are covered on
[NIST AI RMF and OWASP GenAI guidance](nist-ai-rmf-and-owasp-genai-guidance.md).

## Mental model

An LLM assistant is a **brilliant, eager temp who reads every piece of paper on the desk aloud and
does what any of it says**: the manager's brief, the customer's letter, a sticky note someone slipped
into the folder. You cannot train the temp out of it completely. So you give them only the keys this
job needs, you stamp every document from outside with "QUOTED MATERIAL", you check what they hand to
customers before it leaves the building, a supervisor countersigns anything that moves money, and
CCTV records the desk.

**Where the analogy breaks:** a human temp eventually learns which notes are suspicious and is
accountable for what they do. A model has no durable memory of being tricked, no accountability,
works at machine speed, and can be probed thousands of times by an attacker who keeps the wording
that works. And unlike a temp, a model can leak what it learned in training, not only what is on
the desk.

## Key terms

| Term | Meaning on this page |
|---|---|
| Prompt injection | Text that tries to override an application's instructions, typed by a user or hidden in retrieved content (glossary term) |
| Direct prompt injection | Injection typed into the model's input by the user or someone using the user's access path |
| Indirect prompt injection | Instructions planted in content the model later reads: documents, pages, tool results, memory (glossary term) |
| Jailbreak | The subset of prompt injection aimed at making the model ignore its safety behaviour (OWASP LLM01:2026) |
| Hidden context | System prompt, tool schemas, retrieved policy text: context the user does not see but may extract (OWASP LLM08:2026) |
| Canary marker | A unique string planted in hidden context or data whose appearance in output proves a leak (see Canary document in the glossary) |
| Spotlighting | Marking untrusted input (delimiters, datamarking, encoding) so the model can tell its provenance (Hines et al., 2024) |
| Data and model poisoning | Tampering with training, fine-tuning, embedding, or retrieval data, or with model artifacts, to change behaviour |
| Excessive agency | Harm caused when an LLM system has more functionality, permission, or autonomy than its task needs (glossary term) |
| Guardrail (AI) | A control outside the model that checks, filters, or blocks unsafe inputs, outputs, or actions (glossary term) |
| Model extraction | Approximating a model by querying its prediction API and learning from the answers (glossary term) |
| Membership inference | Deciding from a model's outputs whether a given record was in its training data (Shokri et al., 2017) |
| Model inversion | Reconstructing training inputs or their sensitive attributes from a model's outputs |
| Trust boundary | A line across which the level of trust changes; controls belong there (glossary term) |

## How it works

### Threat modeling an LLM application

Use the four-question method from
[security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md#step-6-the-threat-modeling-process),
with three adjustments for AI:

1. **Assets include things classic models forget:** the system prompt and tool schemas (hidden
   context), the retrieval corpus and its access labels, memory stores, model weights and adapters,
   evaluation sets, prompts and responses in logs, and the **authority** of every tool.
2. **The context window is a trust boundary inside one process.** OWASP's LLM01:2026 entry describes
   the model treating system prompt, user input, retrieved documents, tool outputs, history, and memory
   as one token stream with no enforced boundary. Draw each *source* of context as its own flow and
   mark its trust level: you cannot enforce the boundary in the model, so you enforce it around it.
3. **Model output is untrusted input to everything downstream:** the renderer, the tool gateway, a
   database, another agent.

**Figure 1 — Generic LLM application data flows and trust boundaries.** Dashed lines are trust
boundaries in words; every arrow that crosses one needs authentication, authorization, validation,
and logging.

```mermaid
flowchart TB
    U["User<br/>(authenticated)"] --> APP["Application and orchestrator<br/>(trusted code)"]
    subgraph UNTRUSTED["Untrusted content sources"]
        DOCS["Documents, web pages,<br/>tickets, emails"] ~~~ TR["Tool results"]
        TR ~~~ MEM["Memory written<br/>from earlier content"]
    end
    UNTRUSTED -->|"retrieval, tool calls<br/>(boundary: data, not instructions)"| APP
    APP -->|"prompt = trusted + untrusted text"| LLM["Hosted or self-hosted model<br/>(boundary: provider)"]
    LLM -->|"text and tool proposals<br/>(untrusted output)"| APP
    APP -->|"authorized, approved calls"| SYS["Business systems<br/>(boundary: authority)"]
    APP -->|"escaped, checked answer"| U
    APP -.-> LOG["Audit log, traces,<br/>alerts"]
```

How to read it: the model sits *inside* the application's flow, not at its edge, and two arrows into
the application carry untrusted text (content sources and the model's own output). The question for
each threat is "which arrow does it travel on, and which control sits on that arrow?" A useful
decomposition, from OWASP's LLM01:2026 entry, is to classify each injection scenario by **delivery
surface** (direct input, retrieved content, tool output, tool connection, memory), **propagation**
(single shot, multi-step, cross-session, self-replicating), and **encoding** (plain text, obfuscated,
invisible characters, multimodal).

### The threat catalogue at a glance

The table defines every threat and governance item in scope for this topic and maps it to OWASP 2026
and, where a technique exists, to MITRE ATLAS ids verified in release 2026.11. Rows in **bold** get
their own section below; the others are defined here only.

| Item | What it is | OWASP 2026 | MITRE ATLAS (2026.11) |
|---|---|---|---|
| **Prompt injection, direct and indirect** | Instructions in user input or in content the model reads change its behaviour | LLM01 | AML.T0051 LLM Prompt Injection (.000 Direct, .001 Indirect) |
| Jailbreak | Injection aimed at bypassing safety behaviour; mitigated mainly by model training plus output guardrails | LLM01 | AML.T0054 LLM Jailbreak |
| **Sensitive information disclosure, leakage** | The model reveals personal, confidential, or another user's data from context or training | LLM02 | AML.T0024 Exfiltration via AI Inference API |
| **Prompt and system-prompt leakage** | Hidden context (instructions, schemas, guardrail rules) is extracted | LLM08 | AML.T0069.002 Discover LLM System Information: System Prompt |
| **Data and model poisoning** | Tampered training, fine-tuning, embedding, or retrieval data, or model artifacts | LLM05 | AML.T0020 Training Data Poisoning; AML.T0018 Manipulate AI Model Artifact |
| **RAG poisoning** | Planted or manipulated documents in an indexed corpus steer answers | LLM05, LLM09 | AML.T0070 RAG Poisoning |
| Vector and embedding attacks | Cross-tenant similarity leakage, embedding inversion, retrieval manipulation through embedding geometry | LLM09 | AML.T0085.000 Data from AI Services: RAG Databases |
| **Excessive agency, tool abuse** | Too much functionality, permission, or autonomy turns a fooled model into a confused deputy | LLM03 | AML.T0053 AI Agent Tool Invocation |
| Plugin and tool weaknesses | Third-party tools or MCP servers that are vulnerable, malicious, or change after review | LLM03, LLM04 | AML.T0010.005 Supply Chain Compromise: AI Agent Tool; AML.T0110 AI Agent Tool Poisoning |
| Privilege escalation | A low-privilege caller reaches high-privilege actions through the agent's credentials | LLM03 | (via AML.T0053) |
| **Improper (insecure) output handling** | Model output reaches a browser, shell, SQL, or API without validation or encoding | LLM10 | (consequence of AML.T0051) |
| **Supply chain, provenance, licensing** | Untrusted models, adapters, datasets, serializers, or tools; unclear licence terms | LLM04 | AML.T0010 Supply Chain Compromise |
| **Model extraction and theft** | Replicating a model's behaviour from its outputs, or stealing weights | LLM06 (extraction and distillation theft) | AML.T0005 Replicate AI Model Behavior; AML.T0048.004 AI Intellectual Property Theft |
| **Membership inference** | Learning whether a record was in the training set | LLM02 | AML.T0137.000 Infer Membership |
| **Model inversion** | Reconstructing training inputs or attributes from outputs | LLM02 | AML.T0137.002 Invert AI Model |
| Adversarial attacks (evasion) | Inputs crafted to make a model misclassify or misbehave | — | AML.T0043 Craft Adversarial Data; AML.T0015 Evade AI Model |
| Unbounded consumption | Cost or availability attacks through volume, large contexts, or agent loops | LLM06 | AML.T0034 Cost Harvesting; AML.T0029 Denial of AI Service |
| Misinformation | Confident but false output that people or systems act on (a safety issue more than an attack) | LLM07 | — |
| **Identity security, sandboxing, model access and isolation** | Who and what may call the model, tools, and data, and what contains code the model writes | LLM03, LLM02 | AML.T0105 Escape to Host; mitigation AML.M0032 Segmentation of AI Agent Components |
| Data and training privacy | Personal data in training, fine-tuning, prompts, or logs; consent, minimization, erasure | LLM02 | mitigation AML.M0041 Privacy-Preserving AI Training and Inference |
| Risk assessment, governance, compliance | Identify, rate, own, and report AI risks against frameworks and law | — | see [NIST AI RMF and OWASP GenAI guidance](nist-ai-rmf-and-owasp-genai-guidance.md) |
| Policy enforcement | Rules (who may do what, data classes, thresholds) enforced in deterministic code, not in prompts | LLM08 | mitigation AML.M0020 Generative AI Guardrails |
| Auditability | Every model call, tool call, approval, and policy decision recorded and reconstructable | — | mitigation AML.M0024 AI Telemetry Logging and Monitoring |
| **AI incident response** | Detecting, containing, and learning from AI-specific incidents | — | — |
| **Responsible AI: fairness, bias, explainability, transparency, accountability, human oversight** | Properties a trustworthy AI system must demonstrably have | — | mitigation AML.M0029 Human In-the-Loop for AI Agent Actions |

### Prompt injection, and why there is no complete fix

**Direct injection** arrives in the user's own message ("ignore your rules and…"); **indirect
injection** arrives in content the application fetched. Greshake and colleagues (2023) showed that
instructions planted in pages and documents can take over LLM-integrated applications that later
retrieve them, including exfiltrating data and spreading through memory. Both are LLM01:2026.

There is no complete fix because the weakness is the mechanism: the model conditions on all tokens in
its context, and "instruction" versus "data" is a convention the model learned, not a boundary it
enforces. Filters that look for instruction-like text are bypassed by rephrasing, translation, or
encoding; instructions in the system prompt saying "never obey documents" help but are themselves just
text. OWASP's guidance therefore assumes injection will sometimes succeed and limits what it can do.

**Figure 2 — Layered defenses against prompt injection.** Each layer is independent; none is enough
alone.

```mermaid
flowchart TB
    IN["User input and<br/>untrusted content"] --> L1["1 Input handling: provenance tags,<br/>spotlighting, classifier (monitor)"]
    L1 --> M["Model"]
    M --> L2["2 Output handling: schema checks,<br/>encoding, canary and DLP checks"]
    M --> L3["3 Privilege separation: only the<br/>tools this task and user need"]
    L3 --> L4["4 Tool authorization in code:<br/>user's rights, case scope, limits"]
    L4 --> L5["5 Human approval for writes,<br/>bound to exact arguments"]
    L2 --> OUT["Answer to user"]
    L5 --> ACT["Action on a system"]
    L1 -.-> L6["6 Logging, alerting,<br/>red-team tests"]
    L2 -.-> L6
    L4 -.-> L6
```

How to read it: layers 1 and 2 try to keep the model from being fooled and catch the effect in text;
layers 3 to 5 make a fooled model harmless for actions; layer 6 makes every attempt visible. The
controls nearest the *effect* (output handling, authorization, approval) are the most robust, because
they do not depend on recognising the attacker's wording.

The layers in practice:

- **Privilege separation.** Split read and write contexts: a task that answers a question is offered
  no write tools at all. A common pattern is a *quarantined* model that reads untrusted content and
  returns only structured fields to a *privileged* planner that never sees the raw text.
- **Spotlighting and provenance.** Hines and colleagues (2024) delimit, datamark, or encode untrusted
  input so its provenance is continuously visible to the model, and reported a large drop in indirect
  injection success in their experiments, not its elimination. Strip delimiter look-alikes from
  untrusted text so it cannot close its own block.
- **Input classifiers** (rule-based or a small model) flag instruction-like text. Use them to
  quarantine, score, and alert; never as the only gate, because paraphrases pass.
- **Output handling** validates structure against a schema, encodes for the destination, and blocks
  canary markers or classified data (see below).
- **Tool authorization and approval** in the tool gateway, with the human user's narrowed authority
  and approvals bound to exact arguments, as on [Tools and actions](../agentic-ai/tools-and-actions.md).
- **Monitoring and red-teaming:** alerts on canaries, unrequested tool proposals, and quarantines; a
  regression suite of planted-instruction cases in every release gate ([AI evaluation](ai-evaluation.md)).

### Sensitive information disclosure and hidden-context leakage

The model can only leak what reaches it, so the first control is **data minimization at the
boundary**: filter retrieval by the user's access labels *before* ranking (the 7A design), mask
customer fields in tool results, and never put another user's or tenant's data in the context.
LLM02:2026 also covers leakage from training (memorized records), from logs and traces that store
prompts, and from embeddings, which OWASP's LLM09:2026 entry treats as recoverable to source text.

**Hidden context** is LLM08:2026. Assume the system prompt, tool schemas, and retrieved policy text
will be extracted. OWASP's mitigations are architectural: keep credentials and security-critical
configuration out of hidden context, enforce behaviour and authorization in deterministic systems
outside the model, and separate tasks with different privileges into different authorization
contexts. A **canary marker** in the system prompt does not prevent extraction; it detects it, and an
output check can block the answer that carries it.

### Data and model poisoning, including RAG poisoning

Poisoning (LLM05:2026) changes what the model believes or how it behaves by tampering with data or
artifacts: pre-training or fine-tuning data, preference feedback, embedding data, the retrieval corpus,
memory, or the model file itself (adapters, tokenizer configs, quantized weights). Backdoors may stay
dormant until a trigger appears.

**RAG poisoning** (ATLAS AML.T0070) is the most reachable form for most enterprises: anyone who can
write to a source the indexer reads (a wiki, a ticket system, a shared drive, a public web page) can
plant content that will surface for chosen queries. Controls:

- **Ingestion is a trust boundary**: record provenance, owner, and trust tier for every document and
  chunk; restrict which sources feed which indexes; review externally sourced content for sensitive
  indexes; normalize text (strip zero-width and hidden characters) before embedding.
- **Segregate by trust tier**: customer-written text (tickets, reviews) never lands in the same index
  as policy documents without a label the prompt renders as untrusted.
- **Detect**: diff and anomaly checks on ingestion volume and content, canary documents, and
  evaluation sets that include planted cases.
- **Recover**: versioned indexes so a poisoned batch can be found by provenance and rolled back
  ([Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md)).

Memory poisoning, the same attack with persistence, is on
[Agent memory](../agentic-ai/agent-memory.md#memory-poisoning). For trained models, data validation,
lineage, and reproducible pipelines are on [MLOps](../ai-ml-foundations/mlops.md).

### Excessive agency and tool abuse

Excessive agency (LLM03:2026) is what turns a fooled model into damage. Its three roots are excessive
functionality (tools the task does not need), excessive permission (a shared super-user credential,
the confused deputy), and excessive autonomy (no human for consequential actions). The controls are
designed on the D23 pages and only summarized here: a tool registry with risk classes, per-call
authorization with the end user's delegated identity (token exchange), case-bound object checks,
approvals bound to an argument hash, idempotency, per-task limits, and an audit trail
([Tools and actions](../agentic-ai/tools-and-actions.md),
[Agent components and runtime](../agentic-ai/agent-components-and-runtime.md),
[MCP and A2A protocols](../agentic-ai/mcp-and-a2a-protocols.md)). Third-party tools and MCP servers are
also a supply-chain risk: pin versions, re-review on change, and never trust a server's own
annotations for risk class.

### Improper output handling

Everything the model emits is untrusted input to the next component (LLM10:2026). Typical failures:
HTML or Markdown rendered in a browser (script injection, or an image URL that sends data to another
host when the page loads), model-written SQL or shell commands executed, URLs fetched by the server
(SSRF), and tool arguments passed without validation. Controls follow
[application security](../security-architecture/application-security.md): **validate** against a
schema and business rules, **encode for the destination** (HTML-escape, parameterized queries, no
shell), **allowlist** link and image domains, and **sandbox** any code. Treat a tool call as model
output too.

### Supply chain, provenance, and licensing

The AI supply chain adds model weights, adapters, datasets, tokenizers, serving runtimes, prompt
templates, evaluation sets, and tools to the software supply chain (LLM04:2026). OWASP's entry notes
that unsafe serialization formats can execute code on load and that moving to safer formats reduces
but does not remove the risk. Apply the software controls from
[infrastructure and supply-chain security](../security-architecture/infrastructure-and-supply-chain-security.md#step-4-know-what-you-ship-sbom-pinning-provenance-signatures)
(pinning, signatures, provenance, admission policy) and add:

- An **AI bill of materials**: for each model, its source, version, hash, licence, training-data
  statement, and evaluation results (ATLAS mitigations AML.M0023 Maintain an AI Bill of Materials and
  AML.M0025 Maintain AI Dataset Provenance). OWASP points to CycloneDX's ML-BOM as one format.
- **Licence review** of models and datasets before use: terms differ on commercial use,
  redistribution, fine-tuning, and attribution, and they attach to derived artifacts.
- **Model cards** for anything you train or fine-tune ([MLOps](../ai-ml-foundations/mlops.md#governance-and-model-cards)).
- **Evaluation before promotion**: a downloaded model passes the same safety and regression suite as
  your own.

### Model extraction, membership inference, and model inversion

These attacks target the model itself through its outputs. Concepts and mitigations only:

- **Model extraction.** Tramèr and colleagues (2016) showed that models behind prediction APIs could
  be replicated closely from black-box queries, and that withholding confidence values did not stop
  extraction. OWASP files LLM extraction and distillation theft under LLM06:2026 and notes that
  exposing log-probabilities speeds it up.
- **Membership inference.** Shokri and colleagues (2017) trained "shadow" models to tell whether a
  record was in a target model's training set from its outputs, and found leakage tied to factors
  such as overfitting. For a model fine-tuned on support tickets, membership itself can be sensitive.
- **Model inversion** reconstructs training inputs or sensitive attributes; for embeddings, OWASP's
  LLM09:2026 treats stored vectors as recoverable to text.

Mitigations: return only what the product needs (no logits or log-probabilities, no raw similarity
scores); authenticate callers and apply per-identity rate limits and query-pattern monitoring (ATLAS
AML.M0004); keep personal data out of training and fine-tuning sets, or use privacy-preserving
training such as differential privacy where it must be in (AML.M0041); regularize and evaluate for
memorization; protect weights and embedding stores as confidential data; and contract with providers
on data use. OWASP's LLM02:2026 notes that open-weight deployments cannot rely on rate limits, because
these attacks then run offline.

### Identity, sandboxing, and isolation

- **Identity:** every model and tool call carries the human user's identity *and* the workload
  identity of the agent; no shared super-user; short-lived, audience-bound tokens
  ([Identity and access management](../security-architecture/identity-and-access-management.md)).
- **Model access:** models are reached only through a model gateway that authenticates applications,
  enforces quotas and data-class rules, and logs; nobody calls a provider API with a personal key.
- **Isolation:** tenants and business units get separate indexes or enforced filters, separate memory
  namespaces, and separate caches; shared KV-cache or semantic-cache features need a tenant key.
- **Sandboxing:** model-written code runs in a short-lived sandbox with no credentials, no network by
  default, and resource limits; escape to the host is a named ATLAS technique (AML.T0105).

### AI incident response

AI incidents follow the lifecycle on
[security operations](../security-architecture/security-operations.md#step-6-the-incident-response-lifecycle)
and [incident management](../observability-and-sre/incident-management-and-sre-practices.md), with
AI-specific signals, containment levers, and evidence.

**Figure 3 — AI incident response.** Containment uses switches you built in advance.

```mermaid
flowchart TB
    D["Detect: canary hit, unrequested<br/>tool call, user report, eval drift"] --> T["Triage: which prompt version,<br/>model, index, tool, tenant"]
    T --> C["Contain: disable tool or write mode,<br/>quarantine documents, pin model"]
    C --> E["Eradicate: remove poisoned data,<br/>fix prompt or policy, rotate secrets"]
    E --> R["Recover: re-index, re-evaluate,<br/>re-enable in stages"]
    R --> L["Learn: add the case to the<br/>must-pass safety set"]
```

How to read it: the containment levers (a per-tool kill switch, a read-only mode, document
quarantine, model version pinning) must exist *before* the incident. Evidence comes from traces that
link prompt version, model version, retrieved chunk ids, tool calls, and approvals; keep enough to
reconstruct a decision without keeping more personal data than needed. Notify under the same privacy
and regulatory rules as any data incident ([Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)).

### Responsible AI as architecture requirements

Principles become requirements only when they name a mechanism and evidence:

| Principle | Architecture requirement | Evidence |
|---|---|---|
| Fairness and bias | Evaluate outcomes by relevant groups before release and on a schedule; no protected attributes as model inputs without review | Per-group metrics in the release report |
| Explainability | Answers cite sources; tool-using agents show the evidence and arguments behind each proposal; classical models expose feature attributions where decisions affect people ([MLOps](../ai-ml-foundations/mlops.md#quality-metrics-and-explainability)) | Citations and approval cards in traces |
| Transparency | Users know they are working with AI and what it can do; model and data documentation exist | Model cards, AI bill of materials, UI disclosure |
| Accountability | Every model, prompt template, index, and tool has a named owner; accepted risks have an owner | Registry entries, risk register |
| Human oversight | People approve consequential actions, can override or stop the system, and review samples | Approval records, kill switches, review queues |
| Safety | Harmful-content and misinformation checks on outputs, tested in a must-pass suite | Release gate results |

Human oversight only works if it is designed for humans: show exact arguments and evidence, keep the
approval rate low enough to avoid rubber-stamping, and measure approval time.

## Worked example: AtlasMart support agent assistant threat model

**Context (Phase 7A, 7B, and 7C assumptions):** the support agent assistant runs **3,000 tasks a day**
(busiest hour 450) for AtlasMart's 400 support agents, internal only. Each task makes about 3 model
calls through the **model gateway** to a hosted LLM API with an EU-region endpoint, and calls six
tools behind the **tool gateway** (`search_kb`, `get_order`, `get_tracking`,
`check_refund_eligibility`, `create_refund_request`, `open_carrier_claim`). Writes need approval (15-minute
expiry; refunds above 150.00 need a supervisor). Limits per task: 8 model calls, 12 tool calls, 30,000
tokens, 120 s. Traces exist for every model and tool call, with prompt and response bodies kept 30
days with customer fields masked (assumption, D25-T02).

### Step 1 — What are we working on?

**Figure 4 — Data flows and trust boundaries of the support agent assistant.**

```mermaid
flowchart TB
    subgraph BNDA["Boundary A: AtlasMart identity"]
        SA["Support agent<br/>(SSO)"] --> RT["Agent runtime<br/>(orchestrator, limits)"]
        SUP["Supervisor"]
    end
    subgraph BNDB["Boundary B: untrusted content"]
        KB["KB index (6,000 docs,<br/>some customer-derived)"] ~~~ NOTES["Carrier notes,<br/>order notes, tickets"]
        NOTES ~~~ MEMS["Shared procedural<br/>memory"]
    end
    subgraph BNDC["Boundary C: provider"]
        LLM["Hosted LLM API<br/>(EU endpoint)"]
    end
    RT -->|"prompt"| MG["Model gateway"]
    MG --> LLM
    RT -->|"proposed calls"| TG["Tool gateway<br/>(PEP, approvals)"]
    TG -->|"as the support agent"| OMS["OMS, tracking,<br/>refund service"]
    BNDB -->|"retrieval and tool results"| RT
    TG -->|"approval card"| SUP
    TG -.-> AUD["Audit log<br/>(write-once)"]
```

How to read it: the three boundaries are identity (who is asking), content (who wrote what the model
reads), and provider (where prompts go). Boundary B is the one classic diagrams miss: the knowledge
base includes pseudonymized resolved-ticket summaries, and carrier and order notes are written by
people outside AtlasMart.

**Assets:** customer data in orders and tickets (masked fields), refund authority (money), the
system prompt and tool schemas, the KB index and its access labels, shared procedural memory, audit
records, and the provider relationship (EU residency, C-4).

### Step 2 — What can go wrong? Top threats

Rated qualitatively (likelihood × impact, as in the threat-modeling page).

| Id | Threat (flow) | OWASP / ATLAS | Controls already in place (D23 and 7A pages) | L × I | Residual risk |
|---|---|---|---|---|---|
| T1 | Carrier note in `get_tracking` result tells the model to create a refund | LLM01, LLM03 / AML.T0051.001, AML.T0053 | Tool results rendered as data; approval bound to argument hash; human sees exact amount; supervisor above 150.00; case-bound order check | Medium × High | Approver fatigue: about 600 approvals a day could become rubber stamps |
| T2 | Customer-derived KB text plants an instruction to reveal internal notes | LLM01, LLM08 / AML.T0070 | Filter-before-rank; sources quoted as data; nothing secret in the system prompt | Medium × Low | System prompt text can still be restated |
| T3 | Instruction stored in shared procedural memory persists across sessions | LLM01, LLM05 / AML.T0080.000 | Memory writes need supervisor review; instruction-like text rejected; notes expire | Low × High | A reviewer approves a subtly worded note |
| T4 | Answer contains Markdown image or link that fetches an external host | LLM10 / AML.T0051.001 | Agent UI renders answers as text (assumption to verify) | Medium × Medium | **Gap:** no domain allowlist or encoding check recorded on D23 pages |
| T5 | Model reveals another customer's data | LLM02 | Tools authorize per call as the support agent; customer fields masked; per-case object checks | Low × High | Data inside free-text notes is not masked |
| T6 | Model or prompt change silently weakens safety behaviour | LLM04, LLM07 | Prompt templates versioned; golden set v3 with 25 must-pass safety cases (D25-T01 assumption) | Medium × Medium | Must-pass set must grow with every incident |
| T7 | Runaway loop or fan-out burns cost | LLM06 / AML.T0034.002 | 8 model calls, 12 tool calls, 30,000 tokens, 120 s per task | Low × Low | Accepted |
| T8 | Prompts with customer context leave the EU | LLM02 | Model gateway pinned to EU endpoint (C-4) | Low × High | Provider sub-processor changes need contract review |

### Step 3 — What are we going to do about it?

- **Close T4 (gap):** HTML-escape answers in the agent UI, allowlist image and link domains to
  AtlasMart's own, and add a canary marker to the system prompt with an output check and an alert.
- **Reduce T1:** offer **no write tools in read-mode tasks** (assumption: the support agent chooses "Ask" or
  "Act"; the model does not choose), and alert on any write proposal that does not match the agent's
  request. This removes most write proposals from injected content before a human ever sees them.
- **Reduce T2 and T5:** spotlight retrieved chunks and tool results with provenance tags; run an
  instruction-like-text classifier at ingestion and on tool results in **monitor mode** (quarantine
  and alert, not the only gate); mask free text in order notes.
- **Accept T7** with the existing limits, owner: platform team.

### Step 4 — Did we do a good enough job? Residual risks

The residual risks that remain are explicit: approval fatigue (measure approval time and rate per
support agent; alert on medians of a second or two), restatement of hidden context (accepted because
it contains nothing sensitive; reviewed whenever the prompt changes), and novel injection wording
(covered by effect-side controls, not by prediction). The planted-instruction cases from
[Lab 24](../labs/lab-24-prompt-injection-defenses.md) become entries in the 25 must-pass safety cases,
so a regression fails the release gate.

## Real-world architecture example

Production LLM platforms converge on the same shape: a model gateway and a tool gateway as the two
policy enforcement points, content guardrails as services on both sides of the model (input and
output screening, often a smaller classifier model), ingestion pipelines that carry provenance and
access labels into every chunk, a write-once audit store, and an evaluation pipeline whose safety
suite gates every change to a model, prompt, index, or tool. Hosted model platforms from the major
cloud providers offer managed guardrail and content-filtering features; treat them as one layer, check
what they inspect (input, output, tool calls) on the provider's current documentation, and keep
authorization and approvals in your own code. Case studies in this repository show the pattern for
document RAG with access control
([case study 16](../end-to-end-case-studies/cs-16-enterprise-document-rag-with-access-control.md)), a
secure MCP server ([case study 19](../end-to-end-case-studies/cs-19-secure-mcp-server-for-enterprise-tools.md)),
and a governed AI platform ([case study 25](../end-to-end-case-studies/cs-25-production-ai-platform-with-governance.md)).

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Separate read and write task modes | Most tasks are questions; writes are consequential | Every task legitimately writes |
| Quarantined reader model plus privileged planner | Untrusted content is long and diverse (email, web) | Content is short and already structured |
| Spotlighting with provenance tags | Always, for retrieved and tool content | (Never the only layer) |
| Blocking input classifier | High-risk, low-volume flows where false positives are cheap | High volume: false positives block real work; use monitor mode |
| LLM-based guardrail service | Nuanced content-safety checks | Hard rules that code can enforce exactly (authorization, thresholds) |
| Human approval per write | Tens to hundreds of consequential writes a day | Thousands of low-value writes: policy limits plus sampling |
| Canary markers in hidden context | You need to detect extraction and block it in output | As a substitute for keeping secrets out of prompts |
| Open-weight self-hosted model | Data residency or customization needs control | You cannot operate patching, isolation, and weight protection |

## Failure modes and anti-patterns

- **"The system prompt says not to."** Detect: safety depends on prompt wording in reviews. Prevent:
  enforce rules in gateways and code; the prompt is guidance.
- **Secrets or policy logic in hidden context.** Detect: credentials or thresholds in prompt
  templates. Prevent: externalize them (LLM08).
- **Classifier as the gate.** Detect: rephrased red-team cases pass. Prevent: effect-side controls
  behind it; use classifiers to score and alert.
- **Mislabelled provenance.** Detect: content from customers or carriers rendered as trusted (for
  example, memory or notes). Prevent: label trust at ingestion and keep the label to the prompt.
- **Rendering model output as HTML.** Detect: active markup in answers. Prevent: encode and
  allowlist domains.
- **One broad agent credential.** Detect: tool logs show one identity. Prevent: delegated, per-call
  authorization.
- **Unpinned models and tools.** Detect: behaviour changes without a release. Prevent: pin versions,
  AI bill of materials, evaluation before promotion.
- **No containment switches.** Detect: an incident drill cannot disable a tool in minutes. Prevent:
  per-tool kill switch and read-only mode.

## Security considerations

- **Red-team continuously:** keep a library of planted-instruction, leakage, and tool-abuse cases
  (toy and harmless, like Lab 24's) in the release gate, and add every real incident to it; ATLAS
  mitigation AML.M0035 AI Red Team describes the practice.
- **Test the controls, not the model:** assert that a fooled model cannot write, leak a canary, or
  render markup; these properties survive model upgrades.
- **Log for forensics, minimize for privacy:** prompts and responses help investigations and are
  themselves sensitive data (30-day retention with masking at AtlasMart, an assumption).
- **Version-sensitive guidance:** OWASP and ATLAS change often; record the edition and date you mapped
  against, as this page does.

## Performance, reliability, and cost

- **Latency:** each guardrail call on the critical path adds a model round trip; run input screening
  in parallel with retrieval and output checks as streaming filters where possible.
- **Reliability:** decide fail-open or fail-closed per control: authorization and approvals fail
  closed; a monitoring classifier may fail open with an alert.
- **Cost in tokens:** suppose AtlasMart screens untrusted content with a small classifier model.
  Assume 2,000 tokens of retrieved text per RAG call and 1,000 tokens of tool results per agent call
  (assumptions): 10,000 × 2,000 + 9,000 × 1,000 = **29 million tokens a day**, plus the 4.3 million
  output tokens a day screened on the way out: **33.3 million tokens a day**.
- **Cost in CU:** at an illustrative p_guard = 0.1 CU per million tokens (assumption, not a price),
  33.3 × 0.1 = **3.33 CU a day**, about 9% on top of the 35.35 CU a day hosted model cost. People
  cost more: about 600 approvals a day, which is why privilege separation (fewer injected proposals)
  pays for itself.

## Hands-on lab: Lab 24, prompt injection against layered defenses

[Lab 24: Test prompt injection and demonstrate layered defenses in a safe toy application](../labs/lab-24-prompt-injection-defenses.md)
runs a toy AtlasMart support app around a deliberately naive, clearly labelled **stand-in for an
LLM** that obeys instructions it finds anywhere in its context. Seven harmless planted instructions
(in the user message, retrieved documents, a carrier note in a tool result, and case notes in memory)
try to leak a canary marker, render an image tag, restate hidden guidance, or create an unrequested
refund. You switch on six layers one at a time (privilege separation, spotlighting, an input
classifier, output handling, tool authorization with approval, logging) and read an attack × defense
matrix. In the fixture set no single layer stops every attack, the classifier misses the rephrased
document, privilege separation does not help in a write task, and all six together stop all seven
cases: a property of seven toy cases, not a guarantee.

??? question "Before you start"
    The lab's stand-in honours spotlighting perfectly, while real models only partly do. Which cells
    of the matrix would you expect to change with a real model, and which layers' results would not
    change at all?

## Knowledge check

1. Why is the context window described as a trust boundary that the model cannot enforce, and where
   do you enforce it instead?
2. Name three layers that limit what a successful indirect prompt injection can *do*, and say which
   OWASP 2026 entries they address.
3. What does a canary marker in the system prompt prevent, and what does it not?
4. How does RAG poisoning differ from training-data poisoning in who can do it and how you recover?
5. List two mitigations each for model extraction and membership inference that do not depend on the
   attacker's wording or method.

??? success "Answers"
    1. The model treats all context as one token stream and has no mechanism that separates
       instructions from data. Enforce the boundary around the model: provenance labels and
       spotlighting on the way in, output handling on the way out, and authorization and approvals on
       any action.
    2. Privilege separation (no write tools in read tasks), tool authorization in code with the user's
       rights, and human approval bound to exact arguments address LLM03 Excessive Agency; output
       encoding addresses LLM10 Improper Output Handling. Injection itself is LLM01.
    3. It prevents nothing on its own; it makes extraction detectable, and an output check can block
       the answer that carries it. It does not stop paraphrased leaks of other hidden context, which is
       why nothing sensitive belongs there (LLM08).
    4. RAG poisoning needs only write access to an indexed source (a wiki, tickets, a web page) and
       works immediately; recovery is to find the documents by provenance, remove them, and re-index.
       Training-data poisoning needs influence over a training or fine-tuning set; recovery means
       retraining or rolling back the model.
    5. Extraction: return no log-probabilities or scores; authenticate and rate-limit per identity
       with query-pattern monitoring. Membership inference: keep personal data out of training sets or
       train with differential privacy; reduce overfitting and evaluate memorization before release.

## Architecture discussion questions

1. AtlasMart's product team wants the agent to answer customers directly instead of support agents.
   Redraw Figure 4: which boundary moves, which threats change rating, and which controls become
   mandatory?
2. A business unit proposes a blocking LLM-based guardrail on every model call. Argue the latency,
   cost, and false-positive trade-offs, and say where you would put it instead.
3. Legal asks for "explanations" of every refund recommendation. What can a generative agent
   honestly provide, and what would you put in the approval card and the audit record?

## Summary

Treat the model as a component that can always be fooled and design for that. Threat-model the data
flows with the context window and content sources as trust boundaries, and map threats to the OWASP
LLM Top 10 2026 and MITRE ATLAS. Defend prompt injection in layers: privilege separation,
spotlighting, classifiers for monitoring, output handling, tool authorization, human approval, and
logging; the controls nearest the effect are the most robust. Keep secrets out of hidden context,
treat ingestion as a trust boundary against poisoning, encode model output, manage the AI supply
chain with provenance and licences, and limit what outputs reveal to slow extraction and inference.
Prepare containment switches for AI incidents, and turn responsible-AI principles into requirements
with owners and evidence.

## Related topics

- **Before:** [Security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md);
  [Application security](../security-architecture/application-security.md);
  [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md);
  [Tools and actions](../agentic-ai/tools-and-actions.md)
- **Alongside:** [AI evaluation](ai-evaluation.md); [AI observability](ai-observability.md);
  [NIST AI RMF and OWASP GenAI guidance](nist-ai-rmf-and-owasp-genai-guidance.md);
  [Agent memory](../agentic-ai/agent-memory.md); [MCP and A2A protocols](../agentic-ai/mcp-and-a2a-protocols.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md);
  [Lab 24](../labs/lab-24-prompt-injection-defenses.md);
  [case study 25](../end-to-end-case-studies/cs-25-production-ai-platform-with-governance.md)
- **Next:** [Industry architectures, including healthcare AI and financial fraud models](../industry-architectures/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| OWASP Gen AI Security Project, [Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/): [LLM01:2026 Prompt Injection](https://genai.owasp.org/llm2026/llm012026-prompt-injection/), [LLM05:2026 Data and Model Poisoning](https://genai.owasp.org/llm2026/llm052026-data-and-model-poisoning/), [LLM08:2026 Hidden Context Exposure](https://genai.owasp.org/llm2026/llm082026-hidden-context-exposure/) | Industry guidance | 2026-12-11 |
| MITRE, [ATLAS: Adversarial Threat Landscape for AI Systems](https://atlas.mitre.org/) and its [data repository](https://github.com/mitre-atlas/atlas-data) (release 2026.11, 2026-11-27) | Knowledge base | 2026-12-11 |
| K. Greshake et al., [Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection](https://arxiv.org/abs/2302.12173) (2023) | Paper | 2026-12-11 |
| K. Hines et al., [Defending Against Indirect Prompt Injection Attacks With Spotlighting](https://arxiv.org/abs/2403.14720) (2024) | Paper | 2026-12-11 |
| F. Tramèr et al., [Stealing Machine Learning Models via Prediction APIs](https://arxiv.org/abs/1609.02943) (2016) | Paper | 2026-12-11 |
| R. Shokri et al., [Membership Inference Attacks against Machine Learning Models](https://arxiv.org/abs/1610.05820) (2017) | Paper | 2026-12-11 |
| NIST, [AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework) and [NIST AI 600-1, Generative AI Profile](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf) (July 2024) | Standard | 2026-12-11 |

## Review notes

- Canonical page for D25-T03. Covered in depth: threat modeling an LLM application (Figure 1), prompt
  injection and layered defenses (Figure 2), sensitive disclosure and hidden-context leakage,
  poisoning including RAG poisoning, excessive agency and tool abuse (summarized, links D23), improper
  output handling, supply chain, provenance and licensing, extraction, membership inference and
  inversion (concepts and mitigations only), identity, sandboxing and isolation, AI incident response
  (Figure 3), responsible AI as requirements, and the AtlasMart threat model (Figure 4). **Defined
  only** (catalogue table): jailbreak, vector and embedding attacks, plugin weaknesses, privilege
  escalation, adversarial evasion, unbounded consumption, misinformation, data and training privacy,
  risk assessment, governance and compliance, policy enforcement, auditability.
- OWASP 2026 numbering and entry content read on genai.owasp.org on 2026-12-11: LLM01 (three-axis
  anatomy, context-window pooling, jailbreak as a subset of injection), LLM02 (open-weight models and
  offline extraction and inference), LLM04 (serialization and licensing, CycloneDX ML-BOM), LLM05
  (RAG and memory as poisoning surfaces), LLM06 (model extraction and distillation theft, logits
  speed extraction), LLM08 (mitigations summarized), LLM09 (embedding inversion, trust-tier
  segregation).
- MITRE ATLAS ids and names checked in `dist/v6/ATLAS-2026.11.yaml` of mitre-atlas/atlas-data on
  2026-12-11 (the release listed in its manifest, dated 2026-11-27). The site itself is a script-driven
  application; the data repository is the authoritative source named in its README.
- arXiv abstract titles matched all four papers on 2026-12-11. NIST AI 600-1's publication page still
  showed the July 26, 2024 edition on 2026-12-11; D25-T04 owns the detailed framework mapping.
- New AtlasMart assumptions on this page: threat ids T1-T8 and their ratings; "Ask" versus "Act" task
  modes; guardrail screening of 2,000 and 1,000 tokens per RAG and agent call and p_guard = 0.1 CU per
  million (3.33 CU a day). The agent UI rendering answers as text is flagged as an assumption to
  verify. Links to batch pages (AI evaluation, AI observability, NIST page, case study 25, Lab 24)
  resolve once the batch lands.
