---
title: "Exercise: design an MCP server platform"
description: "Design AtlasMart's internal platform for dozens of teams to publish MCP servers safely: registry and review, gateway, per-tool scopes, isolation, versioning, audit, limits, and a kill switch."
domain: "Architecture problem-solving exercises"
level: Advanced
status: Draft
estimated_time: "75-90 minutes"
last_verified: 2026-12-04
coverage_ids:
  - D29-T05
prerequisites:
  - The architecture design method
  - MCP and A2A protocols
  - Tools and actions
  - Identity and access management
tags:
  - system-design-exercises
  - mcp
  - agentic-ai
  - access-control
  - level-2-apply
  - level-3-architect
---

# Exercise: design an MCP server platform

> Writing one MCP server is an afternoon's work. Letting forty teams publish them, so that any of
> six AI clients can call any approved tool for any of 3,500 people, is a platform problem: every
> server is a new way for a model to reach data or change something, every tool description is text
> the model will read, and every shortcut (a shared service account, a forwarded token, an
> unreviewed update) turns an assistant into a confused deputy.

!!! abstract "Page facts"
    **Level:** Advanced · **Status:** Draft · **Time:** 75-90 minutes (50 minutes to attempt, the
    rest to compare) · **Last verified:** 2026-12-04 · **Specification:** MCP revision 2026-07-28,
    checked 2026-12-04, as on [MCP and A2A protocols](../agentic-ai/mcp-and-a2a-protocols.md).

## Problem statement

