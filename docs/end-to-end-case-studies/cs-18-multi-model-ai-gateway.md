---
title: "Case study 18: Multi-model AI gateway with routing, fallback, quotas, and cost controls"
description: "Veridane Insurance puts every model call from 14 teams behind one gateway that routes by data class, use case, cost tier, and health, enforces team budgets, redacts, caches safely, and audits."
domain: "End-to-end case studies"
level: "Advanced"
status: Draft
estimated_time: "90-120 minutes"
last_verified: 2026-12-05
coverage_ids:
  - D24-T04
  - D21-T02
  - D17-T01
  - D25-T03
prerequisites:
  - LLM architecture decisions
  - AI platform and LLMOps
  - Cloud cost models and FinOps
  - Resilience mechanics
tags:
  - case-study
  - ai-gateway
  - model-routing
  - cost-controls
  - data-classification
---

# Case study 18: Multi-model AI gateway with routing, fallback, quotas, and cost controls

> An insurer's teams adopted language models faster than anyone could govern them: three providers,
> keys pasted into configuration files, one notebook that spent a month's budget over a weekend, and
> nobody able to say which applications sent injury details to which provider. The fix is not a
> faster proxy. It is one place where every model call is identified, classified, routed to a model
> that is allowed to see that data, counted against a budget, and recorded, without pretending that
> two different models are interchangeable.

!!! abstract "Case facts"
    **Level:** Advanced (Level 3 throughout) · **Time:** 90-120 minutes · **Status:** Draft ·
    **Last verified:** 2026-12-05

The case follows the [design method](../system-design-exercises/design-method.md) and applies
[LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md) (the model
gateway, routing, cascades, fallback, version pinning),
[AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md),
[Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md),
[Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md),
and [Data security and privacy](../security-architecture/data-security-and-privacy.md). No provider
or model is named: "Provider A", "B", and "C" stand for hosted LLM APIs with the properties stated.
Every number is a labelled **Veridane assumption** or arithmetic from one; token rates and cost
units (CU) are illustrative, not prices.

## Business context and outcome

Veridane Insurance (fictional, `veridane.example`) sells motor, home, and travel insurance in four
EU countries. Policyholder data, including injury details in bodily-injury claims, must stay in the
EU under agreed terms. Fourteen teams use language models: claims summaries, extraction from broker
submissions, contact-centre call summaries and email drafts, fraud triage notes for the special
investigations unit (SIU), a staff knowledge assistant, and a coding assistant. A spring review
found three providers called directly through their SDKs; provider keys in 11 repositories (one in
a public fork); a notebook that spent 40% of a month's model budget over one weekend; a four-hour
provider outage that stopped claims summaries; and no record of where health data had been sent.

Outcomes agreed with the Chief Information Officer (CIO), the Chief Information Security Officer
(CISO), the Data Protection Officer (DPO), and the Chief Financial Officer:

- **O-1:** every model call goes through one gateway; no application holds a provider credential.
- **O-2:** a request can only reach a model deployment approved for its data class.
- **O-3:** each team has a monthly budget it can see in near real time, with agreed behaviour at
  the soft and hard limits; no single team can starve another or the shared provider quota.
- **O-4:** a provider outage degrades only to alternatives that were **evaluated** for that use case.
- **O-5:** for any call Veridane can show who asked, for which use case, which route answered, what
  was masked, and what it cost.

## Stakeholders and users

| Stakeholder | What they need | Role in decisions |
|---|---|---|
| Application teams (14, about 23 applications) | One simple API, streaming, predictable latency, visible budgets | Users of the gateway; own their evaluation sets |
| Claims and underwriting leadership | Claims summaries and extraction keep working during outages | Decide criticality and acceptable degraded modes |
| DPO and privacy team | Special-category data only to approved deployments, minimization, records of processing | **Veto** on routes for C2 and C3 data |
| CISO and security operations | No keys outside the gateway, audit, detection of misuse | **Veto on go-live** |
| FinOps lead and finance | Showback per team, forecasts, no surprise bills | Own budget policy |
| Model risk management | Every route used for a decision-support use case is evaluated and versioned | Approve fallback routes |
| AI platform team (6 engineers, assumption) | A gateway small enough to run on call | Build and operate |
| CIO | One governed path to models | **Decision maker for architecture** |

## Functional requirements

1. **FR-1** One internal API for generation and embeddings; streaming, structured output, and tool
   calls normalized across providers.
2. **FR-2** Every call names an application, a registered **use case**, and a pseudonymous user;
   the gateway resolves the data class, model tier, and approved routes.
3. **FR-3** Routing by data class, use case, cost tier, latency class, region, and route health.
4. **FR-4** Fallback to the next approved route on provider errors, timeouts, or an open circuit
   breaker, only before any output has reached the caller.
5. **FR-5** Quotas per team and application: requests and tokens per minute, and monthly budgets in
   cost units with soft and hard limits whose behaviour is configured per use case.
6. **FR-6** Masking of configured personal-data patterns before a request leaves Veridane, with
   per-use-case rules (mask, block, or allow by contract).
7. **FR-7** Opt-in exact caching and, for approved low-sensitivity use cases, semantic caching.
8. **FR-8** An audit record for every call, including refused, cached, and failed ones.
9. **FR-9** A model catalog of approved routes, and showback per team and use case.

## Non-functional requirements (measurable targets)

