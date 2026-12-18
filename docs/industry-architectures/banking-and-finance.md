---
title: Banking and finance
description: "Reference architecture for banks and payment firms: core banking, double-entry ledgers, payment rails and ISO 20022, reconciliation, risk, market data, audit, compliance, HA."
domain: "Industry-specific solution architecture"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D26-T02
prerequisites:
  - Transactions, sagas, and delivery guarantees
  - Relational databases and SQL internals
  - Integration architecture
  - Compliance and regulatory frameworks
tags:
  - industry-architectures
  - banking
  - payments
  - double-entry-ledger
  - reconciliation
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Banking and finance

> A bank's systems can be old and slow and still be trusted, as long as the money always adds up.
> Lose that, and nothing else about the architecture matters. This page shows the reference shape of
> a bank or payment firm: an immutable double-entry ledger at the centre, payment rails and their
> messages around it, reconciliation as the daily proof, and the audit, security, compliance, and
> availability demands that make finance different from ordinary e-commerce.

!!! abstract "Page facts"
    **Level:** Intermediate (vocabulary and the reference shape: Level 1; posting entries, minor
    units, idempotency, and capacity arithmetic: Level 2; legacy-core strategy, unknown payment
    outcomes, hot accounts, and HA choices: Level 3) · **Status:** Draft ·
    **Time:** 60-75 minutes · **Last verified:** 2026-12-12

## Learning objectives

After this page you should be able to:

- Name a bank's defining non-functional requirements and capabilities, and sketch its reference
  architecture.
- Design a double-entry ledger: immutable journal entries, balanced postings, balances as
  projections, money in integer minor units, and idempotent posting.
- Explain card and account-to-account (including instant) payment flows and the role of ISO 20022
  messages, at principle level, including how to handle an unknown outcome.
- Design reconciliation against outside parties and choose availability strategies for a 24/7
  ledger, leaving legal judgments to counsel.

## Prerequisites

- [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md)
  — ACID, sagas, the outbox, idempotent consumers, and why exactly-once is built, not given.
- [Relational databases and SQL internals](../databases-and-storage/relational-databases-and-sql-internals.md)
  — constraints, isolation, and locking, which a ledger leans on.
- [Integration architecture](../application-and-api-architecture/integration-architecture.md) —
  files, messages, APIs, and anti-corruption layers.
- [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)
  — PCI DSS scope, GDPR, DORA, and turning obligations into controls.

## The problem this solves

A customer sends 80.00 to a friend from a phone. Within seconds the money must leave one account,
cross a payment scheme, and land in another bank, provably correct in both banks' books for years,
while replies get lost, phones retry, and the scheme's daily report disagrees with the bank's. A
design that treats a balance as a mutable number, money as floating point, or a timeout as a
failure will eventually create or destroy money, and regulators, auditors, and customers notice.

Banking architecture prevents that with an append-only **ledger** as the source of financial truth,
**idempotency** at every boundary, daily **reconciliation**, and **audit trails** for every cent.

## What it is

**Banking and finance architecture** covers retail and commercial banks, payment service providers,
card issuers and acquirers, and investment firms. Their products differ; their non-functional
requirements are stricter than most industries':

| Requirement | What it means in finance | Typical architectural consequence |
|---|---|---|
| Correctness and durability | No money created, destroyed, or lost once acknowledged | Double-entry ledger, integer amounts, constraints as arbiter, RPO 0 |
| Auditability | Who did what, when, why, and with whose approval, for years | Immutable journal, maker-checker, tamper-evident logs |
| Availability and latency | Cards and instant payments run 24/7 and answer in seconds or less | Active-active channels, careful ledger failover, precomputed state |
| Security | Fraud, insiders, organized attackers, card data | Segmentation, HSMs, strong customer authentication, least privilege |
| Regulation | Supervisors, card schemes, payment law, AML, privacy | Evidence by design, data residency, resilience testing |

**Core domain capabilities:** party management with know-your-customer checks, accounts and
products, the ledger, payments, fraud and financial-crime controls, risk, treasury and liquidity,
finance and regulatory reporting, and, for investment firms, trading and post-trade processing.

## Mental model

Think of an **old bound accounting book written in ink**. Every line names the accounts debited and
credited, and the two sides match. Nobody erases a line: a mistake is fixed by a new line that
reverses it. A balance is the running sum of an account's lines, kept in the margin but always
recomputable. Every evening the clerk compares the cash account with the bank statement.

**Where the analogy breaks:** the book had one writer. A modern ledger has thousands of concurrent
writers, retries that write the same line twice, and outside parties that keep their own books. The
ink-and-reversal discipline survives; the single clerk does not, so constraints and idempotency
keys do the work.

## Key terms

