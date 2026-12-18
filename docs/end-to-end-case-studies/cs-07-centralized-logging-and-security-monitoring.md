---
title: "Case study 07: Centralized enterprise logging and security monitoring platform"
description: "Wexmoor Utilities centralizes logs from cloud, servers, SaaS, identity, network, and a one-way OT feed: buffered pipeline, OCSF normalization, tiered retention, detections as code, and tamper-evident audit logs."
domain: "End-to-end case studies"
level: "Advanced"
status: Draft
estimated_time: "90-120 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D12-T07
  - D15-T01
  - D12-T05
  - D12-T08
  - D06-T04
  - D08-T03
  - D17-T01
prerequisites:
  - Security operations
  - Observability fundamentals, logs, metrics, and traces
  - Data security and privacy
  - Event streaming and log-based architecture
tags:
  - case-study
  - security-monitoring
  - log-pipeline
  - siem
  - ot-security
---

# Case study 07: Centralized enterprise logging and security monitoring platform

> A utility that keeps the lights on and the water clean cannot investigate what it never collected,
> and cannot afford to send every log line to its most expensive tool. This case builds one pipeline
> for every log source, from cloud APIs to a one-way feed out of the control network, decides per log
> class where each event lives and for how long, and makes the audit trail provable in front of a
> regulator, while keeping personal data in the logs under control.

!!! abstract "Case facts"
    **Level:** Advanced (Level 3 throughout) · **Time:** 90-120 minutes · **Status:** Draft ·
    **Last verified:** 2026-12-12

The case follows the [design method](../system-design-exercises/design-method.md) and applies
[Security operations](../security-architecture/security-operations.md),
[Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md),
[Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md),
[Storage architecture](../databases-and-storage/storage-architecture.md), and
[Data security and privacy](../security-architecture/data-security-and-privacy.md). It does not
re-teach SIEM, SOAR, or detection engineering; it designs the platform underneath them. Every number
is a labelled **Wexmoor assumption** (W-n) or arithmetic from one.

## Business context and outcome

Wexmoor Utilities (fictional, `wexmoor.example`) distributes electricity and supplies drinking water
in one region of an EU member state (W-1). It runs two IT data centres, one public cloud region, a
workforce of 4,000 employees and 900 contractors (W-2), and an operational technology (OT) estate:
two control centres and 140 field sites (substations, treatment works, pumping stations) (W-4).

Logging grew team by team. A SIEM covers domain controllers and perimeter firewalls with 14 days of
retention; cloud audit logs sit in each account; SaaS audit logs are never collected; OT logs stay on
local historians. Last year a suspicious VPN session could not be traced because its sign-in records
had expired, and nobody could say which sources had been silent for weeks. As operators in sectors of
high criticality, Wexmoor expects to fall under national law implementing the NIS2 Directive, whose
Article 23 sets reporting stages of 24 hours, 72 hours, and one month for significant incidents
(scope is for counsel to confirm).

Outcomes agreed with the CIO, the CISO, and the Head of OT Engineering:

- **O-1:** every in-scope source is collected centrally, and a silent source is noticed within minutes.
- **O-2:** detections are written, tested, and released like code, with measured coverage.
- **O-3:** each log class is kept as long as investigations and obligations need, provably unaltered.
- **O-4:** cost grows slower than log volume.
- **O-5:** OT is visible to the security team without any new path into OT.
- **O-6:** personal data in logs is minimized, access-controlled, and every query is audited.

## Stakeholders and users

| Stakeholder | What they need | Role in decisions |
|---|---|---|
| CISO | Detection coverage, evidence for regulators, a defensible cost | **Decision maker for security policy** (classes, retention, playbooks) |
| Head of OT Engineering | No risk to control systems | **Veto** on anything touching OT zones |
| SOC lead and 6 analysts, plus an overnight MDR provider (W-12) | Fast search, few false alerts, context in every alert | Users; own triage and playbooks |
| Detection engineers (2, W-12) | A rule pipeline with tests and sample data | Own the rule repository |
| Logging platform team (4 engineers, W-12) | An operable pipeline | Build and run it |
| Data protection officer and employee representatives | Minimization, purpose limits, access audit | Approve access model and retention for personal data |
| Internal audit | Proof that audit logs are complete and unaltered | Test controls yearly |
| CIO | One platform, predictable cost | **Decision maker for architecture** |

## Functional requirements

1. **FR-1** Collect from cloud (control-plane audit, flow, DNS), servers (agents), endpoints (EDR),
   the IdP, 12 SaaS products (APIs), network devices (syslog), applications (OTLP), and OT (one-way).
2. **FR-2** Buffer every accepted event durably and replay any window to any destination.
3. **FR-3** Parse, normalize security events to one schema, and enrich them with asset owner,
   criticality, identity context (worker type, department, manager from the IdP), and geolocation.
4. **FR-4** Route each event by class to the SIEM, the security data lake, and the archive; filter,
   summarize, or sample by class.
5. **FR-5** Manage detections as code: version, test, review, deploy, and measure them.
6. **FR-6** Run SOAR playbooks: enrichment automatically, containment in IT only after approval, and
   never automated actions into OT.
7. **FR-7** Search one year of security logs for an identity, host, or address during an investigation.
8. **FR-8** Store audit classes immutably, verify their integrity daily, and support legal holds.
9. **FR-9** Pseudonymize customer identifiers, restrict access by role, and audit every query.
10. **FR-10** Detect missing, late, or malformed data per source.