| ID | Attribute | Target | How measured |
|---|---|---|---|
| NFR-1 | Data-class correctness | **0** requests sent to a route not approved for their (detected or declared) class | Route decision log vs catalog, daily; canary requests carrying fake C3 markers every 10 minutes |
| NFR-2 | Credential containment | **0** provider credentials outside the gateway's secret store | Repository secret scanning; provider-side key inventory monthly |
| NFR-3 | Added latency | Gateway p95 ≤ 25 ms before the first upstream byte (≤ 60 ms with masking of long inputs); ≤ 5 ms per streamed chunk | Spans per stage |
| NFR-4 | Availability | Gateway 99.95% monthly; claims summaries 99.9% including fallback | Synthetic calls per use case every minute |
| NFR-5 | Budget enforcement | Hard limit enforced within 60 s of being crossed; overshoot ≤ 0.1% of the team budget | Counter reconciliation against provider usage reports |
| NFR-6 | Failover | Traffic leaves a failed route within 30 s of breaker opening | Drill and incident timelines |
| NFR-7 | Cache isolation | **0** cache hits served across scope (team, application, access scope, data class) | Canary scopes with unique questions; scope check on every hit |
| NFR-8 | Audit | 100% of calls recorded in ≤ 60 s; kept 2 years in the EU (records policy, assumption) | Call count vs audit count, hourly |

NFR-1, NFR-2, and NFR-7 are zero targets and are therefore tested continuously, not sampled.

## Workload assumptions and capacity estimates

| Use case (team) | Calls a day | Input tokens per call | Output tokens per call | Input a day | Output a day |
|---|---|---|---|---|---|
| Claims summary (claims) | 18,000 | 3,000 | 400 | 54.0M | 7.2M |
| Submission extraction (underwriting) | 6,000 | 8,000 | 600 | 48.0M | 3.6M |
| Call summary (contact centre) | 25,000 | 2,500 | 300 | 62.5M | 7.5M |
| Email draft (contact centre) | 12,000 | 2,000 | 400 | 24.0M | 4.8M |
| Fraud triage note (SIU) | 2,000 | 6,000 | 500 | 12.0M | 1.0M |
| Knowledge assistant (workplace) | 8,000 | 4,000 | 350 | 32.0M | 2.8M |
| Coding assistant (engineering) | 20,000 | 3,000 | 300 | 60.0M | 6.0M |
| Other teams (HR and IT FAQ, marketing, actuarial experiments) | 9,000 | 2,000 | 400 | 18.0M | 3.6M |
| **Total** | **100,000** | | | **310.5M** | **36.5M** |

Further Veridane assumptions: embeddings 40M tokens a day (V-1); 22 working days a month, weekend
traffic absorbed by headroom (V-2); busiest hour 15% of a day's calls and a 3× burst inside it
(V-3); mean call time 6 s (V-4); audit record 2 KB (V-5); data classes C0 public, C1 internal, C2
customer personal data, C3 special-category data such as health details (V-6), with 70% of calls
C2 or C3.

- **Rate and concurrency:** 15% × 100,000 = 15,000 in the busiest hour ÷ 3,600 ≈ **4.2 calls/s**;
  burst 3× ≈ **12.5 calls/s**; Little's law gives 12.5 × 6 s ≈ **75 calls in flight**, mostly streams.
- **Token rate at the busiest hour:** 310.5M × 0.15 ÷ 60 ≈ **776,000 input** and 36.5M × 0.15 ÷ 60
  ≈ **91,000 output tokens a minute**, to compare with each provider's current quota documentation
  (no quota is assumed here).
- **Masking work:** 70% × 12.5 ≈ 8.8 calls/s to scan, × 3,105 average input tokens ≈ 27,000
  tokens/s. At 20 ms of CPU per 1,000 tokens for the entity detector (assumption; measure) that is
  about **0.55 vCPU** at burst.
- **Audit volume:** 100,000 × 2 KB = 200 MB a day; × 22 = 4.4 GB a month; about **106 GB** over
  the 2-year retention.

## Constraints and assumptions

- **C-1** Policyholder data stays in the EU: C2 and C3 requests may only reach deployments whose
  **processing** (not just endpoint) is in the EU under terms the DPO approved.
- **C-2** Provider A: EU processing, approved for C0-C3 (C3 under a contract addendum, assumption).
  Provider B: EU processing, approved for C0-C2. Provider C: global processing, approved for C0-C1
  only (coding assistant and marketing).
- **C-3** Decision-support use cases (claims, underwriting, SIU) need model risk approval for every
  route, fallbacks included.
- **C-4** Twelve months to full adoption; existing direct integrations migrate team by team.
- **C-5** The workforce identity provider issues workload identities to every cluster workload.

## Architecture options considered

| Option | Summary | Strengths | Weaknesses |
|---|---|---|---|
| A. Direct provider SDKs with a shared client library | Each application calls providers through a Veridane library that adds logging, masking, and retries | No extra network hop; provider features available at once; no central bottleneck | Credentials in every application; budgets need a central counter anyway; four languages to support; enforcement is voluntary |
| B. A general API gateway in front of the providers | Existing API gateway product proxies provider endpoints with API keys per team | Familiar to operations; rate limits per consumer | Counts requests, not tokens; no data-class routing or masking; no normalization, so no cross-provider fallback |
| C. A model-aware AI gateway with a policy and catalog plane (**chosen**) | Thin data plane (normalize, classify, mask, route, meter, stream) plus a control plane (catalog, policies, budgets, evaluations) | One enforcement point for O-1 to O-5; providers become replaceable routes; one audit format | On the critical path of every AI feature; must be run as a product; normalization hides some provider features |

## Chosen architecture and rationale

Option C. The rule in one sentence: **the application says what it is doing and for whom; the
gateway decides where that may go, how much it may cost, and records it.**

**Figure 1 — System context (C4 level 1).** Fourteen teams' applications reach three providers only
through the gateway.