| Term | Meaning on this page |
|---|---|
| Core banking system / general ledger (GL) | The system of record for accounts and postings / the accounting view, fed by subledgers |
| Journal entry / posting | One immutable, balanced record of a financial event / one of its lines: account, debit or credit, amount |
| Minor unit | The smallest unit of a currency (a cent); amounts are stored as integers of it |
| Ledger balance / available balance | Sum of postings / what the customer may spend: ledger balance minus holds, plus any overdraft limit |
| Hold | A reservation against available balance (a card authorization, an in-flight payment), not a posting |
| Clearing / settlement | Exchanging and agreeing payment details / the actual transfer of funds between institutions |
| ISO 20022 | The international standard for financial messages, used by most modern payment schemes |
| End-to-end identification | A reference that travels unchanged with a payment, used for tracing and matching |
| Reconciliation break | A difference between two records that should agree, worked in a queue with an owner |
| Suspense account | A ledger account holding money whose destination is not yet known |
| Maker-checker | Four-eyes control: one person prepares a sensitive action, another approves it |

## How it works

### Core banking

The **core banking system** keeps accounts, product rules (interest, fees, limits), and postings.
Many banks still run a decades-old core built around a nightly **end-of-day batch** that posts the
day's transactions and accrues interest. Instant payments and card spending cannot wait for the
night, and product engines (lending schedules, deposit rules) are separating from a ledger that only
records money movements. Three strategies for an old core, in increasing risk:

1. **Wrap it:** APIs and an event stream in front of the core, so channels stop reading its files.
2. **Front it with a real-time layer:** a ledger of holds, available balances, and intraday postings
   answers "can this customer pay?" in milliseconds and feeds the core later; reconciliation between
   the two becomes mandatory.
3. **Replace it product by product,** migrating one product's accounts at a time with the strangler
   pattern ([Legacy modernization and migration](../enterprise-architecture/legacy-modernization-and-migration.md)),
   never "big bang" for a bank of any size.

### The ledger and double-entry accounting

**Double-entry** means every journal entry's debits equal its credits. With signed amounts (this
page uses debit positive, credit negative) the rule becomes: **the postings of every entry sum to
zero**, so the whole ledger sums to zero, and a non-zero total proves a bug. From the bank's side, a
customer deposit is a **liability** (money the bank owes), so crediting a customer account increases
what the bank owes them.

| Event | Debit | Credit |
|---|---|---|
| Customer receives 250.00 by instant payment | Settlement account at the scheme (asset up) 250.00 | Customer account (liability up) 250.00 |
| Customer sends 80.00 and pays a 0.50 fee | Customer account (liability down) 80.50 | Settlement account (asset down) 80.00; fee income 0.50 |
| A fee charged in error is corrected | Fee income 0.50 | Customer account 0.50, as a new reversing entry |

The rules an architect enforces:

- **Entries are immutable.** No `UPDATE` or `DELETE` on entries or postings. Corrections are new
  **reversing entries** referencing the original, so history explains itself.
- **Balances are projections.** The truth is the postings; a stored balance per account is a
  projection updated in the same transaction and recomputable by replay: event sourcing where it
  fits best ([Distributed system patterns](../software-architecture/distributed-system-patterns.md)).
- **Money is an integer of minor units plus a currency.** Binary floating point cannot represent
  0.10 exactly, so sums drift. ISO 4217 gives each currency's minor-unit digits (two for the euro,
  none for the yen, three for some dinars). Rates may carry more precision, with a documented
  rounding rule where an amount is posted.
- **Allocation never loses a cent.** 100.00 split three ways is 33.34, 33.33, 33.33 (largest
  remainder), not three times 33.33.
- **Posting is idempotent.** Each request carries an **idempotency key** from the business operation
  (a payment's end-to-end id plus the step), stored under a unique constraint in the same
  transaction as the entry, so a retry returns the original entry
  ([Lab 04](../labs/lab-04-idempotency-and-duplicates.md) shows the mechanism).
- **Entries carry two dates,** booking time and **value date** (when it counts for interest).
- **Holds are not postings.** A card authorization or in-flight payment reduces **available
  balance** through a hold; the posting happens when money moves, and the amounts can differ (fuel,
  tips, a grocery order with substitutions, as in
  [case study 05](../end-to-end-case-studies/cs-05-payment-and-order-saga-with-idempotency.md)).

```mermaid
flowchart TB
    C["Posting request<br/>idempotency key, entry lines"] --> V{"Lines sum to zero?<br/>accounts open? limits ok?"}
    V -->|"no"| R["Reject, no write"]
    V -->|"yes"| K
    subgraph TX["One ACID transaction"]
        K["Insert idempotency key<br/>(unique constraint)"] --> E["Insert journal entry<br/>and postings, append only"]
        E --> B["Update balance projections<br/>with an account version check"]
        B --> O["Insert outbox event<br/>entry.posted"]
    end
    O --> S["Relay to statements, notifications,<br/>fraud features, GL aggregation"]
```

*Figure 1. Posting one entry. A duplicate key fails the first insert and the stored entry is
returned; downstream readers see only committed entries, through the outbox.*

**Transactions and concurrency.** One entry is one local ACID transaction; the balance check and
the hold or posting lock or version-check the account's row, or two concurrent spends both pass (a
lost update; see [Lab 05](../labs/lab-05-race-condition.md)). Between ledgers in different databases
(another bank, another shard) each side posts against a **clearing or suspense account**, a saga
links the steps, and reconciliation proves they agree.

