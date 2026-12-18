---
title: Enterprise applications
description: "Reference architecture for the back office: ERP, CRM, HRMS, documents, search, workflow, integration, identity, sync, SaaS, and enterprise assistants, worked through AtlasMart."
domain: "Industry-specific solution architecture"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D26-T07
prerequisites:
  - Integration architecture
  - Identity and access management
  - Data modeling, metadata, and data governance
  - Event-driven architecture
tags:
  - industry-architectures
  - enterprise-applications
  - master-data-management
  - identity-lifecycle
  - workflow-and-bpm
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Enterprise applications

> Every company, whatever it sells, runs the same back office: a ledger, a customer file, a list of
> employees, a pile of contracts, and approvals that move paper between people. Most of it is now
> bought rather than built, often as SaaS. The architecture work is therefore less about writing
> these systems and more about deciding which one owns each fact, how the others get a copy, who may
> sign in where, and what happens when two copies disagree.

!!! abstract "Page facts"
    **Level:** Intermediate (the application families: Level 1; integration, identity, and sync
    arithmetic: Level 2; ownership maps, golden records, assistant boundaries: Level 3) ·
    **Status:** Draft · **Time:** 60-75 minutes · **Last verified:** 2026-12-12

## Learning objectives

After this page you should be able to:

- Say what ERP, CRM, HRMS, document management, search, and workflow engines each own, and tell a
  system of record from a system of engagement.
- Choose an integration style (API-led, iPaaS, events, files) for a back-office flow and check it
  against a SaaS API quota.
- Design master data management: match rules, survivorship, golden records, and sync conflicts.
- Design joiner-mover-leaver from HR through the IdP to SaaS with SSO and SCIM, and count the gaps.
- Place search and assistants so they inherit, never widen, the permissions of their sources.

## Prerequisites

- [Integration architecture](../application-and-api-architecture/integration-architecture.md) —
  styles, API-led layers, iPaaS, and reconciliation, applied here.
- [Identity and access management](../security-architecture/identity-and-access-management.md) — SSO and joiner-mover-leaver.
- [Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md) — ownership and quality.
- [Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md) — events, contracts, and the outbox.

## The problem this solves

Money, people, suppliers, and contracts live in the back office, and its estate grew by purchase: a
finance package, a CRM, an HR suite, and a hundred SaaS tools bought on company cards, each with its
own user list, its own idea of "customer" or "employee", and its own API limits. The symptoms: the
same customer three times with three addresses, a leaver who can still sign in to the expenses tool,
month-end figures that do not match the order system, and a search box that shows documents people
should not see.

The architect's job is to draw the ownership map, connect products through supported interfaces,
make identity flow from one source, and keep every copy traceable, not to replace the products.

## What it is

**Enterprise applications** are the packaged systems that run a company's internal business
functions. The families on this page and what each typically owns:

| Family | Typical system of record for | Typical delivery today |
|---|---|---|
| ERP (enterprise resource planning) | General ledger, payables and receivables, procurement, inventory valuation, fixed assets | SaaS suite or a hosted package with heavy configuration |
| CRM (customer relationship management) | Customer interactions: cases, contacts, accounts, opportunities | SaaS |
| HRMS (human resource management system) | Workers, positions, organization, absence, compensation | SaaS; payroll often a separate provider |
| Document management (DMS) | Controlled documents: versions, metadata, retention, legal holds | SaaS or collaboration suite with records features |
| Enterprise search | Nothing: it indexes copies from the systems above | Search service with connectors |
| Workflow / BPM engine | Process instances: who must do what next, and the history of each step | Embedded in ERP and CRM, or a separate engine |
| Integration platform | Nothing durable: flows, mappings, and their run history | iPaaS, event broker, API gateway, file transfer |
| Identity provider (IdP) | Accounts, groups, authentication; sourced from HR | SaaS IdP, often synchronized with an on-premises directory |
| Enterprise assistant | Nothing: answers and proposals over the systems above | Model-backed service reading through search and system APIs |

The defining **non-functional requirements** of this "industry" differ from customer-facing systems:

| Requirement | Why it dominates in the back office |
|---|---|
| Correctness and auditability | Financial statements and payroll are produced from these systems; every change needs who, when, and why |
| Internal controls | Segregation of duties (the person who creates a supplier must not approve its payment) is checked by auditors |
| Clear data ownership | Each entity has exactly one system of record; everything else is a copy |
| Identity hygiene | Access follows HR facts within hours; leavers lose everything at once |
| Retention and legal hold | Accounting, HR, and contract records have legal retention periods; deletion can be blocked by a hold |
| Tolerance of vendor change | SaaS products release on the vendor's schedule; integrations must survive it |
| Modest availability, sharp peaks | Business-hours use, but month-end close, payroll runs, and audits are hard deadlines |

## Mental model

Think of a **town hall**. The land registry, population register, and tax office each keep one
authoritative ledger (systems of record). The front desk works from photocopies and phones the right
office for a definite answer (a system of engagement). Clerks carrying forms between offices are the
integration layer; the identity card shown at every counter is SSO. When a citizen moves house, the
population register changes first and the others follow (master data publication).