## Non-functional requirements (measurable targets)

| ID | Attribute | Target | How measured |
|---|---|---|---|
| NFR-1 | Latency | Class A searchable in the SIEM p95 ≤ 2 min; critical-rule alert p95 ≤ 5 min from event time | Synthetic canary events per source, timed end to end |
| NFR-2 | Durability | Zero loss of accepted events on any single component failure; a 24 h destination outage absorbed | Daily count reconciliation source vs buffer vs destinations |
| NFR-3 | Completeness | Silent-source alert within 30 min (10 min for OT feeds) | Heartbeat and volume-baseline checks per source |
| NFR-4 | Retention | Per class (table below); confirmed with counsel | Lifecycle policies audited quarterly |
| NFR-5 | Integrity | Classes A and E immutable for their retention; 100% of daily digests verified | Verification job report |
| NFR-6 | Privacy | Tier-1 analysts see pseudonyms only; re-identification needs a case id and a second approver; 100% of queries logged | Access review; query audit sample |
| NFR-7 | Search | SIEM 30-day search for one identity ≤ 60 s; lake 1-year search ≤ 10 min | Monthly benchmark queries |
| NFR-8 | OT safety | No IT-originated traffic into OT zones from logging | Gateway design review; quarterly test from the IT side |
| NFR-9 | Cost | ≤ 32,000 CU a month at today's volume; 30% yearly volume growth (W-13) without the same SIEM growth | Monthly FinOps report per class |

## Workload assumptions and capacity estimates

Source volumes are Wexmoor assumptions (W-5) measured during a two-week discovery; bytes are the
average raw event size.

| Source | Collection | Class | Events/s | Bytes | GB/day raw | To SIEM | SIEM GB/day |
|---|---|---|---|---|---|---|---|
| Cloud control-plane audit | Provider log delivery | A | 400 | 1,500 | 51.84 | 100% | 51.84 |
| Identity provider | API poller | A | 50 | 2,000 | 8.64 | 100% | 8.64 |
| SaaS audit (12 products) | API pollers | A | 100 | 1,500 | 12.96 | 100% | 12.96 |
| Server security events (2,500) | Agents | B | 10,000 | 800 | 691.20 | 60% | 414.72 |
| EDR telemetry and alerts (6,000) | Vendor export | B | 3,000 | 700 | 181.44 | 100% | 181.44 |
| Firewalls, VPN, proxies | Syslog over TLS | B | 15,000 | 400 | 518.40 | 30% | 155.52 |
| Cloud flow logs | Provider log delivery | C | 20,000 | 300 | 518.40 | 5% | 25.92 |
| DNS resolvers | Syslog over TLS | C | 8,000 | 250 | 172.80 | 10% | 17.28 |
| Applications (portal, billing) | OTLP | D | 3,000 | 1,000 | 259.20 | 15% | 38.88 |
| OT security feed | One-way gateway | E | 600 | 500 | 25.92 | 100% | 25.92 |
| **Total** | | | **60,150** | | **2,440.80** | 38% | **933.12** |

Each row is `events/s × bytes × 86,400 ÷ 10⁹`; for example cloud audit `400 × 1,500 × 86,400 ÷ 10⁹ =
51.84 GB/day`. The SIEM shares (W-7) come from routing rules: 60% of server events after dropping
noisy, low-value event types; 30% of firewall traffic (denies, VPN sessions, and allowed-flow
summaries); 5% of flow logs as summaries plus internet egress; 10% of DNS (queries leaving the
company resolvers); 15% of application logs (authentication, authorization, and admin events).

- **Rate:** 60,150 events/s average; at a peak factor of 3 (W-6), **180,450 events/s** design.
- **Bandwidth:** `2,440.8 GB ÷ 86,400 s = 28.25 MB/s` average, about **85 MB/s** at peak.
- **Buffer:** 24 h of everything with three replicas, `2,440.8 × 3 = 7,322 GB` ≈ **7.3 TB** of disk.
- **Processing:** at 5,000 events/s per vCPU for parse, normalize, and enrich (W-11),
  `180,450 ÷ 5,000 = 36.1` busy vCPU at peak; at 70% target utilization **52 vCPU**.
- **Volume by class (raw GB/day):** A 73.44, B 1,391.04, C 691.20, D 259.20, E 25.92.

**Retention by class (W-9; legal periods for counsel and the regulator to confirm):**

| Class | Contents | Hot (SIEM) | Warm (lake, queryable) | Cold (archive, WORM) |
|---|---|---|---|---|
| A Security audit | Cloud audit, IdP, SaaS admin | 90 days | 1 year | Years 2-7 |
| B Security telemetry | Servers, EDR, firewalls, VPN | 30 days | 1 year | None |
| C High-volume network | Flow, DNS | 30 days (subset) | 90 days | None |
| D Application | Security-relevant app events | 14 days (subset) | 30 days | None |
| E OT security | OT firewalls, jump hosts, OT monitoring | 90 days | 1 year | Years 2-7 |

**Storage by tier.** The SIEM stores ingested data at about 1:1 (index overhead offsets compression,
W-8); the lake stores columnar files at 8:1 (W-8).

