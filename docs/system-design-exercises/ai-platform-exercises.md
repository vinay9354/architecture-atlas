---
title: AI platform exercises
description: "Eighteen design exercises for AI systems: RAG and assistants, agents, MCP and gateway platforms, evaluation, model hosting, GPU inference, multi-model AI, and AI observability."
domain: "Architecture problem-solving exercises"
level: Mixed
status: Draft
estimated_time: "30 minutes"
last_verified: 2026-12-17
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
    **Level:** Mixed (each brief is Level 2; the full exercises are Level 3) · **Status:** Draft ·
    **Time:** 30 minutes to read; 60-90 minutes per full exercise · **Last verified:** 2026-12-17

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
[GPU inference cluster](gpu-inference-cluster.md). Eight briefs are worked end to end in case
studies 17 and 20 to 25, each at another fictional company's scale; for those this page adds worked
numbers at AtlasMart's scale and a self-check. The other six are guided exercises: worked numbers, a
strong answer, common mistakes, and a self-check. Attempt each design before reading its guidance,
then grade it with the [rubric](#how-to-grade-your-answer).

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
- **Worked numbers.** Busiest hour at 15% (as in the other briefs): 35,000 × 0.15 = 5,250 messages,
  about 1.5 a second, and 105M × 0.15 ÷ 60 = 262,500 input tokens a minute at the model gateway. A
  month is 80.5 × 30 ≈ 2,415 CU. Capping history at 2,000 input tokens by summarizing older turns
  (assumption) gives 70M input tokens: 35 + 28 = 63 CU a day, 17.5 CU saved. Stored replies alone are
  14M tokens × 4 B ≈ 56 MB a day, about 20 GB a year.
- **A strong answer.**
    - Conversations in a per-user store, encrypted, readable only by the owner; sharing creates a
      read-only snapshot for named colleagues that the owner can revoke, and every share is logged.
    - Every call through the model gateway to providers whose terms exclude training on prompts and
      outputs and keep processing in the EU (C-4); terms confirmed with procurement and counsel.
    - Context as a sliding window plus a rolling summary, with the per-call cap set from the cost
      arithmetic, so a long conversation does not grow the bill linearly.
    - Per-user daily token quotas at the gateway, for example 3 × (20 × 3,000) = 180,000 input
      tokens (assumption), with a clear message when reached and acceptable-use logging.
    - Uploads limited by size and type, scanned for malware before the model sees them, and their
      text treated as untrusted input that can carry instructions.
    - Most forgotten: one person's deletion and export path across every copy (conversations,
      summaries, shared snapshots, search index, and the gateway's stored bodies).
- **Common mistakes.** (1) Re-sending the whole conversation on every turn, so cost grows with
  length. (2) Shared conversations as unauthenticated links. (3) Full prompts in application logs
  outside the retention rules.
- **Self-check.** (1) What does turn 60 of a long conversation cost in your design, and where is it
  capped? (2) When an employee leaves, what happens to conversations they shared?
- **Read first.** [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md);
  [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md);
  [Agent memory](../agentic-ai/agent-memory.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md).
- **Status.** Guided exercise (this page); full write-up not planned.

### Document intelligence

- **Brief.** Extract structured fields from supplier invoices and returns forms (scanned and
  digital), validate them against purchase orders, and send low-confidence documents to a human
  queue.
- **Scale to assume.** 1,500 invoices a day × 2 pages = 3,000 pages, about 3,000 input and 500
  output tokens per invoice as in the AI gateway exercise; 10% sent to human review (assumption).
- **Decisions that dominate.** (1) Classic OCR plus a text model versus a multimodal model, judged
  on field-level accuracy per field. (2) Schema validation, confidence thresholds, and the review
  queue. (3) Ground-truth labelling and re-evaluation when suppliers change layouts.
- **Worked numbers.** As team T11 in the AI gateway exercise: 1,500 × 3,000 = 4.5M input and 1,500
  × 500 = 0.75M output tokens a day, 2.25 + 1.5 = 3.75 CU a day at the standard rates. Review: 10% of
  1,500 = 150 invoices a day; at 3 minutes each (assumption) that is 450 minutes, about one
  reviewer's day, and every point of straight-through rate gained saves 15 reviews a day.
- **A strong answer.**
    - A pipeline per document (classify, extract text and layout, call the model with a JSON schema,
      validate, match, then post or queue), each stage idempotent on a document hash so a retry
      never posts twice.
    - OCR plus a text model or a multimodal model chosen per document class from field-level
      accuracy on a labelled set (supplier, invoice number, PO number, totals, VAT).
    - Confidence from deterministic checks, not the model's own score: lines sum to the total, VAT
      arithmetic holds, the PO exists, and supplier and amounts match it within tolerance.
    - A review queue showing the page image beside the fields; every correction is stored as a label
      and joins the re-evaluation set.
    - Accuracy tracked per supplier, so one supplier's new template shows as a local drop.
    - Most forgotten: duplicate-invoice detection and a mandatory human check when the bank details
      on an invoice differ from the supplier master record, because invoice fraud targets this flow.
- **Common mistakes.** (1) Trusting a confidence number the model reports about itself. (2)
  Measuring accuracy per document instead of per field. (3) Letting extracted text trigger actions:
  an instruction printed on an invoice is still data.
- **Self-check.** (1) Which field errors does your validation catch, and which could reach payment
  unnoticed? (2) How would you notice that one supplier's accuracy dropped after a template change?
- **Read first.** [Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md);
  [ML lifecycle](../ai-ml-foundations/ml-lifecycle.md);
  [AI evaluation](../ai-security-and-governance/ai-evaluation.md);
  [Case study 24](../end-to-end-case-studies/cs-24-multimodal-knowledge-assistant.md) (PDF tables).
- **Status.** Guided exercise (this page); full write-up not planned.

### Knowledge assistant

- **Brief.** The support knowledge assistant for 400 support agents: cited answers from 6,000
  support documents, filtered by access label before ranking, "not found" instead of guessing.
- **Scale to assume.** 10,000 questions a day, 1,500 in the busiest hour; 26.5M input and 2.5M
  output tokens a day, 18.25 CU a day on the large model, 9.125 CU with a small-first cascade at 30%
  escalation (as on the topic pages).
- **Decisions that dominate.** (1) Chunking and hybrid retrieval quality, measured on golden set
  v3. (2) Citation validity checks and abstention. (3) Freshness: how fast a changed policy reaches
  answers.
- **Worked numbers.** 1,500 questions in the busiest hour ≈ 0.42 a second and 1,500 × 2,650 ÷ 60 =
  66,250 input tokens a minute. Index: 34,000 chunks × 1,024 dimensions × 4 B ≈ 139 MB (the
  embeddings page's assumption), one node's worth; re-embedding all of it is 34,000 × 400 = 13.6M
  tokens ≈ 0.27 CU. Per answer, 18.25 ÷ 10,000 = 0.001825 CU on the large model.
- **A strong answer.**
    - Heading-aware chunks of about 400 tokens with overlap, hybrid keyword and vector retrieval, and
      a reranker, each kept only if it raises recall on golden set v3.
    - The access-label filter inside the retrieval query, before ranking, never after generation.
    - An answer contract: each claim cites a retrieved chunk, a validator checks that cited chunks
      were in the retrieved set, and low retrieval scores produce "not found".
    - A small-first cascade escalating on failed deterministic checks (9.125 against 18.25 CU a day),
      watched through the missed-wrong rate on the evaluation set.
    - Change events re-index edited documents within a stated time and remove superseded versions
      from the index and any cache.
    - Most forgotten: a loop from agents' "wrong answer" flags into new golden-set cases.
- **Common mistakes.** (1) Judging fluency instead of retrieval recall and citation validity. (2)
  Filtering by access after the model has seen the chunk. (3) No plan for re-embedding when the
  embedding model is retired.
- **Self-check.** (1) Which recall on golden set v3 does your design need, and which component
  changes first if it falls short? (2) A returns policy changes at 09:00: when do answers reflect
  it, and what stops the old version being cited?
- **Read first.** [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md);
  [Retrieval, hybrid search, and reranking](../rag-and-vector-search/retrieval-hybrid-search-and-reranking.md);
  [Lab 17](../labs/lab-17-basic-rag-pipeline.md); [Lab 18](../labs/lab-18-keyword-vector-and-hybrid-retrieval.md);
  [Lab 19](../labs/lab-19-chunking-and-similarity.md).
- **Status.** Guided exercise (this page); full write-up not planned. The
  [enterprise RAG exercise](enterprise-rag.md) is the larger version.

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
- **Worked numbers.** The 160,000 pages are parsed once, then only changed manuals. Busiest hour
  15% of 1,000 = 150 questions. Image input is 1,000 × I tokens a day, costing 1,000 × I × 0.5 ÷
  1,000,000 = 0.0005 × I CU: at I = 1,000 (illustrative) that is 1M tokens and 0.5 CU a day, so
  measure I per model before choosing image resolution.
- **Self-check.** (1) How does a citation identify a page region that a person can open and check?
  (2) What happens when a photo contains text telling the assistant to ignore its rules?
- **Read first.** [Advanced RAG patterns](../rag-and-vector-search/advanced-rag-patterns.md);
  [Document ingestion and chunking](../rag-and-vector-search/document-ingestion-and-chunking.md);
  [Advanced AI architectures](../emerging-architectures/advanced-ai-architectures.md).
- **Status.** Worked end to end in
  [Case study 24: multimodal knowledge assistant](../end-to-end-case-studies/cs-24-multimodal-knowledge-assistant.md)
  at Fenwright's scale; separate full write-up not planned.

### Multi-agent research

- **Brief.** Merchandising wants weekly competitor and category briefs: a planner, parallel
  researchers over approved sources, a critic, and an editor, with a human sign-off before anything
  is shared.
- **Scale to assume.** 20 briefs a day, each with a budget envelope of 40 model calls and 400,000
  tokens, so at most 8M tokens a day; 30 minutes maximum per brief (assumptions).
- **Decisions that dominate.** (1) A durable workflow with LLM steps versus free-form agent
  conversation. (2) Hard budgets, loop detection, and termination. (3) Source approval and citation
  checking by the critic.
- **Worked numbers.** Ceilings: 20 × 40 = 800 model calls and 8M tokens a day, 10,000 tokens a
  call on average. With case study 21's split of 92% input and 8% output (assumption carried over),
  one brief costs at most 0.4 × (0.92 × 0.5 + 0.08 × 2) = 0.4 × 0.62 = 0.248 CU, so 20 briefs are
  capped at 4.96 CU a day.
- **Self-check.** (1) What stops a researcher that keeps fetching the same source, and after how
  many steps? (2) Which claims in the final brief can the critic trace to an approved source, and
  what happens to the rest?
- **Read first.** [Agent and multi-agent patterns](../agentic-ai/agent-and-multi-agent-patterns.md);
  [Advanced and long-running agents](../agentic-ai/advanced-and-long-running-agents.md).
- **Status.** Worked end to end in
  [Case study 21: multi-agent research workflow](../end-to-end-case-studies/cs-21-multi-agent-research-workflow.md)
  at Sablewood's scale; separate full write-up not planned.

### Customer support agent

- **Brief.** The support agent assistant: looks up orders and tracking, checks refund eligibility,
  and prepares refunds and carrier claims that a human approves.
- **Scale to assume.** 3,000 tasks a day (450 in the busiest hour), 3 model calls each at 3,000
  input and 200 output tokens; six tools; approvals expire after 15 minutes and refunds above 150.00
  need a supervisor; per-task limits of 8 model calls, 12 tool calls, 30,000 tokens, and 120 s.
- **Decisions that dominate.** (1) Which actions are reads, which need approval, and how approval is
  bound to exact arguments. (2) Prompt injection through customer messages and tool results. (3)
  Handoff to a human with the full context.
- **Worked numbers.** 3,000 × 3 = 9,000 calls: 27M input and 1.8M output tokens, 13.5 + 3.6 = 17.1
  CU a day, which with the knowledge assistant's 18.25 makes the 35.35 total. Busiest hour: 450 × 3
  = 1,350 calls ≈ 0.38 a second and 1,350 × 3,000 ÷ 60 = 67,500 input tokens a minute. A typical
  task uses 3 × 3,200 = 9,600 tokens, so the 30,000-token cap allows about 3 times typical.
- **Self-check.** (1) How is an approval bound to the exact order and refund amount, and what
  happens after 15 minutes? (2) A tool result quotes instructions from a customer's message: which
  layer stops them?
- **Read first.** [Tools and actions](../agentic-ai/tools-and-actions.md);
  [Agent components and runtime](../agentic-ai/agent-components-and-runtime.md);
  [Lab 21](../labs/lab-21-tool-calling-agent.md); [Lab 22](../labs/lab-22-human-approval-for-agent-actions.md);
  [Lab 24](../labs/lab-24-prompt-injection-defenses.md).
- **Status.** Worked end to end in
  [Case study 17: customer-support assistant with human handoff](../end-to-end-case-studies/cs-17-customer-support-assistant-with-human-handoff.md)
  at Lumora Mobile's scale (customer-facing); separate full write-up not planned.

### Coding assistant

- **Brief.** A coding assistant for AtlasMart's engineers that completes and explains code using
  context from internal repositories, without leaking secrets or code to unapproved providers.
- **Scale to assume.** 300 engineers × 50 calls a day = 15,000 calls at 2,500 input and 250 output
  tokens: 37.5M input and 3.75M output tokens a day, 26.25 CU a day (as in the AI gateway exercise).
- **Decisions that dominate.** (1) Repository context retrieval and which repositories each
  engineer may draw from. (2) Secret scanning of prompts and suggestions, and licence checks. (3)
  Evaluation by tests that pass, not by text similarity.
- **Worked numbers.** 37.5 × 0.5 + 3.75 × 2 = 18.75 + 7.5 = 26.25 CU a day, about 0.0875 CU per
  engineer and 787.5 CU a month (30 days). Busiest hour 15%: 2,250 calls, about 0.63 a second, and
  37.5M × 0.15 ÷ 60 = 93,750 input tokens a minute, the coding line in the AI gateway's team limits.
- **A strong answer.**
    - Repository context from an index per repository, filtered at query time by the engineer's
      source-control permissions and resynchronized when those permissions change.
    - Secret scanning on each prompt before it leaves (redact or block) and on each suggestion
      before it is shown; findings go to the repository owner.
    - Approved providers only, under no-training terms, through the AI gateway on team T5's budget;
      repositories marked restricted never leave for any provider.
    - Licence and provenance checks on long suggestions, with normal review and CI as the final gate.
    - Evaluation on tasks taken from internal repositories, scored by tests that pass, re-run on
      every model or prompt change.
    - Most forgotten: suggested dependencies checked against the approved package list, because a
      model can invent a package name that an attacker later registers.
- **Common mistakes.** (1) One shared index over all repositories with no permission filter. (2)
  Scoring by similarity to a reference answer. (3) Securing the editor plugin but not the chat and
  command-line paths that send the same code.
- **Self-check.** (1) An engineer loses access to a repository at 10:00: when do suggestions stop
  drawing on it? (2) What does your design do with a prompt that contains a live access key?
- **Read first.** [Prompt and context engineering](../generative-ai-and-llms/prompt-and-context-engineering.md);
  [DevSecOps and secure delivery](../devops-and-platform-engineering/devsecops-and-secure-delivery.md);
  [AI gateway exercise](ai-gateway.md) (team T5).
- **Status.** Guided exercise (this page); full write-up not planned.

### AI DevOps engineer

- **Brief.** An agent that triages failed CI runs: reads logs and recent changes, explains the
  likely cause, and opens a pull request with a proposed fix that a human reviews. It never deploys
  and never touches production.
- **Scale to assume.** 200 failed runs a day × 20,000 log tokens = 4M input tokens a day; 20% get a
  proposed fix (assumptions).
- **Decisions that dominate.** (1) Least-privilege repository and CI permissions, scoped per run.
  (2) Log content as untrusted input. (3) How fixes are verified (tests in CI) and how wrong fixes
  are tracked.
- **Worked numbers.** 4M input tokens a day; at 1,000 output tokens per triage (assumption), 200 ×
  1,000 = 0.2M output: 2.0 + 0.4 = 2.4 CU a day. 20% of 200 = 40 pull requests a day, each needing
  a CI run and a review; at 10 minutes of review each (assumption) that is 400 engineer-minutes a
  day, the cost that actually matters.
- **A strong answer.**
    - A per-run identity: read the failed run's logs and the repository, write only a new branch and
      pull request in that repository, issued for the run and expiring with it.
    - No deploy, merge, or production credentials within reach; branch protection requires a human
      review and passing CI, so the agent can never approve its own change.
    - Logs and commit messages handled as untrusted data: trimmed to the failing step, delimited,
      and unable to widen the agent's tools.
    - A fix is offered only when it makes the failing check pass in CI; otherwise the agent posts
      its explanation alone.
    - Every proposal's outcome (merged, edited, rejected) tracked per repository; the agent pauses
      for a repository whose acceptance rate falls below an agreed level.
    - Most forgotten: flaky-test detection (a rerun that passes unchanged), so the agent does not
      "fix" code that was never broken.
- **Common mistakes.** (1) A long-lived token with organization-wide write access. (2) Letting the
  agent edit CI configuration or delete tests to turn a build green. (3) Sending whole logs that
  contain secrets to the model.
- **Self-check.** (1) What is the most damaging change the agent's credential could make, and who
  would notice? (2) How do you measure whether proposed fixes save engineers time?
- **Read first.** [CI/CD pipeline design](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md);
  [Tools and actions](../agentic-ai/tools-and-actions.md);
  [Infrastructure and supply-chain security](../security-architecture/infrastructure-and-supply-chain-security.md).
- **Status.** Guided exercise (this page); full write-up not planned.

### Autonomous cloud operations agent

- **Brief.** An agent that performs routine operations (scale a deployment, restart a stuck job,
  rotate a certificate) from a catalogue of pre-approved runbooks, with dry runs, approval bound to
  parameters, and automatic rollback.
- **Scale to assume.** 50 operations a week, each with at most 10 model calls; 5 minutes from
  approval to verified completion (assumptions).
- **Decisions that dominate.** (1) A deterministic executor versus letting the model call cloud
  APIs. (2) Just-in-time credentials per operation. (3) Verification and rollback criteria.
- **Worked numbers.** 50 × 10 = at most 500 model calls a week, about 71 a day. At 4,000 input and
  300 output tokens a call (assumption), 500 × (4,000 × 0.5 + 300 × 2) ÷ 1,000,000 = 500 × 0.0026 =
  1.3 CU a week: tokens are negligible, and approvals, credentials, and rollback dominate. 50 × 52 =
  2,600 operation records a year to audit.
- **Self-check.** (1) Which identity holds write permission during an operation, and for how long?
  (2) Name the post-check that triggers rollback after a certificate rotation.
- **Read first.** [Advanced and long-running agents](../agentic-ai/advanced-and-long-running-agents.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Incident management and SRE practices](../observability-and-sre/incident-management-and-sre-practices.md).
- **Status.** Worked end to end in
  [Case study 20: cloud operations agent](../end-to-end-case-studies/cs-20-cloud-operations-agent-with-least-privilege.md)
  at Nimbusreach's scale; separate full write-up not planned.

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
  about 1.7M input tokens, 1.12 CU (AI gateway exercise; answers only, before judge calls, for one
  bundle; a full gate run with judges for current plus candidate is 3.72 CU, as on the
  [AI platform page](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md)); online review of 1% of 10,000 daily
  answers = 100 a day by supervisors; 20 releases a month across teams (assumption).
- **Decisions that dominate.** (1) Dataset versioning and who owns each set. (2) Judge calibration
  against human labels. (3) Gates in CI: no metric drops more than 2 points, zero must-pass
  failures.
- **Worked numbers.** One golden set v3 run is 1.695M input and 0.135M output tokens, 1.12 CU. If
  each of the 20 releases runs a set that size, 20 × 1.12 = 22.4 CU a month, against 35.35 × 30 ≈
  1,060.5 CU of production tokens for the two assistants: about 2%, before LLM-as-judge tokens.
  Online review: 100 answers at 2 minutes each (assumption) is 200 supervisor-minutes a day.
- **Self-check.** (1) How do you show the LLM judge agrees with human labels, and how often is that
  rechecked? (2) Which result blocks a release, and who may override it?
- **Read first.** [AI evaluation](../ai-security-and-governance/ai-evaluation.md);
  [MLOps](../ai-ml-foundations/mlops.md);
  [Lab 25](../labs/lab-25-versioned-evaluation-dataset.md).
- **Status.** Worked end to end in
  [Case study 23: LLM evaluation and observability platform](../end-to-end-case-studies/cs-23-llm-evaluation-and-observability-platform.md)
  at Quillmark's scale; separate full write-up not planned.

### Model hosting

- **Brief.** A shared platform to host AtlasMart's own models: the CPU delivery-ETA model, an
  embedding model, and later a small open-weight LLM, with a registry, canary releases, and
  autoscaling.
- **Scale to assume.** One always-on GPU at 40 CU per GPU-hour is 40 × 730 = 29,200 CU a month,
  against hosted embeddings at 0.02 CU per million tokens; the delivery-ETA model stays on CPU.
- **Decisions that dominate.** (1) Managed endpoints versus self-hosting on Kubernetes. (2) Scale
  to zero and cold starts against latency targets. (3) Model registry, versioning, and rollback.
- **Worked numbers.** One always-on GPU is 40 × 24 = 960 CU a day. Hosted embeddings at 0.02 CU per
  million tokens cost the same only at 960 ÷ 0.02 = 48,000M tokens, 48 billion a day; the support
  corpus re-embeds in 13.6M tokens and queries add about 200,000 a day. Embeddings stay hosted
  unless volume grows by orders of magnitude.
- **Self-check.** (1) What is each model's cold-start time, and which may scale to zero? (2) How is a
  model version rolled back, and how long does it take?
- **Read first.** [Model serving and inference](../ai-infrastructure-and-llmops/model-serving-and-inference.md);
  [Serving technologies compared](../ai-infrastructure-and-llmops/serving-technologies-compared.md);
  [ML infrastructure](../ai-ml-foundations/ml-infrastructure.md).
- **Status.** Worked end to end in
  [Case study 22: model-serving platform on Kubernetes](../end-to-end-case-studies/cs-22-model-serving-platform-on-kubernetes.md)
  at Orbitell's scale; separate full write-up not planned.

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
- **Worked numbers.** Per question: large 0.001825 CU, small 0.000365 CU (small p_in = 0.1, p_out =
  0.4). Cascade: 10,000 × 0.000365 + 0.3 × 18.25 = 3.65 + 5.475 = 9.125 CU a day; break-even where
  3.65 + r × 18.25 = 18.25, so r = 0.8. Latency (topic page assumptions, small 1.0 s, large 2.5 s):
  mean 0.7 × 1.0 + 0.3 × 3.5 = 1.75 s, but the escalated 30% take 3.5 s, so p95 rises from 2.5 s.
- **A strong answer.**
    - Fixed assignment where one model passes the evaluation set; a cascade where most requests are
      easy and a cheap deterministic check can tell (support questions); a router only where
      request types are distinct and labelled.
    - Escalation on failed checks (missing or invalid citations, schema failure, low retrieval
      score), never on the small model's own confidence.
    - One output contract (schema, citation format, refusal shape) validated after every model, so
      callers never depend on which model answered.
    - Evaluation per route and prompt variant on golden set v3 with the usual gate; for the cascade,
      wrong small-model answers that were not escalated stay below 3% (topic page target).
    - The embedding model and reranker versioned with the index; a new embedding model means a full
      re-embed and a side-by-side cutover.
    - Most forgotten: the second provider's route must pass the same gate before it may serve
      fallback traffic, and its quota must cover tier-1 load (about 340,000 input tokens a minute in
      the AI gateway exercise).
- **Common mistakes.** (1) Reporting mean latency so the escalation tail disappears. (2) Letting
  each model use its own output format. (3) Evaluating only the large model and assuming the
  cascade matches it.
- **Self-check.** (1) At what escalation rate does your cascade stop saving money, and which alert
  fires before then? (2) When the second provider serves traffic, which evaluation result allowed
  it to?
- **Read first.** [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md);
  [AI gateway exercise](ai-gateway.md).
- **Status.** Guided exercise (this page); full write-up not planned. Routing across providers is
  worked in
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
- **Worked numbers.** Busiest hour 15% of 60,000 tool calls = 9,000, 2.5 a second. Audit at 1.5 KB
  a record (the AI gateway's metering record size): 60,000 × 1.5 KB = 90 MB a day, about 33 GB a
  year. Growing from 20 to 60 agents means registration, review, and retirement must be a
  self-service workflow with a gate, not a meeting per agent.
- **Self-check.** (1) When an agent acts for a user, which identity does the tool see, and can the
  agent ever do what the user could not? (2) How do you disable one agent, one tool, or one model
  within minutes?
- **Read first.** [AI safety and security](../ai-security-and-governance/ai-safety-and-security.md);
  [NIST AI RMF and OWASP GenAI guidance](../ai-security-and-governance/nist-ai-rmf-and-owasp-genai-guidance.md);
  [AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md);
  [Lab 24](../labs/lab-24-prompt-injection-defenses.md).
- **Status.** Worked end to end in
  [Case study 25: production AI platform with governance](../end-to-end-case-studies/cs-25-production-ai-platform-with-governance.md)
  at Marrowind's scale; separate full write-up not planned.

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
- **Worked numbers.** Bodies: 10,000 × 2,900 × 4 B = 116 MB plus 9,000 × 3,200 × 4 B ≈ 115 MB,
  about 0.23 GB a day and 0.23 × 30 ≈ 7 GB for 30 days. Per-call metadata at 1.5 KB (the AI gateway's
  metering record): 19,000 × 1.5 KB = 28.5 MB a day, about 11 GB if kept as long as metrics (13
  months ≈ 395 days). Keeping metadata long and bodies short is cheap.
- **Self-check.** (1) From a complaint ID, list each hop to the retrieved chunks and model version,
  and the store that holds it. (2) Where can customer data appear in your telemetry, and what masks
  it?
- **Read first.** [AI observability](../ai-security-and-governance/ai-observability.md);
  [Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md);
  [Lab 23](../labs/lab-23-agent-traces-tokens-and-cost.md).
- **Status.** Worked end to end in
  [Case study 23](../end-to-end-case-studies/cs-23-llm-evaluation-and-observability-platform.md) at
  Quillmark's scale; separate full write-up not planned.

## How to grade your answer

Grade each dimension separately. A good answer to a brief is strong on its three dominating
decisions and at least adequate elsewhere; it does not need to be strong everywhere.

| Dimension | Weak | Adequate | Strong |
|---|---|---|---|
| Requirements and numbers | Starts with a model choice; no token count | Calls and tokens a day; CU at labelled rates | Busiest-hour tokens a minute against quota; cost per user or task; caps and budgets derived from the arithmetic |
| Data model | "Put the documents in a vector database" | Chunks, embeddings, conversations or task records, each with an owner | Access label, version, and retention on every record; index and embedding versions tracked for cutover and deletion |
| Scaling | "Add GPUs" | Gateway, retrieval, and quotas sized from the numbers | Says which limit binds first (provider quota, retrieval, tool rate) and what back-pressure users see |
| Failure handling | Model outage not mentioned | One fallback or degraded mode | Degraded mode per dependency (model, provider, retrieval, tool); evaluated fallbacks; budgets and loop limits that stop runaway agents |
| Security | "Add guardrails" | Access filter before retrieval; approval for writes | Least-privilege identity per call; documents, images, logs, and tool results handled as untrusted; audit links user, agent, and action |
| Cost | Not estimated | CU a day at labelled rates | Cost per outcome; cascade, cache, or self-hosting judged by break-even (for GPUs, against the 960 CU a day of one always-on GPU) |
| Evaluation | "Test it manually" | Names a golden set | Versioned set with must-pass cases; gate of no metric dropping more than 2 points and zero must-pass failures, run on every change |
| Trade-offs | One design presented as the answer | One rejected alternative named | For each dominating decision, the rejected alternative and the measurement that would change the choice |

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

- Canonical page for D29-T05, status Draft (moved from Outline on 2026-12-17): every inventory item
  (enterprise RAG, ChatGPT-like app, document intelligence, knowledge assistant, multimodal RAG,
  multi-agent research, customer support agent, coding assistant, AI DevOps engineer, autonomous
  cloud operations agent, MCP server platform, AI gateway, LLM evaluation platform, model hosting,
  distributed GPU inference, multi-model AI, secure enterprise agent platform, AI observability) has
  a brief, a scale, three dominating decisions, reading, and a status. Full exercises: enterprise
  RAG, MCP server platform, AI gateway, GPU inference cluster; case studies 17 and 20 to 25 cover
  eight more briefs (case study 23 covers two), each at its own fictional company's scale.
- Draft changes: worked numbers and a self-check for the eight case-study briefs; worked numbers, a
  strong answer, common mistakes, and a self-check for the six guided exercises (chat app, document
  intelligence, knowledge assistant, coding assistant, AI DevOps engineer, multi-model AI); every
  "full exercise planned" status replaced; new "How to grade your answer" rubric. Multi-model AI is
  guided rather than linked because case study 18 covers provider routing, not cascades.
- Collection pages have no knowledge check and no references table by design; sources live on the
  full exercises, case studies, and topic pages linked.
- AtlasMart facts used as given: both assistants' volumes and limits, 53.5M and 4.3M tokens, 35.35
  CU a day, 18.25 and 9.125 CU cascade figures, 3,500 identities, golden set v3 and gate, 1% online
  review, 30-day bodies and 13-month metrics, 40 CU per GPU-hour; enterprise RAG, MCP, and AI
  gateway exercise figures as stated there. Reused from topic pages and exercises: small-model rates
  0.1 / 0.4 and the 1.0 s / 2.5 s latencies (LLM architecture decisions); 34,000 chunks of 400
  tokens, 1,024 dimensions, 0.02 CU embeddings (embeddings page); team T5 and T11 lines, 93,750
  tokens a minute, 340,000 fallback tokens a minute, 1.695M / 0.135M tokens per gate run, 1.5 KB
  metering record (AI gateway exercise); 92% / 8% input-output split (case study 21).
- New assumptions in briefs: 50% daily active × 20 messages and 3,000 / 400 tokens (chat app);
  2 pages per invoice and 10% review (document intelligence); 2,000 manuals × 80 pages and 1,000
  image questions (multimodal); 20 briefs × 40 calls × 400,000 tokens (research); 200 failed runs ×
  20,000 tokens and 20% fixes (DevOps); 50 operations a week (cloud operations); 20 releases a month
  (evaluation); 20 and 60 agents (agent platform). Reviewer: recheck 35,000 messages, 105M and 14M
  tokens, 80.5 CU, 3,000 pages, 160,000 pages, 8M tokens, 4M tokens, 29,200 CU, 960 CU, 8.0M and
  0.65M busiest-hour tokens, about 0.23 GB a day and 7 GB.
- New assumptions in the Draft guidance: busiest hour 15% applied to the chat app, multimodal, and
  agent platform briefs; 2,000-token history cap and 180,000-token daily user quota (chat app); 3
  minutes per invoice review; 1,000 output tokens per CI triage and 10 minutes per pull-request
  review; 4,000 / 300 tokens per cloud-operations call; 2 minutes per online review; I = 1,000
  image tokens (illustrative only). Reviewer: recheck 262,500 tokens a minute, 2,415 CU, 63 CU,
  3.75 CU, 66,250 tokens a minute, 4.96 CU, 17.1 CU, 67,500 tokens a minute, 26.25 CU, 2.4 CU, 1.3
  CU a week, 22.4 CU a month, 48 billion tokens a day, 90 MB and 28.5 MB a day.
- The GPU inference brief quotes the same base volumes as its full exercise (53.5M input, 8.0M
  busiest-hour input, the 1,920 CU a day two-GPU floor). Figure 1 groups exercises to stay under 16
  nodes; check it renders legibly at phone width.
