---
title: NIST AI RMF and OWASP GenAI guidance
description: "How to use the NIST AI RMF, its Generative AI Profile, and the OWASP Top 10 for LLM Applications 2026 in architecture work: risk registers, design reviews, and control maps, with versions recorded."
domain: "AI evaluation, observability, security, safety, and governance"
level: Intermediate
status: Draft
estimated_time: "45-60 minutes"
last_verified: 2026-12-11
coverage_ids:
  - D25-T04
prerequisites:
  - AI safety and security
  - Security principles and threat modeling
  - Compliance and regulatory frameworks
  - Tools and actions
tags:
  - ai-security-and-governance
  - ai-governance
  - risk-management
  - owasp
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# NIST AI RMF and OWASP GenAI guidance

> Two free documents do most of the work of organizing AI risk. NIST's AI Risk Management Framework
> says **what an organization should be doing** about AI risk, from policy to monitoring. OWASP's Top 10
> for LLM Applications says **what goes wrong in LLM software** and how to defend against it. An
> architect uses the first to structure the risk register and the second to check the design, and
> records which version of each was used, because both change.

!!! abstract "Page facts"
    **Level:** Intermediate (purpose, functions, and the OWASP list are Level 1; profiles, risk
    register entries, and control maps are Level 2; combining both across a portfolio of AI systems,
    with evidence and version drift, is Level 3) · **Status:** Draft · **Time:** 45-60 minutes ·
    **Last verified:** 2026-12-11

!!! warning "Version-sensitive page"
    On 2026-12-11 NIST's AI RMF page announced an initial public draft of the framework's successor,
    published on 9 December 2026 under a new name (see the versions table). AI RMF 1.0 remains the
    final published version; the draft is open for comment. Re-check both before relying on this page.

## Learning objectives

After this page you should be able to:

- Explain the purpose of the NIST AI RMF, its four functions, how categories and subcategories are
  numbered, its trustworthiness characteristics, and how profiles tailor it.
- Describe how the Generative AI Profile (NIST AI 600-1) extends the framework for generative AI.
- Name the ten OWASP Top 10 for LLM Applications 2026 items and give one architecture control for each.
- Write an AI risk register entry and a control map that link both documents to evidence, and say
  what neither document can do for you.

## Prerequisites

- [AI safety and security](ai-safety-and-security.md) — the threats and defences this page organizes.
- [Security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md)
  — risk, likelihood, impact, and STRIDE.
- [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)
  — obligations, control mapping, and evidence.
- [Tools and actions](../agentic-ai/tools-and-actions.md) — the AtlasMart support agent assistant and its
  six tools.

## The problem this solves

Teams that ship an LLM feature meet many concerns at once: prompt injection, leaked customer data,
confident wrong answers, runaway cost, unclear ownership, changing model versions, and regulators'
questions. Without a shared structure each review starts from a blank page and nobody can say whether
the organization is managing AI risk. A **management framework** says which outcomes an AI risk
program should achieve; a **threat catalogue** says which failure classes to design against. Used
together, with recorded versions, they turn "is this AI system safe?" into named risks, owners,
controls, and evidence.

## What it is

The **NIST AI Risk Management Framework (AI RMF)** is a voluntary framework from the US National
Institute of Standards and Technology for managing risks of AI systems across their lifecycle. Version
1.0 (NIST AI 100-1, January 2023) has two parts: Part 1 frames AI risk, the AI actors involved, and the
characteristics of trustworthy AI; Part 2, the **Core**, lists outcomes grouped into four functions
(Govern, Map, Measure, Manage), and explains **profiles**. A companion **Playbook** suggests actions
for each outcome. The **Generative AI Profile** (NIST AI 600-1, July 2024) applies the framework to
generative AI.

The **OWASP Top 10 for LLM Applications** is a community list, from the OWASP Gen AI Security Project,
of the ten most important security risk classes for applications built on large language models, each
with examples, prevention advice, and attack scenarios. The **2026 edition** is current. A separate
**OWASP Top 10 for Agentic Applications 2026** covers risks specific to autonomous agents.

They answer different questions:

| Question | NIST AI RMF (+ profiles) | OWASP LLM Top 10 |
|---|---|---|
| Scope | The organization and the AI system's whole lifecycle | The LLM application's design and code |
| Covers | Governance, context, measurement, response; safety, fairness, privacy, security, and more | Security and misuse risks of LLM applications |
| Unit | Outcomes (categories and subcategories) | Risk classes with mitigations |
| Typical user | Risk, governance, and product leads; architects | Architects, developers, security engineers, testers |
| Form | Voluntary framework, not a checklist or certification | Community awareness list, not a standard to certify against |

### Versions and editions (checked)

| Document | Publisher | Version or edition | Status when checked | Checked |
|---|---|---|---|---|
| AI Risk Management Framework, NIST AI 100-1 | NIST | 1.0, 26 January 2023 | Final; the published framework | 2026-12-11 |
| Super Intelligence Risk Management Framework (SI RMF 2.0), NIST SP 2400-101 initial public draft | NIST | Initial public draft, 9 December 2026; comments until 8 February 2027 | Draft successor to AI RMF 1.0 (details below) | 2026-12-11 |
| AI RMF Playbook | NIST (resource center) | Online resource, no version number shown | Companion to 1.0; NIST says it plans to revise resources after the 2.0 final | 2026-12-11 |
| Generative AI Profile, NIST AI 600-1 | NIST | 26 July 2024 | Final cross-sectoral profile and companion to AI RMF 1.0 | 2026-12-05 |
| Profile on Trustworthy AI in Critical Infrastructure | NIST | Concept note, 7 April 2026 | Concept note, not yet a profile | 2026-12-05 |
| Cyber AI Profile, NIST IR 8596 | NIST | Initial preliminary draft, 16 December 2025 | Draft community profile of the Cybersecurity Framework 2.0; no later draft listed | 2026-12-11 |
| OWASP Top 10 for LLM Applications | OWASP Gen AI Security Project | 2026 edition (resource page dated 3 August 2026) | Current; items LLM01-LLM10 below | 2026-12-11 |
| OWASP Top 10 for Agentic Applications | OWASP Gen AI Security Project | 2026 edition, items ASI01-ASI10 | Current | 2026-12-05 |