- **Hot:** `73.44 × 90 + 751.68 × 30 + 43.2 × 30 + 38.88 × 14 + 25.92 × 90` =
  6,609.6 + 22,550.4 + 1,296 + 544.3 + 2,332.8 ≈ **33.3 TB**.
- **Warm (all raw data):** `(73.44 × 365 + 1,391.04 × 365 + 691.2 × 90 + 259.2 × 30 + 25.92 × 365) ÷ 8`
  = 3,350.7 + 63,466.2 + 7,776 + 972 + 1,182.6 ≈ **76.7 TB**.
- **Cold (classes A and E, six further years, at steady state):**
  `(73.44 + 25.92) ÷ 8 × 365 × 6` ≈ **27.2 TB**.

Class B dominates both raw volume (57%) and warm storage (83%); classes A and E are 4% of volume but
carry the seven-year obligation.

## Constraints and assumptions

- **C-1** One EU cloud region for the lake, archive, and pipeline; the SIEM is a SaaS product hosted
  in the EU (W-3). Log data stays in the EU by policy.
- **C-2** OT is segmented into zones and conduits in the spirit of IEC 62443; the OT DMZ at each
  control centre is the only place where IT and OT data meet. Wexmoor's OT assessor confirms any
  design that touches it.
- **C-3** Twelve months to full coverage, with 4 platform and 2 detection engineers (W-12).
- **C-4** Retention periods, the lawful basis for processing personal data in logs, and NIS2 scope
  are legal questions for counsel and the DPO; employee monitoring needs the employee
  representatives' agreement where national law requires it.
- **C-5** The existing SIEM contract ends in nine months; its successor is priced per GB ingested.

## Architecture options considered

| Option | Summary | Strengths | Weaknesses |
|---|---|---|---|
| A. Each team keeps its tools | Status quo plus a few more SIEM sources | No migration | No cross-source investigation; O-1, O-3 fail |
| B. Everything into one SaaS SIEM | All 2.44 TB/day ingested and retained in the SIEM | One tool, simplest operations | About 3.8 times the chosen cost (Cost model); retention priced at hot rates |
| C. Security data lake as record, SIEM for a routed subset (**chosen**) | One pipeline; every event to the lake, 38% to the SIEM, audit classes to a WORM archive | Meets O-1 to O-6; cost tracks the SIEM subset | Two query surfaces; needs a platform team |
| D. Lake only, detections run in the lake | No SIEM; scheduled queries on the lake | Cheapest storage | Minutes-to-hours detection latency, weak correlation and case tooling; NFR-1 fails |

## Chosen architecture and rationale

Option C. The rule in one sentence: **collect everything once, keep the lake as the system of record,
and pay SIEM prices only for what detections and fast triage need.**

```mermaid
flowchart TB
    subgraph SOURCES["Wexmoor sources"]
        CL["Cloud accounts<br/>audit, flow, DNS"]
        DC["Two data centres<br/>servers, network devices"]
        EP["Endpoints<br/>EDR"]
        SA["SaaS products and IdP<br/>audit APIs"]
        OT["OT control centres<br/>one-way feed"]
        CL ~~~ DC ~~~ EP
    end
    LP["Wexmoor logging and<br/>security monitoring platform"]
    subgraph PEOPLE["People"]
        SOC["SOC analysts<br/>and MDR provider"]
        DE["Detection engineers"]
        AUD["Internal audit, DPO"]
    end
    TI["Threat intelligence feeds"]
    CSIRT["National CSIRT<br/>NIS2 reports, by people"]
    SOURCES --> LP
    TI --> LP
    LP -->|"alerts, cases, search"| SOC
    DE -->|"rules as code"| LP
    LP -->|"evidence, access audit"| AUD
    SOC -.->|"incident notifications"| CSIRT
```

*Figure 1. System context (C4 level 1). Every source sends to one platform; nothing flows back to
OT; regulators are informed by people, not by the platform.*

How to read it: arrows show data direction. The OT arrow is physically one-way, and the CSIRT link is
dotted because reporting is a human decision taken with counsel.

```mermaid
flowchart TB
    subgraph COLLECT["Collection"]
        AG["Agents on servers<br/>OpenTelemetry Collector"]
        SY["Syslog receivers<br/>TLS, per site"]
        PO["API pollers<br/>IdP and SaaS"]
        CD["Cloud log delivery"]
        RX["One-way receiver<br/>OT feed"]
        AG ~~~ SY ~~~ PO
    end
    BUF[("Durable buffer<br/>replicated log, 24 h")]
    subgraph PROC["Processing"]
        PN["Parse, normalize to OCSF,<br/>enrich, pseudonymize"]
        RT["Route by class<br/>filter, summarize"]
        SD["Streaming detector<br/>12 critical rules"]
    end
    subgraph DEST["Destinations"]
        SIEM["SaaS SIEM<br/>hot, correlation"]
        LAKE[("Security data lake<br/>raw + normalized, warm")]
        ARC[("Archive<br/>WORM, classes A and E")]
        OBS["Observability backend<br/>operational app logs"]
    end
    SOAR["SOAR<br/>enrich, approve, act"]
    COLLECT --> BUF
    BUF --> PN --> RT
    BUF --> SD
    RT --> SIEM
    RT --> LAKE
    RT --> ARC
    AG -->|"ops logs, OTLP"| OBS
    SIEM -->|"alerts"| SOAR
    SD -->|"alerts"| SOAR
```

