---
title: Healthcare architecture
description: "EHR integration with HL7 v2 and FHIR, patient identity, consent, imaging with DICOM and DICOMweb, de-identified analytics, audited and break-glass access, CDS, and medical AI governance."
domain: "Industry-specific solution architecture"
level: Advanced
status: Draft
estimated_time: "75-90 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D26-T03
prerequisites:
  - Integration architecture
  - API design
  - Identity and access management
  - Data security and privacy
  - Compliance and regulatory frameworks
tags:
  - industry-architectures
  - healthcare
  - fhir
  - hl7
  - dicom
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Healthcare architecture

> A hospital network already has a system of record, the electronic health record, and dozens of
> systems wired to it with messages older than most of its engineers. Every new app or analytics
> platform must join that estate without corrupting a patient's identity, leaking a diagnosis, or
> slowing a clinician down. Healthcare architecture is mostly integration, identity, and evidence of
> who saw what, with very little room for "eventually".

!!! abstract "Page facts"
    **Level:** Advanced (the EHR, HL7 v2, FHIR, and DICOM vocabulary is Level 1; mapping a feed,
    sizing interfaces, and designing de-identification and audit is Level 2; deciding where CDS,
    consent, and medical AI sit and how they are governed is Level 3) · **Status:** Draft ·
    **Time:** 75-90 minutes · **Last verified:** 2026-12-12

!!! warning "Not medical or legal advice"
    This page is about information systems: no clinical claims, no medical advice. Regulations are
    described at principle level; applicability is a legal judgment for counsel and, for medical
    devices, regulatory specialists.

## Learning objectives

After this page you should be able to:

- Describe the EHR as system of record and the engine, MPI, PACS, and analytics around it.
- Contrast HL7 v2 event messages with FHIR REST resources, and choose between them per interface.
- Design patient identity matching, consent enforcement, access audit, and break-glass access.
- Explain DICOM, PACS, and DICOMweb, and size an imaging archive from stated assumptions.
- Design de-identified analytics, place CDS (CDS Hooks), and govern medical AI without clinical claims.

## Prerequisites

- [Integration architecture](../application-and-api-architecture/integration-architecture.md) and
  [API design](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md) —
  hub topologies, failure handling, and REST resources, which this page applies.
- [Identity and access management](../security-architecture/identity-and-access-management.md) —
  OAuth 2.0, OpenID Connect, ABAC, and break-glass accounts.
- [Data security and privacy](../security-architecture/data-security-and-privacy.md) — classification,
  pseudonymization versus anonymization, and retention.
- [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)
  — what HIPAA and GDPR are and who issues them.

## The problem this solves

A patient moves through registration, clinics, wards, labs, imaging, pharmacy, and billing, each with
its own system bought over decades. Without an integration architecture a lab result is re-keyed by
hand, one person has three records, an imaging study cannot be found from the chart, and nobody can
prove who read a celebrity's record. On top come patient apps, regulators expecting standard patient
APIs, and analytics without exposed identities. Getting it wrong harms patients (a result filed to the
wrong person) and breaks laws (a disclosure without a basis).

## What it is

**Healthcare architecture** here means a care-delivery organization's systems: the **electronic health
record (EHR)** as clinical system of record; departmental systems (lab, radiology, pharmacy, billing);
an **integration engine** moving **HL7 v2** messages and **FHIR** resources; a **master patient index
(MPI)**; **DICOM** imaging; patient and partner **APIs**; **analytics**; cross-cutting **privacy,
consent, audit, and compliance**; and governed clinical decision support and medical AI.

| Defining NFR | Why it dominates in healthcare |
|---|---|
| Correct patient identity | A result on the wrong record is a safety event, not a data-quality ticket |
| Confidentiality with accountability | Clinicians need broad access in emergencies; every access must be attributable and reviewable |
| Availability at the point of care | Downtime means paper, re-entry, and delayed care; downtime procedures are designed, not improvised |
| Interoperability | Dozens of systems and external partners exchange data through standards, not bespoke APIs |
| Long retention, clinician latency | Records and audit trails are kept for years (periods: ask counsel); anything in the ordering workflow competes with patient time |

## Mental model

Think of a **paper-era records department**: one master chart per patient (the EHR) filed by an index
number (the MPI); couriers (the engine) carrying standard forms (HL7 messages); an X-ray library (PACS)
whose labels point back to the chart; a sign-out book (the audit log); and a red envelope that lets
an emergency doctor take any chart at night, reviewed in the morning (break-glass).

**Where the analogy breaks:** digital records can be copied by the million in seconds, so one stolen
credential or careless extract exposes everyone; message systems retry, so duplicates are normal; and
data spreads to caches, reports, and models, each of which must honor the same rules.

## Key terms