```mermaid
flowchart TB
    APPS["Veridane applications<br/>14 teams, about 23 apps"]
    GW["AI gateway<br/>ai-gateway.veridane.example"]
    IDP["Workforce identity provider<br/>workload identities"]
    FIN["FinOps and finance<br/>budgets, showback"]
    SOC["Security operations<br/>audit, detection"]
    PA["Provider A<br/>EU processing, C0-C3"]
    PB["Provider B<br/>EU processing, C0-C2"]
    PC["Provider C<br/>global, C0-C1 only"]
    APPS -->|"internal API, workload identity"| GW
    GW --> IDP
    FIN -->|"budgets"| GW
    SOC -->|"queries"| GW
    GW -->|"private endpoint"| PA
    GW -->|"private endpoint"| PB
    GW -->|"egress proxy"| PC
```

How to read it: only the gateway has egress to providers. Provider C is reachable only for C0 and
C1 traffic, enforced by routing and by egress, so a routing bug alone cannot send it customer data.

**Figure 2 — Containers (C4 level 2).** A thin data plane on every request; a control plane that
changes what the data plane enforces.

```mermaid
flowchart TB
    subgraph DP["Data plane, per request"]
        API["Gateway API<br/>authn, normalize, stream"]
        CLS["Classifier and masker<br/>patterns plus entity detector"]
        RTR["Router<br/>policy, health, breakers"]
        AD["Provider adapters<br/>A, B, C, embeddings"]
    end
    subgraph SHARED["Shared state"]
        CNT[("Budget and rate counters<br/>replicated in-memory store")]
        CCH[("Caches<br/>exact and semantic, scoped")]
    end
    subgraph CP["Control plane"]
        CAT[("Model catalog<br/>routes, versions, eval results")]
        POL["Policy service<br/>use cases, classes, budgets"]
        EVR["Evaluation runner<br/>golden sets and canaries"]
        MET[("Metering and audit store<br/>EU, 2 years")]
    end
    DP ~~~ SHARED
    SHARED ~~~ CP
    API --> CLS --> RTR --> AD
    API --> CNT
    API --> CCH
    POL --> RTR
    CAT --> RTR
    EVR --> CAT
    API --> MET
```

How to read it: the data-plane stages run in one process per replica (the entity detector is a
separate CPU pool); the control plane is off the request path, pushing a policy snapshot to every
replica on change and every 10 seconds (assumption).

### Request normalization

Applications send one internal format (messages, optional tools and output schema,
`max_output_tokens`, a stream flag, and metadata); adapters translate it per provider and map
responses back to content, a normalized finish reason, tool calls, and **provider-reported usage**.
Four differences matter more than syntax:

- **Tokens are not portable:** tokenizers count the same text differently, so budgets are kept in
  cost units from each provider's own counts, and token limits are set per route.
- **Prompts are not portable:** the catalog stores a **prompt variant per route**; falling back
  means switching variant too.
- **Features differ:** a request using structured output or tool calling that only one route
  supports is marked `fallback: none` automatically.
- **Streams differ:** adapters convert each provider's server-sent events into one internal event
  stream (text delta, tool-call delta, usage, finish).

### Routing policy

**Figure 3 — How the router chooses a route.** Each step can only narrow the set; health is
checked last.

```mermaid
flowchart TB
    IN["Request with use case<br/>and declared class"] --> DC{"Detected class higher<br/>than declared?"}
    DC -->|"yes"| UP["Raise class, never lower it"]
    DC -->|"no"| UC["Use case routes<br/>primary then approved fallbacks"]
    UP --> UC
    UC --> CL["Keep routes approved<br/>for the data class and region"]
    CL --> BU{"Team over its soft limit<br/>and use case allows downgrade?"}
    BU -->|"yes"| EC["Prefer the approved<br/>economy-tier route"]
    BU -->|"no"| LT["Order by latency class<br/>interactive or batch"]
    EC --> LT
    LT --> HE{"First route with<br/>breaker closed?"}
    HE -->|"found"| GO["Call it with its<br/>prompt variant"]
    HE -->|"none"| DG["Degraded mode of the use case<br/>queue, search-only, or refuse"]
```

How to read it: the data class and the use case's approved list decide **which** routes are legal;
cost tier and latency decide the **order**; health decides **which one now**. A classification
error can only make the route set smaller, never larger. Routes per use case at go-live:

| Use case | Class | Primary route | Approved fallback | Degraded mode |
|---|---|---|---|---|
| Claims summary | C3 for injury claims, else C2 | A, standard tier | B standard for C2 only | C3: queue, handler sees the raw notes |
| Submission extraction | C2 | A, advanced tier | None (B failed evaluation) | Queue; 4-hour service level |
| Call summary, email draft | C2 | B, economy tier | A economy | Agent writes manually |
| Fraud triage note | C3 | A, advanced tier | None | Queue; SIU works without notes |
| Knowledge assistant | C1 | A, standard tier | B standard | Search results only |
| Coding assistant | C1 | C, standard tier | A standard | Tell the user, no completion |
| HR and IT FAQ | C1 | B, economy tier | A economy | FAQ page link |

### Fallback, circuit breakers, and the evaluation caveat

A **route** is (provider, model version, region, prompt variant). Each route has a circuit breaker:
it opens when more than 25% of calls fail or time out over 30 s with at least 20 calls, or when
time to first chunk exceeds 5 s at p90 (assumptions); after 30 s it lets 5% of traffic through as
probes. The gateway is the **only** retry layer: one retry on the same route for a 429 or 5xx when
no output has been sent, then the next approved route, inside a retry budget of 10% of requests,
so a provider incident does not become a retry storm.