*Figure 2. Containers (C4 level 2). The buffer decouples every source from every destination; each
destination is an independent consumer that can fall behind and catch up.*

- **Collection.** OpenTelemetry Collector agents on servers read OS security logs and forward
  application logs over OTLP; per-site syslog receivers (RFC 5424 format over TLS) take network
  devices; pollers read IdP and SaaS audit APIs with checkpoints; cloud logs arrive by provider
  delivery; the one-way receiver takes the OT feed. Every collector has a local disk queue.
- **Buffer.** A replicated log (Apache Kafka is one open-source example) with topics per class,
  keyed by source, 24 h retention (ADR-03). Consumers commit offsets after a successful write.
- **Processing.** Stateless workers map each source format to an OCSF class, keep a pointer to the
  raw event, add enrichment, pseudonymize customer identifiers with a keyed hash, stamp the class and
  observed time, and route. The streaming detector evaluates the most critical class A and E rules
  directly from the buffer, so they survive a SIEM outage.
- **Destinations.** The SIEM holds the 30-to-90-day hot subset for correlation and triage. The lake
  holds all raw and normalized events in an open table format on object storage, partitioned by
  class, source, and day. The archive holds classes A and E in object storage with compliance-mode
  object lock (ADR-05). Operational application logs go to the existing observability backend, not
  to security tooling.

```mermaid
flowchart TB
    subgraph OTC["Each OT control centre"]
        OTZ["OT zones<br/>control systems"]
        DMZ["OT DMZ collector<br/>firewall, jump host, sensor logs"]
        GWY["One-way gateway<br/>hardware enforced"]
        OTZ --> DMZ --> GWY
    end
    subgraph DCS["Each IT data centre"]
        RCV["One-way receiver"]
        SYR["Syslog receivers, 2"]
        AGT["Agents on servers"]
        RCV ~~~ SYR ~~~ AGT
    end
    subgraph CLOUD["EU cloud region, log account"]
        KB[("Buffer: 3 brokers<br/>3 zones")]
        WK["Processing workers<br/>52 vCPU, autoscaled"]
        LK[("Lake and archive<br/>object storage")]
    end
    SAAS["SaaS SIEM and SOAR<br/>EU hosted"]
    GWY -->|"one direction only"| RCV
    DCS -->|"private link, TLS"| KB
    KB --> WK --> LK
    WK -->|"private connectivity"| SAAS
    OTC ~~~ DCS
    DCS ~~~ CLOUD
```

*Figure 3. Deployment. Each data centre forwards over private connectivity to the log account; OT
reaches IT only through the hardware one-way gateway.*

How to read it: the log account is separate from every workload account, and producers can write to
it but not delete. Each data centre's collectors queue 6 h on local disk (W-14) if the link drops.

## Request and data flow walkthrough

### Latency budget for a class A event

| Step | p95 budget |
|---|---|
| Source to collector (IdP API poll interval 60 s, W-15) | 60 s |
| Collector to buffer | 2 s |
| Normalize, enrich, route | 5 s |
| SIEM indexing until searchable | 30 s |
| **Searchable (NFR-1: 120 s)** | **97 s** |
| Streaming rule evaluation and SOAR case | 10 s |
| **Critical alert (NFR-1: 300 s)** | **107 s** |

Scheduled SIEM rules run every 5 minutes over a 15-minute event-time window, so non-critical
alerts arrive within about 10 minutes; only the 12 critical rules need the streaming path.

### Happy path: a sign-in becomes searchable and correlated

```mermaid
sequenceDiagram
    participant I as Identity provider
    participant P as API poller
    participant B as Buffer
    participant N as Normalizer
    participant S as SIEM
    participant L as Lake
    P->>I: read audit events since checkpoint
    I-->>P: 120 events
    P->>B: write to class-A topic, then save checkpoint
    B->>N: consume
    N->>N: map to OCSF Authentication 3002, enrich worker type and manager
    N->>N: stamp class A, observed time, raw pointer
    N->>S: index, hot 90 days
    N->>L: append raw and normalized, day partition
    N->>B: commit offset after both writes
    S->>S: correlation rule sees new ASN and MFA push burst
```

*Figure 4. Happy path. The poller saves its checkpoint only after the buffer accepts the batch, and
the normalizer commits only after both destinations accept, so a crash causes duplicates, not loss.*

Duplicates are harmless because each normalized event carries a deterministic id (a hash of source,
source event id, and time), which the lake and SIEM use to deduplicate.

### Failure path: the SIEM stops ingesting for six hours

```mermaid
sequenceDiagram
    participant B as Buffer
    participant R as SIEM router
    participant S as SIEM
    participant D as Streaming detector
    participant L as Lake
    participant A as Analyst
    R->>S: batch
    S-->>R: unavailable
    R->>R: retry with backoff, stop committing offsets
    Note over B,R: SIEM consumer lag grows, lake consumer unaffected
    B->>D: class A and E events
    D->>A: critical alerts continue via SOAR
    A->>L: ad hoc hunts on the lake during the outage
    S-->>R: available after 6 h
    R->>S: drain backlog at 3 times normal rate
    R->>S: rerun scheduled rules over the gap by event time
```

*Figure 5. Failure path. The buffer holds the SIEM's share; critical detections and the lake keep
working; scheduled rules are re-run for the gap window by event time, not ingest time.*