**Where the analogy breaks:** town-hall offices share one law about who owns what; enterprise
products each assume they own the customer or the employee, so you must decide ownership. And
photocopies do not change by themselves; CRM copies are edited by agents every minute.

## Key terms

| Term | Meaning on this page |
|---|---|
| System of record | The one application whose copy of an entity or attribute is authoritative (glossary term) |
| System of engagement | An application built for interactions (service, collaboration, self-service) that reads and proposes changes to records it does not own |
| Golden record | The best current version of one real-world entity, assembled from several sources by match and survivorship rules |
| Survivorship rule | The rule that picks which source's value of an attribute wins in the golden record |
| Cross-reference (xref) | The map from a golden record id to each source system's id for that entity |
| SCIM | System for Cross-domain Identity Management: a standard REST protocol and schema for creating, updating, and removing accounts in other systems (glossary term) |
| Permission trimming | Removing from search results every item the searching user may not open in the source system |
| BPMN | Business Process Model and Notation, the OMG standard notation (version 2.0.2) for process models that engines can execute |
| Subledger | Detailed records of one kind of transaction (orders, invoices) that post totals to the general ledger |

## How it works

### The reference architecture

```mermaid
flowchart TB
    subgraph ENG["Systems of engagement"]
        PORTAL["Employee portal<br/>and service desk"]
        SEARCH["Enterprise search<br/>permission-trimmed"]
        ASSIST["Enterprise assistant<br/>RAG and read tools"]
    end
    subgraph INT["Integration and process layer"]
        APIGW["API gateway<br/>system and process APIs"]
        IPAAS["iPaaS flows<br/>SaaS to SaaS"]
        BUS[("Event broker")]
        MFT["Managed file transfer<br/>bulk and EDI"]
        BPM["Workflow / BPM engine"]
        MDM[("MDM hub<br/>golden records, xref")]
    end
    subgraph SOR["Systems of record"]
        ERP["ERP<br/>finance, procurement"]
        CRM["CRM<br/>cases, contacts"]
        HR["HRMS<br/>workers"]
        DMS["Document management"]
    end
    IDP["Identity provider<br/>SSO, SCIM"]
    ENG ~~~ INT
    INT ~~~ SOR
    PORTAL & SEARCH --> APIGW
    ASSIST --> SEARCH & APIGW
    APIGW --> ERP & CRM
    IPAAS --> HR & CRM
    BUS <--> MDM
    MFT --> ERP
    BPM --> APIGW
    HR -->|"worker events"| IDP
    IDP -.->|"SSO and SCIM to every app"| SOR
```

*Figure 1. Back-office reference architecture (C4 level 2, generic). Systems of record at the
bottom, the integration layer in the middle, systems of engagement and assistants on top.*

How to read it: nothing on top writes to a system of record except through the middle layer; the
IdP, fed by the HRMS, is the one way in for people; search and the assistant own no data.

### Systems of record and systems of engagement

A **system of record** answers "what is true?": the ERP for a supplier's bank details and posted
invoices, the HRMS for who works here. It is optimized for correctness, controls, and history. A
**system of engagement** answers "what do I do next?": the CRM agent console, the employee portal, an
assistant; it combines data from several records for the user's task. The distinction (often
credited to Geoffrey Moore) tells you where rules go: validation and controls in the system of
record, convenience in the engagement layer.

Ownership is decided **per attribute**, not per entity. A customer's legal name and VAT number may
be owned by the ERP (for invoicing), their delivery address by the commerce platform (the customer
edits it), and their contact history by the CRM. Write the ownership map down; most "sync bugs" are
two systems that both believe they own the same field.

### ERP: finance and procurement

An ERP integrates finance with operations in one data model: the **chart of accounts**, cost
centres, suppliers, and items are master data; transactions (purchase orders, goods receipts,
supplier invoices, payments, journal entries) post to **subledgers** and from there to the **general
ledger**. Architectural points:

- **Post summaries, keep detail elsewhere.** High-volume platforms usually post daily summarized
  journals; order-level detail stays in a subledger, reconciled daily (worked example).
- **Controls are part of the design.** Segregation of duties, approval limits, and period locks
  must not be bypassed by integrations writing with a super-user service account.
- **Keep the core standard.** Extend beside the ERP (services that call its APIs and react to its
  events) rather than customizing inside it, or every upgrade becomes a project.
- **Period close is a peak.** Integrations must finish before close; late postings land next period.

**Procure-to-pay** is the classic ERP process: requisition, approval, purchase order, goods receipt,
supplier invoice, **three-way match** (order, receipt, and invoice agree within tolerance), payment.
Exceptions from the match go to people through a workflow (Figure 4).

### CRM: customer service and sales

A CRM holds **accounts**, **contacts**, **cases** (service requests with owner and SLA timers),
**interactions** (emails, chats, calls), and for sales, **leads** and **opportunities**. For a retailer
it is the service desk's system of engagement and the record for cases and interaction history, not
for orders or delivery status. Build the agent's "customer 360" view by calling system APIs at view
time rather than copying orders into the CRM, which would create a second, stale order database.

### HRMS: the source of truth for people