The caveat that shapes everything: **a fallback route is a different model, not a replica.** It
writes differently, may miss fields, and may refuse different things. So a route becomes an
approved fallback only after it passes the use case's own evaluation set at thresholds model risk
agreed (for extraction: field-level accuracy within 2 points of the primary, assumption), with its
own prompt variant, re-run monthly and on every provider notice
([AI evaluation](../ai-security-and-governance/ai-evaluation.md)). Provider B failed the extraction
set, so underwriting queues instead: a slower answer beats a quietly worse one for pricing.

### Quotas and budgets

- **Rate limits** per application and per team, in requests and tokens per minute, as token buckets
  ([rate limiter exercise](../system-design-exercises/rate-limiter.md)); the sum of team limits per
  route stays below 80% of that route's provider quota.
- **Monthly budgets** per team in CU, with per-use-case sub-budgets. Before each call the gateway
  **reserves** the estimated cost (counted input tokens plus `max_output_tokens` at the route's
  rates); after the call it **settles** to the provider-reported usage and releases the rest.
- **Soft limit (80%)** alerts the team and FinOps with a month-end forecast. **Hard limit (100%)**
  behaviour is per use case: `block` (experiments), `downgrade` to an approved economy route (call
  summaries, FAQ), or `allow-and-page` (claims, extraction, SIU are never blocked).
- **Counters:** each replica keeps local counters and pushes deltas to the replicated store every
  2 s (assumption). Worst-case overshoot is about 2 s of a team's maximum token rate across all
  replicas: for a team capped at 500,000 tokens a minute, about 17,000 tokens, far inside NFR-5.

### Caching and its risks

| Cache | Key | Used for | Risks and controls |
|---|---|---|---|
| Exact | Hash of the normalized request, route, prompt variant, parameters, team, application, data class | Re-submitted documents in extraction (about 10%, assumption); repeated embeddings | Stale answer after a template change: the template version is in the key. Personal data at rest: C2 entries encrypted, 24-hour TTL; C3 never cached |
| Semantic | Embedding of the user question, nearest neighbour above a similarity threshold, **within one scope** (team, application, access-scope hash, data class, corpus version) | HR and IT FAQ only (C1, same documents for everyone) | Wrong answer to a similar but different question ("Does home cover include flood?" against "…exclude flood?"); stale after a policy change; cross-scope leak; timing side channels |

Both caches are opt-in per use case, approved by the platform team and the DPO. Semantic caching is off for C2, C3, and any answer that depends on the user's
permissions or the customer. Every entry stores its scope; a hit whose scope differs from the
requester's is a miss and an alert. Response timing can reveal whether a shared cache held a prompt
(Song and colleagues, 2024), another reason scopes never overlap. **Provider-side prompt caching**
(reuse of a repeated prefix's processing) returns fresh output and is allowed.

### Masking before data leaves

The classifier runs pattern detectors (payment card, IBAN, national identifiers, phone numbers,
policy numbers) and an entity detector (names, addresses, medical terms) on C2 and C3 requests.
Per use case, a match is **masked** with a reversible placeholder (`[PERSON_1]`), **blocked**, or
**allowed** because the route's contract covers it (claims summaries to Provider A for C3).
The mapping lives only in the request's memory, never in logs. Masking is defence in depth, not a
guarantee: detectors miss things and context can still identify a person (OWASP LLM02).

**Figure 4 — Deployment.** One EU region, three zones; providers reached over private endpoints
where offered.

```mermaid
flowchart LR
    APPNS["Application namespaces<br/>no egress to providers"] --> ING["Internal load balancer<br/>mTLS, zones a b c"]
    subgraph REGION["EU region, managed Kubernetes, namespace ai-gateway"]
        GWP["Gateway pods x6<br/>2 per zone"]
        RED["Entity detector pool x3"]
        KV["Counter and cache stores<br/>3 replicas"]
        CPL["Policy, catalog, eval runner"]
    end
    ING --> GWP
    GWP --> RED
    GWP --> KV
    CPL --> GWP
    GWP -->|"private endpoint"| PAE["Provider A EU"]
    GWP -->|"private endpoint"| PBE["Provider B EU"]
    GWP -->|"egress proxy, C0-C1 tag"| PCG["Provider C global"]
    GWP --> AUD[("Audit and metering<br/>EU object storage")]
```

How to read it: network policy is the second lock: application namespaces cannot reach providers,
and the egress proxy to Provider C accepts only route decisions signed for C0 or C1.

## Request and data flow walkthrough

The gateway's own p95 budget before the first upstream byte is about 20 ms (authentication 3,
masking 10, counters 3, routing 4), plus 5 ms for an exact-cache lookup or 25 ms for a semantic one
(it needs an embedding call); provider time to first chunk (0.6-2.0 s, measured per route)
dominates.

### Happy path: a streamed claims summary

**Figure 5 — A claims handler opens an injury claim.** C3 data goes only to Provider A, under the
contract; the stream passes through without buffering.

```mermaid
sequenceDiagram
    participant H as Claims app
    participant G as AI gateway
    participant M as Masker
    participant C as Counters
    participant A as Provider A EU
    participant L as Audit store
    H->>G: POST /v1/chat, use case claims_summary, stream true
    G->>G: workload identity ok, use case allowed for app
    G->>M: classify and mask
    M-->>G: class C3 detected, policy numbers masked, health terms allowed by contract
    G->>C: reserve 0.0023 CU for claims team
    C-->>G: within budget, 61% used
    G->>A: request with route prompt variant v7
    A-->>G: first chunk after 0.9 s
    G-->>H: chunks with placeholders restored
    A-->>G: final chunk and usage 2,980 in 395 out
    G-->>H: finish stop
    G->>C: settle 0.0023 CU to actual
    G->>L: route A-std-v7, class C3, masks 2, tokens, cost, latency
```