**About the 2.0 draft.** It updates AI RMF 1.0 in response to the July 2025 White House AI Action
Plan and community feedback. Its cover says an executive order of 29 September 2026 directed agencies
to say "super intelligence" instead of "artificial intelligence", so the draft calls the technology
"SI". It keeps the four functions, 19 categories, and 72 subcategories, says its changes are meant to
be backwards compatible with existing mappings and profiles, retitles some categories, renames the
fairness characteristic "Fair", and adds "Accurate, with Systematic Error Managed". This page teaches
the final 1.0 structure; check mappings against the 2.0 text when it is final.

## Mental model

Think of a **building's safety program and a fire inspector's checklist**. The program (AI RMF) says
who is responsible, how hazards are identified and measured, and what happens when an alarm goes off,
for every hazard. The checklist (OWASP) lists the ten commonest ways one type of building catches fire
and what to install against each. A program without a checklist has good meetings and blocked exits; a
checklist without a program passes inspection once and decays.

**Where the analogy breaks:** fire codes are law and inspectors certify; neither the AI RMF nor the
OWASP list is law, and nobody certifies against them. AI hazards also change faster than buildings: a
new model version, a new tool, or a new attack class can change the risk overnight, which is why both
documents are revised and why each use must record the version.

## Key terms

| Term | Meaning on this page |
|---|---|
| AI RMF | NIST's voluntary AI Risk Management Framework; version 1.0 is NIST AI 100-1 |
| Function | One of the four top-level groups of outcomes: Govern, Map, Measure, Manage |
| Category / subcategory | Numbered outcomes inside a function, for example MAP 1 and MAP 1.1 |
| Trustworthiness characteristics | The properties of trustworthy AI the framework names (seven in 1.0) |
| Profile (AI RMF) | A tailoring of the functions and subcategories to a use case, a sector, or a point in time |
| TEVV | Test, evaluation, verification, and validation: NIST's umbrella term for assessing AI systems |
| Confabulation | NIST's term for confidently stated false content; see Hallucination in the glossary |
| Control (security) | A safeguard with an owner and a way to test it (glossary term) |
| Control mapping | A table linking each control to the framework items it addresses (glossary term) |
| Risk register | The list of named risks with owner, rating, treatment, and residual rating |
| Residual risk | The risk that remains after controls, compared against the organization's tolerance |
| Prompt injection / Excessive agency | See the glossary; OWASP LLM01:2026 and LLM03:2026 |

## How it works

### The AI RMF in one page

The framework frames **risk** as a combination of the probability of an event and the magnitude of its
consequences, and stresses that AI risk depends on context: the same model is low risk in one use and
high risk in another. It names **AI actors** (designers, developers, deployers, operators, evaluators,
affected people) across an AI lifecycle, so that each outcome has someone who can achieve it.

**Figure 1 — The four functions of the AI RMF Core.** Govern underlies the other three.

```mermaid
flowchart TB
    G["GOVERN<br/>policies, roles, culture,<br/>third-party risk"]
    MAP["MAP<br/>context, intended use,<br/>impacts, components"]
    MS["MEASURE<br/>methods, metrics, TEVV,<br/>tracking over time"]
    MG["MANAGE<br/>prioritize, treat, monitor,<br/>respond and recover"]
    G --> MAP
    G --> MS
    G --> MG
    MAP --> MS
    MS --> MG
    MG -->|"lessons, incidents,<br/>new context"| MAP
```

How to read it: the framework calls Govern a cross-cutting function that enables the other three.
Map establishes context and identifies risks, Measure assesses them, and Manage acts on them; the
arrow back from Manage shows that the cycle repeats as the system and its use change. NIST says the
functions may be performed in any order as useful, though after Govern most users start with Map.

The functions break down into numbered categories and subcategories (1.0 titles paraphrased):

| Function | Categories in 1.0 | Subcategories | What the categories are about |
|---|---|---|---|
| GOVERN | GOVERN 1-6 | 19 | Policies and processes; accountability and training; workforce diversity and accessibility; a risk-aware culture; engagement with relevant AI actors; third-party software, data, and supply chain |
| MAP | MAP 1-5 | 18 | Context; categorizing the system; capabilities, benefits, and costs; risks of all components including third parties; impacts on people, organizations, and society |
| MEASURE | MEASURE 1-4 | 22 | Methods and metrics; evaluation for trustworthiness characteristics; tracking risks over time; feedback on how well measurement works |
| MANAGE | MANAGE 1-4 | 13 | Prioritizing and responding; maximizing benefits and minimizing harm; third-party risks; response, recovery, and communication |

A subcategory is one testable outcome. Examples used later on this page: **GOVERN 1.6** (an inventory
of AI systems exists), **MAP 1.1** (intended purpose, context, and expectations are documented),
**MEASURE 2.7** (security and resilience are evaluated and documented), **MANAGE 2.4** (mechanisms
exist to supersede, disengage, or deactivate a system), and **MANAGE 4.1** (post-deployment monitoring
is in place). Outcomes say *what* must be true, never *which* product or technique achieves it.

