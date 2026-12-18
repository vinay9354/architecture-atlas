---
title: Privacy-preserving computing
description: "Computing on data nobody may see: TEEs, attestation, HSMs, homomorphic encryption, MPC and private set intersection, differential privacy, federated learning, and clean rooms."
domain: "Advanced and emerging architecture"
level: Advanced
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-17
coverage_ids:
  - D27-T05
prerequisites:
  - Data security and privacy
  - Compliance and regulatory frameworks
  - Data modeling, metadata, and data governance
tags:
  - emerging-architectures
  - confidential-computing
  - differential-privacy
  - secure-computation
  - data-clean-rooms
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Privacy-preserving computing

> Encryption protects data at rest and in transit, then hands the plaintext to whatever program
> needs it. Two companies that want one joint answer, how many of my buyers saw your campaign, hit
> that limit at once: someone has to hold both lists. This page covers the technologies that shrink
> or remove that someone (trusted hardware, cryptographic protocols, and statistical noise), what
> each one protects, how mature it is, and what it costs.

!!! abstract "Page facts"
    **Level:** Advanced (what each technology protects: Level 1; differential privacy arithmetic and
    protocol costs: Level 2; choosing a trust model for a data collaboration: Level 3) ·
    **Status:** Draft · **Time:** 60-75 minutes · **Last verified:** 2026-12-17

## Learning objectives

After this page you should be able to:

- Separate input privacy (who can see the rows) from output privacy (what the answer reveals), and
  name the technologies that address each.
- Explain trusted execution environments, enclaves, attestation, and HSMs, and what they do not
  protect against.
- Describe homomorphic encryption, secure multiparty computation, and private set intersection, with
  honest notes on their cost and maturity.
- Apply the Laplace mechanism with a privacy budget, and compute the accuracy it leaves.
- Compare a clean room, private set intersection, and a TEE-based join, and defend a choice.

## Prerequisites

- [Data security and privacy](../security-architecture/data-security-and-privacy.md) — encryption
  in use, envelope encryption, HSMs, and pseudonymization versus anonymization.
- [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)
  — the GDPR obligations and the questions that go to counsel.
- [Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md)
  — ownership, classification, and lineage of the data sets being shared.

## The problem this solves