The HRMS records workers (employees and, ideally, contractors as contingent workers), positions,
reporting lines, cost centres, dates, and absence; payroll is often a separate provider fed from it.
**The HRMS drives identity**: hire, transfer, and termination events start joiner-mover-leaver, so a
person missing from it (a contractor known only from a purchase order) is a person whose access
nobody removes. **Minimize what leaves it**: HR data includes special-category data (health in
absence records), so the IdP receives only worker id, name, type, department, manager, cost centre,
location, and dates.

### Document management

A DMS stores documents with **metadata**, **versions** (check-in, check-out), **access control
lists**, **retention labels**, **legal holds** that suspend deletion, and **records declaration**
(a final version becomes immutable). It feeds search through a connector that copies text, metadata,
and ACLs. Contracts and invoices link to ERP records by id: the ERP is the record of the
transaction, the DMS the record of the evidence.

### Master data management, synchronization, and golden records

**Master data management (MDM)** keeps one consistent definition and one current version of each
shared entity. Four implementation styles are commonly distinguished:

| Style | How it works | Fits when |
|---|---|---|
| Registry | Hub stores only match results and the xref; sources keep their data | You need a consolidated view without changing source systems |
| Consolidation | Hub copies source data and builds golden records for analytics; sources unchanged | Reporting and analytics need clean entities |
| Coexistence | Hub builds golden records and publishes them back; sources may still edit | Several systems legitimately capture the same entity |
| Centralized | Entity is created and changed only in the hub; sources subscribe | One team can own the entity end to end (product, supplier) |

Building a **golden record** takes three steps: **match** (decide which source records describe the
same real-world entity, with deterministic rules such as normalized email, then probabilistic rules
that send uncertain pairs to a **data steward**), **merge** with **survivorship** rules per
attribute (source priority, most recent, most complete, or steward decision), and **publish** the
golden record and its xref so every system can find its counterpart.

**Synchronization conflicts** arise whenever two systems accept writes to the same attribute.
Options, safest first: one writer (others propose changes through it); a source-of-truth rule per
attribute; **detect** the conflict (both changed since the last sync) and send it to a steward; or
**last writer wins**, which needs trustworthy clocks and silently discards the other change. Every
sync also needs a **reconciliation job** comparing counts and hashes, because a missed event raises
no error. The mini-lab builds match, survivorship, and conflict detection.

### Integration styles in the back office

