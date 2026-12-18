---
title: Blockchain and Web3
description: "Distributed ledgers, consensus, smart contracts, wallets, and decentralized identity as architecture, with a decision framework for when a blockchain is and is not the right tool."
domain: "Advanced and emerging architecture"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-17
coverage_ids:
  - D27-T04
prerequisites:
  - Distributed systems fundamentals, time, and coordination
  - Data security and privacy
  - Identity and access management
  - Integration architecture
tags:
  - emerging-architectures
  - blockchain
  - distributed-ledger
  - consensus
  - decentralized-identity
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Blockchain and Web3

> A blockchain is a replicated, append-only log that several parties keep together without having to
> trust any one of them to run it. That is a narrow property, and it costs throughput, privacy,
> operational effort, and the ability to undo mistakes. This page explains the moving parts
> (ledgers, consensus, smart contracts, wallets, decentralized identity) as architecture, then gives
> an honest framework for deciding whether a shared problem needs a ledger or a well-run database.

!!! abstract "Page facts"
    **Level:** Intermediate (ledgers, consensus families, contracts, and wallets: Level 1; fault
    thresholds, sizing, and tamper detection with arithmetic: Level 2; the ledger-or-database decision,
    key custody, and enterprise integration: Level 3) · **Status:** Draft · **Time:** 60-75 minutes ·
    **Last verified:** 2026-12-17

!!! note "Scope"
    This page is about architecture only. It gives no investment, token-price, or trading advice and
    does not recommend any network, token, or product. Legal questions (for example whether an
    electronic trade document has legal effect) are flagged at principle level: confirm with counsel.

## Learning objectives

After this page you should be able to:

- Explain how a distributed ledger chains blocks with hashes and replicates them, and compare public
  and permissioned ledgers.
- Compare Proof of Work, Proof of Stake, and BFT-style consensus by fault model, finality, and cost,
  and size a BFT ordering group from the number of faults to tolerate.
- Describe smart contracts, DApps, wallets, and key custody, and decentralized identifiers and
  verifiable credentials, with their main security risks.
- Decide, with a written framework, whether a multi-party problem needs a permissioned ledger or a
  shared database with signed, append-only records, and say when a blockchain is the wrong tool.

## Prerequisites