How to read it: the reservation is `(3,000 × 0.5 + 400 × 2) ÷ 1,000,000 = 0.0023` CU at standard
rates. The gateway holds back at most 64 characters (assumption) so a placeholder split across
chunks is restored; if the handler closes the stream, it cancels the upstream request.

### Failure path: provider outage

**Figure 6 — Provider B starts timing out during the morning peak.** The breaker opens, approved
fallbacks take over, and use cases without one queue.

```mermaid
sequenceDiagram
    participant CC as Contact centre app
    participant G as AI gateway
    participant B as Provider B EU
    participant A as Provider A EU
    participant O as On-call
    CC->>G: call summary, class C2
    G->>B: request, timeout 8 s
    B--xG: timeout
    G->>B: one retry inside retry budget
    B--xG: 503
    Note over G: breaker B-econ opens, 31 percent failures in 30 s
    G->>A: same request, A-econ prompt variant v3
    A-->>G: summary
    G-->>CC: summary with header route A-econ fallback true
    G->>O: alert, B-econ open, fallback share 100 percent
    CC->>G: next call summary, sent straight to A-econ
```

How to read it: the first caller pays one timeout and one retry; later callers go straight to the
fallback, labelled "alternative model, please check" on screen. Provider A must absorb 86.5M tokens
a day of contact-centre input, about 216,000 tokens a minute at the busiest hour, hence team limits
at most 80% of each provider quota. Streams already sending output are not switched mid-answer.

### Failure path: a runaway team budget

**Figure 7 — An actuarial experiment loops.** Per-request caps, rate limits, and the hard limit stop
it at different depths.

```mermaid
sequenceDiagram
    participant N as Experiment notebook
    participant G as AI gateway
    participant C as Counters
    participant F as FinOps and team lead
    N->>G: 120,000-token prompt, advanced tier
    G-->>N: 413, input above the 32,000-token cap for experiments
    N->>G: 30,000-token prompts in a loop, 60 a minute
    G->>C: token bucket for actuarial-exp
    C-->>G: 500,000 tokens a minute exceeded
    G-->>N: 429 with retry-after, about 16 calls a minute admitted
    Note over G,C: spend rate 6x the 7-day baseline
    G->>F: anomaly alert with top caller and use case
    G->>F: soft limit 80 percent, month-end forecast
    G->>C: hard limit reached
    G-->>N: 429 budget exhausted, policy block
```

How to read it: without controls, 60 calls a minute × (30,000 × 2 + 500 × 8) ÷ 1,000,000 = 0.064
CU per call is **3.8 CU a minute, 230 CU an hour**: the 400-CU monthly experiment budget
(assumption) would go in under two hours. The token bucket caps it at about 1 CU a minute, the
anomaly alert fires within the hour, and the hard limit stops it; claims, underwriting, and SIU are
`allow-and-page`, so a budget mistake never stops claims handling.

### Failure path: a cache serves another tenant's answer

A refactor of the semantic cache key drops the access-scope hash. The HR FAQ application serves
both all staff and HR managers; a manager asks about salary-band rules for a department, and an
hour later an employee asks a similar question.

**Figure 8 — A cross-scope hit caught by the read-side check.**

```mermaid
sequenceDiagram
    participant E as Employee via HR FAQ app
    participant G as AI gateway
    participant S as Semantic cache
    participant B as Provider B EU
    participant O as On-call
    E->>G: question similar to a manager's earlier one
    G->>S: nearest neighbour under faulty key
    S-->>G: hit, similarity 0.95, stored scope hr-managers
    G->>G: stored scope differs from requester scope
    Note over G: treated as a miss
    G->>O: alert, cross-scope hit prevented
    G->>B: normal call for the employee scope
    B-->>G: answer from all-staff documents
    G-->>E: answer
    O->>G: disable semantic cache flag for all use cases
    O->>S: purge entries written since the faulty release
```

How to read it: the key decides what is **found**; the stored scope decides what may be
**served**, so the faulty release produced alerts, not a disclosure. Every hit records its origin
scope, so the audit store can list any cross-scope answers; canary scopes run every 10 minutes.

### Failure path: a provider changes model behaviour

Provider A updates the model behind the claims route. The pinned version name is unchanged in the
request, but `gen_ai.response.model` in the response now reports a new snapshot, summaries are 30%
shorter, and the injury section is sometimes missing.

Each route in the catalog has a state: Candidate, Active, **Suspect**, Suspended, or Retiring.
Three detectors move an Active route to Suspect: a change in the reported response model; the
evaluation runner's canaries (20 golden prompts per route every 6 hours, compared with a baseline
on length, required sections, and schema validity); and production signals (schema failures,
finish reason `length`, handler "summary unusable" clicks). A Suspect route keeps serving while
model risk is told; a failed re-evaluation makes it Suspended, which moves traffic to the approved
fallback (B for C2 claims) and queues C3 claims. Pinning reduces surprises but does not remove
them: providers can change filters and serving behaviour without a new version name.

## Data model and storage decisions

| Store | Contents | Retention | Notes |
|---|---|---|---|
| Model catalog | Routes (provider, model version, region, tier, rates, data classes, features), prompt variants, evaluation results with dates, state | Life of the route plus 2 years | Changes by pull request; model risk approves C2-C3 decision-support routes |
| Policy store | Use cases (owner, class, routes, budget behaviour, cache opt-in, masking rules), team budgets and rate limits | Versioned in Git | Snapshot pushed to replicas |
| Counters | Per team, application, use case, and route: tokens and CU this minute, day, and month; reservations | Current month plus 3 months | Replicated in memory; rebuilt from metering if lost |
| Caches | Exact entries (C0-C2), semantic entries (C1 FAQ) with scope and corpus version | 24 hours | Encrypted; purge by scope or release |
| Audit and metering | One record per call (below) | 2 years, write-once, EU | No prompt or response text |
| Sampled content | 1% of C0-C1 prompts and responses for quality review | 30 days, restricted | Never C2 or C3; owners keep their own records |