| Term | Meaning on this page |
|---|---|
| EHR / EMR | Electronic health record / electronic medical record; the clinical system of record (EMR often means one organization's record, EHR a record shared across care settings) |
| HL7 v2 | A family of pipe-delimited, event-triggered messaging standards from HL7 International, such as ADT and lab result messages |
| FHIR | Fast Healthcare Interoperability Resources: HL7's standard of typed resources (Patient, Observation) exchanged over REST and other paradigms |
| Integration engine | Middleware that receives, transforms, routes, and monitors clinical messages; a healthcare-specific integration hub |
| MPI / EMPI | (Enterprise) master patient index: the service that links one person's records across systems |
| PACS / VNA | Picture archiving and communication system / vendor-neutral archive: where images are stored and served |
| DICOM / DICOMweb | The imaging standard (file format and network services) / its RESTful web services (QIDO-RS, WADO-RS, STOW-RS) |
| SMART App Launch | An HL7 profile of OAuth 2.0 and OpenID Connect for launching apps against FHIR servers |
| CDS / CDS Hooks | Clinical decision support / an HL7 specification for calling remote CDS services at workflow points |
| De-identification | Removing or transforming identifiers so data no longer identifies a person, under a defined method |
| Break-glass access | Emergency access beyond normal rules, with a stated reason, alerting, and after-the-fact review |
| PHI | Protected health information, the HIPAA term for individually identifiable health information |

## How it works

### EHR/EMR as the system of record

The EHR holds the longitudinal record (demographics, encounters, problems, allergies, medications,
orders, results, notes). Most organizations run a packaged EHR; the architect's work is around it:

1. **The EHR owns clinical truth.** Other systems may cache or project its data, but writes of clinical
   facts go through the EHR or through an interface it accepts. A second writable copy of allergies is a
   safety risk.
2. **Use the vendor's supported interfaces** (HL7 v2 feeds, FHIR APIs, bulk export) rather than reading
   its database directly; direct reads break on upgrades and bypass its access control and audit.
3. **Plan for EHR downtime.** Scheduled upgrades and outages happen; read-only replicas, printed
   downtime reports, and message queuing at the engine let care continue and data catch up
   ([High availability design](../reliability-and-disaster-recovery/high-availability-design.md)).

### Integration and the integration engine

An **integration engine** is the hub-and-spoke answer from
[Integration architecture](../application-and-api-architecture/integration-architecture.md) to many
point-to-point needs (registration to lab, lab to EHR, orders to radiology): one place to receive and
acknowledge messages, transform dialects, route by type and facility, retry, park failures, and
monitor each interface. Keep business logic out of it. What it must guarantee:

- **Ordered delivery per patient** (an update must not overtake the registration it changes); engines
  often process an interface sequentially, so partition by patient if a feed outgrows one lane.
- **Acknowledgment before forgetting**; negative acknowledgments go to an owned error queue.
- **Idempotent receivers** keyed on the message control ID, because retries duplicate
  ([Lab 04](../labs/lab-04-idempotency-and-duplicates.md)).
- **Monitoring by queue age:** a stalled results feed is a clinical incident.

### HL7 v2 messaging

**HL7 v2** messages are event-triggered: something happens (a patient is admitted) and the source
sends a message describing it. A message is a set of segments, one per line; fields are separated by
`|` and components by `^`. Message types include **ADT** (admit, discharge, transfer, and registration
events, such as `A01` admit and `A04` register), **ORM/OML** (orders), **ORU** (observation results),
**SIU** (scheduling), and **MDM** (documents). The receiver answers with an **ACK** (`AA` accepted,
`AE` error, `AR` rejected). Messages usually travel over TCP framed with **MLLP**.

```text
MSH|^~\&|REGADT|SALTMERE_H1|ENGINE|SALTMERE|20261212083000||ADT^A04^ADT_A01|MSG00042|P|2.5.1
PID|1||SM0012345^^^SALTMERE^MR||TESTPATIENT^ALEX||19800101|U
PV1|1|O|CLINIC07
```

Fictional message: `MSH` is the header (sender, receiver, time, type, control ID `MSG00042`, version
`2.5.1`), `PID` the patient (record number `SM0012345`), `PV1` the visit. HL7's latest v2 release is
2.9.1 (2024), but interfaces use whatever version both ends support, often for years, and each site
**profiles** v2 differently (optional fields, local `Z` segments), so every interface needs a
specification and test messages.

### FHIR REST resources

**FHIR** models health data as **resources** (Patient, Encounter, Observation, MedicationRequest,
DiagnosticReport, ImagingStudy, Consent, AuditEvent) with references between them, exchanged over a
RESTful API (`GET [base]/Patient/123`, `GET [base]/Observation?patient=123&category=laboratory`),
plus messaging, documents, and subscriptions; implementation guides profile them per country or use
case. Related HL7 guides: **SMART App Launch** (OAuth 2.0 and OpenID Connect for apps, v2.2.0) and
**Bulk Data Access** (asynchronous NDJSON export of many patients, v3.0.0).

**Release status, checked on hl7.org on 2026-12-12:**

| Release | Version | Date | Status |
|---|---|---|---|
| R4 | 4.0.1 | 2019-10-30 (4.0.0 on 2018-12-27) | First release with normative content (mixed normative and trial use); the base of many national guides |
| R4B | 4.3.0 | 2022-05-28 | Trial-use interim release |
| R5 | 5.0.0 | 2023-03-26 | Marked "current" (trial use) in HL7's publication directory |
| R6 | 6.0.0-ballot5 and 6.0.0-snapshot1 | 2026-07-17 | Not yet published: ballot5 is the "2nd Full Ballot", balloted as fully normative; the continuous build (6.0.0-snapshot1) carries a note to balloters |

Architectural consequence: choose the FHIR version your EHR vendor and national guides support (often
R4 today), isolate it behind your own API layer, and plan an R4-to-R6 migration path rather than
building on a ballot version.

| Question | HL7 v2 messaging | FHIR REST |
|---|---|---|
| Interaction | Push of events as they happen | Pull (search, read) plus optional subscriptions |
| Granularity | Whole event with context segments | Individual resources with references |
| Typical use | Internal feeds between departmental systems | Apps, partner and patient access, newer internal APIs |
| Transport | MLLP over TCP inside the network | HTTPS with OAuth 2.0 (SMART) |
| Strength | Ubiquitous, efficient, proven for high-volume feeds | Web-native, discoverable, fine-grained authorization |
| Weakness | Site-specific dialects, weak authorization model | Vendor support varies by resource and version; search can be costly |

Most estates run **both**: v2 feeds sync departments; a FHIR layer, often fed by the engine, serves apps.

### Master patient index and identity matching

One person may hold several record numbers across systems. An **MPI** links them by **matching** on
demographics with deterministic rules and probabilistic scores: **auto-link** above an upper threshold,
**no link** below a lower one, **human review** in between (FHIR offers `Patient/$match`). The errors
are not symmetric: a **false merge** puts one person's allergies in another's chart; a **missed
match** leaves a duplicate with an incomplete history. Keep false merges rare, staff the review queue,
make merges reversible, and never let the patient app link records by itself.

### Consent and patient privacy

Privacy combines a **legal basis** (care, payment, operations, research, right of access) with
**consent** where law or policy requires it:

- **Record consent as data** (FHIR `Consent` or a consent service): who agreed to what, for which
  data categories, purposes, recipients, and period. **Proxy access** (a parent, a caregiver) is a
  separate grant with its own scope and expiry.
- **Enforce at one policy decision point**, combining role, care relationship, purpose of use,
  consent, and sensitivity labels (ABAC, see [Identity and access management](../security-architecture/identity-and-access-management.md)).
- **Label sensitive categories** (for example behavioral or reproductive health, where some
  jurisdictions impose stricter rules; confirm with counsel) so feeds and views can filter them.

### Imaging: PACS, DICOM, and DICOMweb

**DICOM** defines the object format (pixel data plus a header of tagged attributes, including patient
identifiers) and network services. Images are organized as **study → series → instance**, each with a
unique identifier (UID). Modalities (CT, MR, ultrasound) send images to a **PACS** or **VNA**;
radiologists read them on viewers; the report returns to the EHR as an ORU message or FHIR
`DiagnosticReport`, linked by the order's accession number. Classic services (**DIMSE**: C-STORE,
C-FIND, C-MOVE) run inside the network. **DICOMweb** (DICOM PS3.18) offers RESTful equivalents:
**QIDO-RS** query, **WADO-RS** retrieve, **STOW-RS** store, **UPS-RS** worklists, with a JSON encoding;
it suits browser viewers and cloud archives, and a gateway can front DIMSE-only systems. DICOM is
republished several times a year; the edition current on 2026-12-12 is **2026e**.

