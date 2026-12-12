---
title: AI platform exercises
description: "Eighteen design exercises for AI systems: RAG and assistants, agents, MCP and gateway platforms, evaluation, model hosting, GPU inference, multi-model AI, and AI observability."
domain: "Architecture problem-solving exercises"
level: Mixed
status: Outline
estimated_time: "30 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D29-T05
tags:
  - system-design-exercises
  - generative-ai
  - agentic-ai
  - rag
  - level-2-apply
  - level-3-architect
---

# AI platform exercises

> Application exercises ask "how does a request get its answer?". AI platform exercises add three
> harder questions: what may the model see, what may it do, and how will you know when its answers
> get worse? The model is usually the easiest part to change; permissions, evaluation, budgets, and
> audit are the parts that decide whether the system can be trusted in production.

!!! abstract "Page facts"
    **Level:** Mixed (each brief is Level 2; the full exercises are Level 3) · **Status:** Outline ·
    **Time:** 30 minutes to read; 60-90 minutes per full exercise · **Last verified:** 2026-12-05

## How to use these exercises

Work every exercise with the [twelve-step design method](design-method.md) and its
[additional decisions for AI systems](design-method.md#additional-decisions-for-ai-systems). AI
designs reward four habits more than other designs do:

- **Count tokens before servers.** Calls a day × input and output tokens per call gives the bill,
  the busiest-hour tokens per minute give the provider quota, and the context size gives latency.
  Convert to cost units (CU) only with a rate you label as illustrative.
- **Decide access before retrieval and actions before autonomy.** Anything in a model's context can
  appear in its answer, and any tool it can call it may call at the wrong time. Write down who may
  see each source and which actions need a human, then design the rest.
- **Name the evaluation set and the gate.** A design without a versioned evaluation set and a
  release rule cannot change a prompt, a model, or a provider safely.
- **Define the degraded mode.** Say what users see when the model, the provider, or a tool is down,
  before choosing technology.

**Full exercises** have a problem statement, requirements, scale arithmetic, hints, a reference
solution, alternatives, failure modes, and a rubric. Four exist: [enterprise RAG](enterprise-rag.md),
[MCP server platform](mcp-server-platform.md), [AI gateway](ai-gateway.md), and
[GPU inference cluster](gpu-inference-cluster.md). Several briefs are worked end to end in case
studies 16 to 25. The others are briefs only.

The briefs share AtlasMart's GenAI facts (fictional, Phases 7A to 7C): the support knowledge
assistant (10,000 questions a day, 2,650 input and 250 output tokens, 6,000 documents, about 34,000
chunks); the support agent assistant (3,000 tasks a day, 3 model calls each at 3,000 input and 200
output tokens, six tools behind a tool gateway, approvals for writes); together **53.5M input and
4.3M output tokens a day**, 35.35 CU a day at the illustrative rates p_in = 0.5 and p_out = 2 CU per
million tokens; all calls through the model gateway to a hosted LLM API with EU processing (C-4);
3,000 employees and 500 contractors in one identity provider; 1 GPU-hour = 40 CU (illustrative);
golden set v3 of 300 support questions and 100 agent scenarios. New figures in a brief are marked
"assumption".

## Exercises

### Enterprise RAG

- **Brief.** An employee-wide knowledge assistant over the wiki, IT runbooks, HR policies, finance
  procedures, and selected shared drives, which never reveals a document the user cannot open and
  propagates permission changes and deletions within stated times.
- **Scale to assume.** See the full exercise: 80,000 documents, about 457,000 chunks, 7,000
  questions a day at 4,500 input and 350 output tokens.
- **Decisions that dominate.** (1) ACL sync and pre-filtering by principals before ranking. (2)
  Deletion and retention reaching every index and cache. (3) Evaluation with permission-leak tests.
- **Read first.** [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md);
  [RAG platform components](../rag-and-vector-search/rag-platform-components.md);
  [Lab 20](../labs/lab-20-citations-and-access-filters.md);
  [Case study 16](../end-to-end-case-studies/cs-16-enterprise-document-rag-with-access-control.md).
- **Status.** Full exercise: [Design an enterprise RAG knowledge assistant](enterprise-rag.md).

### ChatGPT-like app

- **Brief.** An internal general-purpose chat assistant for the whole workforce: conversations,
  file upload, sharing a conversation with a colleague, and no use of conversation data for model
  training by any provider.
- **Scale to assume.** 3,500 identities × 50% daily active × 20 messages = 35,000 messages a day;
  with history the average call is 3,000 input and 400 output tokens, so 105M input and 14M output
  tokens a day, 52.5 + 28 = 80.5 CU a day (assumptions).
- **Decisions that dominate.** (1) Conversation storage, retention, and who may read it. (2)
  Context management for long conversations (truncation, summarization) and its effect on cost.
  (3) Per-user quotas and acceptable-use enforcement for uploaded files.
- **Read first.** [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md);
  [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md);
  [Agent memory](../agentic-ai/agent-memory.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md).
- **Status.** Brief only, full exercise planned.

### Document intelligence

- **Brief.** Extract structured fields from supplier invoices and returns forms (scanned and
  digital), validate them against purchase orders, and send low-confidence documents to a human
  queue.
- **Scale to assume.** 1,500 invoices a day × 2 pages = 3,000 pages, about 3,000 input and 500
  output tokens per invoice as in the AI gateway exercise; 10% sent to human review (assumption).
- **Decisions that dominate.** (1) Classic OCR plus a text model versus a multimodal model, judged
  on field-level accuracy per field. (2) Schema validation, confidence thresholds, and the review
  queue. (3) Ground-truth labelling and re-evaluation when suppliers change layouts.
- **Read first.** [Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md);
  [ML lifecycle](../ai-ml-foundations/ml-lifecycle.md);
  [AI evaluation](../ai-security-and-governance/ai-evaluation.md);
  [Case study 24](../end-to-end-case-studies/cs-24-multimodal-knowledge-assistant.md) (PDF tables).
- **Status.** Brief only, full exercise planned.

### Knowledge assistant

- **Brief.** The support knowledge assistant for 400 support agents: cited answers from 6,000
  support documents, filtered by access label before ranking, "not found" instead of guessing.
- **Scale to assume.** 10,000 questions a day, 1,500 in the busiest hour; 26.5M input and 2.5M
  output tokens a day, 18.25 CU a day on the large model, 9.125 CU with a small-first cascade at 30%
  escalation (as on the topic pages).
- **Decisions that dominate.** (1) Chunking and hybrid retrieval quality, measured on golden set
  v3. (2) Citation validity checks and abstention. (3) Freshness: how fast a changed policy reaches
  answers.
- **Read first.** [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md);
  [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md);
  [Lab 17](../labs/lab-17-basic-rag-pipeline.md); [Lab 18](../labs/lab-18-keyword-vector-and-hybrid-retrieval.md);
  [Lab 19](../labs/lab-19-chunking-and-similarity.md).
- **Status.** Brief only; the [enterprise RAG exercise](enterprise-rag.md) is the larger version.

### Multimodal RAG

- **Brief.** Warehouse and returns staff ask questions with a photo of a damaged item or a label,
  answered from equipment manuals (PDFs with tables and diagrams) and returns policies, citing the
  page region used.
- **Scale to assume.** 2,000 manuals × 80 pages = 160,000 pages; 1,000 questions a day with one
  image; image tokens per image depend on the model, so call it I tokens and measure it
  (assumptions).
- **Decisions that dominate.** (1) Parsing tables and figures: captions and extracted text versus
  multimodal embeddings. (2) Citations that point to a page region a person can check. (3) Images
  as untrusted input: text inside a photo can carry instructions.
- **Read first.** [Advanced RAG patterns](../rag-and-vector-search/advanced-rag-patterns.md);
  [Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md);
  [Advanced AI architectures](../emerging-architectures/advanced-ai-architectures.md).
- **Status.** Brief only, full exercise planned; worked end to end in
  [Case study 24: multimodal knowledge assistant](../end-to-end-case-studies/cs-24-multimodal-knowledge-assistant.md).

### Multi-agent research

- **Brief.** Merchandising wants weekly competitor and category briefs: a planner, parallel
  researchers over approved sources, a critic, and an editor, with a human sign-off before anything
  is shared.
- **Scale to assume.** 20 briefs a day, each with a budget envelope of 40 model calls and 400,000
  tokens, so at most 8M tokens a day; 30 minutes maximum per brief (assumptions).
- **Decisions that dominate.** (1) A durable workflow with LLM steps versus free-form agent
  conversation. (2) Hard budgets, loop detection, and termination. (3) Source approval and citation
  checking by the critic.
- **Read first.** [Agent and multi-agent patterns](../agentic-ai/agent-and-multi-agent-patterns.md);
  [Advanced and long-running agents](../agentic-ai/advanced-and-long-running-agents.md).
- **Status.** Brief only, full exercise planned; worked end to end in
  [Case study 21: multi-agent research workflow](../end-to-end-case-studies/cs-21-multi-agent-research-workflow.md).

### Customer support agent

- **Brief.** The support agent assistant: looks up orders and tracking, checks refund eligibility,
  and prepares refunds and carrier claims that a human approves.
- **Scale to assume.** 3,000 tasks a day (450 in the busiest hour), 3 model calls each at 3,000
  input and 200 output tokens; six tools; approvals expire after 15 minutes and refunds above 150.00
  need a supervisor; per-task limits of 8 model calls, 12 tool calls, 30,000 tokens, and 120 s.
- **Decisions that dominate.** (1) Which actions are reads, which need approval, and how approval is
  bound to exact arguments. (2) Prompt injection through customer messages and tool results. (3)
  Handoff to a human with the full context.
- **Read first.** [Tools and actions](../agentic-ai/tools-and-actions.md);
  [Agent components and runtime](../agentic-ai/agent-components-and-runtime.md);
  [Lab 21](../labs/lab-21-tool-calling-agent.md); [Lab 22](../labs/lab-22-human-approval-for-agent-actions.md);
  [Lab 24](../labs/lab-24-prompt-injection-defenses.md).
- **Status.** Brief only, full exercise planned; worked end to end in
  [Case study 17: customer-support assistant with human handoff](../end-to-end-case-studies/cs-17-customer-support-assistant-with-human-handoff.md).

### Coding assistant

- **Brief.** A coding assistant for AtlasMart's engineers that completes and explains code using
  context from internal repositories, without leaking secrets or code to unapproved providers.
- **Scale to assume.** 300 engineers × 50 calls a day = 15,000 calls at 2,500 input and 250 output
  tokens: 37.5M input and 3.75M output tokens a day, 26.25 CU a day (as in the AI gateway exercise).
- **Decisions that dominate.** (1) Repository context retrieval and which repositories each
  engineer may draw from. (2) Secret scanning of prompts and suggestions, and licence checks. (3)
  Evaluation by tests that pass, not by text similarity.
- **Read first.** [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md);
  [DevSecOps and secure delivery](../devops-and-platform-engineering/devsecops-and-secure-delivery.md);
  [AI gateway exercise](ai-gateway.md) (team T5).
- **Status.** Brief only, full exercise planned.

### AI DevOps engineer

- **Brief.** An agent that triages failed CI runs: reads logs and recent changes, explains the
  likely cause, and opens a pull request with a proposed fix that a human reviews. It never deploys
  and never touches production.
- **Scale to assume.** 200 failed runs a day × 20,000 log tokens = 4M input tokens a day; 20% get a
  proposed fix (assumptions).
- **Decisions that dominate.** (1) Least-privilege repository and CI permissions, scoped per run.
  (2) Log content as untrusted input. (3) How fixes are verified (tests in CI) and how wrong fixes
  are tracked.
- **Read first.** [CI/CD pipeline design](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md);
  [Tools and actions](../agentic-ai/tools-and-actions.md);
  [Infrastructure and supply-chain security](../security-architecture/infrastructure-and-supply-chain-security.md).
- **Status.** Brief only, full exercise planned.

### Autonomous cloud operations agent

- **Brief.** An agent that performs routine operations (scale a deployment, restart a stuck job,
  rotate a certificate) from a catalogue of pre-approved runbooks, with dry runs, approval bound to
  parameters, and automatic rollback.
- **Scale to assume.** 50 operations a week, each with at most 10 model calls; 5 minutes from
  approval to verified completion (assumptions).
- **Decisions that dominate.** (1) A deterministic executor versus letting the model call cloud
  APIs. (2) Just-in-time credentials per operation. (3) Verification and rollback criteria.
- **Read first.** [Advanced and long-running agents](../agentic-ai/advanced-and-long-running-agents.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Incident management and SRE practices](../observability-and-sre/incident-management-and-sre-practices.md).
- **Status.** Brief only, full exercise planned; worked end to end in
  [Case study 20: cloud operations agent](../end-to-end-case-studies/cs-20-cloud-operations-agent-with-least-privilege.md).

### MCP server platform

- **Brief.** Let 40 product teams publish MCP servers that six internal AI clients can call with
  each user's identity, per-tool scopes, review, audit, and a kill switch.
- **Scale to assume.** See the full exercise: 60,000 tool calls a day, 60 servers in year 1,
  480 tools.
- **Decisions that dominate.** (1) Per-server audiences, per-tool scopes, and token exchange. (2)
  Review and pinning of tool definitions. (3) Pooled versus dedicated server hosting.
- **Read first.** [MCP and A2A protocols](../agentic-ai/mcp-and-a2a-protocols.md);
  [Case study 19](../end-to-end-case-studies/cs-19-secure-mcp-server-for-enterprise-tools.md).
- **Status.** Full exercise: [Design an MCP server platform](mcp-server-platform.md).

### AI gateway

- **Brief.** Grow the model gateway into a multi-model AI gateway for 12 internal teams with
  monthly token budgets, a second EU provider as fallback, and optional semantic caching.
- **Scale to assume.** See the full exercise: 261,500 calls and 237.5M input tokens a day; 536,000
  input tokens a minute at the busiest hour.
- **Decisions that dominate.** (1) Token reservation, budgets, and the provider quota ledger. (2)
  Evaluated fallback routes and their capacity. (3) Whether any cache is safe and worth it.
- **Read first.** [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md);
  [AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md);
  [Case study 18](../end-to-end-case-studies/cs-18-multi-model-ai-gateway.md).
- **Status.** Full exercise: [Design an AI gateway](ai-gateway.md).

### LLM evaluation platform

- **Brief.** One platform for offline evaluation, release gates, and online review across all AI
  features: versioned datasets, graders (rules, reference comparison, LLM-as-judge), and results
  stored per model, prompt, and route version.
- **Scale to assume.** Golden set v3 (300 questions, 100 scenarios) per release; a full run is
  about 1.7M input tokens, 1.12 CU (AI gateway exercise); online review of 1% of 10,000 daily
  answers = 100 a day by supervisors; 20 releases a month across teams (assumption).
- **Decisions that dominate.** (1) Dataset versioning and who owns each set. (2) Judge calibration
  against human labels. (3) Gates in CI: no metric drops more than 2 points, zero must-pass
  failures.
- **Read first.** [AI evaluation](../ai-security-and-governance/ai-evaluation.md);
  [MLOps](../ai-ml-foundations/mlops.md);
  [Lab 25](../labs/lab-25-versioned-evaluation-dataset.md).
- **Status.** Brief only, full exercise planned; worked end to end in
  [Case study 23: LLM evaluation and observability platform](../end-to-end-case-studies/cs-23-llm-evaluation-and-observability-platform.md).

### Model hosting

- **Brief.** A shared platform to host AtlasMart's own models: the CPU delivery-ETA model, an
  embedding model, and later a small open-weight LLM, with a registry, canary releases, and
  autoscaling.
- **Scale to assume.** One always-on GPU at 40 CU per GPU-hour is 40 × 730 = 29,200 CU a month,
  against hosted embeddings at 0.02 CU per million tokens; the delivery-ETA model stays on CPU.
- **Decisions that dominate.** (1) Managed endpoints versus self-hosting on Kubernetes. (2) Scale
  to zero and cold starts against latency targets. (3) Model registry, versioning, and rollback.
- **Read first.** [Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md);
  [Serving technologies compared](../ai-infrastructure-and-llmops/serving-technologies-compared.md);
  [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md).
- **Status.** Brief only, full exercise planned; worked end to end in
  [Case study 22: model-serving platform on Kubernetes](../end-to-end-case-studies/cs-22-model-serving-platform-on-kubernetes.md).

### Distributed GPU inference

- **Brief.** Evaluate serving an open-weight model in the EU region for both support assistants,
  sized from their token volumes with the busiest hour carrying 15% of daily traffic.
- **Scale to assume.** See the full exercise: 53.5M input and 4.3M output tokens a day, so about
  8.0M input and 0.65M output tokens in the busiest hour; per-GPU throughput is a symbol to measure.
  A single always-on GPU is 40 × 24 = 960 CU a day (the full exercise's two-GPU floor is 1,920)
  against 35.35 CU a day hosted.
- **Decisions that dominate.** (1) KV-cache memory from a formula, batching, and replicas. (2)
  Parallelism across GPUs only when one does not fit. (3) Break-even against the hosted API.
- **Read first.** [GPU infrastructure and distributed training](../ai-infrastructure-and-llmops/gpu-infrastructure-and-distributed-training.md);
  [Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md).
- **Status.** Full exercise: [Design a GPU inference cluster](gpu-inference-cluster.md).

### Multi-model AI

- **Brief.** Use several models in one feature: a small model first with escalation to a large
  one, a router by request type, an embedding model and a reranker, and a second provider for
  resilience, all with one output contract.
- **Scale to assume.** The support knowledge assistant's cascade: 18.25 CU a day on the large model
  alone, 9.125 CU with 30% escalation, break-even at 80% escalation (topic page figures).
- **Decisions that dominate.** (1) Cascade, router, or fixed assignment per use case. (2)
  Evaluation per route and prompt variant. (3) Tail latency added by escalation.
- **Read first.** [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md);
  [AI gateway exercise](ai-gateway.md).
- **Status.** Brief only, full exercise planned; routing across providers is worked in
  [Case study 18: multi-model AI gateway](../end-to-end-case-studies/cs-18-multi-model-ai-gateway.md).

### Secure enterprise agent platform

- **Brief.** A platform on which any team can run agents: agent registry and identity, tool access
  through the MCP gateway, approvals, sandboxed execution, prompt-injection defences, budgets,
  tenant isolation between business units, and a complete audit trail.
- **Scale to assume.** 20 agents in year 1 and 60 in year 2, 3,500 identities, the MCP platform's
  60,000 tool calls a day (assumptions and the MCP exercise).
- **Decisions that dominate.** (1) Agent identity and delegated permissions. (2) Layered defences
  for untrusted content (OWASP LLM01) and excessive agency (LLM03). (3) Governance: who approves an
  agent, and how it is retired.
- **Read first.** [AI safety and security](../ai-security-and-governance/ai-safety-and-security.md);
  [NIST AI RMF and OWASP GenAI guidance](../ai-security-and-governance/nist-ai-rmf-and-owasp-genai-guidance.md);
  [AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md);
  [Lab 24](../labs/lab-24-prompt-injection-defenses.md).
- **Status.** Brief only, full exercise planned; worked end to end in
  [Case study 25: production AI platform with governance](../end-to-end-case-studies/cs-25-production-ai-platform-with-governance.md).

### AI observability

- **Brief.** Traces for every model and tool call, quality and cost metrics per feature, and
  investigation of a bad answer from the user's complaint back to the retrieved chunks and model
  version.
- **Scale to assume.** 19,000 model calls a day for the two assistants; bodies of about 2,900 to
  3,200 tokens × 4 B ≈ 0.23 GB a day, about 7 GB held for 30 days with customer fields masked;
  metrics kept 13 months (Phase 7C assumptions).
- **Decisions that dominate.** (1) What to record in spans versus bodies, and masking. (2) Sampling
  and retention per data class. (3) Quality signals (user ratings, online review, drift) beside
  latency and cost.
- **Read first.** [AI observability](../ai-security-and-governance/ai-observability.md);
  [Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md);
  [Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md).
- **Status.** Brief only, full exercise planned; worked end to end in
  [Case study 23](../end-to-end-case-studies/cs-23-llm-evaluation-and-observability-platform.md).

## How the exercises map to the curriculum

**Figure 1 — Which domains each group of AI exercises practises.** Each arrow points from a group
of exercises to a domain whose ideas it exercises most heavily.

```mermaid
flowchart LR
    subgraph EX["AI platform exercise groups"]
        G1["RAG and assistants<br/>enterprise RAG, chat app, document,<br/>knowledge, multimodal"]
        G2["Agents<br/>research, support, coding,<br/>DevOps, cloud operations"]
        G3["AI platforms<br/>MCP, gateway, evaluation,<br/>multi-model, agent platform, observability"]
        G4["Model infrastructure<br/>model hosting, GPU inference"]
    end
    subgraph DOM["Curriculum domains"]
        D21["D21 Generative AI and LLMs"]
        D22["D22 RAG and vector search"]
        D23["D23 Agentic AI"]
        D24["D24 AI infrastructure and LLMOps"]
        D25["D25 AI evaluation and security"]
        D12["D12 Security"]
        D17["D17 FinOps"]
    end
    G1 --> D22
    G1 --> D21
    G1 --> D25
    G2 --> D23
    G2 --> D12
    G2 --> D25
    G3 --> D24
    G3 --> D25
    G3 --> D17
    G4 --> D24
    G4 --> D17
```

How to read it: D25 receives arrows from three of the four groups, which is the point of this
collection: in AI systems, evaluation and security are not a final review step but a design input
for every exercise. Model infrastructure is the only group where hardware sizing leads.

| Exercise | Main domains | Secondary domains |
|---|---|---|
| Enterprise RAG | D22 RAG, D12 Security | D25 Evaluation, D17 FinOps |
| ChatGPT-like app | D21 Generative AI | D12 Privacy, D17 FinOps |
| Document intelligence | D22 Ingestion, D20 ML lifecycle | D25 Evaluation |
| Knowledge assistant | D22 RAG | D21 Cascades, D25 Evaluation |
| Multimodal RAG | D22 RAG, D27 Advanced AI | D25 Security (images as input) |
| Multi-agent research | D23 Agentic AI | D17 FinOps (budgets) |
| Customer support agent | D23 Agentic AI, D25 Security | D12 Identity |
| Coding assistant | D21 Generative AI | D16 DevSecOps, D12 Security |
| AI DevOps engineer | D23 Agentic AI | D16 CI/CD, D12 Supply chain |
| Autonomous cloud operations agent | D23 Agentic AI, D12 Identity | D15 SRE |
| MCP server platform | D23 Agentic AI, D12 Identity | D15 Observability |
| AI gateway | D24 AI platform, D17 FinOps | D13 Reliability, D25 Observability |
| LLM evaluation platform | D25 Evaluation | D20 MLOps |
| Model hosting | D24 Serving | D11 Kubernetes, D17 FinOps |
| Distributed GPU inference | D24 GPU infrastructure | D17 FinOps |
| Multi-model AI | D21 LLM decisions, D24 AI platform | D25 Evaluation |
| Secure enterprise agent platform | D25 Security and governance, D23 Agentic AI | D12 Identity |
| AI observability | D25 Observability | D15 Observability, D17 FinOps |

## Review notes

- Canonical page for D29-T05, status Outline: every inventory item (enterprise RAG, ChatGPT-like
  app, document intelligence, knowledge assistant, multimodal RAG, multi-agent research, customer
  support agent, coding assistant, AI DevOps engineer, autonomous cloud operations agent, MCP server
  platform, AI gateway, LLM evaluation platform, model hosting, distributed GPU inference,
  multi-model AI, secure enterprise agent platform, AI observability) has a brief, a scale, three
  dominating decisions, reading, and a status. Full exercises: enterprise RAG, MCP server platform,
  AI gateway, GPU inference cluster; case studies 17 to 25 cover seven more briefs.
- Collection pages have no knowledge check and no references table by design; sources live on the
  full exercises, case studies, and topic pages linked.
- AtlasMart facts used as given: both assistants' volumes and limits, 53.5M and 4.3M tokens, 35.35
  CU a day, 18.25 and 9.125 CU cascade figures, 3,500 identities, golden set v3 and gate, 1% online
  review, 30-day bodies and 13-month metrics, 40 CU per GPU-hour; enterprise RAG, MCP, and AI
  gateway exercise figures as stated there.
- New assumptions in briefs: 50% daily active × 20 messages and 3,000 / 400 tokens (chat app);
  2 pages per invoice and 10% review (document intelligence); 2,000 manuals × 80 pages and 1,000
  image questions (multimodal); 20 briefs × 40 calls × 400,000 tokens (research); 200 failed runs ×
  20,000 tokens and 20% fixes (DevOps); 50 operations a week (cloud operations); 20 releases a month
  (evaluation); 20 and 60 agents (agent platform). Reviewer: recheck 35,000 messages, 105M and 14M
  tokens, 80.5 CU, 3,000 pages, 160,000 pages, 8M tokens, 4M tokens, 29,200 CU, 960 CU, 8.0M and
  0.65M busiest-hour tokens, about 0.23 GB a day and 7 GB.
- The GPU inference brief defers to its full exercise (written in parallel); check that it quotes
  the same base volumes. Links to batch 7C pages (D24, D25, D27-T07, Labs 24 and 25, case studies
  18 and 22 to 25, the AI gateway and GPU inference exercises) assume the batch paths. Figure 1
  groups exercises to stay under 16 nodes; check it renders legibly at phone width.