### Payment processing and gateways

A **payment hub** accepts payment orders from channels, validates them, runs controls, routes each
to a **scheme gateway**, tracks status, and asks the ledger to hold and post. Gateways translate
between the bank's canonical payment model and each scheme's format and connectivity, acting as
anti-corruption layers.

**Card payments** follow a four-party model: the cardholder's **issuer**, the merchant's
**acquirer**, the **card network** between them, and the merchant (often through a payment service
provider). A synchronous **authorization** places a hold; **clearing** later carries the final
amount and **settlement** moves net funds between banks. Card messages between processors commonly
follow ISO 8583; card data falls under PCI DSS.

```mermaid
sequenceDiagram
    participant M as Merchant and acquirer
    participant N as Card network
    participant I as Issuer processor
    participant L as Issuer ledger
    M->>N: authorization, amount 60.00
    N->>I: authorization
    I->>L: check available balance, hold 60.00
    I-->>M: approved, via the network
    Note over M,L: hours or days later
    M->>N: clearing record, final amount 57.40
    N->>I: clearing record
    I->>L: post entry 57.40, release hold
```

*Figure 2. Card payment, issuer's view. Authorization holds money, clearing moves it, and net
settlement with the network follows; unmatched holds expire under scheme rules and issuer policy.*

**Account-to-account payments** are batch credit transfers and direct debits cleared in cycles, and
**instant credit transfers** cleared and settled in seconds, around the clock. In the EU, Regulation
(EU) 2024/886 requires providers that offer euro credit transfers to offer instant ones at all
times, with funds available to the payee within 10 seconds of the payee's provider receiving the
order, plus a **verification of payee** service before the payer authorizes. Other regions have
their own schemes: read the rulebook, and confirm obligations with counsel.

**ISO 20022** is the common language: a business model and message definitions, mostly in XML.
Families have short identifiers: `pain` (customer to bank, such as `pain.001` to initiate a credit
transfer), `pacs` (bank to bank, such as `pacs.008` for a customer credit transfer and
`pacs.002` for its status), and `camt` (cash management, such as `camt.053` for an account
statement). Structured parties, remittance data, and identifiers that travel with the payment
(end-to-end id; in cross-border flows, a unique end-to-end transaction reference) are what make
automated reconciliation possible. Swift reports that cross-border payment instructions on its
network finished moving from the older MT format to ISO 20022 on 22 November 2025, with reporting
messages on later timelines.

### Real-time processing

The synchronous path (authorizations, instant payments, fraud scores) reads **precomputed state**:
available balances from the ledger, fraud features from a stream processor, limits in memory.
Statements, GL aggregation, and reporting consume the ledger's event stream asynchronously
([Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md)).
With **no batch window**, day-end close runs against a cut-off timestamp while payments continue.

### Fraud and financial-crime controls

Fraud scoring on the payment path is worked through in
[case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md). Controls
run in parallel, each with a failure policy agreed with the risk owner. Bank-specific additions:

- **Sanctions screening** of parties before a payment leaves, and **anti-money laundering (AML)
  transaction monitoring** after it, with case management for investigators.
- **Authorized push payment scams**, where customers are tricked into sending money themselves,
  matter more on instant rails, because a settled instant payment cannot simply be recalled.
  Verification of payee, behavioural signals, and friction for risky new payees help.

### Risk and liquidity

Of credit, market, liquidity, and operational risk, architecture meets two directly. **Intraday
liquidity:** instant payments settle continuously, so the settlement account at the scheme must
hold enough funds at every moment, which needs its real-time balance and alerts before it runs low. **Risk data aggregation:** the Basel Committee's BCBS 239
principles expect accurate, complete, timely, and adaptable risk data, which in practice means
governed lineage from the ledger and trading systems to risk reports
([Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md)).

### Trading and market data (reference shape)

Investment firms add a different architecture, at reference-shape depth here: feed handlers
normalize venue market data; an **order management system** holds orders and positions;
**pre-trade risk checks** (limits, price bands) gate every order synchronously; execution management
routes orders to venues, usually over the FIX family of standards (FIX Trading Community); fills
flow back; allocation, clearing, and settlement end in the same double-entry ledger as positions
and cash. Market data is a **high-volume, latest-value-wins** stream (drop stale updates rather than
queue them); orders and fills are **low-volume, never-lose** records with sequence numbers per
session. Latency needs range from microseconds for market makers to seconds for retail brokers.

### Reconciliation

**Reconciliation** compares two records that should agree and turns every difference into a
**break** with an owner and an age limit. A bank reconciles its ledger against each scheme's
settlement report, its central-bank and **nostro** account statements (accounts it holds at other
banks), card network settlement files, and its subledgers against the GL.

```mermaid
flowchart TB
    A["Ledger movements<br/>on the settlement account"] --> N["Normalize<br/>minor units, dates, ids"]
    B["Scheme settlement report"] --> N
    C["Central bank statement<br/>camt.053"] --> N
    N --> MT["Match on end-to-end id,<br/>then amount and date rules"]
    MT -->|"matched"| OK["Mark reconciled"]
    MT -->|"break"| Q["Break queue<br/>type, owner, age"]
    Q --> FIX["Correcting entry, return,<br/>or carry forward"]
```