Imaging is the storage-heavy part of the estate (large immutable objects, long retention, hot recent
studies): a tiered object-storage design with lifecycle rules
([Storage architecture](../databases-and-storage/storage-architecture.md)). Headers and sometimes
pixels (burned-in text, faces in head scans) carry identifiers, so image de-identification handles both.

### Analytics and de-identification

**Operational analytics** (bed occupancy, operating-room utilization, emergency waits) needs
near-real-time, identified data for a few staff, inside the clinical boundary. **Population and
research analytics** needs history but rarely identity: feed it **de-identified or pseudonymized** data
in a separate lakehouse zone
([Warehouses, lakes, lakehouses, and data mesh](../data-engineering-and-analytics/warehouses-lakes-lakehouses-and-data-mesh.md)).

Under the HIPAA Privacy Rule, 45 CFR 164.514(b) recognizes two de-identification methods: **expert
determination** (a qualified expert finds the re-identification risk very small) and **safe harbor**
(removal of 18 listed identifier types, items (A) to (R), with no actual knowledge that the rest could
identify someone); paragraph (c) allows a re-identification code not derived from identifiers. Under
GDPR, pseudonymized data is still personal data. eCFR flags an amendment to this section published
19 November 2026: confirm the current text with counsel. Engineering steps: drop direct identifiers;
replace the patient key with a keyed hash whose key a separate team holds; generalize
quasi-identifiers (birth year, region); shift dates consistently per patient; suppress small cells;
scan free text and images; and record the method and its review in the catalog
([Data modeling, metadata, and data governance](../data-engineering-and-analytics/data-modeling-metadata-and-data-governance.md)).

### Audit of access and break-glass access

Every read and write of clinical data produces an **audit record**: who (user and application), on
whose behalf, which patient and resource, what action, when, from where, and why (FHIR `AuditEvent`
and the IHE ATNA profile describe such records). Logs go to append-only storage outside the
administrators' control and feed **privacy monitoring**, which flags access to colleagues', family
members', or VIP records and unusual volumes ([Security operations](../security-architecture/security-operations.md)).
**Break-glass** covers the emergency where a clinician without a care relationship must see a record
now: a stated reason, time-boxed access to that one patient, an alert, and a review. Never a global
override, never without audit.

**Figure 1 — Break-glass access as a state machine.**

```mermaid
stateDiagram-v2
    [*] --> Denied: no care relationship
    Denied --> Requested: clinician states reason
    Requested --> Granted: reason recorded, alert sent
    Granted --> Expired: time box ends
    Expired --> Reviewed: privacy officer review
    Reviewed --> [*]: justified
    Reviewed --> Investigated: not justified
    Investigated --> [*]
```