Many useful answers need data held by different owners: a retailer and a brand measuring a campaign,
hospitals pooling outcomes, banks looking for the same fraud ring. The traditional answers all leak
something. Sending one party's customer list to the other exposes every row. Hashing email addresses
first barely helps, because anyone can hash candidate addresses and compare
([Data security and privacy, step 6](../security-architecture/data-security-and-privacy.md#step-6-reduce-what-is-sensitive-tokenization-masking-pseudonymization-anonymization)).
A trusted third party works only as well as its controls. And even a perfectly protected computation
leaks through its output: a count of one is a disclosure about one person. Privacy-preserving
computing does the joint computation while revealing as little as possible, during processing and in
the result.

## What it is

**Privacy-preserving computing** (regulators such as the UK ICO say privacy-enhancing technologies,
PETs) is the set of techniques that let data be processed while limiting who can learn the inputs and
what the outputs reveal about any individual. They fall into three families:

| Family | Techniques | Protects | Trust moves to |
|---|---|---|---|
| Trusted hardware | TEEs, enclaves, confidential VMs, attestation, HSMs | Data in use, from the host operator and administrators | The hardware vendor, the attestation chain, the code you run |
| Cryptographic computation | Homomorphic encryption, secure multiparty computation, private set intersection | Inputs, from every other party | Mathematics, protocol design, implementation, sometimes non-collusion |
| Statistical output control | Differential privacy, aggregation thresholds, contribution bounds | Individuals, from whoever reads the output | Noise calibration and privacy budget accounting |

**Federated learning** and **data clean rooms** combine them. The maturity labels are this page's
judgment as of 2026-12-17, not an industry standard: **Established** (widely in production, failure
modes documented), **Maturing** (production use, but tooling, performance, or assurance still
settling; pilot first), **Emerging** (mostly research and early pilots).

| Technique | Maturity (2026-12-17) | Architect's one-line view |
|---|---|---|
| HSMs and HSM-backed key services | Established | Protect keys, not data; the anchor for key release |
| Data clean rooms with aggregation thresholds | Established | Fastest route for marketing measurement; thresholds alone do not stop differencing |
| Confidential VMs and TEEs in public cloud | Maturing | Near-native speed; trust the CPU vendor and your own code; watch side channels |
| Remote attestation as a condition for key release | Maturing | What makes a TEE verifiable to a partner; RFC 9334 gives the architecture |
| Differential privacy for published aggregates | Maturing | Mathematically sound; the hard parts are budget policy and explaining noise |
| Private set intersection (cardinality, sum) | Maturing | Good for one question asked repeatedly; input rules matter |
| Federated learning | Maturing | Moves training, not risk: updates leak and can be poisoned |
| Partially homomorphic encryption (sums) | Maturing | Practical for additions over encrypted values |
| General secure multiparty computation | Emerging | Bounded computations only; network rounds and engineering effort dominate |
| Fully homomorphic encryption, general workloads | Emerging | Thousands of times slower than plaintext per the ICO; specialist use |

## Mental model

Two shopkeepers want to know how many customers they share without showing each other their books.
Option one: both hand their books to a notary who reports only the total (a clean room). Option two:
the books go into a locked room that only a robot clerk both have inspected may enter, and the clerk
leaves with only the total (a TEE with attestation). Option three: each writes every name in a
private code, combined so that only matching names line up (private set intersection). Whichever
room is used, the notary blurs the total slightly, so nobody learns about one customer by asking with
and without that customer (differential privacy).

**Where the analogy breaks:** a robot clerk cannot be bribed but can be observed through the walls
(side channels), and an inspection is only as good as its checklist (attestation policy). A
cryptographic protocol leaks exactly what it outputs, so a careless question (the overlap of a list
of one) leaks everything.

## Key terms

| Term | Meaning on this page |
|---|---|
| Input privacy / output privacy | Who can see data during processing / what the result reveals about individuals |
| Trusted execution environment (TEE) | Hardware-isolated execution whose memory the host OS, hypervisor, and operator cannot read or change |
| Enclave / confidential VM | A TEE scoped to part of a process / a whole VM running as a TEE with CPU-encrypted memory |
| Measurement | A cryptographic hash of the code and configuration loaded into a TEE |
| Remote attestation | Hardware-signed evidence that a measurement runs in a genuine TEE, checked by a verifier |
| Homomorphic encryption (HE) | Encryption that allows computing on ciphertexts: partially, somewhat, or fully homomorphic |
| Secure multiparty computation (MPC) | Protocols in which parties compute a joint function and learn only its output |
| Private set intersection (PSI) | MPC for the intersection of two sets, or only its size (PSI cardinality) or a sum over it |
| Differential privacy (DP) | A guarantee that any output is almost equally likely with or without any one person's data |
| Epsilon (ε), privacy budget | The bound on that difference; the total ε a population may spend across releases |
| Sensitivity / contribution bounding | The largest change one person can cause in a query's answer / limiting it |
| Federated learning | Training a shared model from updates computed where the data lives |
| Data clean room | A governed environment where parties combine data under rules allowing only approved aggregate outputs |

## How it works

### Two questions: input privacy and output privacy

Every design answers two separate questions, and most failures come from answering only one.

**Figure 1 — Input privacy and output privacy.** The computation boundary protects the rows; the
output rules protect the people in them.

```mermaid
flowchart TB
    subgraph IN["Input privacy: who can see the rows?"]
        A["Party A's records"]
        B["Party B's records"]
        A ~~~ B
    end
    subgraph COMP["Computation boundary"]
        J["Join and aggregate:<br/>clean room, PSI, or TEE"]
    end
    subgraph OUT["Output privacy: what does the answer reveal?"]
        R["Output rules: thresholds,<br/>contribution bounds, DP noise"]
        PUB["Released statistics"]
        R --> PUB
    end
    A --> J
    B --> J
    J --> R
```

How to read it: TEEs, PSI, and HE live in the middle box; differential privacy and thresholds in the
bottom box. A perfect middle box with no output rules can still release "overlap: 1".

### Confidential computing and trusted execution environments

**Confidential computing**, as the Confidential Computing Consortium (CCC, a Linux Foundation
project) frames it, protects data while it is in use by processing it inside a hardware-based,
attested TEE. The CPU encrypts the TEE's memory with keys that never leave the processor and refuses
access from the host OS, the hypervisor, other tenants, and the operator's staff. Inside, code sees
plaintext and runs at close to normal speed; the ICO's TEE guidance notes there is no utility loss
from encryption or noise. What a TEE does **not** do:

- **Fix the code inside.** A bug or a logging statement in the enclave program leaks as it would
  anywhere. The program must be small, reviewed, and reproducibly built.
- **Remove side channels.** Timing and memory-access patterns have been used to extract secrets from
  TEEs; vendors patch microcode and firmware, and the ICO tells adopters to research the threats for
  each TEE type. Make patch level part of the attestation policy.
- **Remove trust.** You now trust the CPU vendor, its key infrastructure, and the attestation
  service: a smaller and different set than "the operator and all its administrators", not an empty
  one.

### Enclaves and confidential VMs

| Shape | What is protected | Change to the application | Trusted code size |
|---|---|---|---|
| Process enclave | A region of one process; the rest of the app and the OS are outside | Split the program, or run it under a library OS | Small: the enclave part |
| Confidential VM | A whole guest VM, including its OS | Little or none; deploy as a VM or confidential containers | Large: the guest OS and everything in it |
| Confidential accelerator mode | Memory and transfers of a supported GPU attached to a confidential VM | Driver and attestation setup | Adds the accelerator firmware |

The CCC lists hardware families (for example Intel TDX, AMD SEV, Arm TrustZone) and hosts
open-source projects (Enarx, Gramine, Open Enclave) that hide some differences. For a cloud architect
the common path is a provider's confidential VM or confidential container node, with attestation
evidence fed to a verifier. Supported regions, instance types, and accelerators change often: check
the provider's current documentation before designing.

### Attestation

A partner cannot see inside your TEE, so it needs evidence. The IETF RATS architecture (RFC 9334)
names the roles: an **Attester** (the TEE) produces **Evidence** signed by a hardware-rooted key; a
**Verifier** checks it against **Endorsements** (the vendor's statements about genuine hardware) and
**Reference Values** (expected measurements); a **Relying Party** acts on the **Attestation Result**.
In a privacy design the relying party is usually a key service that releases a data key only to a TEE
whose result matches policy.

**Figure 2 — Attestation-gated key release.** The partner's key reaches only the program both sides
approved.

```mermaid
sequenceDiagram
    participant W as Join program in TEE
    participant V as Attestation verifier
    participant K as Partner key service (HSM-backed)
    participant S as Encrypted input store
    W->>V: Evidence signed by hardware key (measurement, nonce)
    V->>V: Compare with endorsements and agreed reference values
    V-->>W: Signed, short-lived attestation result
    W->>K: Request data key, present attestation result
    K->>K: Policy check: approved measurement, verifier, patch level
    K-->>W: Data key wrapped to the TEE's public key
    W->>S: Read encrypted inputs
    W->>W: Decrypt, join, bound contributions, add noise
    W-->>S: Write the noisy aggregate table only
```

How to read it: the decisive control is the key service's policy. Whoever can change the approved
measurement can change what runs on the data, so that change needs both parties' approval and an
audit trail. The reference value is the hash of a reproducible build of reviewed code.

### Hardware security modules

An **HSM** is tamper-resistant hardware that generates, stores, and uses keys so they never leave it
in plaintext; cloud key services are HSM-backed, and modules are validated against FIPS 140-3 (the
KMS-HSM relationship is in
[Data security and privacy, step 3](../security-architecture/data-security-and-privacy.md#step-3-envelope-encryption-with-a-kms)).
Here the HSM is the **anchor of key release**: each party's data key is wrapped by a key in its own
HSM-backed service, where the release policy of Figure 2 runs. An HSM protects keys, not data in use:
once a key is released, the program's environment protects the plaintext.

### Homomorphic encryption

**Homomorphic encryption** lets one party compute on another party's ciphertexts and return an
encrypted result only the key holder can decrypt. **Partially homomorphic** schemes support one
operation without limit; an additive scheme lets a server sum encrypted values without seeing them,
which is practical today. **Somewhat homomorphic** schemes support addition and multiplication to a
limited depth. **Fully homomorphic encryption (FHE)** supports arbitrary computation; Gentry's 2009
thesis gave the first construction, using bootstrapping to refresh noisy ciphertexts, and
HomomorphicEncryption.org runs a community standardization effort for security parameters, APIs, and
applications.

**Honest cost note.** The ICO's PETs guidance says FHE can be "several thousand times slower than
processing plaintext" and raises communication cost, though the gap is narrowing. Ciphertexts are
much larger than plaintexts, parameters depend on the computation's depth, and comparisons, sorting,
and joins are expensive. HE alone does not join on identifiers: someone must still match records.
Use it for narrow functions (encrypted sums, scoring a simple model), not general analytics.

### Secure multiparty computation and private set intersection

**Secure multiparty computation** lets parties compute a function of their combined inputs while each
learns only the output. Building blocks include **secret sharing** (random shares that reveal nothing
alone and add up to the value), **garbled circuits**, and **oblivious transfer**. Two properties
shape every design:

- **Adversary model.** *Semi-honest* protocols assume parties follow the protocol but are curious;
  *malicious-secure* ones tolerate deviation at higher cost. Protocols run by two or three servers
  often assume the servers do not **collude**: a governance assumption, so write it into contracts
  and choose operators with different owners.
- **Cost.** Communication dominates: data volume and round trips, so latency between sites matters as
  much as CPU. The ICO calls MPC maturing and possibly unsuitable for large-scale real-time work.

**Private set intersection** is the MPC protocol most used in business. A classic construction uses
commutative blinding: each party hashes identifiers to elliptic-curve points and raises them to its
own secret exponent; because blinding commutes, values blinded by both parties match exactly when
the identifiers match. Variants output the intersection, only its size (**PSI cardinality**), or a
sum over it (PSI-sum, often with additive HE). Protocols based on oblivious transfer (Pinkas,
Schneider, and Zohner, 2016, among others) are faster for large sets.

**Figure 3 — PSI cardinality with commutative blinding.** Only blinded values cross; the shuffle hides
which of A's items matched.

```mermaid
sequenceDiagram
    participant A as Party A (secret key a)
    participant B as Party B (secret key b)
    A->>B: A's identifiers, hashed to points, blinded with a
    B->>B: Blind each again with b, then shuffle
    B-->>A: A's items, double-blinded, order hidden
    B-->>A: B's identifiers, hashed to points, blinded with b
    A->>A: Blind B's items with a, count equal values
    Note over A: A learns the overlap size only
```

How to read it: the protocol reveals exactly its output to A. That is a strength and a trap: if A
may choose its input, a list of one person reveals whether that person is in B's set. Input rules
(minimum set sizes, agreed cell definitions) and output noise are part of the design.

### Differential privacy

**Differential privacy** (Dwork, McSherry, Nissim, and Smith, 2006; textbook by Dwork and Roth) is a
property of a release mechanism, not of a data set. A mechanism is ε-differentially private if, for
any two data sets that differ in one person's data, the probability of any output changes by at most
a factor of e^ε. NIST SP 800-226 (March 2025) gives guidance for evaluating such guarantees,
including the unit of privacy (a person, not an event) and implementation pitfalls.

The **Laplace mechanism** adds noise from a Laplace distribution with scale `b = Δ / ε`, where Δ is
the query's sensitivity; for a count where each person contributes at most one, Δ = 1. The noise has
standard deviation `√2 × b`, and `P(|noise| > t) = e^(−t / b)`, so 95% of draws lie within
`b × ln 20 ≈ 3.0 × b`. Three rules make it work in a system:

1. **Bound contributions.** If one person can appear in several cells (a buyer in two categories),
   sensitivity grows with the number of cells. Assign each person to one cell, or cap and rescale.
2. **Account for every release.** Under basic **sequential composition** the ε of releases about the
   same people add up; releases over **disjoint** groups (the cells of one histogram) cost the largest
   ε among them (**parallel composition**). A budget per population and period, enforced by a service
   that refuses releases beyond it, is the architecture.
3. **Threshold on noisy values.** Rounding, clamping, and suppressing small *noisy* counts cost no
   extra privacy. Suppressing on the *true* count leaks, because suppression then depends on the data.

Use a vetted DP library in production: naive floating-point sampling of Laplace noise can leak
through its low-order bits (Mironov, 2012). The mini-lab's sampler is for learning only.

### Federated learning

**Federated learning** (McMahan and colleagues, 2017) sends the model to where the data lives, trains
locally, and returns only updates, which a coordinator averages; **cross-device** runs on many phones
or browsers, **cross-silo** across a few organizations. It keeps raw data in place, but updates can
reveal training examples, so combine it with **secure aggregation** (Bonawitz and colleagues, 2017)
and DP noise; participants can poison the model, which robust aggregation and per-participant
evaluation reduce but do not remove ([AI safety and security](../ai-security-and-governance/ai-safety-and-security.md));
and data skew, client version skew, and debugging without seeing data are the daily cost. For
AtlasMart it would fit a later joint propensity model with Pellmora; for one overlap count it is the
wrong tool.

### Data clean rooms

A **data clean room** is a governed environment, usually a data-platform feature or managed service,
where parties bring data and run only computations the rules allow:

- **Analysis rules:** approved query templates, allowed join keys and columns, no row-level output,
  and **aggregation thresholds** (no group smaller than N people).
- **Identity matching** inside the room on normalized, pseudonymized identifiers.
- **Output controls:** DP noise where offered, output review, a query log both parties can audit.
- **Activation controls:** sending an audience built in the room to an advertising platform moves
  person-level data out, so it is a separate decision with its own legal review.

Thresholds alone are weak: answers for "buyers in region X" and "buyers in region X except postcode
Y" each pass the threshold, yet their difference describes a small group. Fixed templates, query
budgets, and DP noise close that gap. A clean room is a trust model, not a technology: unless it runs
on confidential computing, the operator's platform processes both parties' pseudonymized rows.

## Worked example: AtlasMart and Pellmora Foods measure campaign reach

Pellmora Foods (fictional, `pellmora.example`) is a food brand sold on AtlasMart. It ran a four-week
campaign through its newsletter, loyalty app, and addressable advertising. Both companies want one
answer: **how many AtlasMart buyers of Pellmora products saw the campaign**, by product category and
new or returning customer. Neither will hand over its customer list, and AtlasMart's privacy team
wants the published numbers to say nothing reliable about any single person.

### Assumptions

| ID | Assumption (for this example) |
|---|---|
| PP-1 | Campaign window 28 days; about one such measurement per partner per quarter |
| PP-2 | 36,000 distinct AtlasMart customers bought a Pellmora product in the window; no other customers are uploaded |
| PP-3 | Pellmora's exposure list holds 900,000 identifiers it can tie to an email address |
| PP-4 | Join key: normalized email address; true overlap 9,000 (unknown to both; used only in the lab) |
| PP-5 | Aggregation threshold: publish a cell only if its noisy count is at least 50 |
| PP-6 | Privacy budget ε = 1.0 per partner per quarter, person-level: interim 0.25, final 0.5, reserve 0.25 |
| PP-7 | 12 cells: 6 primary categories × new or returning; each buyer in exactly one cell (primary = highest spend) |
| PP-8 | PSI throughput 10,000 curve operations per second per core (benchmark before relying on it) |

Whether Pellmora may use exposure data this way, whether the two are joint controllers, and what the
privacy notices must say are questions for counsel; the design assumes a positive answer and a DPIA
([Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md#questions-to-take-to-counsel)).

### Three ways to compute the overlap

| Criterion | A. Managed clean room | B. PSI cardinality | C. TEE-based join |
|---|---|---|---|
| Who processes rows | The operator's platform, on pseudonymized identifiers | Nobody: only blinded values cross | Only the attested program, in encrypted memory |
| Trust anchor | Operator, contract, analysis rules | Cryptography, implementation, input rules | CPU vendor, verifier, reviewed program |
| Per-cell breakdown | Query templates | One run per cell; the receiver chooses its input subsets | Inside the program |
| DP noise | Where the platform offers it; else added by the receiver | Not native: the receiver learns exact counts unless noise is added inside a larger MPC | Inside the program, before output |
| Main risk | Differencing across queries; operator access; drift to activation | A tiny input subset reveals one person; implementation bugs | Side channels; firmware bugs; a wrong measurement approved |
| Effort | Lowest if both already use the platform | Library, protocol review, input-rule enforcement | Program, reproducible build, attestation policy, two key services |
| Maturity (this page) | Established | Maturing | Maturing |

**PSI cost arithmetic.** With commutative blinding (Figure 3), each party blinds its own set and the
other's once: `2 × (36,000 + 900,000) = 1,872,000` curve operations. At 10,000 per second per core
(PP-8), `1,872,000 ÷ 10,000 ≈ 187 s` on one core, about 23 s on eight. Traffic is
`36,000 + 36,000 + 900,000 = 972,000` points; at 32 bytes per compressed point,
`972,000 × 32 B ≈ 31 MB`. Cheap enough to run per cell, but option B leaves the receiver with exact
counts and the power to choose subsets, so it needs input rules both sides enforce.

### Output rules: thresholds and differential privacy

The cells are disjoint and each person counts once, so a whole 12-cell table has sensitivity 1 and
costs one ε (parallel composition); the interim and final releases add up (sequential composition).

| Release | ε | b = 1 / ε | SD = √2 × b | 95% half-width = b × ln 20 |
|---|---|---|---|---|
| Week-2 interim | 0.25 | 4 | 5.66 | ±12 people |
| Final | 0.5 | 2 | 2.83 | ±6 people |
| Total spent | 0.75 of 1.0 (0.25 kept for one corrected re-run) | | | |

- **Accuracy.** An average cell holds `9,000 ÷ 12 = 750` exposed buyers, so ±6 is ±0.8%; the smallest
  published cell in the lab (140) is ±4.3%. A cell whose true count is 45 is usually suppressed.
- **Privacy.** Each final release changes the probability of any output by at most `e^0.5 ≈ 1.65`
  times with or without one person; the quarter's full budget bounds it at `e^1.0 ≈ 2.72`.
- **The daily request.** Pellmora's analysts ask for daily cells. Spending 0.5 over 28 days gives
  `ε = 0.5 ÷ 28 ≈ 0.018` per day, `b = 56`, and a 95% half-width of `56 × 3.0 ≈ 168` against an
  average daily cell of `750 ÷ 28 ≈ 27` buyers: noise. The answer is weekly totals at most.

### Decision

**Figure 4 — The chosen design: an attested join in AtlasMart's EU cloud region.**

```mermaid
flowchart TB
    subgraph PARTIES["Each party keeps its own key"]
        AL["AtlasMart: 36,000 buyers,<br/>encrypted, own key service"]
        PL["Pellmora: 900,000 exposures,<br/>encrypted, own key service"]
        AL ~~~ PL
    end
    VER["Attestation verifier"]
    JP["Confidential VM, reviewed program:<br/>join, one cell per buyer,<br/>Laplace noise, threshold 50,<br/>budget ledger"]
    PARTIES -->|"keys released only to<br/>the approved measurement"| JP
    VER --> PARTIES
    JP --> OUT["Noisy 12-cell table,<br/>signed, to both parties"]
```

How to read it: AtlasMart's administrators run the VM but cannot read its memory; Pellmora checks the
attestation through its own key service before releasing its key.

AtlasMart and Pellmora choose **option C**, for these reasons:

1. It gives the breakdown and adds noise **inside** the trusted boundary, so neither party sees exact
   counts, and the budget ledger is enforced by code both sides reviewed.
2. Neither list goes to a third-party platform; Pellmora does not use AtlasMart's clean-room platform,
   which removes option A's main advantage.
3. Option B is the **fallback** if Pellmora's security review rejects the CPU vendor and verifier as
   trust anchors: per-cell runs, at least 1,000 identifiers per input subset (assumption), and
   Laplace noise added by AtlasMart before sharing.
4. Data minimization holds in every option: AtlasMart uploads only the 36,000 Pellmora buyers with
   category and tenure, never order lines or addresses.

## Real-world architecture example

A common shape for a privacy-preserving collaboration platform: each party keeps raw data in its own
account and encrypts an extract under its own HSM-backed key; a **collaboration service** runs
approved programs in confidential VMs from reproducible builds whose measurements both parties sign;
an **attestation verifier** and per-party **key release policies** decide what may run; a **privacy
budget ledger** per population and period refuses releases beyond it; outputs are thresholded,
noised, signed, and logged; and an **audit log** of programs, approvals, and releases is readable by
every party. Managed clean rooms package the same pieces; cryptographic protocols replace the
confidential VM where hardware trust is not acceptable.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Managed clean room | Both parties already use the platform; standard marketing questions | The operator may not process the rows; custom logic |
| TEE-based join | Custom computation, near-native speed, noise inside the boundary | Partners reject hardware-vendor trust |
| PSI cardinality or sum | One well-defined question, repeated; no shared infrastructure | Rich breakdowns; inputs one side can shape freely |
| General MPC or FHE | High-value, bounded computations between parties that will not trust hardware | Large or real-time workloads; no cryptography engineering capacity |
| Differential privacy | Repeated or published aggregates about people | Tiny populations where noise destroys utility |
| Federated learning | Training across silos or devices where data cannot move | Simple statistics; participants that cannot be vetted |

## Failure modes and anti-patterns

- **Hashed emails as "anonymous".** Detect: a sharing design protected only by an unkeyed hash.
  Prevent: treat it as personal data; use PSI, a TEE, or a clean room.
- **Thresholds without a query budget.** Detect: many overlapping queries from one party. Prevent:
  fixed templates, per-period budgets, DP noise.
- **Suppressing or bounding wrongly.** Detect: suppression reads the raw value, or one person lands
  in several cells of a "sensitivity 1" table. Prevent: noise first, then threshold; one cell per
  person.
- **Budget reset by renaming.** Detect: the same population queried under a new data-set name.
  Prevent: key the ledger to the population and period, not the table.
- **Attesting the wrong thing.** Detect: key release that checks only "genuine TEE". Prevent: check
  the measurement of the reviewed build and minimum patch levels.
- **Debug logging inside the enclave.** Detect: plaintext rows in logs or crash dumps. Prevent:
  build-time removal of debug output; review the program as security-critical code.

## Security considerations

- **Name who is trusted** per technique: the operator (clean room), the CPU vendor and verifier
  (TEE), non-colluding servers (some MPC), or only the counterparty (two-party PSI).
- **Code is the new perimeter.** In a TEE design the program, its dependencies, and its build are the
  attack surface; apply [Infrastructure and supply-chain security](../security-architecture/infrastructure-and-supply-chain-security.md).
  Key release policy changes need two-party approval and a log both can read.
- **Use maintained libraries** for PSI, MPC, HE, and DP; hand-written noise and timing leak.
- **Legal status.** Whether outputs are anonymous and what contracts must say are counsel's
  questions; these technologies support data protection by design but do not by themselves take
  data out of the GDPR's scope ([Data security and privacy](../security-architecture/data-security-and-privacy.md)).

## Performance, reliability, and cost

- **Performance.** TEEs run near native speed plus memory-encryption and attestation overhead;
  measure on the target instance. PSI scales linearly with set sizes (187 core-seconds here); MPC is
  bound by bandwidth and round trips, FHE by computation; DP adds negligible compute.
- **Reliability.** Attestation and key services become hard dependencies: a verifier outage stops
  every run. Cache attestation results briefly, keep two verifier endpoints, and fail closed.
- **Cost.** Confidential instance pricing, protocol and attestation engineering, and clean-room
  subscriptions dominate compute. The hidden cost is the budget: spent privacy cannot be bought back.

## Hands-on lab: Laplace-mechanism counts with a privacy budget

No batch lab covers differential privacy, so this mini-lab reproduces the worked example's output
rules with the Python standard library (Python 3.14.7). Counts are synthetic (PP-4, PP-7); the
sampler is for learning, not production.

1. Save the script as `dp_counts.py` and run `python3 dp_counts.py`.
2. Compare the first lines with the worked example's table, and the final errors with ±6.
3. Explain why the daily releases are refused, and what they would have been worth.
4. Change `release` to threshold the true count instead, and explain why that leaks.

```python
"""Laplace-mechanism counts with a privacy budget (Python standard library only)."""
import math
import random

# Exposed buyers per cell: synthetic ground truth (PP-4, PP-7). One cell per buyer: sensitivity 1.
TRUE = {
    ("cereals", "new"): 620, ("cereals", "returning"): 2_150,
    ("snacks", "new"): 480, ("snacks", "returning"): 1_720,
    ("drinks", "new"): 390, ("drinks", "returning"): 1_460,
    ("sauces", "new"): 210, ("sauces", "returning"): 760,
    ("plant-based", "new"): 245, ("plant-based", "returning"): 780,
    ("baby food", "new"): 45, ("baby food", "returning"): 140,
}
THRESHOLD, BUDGET = 50, 1.0     # noisy-count threshold (PP-5); epsilon per quarter (PP-6)


class Accountant:
    """Basic sequential composition: the epsilons of all releases add up."""

    def __init__(self, total):
        self.total, self.spent = total, 0.0

    def charge(self, label, eps):
        if self.spent + eps > self.total + 1e-9:
            raise RuntimeError(f"{label} needs eps={eps:.3f}; "
                               f"only {self.total - self.spent:.3f} of {self.total} left")
        self.spent += eps


def laplace(rng, b):
    """Laplace(0, b) as the difference of two exponentials with mean b."""
    return rng.expovariate(1 / b) - rng.expovariate(1 / b)


def release(acct, label, eps, rng):
    acct.charge(label, eps)                      # refuse before touching the data
    noisy = {cell: round(n + laplace(rng, 1 / eps)) for cell, n in TRUE.items()}
    return {cell: (v if v >= THRESHOLD else "supp.") for cell, v in noisy.items()}


rng = random.Random(2026)
for eps in (0.25, 0.5):
    b = 1 / eps
    print(f"eps={eps}: b={b:.0f}, SD={math.sqrt(2) * b:.2f}, 95% half-width={b * math.log(20):.2f}")
hits = sum(abs(laplace(rng, 2.0)) <= 2.0 * math.log(20) for _ in range(100_000))
print(f"empirical share within +/-5.99 at eps=0.5: {hits / 100_000:.3f}")

acct = Accountant(BUDGET)
interim = release(acct, "week-2 interim", 0.25, rng)
final = release(acct, "final report", 0.50, rng)
print(f"\nspent {acct.spent:.2f} of {BUDGET}")
print(f"{'cell':<26}{'true':>6}{'interim':>9}{'final':>7}{'error':>7}")
for cell, n in TRUE.items():
    err = f"{final[cell] - n:+d}" if final[cell] != "supp." else "-"
    print(f"{' / '.join(cell):<26}{n:>6}{interim[cell]:>9}{final[cell]:>7}{err:>7}")

try:
    release(acct, "28 daily releases at eps=0.5/28 each", 0.50, rng)
except RuntimeError as exc:
    print(f"\nrefused: {exc}")
b_day = 28 / 0.5
print(f"daily cells: b={b_day:.0f}, 95% half-width {b_day * math.log(20):.0f} "
      f"against an average daily cell of {9_000 / 12 / 28:.1f}")
```

Output of step 1, as run for this page:

```text
eps=0.25: b=4, SD=5.66, 95% half-width=11.98
eps=0.5: b=2, SD=2.83, 95% half-width=5.99
empirical share within +/-5.99 at eps=0.5: 0.950

spent 0.75 of 1.0
cell                        true  interim  final  error
cereals / new                620      625    623     +3
cereals / returning         2150     2156   2154     +4
snacks / new                 480      477    477     -3
snacks / returning          1720     1721   1715     -5
drinks / new                 390      388    393     +3
drinks / returning          1460     1461   1461     +1
sauces / new                 210      209    214     +4
sauces / returning           760      761    764     +4
plant-based / new            245      248    243     -2
plant-based / returning      780      797    780     +0
baby food / new               45    supp.  supp.      -
baby food / returning        140      141    141     +1

refused: 28 daily releases at eps=0.5/28 each needs eps=0.500; only 0.250 of 1.0 left
daily cells: b=56, 95% half-width 168 against an average daily cell of 26.8
```

??? question "Hint: reading the output"
    Final errors stay within ±6, as the ε = 0.5 row predicts. One interim cell (plant-based /
    returning, +17) falls outside its ±12 band: about one cell in twenty will. Baby food / new (true
    45) is suppressed twice. A threshold on the true count makes a cell's presence depend on one
    person crossing 50, with no noise covering it.

## Knowledge check

1. What is the difference between input privacy and output privacy? Name one technique for each.
2. A partner asks: "Your TEE is in your own cloud account; why should we trust it?" What must your
   answer contain?
3. Why is an unkeyed hash of each email address not a private way to find an overlap?
4. In PSI cardinality, what can the receiving party learn if it may choose its input freely, and how
   do you prevent it?
5. Compute the 95% half-width of Laplace noise for a count at ε = 0.2, and the factor e^ε.
6. Why does a 12-cell histogram cost one ε, while an interim and a final release cost the sum?
7. What does a clean room's aggregation threshold protect against, and what does it not?

??? success "Answers"
    1. Input privacy limits who sees rows during processing (TEE, PSI, MPC, HE); output privacy
       limits what results reveal about individuals (differential privacy, thresholds).
    2. Hardware-signed attestation evidence, checked by a verifier against the measurement of a
       reproducible build both parties reviewed; their own key service releasing their key only on
       that result; a patch-level policy; and an auditable record of policy changes.
    3. Anyone can hash candidate addresses and compare, so the hashes are reversible in practice;
       the data stays personal data and every row is exposed to the other party.
    4. Whether one specific person is in the other set, by sending a list of one. Prevent it with
       minimum input sizes, agreed cell definitions, and noise on outputs.
    5. `b = 1 / 0.2 = 5`; half-width `5 × ln 20 ≈ 15.0`; `e^0.2 ≈ 1.22`.
    6. The cells are disjoint and each person is in one, so one person affects one cell (parallel
       composition); the two releases are about the same people, so their ε add (sequential).
    7. It stops one query from describing a very small group; it does not stop differencing across
       several queries that each pass the threshold.

## Architecture discussion questions

1. Pellmora's security team rejects hardware-vendor trust. Redesign the measurement with PSI: who
   receives the counts, which input rules are enforced and by whom, and where is noise added?
2. AtlasMart's analytics team proposes a standing clean room with ten brand partners and open SQL
   access "with a threshold of 100". What would you change before approving it?
3. Pellmora asks to build a lookalike audience from the overlap for its next campaign. Which parts
   of this design no longer apply, and which decisions go to counsel?

## Summary

Privacy-preserving computing answers two questions: who may see the rows while they are processed,
and what the results reveal. Trusted hardware (TEEs, confidential VMs, attestation-gated keys from
HSM-backed services) protects data in use at near-native speed, moving trust to the CPU vendor and
the reviewed code. Cryptography (PSI, MPC, homomorphic encryption) removes the need to trust any
processor but costs computation, bandwidth, and engineering, and leaks exactly what it outputs.
Differential privacy bounds what outputs reveal, at an accuracy cost you can compute and a budget you
must enforce. Clean rooms and federated learning package these ideas. For AtlasMart and Pellmora, an
attested join with noise inside the boundary gives cells accurate to about ±6 buyers at ε = 0.5, and
rules out daily cells.

## Related topics

- **Before:** [Data security and privacy](../security-architecture/data-security-and-privacy.md);
  [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md);
  [Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md)
- **Alongside:** [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Infrastructure and supply-chain security](../security-architecture/infrastructure-and-supply-chain-security.md);
  [AI safety and security](../ai-security-and-governance/ai-safety-and-security.md);
  [E-commerce architecture](../industry-architectures/e-commerce.md)
- **Next:** [Cyber resilience](cyber-resilience.md); [Blockchain and Web3](blockchain-and-web3.md);
  [Advanced AI architectures](advanced-ai-architectures.md)

## References

| Source | Type | Checked |
|---|---|---|
| [Confidential Computing Consortium](https://confidentialcomputing.io/) — Linux Foundation project | Industry body (definition, TEE families, projects) | 2026-12-17 |
| IETF, [RFC 9334: Remote ATtestation procedureS (RATS) Architecture](https://www.rfc-editor.org/rfc/rfc9334) | Standard (informational RFC) | 2026-12-17 |
| NIST, [FIPS 140-3: Security Requirements for Cryptographic Modules](https://csrc.nist.gov/pubs/fips/140-3/final) | Standard | 2026-12-17 |
| NIST, [SP 800-226: Guidelines for Evaluating Differential Privacy Guarantees](https://csrc.nist.gov/pubs/sp/800/226/final) (March 2025) | Standard guidance | 2026-12-17 |
| UK ICO, [Privacy-enhancing technologies (PETs)](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/privacy-enhancing-technologies/) | Regulator guidance (UK) | 2026-12-17 |
| C. Dwork, A. Roth, [The Algorithmic Foundations of Differential Privacy](https://www.cis.upenn.edu/~aaroth/Papers/privacybook.pdf) (2014) | Book | 2026-12-17 |
| C. Dwork, F. McSherry, K. Nissim, A. Smith, Calibrating Noise to Sensitivity in Private Data Analysis, TCC 2006, [Springer](https://link.springer.com/chapter/10.1007/11681878_14) | Paper | 2026-12-17 |
| I. Mironov, On Significance of the Least Significant Bits for Differential Privacy, ACM CCS 2012 | Paper | 2026-12-17 |
| C. Gentry, [A Fully Homomorphic Encryption Scheme](https://crypto.stanford.edu/craig/) (PhD thesis, 2009) | Thesis | 2026-12-17 |
| [HomomorphicEncryption.org community standard](https://homomorphicencryption.org/standard/) | Community standard | 2026-12-17 |
| B. Pinkas, T. Schneider, M. Zohner, [Scalable Private Set Intersection Based on OT Extension](https://eprint.iacr.org/2016/930) (2016) | Paper | 2026-12-17 |
| H. B. McMahan et al., [Communication-Efficient Learning of Deep Networks from Decentralized Data](https://arxiv.org/abs/1602.05629) (2017) | Paper | 2026-12-17 |
| K. Bonawitz et al., [Practical Secure Aggregation for Privacy-Preserving Machine Learning](https://eprint.iacr.org/2017/281) (2017) | Paper | 2026-12-17 |
| [Regulation (EU) 2016/679 (GDPR)](https://eur-lex.europa.eu/eli/reg/2016/679/oj) — EUR-Lex | EU law | 2026-12-17 |

## Review notes

- Canonical page for D27-T05. In depth: input versus output privacy, TEEs and confidential VMs and
  their limits, RFC 9334 roles and attestation-gated key release, PSI cardinality with cost
  arithmetic, differential privacy (Laplace mechanism, sensitivity, contribution bounding, sequential
  and parallel composition, noisy thresholds) with a real-run lab, and the three-option comparison.
  Shorter: HSMs, homomorphic encryption, general MPC, federated learning, clean rooms. No vendor is
  ranked; hardware families and projects are named as the CCC lists them.
- Maturity labels are this page's judgment as of 2026-12-17; the FHE overhead quote and the MPC and
  TEE characterizations come from the ICO PETs pages. New assumptions PP-1 to PP-8 and a
  1,000-identifier minimum per PSI input subset. Derived: 1,872,000 curve operations, about 187
  core-seconds, about 31 MB (32-byte points), ±6 at ε = 0.5, ±12 at ε = 0.25, b = 56 and ±168 for
  daily cells, e^0.5 ≈ 1.65, e^1.0 ≈ 2.72.
- Checks on 2026-12-17: SP 800-226 (March 2025) and FIPS 140-3 pages on CSRC; RFC 9334 title; CCC
  home page; ICO PETs pages (latest update listed 28 September 2026); HomomorphicEncryption.org;
  arXiv and IACR ePrint titles. Springer returned 200 behind a bot check (title not re-read); the
  Mironov paper has no link because the publisher blocked automated access; ISO/IEC homomorphic
  encryption standards were not checked (iso.org blocked access) and are not cited. Lab run with
  `.venv/bin/python` (Python 3.14.7). Links to batch-8B pages resolve; the content validator checks them.
