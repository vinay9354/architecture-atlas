---
title: "Exercise: design an AI gateway"
description: "Grow AtlasMart's model gateway into a multi-model AI gateway for 12 teams: token quotas, monthly team budgets, an evaluated EU fallback provider, optional semantic caching, and showback."
domain: "Architecture problem-solving exercises"
level: Advanced
status: Draft
estimated_time: "75-90 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D29-T05
prerequisites:
  - The architecture design method
  - LLM architecture decisions
  - AI platform and LLMOps
  - Cloud cost models and FinOps
tags:
  - system-design-exercises
  - ai-gateway
  - generative-ai
  - cost-controls
  - level-2-apply
  - level-3-architect
---

# Exercise: design an AI gateway

> A model gateway for one assistant is a proxy with a quota. A gateway for twelve teams is a small
> financial system and a reliability system at once: it must count tokens the way the invoice will,
> share a provider quota that no team owns, move traffic to a second provider that answers
> differently, and refuse to save money by serving one person's cached answer to another.

!!! abstract "Page facts"
    **Level:** Advanced · **Status:** Draft · **Time:** 75-90 minutes (50 minutes to attempt, the
    rest to compare) · **Last verified:** 2026-12-05

## Problem statement

AtlasMart (fictional) is an online retailer in one EU cloud region with the constraint that EU
customer data stays in the EU (C-4). All model calls of its two support assistants already go
through an internal **model gateway** to a hosted LLM API with EU processing, as decided on
[LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md#the-model-gateway):
the support knowledge assistant (10,000 questions a day) and the support agent assistant (3,000
tasks a day, 9,000 model calls). Together they send **53.5M input and 4.3M output tokens a day**.
Today's gateway has one provider, a second EU deployment of the same models as fallback, and
per-application quotas in tokens per minute.

Now twelve internal teams want models: search wants query rewriting for ambiguous searches,
engineering a coding assistant, finance invoice extraction, product content nightly review
summaries, and so on. The chief financial officer wants **per-team monthly token budgets** with
showback. The chief technology officer wants a **second provider in the EU region** as fallback,
so that a provider-wide outage no longer stops customer support and search. The search team asks
for **semantic caching**; the platform team may offer it, but it is optional.

Design the **multi-model AI gateway**: team onboarding, quotas and budgets, the provider quota
ledger, routing and fallback across two providers, the evaluation gate for fallback routes, caching,
observability and showback, and cost. The platform team (four engineers, assumption) owns it; teams
own their use cases and evaluation sets.

## How to use this exercise

1. **Attempt first.** Read the problem statement, requirements, and scale assumptions only.
2. **Time box.** 50 minutes, following the twelve steps of the [design method](design-method.md)
   and its [additional decisions for AI systems](design-method.md#additional-decisions-for-ai-systems).
   Produce at least: busiest-hour tokens per minute in total and per team, the sum of team limits
   against the provider quota you need, a monthly budget for three teams, the budget enforcement
   design and its worst-case overshoot, the fallback provider's required capacity, the evaluation
   gate a fallback route must pass, a caching decision with break-even arithmetic, and a cost line
   in cost units (CU).
3. **Use the hints only when stuck,** one at a time; each is stronger than the last.
4. **Then compare** with the reference solution and score yourself against the rubric. Configuring
   an API management product with AI features is a defensible answer if you show how it counts
   provider-reported tokens, enforces monthly budgets, keeps fallback in the EU, and gates fallback
   routes on evaluation; "add a rate limit per team" alone is not.

## Requirements

### Functional requirements

1. **FR-1 Onboard.** A team registers use cases (owner, purpose, model tier, latency class,
   criticality tier, expected volume) and receives a workload identity binding, limits, and a
   budget. No team receives a provider credential.
2. **FR-2 Limit.** Requests and tokens per minute per team and use case, with one shared view of
   how much of each provider quota is promised.
3. **FR-3 Budget.** A monthly token budget per team, shown in tokens and CU, with a soft limit
   (alert and forecast) and a hard limit whose behaviour each use case chooses.
4. **FR-4 Route and fall back.** Each use case has an ordered list of approved routes (provider,
   model version, prompt variant); on failure the gateway moves to the next approved route, both
   providers in the EU.
5. **FR-5 Cache.** Exact caching per use case, opt-in; semantic caching only if the design shows it
   is safe and worth it.
6. **FR-6 Observe and show back.** Every call is traced and metered; teams see spend against budget
   daily; finance receives monthly showback per team.

### Non-functional requirements

| ID | Requirement | Target |
|---|---|---|
| NFR-1 | Gateway overhead (assumption) | p95 ≤ 20 ms before the first upstream byte; ≤ 5 ms per streamed chunk |
| NFR-2 | Availability (assumption) | Gateway 99.95%; tier-1 use cases 99.9% including fallback |
| NFR-3 | Budget accuracy (assumption) | Monthly metered tokens within 1% of the providers' usage reports; hard limit applied ≤ 60 s after crossing |
| NFR-4 | Failover (assumption) | Tier-1 traffic on the fallback provider ≤ 30 s after the primary's breaker opens |
| NFR-5 | Residency | Every route, fallback included, processes in the EU (C-4); logs and caches in the EU region |
| NFR-6 | Retention (Phase 7C assumption) | Traces for every model call; prompt and response bodies 30 days with customer fields masked; metrics 13 months |
| NFR-7 | Isolation (assumption) | No cached answer is ever served across teams, use cases, or access labels |
| NFR-8 | Platform cost (assumption) | Gateway platform at most 6,000 CU a month, excluding model tokens, which teams pay through showback |

### Clarifying questions a good candidate asks

- Is a budget a hard stop for customer-facing work? (Here: no. Tier-1 use cases are never blocked
  by budget; the owner and FinOps are paged and approve extra budget.)
- Which use cases may fall back to the second provider? (Here: tier 1 always, tier 2 if capacity
  remains, tier 3 waits; every fallback route must pass the use case's evaluation gate first.)
- Are budgets in tokens or money? (Here: teams think in tokens; enforcement converts to CU so moving
  to a pricier tier uses budget faster.)
- Do batch jobs share the daytime quota? (Here: no. Product content and merchandising run between
  01:00 and 05:00 under a separate night limit.)
- Is the gateway the only control on what a model sees? (Here: no. Each application still filters
  by access label before building the prompt; the gateway never decides access.)
- Who pays for the gateway itself? (Here: platform cost is shown back by a mix of calls and tokens.)

## Scale assumptions

### Stated assumptions

Values from earlier pages are cited; new ones are **exercise assumptions**. Rates are illustrative,
not prices.

| Id | Team and use case | Calls a day | Tokens in / out per call | Input a day | Output a day | Tier | Model tier |
|---|---|---|---|---|---|---|---|
| T1 | Customer support: knowledge and agent assistants (Phase 7A, 7B) | 19,000 | 2,650 / 250 and 3,000 / 200 | 53.5M | 4.3M | 1 | Standard |
| T2 | Workplace: employee knowledge assistant ([enterprise RAG exercise](enterprise-rag.md)) | 7,000 | 4,500 / 350 | 31.5M | 2.45M | 2 | Standard |
| T3 | Search: rewrite 10% of 2,000,000 searches (assumption) | 200,000 | 300 / 50 | 60.0M | 10.0M | 1 | Economy |
| T4 | Product content: nightly review summaries (assumption) | 5,000 | 4,000 / 200 | 20.0M | 1.0M | Batch | Economy |
| T5 | Engineering: coding assistant, 300 engineers × 50 (assumption) | 15,000 | 2,500 / 250 | 37.5M | 3.75M | 3 | Standard |
| T6 | Merchandising: nightly catalogue enrichment (assumption) | 2,000 | 1,500 / 400 | 3.0M | 0.8M | Batch | Standard |
| T7 | Marketing: copy drafts (assumption) | 1,000 | 1,500 / 600 | 1.5M | 0.6M | 3 | Standard |
| T8 | Fraud and risk: order review notes (assumption) | 3,000 | 2,000 / 200 | 6.0M | 0.6M | 2 | Standard |
| T9 | Data and analytics: SQL assistant (assumption) | 2,000 | 4,000 / 300 | 8.0M | 0.6M | 3 | Standard |
| T10 | HR and IT service desk: FAQ bot (assumption) | 2,000 | 3,000 / 250 | 6.0M | 0.5M | 3 | Economy |
| T11 | Finance: invoice extraction (assumption) | 1,500 | 3,000 / 500 | 4.5M | 0.75M | 2 | Standard |
| T12 | Logistics: carrier email triage (assumption) | 4,000 | 1,500 / 150 | 6.0M | 0.6M | 2 | Economy |
| | **Total** | **261,500** | | **237.5M** | **25.95M** | | |

| Id | Assumption | Value |
|---|---|---|
| E1 | Busiest hour (as elsewhere) and burst (assumption) | 15% of a day's interactive calls; 3× the hour's average inside it |
| E2 | Mean call time (assumption; measure) | Search rewrite 0.6 s; other interactive calls 5 s |
| E3 | Rates (illustrative, from [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md#worked-example-atlasmart-chooses-how-to-run-the-support-assistants-models)) | Standard p_in = 0.5, p_out = 2; economy p_in = 0.1, p_out = 0.4 CU per million tokens; embeddings 0.02 |
| E4 | Compute rate (illustrative) | 1 vCPU-hour = 1 CU |
| E5 | Month (assumption) | 30 days; retail traffic every day |
| E6 | Headroom (assumption) | Team limits 1.5× busiest-hour use; monthly budgets 1.25× forecast |
| E7 | Gateway CPU (assumption; measure) | 3 ms per call |
| E8 | Metering record (assumption) | 1.5 KB per call; bodies about 4 bytes per token |
| E9 | Golden set v3 (Phase 7C assumption) | 300 support questions and 100 agent scenarios; gate: no metric drops more than 2 points, zero failures on 25 must-pass cases |

### The estimate

- **Calls:** 261,500 a day; interactive (all but T4 and T6) 254,500. Busiest hour 15% = 38,175 ÷
  3,600 ≈ **10.6 calls/s**; burst 3× ≈ **31.8 calls/s**. Search is 79% of interactive calls.
- **In flight (Little's law):** search 200,000 × 15% ÷ 3,600 ≈ 8.3/s, × 3 = 25/s × 0.6 s ≈ **15**;
  the rest 54,500 × 15% ÷ 3,600 ≈ 2.3/s, × 3 ≈ 6.8/s × 5 s ≈ **34**; about **49 calls in flight**.
- **Tokens a minute, busiest hour:** interactive input 214.5M × 0.15 ÷ 60 ≈ **536,000**; output
  24.15M × 0.15 ÷ 60 ≈ **60,000**. Per team: support 133,750, search 150,000, coding 93,750,
  workplace 78,750, the six smaller interactive teams 80,000 together.
- **Team limits:** 1.5 × 536,250 ≈ **804,000 input tokens a minute** promised in daytime (the
  support assistant's existing 100,000 for the knowledge assistant is inside the support line:
  26.5M × 0.15 ÷ 60 × 1.5 ≈ 99,400). Batch teams: 23M tokens in a 4-hour window ≈ 96,000 a minute,
  limited to 100,000 at night.
- **Primary provider quota needed:** if promised limits may use at most 80% of the provider quota,
  804,000 ÷ 0.8 ≈ **1.0M input tokens a minute** in the EU option. Compare with the provider's
  current quota documentation; do not assume it is available.
- **Fallback provider capacity:** tier 1 only (support and search) is 133,750 + 150,000 = 283,750
  at the busiest hour; × 1.2 headroom (assumption) ≈ **340,000 input tokens a minute**.
- **Tokens a month:** 237.5M × 30 ≈ **7.1 billion input** and 25.95M × 30 ≈ **0.78 billion output**.
- **Token cost a day:** all on standard would be 237.5 × 0.5 + 25.95 × 2 = **170.65 CU**; with T3,
  T4, T10, T12 on economy (92M in, 12.1M out): 9.2 + 4.84 = 14.04 CU, plus standard 145.5 × 0.5 +
  13.85 × 2 = 100.45 CU, total **114.49 CU a day**, about **3,435 CU a month**. Support alone is
  26.75 + 8.6 = 35.35 CU a day, as on the earlier pages.
- **Gateway CPU:** 31.8/s × 3 ms ≈ **0.1 vCPU** at burst. Throughput is not the problem; counting,
  sharing, and failing over are.
- **Metering:** 261,500 × 1.5 KB ≈ **392 MB a day**; bodies (NFR-6) at about 1,007 tokens a call ×
  4 B ≈ 4 KB, so about 1.05 GB a day and **32 GB** held over 30 days.

## Hints

??? question "Hint 1: what exactly do you count, and when?"
    The gateway knows the input before the call but the output only after it, and the provider's
    tokenizer, not yours, decides what is billed. Where is the budget checked before the call, what
    is held while the answer streams, and what corrects the counters afterwards?

??? question "Hint 2: is the second provider a replica?"
    Send the support assistant's golden set through the second provider with the same prompt. What
    changes? What must be true before customers' questions are answered by it during an outage,
    and how much of its quota do you need for which teams?

??? question "Hint 3: the shape of a good answer"
    A control plane (team and use-case registry, budgets, route catalog with evaluation results, a
    quota ledger) and a stateless data plane (gateway replicas with local counters synchronized
    every few seconds). Each call reserves its maximum cost, settles to provider-reported usage, and
    is metered. Routes are ordered per use case; a circuit breaker per route moves tier-1 traffic to
    an evaluated route at the second EU provider. Exact cache for search; semantic cache off until
    the arithmetic says otherwise.

## Reference solution

### The twelve steps, briefly

| Step | Decision |
|---|---|
| 1 Problem | Share two EU providers among 12 teams with budgets, fallback, and showback, without slowing anyone down |
| 2 Requirements | FR-1 to FR-6; NFR-3 (budget accuracy) and NFR-5 (EU fallback) shape the design most |
| 3 Estimate | 31.8 calls/s at burst; 536,000 input tokens a minute; 804,000 promised; 1.0M primary and 340,000 fallback quota needed; 114.49 CU a day |
| 4 Boundaries | Platform team: gateway, registry, ledger, catalog; teams: use cases, prompts, evaluation sets; FinOps: budget policy; security: residency and data terms |
| 5 Contracts | One internal API (chat, embeddings, budgets); use-case registration; route catalog entries; metering events |
| 6 Data | Registry and catalog in Git; counters in a replicated in-memory store; metering in the EU log store |
| 7 Style | Control plane and data plane; the gateway as policy enforcement point |
| 8 Deployment | EU region, gateway 3 replicas across zones, private endpoints to both providers |
| 9 Security | Workload identity per team; provider credentials only in the gateway; egress only from its namespace |
| 10 Resilience | Breakers per route, one retry layer, tier-based fallback, degraded modes per use case |
| 11 Operations | GenAI-convention traces, budget dashboards, reconciliation with provider reports, route canaries |
| 12 Decisions | Alternatives table; about 4,750 CU a month of platform plus 3,435 CU of tokens |

### Containers

**Figure 1 — Container diagram for the multi-model AI gateway.** The control plane decides limits,
budgets, and routes; the data plane enforces them on every call.

```mermaid
flowchart TB
    subgraph TEAMS["Twelve teams' applications"]
        T1["Support assistants"] ~~~ T3["Search rewrite"] ~~~ TX["Ten other teams"]
    end
    subgraph DP["Data plane"]
        GW["AI gateway x3<br/>authn, limits, reserve, route, stream, meter"]
        CNT[("Counter store<br/>tokens and CU per team")]
        XC[("Exact cache<br/>search only")]
    end
    subgraph CP["Control plane"]
        REG["Team and use-case registry<br/>limits, budgets, tiers"]
        LED["Quota ledger<br/>promised vs provider quota"]
        CAT[("Route catalog<br/>versions, prompt variants, eval results")]
    end
    P1["Primary provider<br/>EU processing"]
    P2["Fallback provider<br/>EU processing"]
    MET[("Metering and traces<br/>EU, 13 months metrics")]
    TEAMS --> GW
    GW --> CNT
    GW --> XC
    REG --> GW
    CAT --> GW
    REG --> LED
    GW --> P1
    GW --> P2
    GW --> MET
```

How to read it: teams talk only to the gateway with their workload identity. The registry and
catalog push a snapshot to every replica; the ledger refuses a new limit that would promise more
than 80% of a provider's quota. Only the gateway holds provider credentials and has egress to the
providers' private endpoints.

### Onboarding a team

A team registers each use case in Git: owner, purpose, data handled, latency class (interactive or
batch), criticality tier (1 to 3), model tier, expected calls and tokens, hard-limit behaviour, and
the evaluation set it owns. Review by the platform team (limits against the ledger), FinOps (budget),
and security (data terms, residency). Approval creates the workload identity binding, the limits,
the budget, and the use case's route list (primary route only until a fallback passes evaluation).

### Quotas: limits and the ledger

| Team limit (input tokens a minute) | Busiest-hour use | Limit (1.5×) |
|---|---|---|
| Support (knowledge 100,000 and agent 100,000) | 133,750 | 200,000 |
| Search | 150,000 | 225,000 |
| Engineering | 93,750 | 141,000 |
| Workplace | 78,750 | 118,000 |
| Six smaller interactive teams | 80,000 | 120,000 |
| **Daytime total** | **536,250** | **804,000** |

- **Token buckets** per team and per use case, in tokens and requests per minute, as in the
  [rate limiter exercise](rate-limiter.md); a refused call gets **429** with `Retry-After`
  (RFC 6585) and a reason (`rate`, `budget`), so clients back off instead of retrying blindly.
- **Output reservation:** the bucket is charged input tokens plus the use case's output cap at
  admission, and refunded the unused part afterwards, so long answers cannot overrun a limit.
- **Oversubscription is a choice.** Teams rarely peak together, so the ledger may allow promises up
  to 1.25× the quota if, on overload, the gateway sheds by tier (3 first, 1 last), as SRE practice
  for overload describes. AtlasMart starts without oversubscription and measures.

### Monthly budgets

Budgets are set per team as tokens per model tier and enforced as CU, so a team that moves work to
the standard tier uses its budget five times faster for input.

| Team | Forecast a month | Budget (1.25×) | Hard-limit behaviour |
|---|---|---|---|
| Support | 1,605M in, 129M out = 1,060.5 CU | 1,325.6 CU | Never blocked: page owner and FinOps |
| Search | 1,800M in, 300M out = 300 CU | 375 CU | Never blocked: page owner and FinOps |
| Engineering | 1,125M in, 112.5M out = 787.5 CU | 984.4 CU | Downgrade to economy route, then block |
| Data and analytics | 240M in, 18M out = 156 CU | 195 CU | Block until next month or approved increase |

**Figure 2 — A team budget through the month.**

```mermaid
stateDiagram-v2
    [*] --> Normal: month starts, counters reset
    Normal --> Warned: 80 percent used or forecast above 100
    Warned --> Normal: increase approved
    Warned --> Exceeded: 100 percent used
    Exceeded --> Normal: increase approved
    Exceeded --> Degraded: use case behaviour downgrade
    Exceeded --> Blocked: use case behaviour block
    Exceeded --> Paged: tier 1, never blocked
    Degraded --> [*]: month ends
    Blocked --> [*]: month ends
    Paged --> [*]: month ends
```

How to read it: the soft limit warns early enough to act (the forecast uses the last 7 days'
rate); what happens at 100% is a property of the **use case**, not the team, so one team can block
its experiments and keep its customer-facing work running.

- **Reserve and settle.** Before a call: reserve (counted input + output cap) × route rates. After:
  settle to the provider-reported `usage`; if a stream is cut without a usage event, settle to the
  reservation and correct at reconciliation.
- **Counters.** Each replica keeps local counters and pushes deltas to the counter store every 2 s
  (assumption). Worst-case overshoot is about 2 s of a team's limit: search at 225,000 a minute is
  7,500 tokens, against a monthly budget of 2,250M input tokens. Hard limits are applied within
  one synchronization, well inside NFR-3's 60 s.
- **Reconciliation.** Daily, compare metered tokens per route with the providers' usage reports;
  more than 1% apart (NFR-3) means a counting bug or an unmetered path, investigated as an incident.
- **Month boundary.** Budgets reset at 00:00 UTC on the first; reservations straddling it settle
  in the month they were made.

### Routing and the EU fallback provider

Each use case has an ordered route list. A route is provider, exact model version, EU processing
option, and **prompt variant**: the same prompt rarely transfers unchanged between providers. A
circuit breaker per route opens at 25% failures over 30 s with at least 20 calls, or p90 time to
first chunk above a per-use-case threshold (search 1 s, others 5 s; assumptions). The gateway is the
only retry layer (one retry, then fallback), within a retry budget of 10% of calls.

**Figure 3 — The primary provider fails during the busiest hour.** Tier 1 moves; tier 3 waits.

```mermaid
sequenceDiagram
    participant S as Support assistant
    participant E as Coding assistant
    participant G as AI gateway
    participant P1 as Primary provider EU
    participant P2 as Fallback provider EU
    S->>G: chat, tier 1, use case support_rag
    G->>P1: request
    P1--xG: 503 after retry
    Note over G: breaker P1-standard opens
    G->>P2: same request, prompt variant support_rag-p2-v4
    P2-->>G: streamed answer with citations
    G-->>S: answer, fallback true
    E->>G: chat, tier 3, use case coding
    G-->>E: 503 no approved route available, retry after 60 s
    Note over G,P2: fallback quota reserved for tier 1 at 340,000 tokens a minute
```

How to read it: the support assistant gets an answer from a different model, flagged as a fallback
so the agent's screen can say so; the coding assistant is told to wait rather than consuming the
fallback quota tier 1 needs. If the fallback breaker also opens, the support knowledge assistant
shows permitted search results without a generated answer, its degraded mode from the topic page.

### The evaluation gate for a fallback route

A route at the second provider becomes approved for a use case only when it passes the same gate as
a new model version. For the support assistants that is **golden set v3**: 300 support questions
with expected sources and 100 agent task scenarios; no metric may drop more than 2 points against
the current primary, and none of the 25 must-pass safety cases may fail. Search uses its own set
(assumption: 1,000 labelled ambiguous queries, recall of the right product in the top 10 within 1
point). A run is cheap: 300 × (2,650 in, 250 out) plus 100 × 3 × (3,000 in, 200 out) = 1.695M
input and 0.135M output tokens, about 0.85 + 0.27 = **1.12 CU**. The gate re-runs monthly and on
any provider change notice, because a fallback nobody has tested for months is a guess. Methods:
[AI evaluation](../ai-security-and-governance/ai-evaluation.md); [Lab 25](../labs/lab-25-versioned-evaluation-dataset.md).

### Caching: exact yes, semantic not yet

| Option | Saving a day | Cost a day | Risk | Decision |
|---|---|---|---|---|
| Exact cache for search rewrites, key = normalized query + prompt variant + model version, TTL 24 h; queries matching personal-data patterns never cached | 40% hit (assumption) × 10.0 CU = **4.0 CU**; 60,000 input tokens a minute off the quota; 0.6 s → about 5 ms for hits | 0.5 vCPU in the existing cache cluster ≈ 12 CU | Low: the same query gets the same rewrite | **Yes**, for latency and quota, not CU |
| Semantic cache for the support knowledge assistant, scoped by access label and index version | h × 18.25 CU (its whole daily token cost) | Vector index 1 vCPU ≈ 24 CU; embedding 10,000 × 50 tokens ≈ 0.01 CU | Wrong answer to a near-duplicate question; stale after a policy edit; cross-label leak | **No**: even h = 100% saves less than it costs |
| Semantic cache for the HR and IT FAQ bot | h × 0.8 CU | As above | As above | **No** |

Break-even for a semantic cache at these rates: a use case must spend at least 24 ÷ h CU a day on
tokens, so 120 CU a day at a 20% hit rate, about 6.6 times the support knowledge assistant. Real
prices and volumes change this ratio, so the rule, not the verdict, is the answer: recompute when a
team proposes it, and never share a semantic cache across teams, use cases, or access labels.
Shared caches can also leak through response timing (Song and colleagues, 2024).

### Observability and showback

- **Traces and metrics** follow the OpenTelemetry GenAI conventions (Development status when
  checked): spans carry `gen_ai.provider.name`, `gen_ai.request.model`, `gen_ai.response.model`,
  `gen_ai.usage.input_tokens`, and `gen_ai.usage.output_tokens`, plus AtlasMart attributes for team,
  use case, route, fallback, cache result, and CU. Prompt and response bodies are kept 30 days with
  customer fields masked; metrics 13 months, so year-on-year budgets can be planned
  ([AI observability](../ai-security-and-governance/ai-observability.md)).
- **Dashboards per team:** spend against budget, forecast, 429s by reason, fallback share, cache
  hits. **Alerts:** a breaker open more than 5 minutes; fallback share above 20%; spend rate above
  5× a team's 7-day baseline; reconciliation gap above 1%.
- **Showback:** model tokens by team at the route's rates; the gateway platform split half by calls
  and half by tokens (assumption), so search's many small calls and support's large prompts both
  pay a fair share.

### Cost

| Line | Arithmetic | CU a month |
|---|---|---|
| Gateway, 3 × 1 vCPU | 3 × 730 | 2,190 |
| Counter store, 3 × 0.5 vCPU | 1.5 × 730 | 1,095 |
| Registry, ledger, catalog, budget API, 2 × 0.25 vCPU | 0.5 × 730 | 365 |
| Metering and trace pipeline share, 1 vCPU | 1 × 730 | 730 |
| Exact cache share, 0.5 vCPU | 0.5 × 730 | 365 |
| Fallback evaluation runs, 4 a month (assumption) | 4 × 1.12 | 4.5 |
| **Platform total** | | **≈ 4,750** |
| Model tokens, shown back to teams | 114.49 × 30 | ≈ 3,435 |

The platform is 79% of NFR-8. Routing four high-volume use cases to the economy tier saves
(170.65 − 114.49) × 30 ≈ **1,685 CU a month**, more than the whole counter store and registry. The
rates are not calibrated against each other; recompute with real prices using the
[FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md) method.

## Alternatives and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Central gateway with budgets (reference) | Many teams, shared provider quotas, finance wants showback | One team, one application |
| Shared client library calling providers directly | Few teams, one language, latency-critical calls | Credentials in every app; budgets and fallback still need a central service |
| API management product with AI features | The organization already runs it and it counts provider-reported tokens and supports budgets | It counts requests only or cannot keep fallback routes in the EU |
| Budgets as hard stops for everyone | Experiments and internal tools | Customer-facing use cases: a budget error becomes an outage |
| Second EU deployment of the same models (today) | Same prompts and evaluation results apply | A provider-wide outage or exit is the risk to cover |
| Second provider as fallback (reference) | Provider concentration matters for tier 1 | No one maintains its prompt variants and evaluations |
| Learned router choosing the tier per request ([RouteLLM](https://arxiv.org/abs/2406.18665)-style) | High volume and outcome or preference data to train on | Rules by use case already capture most of the saving |
| Oversubscribed quota with tier shedding | Teams peak at different times, measured | Tiers are not defined or shedding is untested |
| Semantic cache | Very high-volume, repetitive, permission-free questions and a hit rate measured above break-even | Answers depend on the user, access labels, or fresh data |
| Self-hosted open-weight model as a third route | Volume and skills justify it ([GPU inference cluster](gpu-inference-cluster.md)) | Volume is AtlasMart's today |

## Failure modes and how the design handles them

- **Noisy neighbour.** A data team's backfill eats the provider quota. Detect: the ledger and
  per-team 429s. Prevent: per-team token buckets summing below 80% of quota; batch limits at night.
- **Budget runs out on the 20th for support.** Prevent: tier 1 is never blocked; the soft limit
  and forecast warn days ahead; the owner and FinOps approve an increase (FR-3).
- **Counters drift from the invoice.** Different tokenizers or an unmetered stream path. Detect:
  daily reconciliation above 1%. Prevent: settle to provider-reported usage; meter at the gateway
  only.
- **Fallback breaks residency.** The second provider's default processing option is global.
  Prevent: the catalog accepts only routes recorded with an EU processing option; a policy check in
  CI rejects others (NFR-5).
- **Fallback answers worse.** Detect: golden set v3 on every candidate and monthly; online review of
  1% of answers by supervisors flags fallback answers separately. Prevent: no evaluation, no route.
- **Fallback quota exhausted.** Tier 2 and 3 traffic follows tier 1 onto the second provider.
  Prevent: fallback capacity reserved for tier 1; others get 503 with `Retry-After`.
- **Retry storm.** Applications and SDKs retry on top of the gateway. Prevent: the gateway is the
  only retry layer; clients honour `Retry-After` (OWASP LLM06 Unbounded Consumption).
- **Cross-team cache hit.** Prevent: cache keys include team, use case, prompt variant, and model
  version; semantic caching off; any future semantic cache checks the stored scope on read (NFR-7).
- **Gateway outage.** Prevent: three replicas across zones, simple stages, the policy snapshot kept
  if the control plane is down; no bypass except a documented break-glass path for tier 1.
- **Budget evasion.** A team registers a second use case to get a new budget. Prevent: budgets are
  per team identity, not per use case; FinOps reviews registrations.

## Evaluation rubric

| Area | Weak answer | Strong answer |
|---|---|---|
| Estimation | Requests per second only | Busiest-hour tokens a minute per team (536,000 in total), promised limits (804,000), primary and fallback quotas needed, CU a day |
| Quotas | One rate limit per team | Token buckets with output reservation, a quota ledger, a stated oversubscription policy |
| Budgets | A monthly counter | Reserve and settle, provider-reported usage, synchronized counters with a bounded overshoot, reconciliation, per-use-case hard-limit behaviour |
| Fallback | "Retry on the other provider" | Prompt variants per route, breakers, tier-based capacity, golden set v3 gate, EU-only routes |
| Caching | "Add a semantic cache to save money" | Exact cache where safe, semantic cache rejected or justified with break-even arithmetic and scope isolation |
| Operations | Logs | GenAI-convention traces, budget dashboards, reconciliation alerts, retention per NFR-6 |
| Cost | Ignored | Platform CU, token CU per team, the saving from tiering, showback split |

## Extensions

1. **A customer-facing assistant.** Marketing wants a shopping assistant for 400,000 daily users.
   Recompute tokens a minute if 5% of users ask 3 questions, and decide whether it can share the
   gateway's provider quota with the support assistants.
2. **Per-user limits inside a team.** Engineering wants each engineer capped at 2M tokens a day.
   Where does that limit live, and what identity must the coding assistant pass?
3. **Self-hosting as a route.** Add an open-weight model in the EU region at 40 CU per GPU-hour
   (Phase 7C assumption). What must its route entry, evaluation, and capacity look like?
4. **Chargeback instead of showback.** Finance wants invoices per team. What changes in accuracy,
   reconciliation, and disputes?
5. **Second region.** Which control-plane state (registry, ledger, counters, catalog) must replicate
   for the gateway to run in a second EU region?

## Related topics

- [The architecture design method](design-method.md) — the twelve steps used above;
  [Rate limiter exercise](rate-limiter.md) — token buckets and distributed counters.
- [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md) — the
  original model gateway, cascades, fallback, and version pinning;
  [AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md) — the
  gateway as one platform component.
- [Case study 18: multi-model AI gateway](../end-to-end-case-studies/cs-18-multi-model-ai-gateway.md)
  — an insurer's version with data-class routing across three providers;
  [Enterprise RAG exercise](enterprise-rag.md) — the workplace assistant that becomes team T2.
- [AI evaluation](../ai-security-and-governance/ai-evaluation.md) and
  [Lab 25](../labs/lab-25-versioned-evaluation-dataset.md) — the gate for fallback routes;
  [AI observability](../ai-security-and-governance/ai-observability.md) — traces and retention.
- [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md) —
  showback and chargeback; [GPU inference cluster exercise](gpu-inference-cluster.md) — the
  self-hosting alternative.

## References

| Source | Type | Checked |
|---|---|---|
| OpenTelemetry, [GenAI semantic conventions: client inference](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/client-inference.md) | Specification, Development status (provider, model, and usage attributes) | 2026-12-05 |
| OWASP Gen AI Security Project, [Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/) | Industry guidance (LLM02 Sensitive Information Disclosure, LLM06 Unbounded Consumption) | 2026-12-05 |
| IETF, [RFC 6585: Additional HTTP Status Codes](https://www.rfc-editor.org/rfc/rfc6585.html) | Standard (429 Too Many Requests and `Retry-After`) | 2026-12-05 |
| Google, [Site Reliability Engineering: Handling Overload](https://sre.google/sre-book/handling-overload/) | Book chapter (per-customer limits, criticality, client-side throttling) | 2026-12-05 |
| S. Regmi and C. P. Pun, [GPT Semantic Cache: Reducing LLM Costs and Latency via Semantic Embedding Caching](https://arxiv.org/abs/2411.05276) (2024) | Research paper (semantic caching of query embeddings) | 2026-12-05 |
| L. Song et al., [The Early Bird Catches the Leak: Unveiling Timing Side Channels in LLM Serving Systems](https://arxiv.org/abs/2409.20002) (2024) | Research paper (timing leaks from shared caches) | 2026-12-05 |
| I. Ong et al., [RouteLLM: Learning to Route LLMs with Preference Data](https://arxiv.org/abs/2406.18665) (2024) | Research paper (routing between models by query) | 2026-12-05 |
| C. Huyen, *AI Engineering* (O'Reilly, 2025) | Book (model gateways, routers, and caches in an AI application architecture) | 2026-12-05 |

## Review notes

- Full exercise for the D29-T05 "AI gateway" inventory item; H2s follow the
  [MCP server platform exercise](mcp-server-platform.md). Three Mermaid figures (containers, budget
  states, fallback sequence); check Figure 1 (stacked subgraphs) at phone width. Different in
  emphasis from case study 18: here capacity, quota, budget, fallback-capacity, and cache
  arithmetic for one retailer's internal platform; there data-class routing across three providers.
- Reused facts: C-4; 53.5M input and 4.3M output tokens a day for the two assistants, 35.35 CU a
  day; the support knowledge assistant's 100,000 input tokens a minute quota and degraded mode; the
  small and large model rates; 7,000 employee questions at 4,500 and 350 tokens (enterprise RAG
  exercise); 400,000 DAU × 5 searches; 300 engineers; Phase 7C golden set v3 and gate, 1% online
  review, 30-day bodies and 13-month metrics, 40 CU per GPU-hour, 12 teams with monthly budgets and
  an EU fallback provider.
- New exercise assumptions: four platform engineers; teams T3-T12 volumes and tiers; 10% of
  searches rewritten; batch window 01:00-05:00; E1-E8; NFR targets; 1.5× limits and 1.25× budgets;
  80% ledger ceiling; 1.2× fallback headroom; breaker thresholds; 2 s counter sync; 40% search cache
  hit rate; the search evaluation set; 4 evaluation runs a month; showback split. Reviewer: recheck
  261,500 calls, 237.5M and 25.95M tokens, 10.6 and 31.8 calls/s, 15 + 34 in flight, 536,250 and
  60,375 tokens a minute, 804,000, 1.0M, 283,750 and 340,000, 170.65 and 114.49 CU a day, 3,435 and
  1,685 CU a month, the budget table, 7,500 tokens overshoot, 1.12 CU per evaluation run, 24 CU a day
  semantic cache floor and 120 CU break-even, 392 MB and 32 GB, and 4,750 CU (79%).
- No provider or product is named. Links to batch 7C pages (D24-T04, D25-T01, D25-T02, Lab 25, case
  study 18, the GPU inference cluster exercise) assume the batch paths.