*Figure 1. Break-glass grants are per patient and time-boxed; every grant ends in a human review.*

### Clinical decision support

**Clinical decision support (CDS)** gives clinicians information at a decision point (interaction
checks, reminders, risk scores), built into the EHR or called externally. **CDS Hooks** (HL7,
version 2.0.1, Standard for Trial Use) defines how an EHR calls a remote CDS service at named workflow
points (`patient-view`, `order-select`, `order-sign`, `encounter-start`, and others) with context and
optional prefetched FHIR data. The service returns **cards** (summary, indicator of info, warning, or
critical, source, optional suggestions and links); the clinician decides, and the EHR may capture an
override reason. Placement rules:

- **Latency budget:** a hook in ordering blocks a busy clinician; prefetch, and return no card rather
  than a late one. **Fail quietly:** if the service is down, the workflow continues and monitoring
  shows it; CDS never writes orders by itself.
- **Alert fatigue is a failure mode:** measure acceptance and override rates per rule and retire rules
  that are always overridden. **Knowledge is versioned content**, governed by a clinical committee.

### Medical AI at the governance level

Uses range from administrative (scheduling, coding suggestions, summaries) to software that informs
diagnosis or treatment. The governance questions do not depend on the algorithm:

- **Classification first.** Software intended for diagnosis or treatment may be a regulated medical
  device (for example under the US FDA or EU device rules; the EU AI Act treats AI safety components
  of such devices as high risk). That is a regulatory judgment: confirm with specialists before design.
- **Inventory and intended use:** owner, intended use, data, validation evidence, and workflow per
  model ([NIST AI RMF and OWASP GenAI guidance](../ai-security-and-governance/nist-ai-rmf-and-owasp-genai-guidance.md)).
- **Local validation and monitoring.** Performance measured elsewhere may not hold for this population;
  monitor input drift and outcomes by subgroup ([AI evaluation](../ai-security-and-governance/ai-evaluation.md),
  [MLOps](../ai-ml-foundations/mlops.md)).
- **Oversight, change control, minimization.** Outputs are decision support with provenance; updates
  follow CDS governance; training uses de-identified data where possible; endpoints that see PHI stay
  inside the clinical boundary with audit.

### Interoperability

Interoperability has layers: **foundational** (systems can connect), **structural** (shared formats:
HL7 v2, FHIR, DICOM), **semantic** (shared meaning through code systems such as SNOMED CT for clinical
terms, LOINC for laboratory tests, and ICD for diagnoses), and **organizational** (agreements,
governance, and trust between organizations). **IHE** profiles combine standards for specific
workflows (for example patient identifier cross-referencing and document sharing). Most real failures
are semantic: two systems exchange valid FHIR Observations with different local codes for the same
test. A terminology service that maps local codes to standard ones is part of the architecture.

### Compliance

At principle level (confirm applicability and detail with counsel):

- **HIPAA (US):** the Privacy Rule governs uses and disclosures of PHI (including minimum necessary);
  the Security Rule requires administrative, physical, and technical safeguards (access and audit
  controls, integrity, transmission security); the Breach Notification Rule sets notification duties.
  Vendors handling PHI sign business associate agreements.
- **GDPR (EU):** health data is a special category (Article 9) needing a specific condition; DPIAs are
  expected for large-scale processing; research has its own safeguards (Article 89).
- **European Health Data Space (Regulation (EU) 2025/327):** rules for patients' access to electronic
  health data and for secondary use through health data access bodies; check application dates.
- **Evidence:** the control set from [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)
  applies; healthcare adds access-review and break-glass review records.

## Worked example: Saltmere Health Network

**Context.** Saltmere Health Network is a fictional regional network that wants to (1) launch a
**patient app** (results, appointments, messages) and (2) build an **analytics platform** for
operations and population health, both on top of its existing packaged EHR.

| ID | Assumption (fictional, for this page) |
|---|---|
| SH-0 | Saltmere is a US covered entity; the EU variant is discussed at the end |
| SH-1 | 4 hospitals and 30 clinics on one EHR instance; one PACS with a VNA; one integration engine |
| SH-2 | 600,000 patients with an encounter in the last 3 years |
| SH-3 | App enrollment 30% in year one; 15% of enrolled patients use it on a peak day; 1.5 sessions per user per day; 6 FHIR reads per session; 15% of the day's reads in the peak hour; design peak = 3 × peak-hour average |
| SH-4 | EHR vendor's FHIR API limit for the app's client: 20 requests/s (to confirm in the contract) |
| SH-5 | HL7 v2 volume: 50,000 ADT, 80,000 order, and 120,000 result messages per day; 10% in the peak hour |
| SH-6 | 900 imaging studies per day, 150 MB average per study |
| SH-7 | 1.5% of MPI records are flagged as potential duplicates at go-live |
| SH-8 | Audit record size 1 KB; audit retention 7 years by Saltmere's legal policy (a policy choice, not a cited legal minimum) |

**Sizing (arithmetic from the assumptions):**

- App users: `600,000 × 0.30 = 180,000` enrolled; `180,000 × 0.15 = 27,000` on a peak day.
- FHIR reads: `27,000 × 1.5 × 6 = 243,000` per day; peak hour `243,000 × 0.15 = 36,450`, or
  `36,450 ÷ 3,600 ≈ 10.1` reads/s; design peak `3 × 10.1 ≈ 30` reads/s, above SH-4's 20/s.