The four questions on the [integration architecture](../application-and-api-architecture/integration-architecture.md#step-1-classify-each-integration-by-four-questions)
page (latency, volume, ownership, failure behaviour) choose the style. In the back office they
usually land like this:

| Style | Back-office use | Watch out for |
|---|---|---|
| API-led (system, process, experience APIs behind a gateway) | CRM agent view calling orders and refunds; portal reading HR self-service data | SaaS rate limits; chatty calls at month-end |
| iPaaS (hosted integration flows with SaaS connectors) | HRMS to payroll, CRM to marketing tool, expense tool to ERP | Logic hidden in a vendor console; one powerful credential per connector |
| Events (broker, webhooks) | Master data changes, worker hired or terminated, invoice approved | Vendors' webhooks are often at-least-once and unordered: dedupe and reconcile |
| Files (bulk import, managed file transfer, EDI) | Daily journal to the ERP, bank statements, supplier EDI orders and invoices | Partial files, duplicates on retry, late arrival before close |

Keep an anti-corruption layer per SaaS product, list every flow in an **integration catalogue**
(owner, schema version), and reconcile any flow with a financial effect.

### Identity: SSO, SCIM, and the joiner-mover-leaver lifecycle

The lifecycle states and the federation protocols are on the
[identity and access management](../security-architecture/identity-and-access-management.md#step-2-the-identity-lifecycle-joiner-mover-leaver)
page. For an estate of SaaS products, three mechanisms do different jobs:

- **SSO (SAML 2.0 or OpenID Connect)** controls **sign-in**: a user disabled at the IdP cannot start
  a session, but the local account, its API tokens, open sessions, and the paid seat remain.
- **SCIM 2.0** (RFC 7643 schema, RFC 7644 protocol) controls the **account**: the IdP creates,
  updates (department, groups), and deactivates it, so movers lose old groups and leavers' seats free.
- **Access reviews and discovery** catch the rest: apps without SSO, local admin accounts, and OAuth
  grants users gave third-party apps.

```mermaid
flowchart TB
    HRE["HRMS event<br/>hire, transfer, terminate"] --> IDP["Identity provider<br/>account, groups, policies"]
    IDP --> C1{"Application supports"}
    C1 -->|"SSO + SCIM"| A["Account created, updated,<br/>deactivated automatically"]
    C1 -->|"SSO only"| B["Sign-in blocked at once,<br/>local account and seat remain"]
    C1 -->|"neither"| C["Manual ticket to the app owner,<br/>separate password"]
    B --> REV["Weekly reconciliation:<br/>app user list vs IdP"]
    C --> REV
    REV --> FIX["Clean-up tasks with owner<br/>and due date"]
```

*Figure 2. Joiner-mover-leaver from HR to SaaS. Only the first class of application meets an
hour-level leaver target without people; the clean-up loop is work SCIM would have done.*

### Workflow and BPM engines

A **workflow** or **BPM engine** runs long-lived process instances: it stores state, waits for people
(**human tasks** with deadlines and escalation) and systems (service tasks, messages, timers), and
audits every step. **BPMN 2.0.2** is one notation analysts and engines share (Flowable is one
open-source BPMN engine); **code-first durable execution** engines (Temporal is one example) express
the same long-running state in ordinary code.

Where should a workflow live? Inside one product (an ERP purchase approval): use the product's
workflow, which knows its data and controls. Across products and departments (supplier onboarding):
a separate engine owns the state and calls system APIs. Service-to-service with compensation: a
[saga](../distributed-systems/transactions-sagas-and-delivery-guarantees.md), better served by
durable execution. Version process definitions: instances started on version 3 finish on version 3
unless deliberately migrated.

### Enterprise search with permission trimming

Enterprise search indexes content from many sources (DMS, wiki, ticketing, CRM knowledge) through
**connectors** that copy text, metadata, and **access control lists**. The hard requirement is
**permission trimming**: a result appears only if the user can open the item in its source. Two
designs:

| | Early binding | Late binding |
|---|---|---|
| How | ACLs are indexed with each item; the query is filtered by the user's principals (user id and expanded groups) | The engine retrieves candidates, then asks each source "may this user open these items?" |
| Speed | Fast, filtering inside the index | Slow; source APIs on the query path |
| Freshness of permissions | Lags until the connector syncs the ACL change | Current |
| Typical use | Default for large corpora | Small or highly sensitive sources; or a final check on the top results |

Most designs bind early and add a late check for sensitive sources or the top results. Trimming is
real only if group expansion is right (nested groups; "everyone" audiences rarely include
contractors), the **permission-change lag** is measured, and deletions remove the text, not only hide
it.

### SaaS: sprawl and its management

Each SaaS product is a data store outside your network, an identity silo unless federated, an API
with its own limits, and a vendor releasing on its own schedule. A SaaS management practice keeps:

- **An inventory** (owner, data class, users, cost, SSO and SCIM status, renewal) fed by discovery
  from IdP sign-in logs, expense reports, and network telemetry.
- **Posture checks** on sharing settings, admin count, audit logging, and OAuth grants (SaaS
  security posture management).
- **Audit log collection** from the important products into central security monitoring (see
  [case study 07](../end-to-end-case-studies/cs-07-centralized-logging-and-security-monitoring.md)).
- **An exit plan**: data export format and frequency, and who can run it, decided before you need it.

### Enterprise assistants (reference depth)

An **enterprise assistant** answers employees' questions and prepares actions across these systems.
It is a system of engagement that owns no business data. Its architecture is covered elsewhere; the
back-office rules are:

1. **Answer from permission-trimmed retrieval**, filtering before ranking
   ([RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md); AtlasMart's
   [enterprise RAG exercise](../system-design-exercises/enterprise-rag.md);
   [case study 16](../end-to-end-case-studies/cs-16-enterprise-document-rag-with-access-control.md)).
2. **Read systems of record through tools that act as the user**, with delegated identity, never a
   shared super-user ([case study 19](../end-to-end-case-studies/cs-19-secure-mcp-server-for-enterprise-tools.md)).
3. **Write only through system APIs, controls, and approvals**, as a human would, confirming exact
   arguments ([Tools and actions](../agentic-ai/tools-and-actions.md);
   [Agent fundamentals](../agentic-ai/agent-fundamentals.md)).
4. **Treat retrieved content as data**: documents and tickets can carry injected instructions.

## Worked example: AtlasMart's back office

**Context.** Existing facts: 3,000 employees and 500 contractors (3,500 identities), 120 SaaS
applications, 40 joiners and 40 leavers a week, and a leaver's access revoked everywhere within 1
hour (the [enterprise identity brief](../system-design-exercises/cloud-and-enterprise-platform-exercises.md#enterprise-identity));
60,000 orders a day; 400 support agents; EU customer data stays in the EU region (C-4). Every other
number is labelled **assumption BO-n** (back office). The estate: a SaaS ERP in the EU region as the
record for ledger, payables, receivables, procurement, and suppliers (BO-1); a SaaS CRM for cases,
contacts, and interaction history; a SaaS HRMS for employees and, after this redesign, contractors
as contingent workers (BO-2), feeding a payroll provider nightly; a SaaS DMS for contracts, invoices,
and HR files; a SaaS workforce IdP. Commerce and the OMS (built in house) own customers and orders.

```mermaid
flowchart TB
    subgraph CORE["AtlasMart core platform"]
        OMS["OMS and commerce<br/>customers, orders, refunds"]
        LAKE[("Lakehouse<br/>order subledger detail")]
    end
    subgraph MID["Integration layer"]
        GW["API gateway<br/>orders, tracking, refunds APIs"]
        IP["iPaaS<br/>SaaS-to-SaaS flows"]
        JF["Daily journal file<br/>summarized postings"]
        MDMH[("Customer MDM<br/>golden records, xref")]
    end
    subgraph BACK["Back-office SaaS"]
        ERPB["ERP<br/>finance, procurement"]
        CRMB["CRM<br/>400 agents"]
        HRB["HRMS"]
        DMSB["DMS"]
    end
    IDPB["Workforce IdP<br/>SSO, SCIM"]
    CORE ~~~ MID
    MID ~~~ BACK
    OMS --> LAKE
    LAKE --> JF --> ERPB
    CRMB --> GW --> OMS
    OMS -->|"customer events"| MDMH
    CRMB -->|"contact changes"| MDMH
    MDMH -->|"golden record, xref"| CRMB
    HRB --> IP --> IDPB & ERPB
    IDPB -.->|"SSO, SCIM"| BACK
```

*Figure 3. AtlasMart's back office (containers). The commerce platform stays the system of record
for customers and orders; the back office receives what it needs.*

How to read it: the CRM calls order APIs instead of storing orders; the ERP gets one summarized file
a day; people enter only through HRMS events.

### Step 1 — Post orders to the ERP: per order or summarized?

The ERP plan allows 50,000 API calls a day (assumption BO-3). Per-order posting would need a sale and
a payment posting per order, `60,000 × 2 = 120,000` calls, plus refunds at 2% of orders (assumption
BO-4), `60,000 × 0.02 = 1,200`: 121,200 calls a day, 2.4 times the quota before any other
integration runs. A summarized journal posts one line per country, payment method, and VAT rate:
`6 × 4 × 3 = 72` lines a day in one file (assumption BO-5). Order-level detail stays in the
lakehouse as the **subledger**; a daily reconciliation checks order totals per dimension against the
journal, and a difference blocks the next posting and opens a finance task. The drill-down from a
journal line to its orders is a documented control for auditors.

### Step 2 — The customer golden record

Customers exist in the commerce platform (they register and edit their addresses), the CRM (agents
create contacts when an unknown person writes in), and the ERP (only for business customers that
receive invoices). Ownership per attribute:

| Attribute | System of record | Others |
|---|---|---|
| Email, name, delivery addresses | Commerce (the customer edits them) | CRM shows them; agents propose changes through the commerce API |
| VAT number, invoicing address (business customers) | ERP | Commerce shows them read-only |
| Cases, interaction history, contact preferences for service | CRM | Lakehouse copies for analysis |

MDM runs in **coexistence** style because agents legitimately create contacts for people who have
not registered. The CRM holds 1.2 million contacts (assumption BO-6); profiling finds about 6%
duplicates (BO-7), `1,200,000 × 0.06 = 72,000` records to merge. Exact matches on normalized email
merge automatically; same phone with a similar name goes to a steward. The ownership table removes
most conflicts: agents submit address changes through the commerce API, so the address has one
writer. Until that rule is live, conflicts such as the lab's (customer and agent changed the address
on consecutive days) are detected, not guessed.

### Step 3 — Joiner-mover-leaver across 120 SaaS applications

SCIM and SSO status of the 120 applications (assumption BO-8): 70 support SSO and SCIM, 35 SSO only,
15 neither. An average worker holds 11 application accounts: 7 in SCIM applications, 3 in SSO-only
ones, 1 unmanaged (assumption BO-9). For the 40 leavers a week:

`40 × 7 = 280` deactivations are automatic within minutes; `40 × 3 = 120` SSO-only accounts are
blocked but keep a seat and any API token until the weekly reconciliation; `40 × 1 = 40` manual
tickets cannot meet the 1-hour target. So `120 + 40 = 160` accounts a week sit outside the automated path. The plan: require SCIM (or an
equivalent iPaaS connector) at every renewal, move the 15 unmanaged applications to SSO or retire
them, and record **contractors as contingent workers in the HRMS** (BO-2), whose end date triggers
the leaver flow; until now they existed only on ERP purchase orders, so nothing ended their access.

### Step 4 — Invoice exceptions in a workflow

Accounts payable receives 450 supplier invoices a day from 1,200 active suppliers, and 80% pass the
three-way match automatically (assumptions BO-10, BO-11): `450 × 0.20 = 90` exceptions a day. At 30
exceptions per clerk-day (assumption BO-12) that is 3 clerk-days daily.

```mermaid
flowchart TB
    INV["Invoice received<br/>EDI or scanned to DMS"] --> M{"Three-way match<br/>within tolerance?"}
    M -->|"yes, 80%"| PAY["Scheduled for payment"]
    M -->|"no, 20%"| T["Human task: AP clerk<br/>due in 2 working days"]
    T -->|"price, quantity, or receipt"| B["Buyer or warehouse<br/>confirms, or credit note"]
    B --> AP["Approver within<br/>limit, not the buyer"]
    AP --> PAY
    T -->|"overdue"| ESC["Escalate to AP lead"]
```

*Figure 4. Supplier invoice exceptions in the ERP's own workflow, because every step uses ERP data
and controls; the approver box enforces segregation of duties.* Supplier onboarding, by contrast,
crosses procurement, finance, legal, and security, so it runs in a separate BPM engine.

### Step 5 — SaaS sprawl and the assistants

Discovery from IdP sign-in logs, expense reports, and proxy logs finds 45 applications outside the
inventory (assumption BO-13); each gets an owner and a data-protection review or is blocked. Both
assistants stay systems of engagement: the support assistant reads orders and tracking through its
tools, and the planned employee-wide assistant indexes the DMS, wiki, and HR policies with ACL sync
([enterprise RAG exercise](../system-design-exercises/enterprise-rag.md)). Neither writes to the ERP
or HRMS.

## Real-world architecture example

A typical mid-size enterprise matches Figure 1: an ERP suite receiving summarized postings; a SaaS
CRM calling system APIs for orders and billing; an HRMS feeding the IdP, which provisions by SCIM and
federates by SAML or OpenID Connect; an iPaaS plus managed file transfer for banks and EDI; an MDM
hub for customer and supplier; search with early-bound ACLs; a BPM engine for cross-department
processes; central SaaS and IdP audit logs; and assistants acting as the signed-in user.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| SaaS ERP or CRM with configuration only | Standard processes; you want vendor upgrades | The process is your differentiator and the product cannot express it |
| Extend beside the package (side-by-side services) | You need custom logic and still want upgrades | The extension needs the package's internal transactions |
| Summarized postings to the ERP | High-volume operational data; API quotas | Low volume where per-document posting gives auditors direct drill-down |
| Coexistence MDM | Several systems legitimately create the entity | One team can own the entity centrally |
| iPaaS flow | SaaS-to-SaaS with vendor connectors | Core, high-volume, or latency-critical flows; logic you must test in CI |
| Early-bound search ACLs | Large corpora, fast queries | Sources where a revoked permission must vanish within seconds |
| Assistant with write tools | Well-defined, reversible actions with approvals | Financial postings or HR changes without the product's own controls |

## Failure modes and anti-patterns

- **Two writers, one field.** Detect: reconciliation differences that reappear after every fix.
  Prevent: an attribute-level ownership map; other systems propose changes through the owner.
- **Integration as super-user.** An iPaaS connector with ERP admin rights bypasses segregation of
  duties. Detect: postings by service accounts outside expected types. Prevent: least-privilege
  integration users per flow, approvals still enforced in the product.
- **Contractors outside HR.** Detect: IdP accounts without an HRMS worker id. Prevent: contingent
  workers in the HRMS with end dates.
- **SSO mistaken for deprovisioning.** Detect: active seats for leavers in SSO-only apps. Prevent:
  SCIM in contracts; weekly reconciliation of user lists.
- **Search that leaks.** Detect: canary documents with restricted ACLs found by test users. Prevent:
  ACL sync, group mapping reviews, permission-change lag measured as an SLO.

## Security considerations

- **SaaS admin accounts** are high-value: few, phishing-resistant MFA, just-in-time where the product
  allows, and their audit logs collected centrally
  ([case study 07](../end-to-end-case-studies/cs-07-centralized-logging-and-security-monitoring.md)).
- **OAuth grants** to third-party apps can export mailboxes and files: allow consent only to
  reviewed apps.
- **Personal data** concentrates in HRMS and CRM: minimize copies and delete across copies through
  the xref ([Data security and privacy](../security-architecture/data-security-and-privacy.md));
  retention periods for accounting and HR records are legal questions: confirm them with counsel.
- **Supplier bank-detail changes** are a classic fraud path: change them only in the ERP with a second
  approver and call-back verification; alert on a change followed quickly by a payment.

## Performance, reliability, and cost

- **Performance:** SaaS quotas are the binding constraint: summarize, use bulk APIs, and keep
  non-urgent syncs away from month-end close.
- **Reliability:** queue and retry every flow, make imports idempotent (a journal file id posted
  twice is rejected), reconcile daily, and plan around vendor maintenance windows.
- **Cost:** per-seat licences dominate, so the 160 accounts a week outside SCIM are also licence
  cost; iPaaS pricing often counts flows or messages, so count them for high-volume work.

## Hands-on lab: build a golden record and catch a sync conflict

No batch lab covers master data, so this standard-library mini-lab (Python 3.14.7) matches fictional
records from three systems, applies survivorship, and flags attributes changed in two systems.

1. Save the script as `golden_record.py` and run `python3 golden_record.py`.
2. Change the address rule to `["commerce", "crm", "erp"]` and rerun. What happens to the conflict?
3. Add a rule that merges Li Chen's two records automatically. What would it risk?

```python
"""Match customer records from three systems, build golden records, flag sync conflicts."""
from difflib import SequenceMatcher

LAST_SYNC = "2026-11-15T00:00"  # last time golden records were published to all systems
# Survivorship per attribute: a source priority list, or "latest" (newest change wins).
RULES = {"email": ["commerce", "crm", "erp"], "name": ["commerce", "erp", "crm"],
         "phone": "latest", "address": "latest"}
FIELDS = ("source", "id", "email", "name", "phone", "address", "updated")
RECORDS = [  # all fictional
    ("commerce", "C-1001", "ana.ruiz@example.com", "Ana Ruiz", "555-0101", "Calle Sol 9", "2026-11-21"),
    ("crm", "K-77", " Ana.Ruiz@Example.com", "A. Ruiz", "5550101", "Calle Mayor 1", "2026-10-15"),
    ("crm", "K-78", "ana.ruiz@example.com", "Ana Ruiz", "", "Calle Luna 5", "2026-11-20"),
    ("erp", "V-3301", "ana.ruiz@example.com", "ANA RUIZ", "", "Calle Mayor 1", "2026-09-01"),
    ("commerce", "C-2002", "li.chen@example.com", "Li Chen", "555-0102", "Rue Haute 3", "2026-11-10"),
    ("crm", "K-91", "lchen@example.com", "Li Chen", "555 0102", "Rue Haute 3", "2026-11-11"),
]
email = lambda r: r["email"].strip().lower()  # noqa: E731
digits = lambda s: "".join(ch for ch in s if ch.isdigit())  # noqa: E731
similar = lambda a, b: round(SequenceMatcher(None, a.lower(), b.lower()).ratio(), 2)  # noqa: E731

recs = [dict(zip(FIELDS, r)) for r in RECORDS]
clusters, review = {}, []
for r in recs:  # rule 1: exact match on normalized email -> automatic merge
    clusters.setdefault(email(r), []).append(r)
keys = list(clusters)
for i, a in enumerate(keys):  # rule 2: same phone and similar name -> steward review only
    for b in keys[i + 1:]:
        ra, rb = clusters[a][0], clusters[b][0]
        if digits(ra["phone"]) and digits(ra["phone"]) == digits(rb["phone"]) \
                and similar(ra["name"], rb["name"]) >= 0.8:
            review.append((a, b, similar(ra["name"], rb["name"])))

for n, members in enumerate(clusters.values(), start=1):
    golden, conflicts = {}, []
    for field, rule in RULES.items():
        vals = [m for m in members if m[field].strip()]
        if rule == "latest":
            vals.sort(key=lambda m: m["updated"], reverse=True)
            recent = [m for m in vals if m["updated"] > LAST_SYNC]
            norm = digits if field == "phone" else str.strip
            if len({norm(m[field]) for m in recent}) > 1:  # changed in two systems since sync
                conflicts.append((field, " vs ".join(f"{m['source']}:{m['id']}={m[field]}"
                                                     for m in recent)))
        else:
            vals.sort(key=lambda m: rule.index(m["source"]))
        golden[field] = vals[0][field].strip() if vals else ""
    print(f"G-{n:03d} {golden['name']:<9} {email(golden):<21} phone={digits(golden['phone'])} "
          f"address={golden['address']}")
    print("      xref: " + ", ".join(f"{m['source']}:{m['id']}" for m in members))
    for field, c in conflicts:
        print(f"      CONFLICT {field}: {c} -> steward task")
for a, b, score in review:
    print(f"REVIEW possible duplicate: {a} vs {b} (name similarity {score})")
print(f"{len(recs)} source records -> {len(clusters)} golden records, {len(review)} for review")
```

Output of step 1, as run for this page:

```text
G-001 Ana Ruiz  ana.ruiz@example.com  phone=5550101 address=Calle Sol 9
      xref: commerce:C-1001, crm:K-77, crm:K-78, erp:V-3301
      CONFLICT address: commerce:C-1001=Calle Sol 9 vs crm:K-78=Calle Luna 5 -> steward task
G-002 Li Chen   li.chen@example.com   phone=5550102 address=Rue Haute 3
      xref: commerce:C-2002
G-003 Li Chen   lchen@example.com     phone=5550102 address=Rue Haute 3
      xref: crm:K-91
REVIEW possible duplicate: li.chen@example.com vs lchen@example.com (name similarity 1.0)
6 source records -> 3 golden records, 1 for review
```

??? question "Hint: reading the output"
    Two CRM contacts and an ERP record (a sole trader invoiced as a business) collapse into G-001 on
    normalized email. Both commerce and the CRM changed the address after the last sync, so the script
    refuses to settle it. Commerce-first priority removes the conflict, which is right only once agents
    can no longer edit addresses in the CRM. Auto-merging Li Chen would join two people who may share
    a household phone and a common name.

## Knowledge check

1. Why does AtlasMart post summarized journals to the ERP instead of one posting per order? Show the
   arithmetic and name the control that replaces per-order drill-down.
2. Name the four MDM styles and pick one for AtlasMart's customer entity, with the reason.
3. A leaver's account is disabled in the IdP. Which three things can survive in an SSO-only SaaS
   application?
4. When should a workflow run in the ERP's own engine, and when in a separate BPM engine?
5. Compare early and late binding for search permission trimming on speed and permission freshness.
6. State two rules that keep an enterprise assistant from widening access.

??? success "Answers"
    1. Per-order posting needs `60,000 × 2 + 1,200 = 121,200` calls a day against a 50,000 quota;
       summarized posting is 72 lines in one file. A daily reconciliation of order totals per
       dimension against journal lines, with drill-down through the lakehouse subledger.
    2. Registry, consolidation, coexistence, centralized. Coexistence: agents legitimately create
       contacts for unregistered people; the ownership table keeps one writer per attribute.
    3. The local account (and its paid seat), API tokens or personal access tokens, and sessions
       already open until they expire.
    4. In the ERP when every step uses its data and controls (invoice exceptions); in a separate
       engine when the process crosses products and departments (supplier onboarding).
    5. Early binding filters inside the index (fast) but lags until ACL sync; late binding checks the
       source at query time (current) but puts slow source APIs on the query path.
    6. Retrieve only permission-trimmed content filtered before ranking; call tools with the user's
       delegated identity (never a shared super-user); write only through system APIs with approvals.

## Architecture discussion questions

1. AtlasMart's finance team wants order-level revenue in the ERP for a new revenue-recognition rule.
   What would you change in Step 1, and what would you ask the ERP vendor first?
2. The head of service wants agents to edit customer addresses directly in the CRM because the
   commerce API is slow. What are the options, and which ownership rule would you defend?
3. The employee-wide assistant should be allowed to raise purchase requisitions. Which controls of
   procure-to-pay must it pass through, and what must it never be able to do?

## Summary

Enterprise applications are mostly bought, so the architecture lies between them. Decide the system
of record per attribute; connect products through supported interfaces in the style each flow needs,
summarizing and reconciling within SaaS quotas; run identity from the HRMS through the IdP, with SSO
for sign-in and SCIM for accounts; build golden records with explicit match and survivorship rules
and detect conflicts; put workflows where their data and controls live; and make search and
assistants inherit permissions. For AtlasMart: a 72-line daily journal instead of 121,200 API calls,
contractors in the HRMS, and 160 accounts a week found outside the automated leaver path.

## Related topics

- **Before:** [Integration architecture](../application-and-api-architecture/integration-architecture.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md);
  [Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md)
- **Alongside:** [Enterprise architecture practice](../enterprise-architecture/enterprise-architecture-practice.md);
  [Legacy modernization and migration](../enterprise-architecture/legacy-modernization-and-migration.md);
  [Cloud service and deployment models](../cloud-architecture/cloud-service-and-deployment-models.md);
  [E-commerce architecture](e-commerce.md); [RAG fundamentals](../rag-and-vector-search/rag-fundamentals.md);
  [Enterprise RAG exercise](../system-design-exercises/enterprise-rag.md);
  [Case study 07](../end-to-end-case-studies/cs-07-centralized-logging-and-security-monitoring.md);
  [Case study 14](../end-to-end-case-studies/cs-14-enterprise-api-platform.md);
  [Case study 16](../end-to-end-case-studies/cs-16-enterprise-document-rag-with-access-control.md);
  [Case study 19](../end-to-end-case-studies/cs-19-secure-mcp-server-for-enterprise-tools.md)
- **Next:** [search architecture](../emerging-architectures/search-architecture.md);
  [application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md);
  [privacy-preserving computing](../emerging-architectures/privacy-preserving-computing.md).

## References

| Source | Type | Checked |
|---|---|---|
| IETF, [RFC 7643: SCIM Core Schema](https://www.rfc-editor.org/rfc/rfc7643) and [RFC 7644: SCIM Protocol](https://www.rfc-editor.org/rfc/rfc7644) | Standard | 2026-12-12 |
| Object Management Group, [Business Process Model and Notation, version 2.0.2](https://www.omg.org/spec/BPMN/) | Standard | 2026-12-12 |
| OpenID Foundation, [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html) | Standard | 2026-12-12 |
| OASIS, [SAML 2.0 Core](https://docs.oasis-open.org/security/saml/v2.0/saml-core-2.0-os.pdf) | Standard | 2026-12-12 |
| G. Hohpe, B. Woolf, [Enterprise Integration Patterns](https://www.enterpriseintegrationpatterns.com/) | Book and pattern catalogue | 2026-12-12 |
| M. Fowler, [What do you mean by "Event-Driven"?](https://martinfowler.com/articles/201701-event-driven.html) | Article (event notification, event-carried state transfer) | 2026-12-12 |

## Review notes

- Canonical page for D26-T07. In depth: systems of record versus engagement, per-attribute
  ownership, ERP posting and controls, MDM (match, survivorship, golden record, xref, sync conflicts,
  real-run mini-lab), integration styles, SSO versus SCIM in joiner-mover-leaver, workflow placement,
  permission trimming, SaaS management. Reference depth: CRM, HRMS, DMS features, and enterprise
  assistants (deferred to the RAG and agent pages and case studies 16 and 19).
- Reused AtlasMart facts: 3,500 identities, 120 SaaS apps, 40 joiners and leavers a week, 1-hour
  leaver target, 60,000 orders a day, 400 agents, C-4. New assumptions: BO-1 SaaS ERP; BO-2
  contractors in the HRMS; BO-3 50,000 ERP calls a day; BO-4 2% refunds; BO-5 72 journal lines
  (6 × 4 × 3); BO-6 1.2M CRM contacts; BO-7 6% duplicates; BO-8 70 / 35 / 15 apps by SCIM and SSO;
  BO-9 11 accounts per worker (7 / 3 / 1); BO-10 450 invoices a day, 1,200 suppliers; BO-11 80%
  auto-match; BO-12 30 exceptions per clerk-day; BO-13 45 unsanctioned apps.
- Checks on 2026-12-12: BPMN 2.0.2 is OMG's current formal version (January 2014), confirmed in a
  browser (omg.org returns 403 to scripts); all other reference URLs returned HTTP 200. The Geoffrey
  Moore attribution is "often credited", uncited. Flowable and Temporal are neutral examples only.
  The lab ran with Python 3.14.7; output pasted unchanged.