*Figure 3. Daily reconciliation. Match on identifiers first; fuzzy amount and date rules only for
what remains.*

Break types: **missing in the ledger** (the scheme moved money the bank did not post: post to
suspense and investigate), **missing at the counterparty** (often timing, after the scheme's
cut-off: carry forward a day, then escalate), **amount mismatch** (fees, currency, partial
amounts), and **duplicates**. The control that matters is the **age of open breaks**, not the match
rate: one old unexplained break can be fraud or a lost payment.

### Integrations

A bank integrates with schemes (ISO 20022 over the scheme's network), card processors (ISO 8583 and
files), correspondent banks (Swift), fintechs and aggregators (open banking APIs, as in
[case study 14](../end-to-end-case-studies/cs-14-enterprise-api-platform.md)), credit bureaus,
and regulators; settlement reports and statements are still files with control totals. The rules of
[Integration architecture](../application-and-api-architecture/integration-architecture.md) apply
with extra force: a canonical payment model behind gateways, idempotent file loading (file id and
record count recorded first), and schema validation at the edge.

### Audit

Auditors must be able to reconstruct any balance on any past date and explain every entry: the **append-only journal** itself; entries that record who or what initiated
them, the approval for manual ones (**maker-checker**), and the source reference; a
**tamper-evident** log of privileged actions (hash chain or write-once storage, see
[Data security and privacy](../security-architecture/data-security-and-privacy.md)); and retention
set by law and counsel, which can conflict with privacy rules on deletion.

### Financial security

- **Strong customer authentication** for logins and payments, which PSD2 requires in the EU, with
  remote payment authentication bound to the amount and payee
  ([Identity and access management](../security-architecture/identity-and-access-management.md)).
- **Hardware security modules** for signing, PIN, and card-data keys; mutual TLS and signed messages
  to schemes; **segmentation** of card data, gateways, and ledger
  ([Network security architecture](../security-architecture/network-security-architecture.md)).
- **Insider controls:** maker-checker on manual entries, limits, and payee changes; just-in-time
  privileged access.

### Compliance

Principle level only; each item needs confirmation with counsel or the relevant assessor for the
firm's licences and jurisdictions.

| Obligation (publisher) | Principle | Architectural effect |
|---|---|---|
| PCI DSS v4.0.1 (PCI Security Standards Council) | Protect card data wherever it is stored, processed, or transmitted | Small card data environment, tokenization, segmentation |
| PSD2, Directive (EU) 2015/2366 | Strong customer authentication; regulated third-party access to accounts | SCA flows; consent and access APIs (case study 14) |
| Regulation (EU) 2024/886 | Euro instant payments at all times, within 10 seconds, with verification of payee | 24/7 posting path, payee-check service, no batch window |
| DORA, Regulation (EU) 2022/2554 | ICT risk management, incident reporting, resilience testing, third-party oversight | ICT provider register, tested recovery, incident pipeline |
| BCBS 239 (Basel Committee) | Accurate, complete, timely risk data aggregation and reporting | Lineage and quality controls from ledger to risk reports |
| AML and sanctions law (national, following FATF recommendations) | Know the customer, screen and monitor transactions, report suspicion | Screening on the payment path, monitoring, case management |
| Data protection (GDPR in the EU) | Lawful, minimal, secure processing; individuals' rights | Retention schedules reconciled with record-keeping duties |

Turning these into a control register: [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md).

### High availability

Channels, the payment hub, and gateways are stateless and run **active-active** across zones and
often regions ([High availability design](../reliability-and-disaster-recovery/high-availability-design.md)).
The ledger is the hard part: it needs **one serialization point per account** to stop double
spending. Common choices:

- **Single primary per partition, synchronous replica in another zone:** RPO 0 in a region;
  cross-region is synchronous (slower writes) or asynchronous with a small RPO and repair by
  reconciliation.
- **Consensus-replicated (distributed SQL) storage across three zones or regions:** RPO 0 and
  automatic failover, for a quorum round trip on every write.
- **Partition by account or customer,** so a failure or hot spot affects a slice of customers
  ([Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md)).

Never let two regions write one account's balance independently (last-write-wins on money is a
loss). DR tests must end with a ledger that sums to zero and reconciles before payments restart
([Disaster recovery strategies](../reliability-and-disaster-recovery/disaster-recovery-strategies.md)).

## Worked example: Hollin Mutual Bank adds instant payments to a batch core

Hollin Mutual Bank (fictional, `hollin.example`) is a member-owned euro-area bank whose core posts
in an end-of-day batch, yet it must send and receive euro instant payments around the clock. Every
number is a labelled Hollin assumption (HM-n) or arithmetic from one.