- HL7 v2: `50,000 + 80,000 + 120,000 = 250,000` messages/day; peak hour 25,000, or
  `25,000 ÷ 3,600 ≈ 6.9` messages/s across all interfaces.
- Imaging: `900 × 150 MB = 135 GB/day`, about `135 × 365 = 49,275 GB ≈ 49 TB` per year.
- MPI review queue at go-live: `600,000 × 0.015 = 9,000` records.
- App audit volume: `243,000 × 1 KB ≈ 243 MB/day`, about `243 × 365 × 7 ≈ 621 GB` over 7 years.

**Figure 2 — Saltmere containers after the change (C4-style).**

```mermaid
flowchart TB
    PT["Patient app"] ~~~ CL["Clinicians"] ~~~ AN["Analysts"]
    subgraph Edge["API layer"]
        GW["API gateway + SMART<br/>authorization server"] --> BFF["App backend (BFF)<br/>short per-patient cache"]
    end
    subgraph Clinical["Clinical boundary"]
        EHR["EHR (system of record)<br/>FHIR R4 API"] ~~~ ENG["Integration engine<br/>HL7 v2 hub"] ~~~ MPI["EMPI"]
        PACS["PACS / VNA<br/>DICOMweb"] ~~~ CDS["CDS service<br/>(CDS Hooks)"] ~~~ PDP["Policy decision point<br/>consent + ABAC"]
    end
    subgraph Data["Analytics"]
        OPS["Operational store<br/>identified, restricted"] ~~~ DEID["De-identification<br/>service"] ~~~ LH["Research zone<br/>de-identified"]
    end
    AUD["Append-only audit store<br/>+ privacy monitoring"]
    PT --> GW
    BFF --> EHR
    BFF --> PDP
    CL --> EHR
    EHR --> CDS
    ENG --> OPS
    ENG --> DEID
    DEID --> LH
    AN --> OPS
    AN --> LH
    Clinical --> AUD
    Edge --> AUD
```

*Figure 2. The app reaches the EHR only through the gateway and BFF; analytics are fed from the engine,
with identified and de-identified zones kept apart; everything writes audit records.*