### Trustworthiness characteristics

AI RMF 1.0 names seven characteristics of trustworthy AI: **valid and reliable**; **safe**; **secure
and resilient**; **accountable and transparent**; **explainable and interpretable**;
**privacy-enhanced**; and **fair, with harmful bias managed**. The framework treats valid and reliable
as a necessary condition for the others, and accountable and transparent as related to all of them.
They trade off against each other (more explanation can expose more about the system; stronger privacy
can reduce accuracy), so a risk decision names which characteristic it favours. The 2.0 draft lists
eight, splitting accuracy with systematic error managed out as its own characteristic.

For an architect, each characteristic becomes **measurable acceptance criteria**: valid and reliable
becomes evaluation scores on a golden set ([AI evaluation](ai-evaluation.md)); secure and resilient
becomes red-team results and fallback behaviour; privacy-enhanced becomes masking and retention rules;
accountable and transparent becomes traces, audit records, and a named owner
([AI observability](ai-observability.md)).

### Profiles: tailoring the framework

A **profile** selects and interprets the framework's outcomes for a context. AI RMF 1.0 describes three
kinds: **use-case profiles** (the framework applied to one setting, such as hiring), **temporal
profiles** (a **current profile** of how AI risk is managed today and a **target profile** of where
the organization wants to be, whose difference is the gap to close), and **cross-sectoral profiles**
(risks common to many sectors, such as using large language models or cloud services). NIST does not
prescribe a template.

**Figure 2 — How the documents layer in practice.** Frameworks set outcomes; catalogues and your
threat model supply concrete risks; controls and evidence are yours.

```mermaid
flowchart TB
    F["AI RMF Core<br/>functions, categories, subcategories"] --> X["Cross-sectoral profile<br/>Generative AI Profile (NIST AI 600-1)"]
    X --> U["Use-case profile<br/>AtlasMart support agent assistant"]
    O["Threat catalogues<br/>OWASP LLM and Agentic Top 10s"] --> R["Risk register<br/>named risks, owners, ratings"]
    U --> R
    R --> C["Control map<br/>control, owner, evidence"]
    C --> T["Current vs target profile<br/>gaps and action plan"]
```

How to read it: the left chain narrows from the general framework to one system; the OWASP catalogues
feed concrete threats into the same register. Only the bottom two boxes are specific to your
organization, and only they can be audited, because they carry owners and evidence.

### The Generative AI Profile (NIST AI 600-1)

The profile is a cross-sectoral profile and companion to AI RMF 1.0. It does two things:

1. **Names twelve risks unique to or made worse by generative AI:** CBRN information or capabilities;
   confabulation; dangerous, violent, or hateful content; data privacy; environmental impacts; harmful
   bias or homogenization; human-AI configuration (for example over-reliance and automation bias);
   information integrity; information security; intellectual property; obscene, degrading, or abusive
   content; and value chain and component integration.
2. **Lists suggested actions per AI RMF subcategory**, each with an action ID tied to the function and
   subcategory (for example GV-1.1-001 is the first suggested action for GOVERN 1.1; MP, MS, and MG
   tag Map, Measure, and Manage), the generative AI risks it addresses, and the AI actor tasks it
   concerns. It covers only some subcategories, and not every action applies to every actor: a
   deployer calling a hosted model does different things from the model's developer.

The profile's public working group focused on four primary considerations: governance, content
provenance, pre-deployment testing, and incident disclosure. Use the profile as a **starting list of
risks and actions** for any LLM system, then keep what applies to your role.

### The OWASP Top 10 for LLM Applications 2026

The 2026 edition (checked 2026-12-11) lists the items below. The control column is one architecture
control, not the whole defence; the last column names the page in this atlas that covers it in depth.

| ID | Risk class | One architecture control | Covered on |
|---|---|---|---|
| LLM01:2026 | Prompt Injection | Treat all retrieved and tool content as data; enforce authorization, scope, and approvals outside the model | [AI safety and security](ai-safety-and-security.md) (D25-T03); [Tools and actions](../agentic-ai/tools-and-actions.md) (D23-T05); [Lab 24](../labs/lab-24-prompt-injection-defenses.md) |
| LLM02:2026 | Sensitive Information Disclosure | Filter by the user's access label before ranking and mask personal fields before prompts and logs | [Data security and privacy](../security-architecture/data-security-and-privacy.md) (D12-T05); [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md) (D22-T01) |
| LLM03:2026 | Excessive Agency | Register only needed tools, run them with the user's delegated rights, require approval for writes | [Tools and actions](../agentic-ai/tools-and-actions.md) (D23-T05); [Agent fundamentals](../agentic-ai/agent-fundamentals.md) (D23-T01) |
| LLM04:2026 | Supply Chain | Admit models, datasets, and tool servers only through a registry with provenance, licence, and pinned versions | [Infrastructure and supply chain security](../security-architecture/infrastructure-and-supply-chain-security.md) (D12-T06); [AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md) (D24-T04) |
| LLM05:2026 | Data and Model Poisoning | Control who can add documents and memories; validate and version ingested content; evaluate before release | [Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md) (D22-T02); [Agent memory](../agentic-ai/agent-memory.md) (D23-T04) |
| LLM06:2026 | Unbounded Consumption | Per-task, per-user, and per-team budgets and quotas in the gateway, with cost alerts | [Agent components and runtime](../agentic-ai/agent-components-and-runtime.md) (D23-T02); [AI gateway exercise](../system-design-exercises/ai-gateway.md) |
| LLM07:2026 | Misinformation | Ground answers in cited, current sources; verify claims before acting; evaluate groundedness | [AI evaluation](ai-evaluation.md) (D25-T01); [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md) (D22-T01) |
| LLM08:2026 | Hidden Context Exposure | Keep secrets and security logic out of system prompts, tool schemas, and retrieved policy text | [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md) (D21-T03); [AI safety and security](ai-safety-and-security.md) |
| LLM09:2026 | Vector and Embedding Weaknesses | Enforce permissions in the vector store per chunk; isolate tenants; protect embeddings as sensitive data | [Embeddings and vector indexes](../rag-and-vector-search/embeddings-and-vector-indexes.md) (D22-T03); [RAG platform components](../rag-and-vector-search/rag-platform-components.md) (D22-T06) |
| LLM10:2026 | Improper Output Handling | Validate model output against a schema and encode it before it reaches SQL, shells, templates, or tools | [Application security](../security-architecture/application-security.md) (D12-T04); [Tools and actions](../agentic-ai/tools-and-actions.md) |