| # | Hollin assumption | Value |
|---|---|---|
| HM-1 | Members; current and savings accounts; debit cards | 450,000; 520,000; 300,000 |
| HM-2 | Instant payments on an ordinary day: outbound / inbound | 180,000 / 220,000 |
| HM-3 | Card clearing records posted per day | 600,000 |
| HM-4 | Other entries per day (batch transfers, direct debits, fees, interest) | 300,000 |
| HM-5 | Busiest-hour share; peak (payday) day factor; design headroom | 10%; 2.5×; 2× |
| HM-6 | Stored size: entry header / posting; index overhead | 300 B / 200 B; 2× |
| HM-7 | Retention used for sizing only (counsel decides) | 10 years |
| HM-8 | Average outbound instant payment | 120.00 EUR |
| HM-9 | Hollin's own p99 budget before an outbound payment leaves for the scheme | 1 s |
| HM-10 | Wait for a status reply before asking the scheme (check the rulebook) | 20 s |

**Decision: front the batch core with a real-time ledger** (strategy 2). It owns holds, available
balances, and intraday postings for current accounts and feeds the old core a nightly posting file;
a second reconciliation proves both agree. Core replacement comes later, product by product.

**Capacity.** Entries per ordinary day: 400,000 + 600,000 + 300,000 = **1,300,000** (at least
2,600,000 postings); average 1,300,000 ÷ 86,400 ≈ **15 entries/s**. Peak day 2.5 × 1,300,000 =
3,250,000; busiest hour 10% = 325,000 ÷ 3,600 ≈ **90 entries/s**; design 2× = **180 entries/s**,
about 360 postings and 360 balance updates per second. One well-run relational database handles
that: **volume is not the hard part of a bank ledger; correctness, availability, and audit are.**
Storage: 300 + 2 × 200 = 700 B per entry; 1,300,000 × 700 B ≈ 910 MB/day ≈ 332 GB/year,
664 GB/year with indexes, about **6.6 TB** over HM-7: the journal is partitioned by month, and old
partitions move to cheaper storage while staying queryable.

**The hot account.** Every instant payment also posts to the one settlement account: at peak
2.5 × 400,000 × 10% ÷ 3,600 ≈ **28 postings/s**, 56/s at design, all locking one balance row. Its
balance is split into 16 bucket rows (assumption) chosen by a hash of the entry id and summed on
read; customer balances stay single rows because available-balance checks need them.

**Liquidity.** Peak-hour gross outflow is 2.5 × 180,000 × 10% = 45,000 payments × 120.00 =
**5.4 million EUR per hour**; treasury keeps two hours of it (10.8 million EUR, assumption) in the
settlement account, with a real-time balance alert and a top-up procedure.

```mermaid
sequenceDiagram
    participant App as Mobile app
    participant Hub as Payment hub
    participant Led as Real-time ledger
    participant Ctl as Screening and fraud
    participant Gw as Scheme gateway
    participant Sch as Instant scheme
    App->>Hub: pay 80.00, idempotency key K, payee verified
    Hub->>Led: hold 80.50 for payment P
    Led-->>Hub: hold placed
    Hub->>Ctl: sanctions screen and fraud score, in parallel
    Ctl-->>Hub: pass
    Hub->>Gw: send P
    Gw->>Sch: pacs.008, end-to-end id E
    Sch-->>Gw: pacs.002 accepted
    Gw-->>Hub: accepted
    Hub->>Led: post entry for P, release hold, key E-settle
    Led-->>Hub: entry posted
    Hub-->>App: sent
```

*Figure 4. One outbound instant payment at Hollin. The hold protects the customer's money while
the outcome is unknown; the same key K makes an app retry harmless.*

**Latency budget (HM-9).** Validation and duplicate check 50 ms; hold 20 ms; screening (300 ms) and
fraud score (150 ms) in parallel, 300 ms; message build, signing, and send 100 ms: **470 ms** of
step p99s against the 1 s budget, kept far below the scheme's limit, which also covers the scheme
and the payee's bank.

**Unknown outcomes.** A timeout says nothing about whether the scheme received the payment. If no
`pacs.002` arrives within HM-10, the hub records the payment as `UNKNOWN`, keeps the hold (the
customer sees "pending"), sends a status request (in ISO 20022, `pacs.028`), and acts only on a
definite answer: accepted means post, rejected or not received means release. It never sends a
second payment with a new end-to-end id; anything unknown at day end is a break. The merchant-side
version, against a payment provider, is in
[case study 05](../end-to-end-case-studies/cs-05-payment-and-order-saga-with-idempotency.md).

**Nightly reconciliation.** Three-way (ledger settlement account, scheme report, central bank
`camt.053`) on end-to-end id, plus real-time ledger against old core per account. Target
(assumption): every break typed and owned by 10:00 next business day, none older than three
business days without escalation.

## Real-world architecture example

```mermaid
flowchart TB
    subgraph CH["Channels"]
        MOB["Mobile and web"] ~~~ BR["Branch, contact centre"] ~~~ OB["Open banking API"]
    end
    subgraph CORE["Orchestration and core"]
        GW["API gateway, SCA"] ~~~ HUB["Payment hub"] ~~~ LED[("Ledger: journal,<br/>holds, balances")]
    end
    subgraph SIDE["Controls, gateways, and back office"]
        CTL["Fraud, sanctions,<br/>AML, limits"] ~~~ SG["Scheme, card,<br/>correspondent gateways"] ~~~ DP[("Event log,<br/>audit archive")]
        REC["Reconciliation"] ~~~ GL["Finance GL,<br/>regulatory reporting"]
    end
    CH ~~~ CORE
    CORE ~~~ SIDE
    MOB --> GW
    OB --> GW
    GW --> HUB
    HUB --> LED
    HUB --> CTL
    HUB --> SG
    LED --> DP
    DP --> REC
    DP --> GL
```