An audit record holds the caller, use case, user reference, declared and detected class, masks by
type, policy rule ids, routes tried and chosen, cache result and origin scope, tokens (gateway and
provider counts), cost units, latencies, finish reason, and requested and reported model. Names follow the OpenTelemetry GenAI conventions where they exist (`gen_ai.provider.name`,
`gen_ai.request.model`, `gen_ai.response.model`, `gen_ai.usage.input_tokens`,
`gen_ai.usage.output_tokens`), which were in **Development** status when checked on 2026-12-05.

## API and integration contracts

| Endpoint or field | Contract |
|---|---|
| `POST /v1/chat` | Messages, optional tools and output schema, `max_output_tokens` (required, capped per use case), `stream` |
| `POST /v1/embeddings` | Inputs and an embedding profile name; the profile pins one model version per corpus |
| Metadata | `use_case`, `user_ref` (pseudonymous), `request_ref` (for client retries), W3C `traceparent` |
| Response metadata | `route`, `fallback` (true or false), `cache` (none, exact, semantic), usage, CU charged |
| `GET /v1/budgets/{team}` | Used, reserved, soft and hard limits, forecast to month end |
| Errors | 400 invalid request; 403 use case or class not permitted; 413 input above cap; 429 rate or budget with `Retry-After` and a reason; 503 no healthy approved route, with the use case's degraded-mode hint |

The path carries the major version; two majors are supported for 6 months (assumption).
Applications never name a provider or model: changing a use case's routes in the catalog triggers
evaluation.

## Security and trust boundaries

- **Credentials.** Provider credentials live only in the gateway's secret store, read through its
  workload identity, or are replaced by workload identity federation where a provider supports it.
  Static keys are per environment and provider account, rotated every 30 days with an overlap;
  development keys reach separate accounts with small quotas. Secret scanning blocks key patterns
  in every repository.
- **Callers.** Applications authenticate with workload identity (mTLS or OAuth client
  credentials); the end user travels as a pseudonymous reference for audit, and the application
  decides what its user may see before building the prompt. Only the gateway has provider egress.
- **Data protection.** Class only rises; masking per use case; C3 never cached or sampled; each
  route's retention and training terms sit in its catalog entry, reviewed by the DPO (OWASP LLM02).
- **Unbounded consumption (OWASP LLM06).** Input caps, `max_output_tokens`, rate limits, budgets,
  and a 30 s stream idle timeout (assumption) bound one caller.
- **Not the gateway's job.** Prompt injection in retrieved content and the meaning of outputs stay
  with the application ([AI safety and security](../ai-security-and-governance/ai-safety-and-security.md)).

## Reliability, failover, and disaster recovery

| Failure | Detection | What happens | User impact |
|---|---|---|---|
| One provider route down or slow | Breaker per route | Approved fallback or degraded mode (Figure 6) | Labelled fallback answers, or queues |
| All routes for a use case down | No closed breaker | Degraded mode per use case table | Manual work; claims notes shown raw |
| Gateway replica or zone lost | Health checks | Stateless; streams on that replica fail and clients resend | Some interrupted streams |
| Counter store lost | Replication alarms | Replicas enforce local limits at 1/6 of team rate each; rebuild from metering in ≤ 15 min | None visible |
| Audit store unreachable | Write errors | Buffer 15 minutes on local disk, then refuse C2-C3 calls (fail closed for regulated data) | C2-C3 features stop rather than run unaudited |
| Region loss | Provider status | Redeploy gateway in the second EU region from Git (RTO 4 h, assumption); catalog and policy in Git | AI features unavailable for hours |

## Scaling and performance strategy

The bottlenecks are provider quotas and the entity detector, not the gateway: 12.5 calls/s is
modest, but 75 concurrent streams lasting up to 60 s need connection pools sized per provider and
replica. At 10× (125 calls/s, 7.8M input tokens a minute) provider quotas and contracts become the
plan, batch-class work moves to providers' asynchronous batch endpoints off-peak, and the entity
detector grows to about 6 vCPU at burst.

## Observability and operations

- **Signals:** per route (errors, time to first chunk, breaker state, fallback share, response-model
  changes, canary scores) and per team and use case (spend, forecast, cache hits, masks by type,
  429s by reason), visible to every team, with a daily showback export to FinOps.
- **Traces:** one span per gateway stage and per upstream attempt, attributed after the GenAI
  conventions and joined by `traceparent`; no prompt text
  ([AI observability](../ai-security-and-governance/ai-observability.md)).
- **Alerts and runbooks:** page on any NFR-1 or NFR-7 canary failure; alert on a breaker open over
  5 minutes, fallback share above 20%, spend above 5× a team's baseline, audit lag above 60 s.
  Runbooks: open or close a route, raise a budget, disable a cache, rotate a key, suspend a route.

## Deployment and release strategy

Gateway code ships by GitOps with signed images and a one-hour canary on 5% of traffic with
automatic rollback ([CI/CD](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md)).
Catalog and policy changes are pull requests: a new route runs the use case's evaluation set in CI
and needs model risk approval for decision support. Teams migrate one at a time (contact centre,
then claims, then underwriting); a team's old provider keys are revoked the day it moves.

## Cost model