**Catch-up arithmetic.** The SIEM-bound rate is `933.12 ÷ 24 = 38.88 GB/h`, so 6 hours leave
`233.3 GB` of backlog. Draining at 3 times normal (W-16) gives `116.64 GB/h`, a net `77.76 GB/h`
above live traffic: `233.3 ÷ 77.76 ≈ 3.0 h` to catch up. A 24 h outage leaves 933 GB and takes about
12 h; beyond 24 h, the SIEM is backfilled from the lake.

### Incident walkthrough: a phished contractor reaches the OT jump host

```mermaid
sequenceDiagram
    participant X as Attacker
    participant I as Identity provider
    participant V as VPN
    participant J as OT DMZ jump host
    participant P as Platform
    participant O as SOAR
    participant A as On-call analyst
    participant E as OT engineer
    X->>I: 02:13 sign-in as contractor, MFA push burst
    X->>I: 02:19 push accepted, new country and ASN
    X->>V: 02:24 VPN session from same address
    P->>O: 02:26 alert, MFA fatigue then new-ASN VPN
    O->>O: enrich, vendor, manager, no approved maintenance
    O->>A: page via MDR escalation
    X->>J: 02:31 RDP to jump host outside maintenance window
    P->>O: 02:33 critical, OT jump host session not approved
    A->>O: 02:38 approve revoke sessions, disable account, end VPN
    O->>I: revoke and disable
    O->>V: terminate session
    A->>E: 02:41 call per OT runbook
    E->>E: 02:50 close vendor remote-access conduit at OT DMZ firewall
    A->>P: legal hold on related partitions, start case timeline
```

*Figure 6. Incident walkthrough. IT containment is automated after approval; OT containment is done
by an OT engineer by hand, because nothing from IT may act inside OT.*

The OT alert at 02:33 came over the one-way feed; enrichment compared the session with approved
maintenance windows exported nightly from the change management workflow. The investigation used
the lake for 90 days of the contractor's sign-ins and DNS lookups from the VPN address, and the
archive for the jump host's session logs. The CISO and counsel decided by 18:00 that the incident
was significant enough for an early warning, within the 24 h stage.

## Data model and storage decisions

- **Normalized schema.** Security events are mapped to the Open Cybersecurity Schema Framework (OCSF,
  version 1.10 checked today), whose classes are grouped in categories such as System Activity,
  Findings, Identity and Access Management, and Network Activity. Wexmoor adds a small extension:
  `wex.log_class` (A-E), `wex.site`, `wex.zone` (the IEC 62443 zone), `wex.raw_ref` (lake object
  and offset), and `wex.pseudonymized_fields`. Unmapped fields stay in the raw event.
- **Application logs** arrive as OpenTelemetry log records (the stable logs data model:
  `Timestamp`, `ObservedTimestamp`, `SeverityNumber`, `Body`, `Attributes`, `Resource`, trace
  context). Only security-relevant events (sign-in, permission change, admin action) are mapped to
  OCSF; the rest go to the observability backend (ADR-02).
- **Two timestamps.** Event time (when it happened) and observed time (when collected) are both
  kept; detections and retention use event time; the gap per source is a health metric.
- **Lake layout.** Raw events as compressed files per source and hour; normalized events in an open
  table format partitioned by class, day, and OCSF class, so a one-year identity search prunes to
  one class's partitions (NFR-7).

## API and integration contracts

| Contract | Semantics | Notes |
|---|---|---|
| Source onboarding manifest | Source id, owner, class, format, expected volume range, heartbeat interval, parser version | No source is collected without one; drives NFR-3 baselines |
| Buffer topics `logs.<class>.<source>` | At-least-once; key = source host or tenant | Schema id in the header; additive changes only |
| Normalized event | OCSF 1.10 class plus `wex.*` extension; deterministic event id | Parser changes ship with sample-based tests |
| SIEM ingestion | Batched HTTPS with retries; idempotent on event id | Vendor-specific; behind the router so it can be replaced |
| SOAR actions | Allow-listed IT actions with approval; OT actions absent by design | Every action logged to class A |
| OT one-way feed | Fixed-format records with sequence numbers and a 60 s heartbeat | Gaps detected on the IT side; no retransmission request is possible |

## Security and trust boundaries

**Integrity of audit logs (ADR-05).**