*Figure 5. Reference architecture for a retail bank or payment firm (C4 container level). The
payment hub owns payment state and reaches schemes through gateways; the ledger is the only writer
of balances; controls run in parallel with decided fallbacks; outboxes feed an event log for
statements, reporting, and the lakehouse; reconciliation closes the loop daily.*

## Design choices and trade-offs

| Choice | Favour when | Avoid when |
|---|---|---|
| Stored balance projection updated with each entry | Available balance is checked on every payment | Internal accounts with very high posting rates (bucket or compute them) |
| Real-time ledger in front of a batch core | Instant payments are needed before the core can be replaced | The core can be replaced soon, or nobody can own a second reconciliation |
| Buy a core banking product | Standard products, limited engineering capacity | Differentiated products the vendor's model cannot express |
| Single primary with synchronous zone replica | Most banks: RPO 0 in region, simple reasoning | Multi-region writes are a hard requirement |
| Distributed SQL ledger | Automatic failover with RPO 0 across zones or regions | The write latency budget cannot absorb a quorum round trip |

## Failure modes and anti-patterns

- **Floating-point money.** Detect: breaks of 0.01. Prevent: a money type of minor units and currency.
- **Mutable balances without a journal.** Detect: a balance nobody can explain. Prevent: journal as
  truth, and a nightly job that recomputes projections and compares.
- **Timeout treated as failure.** Detect: double debits, or released payments that settled. Prevent:
  an `UNKNOWN` state, same-key retries with idempotency keys, status queries, reconciliation.
- **Hot internal account.** Detect: lock waits on one row at peak. Prevent: bucketed balances.
- **Reconciliation as a monthly spreadsheet.** Detect: breaks weeks old. Prevent: automated daily
  matching, typed breaks, owners, ageing alerts.

## Security considerations

- The ledger database is the crown jewels: no human writes, privileged reads logged, reversals and
  suspense postings monitored as insider routes ([Security operations](../security-architecture/security-operations.md)).
- Bind authentication to amount and payee, re-check limits on the server, and separate duties:
  whoever changes payee details, limits, or fraud rules does not approve the change.
- Keep card data in a minimal environment and tokenize elsewhere; the assessor confirms PCI DSS
  scope ([Data security and privacy](../security-architecture/data-security-and-privacy.md)).

## Performance, reliability, and cost

- **Performance:** posting volume is modest (Hollin: 180 entries/s at design); latency comes from
  controls and external hops, so precompute and parallelize. **Reliability:** RPO 0 for the ledger;
  a decided degraded mode per control and gateway. **Cost:** people, licences, and regulation
  dominate, not compute; 6.6 TB of journal and years of audit logs need tiered storage.

## Hands-on lab: a minimal double-entry ledger

This mini-lab builds a ledger in standard-library Python (Python 3.14.7, in-memory `sqlite3`):
balanced entries (`post` rejects one-sided ones), idempotent posting, reversal, projections checked against the journal, and a
settlement-account reconciliation. Amounts are integer cents,
debit positive, so a customer's balance (a liability) shows as negative.

1. Save the script as `mini_ledger.py`, run `python3 mini_ledger.py`, and confirm the retried
   payment posts once and the projection equals the journal.
2. Change the scheme's `E2E-002` to `-8050`. Which break type appears, and who fixes it?

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE entry (id INTEGER PRIMARY KEY, idem_key TEXT UNIQUE NOT NULL,
                    e2e_id TEXT, reverses INTEGER);
CREATE TABLE posting (entry_id INTEGER NOT NULL, account TEXT NOT NULL,
                      amount_minor INTEGER NOT NULL);   -- debit > 0, credit < 0