Token arithmetic first, at **illustrative** rates per million tokens: economy p_in = 0.1, p_out =
0.4; standard p_in = 0.5, p_out = 2; advanced p_in = 2, p_out = 8 CU; embeddings 0.02 CU. These
are not prices and the ratios between tiers are assumptions.

| Line | Arithmetic | CU a day |
|---|---|---|
| Before: everything standard except extraction and SIU on advanced | 250.5M × 0.5 + 31.9M × 2 = 125.25 + 63.8; plus 60M × 2 + 4.6M × 8 = 120 + 36.8 | **345.85** |
| After routing: economy for call summaries, email drafts, other teams | 104.5M × 0.1 + 15.9M × 0.4 = 10.45 + 6.36 | 16.81 |
| Standard for claims, knowledge assistant, coding | 146M × 0.5 + 16.0M × 2 = 73 + 32 | 105.00 |
| Advanced for extraction and SIU (evaluation kept them there) | 120 + 36.8 | 156.80 |
| Exact cache: 10% of extraction re-runs | 0.1 × (48M × 2 + 3.6M × 8) = 0.1 × 124.8 | −12.48 |
| Semantic cache: 25% of 2,000 FAQ calls on economy (assumption) | 0.25 × 2,000 × 0.00036 | −0.18 |
| Embeddings and canaries | 40M × 0.02 = 0.8; canaries 800 calls × (3,000 × 0.5 + 300 × 2) ÷ 10⁶ ≈ 1.68 | 2.48 |
| **After** | 16.81 + 105 + 156.8 − 12.48 − 0.18 + 2.48 | **≈ 268.43** |

Monthly at 22 working days: before about **7,609 CU**, after about **5,905 CU**, a 22% reduction,
most of it from routing high-volume, low-risk tasks to an economy tier that passed their evaluation.
The semantic cache saves almost nothing in tokens (0.18 CU a day); it was approved for FAQ latency,
not cost. The largest single line is advanced-tier extraction, which is why its evaluation result,
not its price, decides whether it may ever move.

Always-on gateway infrastructure at **1 vCPU-hour = 1 CU** (illustrative), 730 hours a month:

| Component | Sizing | vCPU |
|---|---|---|
| Gateway pods | 6 × 1 vCPU | 6 |
| Entity detector pool | 3 × 2 vCPU | 6 |
| Counter and cache stores | 3 × 1 vCPU + vector index 2 × 1 vCPU | 5 |
| Policy, catalog, evaluation runner | 3 × 0.5 vCPU | 1.5 |
| Metering and audit pipeline | 2 × 0.75 vCPU | 1.5 |
| **Total** (× 730 = **14,600 CU a month**) | | **20** |

The two rates are not calibrated against each other: compare shapes, not totals.

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| C3 data reaches an unapproved route | Low | Severe | Class only rises; routes per class; signed egress; canaries every 10 minutes |
| Fallback answers are worse and nobody notices | Medium | High | Evaluation before approval; `fallback: true` labelled in the UI; fallback share alert |
| Gateway outage stops every AI feature | Low | High | 6 replicas over 3 zones; simple stages; degraded modes defined per use case |
| Budget hard limit stops a critical process | Low | High | `allow-and-page` for decision-support use cases |
| Cache returns a wrong or foreign answer | Low | High | Scoped keys, read-side scope check, opt-in, C2-C3 never semantic |
| Provider changes behaviour silently | Medium | Medium | Response-model checks, canaries, route states |

## Architecture Decision Records

### ADR-01: A central model-aware gateway instead of a shared client library

- **Context.** O-1 to O-5; four application languages; keys found in 11 repositories.
- **Decision.** All model traffic goes through the AI gateway; provider egress exists only from its
  namespace. Teams keep thin clients for the internal API.
- **Consequences.** One enforcement point and one audit format; a new critical-path service with a
  99.95% target; provider features arrive only when an adapter supports them.

### ADR-02: Classification-aware routing that can raise but never lower a class

- **Context.** C-1, C-2; applications sometimes mislabel requests; three providers with different
  terms.
- **Decision.** Each use case declares a class; the classifier may raise it; routes are filtered by
  class before any other criterion; C3 routes have no cross-provider fallback unless one is
  separately approved by the DPO.
- **Consequences.** Some false positives move C1 traffic onto C2 routes (slightly higher cost);
  C3 use cases queue during Provider A outages.

### ADR-03: Fallback routes are approved by evaluation, and never switched mid-stream

- **Context.** Different models give different answers; C-3 requires model risk approval.
- **Decision.** A route is a fallback for a use case only after passing that use case's evaluation
  set with its own prompt variant; re-run monthly and on provider notices; fallback happens only
  before the first chunk reaches the caller.
- **Consequences.** Some use cases (extraction, SIU) have no fallback and queue; evaluation runs
  are a recurring cost; callers handle resend on mid-stream failure.

### ADR-04: Budgets in cost units with reservation and per-use-case hard-limit behaviour

- **Context.** Tokens differ across tokenizers and tiers; one notebook spent 40% of a month.
- **Decision.** Reserve before the call, settle after; soft limit at 80%; hard-limit behaviour is
  `block`, `downgrade`, or `allow-and-page` per use case; counters synchronized every 2 s.
- **Consequences.** Small, bounded overshoot; rates must be maintained in the catalog; teams see
  budgets in CU and tokens.

## Alternative designs and why they were rejected