**Decision 1 — Read clinical data through the EHR's FHIR API, behind a BFF.** The BFF holds the SMART
tokens, calls the policy decision point (proxy grants, sensitive-category filters, any result-release
delays Saltmere's policy sets), and caches low-volatility resources (demographics, appointment lists)
per patient for 5 minutes. With an assumed 40% hit rate (SH-9, to measure), EHR load at design peak is
`30 × (1 - 0.40) = 18` reads/s, under the 20/s limit with little headroom, so Saltmere also asks the
vendor for more. Lab results are always read live, so a corrected result is never served stale.

**Figure 3 — Patient app reads lab results.**

```mermaid
sequenceDiagram
    participant A as Patient app
    participant G as Gateway and SMART auth
    participant B as App backend
    participant P as Policy decision point
    participant E as EHR FHIR API
    participant L as Audit store
    A->>G: sign in, consent to scopes
    G-->>A: access token, patient context
    A->>B: GET my lab results
    B->>P: may user read Observation for this patient?
    P-->>B: permit, exclude restricted categories
    B->>E: GET Observation?patient=ID&category=laboratory
    E-->>B: Bundle of Observations
    B->>L: AuditEvent read, user, patient, purpose
    B-->>A: filtered results
```

*Figure 3. Authorization combines the token's scopes with the policy decision point; the backend
writes an audit event for every read it serves.*

**Decision 2 — Feed analytics from the integration engine, not EHR database copies.** The engine
already sees every ADT, order, and result; a new route copies them to the restricted operational store
and to the de-identification service. Bulk FHIR export loads history at go-live and, nightly, resources
with no v2 feed. Peak fan-out is at most 6.9 extra messages/s.

**Figure 4 — From HL7 v2 feed to de-identified research data.**

```mermaid
flowchart TB
    SRC["Departmental systems<br/>ADT, ORM, ORU"] --> ENG["Integration engine:<br/>ACK, transform, route"]
    ENG --> EHR["EHR"]
    ENG --> RAW["Identified landing zone<br/>(restricted, short retention)"]
    RAW --> DE["De-identify: drop direct identifiers,<br/>keyed-hash patient key,<br/>generalize dates and places"]
    DE --> QA["Disclosure checks:<br/>small cells, free text"]
    QA --> RZ["Research zone<br/>(de-identified)"]
    KEY["Linkage key held by<br/>a separate team"] -.-> DE
```

*Figure 4. The identified landing zone is the only place both identity and clinical detail meet;
the key that links pseudonyms is held outside the analytics team.*

**Decision 3 — Identity before app launch.** The 9,000-record MPI queue is worked down first, or the
app would show a duplicate's partial history as the whole record. Enrollment links a verified identity
to exactly one MPI identifier; unresolved records cannot enroll.

**Decision 4 — Imaging in the app is a link, not a copy.** The app shows the report; images open in a
browser viewer reading the VNA through DICOMweb with a short-lived, study-scoped token. At 49 TB a
year, VNA lifecycle tiering dominates imaging cost.

**Decision 5 — CDS stays in the EHR's workflow.** A screening reminder requested by clinicians runs as a
CDS Hooks service on `patient-view` with a 500 ms budget (SH-10; no card if exceeded), informational
cards only, and a monthly acceptance review by the clinical informatics committee, which also owns
clinical validation. This page makes no claim about the rule's clinical value.

**EU variant.** The architecture holds; the legal analysis changes: Article 9 conditions replace
HIPAA's permitted uses, pseudonymized research data stays personal data, a DPIA is expected, and the
EHDS may shape patient access and secondary use. Confirm with counsel.

## Real-world architecture example

A common hospital-network shape: a packaged EHR; an integration engine with dozens to hundreds of
interfaces; an EMPI; PACS and VNA with DICOMweb viewers; a FHIR layer (vendor API plus an owned facade)
secured with SMART for apps, payers, and partners; IHE profiles or national FHIR guides to regional
exchanges; a lakehouse with identified and de-identified zones; privacy monitoring over a central audit
store; and CDS and AI services called from EHR workflow. Platform controls (restricted clusters, signed
images, admission policy) follow
[case study 11](../end-to-end-case-studies/cs-11-enterprise-kubernetes-platform-with-gitops.md), set at
a health software provider.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| HL7 v2 feed | Internal, high-volume, event-driven sync between departmental systems | External partners, apps, or per-user authorization |
| FHIR REST API | Apps, partners, patient access, fine-grained reads | Replicating everything into another system (use bulk export or feeds) |
| Organization-owned FHIR facade | Several back ends, consistent security and audit, version isolation | A single EHR whose API already meets needs and limits |
| Copying data into a clinical data repository | Many consumers, cross-system views, vendor API limits | The copy would become a second writable source of truth |
| Expert determination de-identification | Rich research data where safe harbor removes too much | No access to qualified experts or the use is low value |
| External CDS service (CDS Hooks) | Shared rules across EHRs, specialist logic, fast iteration | Logic the EHR's native CDS already handles well |

## Failure modes and anti-patterns

- **Writing into the EHR's database.** Detect: changes outside interfaces. Prevent: supported interfaces only.
- **False merges.** Detect: clinicians see another person's data. Prevent: conservative thresholds, reversible merges.
- **Silent interface stall.** Detect: queue age per interface. Prevent: clinical-priority alerts, an on-call owner.
- **"De-identified" data that is not.** Detect: free-text identifiers, exact dates, rare combinations
  found in sampling. Prevent: documented method, disclosure checks, expert review where needed.
- **Break-glass as a habit.** Detect: the same users breaking glass daily. Prevent: fix the care
  relationship data that forces it; review rates per department.
- **Alert fatigue from CDS.** Detect: override rates near 100%. Prevent: rule governance and retirement.
- **Building on a ballot.** Detect: production pinned to an unpublished FHIR version. Prevent: published releases.

## Security considerations

- **Trust boundaries:** MLLP is usually unencrypted and unauthenticated; keep it in segmented networks
  or wrap it in TLS ([Network security architecture](../security-architecture/network-security-architecture.md)).
  Modalities and medical devices may run old operating systems; segment them too.
- **App security:** SMART with PKCE, narrow patient scopes, short-lived tokens, and object-level checks
  in the BFF (OWASP API BOLA). **Insider misuse** is a central threat; audit and privacy monitoring
  are the control.
- **Ransomware resilience:** immutable EHR and VNA backups, tested restores, downtime procedures
  ([Disaster recovery strategies](../reliability-and-disaster-recovery/disaster-recovery-strategies.md));
  keys as on [Data security and privacy](../security-architecture/data-security-and-privacy.md).

## Performance, reliability, and cost

- **Performance:** CDS and EHR-embedded apps spend the clinician's time; budget them, and measure app
  peaks (for example after result releases). **Reliability:** run the integration engine highly
  available with persistent queues, so a receiver outage becomes a backlog, not loss.
- **Cost:** imaging (49 TB a year at Saltmere) and long audit retention dominate storage; lifecycle
  tiering matters more than compute ([Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)).

## Hands-on lab: from HL7 v2 to FHIR, de-identification, and audited access

This standard-library mini-lab parses the fictional ADT message, maps it to a minimal FHIR `Patient`,
derives a pseudonymized row, and makes audited access decisions with break-glass. Run `python3 hl7_lab.py`.

```python
import hashlib, hmac, json

MSG = ("MSH|^~\\&|REGADT|SALTMERE_H1|ENGINE|SALTMERE|20261212083000||ADT^A04^ADT_A01|MSG00042|P|2.5.1\r"
       "PID|1||SM0012345^^^SALTMERE^MR||TESTPATIENT^ALEX||19800101|U|||^^^^99999\r"
       "PV1|1|O|CLINIC07")
PEPPER = b"demo-only"   # in real systems, held by a separate team
CARE_TEAM = {("dr_ito", "SM0012345")}
AUDIT = []


def parse(msg):  # segment id -> list of fields; index = HL7 field number
    return {line.split("|")[0]: line.split("|") for line in msg.split("\r")}


def to_fhir_patient(segs):
    pid, b = segs["PID"], segs["PID"][7]
    family, given = pid[5].split("^")[:2]
    return {"resourceType": "Patient",
            "identifier": [{"system": "urn:example:saltmere:mrn", "value": pid[3].split("^")[0]}],
            "name": [{"family": family, "given": [given]}],
            "birthDate": f"{b[:4]}-{b[4:6]}-{b[6:8]}",
            "gender": {"M": "male", "F": "female", "U": "unknown"}.get(pid[8], "unknown"),
            "address": [{"postalCode": pid[11].split("^")[4]}]}


def deidentify(patient, visit_class):
    mrn = patient["identifier"][0]["value"]
    return {"pseudo_id": hmac.new(PEPPER, mrn.encode(), hashlib.sha256).hexdigest()[:12],
            "birth_year": patient["birthDate"][:4],
            "zip3": patient["address"][0]["postalCode"][:3], "visit_class": visit_class}


def access(user, role, mrn, reason=None):
    if role == "analyst":
        decision = "deny: identified data; use research zone"
    elif (user, mrn) in CARE_TEAM:
        decision = "permit"
    else:
        decision = "permit: BREAK-GLASS, review queued" if reason else "deny: no care relationship"
    AUDIT.append({"user": user, "patient": mrn, "reason": reason, "decision": decision})
    return decision


segs = parse(MSG)
print("message type:", segs["MSH"][8], "control id:", segs["MSH"][9], "version:", segs["MSH"][11])
patient = to_fhir_patient(segs)
print("FHIR Patient:")
for k, v in patient.items():
    print(f"  {k}: {json.dumps(v)}")
print("analytics row:", deidentify(patient, segs["PV1"][2]))
print("ack:", f"MSA|AA|{segs['MSH'][9]}")
for args in [("dr_ito", "clinician", "SM0012345"), ("dr_park", "clinician", "SM0012345"),
             ("dr_park", "clinician", "SM0012345", "ED resuscitation, patient unresponsive"),
             ("ana_lee", "analyst", "SM0012345")]:
    print(f"{args[0]:8} -> {access(*args)}")
print("review queue:", [a["user"] for a in AUDIT if "BREAK-GLASS" in a["decision"]])
print("audit records:", len(AUDIT))
```

Output, as run for this page (Python 3.14.7):

```text
message type: ADT^A04^ADT_A01 control id: MSG00042 version: 2.5.1
FHIR Patient:
  resourceType: "Patient"
  identifier: [{"system": "urn:example:saltmere:mrn", "value": "SM0012345"}]
  name: [{"family": "TESTPATIENT", "given": ["ALEX"]}]
  birthDate: "1980-01-01"
  gender: "unknown"
  address: [{"postalCode": "99999"}]
analytics row: {'pseudo_id': '13bbfe365828', 'birth_year': '1980', 'zip3': '999', 'visit_class': 'O'}
ack: MSA|AA|MSG00042
dr_ito   -> permit
dr_park  -> deny: no care relationship
dr_park  -> permit: BREAK-GLASS, review queued
ana_lee  -> deny: identified data; use research zone
review queue: ['dr_park']
audit records: 4
```

Try next: (1) change the gender code to `X`; (2) safe harbor allows three-digit ZIP prefixes only above
a population threshold in the rule: what must the pipeline look up before keeping `zip3`? (3) add a
time box to break-glass grants.

??? question "Hint: why is the pseudonym a keyed hash and not a plain hash?"
    A plain SHA-256 of a medical record number can be reversed by hashing every plausible number.
    A keyed HMAC cannot be recomputed without the secret, which is held outside the analytics team.

## Knowledge check

1. Name three HL7 v2 message types and the event each carries.
2. Give two reasons a patient app should read through a BFF rather than call the EHR's FHIR API
   from the phone.
3. Which FHIR release was marked "current" on 2026-12-12, and what is R6's status?
4. Why is a false merge in the MPI worse than a missed match?
5. What are the two HIPAA de-identification methods, and is pseudonymized data outside GDPR?
6. What three properties make break-glass access acceptable?
7. Where should a CDS Hooks service sit in the workflow, and what should happen when it is slow?

??? success "Answer"
    1. ADT (admit, register, transfer, discharge), ORM or OML (orders), ORU (results).
    2. The BFF keeps tokens off the device and applies the policy decision point and audit centrally;
       it can cache to stay within vendor API limits; it isolates the app from FHIR version changes.
    3. R5 (5.0.0, 2023-03-26) is marked current; R6 is in ballot (6.0.0-ballot5, the 2nd full ballot,
       2026-07-17), not yet published.
    4. A false merge puts one person's allergies or results in another's record, risking harmful
       decisions; a missed match leaves an incomplete but correct record.
    5. Expert determination and safe harbor. No: under GDPR pseudonymized data is personal data.
    6. Per patient and time-boxed; a stated reason with alerting; mandatory review afterwards.
    7. At a named workflow hook (for example `patient-view` or `order-sign`) inside the EHR's flow,
       with a tight latency budget; when slow or down it returns no card and the workflow continues.

## Architecture discussion questions

1. Saltmere's research team asks for exact admission dates to study seasonal effects. What options
   would you offer (date shifting, expert determination, a secure enclave), and what are the trade-offs?
2. The EHR vendor offers to host the patient app's API with a higher rate limit, but audit records
   would stay in the vendor's system. What would you need before agreeing?
3. A department wants an AI model that prioritizes the radiology worklist. Before any data is moved,
   what governance, classification, and monitoring questions must be answered, and by whom?

## Summary

A packaged EHR owns clinical truth; an integration engine moves HL7 v2 messages to departmental
systems; FHIR APIs secured with SMART serve apps and partners. R4 is widely deployed, R5 is marked
current, and R6 is still in ballot, so isolate the version behind your own layer. An MPI keeps one
identity per person. Consent and labels feed one policy decision point; every access is audited;
break-glass is time-boxed and reviewed. DICOM imaging dominates storage. Analytics separates
identified operations from de-identified research. CDS and medical AI sit in workflow under
governance, and legal questions go to counsel.

## Related topics

- **Before:** [Integration architecture](../application-and-api-architecture/integration-architecture.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md);
  [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)
- **Alongside:** [Banking and finance](banking-and-finance.md); [Other industries](other-industries.md)
  (appointment holds); [Case study 11](../end-to-end-case-studies/cs-11-enterprise-kubernetes-platform-with-gitops.md);
  [Case study 12](../end-to-end-case-studies/cs-12-data-lakehouse-with-batch-and-streaming-ingestion.md);
  [Case study 14](../end-to-end-case-studies/cs-14-enterprise-api-platform.md);
  [Security operations](../security-architecture/security-operations.md)
- **Next:** [privacy-preserving computing for federated health research](../emerging-architectures/privacy-preserving-computing.md);
  [cyber resilience for hospitals](../emerging-architectures/cyber-resilience.md).

## References

| Source | Type | Checked |
|---|---|---|
| [FHIR publication directory](https://hl7.org/fhir/directory.html) and [FHIR R5](https://hl7.org/fhir/R5/) — HL7 International | Standard (release status, resources) | 2026-12-12 |
| [FHIR R6 ballot introduction (6.0.0-ballot5)](https://hl7.org/fhir/6.0.0-ballot5/ballot-intro.html) and [FHIR continuous build](https://build.fhir.org/) — HL7 International | Standard (ballot status) | 2026-12-12 |
| FHIR [RESTful API (R4)](https://hl7.org/fhir/R4/http.html), [Patient $match (R4)](https://hl7.org/fhir/R4/patient-operation-match.html), [Consent (R5)](https://hl7.org/fhir/R5/consent.html), [AuditEvent (R5)](https://hl7.org/fhir/R5/auditevent.html) — HL7 International | Standard | 2026-12-12 |
| [SMART App Launch](https://hl7.org/fhir/smart-app-launch/) and [Bulk Data Access](https://hl7.org/fhir/uv/bulkdata/) — HL7 International | Implementation guides | 2026-12-12 |
| [HL7 Version 2 Product Suite](https://www.hl7.org/implement/standards/product_brief.cfm?product_id=185) — HL7 International | Standard (v2 family, 2.9.1) | 2026-12-12 |
| [CDS Hooks](https://cds-hooks.hl7.org/) — HL7 International | Specification (2.0.1, STU) | 2026-12-12 |
| [DICOM current edition](https://www.dicomstandard.org/current) and [DICOMweb](https://www.dicomstandard.org/using/dicomweb) — NEMA / DICOM Standards Committee | Standard | 2026-12-12 |
| [IHE ITI profiles](https://profiles.ihe.net/ITI/) — IHE International | Integration profiles | 2026-12-12 |
| [45 CFR 164.514](https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-C/part-164/subpart-E/section-164.514) — eCFR | Regulation text (de-identification) | 2026-12-12 |
| [HIPAA de-identification guidance](https://www.hhs.gov/hipaa/for-professionals/special-topics/de-identification/index.html) — US HHS | Regulator guidance | 2026-12-12 |
| [Regulation (EU) 2016/679 (GDPR)](https://eur-lex.europa.eu/eli/reg/2016/679/oj), [Regulation (EU) 2025/327 (EHDS)](https://eur-lex.europa.eu/eli/reg/2025/327/oj), and [Regulation (EU) 2024/1689 (AI Act)](https://eur-lex.europa.eu/eli/reg/2024/1689/oj) — EUR-Lex | Regulation | 2026-12-12 |

## Review notes

- Canonical page for D26-T03. In depth: integration engine, HL7 v2 versus FHIR, MPI, consent,
  DICOMweb, de-identification, audit and break-glass, CDS Hooks placement, and the Saltmere example.
  Principle level only: EHR internals, terminologies, IHE profiles, medical AI (governance, no
  clinical claims), and regulations (HIPAA, GDPR, EHDS, EU AI Act) with "confirm with counsel".
- Checked 2026-12-12: FHIR directory JSON (R4 4.0.1 2019-10-30; R4B 4.3.0; R5 5.0.0 2023-03-26
  `current`; R6 6.0.0-ballot5 "2nd Full Ballot" and 6.0.0-snapshot1, 2026-07-17, draft; build.fhir.org
  generated 2026-12-02); SMART v2.2.0 and Bulk Data v3.0.0 (page titles); CDS Hooks 2.0.1 STU 2;
  DICOM edition 2026e (PS3.1 title) and DICOMweb services; HL7 v2.9.1 (product brief, via search);
  45 CFR 164.514(b)-(c) from the eCFR API, with an amendment flag (91 FR 74964) not reviewed.
- Links: hhs.gov returns 403 and the HL7 product brief 202 to scripts; EUR-Lex returned 200 earlier
  and 202 on the final run (kept as official sources); all other links returned 200.
- New Saltmere assumptions: SH-0 to SH-8 (table), SH-9 (40% BFF cache hit rate), SH-10 (500 ms CDS
  budget). Results: 27,000 peak-day users, 30 reads/s design peak, 18 reads/s to the EHR, 6.9 HL7
  messages/s, 49 TB/year imaging, 9,000-record MPI queue.
- The mini-lab ran with `.venv/bin/python` (Python 3.14.7); output is real; all lab data is fictional.