- Producers write to the log account with write-only roles; no workload or platform administrator can
  delete or shorten retention. Archive objects for classes A and E use **compliance-mode object lock**
  (WORM) for their retention, and legal holds suspend expiry during investigations (see
  [object lock](../databases-and-storage/storage-architecture.md#object-versioning-and-object-lock-worm)).
- **Tamper evidence:** each hourly batch file gets a SHA-256 hash; hashes are chained (each includes
  the previous one) and a signed daily digest is stored in a separate security account. A daily job
  recomputes and verifies them (NFR-5). This is the same idea as the append-only Merkle logs of
  Certificate Transparency (RFC 6962), done per batch rather than per event. OCSF 1.10 also offers a
  Record Integrity profile for per-event attestations; Wexmoor does not need that granularity yet.
- **Time:** IT hosts use NTP from internal servers; OT control centres use GPS-disciplined clocks;
  skew above 2 s (W-17) between event and observed time raises a source-health ticket.

**Access to logs that contain personal data (ADR-05).**

- Customer account numbers, email addresses, and client IP addresses from the portal are replaced by
  keyed-hash pseudonyms during normalization; the key lives in the KMS of the security account.
- Tier-1 analysts see pseudonyms; re-identification goes through a service that requires a case id
  and a second approver and logs the request (NFR-6). Employee user names stay visible, because
  security monitoring needs them; investigations that target one employee's behaviour follow a
  separate HR and legal process.
- Application teams see their own operational logs in the observability backend, never security
  classes. Every query on the SIEM and the lake is itself logged to class A, and the platform team's
  own access is reviewed by the SOC lead: the people who run the logs are watched by the logs.
- Collection minimizes first: no request bodies, tokens masked at the agent, payment data never
  logged. See [Data security and privacy](../security-architecture/data-security-and-privacy.md).

**OT boundary (ADR-04).** The OT DMZ collector gathers OT firewall logs, jump-host session logs, and
alerts from a passive OT network monitoring sensor, then sends them through a hardware one-way
gateway. No acknowledgements return, so loss is detected by sequence numbers and heartbeats on the IT
side; OT collectors are configured locally by OT engineers. Detections for OT map to the MITRE ATT&CK
for ICS matrix; see NIST SP 800-82r3 for OT security guidance.

## Reliability, failover, and disaster recovery

| Failure | Detection | What happens | Meets |
|---|---|---|---|
| SIEM ingestion down | Router errors, consumer lag | Figure 5: buffer holds, streaming rules continue, catch-up | NFR-2; NFR-1 for critical rules |
| Data-centre link down | Collector queue depth | Local disk queues hold 6 h (W-14), then forward | NFR-2 up to 6 h |
| One broker or zone lost | Broker metrics | Replication factor 3 over three zones; no loss | NFR-2 |
| Parser bug drops a field | Rule heartbeat tests fail, field-null rate rises | Roll back parser version; replay affected window from the buffer or lake raw | NFR-3 |
| OT feed gap | Sequence gap or missing heartbeat | Ticket to OT engineering after 10 min; data lost for the gap is recorded | NFR-3 |
| Lake region lost | Provider health | Archive replicated to a second EU region; lake rebuilt from replicated raw files; SIEM keeps hot data | RPO 1 h for raw files (W-18) |

## Scaling and performance strategy

- **Stateless workers** scale on consumer lag; partitions per topic are sized for 2× the design peak.
- **At 30% yearly growth** (W-13), raw volume reaches `2,440.8 × 1.3² ≈ 4,125 GB/day` in two years.
  Routing rules, not SIEM capacity, absorb it: each new source enters the lake by default and the SIEM
  only with a detection that needs it.
- **Search speed** in the lake comes from partition pruning (class, day, OCSF class) and per-partition
  statistics on identity and host fields, not from indexing everything.

## Observability and operations

- **Source health dashboard:** per source, events per minute against a 7-day baseline, event-to-
  observed delay, parse error rate, last heartbeat. A silent source pages the platform team (NFR-3);
  "no logs" is treated as an incident, not as quiet.
- **Pipeline SLOs:** consumer lag per destination, end-to-end canary latency (NFR-1), daily count
  reconciliation (NFR-2), digest verification (NFR-5). See
  [Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md).
- **SOC metrics:** alerts per day, precision per rule, median time to triage; untuned rules lose
  their paging severity until fixed (the alert-fatigue arithmetic is on the
  [security operations](../security-architecture/security-operations.md) page).

## Deployment and release strategy

- **Detections as code.** Rules live in Git, written in Sigma where portable and converted to the
  SIEM's language, each with an ATT&CK (enterprise or ICS) technique, severity, owner, playbook, log
  class, and sample events in OCSF form. CI checks syntax and conversion, replays positive samples
  (must fire) and a day of benign data (false-positive budget), then deploys to a staging SIEM tenant
  and, after review, to production. Daily heartbeat tests inject synthetic events for the critical
  rules. Coverage is the share of prioritized techniques with at least one tested rule.
- **Parsers and routing rules** are versioned the same way, tested against recorded samples, and
  rolled out per source; a rollback is a version change plus a replay.
- **Pipeline code** uses the platform's CI/CD with canary workers on one partition set first.

## Cost model

Illustrative rates (W-10), not prices: SIEM ingestion **1.0 CU per GB**, including 30 days of hot
search; extra hot retention **0.05 CU per GB-month**; lake object storage **0.01 CU per GB-month**;
archive **0.001 CU per GB-month**; compute **0.02 CU per vCPU-hour**.

| Line | Arithmetic | CU a month |
|---|---|---|
| SIEM ingestion | 933.12 GB/day × 30 × 1.0 | 27,994 |
| Extra hot retention (A and E, days 31-90) | (73.44 + 25.92) × 60 = 5,961.6 GB × 0.05 | 298 |
| Lake storage | 76,747.5 GB × 0.01 | 767 |
| Archive (steady state, year 7) | 27,199.8 GB × 0.001 | 27 |
| Compute: workers 52 + buffer 3 × 8 = 76 vCPU | 76 × 730 × 0.02 | 1,110 |
| **Total** | | **30,196** |

- SIEM ingestion is **93%** of the total; storage in all three tiers is under 4%. The lever is the
  routing table, not storage tiers.
- **Option B for comparison:** all 2,440.8 GB/day into the SIEM costs `2,440.8 × 30 = 73,224 CU` a
  month in ingestion, and one year of SIEM retention adds `2,440.8 × 335 × 0.05 ≈ 40,883 CU`:
  about **114,107 CU**, 3.8 times Option C.
- Lake query charges and the people cost of the platform team are not in CU; they decide the
  alternative below. NFR-9 holds with 6% headroom.

## Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| A routing rule drops events a future detection needs | Medium | Medium | Everything stays in the lake; new rules can backfill the SIEM from the lake |
| Parser changes silently break detections | Medium | High | Sample-based parser tests; daily heartbeat tests per critical rule |
| The logging platform itself is compromised | Low | High | Write-only producers, WORM, signed digests in a separate account, query audit |
| Pseudonymization key misuse | Low | High | Key in the security account's KMS; re-identification only through the approved service |
| OT feed treated as a path into OT | Low | Very high | Hardware one-way gateway; no OT actions in SOAR; quarterly test (NFR-8) |
| SIEM vendor lock-in through rule language | Medium | Medium | Sigma as source of truth; normalized OCSF data in Wexmoor's lake |

## Architecture Decision Records

### ADR-01: The security data lake is the system of record; the SIEM receives a routed subset

- **Context.** Investigations need a year of everything; detections need a fresh, correlated subset;
  SIEM pricing is per GB (C-5).
- **Decision.** Every event goes to the lake; routing rules send 38% (by volume) to the SIEM; audit
  classes also go to the archive.
- **Consequences.** Two query surfaces for analysts; the SIEM can be replaced by re-pointing the router;
  a detection that needs a new source must change the routing table, which is reviewed.

### ADR-02: Normalize security events to OCSF in the pipeline; application logs arrive as OpenTelemetry

- **Context.** One rule should match an event regardless of product (O-2); applications already emit
  OpenTelemetry.
- **Decision.** Map security events to OCSF 1.10 with a `wex` extension and keep the raw event;
  applications send OTLP, and only security-relevant records are mapped.
- **Consequences.** Parsers are code with tests; schema upgrades are planned releases; the
  observability and security stacks share collection but not destinations.

### ADR-03: A replicated buffer with 24 h retention between collection and every destination

- **Context.** Destinations fail independently (NFR-2); replay is needed for parser fixes.
- **Decision.** All sources write to the buffer; each destination is a separate consumer group that
  commits offsets only after a successful write; 12 critical rules run on the stream as well.
- **Consequences.** 7.3 TB of replicated disk; duplicates are possible and removed by event id.

### ADR-04: OT logs leave only through hardware one-way gateways from the OT DMZ

- **Context.** OT visibility is required (O-5); any inbound path is unacceptable (NFR-8, C-2).
- **Decision.** OT DMZ collectors send through one-way gateways; OT collectors are managed locally;
  SOAR has no OT actions.
- **Consequences.** No retransmission, so gaps are detected but not repaired; OT containment is
  manual (Figure 6), which is slower by design.

### ADR-05: WORM archive and signed hash chains for audit classes; pseudonymized personal data

- **Context.** Audit logs must be provably complete and unaltered (O-3); logs contain personal data
  (O-6).
- **Decision.** Compliance-mode object lock for classes A and E; hourly hashes chained into signed
  daily digests; customer identifiers pseudonymized at normalization; all queries audited.
- **Consequences.** Retention mistakes cannot be undone, so lifecycle policies need two approvers;
  investigators sometimes wait for re-identification approval.

## Alternative designs and why they were rejected

**Option B: one SaaS SIEM for everything.** All sources go straight to the SIEM, which stores them
for a year, with its own connectors, parsers, and archive tier.

At Wexmoor's volume it costs about 3.8 times Option C, and it keeps the normalized history in the
vendor's format, so leaving the vendor means re-ingesting years of data. It wins when:

- **Volume is small.** Option C costs about `11.9 CU` a month per GB/day of raw volume plus 1,110 CU
  fixed compute; Option B with 30-day retention costs `30 CU` per GB/day. On CU alone Option C pays
  above `1,110 ÷ (30 − 11.9) ≈ 61 GB/day`; with the platform engineers' cost added, the real threshold
  is several times higher.
- **There is no platform team.** Running a buffer, parsers, and a lake needs people (W-12: four); a
  team of two analysts is better served by a product.
- **Sources are mostly SaaS and cloud** with vendor-maintained connectors, and long retention is
  rarely queried.
- **The vendor offers cheap tiers.** Several SIEM products now include lower-cost storage tiers with
  slower search; if their price approaches lake storage and their query language suffices, the
  tiering in this design can live inside the product, at the cost of lock-in.

**Option D: lake only** wins for organizations that need forensic retention but accept hours of
detection delay, which a critical-infrastructure operator cannot.

## Questions for the learner

1. Server events grow 50% after a new agent version. Recompute raw GB/day, SIEM GB/day, and the cost
   total. Which routing rule would you revisit first?
2. The DPO asks to pseudonymize employee user names as well. What breaks in triage, and what design
   would meet both needs?
3. The OT feed loses 4 minutes of data during a gateway restart. What does NFR-3 require, and why
   can the platform not recover the data?
4. A regulator asks you to prove that a class A log from 30 months ago is unaltered. Walk through the
   evidence the design produces.
5. Option B's vendor offers an archive tier at 0.002 CU per GB-month with 12 h rehydration. Redo the
   comparison; does your decision change?

## Related topics

- **Before:** [Security operations](../security-architecture/security-operations.md); [Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md); [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md); [Data security and privacy](../security-architecture/data-security-and-privacy.md).
- **Alongside:** [Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md); [Incident management and SRE practices](../observability-and-sre/incident-management-and-sre-practices.md); [Storage architecture](../databases-and-storage/storage-architecture.md); [Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md); [Network security architecture](../security-architecture/network-security-architecture.md); [Warehouses, lakes, lakehouses, and data mesh](../data-engineering-and-analytics/warehouses-lakes-lakehouses-and-data-mesh.md); [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md); [Enterprise applications](../industry-architectures/enterprise-applications.md) (SaaS and IdP sources); [IoT and industrial](../industry-architectures/iot-and-industrial.md); [Case study 08](cs-08-multi-account-landing-zone-and-hub-and-spoke-network.md); [Case study 15](cs-15-zero-trust-application-architecture.md).
- **Next:** [cyber resilience](../emerging-architectures/cyber-resilience.md);
  [real-time systems](../emerging-architectures/real-time-systems.md).

## References

| Source | Type | Checked |
|---|---|---|
| OCSF, [schema browser](https://schema.ocsf.io/) and [releases](https://github.com/ocsf/ocsf-schema/releases) (version 1.10) | Open schema | 2026-12-12 |
| OpenTelemetry, [Logs data model](https://opentelemetry.io/docs/specs/otel/logs/data-model/) and [Collector](https://opentelemetry.io/docs/collector/) | Specification and documentation | 2026-12-12 |
| IETF, [RFC 5424: The Syslog Protocol](https://www.rfc-editor.org/rfc/rfc5424) | Standard | 2026-12-12 |
| IETF, [RFC 6962: Certificate Transparency](https://www.rfc-editor.org/rfc/rfc6962) | Standard (append-only Merkle logs) | 2026-12-12 |
| NIST, [SP 800-92](https://csrc.nist.gov/pubs/sp/800/92/final) and [SP 800-92 Rev. 1 draft](https://csrc.nist.gov/pubs/sp/800/92/r1/ipd) | Guidance (log management) | 2026-12-12 |
| NIST, [SP 800-82 Rev. 3: Guide to OT Security](https://csrc.nist.gov/pubs/sp/800/82/r3/final) | Guidance | 2026-12-12 |
| ISA, [ISA/IEC 62443 series](https://www.isa.org/standards-and-publications/isa-standards/isa-iec-62443-series-of-standards) | Standard publisher | 2026-12-12 |
| MITRE, [ATT&CK for ICS matrix](https://attack.mitre.org/matrices/ics/) | Knowledge base | 2026-12-12 |
| SigmaHQ, [Sigma rules](https://sigmahq.io/docs/basics/rules.html) | Open rule format | 2026-12-12 |
| CISA and partners, [Best Practices for Event Logging and Threat Detection](https://www.cisa.gov/resources-tools/resources/best-practices-event-logging-and-threat-detection) | Government guidance | 2026-12-12 |
| EUR-Lex, [Directive (EU) 2022/2555 (NIS2)](https://eur-lex.europa.eu/eli/dir/2022/2555/oj) and [Regulation (EU) 2016/679 (GDPR)](https://eur-lex.europa.eu/eli/reg/2016/679/oj) | Law | 2026-12-12 |

## Review notes

- Template H2s as in cs-13. Six Mermaid figures: context, containers, deployment, happy-path,
  failure-path, and incident sequences. Check Figures 2 and 3 (stacked subgraphs) at phone width.
- Wexmoor assumptions: W-1 one region of an EU member state; W-2 4,000 employees and 900 contractors; W-3 estate (2 DCs, one EU cloud region,
  2,500 servers, 6,000 endpoints, 12 SaaS audit sources, SaaS SIEM); W-4 two control centres, 140
  field sites; W-5 source volumes; W-6 peak factor 3; W-7 SIEM shares; W-8 SIEM 1:1, lake 8:1; W-9
  retention by class; W-10 rates; W-11 5,000 events/s per vCPU; W-12 team sizes; W-13 30% growth;
  W-14 6 h local queues; W-15 60 s IdP poll; W-16 3× drain rate; W-17 2 s skew; W-18 RPO 1 h.
  Recheck: 60,150 events/s, 2,440.8 and 933.12 GB/day, 33.3 / 76.7 / 27.2 TB, 7.3 TB buffer,
  52 vCPU, 30,196 versus 114,107 CU, 3.0 h catch-up, 61 GB/day break-even.
- Checked 2026-12-12: OCSF 1.10 is the latest release (GitHub release 2026-11-20; schema API reports
  1.10.0), with the Record Integrity profile and the category names used; OpenTelemetry logs data
  model status Stable (specification v1.63.0), field names checked; NIS2 Article 23 stages (24 h,
  72 h, one month) and the drinking water and electricity sectors in Annex I confirmed on EUR-Lex;
  NIST SP 800-92 Rev. 1 is still an initial public draft (October 2023). All URLs returned HTTP 200.
- Legal points (NIS2 scope, retention periods, lawful basis, employee monitoring) are left to counsel,
  the DPO, and employee representatives (C-4); IEC 62443 is cited at principle level only.