**Direct provider SDKs with a shared Veridane library (Option A).** The library wraps each SDK with
masking, logging, retries, and a call to a central budget service. It removes a hop and exposes
every provider feature at once. It was rejected because enforcement is voluntary (any team can call
an SDK with a key), keys live in every application, four language versions drift, and fallback
still needs normalization in every language. It **wins when** one or two teams in
one language use one provider, data classes are uniform, and latency is so tight that one internal
hop matters; a hybrid (library plus egress control plus a metering sidecar) is a reasonable step
for an organization not ready to run a gateway.

**A managed API management product with AI gateway features.** Some API management products now
document token limits, semantic caching, load balancing, and circuit breakers for model backends
(for example, Azure API Management's AI gateway capabilities, checked 2026-12-11). It wins when the
organization already runs that product and it meets the data-class routing, masking, EU log
residency, evaluation-gated fallback, and audit requirements, checked against current
documentation; Veridane runs a different product and would build the classification and
evaluation logic beside it anyway.

## Questions for the learner

1. Provider A announces the retirement of the claims route's model version in 90 days. Walk the
   route through its catalog states and list who must approve the successor.
2. The contact centre wants Provider C for email drafts because it is cheaper. What must be true
   before ADR-02 allows it, and what would you check in the drafts' content?
3. Recompute the monthly token cost if call summaries cannot use the economy tier (their evaluation
   fails). Which line moves, by how much?
4. Design the degraded mode for claims summaries if Provider A is down for a whole day. What does a
   handler see, and when is the queue replayed?
5. A team asks to cache email drafts semantically. Write the refusal or the conditions, citing the
   risks in the caching table.

## Related topics

- **Before:** [LLM architecture decisions](../generative-ai-and-llms/llm-architecture-decisions.md); [LLM fundamentals](../generative-ai-and-llms/llm-fundamentals.md); [Resilience mechanics](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md); [Caching architecture](../databases-and-storage/caching-architecture.md); [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md).
- **Alongside:** [AI platform and LLMOps](../ai-infrastructure-and-llmops/ai-platform-and-llmops.md); [AI evaluation](../ai-security-and-governance/ai-evaluation.md); [AI observability](../ai-security-and-governance/ai-observability.md); [AI safety and security](../ai-security-and-governance/ai-safety-and-security.md); [Exercise: design an AI gateway](../system-design-exercises/ai-gateway.md); [Rate limiter exercise](../system-design-exercises/rate-limiter.md); [Case study 19: secure MCP server](cs-19-secure-mcp-server-for-enterprise-tools.md); [Case study 25: production AI platform with governance](cs-25-production-ai-platform-with-governance.md); [Data security and privacy](../security-architecture/data-security-and-privacy.md).
- **Next:** [Case study 14: enterprise API platform with authentication, quotas, and developer onboarding](cs-14-enterprise-api-platform.md).

## References

| Source | Type | Checked |
|---|---|---|
| L. Chen, M. Zaharia, J. Zou, [FrugalGPT: How to Use Large Language Models While Reducing Cost and Improving Performance](https://arxiv.org/abs/2305.05176) (2023) | Research paper (cascades and cost-aware model selection) | 2026-12-05 |
| I. Ong et al., [RouteLLM: Learning to Route LLMs with Preference Data](https://arxiv.org/abs/2406.18665) (2024) | Research paper (learned routing between stronger and weaker models) | 2026-12-05 |
| L. Song et al., [The Early Bird Catches the Leak: Unveiling Timing Side Channels in LLM Serving Systems](https://arxiv.org/abs/2409.20002) (2024) | Research paper (timing leaks from shared KV and semantic caches) | 2026-12-05 |
| OpenTelemetry, [GenAI semantic conventions: client inference](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/client-inference.md) | Specification, Development status (span attributes for provider, model, usage, time to first chunk) | 2026-12-05 |
| OWASP Gen AI Security Project, [Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/) | Industry guidance (LLM02, LLM06) | 2026-12-05 |
| M. Fowler, [CircuitBreaker](https://martinfowler.com/bliki/CircuitBreaker.html) | Article (breaker states and half-open probes) | 2026-12-05 |
| Microsoft Learn, [AI gateway capabilities in Azure API Management](https://learn.microsoft.com/en-us/azure/api-management/genai-gateway-capabilities) | Product documentation (example of token limits, semantic caching, load balancing, and circuit breakers in a gateway product; not a recommendation) | 2026-12-11 |
| NIST, [AI RMF: Generative Artificial Intelligence Profile (NIST AI 600-1)](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence), July 2024 | Government framework (data privacy and value-chain risks of GenAI) | 2026-12-05 |

## Review notes

- Template H2s in order, then Related topics, References, Review notes. Eight Mermaid figures:
  context, containers, routing decision, deployment, happy path, and failure paths for provider
  outage, runaway budget, and a cross-scope cache hit; the behaviour-change path is prose. Check
  Figure 2 (stacked subgraphs) and Figure 4 (LR) at phone width.
- Numbers are Veridane assumptions (the use-case table, V-1 to V-6, inline values) or arithmetic:
  recheck 310.5M and 36.5M tokens a day, 4.2 and 12.5 calls/s, 75 in flight, 776,000 and 91,000
  tokens a minute, 0.55 vCPU masking, 106 GB audit, 0.0023 CU reservation, 216,000 tokens a minute
  for the contact centre, 0.064 CU per call and 230 CU an hour, 345.85 and 268.43 CU a day, 7,609
  and 5,905 CU a month (22%), 14,600 CU infrastructure.
- No provider or model is named except Azure API Management as a documented example in the
  alternatives; Providers A, B, and C are fictional profiles. OpenTelemetry GenAI attribute names
  were checked in the semantic-conventions-genai repository on 2026-12-05 (Development status).
- Links to batch 7C pages (D24-T04, D25-T01 to T03, case study 25, the AI gateway exercise) resolve; the content validator checks them.