- [Distributed systems fundamentals, time, and coordination](../distributed-systems/distributed-systems-fundamentals-time-and-coordination.md#step-5-reach-consensus-when-order-matters)
  — quorums and consensus, which ledgers extend to untrusted participants.
- [Data security and privacy](../security-architecture/data-security-and-privacy.md) — hashing,
  signatures, key management, and erasure duties.
- [Identity and access management](../security-architecture/identity-and-access-management.md) — the
  enterprise identity that ledger identities must map to.
- [Integration architecture](../application-and-api-architecture/integration-architecture.md) — how a
  ledger connects to ERP and other systems of record.

## The problem this solves

Organizations that trade with each other each keep their own records: the shipper's bill of lading,
the bank's copy of the documents presented, the port's gate log. Reconciling them takes emails, PDFs,
and phone calls, and disputes turn on whose copy is right. The usual fix is a shared system run by
one party, which works when everyone trusts that party not to edit history, favour itself, or
disappear. A blockchain removes the single operator: every participant keeps a copy, new entries are
agreed by a consensus protocol, and history is chained by hashes so tampering is evident. The
architect's job is to decide whether that property is worth its costs for the problem at hand,
because a shared database with signed records solves many of the same problems more cheaply.

## What it is

A **distributed ledger** is a database replicated across several parties, where updates are agreed
by a consensus protocol rather than accepted from one primary. A **blockchain** is a distributed
ledger that groups transactions into blocks, each holding the hash of the previous block, so altering
any past block changes every later hash. NIST IR 8202 characterizes them as ledgers that
reveal and resist tampering and are kept by many parties rather than one central store, and separates
**permissionless** networks (anyone may read and write) from **permissioned** ones (participation is
limited to known organizations). **Web3** is the umbrella term for applications built on public
blockchains: smart contracts, wallets, and decentralized applications (DApps).

Maturity labels are this page's judgment as of 2026-12-17, not an industry ranking:

| Idea | Maturity | Architect's one-line view |
|---|---|---|
| Hash-chained, signed logs and transparency logs | Established | Tamper evidence without a blockchain; use them first |
| Public blockchains (as running systems) | Established | Real and operating; enterprise use is uneven and limited by privacy and governance |
| Permissioned ledgers for multi-party records | Maturing | Works where no operator is trusted; governance is the hard part |
| Smart contracts for business rules between firms | Maturing | Code becomes a shared contract; upgrades and bugs need governance |
| Decentralized identifiers and verifiable credentials | Emerging | Standards exist (VC 2.0 is a Recommendation); ecosystems are forming |

## Mental model

Picture a **ledger book with numbered, carbon-copied pages**, one copy in each member's office. A
new entry is written only when enough members agree it is valid, every entry is signed by its author,
and each page carries a fingerprint of the page before it. Nobody can quietly tear out a page: the
fingerprints stop matching, and the other copies disagree. Corrections are new entries, never
erasures.

**Where the analogy breaks:** real ledgers agree automatically by protocol, not by meeting; a
majority of colluding members *can* rewrite a shared book, and so can enough colluding validators.
Signatures prove which key signed, not which person or whether the content is true. And a carbon copy
of a mistake is still a mistake: a ledger makes bad data permanent, not correct.

## Key terms

| Term | Meaning on this page |
|---|---|
| Distributed ledger | A replicated database whose updates are agreed by consensus among several parties |
| Block / hash chain | A batch of transactions / a sequence where each entry includes the previous entry's hash (glossary: Hash chain) |
| Permissionless / permissioned | Anyone may participate / only known, admitted organizations may participate |
| Consensus | Agreement on one order of entries despite failures (glossary term); here also despite lying participants |
| Byzantine fault | A node that behaves arbitrarily: lies, equivocates, or colludes, not just crashes |
| Finality | The point after which an entry cannot be reversed: probabilistic (PoW) or explicit (BFT, PoS checkpoints) |
| Smart contract | Code deployed on a ledger and executed identically by every node that validates a transaction |
| Wallet | Software or hardware that holds private keys and signs transactions |
| Oracle | A service that brings off-ledger data (prices, events, documents) onto the ledger |
| DID | Decentralized identifier: an identifier whose control is proven cryptographically, not granted by one registry |
| Verifiable credential | A signed set of claims by an issuer about a subject, presented by a holder to a verifier |

## How it works

### Distributed ledgers and the hash chain

Each block holds a header (previous block's hash, a timestamp, a summary hash of its transactions,
usually a Merkle root) and the transactions, each signed by its submitter. Nodes validate every
transaction (signature, rules, no double spend) and every block (links to the chain they hold, agreed
by consensus). Changing an old transaction changes its block's hash, which breaks the link from the
next block, and so on to the head; honest nodes holding the original chain reject the altered copy.

```mermaid
flowchart TB
    subgraph B1["Block n"]
        H1["Header: prev hash,<br/>Merkle root, time"] ~~~ T1["Signed transactions"]
    end
    subgraph B2["Block n + 1"]
        H2["Header: hash of block n,<br/>Merkle root, time"] ~~~ T2["Signed transactions"]
    end
    subgraph B3["Block n + 2"]
        H3["Header: hash of block n + 1,<br/>Merkle root, time"] ~~~ T3["Signed transactions"]
    end
    B1 --> B2 --> B3
```

*Figure 1. Hash-linked blocks. Editing block n changes its hash, which no longer matches the copy stored in block n + 1.*

Hash chaining is not unique to blockchains. Signed, hash-chained audit logs (case study 07's
ADR-05, [Lab 22](../labs/lab-22-human-approval-for-agent-actions.md)) and Merkle-tree transparency
logs (Certificate Transparency, RFC 9162) give the same **tamper evidence** with one operator. What a
blockchain adds is **no single operator**: the order of entries is agreed by consensus among parties
who need not trust each other.

### Public and permissioned chains

| | Public (permissionless) | Permissioned (consortium or private) |
|---|---|---|
| Who validates | Anyone meeting the protocol's economic rule (work or stake) | Known organizations admitted by governance |
| Identity | Pseudonymous keys | Organizational identities from a certificate authority, mapped to enterprise IAM |
| Consensus | Proof of Work or Proof of Stake | Crash-fault (Raft) or Byzantine-fault-tolerant ordering |
| Data visibility | Everything public to everyone, forever | Restricted to members; often channels or private collections per subgroup |
| Fees | Per transaction, in the network's native token | None per transaction; members pay for their own nodes |
| Governance | Protocol community; changes by broad agreement | Consortium agreement, membership rules, upgrade votes |
| Typical fit | Open participation, public verifiability | Known parties who share records but trust no single operator |

A **private** chain run by one organization keeps the cost and drops the benefit: if one party runs
all the nodes, it can rewrite them. Use a database with an audit log instead.

### Consensus: Proof of Work, Proof of Stake, and BFT

All three answer "which entries, in what order?" under different fault models.

**Proof of Work (PoW).** Nodes compete to find a block whose hash meets a difficulty target, which
takes costly computation; the chain with the most cumulative work wins (Nakamoto, 2008). Anyone can
join, and rewriting history needs more computing power than the honest network. Finality is
**probabilistic**: each later block makes reversal less likely, so recipients wait for several
blocks. The whitepaper's own storage example assumes a block every 10 minutes. The cost is energy,
which is the security mechanism, not a side effect.

**Proof of Stake (PoS).** Validators lock up the network's token as stake; the protocol picks block
proposers and gathers votes from validators weighted by stake, and **slashes** (destroys) the stake of
validators that sign conflicting messages. Ethereum moved from PoW to PoS on 15 September 2022, and
ethereum.org states this cut its energy use by about 99.95%. Its documentation describes 12-second
slots, 32-slot epochs, and finality when checkpoints gather votes from at least two-thirds of total
stake (checked 2026-12-17); under normal operation that is about two epochs, `2 × 32 × 12 s = 768 s`,
roughly 13 minutes (arithmetic from the cited figures; the page states no duration).

**BFT-style consensus for permissioned ledgers.** With known members, classic protocols apply.
Lamport, Shostak, and Pease (1982) framed the **Byzantine generals** problem; Castro and Liskov's
PBFT (1999) made it practical: with `n = 3f + 1` nodes the protocol tolerates `f` Byzantine nodes and
commits with matching votes from a quorum of `2f + 1`. If members are trusted not to lie but may
crash, **crash-fault-tolerant** protocols such as Raft (Ongaro and Ousterhout, 2014) need only
`n = 2f + 1` and a majority. Finality is immediate once the quorum commits.

| Mechanism | Fault model | Nodes to tolerate f faults | Finality | Main cost |
|---|---|---|---|---|
| Proof of Work | Honest majority of computing power | Open set | Probabilistic, grows with depth | Energy and hardware |
| Proof of Stake | Honest two-thirds of stake | Open set | Checkpoint finality | Capital locked; slashing complexity |
| BFT (PBFT-style) | Up to f Byzantine nodes | 3f + 1 | Immediate | Message rounds grow with n; known members only |
| CFT (Raft) | Up to f crashed nodes, none lying | 2f + 1 | Immediate | Assumes no malicious member |

### Smart contracts and DApps

A **smart contract** is code stored on the ledger and executed by every validating node, so all
members get the same result without trusting one server. In a permissioned ledger such as Hyperledger
Fabric, the documentation describes an **execute-order-validate** flow (Figure 2): endorsing peers
simulate the contract, the ordering service sequences endorsed transactions into blocks without
judging them, and every peer validates endorsements and conflicts before committing (checked
2026-12-17; Fabric documents Raft as recommended for production and a BFT ordering service from
v3.0).

```mermaid
sequenceDiagram
    participant C as Member application
    participant E as Endorsing peers
    participant O as Ordering service
    participant P as All peers
    C->>E: proposal, transfer bill of lading BL-1001
    E->>E: simulate contract, check rules
    E-->>C: signed endorsements and read-write set
    C->>O: endorsed transaction
    O->>O: order into a block by consensus
    O->>P: block
    P->>P: check endorsement policy and conflicts
    P-->>C: committed or marked invalid
```

*Figure 2. Execute-order-validate in a permissioned ledger. Ordering does not interpret the transaction; every peer validates it.*

A **DApp** (decentralized application) is an ordinary front end plus a wallet that signs, one or more
contracts, and usually off-chain parts: an indexer that turns ledger events into a queryable database,
storage for large files (only their hashes go on-chain), and APIs. Architecturally the contract is a
shared, hard-to-change back end: **upgrades** need a governance process (proxy patterns on public
chains, endorsement-policy votes in consortia), and because data is replicated to every node, keep
personal data and large documents **off-chain** and store only hashes and references.

### Wallets and key custody

A **wallet** holds private keys and signs transactions; whoever holds the key controls the account,
and on public chains there is no password reset. Custody models:

- **Self-custody** (software or hardware wallet, recovery phrase): full control, full responsibility.
- **Custodial**: a provider holds keys; easier recovery, but you are back to trusting an operator.
- **Threshold or multi-signature**: several keys or key shares must cooperate, so no one device or
  person can sign alone; fits organizations with approval rules.
- **HSM-backed organizational keys**: enterprise members of a permissioned ledger keep signing keys
  in hardware security modules, with rotation and revocation through the network's certificate
  authority ([Data security and privacy](../security-architecture/data-security-and-privacy.md)).

### Decentralized identity: DIDs and verifiable credentials

**Decentralized identifiers (DIDs)** are identifiers whose controller proves control with keys listed
in a DID document; a **DID method** defines where that document lives (a ledger, a web domain, or
elsewhere), so DIDs do not require a blockchain. **Verifiable credentials (VCs)** are signed claims:
an **issuer** (say, a chamber of commerce) issues a credential to a **holder** (an exporter), who
presents it to a **verifier** (a bank), which checks the issuer's signature and status without calling
the issuer each time. On w3.org on 2026-12-17: DIDs v1.0 is a W3C Recommendation (19 July 2022);
DIDs v1.1 is a Candidate Recommendation Draft (16 December 2026); the VC Data Model 2.0 is a W3C
Recommendation (15 May 2025). The architecture questions are trust lists (which issuers count),
revocation and status checks, key rotation, and privacy (selective disclosure, avoiding correlation).

### Security: key loss, contract bugs, and oracles

- **Key loss and theft.** Lost keys mean lost control; stolen keys sign valid-looking transactions.
  Use HSMs or threshold signing, separate signing from application servers, and design recovery
  (consortium re-issuance of certificates; on public chains, social or multi-signature recovery).
- **Contract bugs.** Deployed code is hard to change and holds value or rights. The OWASP Smart
  Contract Top 10 (2025 edition, checked 2026-12-17) lists access-control flaws first and includes
  oracle manipulation, logic errors, missing input validation, and reentrancy. Mitigate with reviews,
  tests, formal checks where stakes justify them, minimal contracts, and a governed upgrade path.
- **The oracle problem.** A contract is only as trustworthy as its inputs. "Container gated in" comes
  from the port's system; a ledger records the claim faithfully, true or false. Use signed inputs from
  accountable sources, several sources where possible, and dispute processes.
- **Consensus attacks.** Public chains depend on no party controlling enough work or stake;
  permissioned ledgers on no more than `f` members colluding. Size `f` for realistic collusion.
- **Privacy and erasure.** Replicated, immutable data conflicts with deletion duties; keep personal
  data off-ledger (store a hash or salted reference, delete the off-ledger data). Confirm with counsel.

### Enterprise integration

A ledger is one more system in the integration landscape, not a replacement for it:

- **Inbound:** member systems (ERP, TMS, port community system) submit transactions through a
  gateway that maps enterprise identities to ledger identities and signs with HSM-held keys.
- **Outbound:** an event listener turns committed blocks into business events on the member's event
  bus, and an indexer keeps a queryable copy; applications read the copy, not the chain.
- **Documents:** stored in each member's document store or a shared encrypted store; the ledger holds
  hashes, versions, and who holds what right.
- **Operations:** node monitoring, certificate expiry, upgrades coordinated across members, backup
  of keys (not of the chain, which peers can re-sync), and a governance calendar.

## Worked example: Kelderbay Trade Network

**Context.** Kelderbay Trade Network (KTN) is a fictional consortium around the Port of Kelderbay:
shippers and freight forwarders, banks that finance trade with letters of credit, and the port
authority. Today bills of lading, invoices, and certificates travel as PDFs and couriered paper;
banks re-key data, and disputes ("which version of the bill of lading did you see?") take days. KTN
wants one shared, trustworthy record of trade documents and their status. The question: a
**permissioned ledger**, or a **shared database with signed, append-only records**?

| # | Assumption (this page) | Value |
|---|---|---|
| K-1 | Founding members: shippers and forwarders; banks; port authority | 5; 3; 1 (9 in all) |
| K-2 | Shipments handled through KTN per day | 1,200 |
| K-3 | Documents per shipment (bill of lading, invoice, packing list, certificates, and so on) | 8 |
| K-4 | Ledger records per document (issue, amend, endorse or accept) | 3 |
| K-5 | Peak factor (vessel arrivals) | 10× average |
| K-6 | Record size on the log (ids, document hash, signatures, metadata); documents stored off-log | 2 KB |
| K-7 | Members that may be compromised or misbehave at the same time (BFT design) | 2 |
| K-8 | Status visible to all members after a submission | ≤ 10 s |

### Step 1: the load is small

- Records: 1,200 × 8 × 3 = **28,800 a day** ÷ 86,400 ≈ **0.33/s**; peak (K-5) ≈ **3.3/s**.
- Storage: 28,800 × 2 KB = 57.6 MB a day; × 365 ≈ **21 GB a year** per copy.

Neither number decides anything: a single relational database and any permissioned ledger handle
this with room to spare. The decision rests on **trust and governance**, not throughput.

### Step 2: the decision framework

Answer the questions in order; the first "stop" decides (NIST IR 8202 also discusses when a
blockchain is worth considering).

```mermaid
flowchart TB
    Q1{"Do several organizations<br/>write shared state?"} -->|"no"| A0["Each keeps its own system;<br/>integrate by API or EDI"]
    Q1 -->|"yes"| Q2{"Will all writers accept one<br/>operator, governed and audited?"}
    Q2 -->|"yes"| A1["Shared database with signed,<br/>append-only, witnessed records"]
    Q2 -->|"no"| Q3{"Are the writers known<br/>and admitted by governance?"}
    Q3 -->|"yes"| A2["Permissioned ledger<br/>(CFT or BFT ordering)"]
    Q3 -->|"no"| A3["Public chain, accepting<br/>visibility, fees, and governance"]
```

*Figure 3. Ledger or database. Most enterprise cases stop at the second question.*

Then test the chosen option against the "wrong tool" list: a blockchain is the wrong tool when one
organization owns the data; when a trusted operator exists or can be created; when data must be
corrected or erased routinely; when the real problem is bad data at the point of entry (a ledger makes
it permanent); when every member would need to run nodes it cannot staff; or when participants' data
must stay confidential from each other and no channel design is affordable.

**KTN's answers:**

| Question | KTN's answer | Implication |
|---|---|---|
| Several writers of shared state? | Yes: 9 members issue, amend, and accept documents | A shared record is justified |
| One acceptable operator? | Shippers accept the port; two banks do not want the port to control bank records. All 9 accept a **jointly owned operating company** with an external audit and published rules | Option A is viable if governance holds |
| Tamper evidence for disputes? | Essential | Both options provide it with signatures and hash chains |
| Confidentiality between members? | Banks must not see each other's financing terms | Easy in a database (row-level access); needs channels or private collections in a ledger |
| Transfer of unique rights (title to goods)? | Wanted for electronic bills of lading later | Needs a reliable registry of who holds the title; whether either option has legal effect is a legal question: confirm with counsel |
| Can every member run nodes and keys? | Banks yes; two small forwarders no | Option B would need hosted nodes, which reintroduces operators |

### Step 3: the two designs side by side

**Option A, shared registry with signed, witnessed records.** Members submit records signed with
their HSM-held keys through a gateway. The operator appends them to a hash-chained (or Merkle-tree)
log and returns a signed **receipt**. Every minute the operator publishes a signed **checkpoint**
(sequence number and head hash); each member runs a small **witness** service that verifies the
checkpoint extends the previous one and countersigns it, and checkpoints are also timestamped by an
independent service. Documents stay in members' stores; the log holds hashes and access rules.

**Option B, permissioned ledger.** Each member runs two peers; a BFT ordering service tolerates K-7's
2 misbehaving members, so `n = 3 × 2 + 1 = 7` ordering nodes and a commit quorum of `2 × 2 + 1 = 5`;
smart contracts enforce who may issue, amend, or endorse; bank data lives in private collections.
If members were trusted not to lie, Raft with 5 ordering nodes would tolerate 2 crashes.

| Criterion | A: shared registry | B: permissioned ledger |
|---|---|---|
| Nodes to run | Operator: 3 database nodes plus gateway; members: 1 witness each (9) | 9 × 2 = 18 peers + 7 orderers = 25 nodes across members |
| Who can alter history | Nobody undetected: edits break signatures and witnessed checkpoints | Nobody while at most 2 of 7 orderers collude; every peer also checks its own copy |
| Who can censor or delay | The operator, observable through missing receipts; handled by SLA and governance | Up to 2 silent orderers cannot block a commit; 3 of 7 can stall progress |
| Rule enforcement | Operator's service, versioned and audited; members verify records afterwards | Every peer executes the contract; changes need consortium endorsement |
| Confidentiality | Row-level access in one database | Private collections or channels per subgroup |
| Erasure of personal data | Delete off-log data; log keeps hashes | Same pattern, enforced by design discipline |
| Status visible ≤ 10 s (K-8) | Yes (one write plus a receipt) | Expected; to be measured in a pilot |
| Onboarding a new member | Issue keys, add a witness | Join the network, run or host peers, update policies |

**Decision.** Phase 1 builds **Option A**: the trust problem KTN actually has (disputes over versions
and who saw what) is solved by signatures, append-only storage, and witnessed checkpoints, and the
remaining trust in the operator (availability, no censorship) is observable and governed by contract.
Option B is recorded as the target if any **revisit trigger** fires: members withdraw consent to the
operator; a legal framework for transferable trade documents requires a system no single operator
may run (confirm with counsel); or membership grows to parties across jurisdictions who will not join
the operating company. The record format, keys, and signatures are designed so the log could later be
replayed into a ledger.

### Step 4: what tamper detection looks like

The mini-lab builds a five-member slice of Option A's log. Editing a record breaks its hash; an
operator who rewrites and re-hashes everything from that record onwards still fails, because it cannot
sign as the members, and the members' witnessed head no longer matches. The toy vote shows the other
side: a majority quorum survives two crashed nodes but not three colluding liars.

## Real-world architecture example

A common shape for a multi-party record: a **gateway** per member that maps enterprise identities
(SSO, workload identity) to signing keys in an HSM; a **shared log** (registry database or
permissioned ledger) holding signed records with hashes of off-ledger documents; **witnesses or
peers** at each member that verify the log independently; an **event listener and indexer** per
member feeding ERP, TMS, and analytics; **verifiable credentials** for member and certificate
attestations; and a **governance layer**: membership agreement, rule-change process, key ceremonies,
incident and dispute procedures. Public-chain DApps add wallets on user devices, an indexer, and
off-chain storage, with the contract as the shared back end.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Shared database with signed, witnessed records | An operator acceptable to all can exist; disputes need evidence | No party or joint entity is acceptable as operator |
| Permissioned ledger, CFT ordering | Known members, no operator, members trusted not to lie | Members may be compromised or adversarial |
| Permissioned ledger, BFT ordering | Known members who may misbehave; enough members to run 3f + 1 | Few members, or members unable to run nodes |
| Public chain | Open participation and public verifiability are requirements | Confidential data, predictable costs, or deletion duties dominate |
| On-chain data | Small, non-personal facts every member must validate | Documents, personal data, anything needing erasure |
| Smart contract rules | Rules all parties must execute identically | Rules change weekly or need human judgment |
| Self-custody keys | Individuals who accept full responsibility | Organizations needing recovery and approvals (use threshold or HSM) |

## Failure modes and anti-patterns

- **Blockchain looking for a problem.** A one-organization chain or a ledger nobody else runs. Detect:
  all nodes in one account. Prevent: run the decision framework first.
- **Garbage in, forever.** Wrong data entered once is replicated and permanent. Prevent: validation
  at the gateway, correction records, accountable sources for oracle data.
- **Personal data on-chain.** Detect: names or addresses in transactions. Prevent: hashes and
  references only; data protection review.
- **Unmanaged keys.** Keys on application servers or one person's laptop. Prevent: HSM or threshold
  signing, rotation, recovery drills.
- **Immutable bug.** A contract flaw that cannot be patched. Prevent: review, tests, minimal logic, a
  governed upgrade path decided before launch.
- **Consortium without governance.** Nobody can approve an upgrade or admit a member. Prevent:
  membership agreement, voting rules, and an operating budget before go-live.

## Security considerations

- Threat-model the trust boundaries: members, the operator or orderers, gateways, oracles, and key
  custodians ([Security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md)).
- Signatures prove key possession: bind keys to organizations through a certificate authority or
  verifiable credentials, revoke on compromise, and log every signing operation.
- Gateways are high-value targets: they hold signing rights. Apply least privilege, approvals for
  high-value document types, and rate limits.
- Monitor for forks, stalled commits, missing receipts, and witness disagreements; each is a security
  signal, not just an availability one.

## Performance, reliability, and cost

- **Performance:** BFT message rounds grow with the number of ordering nodes, and PoW and PoS finality
  is minutes, not milliseconds; design user flows around "submitted" and "final" states.
- **Reliability:** a BFT group of 7 stays live with up to 2 failed nodes; Option A relies on a
  replicated database with ordinary high availability and disaster recovery, plus members' witness
  copies as independent evidence.
- **Cost:** count nodes, people, and governance across all members, not only infrastructure:
  Option B's 25 nodes sit in 9 organizations with 9 change calendars.

## Hands-on lab: a tamper-evident log and a toy commit vote

This mini-lab uses the Python standard library (Python 3.14.7). HMAC keys stand in for signatures
because the standard library has no public-key signing; real systems use public-key signatures with
keys in HSMs. Member names are fictional. The vote is a toy: it is not PBFT or Raft (no leader, no
rounds, no equivocation), only the quorum arithmetic.

1. Save the script as `ledger_lab.py` and run `python3 ledger_lab.py`.
2. Explain why case 3 fails on the signature rather than on the hash.
3. Compare cases 6 and 12, and 10 and 11: what does raising the quorum from 3 to 4 buy, and what does
   it cost?

```python
"""Hash-chained, signed append-only log with tamper detection and a toy majority-vote commit."""
import hashlib
import hmac
import json

# Stand-in for signatures: the standard library has no public-key signing, so each member gets an
# HMAC key derived from its name. Real systems use public-key signatures with keys in an HSM.
MEMBERS = ["ostrand-shipping", "velmar-bank", "port-kelderbay", "corran-freight", "tessel-bank"]
KEYS = {m: hashlib.sha256(f"lab-only-{m}".encode()).digest() for m in MEMBERS}
BANK_ONLY = {"lc-presentation"}                 # rule: only banks may append these documents


def digest(fields):
    return hashlib.sha256(json.dumps(fields, sort_keys=True).encode()).hexdigest()


def make_record(seq, prev, member, doc_type, doc_id, doc_bytes=b"", key=None, doc_hash=None):
    body = {"seq": seq, "prev": prev, "member": member, "doc_type": doc_type, "doc_id": doc_id,
            "doc_hash": doc_hash or hashlib.sha256(doc_bytes).hexdigest()}  # document stays off-log
    body["sig"] = hmac.new(key or KEYS[member], digest(body).encode(), "sha256").hexdigest()
    body["hash"] = digest(body)
    return body


def check(rec, prev_hash, seq):
    """Return None if the record is valid at this position, else the reason."""
    body = {k: v for k, v in rec.items() if k not in ("sig", "hash")}
    if rec["seq"] != seq or rec["prev"] != prev_hash:
        return "does not link to the previous record"
    if rec["hash"] != digest({**body, "sig": rec["sig"]}):
        return "hash mismatch (content changed)"
    good = hmac.new(KEYS[rec["member"]], digest(body).encode(), "sha256").hexdigest()
    if not hmac.compare_digest(rec["sig"], good):
        return "signature invalid"
    if rec["doc_type"] in BANK_ONLY and "bank" not in rec["member"]:
        return "rule violation: only banks may append " + rec["doc_type"]
    return None


def verify(chain):
    prev = "0" * 64
    for i, rec in enumerate(chain):
        if (why := check(rec, prev, i)):
            return f"FAIL at record {i}: {why}"
        prev = rec["hash"]
    return f"OK, {len(chain)} records, head {prev[:12]}"


def append(chain, *args, **kw):
    prev = chain[-1]["hash"] if chain else "0" * 64
    chain.append(make_record(len(chain), prev, *args, **kw))


log = []
append(log, "ostrand-shipping", "bill-of-lading", "BL-1001", b"BL-1001 v1: 40 pallets")
append(log, "port-kelderbay", "gate-in", "BL-1001", b"container KTNU 0001 gated in")
append(log, "corran-freight", "commercial-invoice", "INV-77", b"invoice 77 v1")
append(log, "velmar-bank", "lc-presentation", "LC-9", b"documents presented under LC-9")
append(log, "ostrand-shipping", "bill-of-lading", "BL-1001", b"BL-1001 v2: endorsed to buyer")
witness_head = log[-1]["hash"]                  # each member's witness keeps the signed head
print("1. honest log:          ", verify(log))

edited = [dict(r) for r in log]
edited[2]["doc_hash"] = hashlib.sha256(b"invoice 77 v1, amount changed").hexdigest()
print("2. edit one record:     ", verify(edited))

rewritten = [dict(r) for r in log[:2]]            # operator rewrites from record 2 and re-hashes
for r in [edited[2]] + log[3:]:                   # the operator cannot sign as the members
    append(rewritten, r["member"], r["doc_type"], r["doc_id"], doc_hash=r["doc_hash"],
           key=b"operator-key")
print("3. rewrite and re-hash: ", verify(rewritten))
print("   witness head matches?", rewritten[-1]["hash"] == witness_head)


def commit(proposal, heads, down=(), liars=(), quorum=None):
    """Each node votes on the proposal against its own head; commit if votes reach the quorum."""
    n = len(heads)
    quorum = quorum or n // 2 + 1
    votes = 0
    for node, head in heads.items():
        if node in down:
            continue
        ok = check(proposal, head["hash"], head["seq"] + 1) is None
        votes += (not ok) if node in liars else ok
    return f"{votes}/{n} yes, quorum {quorum}: {'COMMIT' if votes >= quorum else 'reject'}"


heads = {m: log[-1] for m in MEMBERS}
good = make_record(5, log[-1]["hash"], "tessel-bank", "lc-presentation", "LC-9", b"accepted")
bad = make_record(5, log[-1]["hash"], "ostrand-shipping", "lc-presentation", "LC-9", b"fake")
stale = dict(heads, **{"corran-freight": log[-2]})
print("\n4. valid record, all up:      ", commit(good, heads))
print("5. valid, one node stale:     ", commit(good, stale))
print("6. valid, two nodes down:     ", commit(good, heads, down=MEMBERS[:2]))
print("7. valid, three nodes down:   ", commit(good, heads, down=MEMBERS[:3]))
print("8. rule-breaking record:      ", commit(bad, heads))
print("9. rule-breaking, 2 liars:    ", commit(bad, heads, liars=MEMBERS[:2]))
print("10. rule-breaking, 3 liars:   ", commit(bad, heads, liars=MEMBERS[:3]))
print("11. rule-breaking, 3 liars:   ", commit(bad, heads, liars=MEMBERS[:3], quorum=4))
print("12. valid, two nodes down:    ", commit(good, heads, down=MEMBERS[:2], quorum=4))
```

Output of step 1, as run for this page:

```text
1. honest log:           OK, 5 records, head 0b4806ece1b5
2. edit one record:      FAIL at record 2: hash mismatch (content changed)
3. rewrite and re-hash:  FAIL at record 2: signature invalid
   witness head matches? False

4. valid record, all up:       5/5 yes, quorum 3: COMMIT
5. valid, one node stale:      4/5 yes, quorum 3: COMMIT
6. valid, two nodes down:      3/5 yes, quorum 3: COMMIT
7. valid, three nodes down:    2/5 yes, quorum 3: reject
8. rule-breaking record:       0/5 yes, quorum 3: reject
9. rule-breaking, 2 liars:     2/5 yes, quorum 3: reject
10. rule-breaking, 3 liars:    3/5 yes, quorum 3: COMMIT
11. rule-breaking, 3 liars:    3/5 yes, quorum 4: reject
12. valid, two nodes down:     3/5 yes, quorum 4: reject
```

??? question "Hint: reading the output"
    Case 2 changes content without re-hashing, so the stored hash no longer matches. In case 3 the
    operator re-hashes and re-links every record from the edit onwards, so the chain is internally
    consistent; it fails because the operator cannot produce the member's signature, and the
    witnesses' head differs. Cases 4-7: a majority quorum tolerates two crashed nodes of five but not
    three. A stale node simply votes no and catches up later. Cases 9-11: with quorum 3, three liars
    commit a rule-breaking record; quorum 4 stops them but (case 12) also stops progress when two
    honest nodes are down. That is the trade the `3f + 1` rule formalizes: five nodes tolerate one
    Byzantine fault, not three.

## Knowledge check

1. What property does a blockchain add to a signed, hash-chained log, and what does it cost?
2. Compare Proof of Work, Proof of Stake, and PBFT-style consensus on finality.
3. A consortium wants to tolerate 2 members that might lie. How many ordering nodes does a BFT
   protocol need, and how many matching votes commit an entry? How many nodes would Raft need for 2
   crashes?
4. Why does a private blockchain run by one organization offer no more trust than its database?
5. Give two reasons to keep documents and personal data off-chain, and what goes on-chain instead.
6. What is the oracle problem, and how does KTN's design limit it?
7. Name three conditions under which a blockchain is the wrong tool.

??? success "Answer"
    1. No single operator: the order of entries is agreed by consensus among parties who need not
       trust each other. It costs throughput, operational effort at every member, confidentiality
       work, and governance for upgrades.
    2. PoW: probabilistic, growing with the number of later blocks. PoS (Ethereum): checkpoint
       finality when two-thirds of stake votes, about two epochs normally. PBFT: immediate once 2f + 1
       nodes commit.
    3. `n = 3 × 2 + 1 = 7`, quorum `2 × 2 + 1 = 5`. Raft: `2 × 2 + 1 = 5` nodes.
    4. The organization controls every node and can rewrite all copies; there is no independent party
       to disagree.
    5. Replication to every node exposes data to all members, and immutability conflicts with
       deletion duties and correction; large documents bloat every copy. Store hashes, versions, and
       references on-chain.
    6. A ledger records off-ledger claims faithfully whether true or not. KTN accepts claims only from
       accountable, signed sources (the port for gate-in events), keeps dispute processes, and treats
       records as signed evidence of who claimed what.
    7. Any three of: one organization owns the data; a trusted operator exists or can be created; data
       must be corrected or erased routinely; the problem is bad data at entry; members cannot run
       nodes; participants' data must stay confidential and channel designs are unaffordable.

## Architecture discussion questions

1. Two KTN banks propose leaving the operating company and running their own nodes. Which revisit
   trigger is this, what would you need to know before moving to Option B, and what can be reused?
2. A regulator asks KTN to delete a forwarder's employee names from historical records. Walk through
   what happens in Option A and Option B.
3. A chamber of commerce offers certificates of origin as verifiable credentials. Where do they fit
   in KTN's flow, and which trust and revocation decisions must KTN make?

## Summary

A blockchain is a replicated, hash-chained log whose order is agreed by consensus, so that no single
operator controls history. Public chains use Proof of Work or Proof of Stake for open participation
with probabilistic or checkpoint finality; permissioned ledgers use crash- or Byzantine-fault-tolerant
ordering among known members, sized as `2f + 1` or `3f + 1`. Smart contracts make rules shared code;
wallets make key custody the user's problem; DIDs and verifiable credentials apply the same signatures
to identity. Key loss, contract bugs, oracles, and personal data are the main risks. Tamper evidence
alone does not need a blockchain: signed, append-only, witnessed records provide it. KTN's load is
3.3 records a second at peak, so the decision is about trust; with an acceptable joint operator, it
builds a shared registry first and records the triggers that would justify a permissioned ledger.

## Related topics

- **Before:** [Distributed systems fundamentals, time, and coordination](../distributed-systems/distributed-systems-fundamentals-time-and-coordination.md); [Data security and privacy](../security-architecture/data-security-and-privacy.md); [Identity and access management](../security-architecture/identity-and-access-management.md); [Integration architecture](../application-and-api-architecture/integration-architecture.md)
- **Alongside:** [Banking and finance](../industry-architectures/banking-and-finance.md) (ledgers and reconciliation); [Logistics and supply chain](../industry-architectures/logistics-and-supply-chain.md); [Case study 07](../end-to-end-case-studies/cs-07-centralized-logging-and-security-monitoring.md) (signed hash chains); [Lab 22](../labs/lab-22-human-approval-for-agent-actions.md) (hash-chained audit log); [Trade-offs, principles, ADRs, and architecture governance](../architecture-fundamentals/trade-offs-principles-adrs-and-architecture-governance.md)
- **Next:** [Privacy-preserving computing](privacy-preserving-computing.md); [Cyber resilience](cyber-resilience.md)

## References

| Source | Type | Checked |
|---|---|---|
| D. Yaga, P. Mell, N. Roby, K. Scarfone, [NIST IR 8202: Blockchain Technology Overview](https://doi.org/10.6028/NIST.IR.8202) (October 2018) | Government report | 2026-12-17 |
| S. Nakamoto, [Bitcoin: A Peer-to-Peer Electronic Cash System](https://bitcoin.org/bitcoin.pdf) (2008) | Paper (Proof of Work) | 2026-12-17 |
| ethereum.org, [Proof-of-stake](https://ethereum.org/en/developers/docs/consensus-mechanisms/pos/) and [The Merge](https://ethereum.org/en/roadmap/merge/) | Official documentation | 2026-12-17 |
| L. Lamport, R. Shostak, M. Pease, [The Byzantine Generals Problem](https://lamport.azurewebsites.net/pubs/byz.pdf) (1982) | Paper | 2026-12-17 |
| M. Castro, B. Liskov, [Practical Byzantine Fault Tolerance](https://www.usenix.org/conference/osdi-99/practical-byzantine-fault-tolerance), OSDI 1999 | Paper | 2026-12-17 |
| D. Ongaro, J. Ousterhout, [In Search of an Understandable Consensus Algorithm (Raft)](https://raft.github.io/raft.pdf) (2014) | Paper | 2026-12-17 |
| Hyperledger Fabric, [The Ordering Service](https://hyperledger-fabric.readthedocs.io/en/latest/orderer/ordering_service.html) and [Private data](https://hyperledger-fabric.readthedocs.io/en/latest/private-data/private-data.html) | Official documentation | 2026-12-17 |
| W3C, [Decentralized Identifiers (DIDs) v1.0](https://www.w3.org/TR/did-core/), [DIDs v1.1](https://www.w3.org/TR/did-1.1/), and [Verifiable Credentials Data Model v2.0](https://www.w3.org/TR/vc-data-model-2.0/) | Standards | 2026-12-17 |
| IETF, [RFC 9162: Certificate Transparency Version 2.0](https://www.rfc-editor.org/rfc/rfc9162) | Standard (Experimental; Merkle-tree transparency logs) | 2026-12-17 |
| OWASP, [Smart Contract Top 10](https://owasp.org/www-project-smart-contract-top-10/) | Security guidance (2025 edition) | 2026-12-17 |

## Review notes

- Canonical page for D27-T04. In depth: hash-chained ledgers, public versus permissioned chains,
  PoW, PoS, BFT and CFT with fault thresholds, the execute-order-validate flow, key custody, the
  ledger-or-database framework, and the KTN example with a real-run mini-lab. Shorter: DApps,
  DIDs and VCs, enterprise integration. Architecture only: no token prices, no investment advice, no
  network or product recommended; Ethereum and Hyperledger Fabric are cited as documented examples.
- New assumptions K-1 to K-8 (table; all fictional, KTN is not an AtlasMart page). Derived: 28,800
  records a day, 0.33/s average, 3.3/s peak, 57.6 MB a day, about 21 GB a year, 7 orderers with a
  quorum of 5, 25 nodes for Option B. No new AtlasMart numbers.
- Checks on 2026-12-17: w3.org shows DIDs v1.0 as a W3C Recommendation (19 July 2022), DIDs v1.1 as
  a Candidate Recommendation Draft dated 16 December 2026, and VC Data Model 2.0 as a W3C
  Recommendation (15 May 2025). ethereum.org: Merge on 15 September 2022, about 99.95% less energy,
  12 s slots, 32-slot epochs, two-thirds of stake for checkpoint finality (the two-epoch duration is
  this page's arithmetic). Fabric docs: Raft recommended, BFT ordering from v3.0, Kafka unsupported
  in v3.x. OWASP Smart Contract Top 10 2025 categories. NIST IR 8202 title, authors, and date read
  from the PDF. RFC 9162 obsoletes RFC 6962 (Experimental). All reference URLs returned HTTP 200 (NIST IR 8202 via its DOI; csrc.nist.gov returned 503 intermittently).
- Not cited: the UNCITRAL Model Law on Electronic Transferable Records page returned 403 to scripts;
  legal effect of electronic trade documents is left to counsel. The PBFT PDF on pmg.csail.mit.edu
  did not respond; the USENIX page is cited instead. Lab run with `.venv/bin/python` (Python 3.14.7).