CREATE TABLE balance (account TEXT PRIMARY KEY, minor INTEGER NOT NULL DEFAULT 0);
INSERT INTO balance (account) VALUES ('cust:ana'), ('settle:instant'), ('income:fees');
""")


def post(idem_key, lines, e2e_id=None, reverses=None):
    """Post one balanced entry atomically; a repeated key returns the first entry."""
    if sum(amount for _, amount in lines) != 0:
        raise ValueError("debits and credits differ")
    try:
        with db:                        # one transaction: entry, postings, balance projection
            cur = db.execute("INSERT INTO entry (idem_key, e2e_id, reverses) VALUES (?, ?, ?)",
                             (idem_key, e2e_id, reverses))
            for account, amount in lines:
                db.execute("INSERT INTO posting VALUES (?, ?, ?)", (cur.lastrowid, account, amount))
                db.execute("UPDATE balance SET minor = minor + ? WHERE account = ?",
                           (amount, account))
            return cur.lastrowid, "posted"
    except sqlite3.IntegrityError:      # UNIQUE(idem_key): this request was already applied
        return db.execute("SELECT id FROM entry WHERE idem_key = ?",
                          (idem_key,)).fetchone()[0], "duplicate: original returned"


def reverse(entry_id, idem_key):
    lines = db.execute("SELECT account, -amount_minor FROM posting WHERE entry_id = ?",
                       (entry_id,)).fetchall()
    return post(idem_key, lines, reverses=entry_id)


print("0.10 + 0.20 == 0.30 as float:", 0.10 + 0.20 == 0.30, "| as cents:", 10 + 20 == 30)
print("inbound 250.00:", post("in:E2E-001", [("settle:instant", 25000), ("cust:ana", -25000)],
                              "E2E-001"))
out = [("cust:ana", 8050), ("settle:instant", -8000), ("income:fees", -50)]  # 80.00 + 0.50 fee
for attempt in (1, 2, 3):                                     # the channel retries after timeouts
    print(f"outbound try {attempt}:", post("out:E2E-002", out, "E2E-002"))
fee = post("fee:F-17", [("cust:ana", 50), ("income:fees", -50)])  # fee charged in error
print("reversal:", reverse(fee[0], "rev:F-17"))
print("late outbound 20.00:", post("out:E2E-005", [("cust:ana", 2000), ("settle:instant", -2000)],
                                   "E2E-005"))
projection = dict(db.execute("SELECT account, minor FROM balance"))
journal = dict(db.execute("SELECT account, SUM(amount_minor) FROM posting GROUP BY account"))
print("balances:", projection)
print("projection == journal replay:", projection == journal,
      "| ledger sums to zero:", sum(journal.values()) == 0)

ledger = dict(db.execute("SELECT e.e2e_id, p.amount_minor FROM entry e JOIN posting p "
                         "ON p.entry_id = e.id WHERE p.account = 'settle:instant'"))
scheme = {"E2E-001": 25000, "E2E-002": -8000, "E2E-004": 12000}   # the scheme's daily report
for ref in sorted(ledger.keys() | scheme.keys()):
    a, b = ledger.get(ref), scheme.get(ref)
    status = ("matched" if a == b else "missing in ledger" if a is None
              else "missing at scheme (timing?)" if b is None else "amount break")
    print(f"  {ref}: ledger={a} scheme={b} -> {status}")
```

Output of step 1, as run for this page:

```text
0.10 + 0.20 == 0.30 as float: False | as cents: True
inbound 250.00: (1, 'posted')
outbound try 1: (2, 'posted')
outbound try 2: (2, 'duplicate: original returned')
outbound try 3: (2, 'duplicate: original returned')
reversal: (4, 'posted')
late outbound 20.00: (5, 'posted')
balances: {'cust:ana': -14950, 'settle:instant': 15000, 'income:fees': -50}
projection == journal replay: True | ledger sums to zero: True
  E2E-001: ledger=25000 scheme=25000 -> matched
  E2E-002: ledger=-8000 scheme=-8000 -> matched
  E2E-004: ledger=None scheme=12000 -> missing in ledger
  E2E-005: ledger=-2000 scheme=None -> missing at scheme (timing?)
```

## Knowledge check

1. Why must every journal entry's postings sum to zero, and what does a non-zero ledger total prove?
2. A customer's balance is wrong. Why is "update the balance row" the wrong fix, and what is right?
3. Give two reasons money is stored as integer minor units with a currency, and say where the number
   of decimal digits comes from.
4. What is the difference between a hold and a posting? Give a card example where amounts differ.
5. An outbound instant payment times out. What does Hollin do, in order, and what does it never do?
6. Name the four reconciliation break types and the metric that matters most.

??? success "Answers"
    1. Entries move value without creating or destroying it, so if every entry sums to zero the
       ledger does too; a non-zero total proves a defect such as a one-sided write.
    2. Updating hides the error and loses history, so nobody can explain the balance. Post a
       reversing or correcting entry that references the original, approved by a second person.
    3. Binary floating point cannot represent most decimal fractions, so sums drift; integers make
       equality checks and reconciliation exact. The digit count comes from the currency (ISO 4217).
    4. A hold reduces available balance without moving money; a posting moves it. A fuel or hotel
       authorization holds an estimate, and clearing posts the final amount.
    5. Mark the payment `UNKNOWN`, keep the hold, send a status request, then post or release on a
       definite answer; unresolved items become breaks. It never releases the hold on a timeout and
       never resends with a new end-to-end id.
    6. Missing in the ledger, missing at the counterparty, amount mismatch, and duplicate; the age of
       open breaks matters most.

## Architecture discussion questions

1. Hollin's board asks whether to skip the real-time ledger and replace the core in one go before
   the instant payments deadline. What do you tell them, and which risks do you name?
2. A fintech partner wants a webhook for every posting on its customers' accounts. Where does it
   attach in Figure 5, and how do you stop it becoming a second source of truth?
3. The ledger runs on a single primary with a synchronous zone replica, and the region is lost.
   What is lost, what must be reconciled, and when may payments restart?

## Summary

Banking architecture is distributed-systems architecture with far less tolerance for being wrong.
The ledger is an append-only journal of balanced entries in integer minor units; balances are
projections; corrections are new entries; postings are idempotent. Payments run over card and
account-to-account rails, increasingly instant and in ISO 20022, through a payment hub and gateways.
Unknown outcomes are resolved, never guessed; reconciliation is the daily proof; HA protects one
serialization point per account. For Hollin, volume was small; the hard problems were the hot
settlement account, liquidity, unknown outcomes, and reconciling against the old core.

## Related topics

- **Before:** [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md);
  [Relational databases and SQL internals](../databases-and-storage/relational-databases-and-sql-internals.md);
  [Integration architecture](../application-and-api-architecture/integration-architecture.md);
  [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)
- **Alongside:** [Case study 05](../end-to-end-case-studies/cs-05-payment-and-order-saga-with-idempotency.md);
  [Case study 13](../end-to-end-case-studies/cs-13-real-time-fraud-detection-pipeline.md);
  [Case study 14](../end-to-end-case-studies/cs-14-enterprise-api-platform.md);
  [Case study 10](../end-to-end-case-studies/cs-10-multi-region-disaster-recovery.md); [E-commerce](e-commerce.md);
  [Legacy modernization and migration](../enterprise-architecture/legacy-modernization-and-migration.md);
  [Lab 04](../labs/lab-04-idempotency-and-duplicates.md); [Lab 05](../labs/lab-05-race-condition.md)
- **Next:** [real-time systems (D27-T02), blockchain and Web3 (D27-T04), cyber resilience](../emerging-architectures/cyber-resilience.md).

## References

| Source | Type | Checked |
|---|---|---|
| ISO, [ISO 4217 currency codes](https://www.iso.org/iso-4217-currency-codes.html) | Standard (currency codes and minor units) | 2026-12-12 |
| ISO 20022 Registration Authority, [iso20022.org](https://www.iso20022.org/) | Standard (financial messaging methodology and catalogue) | 2026-12-12 |
| Swift, [ISO 20022](https://www.swift.com/standards/iso-20022) | Network operator (migration status) | 2026-12-12 |
| [Regulation (EU) 2024/886](https://eur-lex.europa.eu/eli/reg/2024/886/oj) on instant credit transfers in euro | Regulation (EUR-Lex) | 2026-12-12 |
| [Directive (EU) 2015/2366](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32015L2366) (PSD2) | Directive (EUR-Lex) | 2026-12-12 |
| [Regulation (EU) 2022/2554](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32022R2554) (DORA) | Regulation (EUR-Lex) | 2026-12-12 |
| PCI Security Standards Council, [Document library](https://www.pcisecuritystandards.org/document_library/) | Standard publisher (PCI DSS v4.0.1) | 2026-12-12 |
| Basel Committee on Banking Supervision, [Principles for effective risk data aggregation and risk reporting](https://www.bis.org/publ/bcbs239.htm) (BCBS 239, 2013) | Supervisory principles | 2026-12-12 |
| FIX Trading Community, [Standards](https://www.fixtrading.org/standards/) | Standard (electronic trading messages) | 2026-12-12 |
| Martin Kleppmann, *Designing Data-Intensive Applications* (O'Reilly, 2017), chapters 7 and 11 | Book (transactions, event logs, derived state) | 2026-12-12 |

## Review notes

- Canonical page for D26-T02. In depth: the double-entry ledger (immutability, reversals,
  projections, minor units, allocation, idempotent posting, holds, two dates), the instant payment
  flow with unknown outcomes, reconciliation and break types, hot-account contention, and Hollin's
  capacity and liquidity arithmetic, with a real-run mini-lab (Python 3.14.7). Principle level:
  card four-party flow, ISO 20022 message families, ISO 8583, core-banking strategies, real-time
  processing, risk and liquidity, integrations, audit, security, compliance, and HA. Defined only:
  trading and market data (reference shape), AML and sanctions, BCBS 239. Fraud scoring is left to
  case study 13 and the merchant-side saga to case study 05.
- New assumptions: Hollin HM-1 to HM-10, 16 settlement-account balance buckets, a two-hour liquidity
  buffer (10.8 million EUR), a three-business-day break age limit. Recheck: 1,300,000 entries/day,
  15/90/180 entries/s, 910 MB/day, 6.6 TB, 28 and 56 postings/s, 5.4 million EUR/h, 470 ms.
- Checked 2026-12-12: PCI DSS v4.0.1 featured in the PCI SSC library; Regulation (EU) 2024/886 on
  EUR-Lex (10-second limit in Article 5a, all-day availability in Article 2, verification of payee
  in Article 5c); BCBS 239 title and date on bis.org; FIX standards page. Swift's statement that
  payment-instruction coexistence with MT ended on 22 November 2025 (reporting later) comes from
  Swift press and roadmap material found by search. swift.com, iso20022.org, and iso.org return 403
  to scripted requests: check those three links in a browser.
- ISO 20022 names and legal statements are principle level: schemes and counsel confirm details.