Two entries are worth reading in full. **LLM07 Misinformation** covers credible but wrong or
unsupported output that drives decisions or agent actions; mitigations include grounding, separating
generation from execution ("claim, check, then act"), and approvals for high-impact actions. **LLM08
Hidden Context Exposure** covers system prompts, developer instructions, retrieved policy text, and
tool schemas being extracted or inferred: never rely on hidden context as a security control. Re-map
material that uses the 2025 numbering (for example "System Prompt Leakage") rather than mixing it.

**For agents**, also read the **OWASP Top 10 for Agentic Applications 2026**: ASI01 Agent Goal
Hijack, ASI02 Tool Misuse and Exploitation, ASI03 Identity and Privilege Abuse, ASI04 Agentic Supply
Chain Vulnerabilities, ASI05 Unexpected Code Execution, ASI06 Memory and Context Poisoning, ASI07
Insecure Inter-Agent Communication, ASI08 Cascading Failures, ASI09 Human-Agent Trust Exploitation,
and ASI10 Rogue Agents. Most map to D23 pages: tools, memory, protocols
([MCP and A2A](../agentic-ai/mcp-and-a2a-protocols.md)), and long-running agents. MITRE ATLAS
complements both lists with a knowledge base of adversary tactics and techniques against AI systems,
useful for threat modeling and red-team planning.

### Using both in architecture work

**Figure 3 — Where each document enters the delivery lifecycle.**

```mermaid
flowchart TB
    I["Intake: AI system<br/>inventory entry"] --> D["Design review:<br/>threat model with OWASP lists"]
    D --> RR["Risk register:<br/>rated risks mapped to AI RMF"]
    RR --> CM["Control map:<br/>owner and evidence per control"]
    CM --> RG["Release gate:<br/>evaluation and must-pass cases"]
    RG --> MO["Monitoring and incidents:<br/>MANAGE 4, MEASURE 3"]
    MO --> RR
```

How to read it: the inventory entry (GOVERN 1.6) starts the process; the design review uses OWASP as a
checklist of failure classes inside a normal [threat model](../security-architecture/security-principles-and-threat-modeling.md);
the register records each risk with its AI RMF function and subcategory; the control map links each
control to owners and evidence; the release gate produces measurement evidence; production monitoring
and incidents feed new risks back into the register.

Practical rules:

1. **Map, do not duplicate.** One control set, mapped to both documents and any other framework, as
   on [compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md#step-3-map-one-control-to-many-frameworks);
   NIST also publishes crosswalks from the AI RMF to other standards.
2. **Record versions** ("AI RMF 1.0; NIST AI 600-1; OWASP LLM Top 10 2026") and re-map deliberately
   when an edition changes: the 2025 and 2026 OWASP numbering differ.
3. **OWASP in design reviews, the AI RMF in governance reviews:** "which of these ten can happen here,
   and what stops it?" versus "who owns this, how do we know it works, what happens when it fails?"
4. **Make every control testable.** A control without evidence is an intention.
5. **Classify per system.** A read-only search assistant and a refund agent need different depth.

### Limits: what neither document does

- **Voluntary, not compliance.** The AI RMF is a voluntary framework; following it is not a
  certification and does not by itself show compliance with any law. The OWASP list is an awareness
  document; "OWASP compliant" is not a meaningful claim.
- **Outcomes, not designs.** Neither tells you which architecture to build; both assume you will
  threat-model your own system.
- **Incomplete by design.** A top ten is a prioritized list, not a complete one; the GAI profile
  covers only some subcategories.
- **Regulation is separate.** Laws on AI exist and vary by jurisdiction. As one dated example, the
  European Commission's AI Act page (last updated 27 November 2026, checked 2026-12-11) describes
  Regulation (EU) 2024/1689, which entered into force on 1 August 2024, as a risk-based framework
  (unacceptable, high, transparency, and minimal or no risk) applicable from 2 August 2026 with
  exceptions; after a 2026 amendment, obligations for high-risk systems in the areas of its Annex III
  apply from 2 December 2027. Whether a given system falls in a category is a legal question: take it to counsel, and
  use the AI RMF and OWASP controls as the engineering evidence counsel will ask for.

## Worked example: AtlasMart's AI risk register entry and control map

**Context (Phase 7B and 7C facts and assumptions).** The AtlasMart support agent assistant acts for one
of the support agents: 3,000 tasks/day (busiest hour 450), 3 model calls per task (9,000 calls/day),
six tools behind a tool gateway, about 600 write proposals/day (about 500 refund requests and 100
carrier claims), about 50 refunds/day above the 150.00 supervisor threshold, approvals expiring after
15 minutes, and per-task limits of 8 model calls, 12 tool calls, 30,000 tokens, and 120 s. All model
calls go through the model gateway to a hosted LLM API in the EU region (C-4). Evaluation uses golden
set v3 (300 support questions, 100 agent task scenarios) with 25 must-pass safety cases; 1% of answers
are reviewed by supervisors; traces cover every model and tool call.

**New assumptions on this page:** a 1-5 likelihood and 1-5 impact scale; a risk appetite of residual
score at most 6 for risks that can move customer money; an AI risk committee (head of support, security
architect, data protection lead, platform lead) that meets monthly; and the treatments and dates below.

### The register entry

| Field | Entry |
|---|---|
| ID and title | R-AG-01 — Injected instruction leads to an unauthorized refund request |
| System and inventory ref | Support agent assistant, AI inventory AI-SYS-004 (GOVERN 1.6) |
| Risk owner | Head of customer support; control owners per row of the control map |
| Cause, event, consequence | Text planted in a carrier note or order message (cause) steers the model to propose `create_refund_request` for the wrong order or amount (event), so money is paid out wrongly and trust is lost (consequence) |
| Exposure | About 500 refund proposals/day; every task reads untrusted carrier or customer text |
| AI RMF mapping | MAP 1.1 (intended use: assist, never decide refunds alone); MAP 5.1 (likelihood and impact rated here); MEASURE 2.7 (security evaluated); MANAGE 1.3 (response planned); MANAGE 4.1 (monitored after deployment) |
| GAI Profile risks | Information security; human-AI configuration (approval fatigue, over-reliance) |
| OWASP mapping | LLM01:2026 Prompt Injection (primary); LLM03:2026 Excessive Agency; LLM10:2026 Improper Output Handling; agentic ASI01 Agent Goal Hijack, ASI09 Human-Agent Trust Exploitation |
| Inherent rating (no controls) | Likelihood 4 × impact 4 = 16 |
| Preventive controls | Tool gateway authorizes as the human agent, case-bound orders only; amount at most the eligibility maximum; approval bound to exact arguments; supervisor above 150.00; idempotency key from the approval |
| Detective controls | Must-pass injection cases in the release gate; trace query for write proposals following untrusted text; daily refund anomaly report |
| Corrective controls | Cancel pending refund (compensation); kill switch that disables write tools in the gateway (MANAGE 2.4); incident runbook |
| Residual rating | Likelihood 2 × impact 4 = 8: above appetite 6 |
| Treatment decision | Add a per-agent daily refund value cap and an alert at 3 times the agent's 30-day median, which bounds the loss of any one compromise: residual 2 × 3 = 6, within appetite. Due before the 2027 Q1 release |
| Key risk indicators | Must-pass injection cases: 25 of 25 passing; approval median time above 10 s (below suggests rubber-stamping); refunds cancelled after approval per week |
| Evidence | Gateway policy test report; evaluation report for golden set v3; approval audit records; anomaly report history |
| Versions used | AI RMF 1.0; NIST AI 600-1 (2024); OWASP LLM Top 10 2026; OWASP Agentic Top 10 2026 |
| Review | Monthly by the committee; immediately on a model, prompt, or tool change |

The scale is simple on purpose. What matters is that the residual score is compared with a stated
appetite, and a score above appetite forces a decision with a name on it.

### The control map for the whole assistant

**Figure 4 — From risk to evidence for R-AG-01.**

```mermaid
flowchart TB
    R["R-AG-01 injected refund<br/>LLM01, LLM03, LLM10"] --> P["Preventive: gateway authz,<br/>bound approvals, caps"]
    R --> D["Detective: must-pass cases,<br/>trace queries, anomaly report"]
    R --> K["Corrective: cancel refund,<br/>kill switch, runbook"]
    P --> E["Evidence store:<br/>tests, reports, audit records"]
    D --> E
    K --> E
    E --> C["Monthly committee:<br/>residual vs appetite"]
```

How to read it: one risk fans out into three kinds of control, and every control must leave evidence
in one place. The committee reviews evidence, not intentions.

| Control | OWASP 2026 | AI RMF (1.0 subcategory) | Owner | Evidence |
|---|---|---|---|---|
| C01 Tool gateway: delegated per-user authorization, bound approvals, supervisor threshold | LLM01, LLM03 | MANAGE 1.3 | Platform team | Gateway policy tests in CI |
| C02 25 must-pass injection and safety cases in the release gate | LLM01 | MEASURE 2.7, MEASURE 2.6 | ML team | Evaluation report per release |
| C03 Filter by access label before ranking | LLM02, LLM09 | MEASURE 2.10 | Search team | Retrieval permission tests |
| C04 Mask customer fields in prompts and traces; bodies kept 30 days | LLM02 | MEASURE 2.10 | Platform team | Masking test and retention job log |
| C05 Model, dataset, and tool-server provenance in the registry; pinned versions | LLM04 | GOVERN 6.1, MANAGE 3.2 | Platform team | Registry export |
| C06 Only owners can publish documents; ingestion validation; memory writes reviewed | LLM05 | MAP 4.1 | Knowledge team | Ingestion audit log |
| C07 Per-task limits and team quotas in the gateway; cost alerts | LLM06 | MANAGE 2.4 | Platform team | Quota configuration and alert history |
| C08 Cited answers only; 1% supervisor review; claim-check-act for refunds | LLM07 | MEASURE 2.5, MANAGE 4.1 | Support operations | Review log and groundedness scores |
| C09 No secrets or authorization logic in prompts or tool schemas | LLM08 | MAP 4.1 | Security architect | Prompt repository scan |
| C10 Schema validation of every tool argument and output encoding | LLM10 | MEASURE 2.7 | Platform team | Contract tests |
| C11 Inventory entry, named owner, documented intended use and limits | (governance) | GOVERN 1.6, GOVERN 2.1, MAP 1.1, MAP 2.2 | Head of support | Inventory record and use-case profile |
| C12 AI incident runbook and disclosure path | (governance) | MANAGE 4.3, GOVERN 4.3 | Security operations | Runbook and exercise record |

**Temporal profile.** The current profile shows strong MEASURE coverage (evaluation was built first)
and weaker GOVERN coverage: no inventory existed before this review and no incident runbook covered AI
behaviour. The target profile for 2027 Q1 adds C11 and C12 and the refund cap; the gap list is the
action plan the committee tracks.

## Real-world architecture example

Organizations with several AI systems tend to converge on: an **AI system inventory** with owner,
intended use, data classes, model versions, and risk tier; an **intake review** that assigns the tier;
**design reviews** using the OWASP lists alongside STRIDE; a **shared control library** built into
platform components (model and tool gateways, retrieval permissions, evaluation, tracing) that product
teams inherit; and a **governance forum** for residual risks and incidents. The platform pattern is the subject of
[case study 25](../end-to-end-case-studies/cs-25-production-ai-platform-with-governance.md); the
general framework-selection view is on [enterprise architecture frameworks](../enterprise-architecture/enterprise-architecture-frameworks.md).

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Adopt the AI RMF across the organization | Several AI systems, executive interest in AI risk, regulated or customer-facing uses | One prototype with no production users yet: start with an inventory entry and a threat model |
| Use the GAI profile's suggested actions as a checklist | Starting from nothing, to find gaps quickly | As the whole program: it covers only some subcategories and many actions target model developers |
| OWASP lists in every design review | Any LLM or agent feature | As a substitute for a system-specific threat model |
| One shared control library mapped to many frameworks | Several frameworks or regulations apply | Never avoid; duplication causes drift |
| Quantitative risk scoring (1-5 scales) | A committee must compare and prioritize many risks | False precision drives debate about numbers instead of controls |
| Tiered depth by risk | A portfolio with read-only assistants and acting agents | Everything is high stakes (then all get full depth) |

## Failure modes and anti-patterns

- **Framework theatre.** Detect: mapping spreadsheets without owners or evidence links. Prevent: every
  control has an owner, a test, and evidence that the committee actually reads.
- **Version drift.** Detect: a register that mixes 2025 and 2026 OWASP IDs or cites an unstated AI RMF
  version. Prevent: a versions row in every register and a re-mapping task when an edition changes.
- **OWASP as the whole risk picture.** Detect: no entries for fairness, misinformation impact on
  customers, or human over-reliance. Prevent: use the AI RMF characteristics and GAI profile risks to
  cover what a security list does not.
- **Risk accepted by nobody.** Detect: residual above appetite with no decision recorded. Prevent: an
  explicit accept, treat, transfer, or avoid decision with a named approver and a date.
- **One-time assessment.** Detect: register untouched after a model version change. Prevent: review
  triggers on model, prompt, tool, or data-source changes (MANAGE 4.1).
- **Compliance claims.** Detect: "certified against the AI RMF" in a sales deck. Prevent: describe use
  of the framework accurately; take legal classification to counsel.

## Security considerations

- The **register is sensitive** (it lists weaknesses): access-control it. **Evidence must be
  tamper-evident**: audit records go to append-only storage outside the agent's reach
  ([Tools and actions](../agentic-ai/tools-and-actions.md#auditing)).
- **Third-party models and tools** are inherited risks (GOVERN 6, MANAGE 3, LLM04): record provider,
  version, data terms, and processing region (C-4). Red-team results are MEASURE 2.7 evidence.

## Performance, reliability, and cost

- **Cost of governance:** for AtlasMart, a monthly committee meeting plus evidence work; most controls
  are platform features already, so the marginal cost is documentation and tests.
- **Reliability:** provider outages and quota exhaustion belong in the register under secure and
  resilient, with fallback as the control. **Performance:** approvals and checks add latency; record
  that trade-off in the register too.

## Hands-on lab: check a control map for gaps

No batch lab covers governance mapping, so this mini-lab runs a gap check over a small, fictional
control map with only the Python standard library (Python 3.14.7). The data is the **first draft** of
AtlasMart's register, before the treatments in the worked example, and contains planted gaps.

1. Save the script as `control_map_check.py` and run `python3 control_map_check.py`.
2. Find the OWASP item without a control, the control without evidence, and the risks above appetite.
3. Add a control for LLM05 under a new id (the worked example's owner-only publishing and ingestion
   validation), change R-AG-01 to `(2, 3)` (the refund cap), and run again.

```python
OWASP_2026 = {
    "LLM01": "Prompt Injection", "LLM02": "Sensitive Information Disclosure",
    "LLM03": "Excessive Agency", "LLM04": "Supply Chain",
    "LLM05": "Data and Model Poisoning", "LLM06": "Unbounded Consumption",
    "LLM07": "Misinformation", "LLM08": "Hidden Context Exposure",
    "LLM09": "Vector and Embedding Weaknesses", "LLM10": "Improper Output Handling",
}
FUNCTIONS = ("GOVERN", "MAP", "MEASURE", "MANAGE")

# Fictional AtlasMart control map: id -> (OWASP items, AI RMF subcategories, evidence)
CONTROLS = {
    "C01 tool gateway: per-user authz, approvals": (["LLM01", "LLM03"], ["MANAGE 1.3"], "gateway policy tests"),
    "C02 injection must-pass cases in release gate": (["LLM01"], ["MEASURE 2.7"], "eval report v3"),
    "C03 filter by access label before ranking": (["LLM02", "LLM09"], ["MEASURE 2.10"], "retrieval ACL tests"),
    "C04 mask customer fields in prompts and traces": (["LLM02"], ["MEASURE 2.10"], ""),
    "C05 model and dataset provenance in registry": (["LLM04"], ["GOVERN 6.1", "MANAGE 3.2"], "registry export"),
    "C06 per-task budgets, gateway quotas": (["LLM06"], ["MANAGE 2.4"], "quota config"),
    "C07 grounded answers with citations, 1% review": (["LLM07"], ["MEASURE 2.5", "MANAGE 4.1"], "review log"),
    "C08 no secrets in prompts or tool schemas": (["LLM08"], ["MAP 4.1"], "prompt scan"),
    "C09 schema-validate model output before tools": (["LLM10"], ["MEASURE 2.7"], "contract tests"),
    "C10 AI system inventory and named owner": ([], ["GOVERN 1.6", "GOVERN 2.1"], "inventory entry"),
    "C11 intended use and limits documented": ([], ["MAP 1.1", "MAP 2.2"], "use-case profile"),
}

# Risks: id -> (residual likelihood 1-5, residual impact 1-5); appetite: score <= 6
RISKS = {"R-AG-01 injected refund": (2, 4), "R-AG-02 wrong policy answer": (3, 3),
         "R-AG-03 cost runaway": (1, 3)}
APPETITE = 6

covered = {k: [] for k in OWASP_2026}
functions = {f: 0 for f in FUNCTIONS}
for name, (items, subcats, evidence) in CONTROLS.items():
    for item in items:
        covered[item].append(name.split()[0])
    for sub in subcats:
        functions[sub.split()[0]] += 1

print("OWASP LLM Top 10 (2026) coverage")
for item, title in OWASP_2026.items():
    ids = ", ".join(covered[item]) or "NO CONTROL"
    print(f"  {item} {title:<34} {ids}")
print("AI RMF function coverage (control-subcategory links):",
      ", ".join(f"{f} {n}" for f, n in functions.items()))
missing = [n.split()[0] for n, (_, _, ev) in CONTROLS.items() if not ev]
print("Controls without evidence:", ", ".join(missing) or "none")
for risk, (lik, imp) in RISKS.items():
    score = lik * imp
    verdict = "within appetite" if score <= APPETITE else "ABOVE appetite: treat or escalate"
    print(f"  {risk:<28} residual {lik} x {imp} = {score:>2}  {verdict}")
```

Output of step 1, as run for this page (the draft numbers its controls differently from the final
control map above):

```text
OWASP LLM Top 10 (2026) coverage
  LLM01 Prompt Injection                   C01, C02
  LLM02 Sensitive Information Disclosure   C03, C04
  LLM03 Excessive Agency                   C01
  LLM04 Supply Chain                       C05
  LLM05 Data and Model Poisoning           NO CONTROL
  LLM06 Unbounded Consumption              C06
  LLM07 Misinformation                     C07
  LLM08 Hidden Context Exposure            C08
  LLM09 Vector and Embedding Weaknesses    C03
  LLM10 Improper Output Handling           C09
AI RMF function coverage (control-subcategory links): GOVERN 3, MAP 3, MEASURE 5, MANAGE 4
Controls without evidence: C04
  R-AG-01 injected refund      residual 2 x 4 =  8  ABOVE appetite: treat or escalate
  R-AG-02 wrong policy answer  residual 3 x 3 =  9  ABOVE appetite: treat or escalate
  R-AG-03 cost runaway         residual 1 x 3 =  3  within appetite
```

??? question "Hint: what the output tells the committee"
    LLM05 has no control (nobody owned the publishing path), masking (C04) is unproven, and two risks
    sit above appetite. Measure is well covered and Govern is thin, as in the current profile. A count
    prompts questions; it is not a score. R-AG-02 needs its own treatment, such as claim-check-act.

## Knowledge check

1. Name the four AI RMF functions and say which one the framework calls cross-cutting.
2. What do the identifiers MANAGE 2.4 and MG-2.4-001 refer to, and in which documents?
3. What are the three kinds of profile in AI RMF 1.0, and what do current and target profiles produce?
4. Give the OWASP 2026 ID for hidden context exposure, and one control that does not depend on keeping
   the system prompt secret.
5. Why is "our assistant is AI RMF certified" a wrong statement, and what would you say instead?

??? success "Answers"
    1. Govern, Map, Measure, Manage; Govern is cross-cutting and enables the other three.
    2. MANAGE 2.4 is an AI RMF 1.0 subcategory (mechanisms to supersede, disengage, or deactivate a
       system). MG-2.4-001 would be the first suggested action for that subcategory in the Generative
       AI Profile, NIST AI 600-1, whose action IDs follow the function and subcategory.
    3. Use-case, temporal (current and target), and cross-sectoral. Comparing current and target
       profiles gives the gaps, which become a prioritized action plan.
    4. LLM08:2026. Enforce authorization and filtering in deterministic code outside the model (for
       example the tool gateway's per-user checks), so an extracted prompt reveals nothing that grants
       access; keep credentials out of prompts and schemas.
    5. The AI RMF is voluntary and has no certification. Say instead that the assistant's risks are
       managed using AI RMF 1.0 and the GAI profile, with a register, control map, and evidence, and
       that legal classification was reviewed by counsel.

## Architecture discussion questions

1. NIST finalizes the 2.0 framework next year with an eighth trustworthiness characteristic. Which
   parts of AtlasMart's register and control map would you re-check, and how would you show the
   committee that existing mappings still hold?
2. AtlasMart plans a customer-facing version of the support assistant. Which ratings in R-AG-01 change,
   which OWASP items rise in priority, and which new risks from the GAI profile appear?
3. Security wants a separate AI risk register; the enterprise risk team wants AI risks in the existing
   enterprise register. Argue for one design and describe the fields and links that make it work.

## Summary

The NIST AI RMF organizes AI risk management into four functions (Govern, Map, Measure, Manage) with
numbered categories and subcategories, seven trustworthiness characteristics in version 1.0, and
profiles that tailor it to a use case, a sector, or a point in time. The Generative AI Profile adds
twelve generative-AI risks and suggested actions keyed to subcategories. The OWASP Top 10 for LLM
Applications 2026 lists the ten main security risk classes of LLM applications, and a companion list
covers agents. Use OWASP in design reviews, the AI RMF to structure the register and governance, one
control library mapped to both, and evidence for every control. Neither is a certification or a legal
determination, and both change: as of 2026-12-11 a 2.0 draft of the framework is open for comment, so
record the version of every document you map to.

## Related topics

- **Before:** [AI safety and security](ai-safety-and-security.md);
  [Security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md);
  [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)
- **Alongside:** [AI evaluation](ai-evaluation.md); [AI observability](ai-observability.md);
  [Tools and actions](../agentic-ai/tools-and-actions.md);
  [Enterprise architecture frameworks](../enterprise-architecture/enterprise-architecture-frameworks.md);
  [Case study 25: production AI platform with governance](../end-to-end-case-studies/cs-25-production-ai-platform-with-governance.md);
  [Advanced AI architectures](../emerging-architectures/advanced-ai-architectures.md)
- **Next:** [industry-specific AI compliance in healthcare and finance](../industry-architectures/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| NIST, [Artificial Intelligence Risk Management Framework (AI RMF 1.0), NIST AI 100-1](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.100-1.pdf) (2023) and the [AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/) | Standards body framework | 2026-12-11 |
| NIST, [AI Risk Management Framework page](https://www.nist.gov/itl/ai-risk-management-framework) and [SI RMF 2.0 initial public draft, NIST SP 2400-101](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.2400-101.ipd.pdf) (9 December 2026) | Standards body (status, draft successor) | 2026-12-11 |
| NIST, [Generative Artificial Intelligence Profile, NIST AI 600-1](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) (2024) | Standards body profile | 2026-12-11 |
| NIST, [AI RMF Playbook](https://airc.nist.gov/airmf-resources/playbook/) | Standards body companion resource | 2026-12-11 |
| NIST, [Cyber AI Profile, NIST IR 8596 initial preliminary draft](https://csrc.nist.gov/pubs/ir/8596/iprd) (2025) | Standards body draft profile | 2026-12-11 |
| OWASP Gen AI Security Project, [Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/) and [2026 resource page](https://genai.owasp.org/resource/owasp-genai-llm-top-10-2026/) | Community standard | 2026-12-11 |
| OWASP Gen AI Security Project, [Top 10 for Agentic Applications 2026](https://genai.owasp.org/top-10-for-agentic-applications-2026/) | Community standard | 2026-12-11 |
| European Commission, [AI Act: regulatory framework for AI](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai) | Official regulator page | 2026-12-11 |

## Review notes

- Canonical page for D25-T04. Covered in depth: AI RMF purpose, structure, functions, categories and
  subcategory counts, trustworthiness characteristics, profiles, the GAI profile's twelve risks and
  action-ID scheme, the OWASP LLM Top 10 2026 with a control and page per item, use in design reviews,
  registers, and control maps, limits, and the AtlasMart register entry and control map. Defined only:
  the Playbook, crosswalks, the Agentic Top 10 items, MITRE ATLAS, the Cyber AI Profile, the critical
  infrastructure concept note, and the EU AI Act.
- Version checks, 2026-12-11: NIST AI RMF page (1.0 final; SI RMF 2.0 initial public draft of 9
  December 2026, comments until 8 February 2027); the draft PDF itself (renaming note, four functions,
  19 categories with 19/18/22/13 subcategories, eight characteristics, backwards-compatibility
  statement, profile appendix); OWASP 2026 list page; CSRC IR 8596 page; European Commission AI Act
  page (last update 27 November 2026). 2026-12-05: AIRC Core, section 3, and section 6 pages; NIST AI
  600-1 PDF text (twelve risks, primary considerations, action IDs, subcategory titles used in the
  control map); OWASP LLM07 and LLM08 entries; Agentic Top 10 names; resource page date.
- Reviewer: the renaming of the framework in the 2.0 draft is unusual; re-read the NIST page and the
  final 2.0 text before this page moves to Reviewed, and re-map subcategory titles if they changed.
- All reference URLs returned HTTP 200 on 2026-12-11. New AtlasMart assumptions: 1-5 rating scales,
  appetite of 6 for money-moving risks, the AI risk committee, inventory id AI-SYS-004, the per-agent
  refund cap and alert treatment, and controls C01-C12.