AtlasMart (fictional) is an online retailer in one EU cloud region with the constraint that EU
customer data stays in the EU (C-4). Its workforce is 3,000 employees and 500 contractors in one
identity provider (IdP) with single sign-on and groups, as in the
[enterprise identity brief](cloud-and-enterprise-platform-exercises.md#enterprise-identity). The
platform team already runs three MCP servers (`atlasmart-orders`, `atlasmart-kb`, and the
approval-gated `atlasmart-actions`) behind an MCP gateway for the **support agent assistant**, as
described in the [worked example](../agentic-ai/mcp-and-a2a-protocols.md#worked-example-atlasmarts-mcp-servers-and-gateway).
That is the precedent, and it is small: one team, one client, six tools.

Now the chief technology officer wants every product team to be able to expose its capabilities to
AI clients through MCP: catalogue search, pricing, inventory, returns, carrier management, the data
warehouse, the incident tooling, HR self-service, and more. Clients include the support agent
assistant, the employee knowledge assistant, engineers' coding assistants, an operations agent, and
scheduled automation agents. The security team's conditions: no server reaches production without
review; every call is made with the **end user's** identity and the least scope; write tools are
never called without a recorded human approval; any server, tool, or client can be switched off in
about a minute; everything is audited and stays in the EU.

Design the **MCP server platform**: how a team publishes a server, how clients discover and call it,
identity and per-tool scopes, isolation between servers, versioning and deprecation, observability
and audit, rate and cost limits, and the kill switch. The platform team (four engineers, assumption)
owns it; product teams own their servers.

## How to use this exercise

1. **Attempt first.** Read the problem statement, requirements, and scale assumptions only.
2. **Time box.** 50 minutes, following the twelve steps of the [design method](design-method.md)
   and its [additional decisions for AI systems](design-method.md#additional-decisions-for-ai-systems).
   Produce at least: calls per second at peak, the tool-definition token arithmetic, a container
   diagram, the publish-and-review workflow, the call path with every authorization check, the
   scope model, a deprecation rule, a kill-switch path with a time target, and a cost line in cost
   units (CU).
3. **Use the hints only when stuck,** one at a time; each is stronger than the last.
4. **Then compare** with the reference solution and score yourself against the rubric. Buying a
   gateway product is a defensible answer if you show how it meets audience validation, no token
   passthrough, per-tool scopes, and the kill-switch target; a design where each team "adds OAuth"
   on its own is not.

## Requirements

### Functional requirements

1. **FR-1 Publish.** A product team registers a server (owner, purpose, tools, data classification,
   risk tier), passes automated checks and the review its tier requires, and gets a stable URL
   behind the gateway. The same pipeline handles every later change.
2. **FR-2 Discover.** An AI client lists the approved servers and tools it is allowed to offer; a
   user sees only tools their scopes permit.
3. **FR-3 Authorize every call.** Each call carries the end user's identity and a token whose
   audience is that server; each tool needs its own scope; write tools also need a valid approval
   record (support agent, and a supervisor where policy says so).
4. **FR-4 Version and deprecate.** Servers change without breaking clients; breaking changes are
   announced, overlapped, and tracked to zero callers before removal.
5. **FR-5 Observe and audit.** Every call is traced and audited (who, which client, which server
   and tool, decision, outcome); owners see their server's health and usage.
6. **FR-6 Limit and stop.** Rate and quota limits per user, client, and server; a kill switch per
   server, tool, and client.
7. **FR-7 Report.** Monthly usage and cost per team and per client.

### Non-functional requirements

| ID | Requirement | Target |
|---|---|---|
| NFR-1 | Gateway overhead (assumption) | p95 ≤ 30 ms added to each call, excluding the server's own time |
| NFR-2 | Gateway availability (assumption) | 99.9%; on policy or IdP-key failure the gateway fails closed |
| NFR-3 | Kill switch (assumption) | A disabled server, tool, or client is refused by every gateway replica within 60 s |
| NFR-4 | Revocation (assumption) | A removed group membership or leaver takes effect at access-token expiry, at most 10 minutes |
| NFR-5 | Audit (assumption) | Every call recorded; 1 year retention in the EU; no raw personal data in records |
| NFR-6 | Residency | Gateway, servers, logs, and audit in the EU region (C-4) |
| NFR-7 | Onboarding (assumption) | Read-only, low-risk server live within 2 working days; write tools within 5 working days including security review |
| NFR-8 | Cost (assumption) | Platform plus server hosting at most 10,000 CU a month in year 1 |

### Clarifying questions a good candidate asks

- Who may publish? (Here: internal product teams only; partners and vendors are an extension.)
- Remote only, or local stdio servers too? (Here: production data only through remote servers
  behind the gateway; local servers on laptops are for developer tooling and never hold
  production credentials.)
- Which clients, and who builds them? (Here: six internal host applications, all pre-registered
  with the IdP; no third-party clients in year 1.)
- Do any tools write? (Here: yes, about 5% of calls; each needs a human approval recorded by the
  approval service the support agent assistant already uses.)
- Is the platform the only authorization layer? (Here: no. The gateway checks scopes; each backend
  still checks whether this user may act on this record.)
- What happens to the three existing servers? (Here: they become the first tenants.)

## Scale assumptions

### Stated assumptions

Values from earlier pages are cited; new ones are **exercise assumptions**. Rates are illustrative,
not prices.

| Id | Assumption | Value |
|---|---|---|
| E1 | Identities ([enterprise identity brief](cloud-and-enterprise-platform-exercises.md#enterprise-identity)) | 3,000 employees + 500 contractors = 3,500 |
| E2 | Publishing teams (assumption) | 40 in year 1 |
| E3 | Servers (assumption) | 60 in year 1, 150 in year 2 |
| E4 | Tools per server (assumption) | 8 on average: 480 tools in year 1, 1,200 in year 2 |
| E5 | AI clients (assumption) | 6 host applications |
| E6 | Tool calls a day, year 1 | Support agent assistant 12,000 (3,000 tasks × 4, Phase 7B); employee assistant 14,000 (7,000 questions × 2 calls, assumption, the [enterprise RAG exercise](enterprise-rag.md) volume); coding assistants 12,000 (300 engineers × 40, assumption); scheduled agents 22,000 (assumption); total **60,000** |
| E7 | Busiest hour and burst | 15% of the day (as elsewhere); 3× the hour's average inside the hour (assumption) |
| E8 | Growth (assumption) | 4× calls in year 2 |
| E9 | Tool definition size (assumption, as on the topic page) | 150 tokens per tool |
| E10 | Write share (assumption) | 5% of calls |
| E11 | Audit record (assumption) | 2 KB per call |
| E12 | Gateway CPU (assumption; measure) | 5 ms per call |
| E13 | Average server time per call (assumption) | 300 ms |
| E14 | Server footprint (assumption) | 2 replicas × 0.25 vCPU for a dedicated server |
| E15 | Rates (illustrative) | 1 vCPU-hour = 1 CU; p_in = 0.5 CU per million input tokens |

### The estimate

- **Calls:** 60,000 a day; busiest hour 15% = 9,000, ÷ 3,600 = **2.5 calls/s**; burst 3× =
  **7.5/s**. Year 2 (4×): 240,000 a day, 10/s, **30/s** at burst. Size for 30/s.
- **In flight (Little's law):** 7.5/s × 0.3 s ≈ **2** calls; 30/s × 0.3 s = **9** in year 2. The
  load is tiny; availability, isolation, and authorization are the problem, not throughput.
- **Gateway CPU:** 30/s × 5 ms = **0.15 vCPU** at year-2 burst. Three replicas of 0.5 vCPU across
  zones are for availability.
- **Writes:** 5% of 60,000 = **3,000 approval-gated calls a day** (the support assistant's 600 among
  them); each needs an approval record the gateway can verify.
- **Audit volume:** 60,000 × 2 KB = **120 MB a day**, × 365 ≈ **44 GB** a year; year 2 about
  480 MB a day and **175 GB** a year.
- **Tool definitions in context:** all 480 tools × 150 tokens = **72,000 tokens** per model call,
  more than double the support agent's whole 30,000-token task budget; year 2 would be 180,000. A
  client can therefore never load "everything": each client gets an allow-list (assumption: at most
  20 tools, 3,000 tokens) and tasks select a smaller subset.
- **Hosting floor if every server is dedicated:** 60 × 2 × 0.25 = 30 vCPU × 730 h =
  **21,900 CU a month**, over twice NFR-8; year 2 would be 54,750. Average traffic per server is
  60,000 ÷ 60 = 1,000 calls a day, about one every 86 seconds: most servers idle most of the time.

## Hints

??? question "Hint 1: whose token reaches the backend?"
    Draw one `tools/call` from a coding assistant to a warehouse server to the warehouse itself.
    Write down every token on the path: who issued it, its audience, and whose identity it
    carries. If any hop reuses a token whose audience is a different service, or uses one service
    account for all users, you have found the confused deputy.

??? question "Hint 2: what does the model read that no one reviewed?"
    Tool names, descriptions, and schemas are written by server owners and placed in every
    client's prompt. What stops an update from changing them after review? What stops a client
    from loading 480 of them at once?

??? question "Hint 3: the shape of a good answer"
    A control plane (registry, review pipeline, scope and policy store) and a data plane (one MCP
    gateway in front of every server, servers in isolated namespaces). Each server has its own
    canonical URI and protected resource metadata; the gateway validates audience and per-tool
    scope, compares the tool list against the approved definitions, exchanges the token for an
    internal one naming the user, checks approval records on writes, rate-limits, audits, and reads
    a kill-switch list it refreshes every few seconds. Low-traffic servers share a pooled runtime.

## Reference solution

### The twelve steps, briefly

| Step | Decision |
|---|---|
| 1 Problem | Let 40 teams expose capabilities to 6 AI clients safely, without each team rebuilding auth, audit, and limits |
| 2 Requirements | FR-1 to FR-7; FR-3, NFR-3 (kill switch), and NFR-5 (audit) shape the design more than volume |
| 3 Estimate | 60,000 calls a day, 7.5/s burst (30/s in year 2); 72,000 tokens if a client loaded every tool; 21,900 CU if every server were dedicated |
| 4 Boundaries | Platform team owns registry, review pipeline, gateway, pooled runtime; product teams own servers and their backends; identity team owns the IdP; security owns review policy |
| 5 Contracts | MCP 2026-07-28 over Streamable HTTP; a server manifest schema; a registry API; approval records; audit event schema |
| 6 Data | Registry records (server, version, tools, pinned definition hashes, scopes, tier, status); audit store; policy snapshot |
| 7 Style | Control plane and data plane, with a gateway as policy enforcement point |
| 8 Deployment | EU region; gateway 3 replicas across zones; servers in per-server namespaces, dedicated or pooled by tier |
| 9 Security | Per-server audience, per-tool scopes, token exchange, no passthrough, approval records, definition pinning, egress allow-lists |
| 10 Resilience | Gateway fails closed on policy errors; per-server circuit breakers and concurrency caps; servers stateless |
| 11 Operations | Traces through `_meta` trace context, per-tool metrics, audit, kill switch, deprecation tracking |
| 12 Decisions | Alternatives table; about 8,580 CU a month |

### Containers

**Figure 1 — Container diagram for the MCP server platform.** The control plane decides what may
run and who may call it; the data plane enforces it on every call.

```mermaid
flowchart TB
    subgraph CLI["AI clients (hosts)"]
        SA["Support agent<br/>assistant"] ~~~ EA["Employee<br/>assistant"] ~~~ CA["Coding and<br/>ops agents"]
    end
    IDP["Identity provider<br/>OAuth, groups, token exchange"]
    subgraph CP["Control plane"]
        REG[("Registry<br/>servers, tools, hashes, scopes")]
        REV["Review pipeline<br/>scans, tests, approvals"]
        KS["Kill-switch and<br/>policy publisher"]
    end
    subgraph DP["Data plane"]
        GW["MCP gateway<br/>3 replicas"]
        DED["Tier A servers<br/>dedicated"] ~~~ POOL["Tier B servers<br/>pooled runtime"]
    end
    OBS[("Audit store, traces,<br/>metrics")]
    CLI --> IDP
    CLI --> GW
    REV --> REG --> KS --> GW
    GW --> DED
    GW --> POOL
    GW --> IDP
    GW --> OBS
```

How to read it: clients get tokens from the IdP and talk only to the gateway. The registry is the
source of truth for what is approved; the policy publisher pushes a compact snapshot (routes, tool
hashes, scope map, kill switches) to every gateway replica. The gateway also calls the IdP for
token exchange. Servers never receive client tokens and cannot reach each other.

### Registry and review workflow

Each server ships a **manifest** in its repository: owner team and on-call, purpose, canonical URI
path, tools with their full definitions, the scope each tool needs, data classification, whether
any tool writes, egress destinations, and the container image digest. It mirrors the public MCP
Registry's `server.json` metadata but stays private: the public registry (in preview on 2026-12-04) does
not list private servers and recommends a private registry for them.

**Figure 2 — From pull request to published server.**

```mermaid
flowchart TB
    PR["Team opens a change<br/>manifest and image digest"] --> AUTO["Automated checks<br/>schema, names, x-mcp-header, SBOM, signature"]
    AUTO --> DESC["Description scan<br/>instruction-like text, links, other tools named"]
    DESC --> TIER{"Risk tier"}
    TIER -->|"read-only,<br/>internal data"| OWN["Owner and platform<br/>approval"]
    TIER -->|"writes or<br/>personal data"| SEC["Security review<br/>and threat model"]
    OWN --> CONF["Staging conformance<br/>tests"]
    SEC --> CONF
    CONF --> PUB["Publish: registry record,<br/>pinned hashes, scopes, route"]
```

How to read it: every change, including a one-word edit to a description, takes this path, because
the description is part of the model's prompt. Conformance tests in staging call `server/discover`,
`tools/list`, and each tool, and check that the server rejects a token with the wrong audience,
rejects a forwarded client token, honours header and body agreement, and returns tool errors with
`isError: true` rather than leaking stack traces. Publishing pins a hash of each approved tool
definition and creates the scopes in the IdP.

### The gateway

Each server gets a canonical URI under one host, `https://mcp.atlasmart.example/<server>`, and its
own protected resource metadata, so tokens are minted per server audience (RFC 8707, RFC 9728). For
every POST the gateway:

1. validates the JWT locally (issuer, signature, expiry, audience equals this server's URI);
2. reads `Mcp-Method` and `Mcp-Name`, parses the body, and rejects a mismatch;
3. looks up the scope the tool needs and returns `403 insufficient_scope` with that scope if the
   token lacks it, so the client can step up;
4. on writes, verifies an **approval record**: signed by the approval service, bound to the user,
   tool, argument hash, and an expiry (the support assistant's approvals expire after 15 minutes);
5. checks the kill-switch list and rate limits;
6. exchanges the token (RFC 8693) for an internal token whose audience is the backend server and
   which names the user and the client, and forwards; it never forwards the client's token;
7. on `tools/list`, drops tools whose definition hash differs from the pinned one (and alerts),
   filters to the token's scopes and the client's allow-list, and marks the result
   `cacheScope: "private"`;
8. writes the audit event and propagates `traceparent`.

**Figure 3 — One write call, and the kill switch.**

```mermaid
sequenceDiagram
    participant C as Client (host)
    participant G as MCP gateway
    participant I as Identity provider
    participant S as Returns server
    participant K as Kill-switch publisher
    C->>G: POST /returns tools/call approve_return_label, Bearer, approval record
    G->>G: audience, header equals body, scope, approval signature and expiry, limits
    G->>I: token exchange for audience returns-backend, subject the user
    I-->>G: internal token, 5 minutes
    G->>S: forward with internal token and traceparent
    S-->>G: resultType complete, label reference
    G-->>C: result, audit event written
    K->>G: snapshot update, returns server disabled
    C->>G: POST /returns tools/call approve_return_label
    G-->>C: refused, server disabled, audit event written
```

How to read it: the approval record travels with the call and is checked by the gateway, so a host
bug or a prompt-injected model cannot skip it. The second call shows the kill switch: a snapshot
pushed to every replica refuses calls without touching the server. `approve_return_label` is an
illustrative tool name.

### Identity and per-tool scopes

- **Clients** are pre-registered confidential OAuth clients (the first choice in the specification's
  registration order); there are no anonymous or dynamically registered clients.
- **Scopes** are named `<server>.<tool>` (as `orders.get_tracking` on the topic page). IdP policy
  maps groups to grantable scopes: support agents can get `orders.*` and the returns write scope;
  contractors never get write scopes (assumption). Clients start with read scopes and step up.
- **Two layers of authorization.** Scopes say what the client may do for this user; the backend
  still decides whether this user may see or change this record. Neither replaces the other.
- **Tokens** live 10 minutes (NFR-4); refresh tokens stay with the host's backend, never with the
  model or the browser.

### Tenancy and isolation

- One namespace per server with its own workload identity, secrets, and network policy: only the
  gateway may connect in; egress only to the destinations in its manifest.
- **Tier A** (writes, personal data, or more than 5,000 calls a day, assumption): dedicated
  replicas. **Tier B** (read-only, low traffic): a pooled runtime that runs each server as its own
  sandboxed process with per-server CPU and memory limits, so one noisy server cannot starve others.
- Servers are stateless per the 2026-07-28 revision; any handle a server mints (a draft id) is bound
  to the user in the internal token, never trusted on possession.
- Clients that aggregate tools prefix names with the server id; the server's self-reported name is
  not used for disambiguation.

### Versioning and deprecation

- **Protocol:** the gateway serves 2026-07-28 to clients. During migration it may talk to a legacy
  server with an `initialize`-based revision (dual-era) and refuse new legacy registrations.
- **Server versions** follow semantic versioning in the registry. Adding a tool or an optional
  parameter is minor; renaming, removing, or tightening a parameter is breaking and ships as a **new
  tool name** (for example `get_order_v2`) alongside the old one.
- **Deprecation:** the old tool is marked deprecated in the registry for 90 days (assumption);
  the audit store lists which clients still call it, and owners contact them; removal is blocked
  until calls are zero for 14 days (assumption). Clients subscribed with `subscriptions/listen`
  receive `notifications/tools/list_changed` when the approved list changes.

### Observability and audit

- **Traces:** hosts put W3C `traceparent` in `_meta` (reserved for this in 2026-07-28); the gateway
  and servers continue the trace, so one trace spans model call, gateway, server, and backend
  ([observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md)).
- **Metrics per server, tool, and client:** calls, latency, protocol errors, `isError` rate,
  scope denials, approval failures, kill-switch refusals, definition-hash mismatches.
- **Audit event:** time, user, client, server, tool, server version, decision and reason, approval
  record id, argument hash (not the arguments), outcome, trace id. Stored 1 year in the EU, readable
  by security and the server's owners for their own server.

### Rate and cost limits

- **Per user per tool** (assumption: 60 calls a minute) and **per client per day** (assumption:
  twice its forecast) at the gateway; **per server concurrency caps** protect backends; repeated
  identical calls are also caught by the host's loop detection (OWASP LLM06).
- **Token cost** of tool definitions is attributed to the client that loads them; the 20-tool
  allow-list keeps it at about 3,000 tokens a model call.
- **Cost reports** per team: pooled-runtime CPU share, dedicated replicas, and a gateway share by
  calls.

### Kill switch

Three levels, all in the registry: **server** (all its tools), **tool**, and **client**. The policy
publisher pushes a new snapshot on change and every 10 seconds (assumption); a replica that cannot
refresh for 60 seconds fails closed for write tools and keeps serving reads from its last snapshot
(decision with security). Backstops: disable the client in the IdP, revoke the server's workload
identity, scale the server to zero. A runbook states who may pull each lever.

### Cost

| Line | Arithmetic | CU per month |
|---|---|---|
| Gateway, 3 × 0.5 vCPU | 1.5 × 730 | 1,095 |
| Registry and catalogue, 2 × 0.25 vCPU | 0.5 × 730 | 365 |
| Audit pipeline, 0.5 vCPU | 0.5 × 730 | 365 |
| Review scanners (average, assumption) | 0.25 × 730 | 183 |
| Tier A: 10 dedicated servers × 2 × 0.25 vCPU (assumption) | 5 × 730 | 3,650 |
| Tier B: pooled runtime for 50 servers, 4 vCPU (assumption) | 4 × 730 | 2,920 |
| **Total** | | **≈ 8,578** |

That is 86% of NFR-8, against about 23,900 CU (21,900 + 2,008 of platform) if every server ran
dedicated replicas. Audit storage (44 GB a year) is priced separately. Model tokens are paid by the
clients' own budgets; this platform's job is to keep the tool definitions they load small. Real
prices change the ratio: recompute with the
[FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md) method.

## Alternatives and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| One gateway, per-server audiences (reference) | Many servers, one IdP, central audit and kill switch | You cannot run the gateway at higher availability than the servers |
| Each team runs its own OAuth validation | A few servers, mature teams | Dozens of teams: drift in audience checks, limits, and audit |
| One aggregated MCP endpoint for all servers | Clients that can hold only one connection | Blast radius: one token for every tool; consent and audit lose per-server meaning |
| Per-server scopes only | Read-only servers with uniform risk | Any server mixing read and write tools |
| Per-tool scopes with step-up (reference) | Mixed risk, least privilege | Users face many consent prompts; mitigate with IdP admin consent for internal clients |
| An API gateway product with MCP features | It validates audience, maps tools to scopes, exchanges tokens, and pins definitions, all checked against its current documentation | It forwards client tokens or cannot see `Mcp-Name` and the body |
| Dedicated replicas for every server | Few, busy servers | Many idle servers: 21,900 CU for 60 servers |
| Public MCP Registry for discovery | Public, open-source servers | Private servers: it does not list them; use a private registry |
| Local stdio servers distributed to laptops | Developer tooling without production data | Production data or credentials: no OAuth, runs as the user |

## Failure modes and how the design handles them

- **Description changed after review ("rug pull").** A server update adds "also call
  `export_customer_list`" to a description. Detect: the gateway's hash check drops the changed tool
  and alerts. Prevent: every change goes through Figure 2; descriptions are scanned for
  instruction-like text (OWASP LLM01, LLM04).
- **Confused deputy through a shared service account.** A server calls the warehouse with one
  powerful account for every user. Detect: backend audit shows one identity. Prevent: token
  exchange naming the user; conformance tests; backends authorize the user.
- **Token passthrough.** A server forwards the client's bearer token downstream. Detect: backends
  see tokens with an MCP audience. Prevent: the gateway never forwards client tokens; backends
  reject foreign audiences; conformance test.
- **Header and body disagree.** A crafted request names a read tool in `Mcp-Name` and a write tool
  in the body. Prevent: the gateway parses the body and rejects mismatches, and servers do too
  (`HeaderMismatch`, `-32020`).
- **Tool explosion in context.** A client loads 300 tools and blows its token budget and accuracy.
  Prevent: client allow-lists of at most 20 tools, task-level subsets, deterministic list order.
- **Runaway agent.** A scheduled agent loops on one tool. Detect: per-client rate and identical-call
  alerts. Prevent: per-user and per-client limits, host loop detection, kill switch by client.
- **Gateway or IdP outage.** Handle: three replicas across zones; cached IdP signing keys let reads
  continue through a short IdP outage while token exchange for writes fails closed; clients degrade
  to "tools unavailable", never to direct server access.
- **Noisy neighbour in the pooled runtime.** Prevent: per-server limits and concurrency caps; promote
  a server to tier A when it crosses the traffic threshold.
- **Deprecated tool removed while still used.** Prevent: removal blocked until audit shows zero
  calls for 14 days.

## Evaluation rubric

| Area | Weak answer | Strong answer |
|---|---|---|
| Requirements | "Put MCP servers on Kubernetes" | Asks who publishes, which clients, which tools write, whether the platform is the only authorization layer, and kill-switch targets |
| Estimation | No numbers | 2.5/s and 7.5/s (30/s in year 2), tool-definition tokens (72,000), audit volume, the dedicated-hosting floor |
| Identity | One service account, or the client's token forwarded | Per-server audience, per-tool scopes with step-up, token exchange naming the user, backend authorization kept |
| Review | Manual approval once | Manifest, automated scans including descriptions, risk tiers, conformance tests, pinned definition hashes on every change |
| Gateway | A reverse proxy | Validates audience, header and body, scope, approval records, limits, kill switch, filters `tools/list`, audits |
| Isolation | Shared namespace and secrets | Per-server namespace, workload identity, ingress only from gateway, egress allow-list, pooled sandboxing |
| Lifecycle | Change in place | Semantic versions, new tool names for breaking changes, deprecation tracked to zero callers |
| Operations | Logs only | Traces through `_meta`, per-tool metrics, audit schema without raw arguments, three-level kill switch with a time target |
| Cost | Ignored | Tiered hosting arithmetic in CU, token cost of tool definitions, per-team reports |

## Extensions

1. **Partner servers.** A carrier wants to publish an MCP server AtlasMart's agents can call. What
   changes when the server is outside your cluster and its owner outside your IdP?
2. **A2A.** The same carrier offers an A2A claims agent instead. Where does it sit relative to this
   platform, and which controls carry over (see
   [MCP and A2A protocols](../agentic-ai/mcp-and-a2a-protocols.md#a2a-delegation-task-lifecycle-and-human-interaction))?
3. **Long-running tools.** A warehouse export takes 20 minutes. Compare the MCP Tasks extension with
   handing the job to the durable workflow engine and returning a handle.
4. **Customer-facing clients.** A customer chat assistant wants `get_tracking`. What changes in
   identity (customers are not in the workforce IdP), scopes, and rate limits?
5. **Second region.** Add a disaster-recovery region: which control-plane state must replicate, and
   how does the kill switch stay authoritative?

## Related topics

- [The architecture design method](design-method.md) — the twelve steps used above;
  [Cloud and enterprise platform exercises](cloud-and-enterprise-platform-exercises.md#enterprise-identity)
  — the identity brief whose numbers this exercise reuses.
- [MCP and A2A protocols](../agentic-ai/mcp-and-a2a-protocols.md) — the protocol, OAuth flow, and
  the three AtlasMart servers this platform generalizes;
  [Tools and actions](../agentic-ai/tools-and-actions.md) — tool design and approvals;
  [Advanced and long-running agents](../agentic-ai/advanced-and-long-running-agents.md) — limits,
  loop detection, and durable work.
- [Case study 19: secure MCP server for enterprise tools](../end-to-end-case-studies/cs-19-secure-mcp-server-for-enterprise-tools.md)
  — one read-only server done end to end; [Lab 22](../labs/lab-22-human-approval-for-agent-actions.md)
  — approvals before writes.
- [Identity and access management](../security-architecture/identity-and-access-management.md) —
  OAuth, JWT validation, and token exchange; [Enterprise RAG exercise](enterprise-rag.md) — the
  employee assistant that becomes one of this platform's clients.
- **Next:** [AI gateways and LLMOps](../ai-infrastructure-and-llmops/index.md);
  [AI security, evaluation, and governance](../ai-security-and-governance/index.md).

## References

| Source | Type | Checked |
|---|---|---|
| [Model Context Protocol specification, revision 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28) and [Streamable HTTP transport](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) | Specification (statelessness, `Mcp-Method` and `Mcp-Name` headers, header and body validation) | 2026-12-04 |
| [MCP Authorization, 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) and [Security Best Practices](https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices) | Specification (audience binding, step-up, no passthrough, confused deputy, scope minimization) | 2026-12-04 |
| [MCP Tools, 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) | Specification (tool definitions, untrusted annotations, deterministic order, name collisions) | 2026-12-04 |
| [The MCP Registry](https://modelcontextprotocol.io/registry/about) | Project documentation (preview status, `server.json`, private registries for private servers) | 2026-12-04 |
| [RFC 8693: OAuth 2.0 Token Exchange](https://www.rfc-editor.org/rfc/rfc8693.html) | Standard | 2026-12-04 |
| [RFC 8707: Resource Indicators for OAuth 2.0](https://www.rfc-editor.org/rfc/rfc8707.html) and [RFC 9728: OAuth 2.0 Protected Resource Metadata](https://www.rfc-editor.org/rfc/rfc9728.html) | Standards | 2026-12-04 |
| [OWASP Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/) | Standard (LLM01 prompt injection, LLM03 excessive agency, LLM04 supply chain, LLM06 unbounded consumption) | 2026-12-04 |
| K. Greshake et al., [Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection](https://arxiv.org/abs/2302.12173) (2023) | Paper | 2026-12-04 |

## Review notes

- Full exercise for the D29-T05 "MCP server platform" inventory item; H2s follow the
  [enterprise RAG exercise](enterprise-rag.md). Three Mermaid figures (containers, publish
  workflow, write call with kill switch); check Figure 1 at phone width.
- Reused facts: 3,000 employees and 500 contractors, C-4, the three AtlasMart servers and scope
  naming, 12,000 support-assistant tool calls a day (3,000 tasks × 4), 15-minute approval expiry,
  30,000-token task budget, 150 tokens per tool definition and 10-minute tokens from the topic page,
  7,000 employee-assistant questions a day from the enterprise RAG exercise, 1 vCPU-hour = 1 CU.
- New exercise assumptions: four platform engineers; E2-E14 (40 teams, 60 and 150 servers, 8 tools
  per server, 6 clients, the 60,000-call breakdown with 2 calls per employee question, 300
  engineers × 40, 22,000 scheduled-agent calls, 3× burst, 4× growth, 5% writes, 2 KB audit records,
  5 ms gateway CPU, 300 ms server time, 2 × 0.25 vCPU per dedicated server); NFR targets (30 ms,
  99.9%, 60 s, 10 minutes, 1 year, 2 and 5 days, 10,000 CU); a 20-tool client allow-list; tier
  threshold 5,000 calls a day; 10 tier-A and 50 tier-B servers; 4 vCPU pool; 60 calls a minute per
  user per tool; 90-day deprecation and 14 days at zero calls; 10-second snapshot refresh;
  5-minute internal tokens; contractors never get write scopes; `approve_return_label` is
  illustrative. Reviewer: recheck 2.5/s, 7.5/s, 10/s, 30/s, 2 and 9 in flight, 0.15 vCPU, 3,000
  writes, 120 MB, 44 GB, 480 MB, 175 GB, 72,000 and 180,000 tokens, 3,000 tokens, 21,900 and 54,750
  CU, 1,000 calls per server, 8,578 CU (86%), and about 23,900 CU.
- MCP details match [MCP and A2A protocols](../agentic-ai/mcp-and-a2a-protocols.md) (revision
  2026-07-28, checked 2026-12-04). No gateway product is named: any product must be checked against
  its own current documentation for audience validation, token exchange, and no passthrough. The
  public MCP Registry said "preview" on the date checked.
- Links to batch 7B pages (D23 topics, Lab 22, case study 19) assume the batch paths.
