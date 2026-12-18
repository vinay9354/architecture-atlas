---
title: Cyber resilience
description: "Designing for an adversary already inside: deception and honeytokens, threat hunting, purple teaming, attack surface and control validation, identity threat detection, supply-chain risk, and ransomware-resilient recovery."
domain: "Advanced and emerging architecture"
level: Advanced
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-17
coverage_ids:
  - D27-T06
prerequisites:
  - Security operations
  - Identity and access management
  - Disaster recovery strategies
  - Infrastructure and supply-chain security
tags:
  - emerging-architectures
  - cyber-resilience
  - ransomware
  - deception
  - threat-hunting
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Cyber resilience

> Prevention fails eventually; the question is what happens next. A ransomware crew that reaches
> the corporate network goes for three things before it encrypts anything: administrator
> credentials, the backups, and the tools you would use to recover. Cyber resilience is the
> architecture that keeps those out of reach, notices the intruder while it is still looking around,
> and proves, with a stopwatch, that the business can be restored to a trusted state in time.

!!! abstract "Page facts"
    **Level:** Advanced (what each practice is: Level 1; restore-time arithmetic, deception
    placement, and exercise plans: Level 2; tiering, recovery environment, and the resilience
    programme as a design: Level 3) · **Status:** Draft · **Time:** 60-75 minutes ·
    **Last verified:** 2026-12-17

## Learning objectives

After this page you should be able to:

- Explain how cyber resilience differs from prevention and from disaster recovery, using the
  anticipate, withstand, recover, and adapt goals.
- Place deception (honeypots, honeynets, honeytokens) where intruders look, and design the alerting
  and upkeep behind them.
- Run threat hunting from a hypothesis backlog, and plan adversary simulation and purple-team
  exercises mapped to MITRE ATT&CK tactics.
- Describe attack surface management, continuous control validation, identity threat detection and
  response, and supply-chain risk as parts of one programme.
- Design ransomware-resilient recovery: immutable, isolated backups, tiered administration, a
  recovery environment, and restore times tested against the RTO.

## Prerequisites

- [Security operations](../security-architecture/security-operations.md) — the detection pipeline,
  detection engineering with ATT&CK, incident response, and the ransomware variant of its tabletop.
- [Identity and access management](../security-architecture/identity-and-access-management.md) —
  privileged access, JIT, break-glass, and AtlasMart's 29 cloud accounts.
- [Disaster recovery strategies](../reliability-and-disaster-recovery/disaster-recovery-strategies.md)
  — tiers, immutable and air-gapped copies, and AtlasMart's restore arithmetic.
- [Infrastructure and supply-chain security](../security-architecture/infrastructure-and-supply-chain-security.md)
  — posture management, SBOMs, signing, and admission control.

## The problem this solves

Security programmes are usually built to keep attackers out, and DR plans to survive failures that do
not fight back. A ransomware intrusion breaks both assumptions. The attacker is inside, often for
days, using valid credentials that look like staff. It deletes or encrypts backups first, because
backups are what make the ransom unnecessary. It may compromise the identity provider or the
deployment pipeline, so the runbook's first step ("sign in to the console") fails. And the newest
backup may contain the attacker's changes. Organizations with good firewalls and good DR still end up
negotiating, because nobody designed for an adversary who targets recovery itself.

## What it is

NIST SP 800-160 Volume 2 Revision 1 defines **cyber resiliency** as the ability to anticipate,
withstand, recover from, and adapt to adverse conditions, stresses, attacks, or compromises on
systems that use or are enabled by cyber resources. In practice it is a set of practices that assume
breach and ask "then what?":

| Goal | Question | Practices on this page |
|---|---|---|
| Anticipate | Where will they come from, and do our controls still work? | Attack surface management, supply-chain risk, continuous control validation |
| Withstand | Can we see them and limit what they reach? | Deception, threat hunting, identity threat detection and response, tiered administration |
| Recover | Can we restore a trusted state in time? | Immutable, isolated backups, recovery environment, tested restore times |
| Adapt | Do we get better after each test or incident? | Adversary simulation, purple teaming, turning hunts into detections |

It overlaps two neighbours. **Security operations** detects and responds
([Security operations](../security-architecture/security-operations.md)); **disaster recovery**
restores after failure ([Disaster recovery strategies](../reliability-and-disaster-recovery/disaster-recovery-strategies.md)).
Cyber resilience adds the adversary to DR and the recovery deadline to security. The NIST
Cybersecurity Framework 2.0 (February 2024) frames the same span with six functions: Govern,
Identify, Protect, Detect, Respond, and Recover; NIST IR 8374r1 (June 2026) applies them to
ransomware.

The maturity labels are this page's judgment as of 2026-12-17, not an industry standard:
**Established** (widely practised, documented), **Maturing** (in use, practices still settling),
**Emerging** (early).

| Practice | Maturity (2026-12-17) | Architect's one-line view |
|---|---|---|
| Immutable, isolated backups with restore tests | Established | The single control that most often decides whether a ransom is paid |
| Tiered administration, privileged access workstations | Established | Stops one stolen credential from reaching the recovery plane |
| Honeytokens and canary credentials | Established | Cheap, high-fidelity tripwires; upkeep is the cost |
| Hypothesis-driven threat hunting | Established | Needs good telemetry first; output is new detections |
| Adversary emulation and purple teaming | Established | Tests detection and response, not only prevention |
| Isolated recovery environment | Maturing | Designs vary; must not depend on the systems it replaces |
| Internal decoy hosts and honeynets at scale | Maturing | Useful on flat networks; keep low-interaction |
| External attack surface management | Maturing | Finds what nobody registered; ownership is the hard part |
| Continuous control validation | Maturing | Safe, scheduled tests that controls still fire |
| Identity threat detection and response | Maturing | Identity is the main attack path; signals and response still settling |
| Supply-chain risk management for suppliers | Maturing | Practices exist; supplier evidence is uneven |
| AI-assisted hunting and triage | Emerging | Analyst decides; see [Advanced AI architectures](advanced-ai-architectures.md) |

## Mental model

Think of a ship designed for fire, not only for calm seas. Watertight bulkheads stop one flooded
compartment sinking the ship (segmentation and tiered administration). Lifeboats are stored where
the fire cannot reach and are lowered in drills, with a stopwatch (isolated backups and restore
tests). Smoke detectors sit in the cargo hold where fires start, not only on the bridge (deception
tokens where intruders stage). Crews run fire drills with a pretend fire to see who responds and how
fast (purple teaming).

**Where the analogy breaks:** fire does not read your plans. An intruder does: it looks for the
lifeboats first, waits for a holiday, and avoids the detectors it recognizes. Resilience controls
must work even when the attacker knows they exist, which is why immutability and separation of
identities matter more than secrecy.

## Key terms

| Term | Meaning on this page |
|---|---|
| Cyber resiliency | The ability to anticipate, withstand, recover from, and adapt to attacks and compromises (NIST SP 800-160 Vol. 2) |
| Honeypot / honeynet | A decoy system / network of decoys with no production purpose, so any interaction is suspicious |
| Honeytoken | A decoy credential, file, record, or identifier whose use or appearance raises an alert |
| Threat hunting | Proactive, hypothesis-driven search for intrusions that existing detections missed |
| Adversary emulation | Replaying a known adversary's behaviours, mapped to ATT&CK, under agreed rules of engagement |
| Purple teaming | Attack-side and defence-side staff working together, step by step, to test and tune detections |
| Attack surface management (ASM) | Continuous discovery and ownership of exposed assets, including unknown ones |
| Continuous control validation | Scheduled, safe tests that check controls still block or detect what they should |
| Identity threat detection and response (ITDR) | Detecting and responding to attacks on identity systems and credentials |
| Tiered administration | Separating admin identities and devices by what they control, so lower tiers cannot reach higher ones |
| Privileged access workstation (PAW) | A hardened device used only for administration of a tier |
| Isolated recovery environment (IRE) | Pre-built infrastructure, identities, and tooling for restoring after a compromise, independent of production |
| Last known-clean point | The latest restore point that investigation shows predates the attacker's changes |

## How it works

### Deception: honeypots, honeynets, and honeytokens

Deception places things that no legitimate user or system should touch where an intruder is likely
to look. Because legitimate use is zero, an alert is high-fidelity, unlike most detections.

- **Honeypots** are decoy systems. *Low-interaction* honeypots emulate a service banner or login
  prompt and record connections; *high-interaction* honeypots are real systems instrumented for
  observation, which are riskier and mostly for research teams. A **honeynet** is a network of them.
  In an enterprise, low-interaction decoys inside server and backup segments are the useful kind.
- **Honeytokens** are decoy data: a credential for an account with no rights, a cloud key identifier
  with no permissions, a document named like a runbook, a database row for a customer who does not
  exist, a DNS name nobody resolves. MITRE D3FEND lists such techniques (decoy user credential, decoy
  file, and others) under its Deceive tactic.

Design rules: every token is **unique per location**, so a hit says where the intruder looked; tokens
**grant nothing** and must never be real secrets; an **inventory** maps each token to its location and
owner; alerts route to the SOC at high severity ([case study 07](../end-to-end-case-studies/cs-07-centralized-logging-and-security-monitoring.md)
shows such a pipeline); and each token is **fire-tested** on a schedule, because a tripwire whose log
source silently stopped is worse than none. Decoys that touch staff (fake accounts in shared tools)
may need review with HR, a works council, or counsel.

**Figure 1 — A honeytoken tripwire.** The token is useless as a credential; its only value is the
alert it causes.

```mermaid
sequenceDiagram
    participant X as Intruder on a laptop
    participant F as IT file share
    participant I as Identity provider
    participant S as SIEM
    participant C as SOC analyst
    X->>F: Reads runbook with decoy backup admin account
    X->>I: Sign-in attempt as the decoy account
    I-->>X: Denied (account has no rights)
    I->>S: Sign-in event for a registered honeytoken
    S->>C: High-severity alert, planted location, source device
    C->>C: Isolate device, start incident response
```

How to read it: the decoy fails exactly like a wrong password would, so the intruder learns little,
while the SOC learns the source device and which planted location was read.

### Threat hunting

**Threat hunting** assumes something has already slipped past the detections and goes looking for it.
It starts from a **hypothesis** ("an identity is enumerating backup configuration outside change
windows"), grounded in ATT&CK techniques, threat intelligence, or the organization's own risks; picks
the data that would show it; searches; and ends in one of three outcomes: an incident, a new or
tuned detection rule (so the same hunt never needs repeating by hand), or a documented gap in
telemetry. A **hunting backlog** prioritizes hypotheses by impact and by how poorly existing
detections cover them. Hunting depends on retention and coverage designed in advance, which is why
the logging platform comes first ([Security operations, step 3](../security-architecture/security-operations.md#step-3-detection-engineering)).

### Adversary simulation and purple teaming

**Red teaming** tests the organization end to end against a realistic objective, usually without
telling defenders. **Adversary emulation** replays a specific adversary's behaviours from threat
intelligence. **Purple teaming** puts both sides in the room: the attack side performs one behaviour,
the defence side checks what was logged, detected, and done, and they tune before moving on. For an
architect the important parts are the **plan** (objectives mapped to ATT&CK tactics and techniques,
expected controls, pass criteria), the **rules of engagement** (written authorization, scope,
test accounts and data, stop conditions, safe tooling), and **follow-through** (each miss becomes a
ticket with an owner).

MITRE ATT&CK's current version is **v20.1** (released 13 October 2026, checked 2026-12-17). Enterprise
ATT&CK has 15 tactics. Since v19 (April 2026), the former Defense Evasion tactic is split into
**Stealth** (TA0005, blending in) and **Defense Impairment** (TA0112, breaking security tools and
telemetry); older plans and detection mappings that cite Defense Evasion need updating.

**Figure 2 — The purple-team loop.** Each exercise ends in a measured result and a change.

```mermaid
flowchart TB
    P["Plan: tactic, technique,<br/>expected control, pass criterion"] --> E["Emulate one behaviour<br/>with safe tooling and test data"]
    E --> O["Observe: logged? detected?<br/>how fast? response?"]
    O --> T["Tune: new rule, fixed log source,<br/>changed control"]
    T --> R["Re-test and record coverage"]
    R --> P
```

How to read it: the cycle is small and repeated; coverage is measured as techniques with a tested
detection, not as the number of rules.

### Attack surface management

**Attack surface management** keeps a live inventory of what an attacker can reach and who owns it.
**External** ASM discovers internet-facing assets from the outside: domains and subdomains,
certificates in Certificate Transparency logs, cloud IP ranges, exposed services, and forgotten test
sites. **Internal** and **cloud** views come from posture management
([Infrastructure and supply-chain security, step 2](../security-architecture/infrastructure-and-supply-chain-security.md#step-2-assess-posture-continuously-cspm-cwpp-ciem-cnapp)).
The output that matters is not the list but the **ownership**: every asset has a team, a reason to
exist, and a patch path, and unowned assets are removed. Remote-access services and edge devices get
first priority, because ransomware intrusions often start there.

### Continuous control validation

Controls drift: a log source stops, an egress rule is widened, an endpoint agent is excluded from a
server group. **Continuous control validation** runs scheduled, safe tests that check each control
still blocks or detects what it should, for example an attempt to reach a known-blocked destination,
a benign test file that endpoint protection should flag, an attempt by a production role to delete a
locked backup, or replayed log samples that a detection must catch. Breach and attack simulation
products automate this; detection-as-code tests in CI cover the detection half. Restore tests are
the same idea applied to recovery, and they belong in the same report.

### Identity threat detection and response

Most intrusions use valid accounts, so the identity plane needs its own detection and response.
**ITDR** watches identity providers, directories, and cloud control planes for signals such as
repeated MFA prompts to one user, a session token used from a new device or network, sign-ins that
bypass a conditional access policy, new federation trusts or identity-provider policy changes,
privileged group changes outside a ticket, unusual OAuth consent grants, and use of dormant or
break-glass accounts. Responses are identity actions: revoke sessions and tokens, disable the
account, reset credentials, remove the new trust, and require re-registration of MFA. Prevention sits
in [Identity and access management](../security-architecture/identity-and-access-management.md)
(phishing-resistant MFA, JIT, break-glass); ITDR assumes those can still be bypassed.

### Supply-chain risk

Suppliers are part of the attack surface: software and libraries, SaaS providers, managed service
providers with remote access, and hardware. **Cyber supply chain risk management** (NIST SP 800-161
Rev. 1, updated November 2024) tiers suppliers by the access and criticality they have, sets security
requirements in contracts (incident notification, evidence, right to audit), constrains their access
(named accounts, JIT, session recording, a separate admin tier), and plans exit. Software supply-chain
controls (SBOMs, signing, provenance, admission) are in
[Infrastructure and supply-chain security, step 4](../security-architecture/infrastructure-and-supply-chain-security.md#step-4-know-what-you-ship-sbom-pinning-provenance-signatures).
A supplier with standing remote administration into many customers is a classic ransomware path:
ATT&CK tracks it as Trusted Relationship (T1199, Initial Access).

### Ransomware-resilient design

The CISA #StopRansomware Guide recommends offline, encrypted backups that are regularly tested, and
NIST IR 8374r1 maps ransomware risk to CSF 2.0 outcomes. As architecture, that becomes six rules:

1. **Backups the production plane cannot destroy:** immutable retention locks and separate vault
   accounts ([DR, step 4](../reliability-and-disaster-recovery/disaster-recovery-strategies.md#step-4-protect-the-copies-immutable-air-gapped-cross-region)).
2. **Recovery identities outside the blast radius:** vault and recovery-environment administrators
   do not federate from the corporate identity provider, sign in from PAWs, and need two people for
   destructive changes.
3. **Tiered administration:** credentials for the identity and recovery planes are never used on
   lower-tier devices.
4. **A recovery environment** that does not depend on production identity, CI, DNS, or monitoring.
5. **Restore times measured, not estimated,** against the RTO, including the steps a compromise adds:
   finding the last known-clean point, scanning, and rebuilding from trusted images.
6. **Detection where staging happens:** deception, ITDR, and hunts aimed at the behaviours that
   precede encryption (discovery of backups, disabling security tools, bulk reads, exfiltration).

Whether to pay a ransom is not an architecture decision: it involves leadership, counsel, insurers,
and law enforcement. Architecture's job is to make the option unnecessary.

## Worked example: AtlasMart assumes ransomware reaches the corporate network

The [security operations tabletop](../security-architecture/security-operations.md#the-same-scenario-as-a-ransomware-variant)
left a finding: ransomware recovery from a daily immutable copy could lose up to a day against an RPO
of 5 minutes. AtlasMart now designs for the scenario explicitly.

### Starting facts and assumptions

Reused facts: 3,500 identities and 120 SaaS apps; 29 cloud accounts with JIT production access and
break-glass identities ([IAM](../security-architecture/identity-and-access-management.md#the-workforce-flow-sso-into-29-accounts));
DR tiers with tier 1 (checkout, payments, order tracking) at RPO 5 min / RTO 1 h, tier 2 at RTO 4 h;
immutable backups in separate vault accounts; a 430 GB tracking event store restored at an assumed
200 MB/s ([DR worked example](../reliability-and-disaster-recovery/disaster-recovery-strategies.md#tier-2-tier-3-and-the-harder-case)).

| ID | Assumption (for this example) |
|---|---|
| CR-1 | The attacker controls one employee laptop and a standard directory account, and aims to steal data, then encrypt |
| CR-2 | Vault and recovery accounts use local identities with hardware keys, not federated from the corporate IdP |
| CR-3 | Tier 0 has 8 named administrators; destructive vault changes need two of them |
| CR-4 | Database WAL segments are archived every 60 s to an object-locked bucket in the vault account |
| CR-5 | A nightly automated restore test leaves a restored copy of each tier 1 database in the recovery environment (warm copy) |
| CR-6 | Recovery step durations from restore tests: open recovery environment 10 min, deploy signed images 20, validate and scan 15, switch traffic 5, WAL replay onto the warm copy 20 |
| CR-7 | Orders database 250 GB; order history (tier 2) 200 GB |
| CR-8 | Tier 2 rebuild: cluster from IaC 45 min, deploy and sync 30, validate 30, switch 5 |
| CR-9 | Restore tests monthly for tier 1, quarterly for tier 2 |
| CR-10 | 24 deception tokens in 8 location types, each fire-tested every 30 days |
| CR-11 | SOC targets: deception alerts to an analyst within 5 minutes |

### Immutable, isolated backups and restore times against the RTO

CR-4 closes most of the tabletop's gap: with locked WAL segments every 60 s, AtlasMart can restore to
any point up to the last known-clean point. The loss is then the time between that clean point and
recovery, which investigation decides; data after it is rebuilt from other sources where possible
(the 12 carriers' signed scan events can be resent; payments reconcile from PSP records).

Restore steps run partly in parallel: data restore and deployment both start once the recovery
environment is open; validation needs both; the switch comes last. The critical path is
`open + max(data, deploy) + validate + switch`:

| Restore test | Tier, RTO | Critical path (minutes) | Result |
|---|---|---|---|
| Order tracking, full restore of 430 GB | 1, 60 | 10 + max(36, 20) + 15 + 5 = 66 | **Fails by 6** |
| Order tracking, warm copy + WAL replay | 1, 60 | 10 + max(20, 20) + 15 + 5 = 50 | Passes, 10 min margin |
| Orders, full restore of 250 GB | 1, 60 | 10 + max(21, 20) + 15 + 5 = 51 | Passes, 9 min margin |
| Order history, 200 GB, rebuild cluster | 2, 240 | max(45 + 30, 17) + 30 + 5 = 110 | Passes, 130 min margin |

Restore times come from `GB × 1,000 ÷ 200 MB/s ÷ 60`: 430 GB takes 35.8 minutes, 250 GB 20.8, and
200 GB 16.7. Run serially, the first test would take 86 minutes. The warm copy (CR-5) is what
keeps order tracking inside one hour; if investigation finds the clean point is older than the last
nightly copy, the full restore applies and the RTO is missed by about 6 minutes. That exception is
recorded for business sign-off rather than hidden.

### Tiered admin identities

| Tier | Controls | Examples at AtlasMart | Admin identities and devices |
|---|---|---|---|
| 0 | Identity and recovery planes | Corporate IdP, cloud management account and SSO, key policies, backup vault accounts, recovery environment, image-signing keys | 8 named admins (CR-3), separate admin accounts, hardware keys, PAWs only; vault and recovery use local identities (CR-2) |
| 1 | Production workloads | Production workload and platform accounts, clusters, databases | JIT ProdOperator and PlatformAdmin sets (IAM page); PAWs or hardened admin desktops |
| 2 | People, endpoints, SaaS | 3,500 identities, laptops, 120 SaaS apps | Helpdesk and SaaS admins on managed devices |

Rules: a higher-tier credential never signs in on a lower-tier device; lower tiers cannot administer
higher ones; no service account spans tiers. In CR-1's scenario, the stolen laptop and directory
account are tier 2: they can reach neither JIT production roles (approval required) nor the vault
(not federated). An attacker who later compromised the corporate IdP (tier 0) would still not reach
the vault or recovery accounts.

### The recovery environment

**Figure 3 — Where AtlasMart recovers from.** Arrows are the only allowed flows; nothing flows from
production or the corporate network into the vault or the recovery environment.

```mermaid
flowchart TB
    subgraph CORP["Corporate network and IdP (assume compromised)"]
        LAP["Laptops, file shares,<br/>SaaS, directory"]
    end
    subgraph PRODP["Production cloud accounts"]
        DB[("Tier 1 databases")]
        JOB["Backup jobs,<br/>write-only roles"]
        DB --> JOB
    end
    subgraph VAULT["Vault accounts (local identities)"]
        BK["Immutable backups,<br/>locked WAL archive"]
        ART["Signed images,<br/>IaC repository mirror"]
        BK ~~~ ART
    end
    subgraph IRE["Isolated recovery environment"]
        WARM["Warm copies from<br/>nightly restore tests"]
        TOOLS["Scanners, forensics,<br/>out-of-band comms"]
        WARM ~~~ TOOLS
    end
    CORP ~~~ PRODP
    JOB --> BK
    BK --> WARM
    ART --> IRE
```

How to read it: the recovery environment pulls from the vault, never from production, and is
administered with the vault's local identities. It has its own network with no route to production
or corporate networks, its own DNS zone for the switch, and a communications plan that does not use
corporate email or chat. Recovery order: identity for the recovery environment, network and DNS,
tier 1 data, tier 1 services, payment and carrier connectivity, then customer communication.

### Deception tokens in likely staging locations

Intruders preparing ransomware look for credentials, backup systems, and data worth stealing.
AtlasMart plants tokens there (CR-10, three per location type):

| Location type | Token | Alert source |
|---|---|---|
| IT file share runbooks | Document naming a decoy backup admin account | IdP sign-in attempts for that account |
| Shared password-manager folder | Decoy entry for an "old backup console" pointing to a decoy host | Honeypot connection |
| Legacy CI job variables | Decoy cloud key identifier with no permissions | Cloud audit log, any call using it |
| Archived configuration repository | Decoy database connection string | Decoy database endpoint |
| Backup network segment | Low-interaction decoy host | Any connection |
| Directory | Privileged-looking account with no rights | Authentication and ticket requests |
| Cloud storage | Decoy "finance exports" bucket with decoy files | Storage access logs |
| Customer database | Canary customer rows with addresses at a monitored `.example` domain | Mail arriving at those addresses means data left |

The tokens sit along CR-1's likely path: the laptop's user can read the file share and the
repository, so a single read followed by a sign-in attempt names the device within minutes.

### Hunting hypothesis backlog

| # | Hypothesis | ATT&CK v20.1 | Data | If found nothing |
|---|---|---|---|---|
| H1 | An identity is listing backup plans, snapshots, or retention settings outside change windows | Discovery; Inhibit System Recovery (T1490, Impact) | Cloud audit logs | Detection: backup API reads by non-backup roles |
| H2 | An admin credential is used from a device that is not a PAW | Valid Accounts (T1078) | IdP sign-ins, device IDs | Conditional access check plus alert |
| H3 | Security agents went silent on a group of hosts at once | Disable or Modify Tools (T1685, Defense Impairment) | Agent health, SIEM source heartbeat | Source-silence rule per host group |
| H4 | A host reads unusually many files on shares, then a new web destination receives large uploads | Data from Network Shared Drive (T1039); Exfiltration Over Web Service (T1567) | File-share audit, egress proxy | Volume baseline per user and destination |
| H5 | Remote access tools appear on servers where IT did not install them | Remote Access Tools (T1219, Command and Control) | Endpoint inventory | Allowlist check in posture management |
| H6 | Identity-provider or tenant policy changed without a ticket | Domain or Tenant Policy Modification (T1484) | IdP audit log | ITDR rule tied to change tickets |

### Purple-team exercise plan

Exercises run quarterly in an agreed window, with written authorization, test accounts, synthetic
data, safe simulation tooling, and a stop condition owned by the SOC lead. Each row states what is
tested and what must happen, not how an attacker would do it.

| # | Tactic (v20.1) | Technique | What is exercised | Pass criterion |
|---|---|---|---|---|
| 1 | Initial Access (TA0001) | Phishing (T1566) | A benign simulated lure to a consenting pilot group | Reported and triaged within 30 min |
| 2 | Credential Access (TA0006) | Unsecured Credentials (T1552) | A test workstation opens a planted decoy credential | Honeytoken alert to an analyst within 5 min (CR-11) |
| 3 | Discovery (TA0007) | Account Discovery (T1087) | A standard test account queries privileged groups | Anomaly detected within 15 min |
| 4 | Lateral Movement (TA0008) | Remote Services (T1021) | A standard workstation tries to reach the backup segment | Blocked by segmentation; decoy host alerts |
| 5 | Privilege Escalation (TA0004) | Valid Accounts (T1078) | A tier 1 test admin signs in from a non-PAW device | Denied by conditional access; alert raised |
| 6 | Defense Impairment (TA0112) | Disable or Modify Tools (T1685) | An endpoint agent is stopped on one test host | Agent-health alert within 10 min |
| 7 | Stealth (TA0005) | Indicator Removal (T1070) | A test host's local log is cleared | Gap detected from the central copy |
| 8 | Exfiltration (TA0010) | Exfiltration Over Web Service (T1567) | A synthetic file goes to an unsanctioned test storage endpoint | Egress blocked or alerted within 15 min |
| 9 | Impact (TA0040) | Inhibit System Recovery (T1490) | A production test role tries to delete a recovery point and shorten a lock in a test vault | Denied by the lock; alert within 5 min |
| 10 | Impact (TA0040) | Data Encrypted for Impact (T1486) | A benign simulator encrypts canary files on an isolated test share | Detected within 5 min; host isolated within 10 min |

Results become a coverage line per tactic, and each miss becomes a ticket with an owner and a re-test
date. Exercises 2, 4, and 9 also validate the deception and vault designs above.

## Real-world architecture example

A common shape for a resilience programme: a **tiered identity design** with PAWs and a recovery
plane that does not federate from the corporate IdP; **backup vaults** with compliance-mode locks in
separate accounts and a locked log archive; an **isolated recovery environment** with warm copies from
automated restore tests; **deception** registered in an inventory and fire-tested; a **SIEM and data
lake** that keep enough history for hunts ([case study 07](../end-to-end-case-studies/cs-07-centralized-logging-and-security-monitoring.md));
**ITDR** on the identity plane; **external ASM** with owner assignment; and a **validation calendar**
of restore tests, control tests, and purple-team exercises reported together against ATT&CK tactics
and RTOs.

## Design choices and trade-offs

| Choice | Favor when | Avoid when |
|---|---|---|
| Warm restored copies in the recovery environment | Tier 1 RTO too short for a full restore | Data too large to restore nightly; then shorten other steps |
| Local identities for vault and recovery | The corporate IdP is in the blast radius | No team can keep a second identity system disciplined |
| Low-interaction decoys | Internal segments; small team | High-interaction research needs (separate, isolated programme) |
| Honeytokens only, no decoy hosts | Little network visibility; cheap start | Flat networks where hosts are what intruders scan |
| Continuous control validation product | Many controls, frequent drift | Few controls; scripted tests suffice |
| Full red team | Mature detection; testing response end to end | Basic logging gaps remain; purple teaming finds more per day |

## Failure modes and anti-patterns

- **Backups administered by the corporate IdP.** Detect: vault roles assignable from SSO. Prevent:
  local identities, two-person rule, compliance-mode locks.
- **Untested restore times.** Detect: RTO evidence older than the test cadence. Prevent: automated
  restore tests with timings in the resilience report.
- **Recovery environment that needs production.** Detect: the runbook's first step uses corporate
  SSO, chat, or CI. Prevent: rehearse recovery with those systems declared unavailable.
- **Stale or leaky deception.** Detect: tokens not fire-tested; a decoy that is a real credential.
  Prevent: inventory, monthly tests, tokens that grant nothing.
- **Hunts that end in a slide.** Detect: hunt findings without detections or tickets. Prevent: every
  hunt closes as an incident, a rule, or a telemetry gap.
- **ATT&CK mappings frozen at an old version.** Detect: plans citing Defense Evasion after v19.
  Prevent: review mappings at each ATT&CK release.

## Security considerations

- **Defensive scope only.** Simulation tools, test accounts, and decoys are controlled assets: store
  them like production secrets, authorize each exercise in writing, and use synthetic data.
- **Deception must not mislead staff harmfully** or collect personal data beyond need; review decoy
  accounts and canary data with privacy, HR, and counsel where required.
- **The recovery plane is the crown jewel.** Monitor vault and recovery identities hardest; break-glass
  use alerts, as in [Identity and access management](../security-architecture/identity-and-access-management.md).
- **Incident reporting duties** (for example under national laws implementing NIS2, where they apply)
  are for counsel; the runbook should hold the timings counsel confirms
  ([Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)).

## Performance, reliability, and cost

- **Performance:** the warm copy turns a 36-minute restore into a 20-minute replay; parallel restore
  and deployment save 20 minutes on the critical path.
- **Reliability:** resilience controls are themselves monitored: vault lock settings, token health,
  restore-test success, and SIEM source heartbeats belong on one dashboard.
- **Cost:** warm copies add a full copy of each tier 1 database in the recovery environment; locked
  WAL archives grow with write volume and retention; deception is cheap to deploy and costs analyst
  time to maintain; purple-team days cost people, not licences. Compare with the business impact of
  missing the RTO, which the business impact analysis already states.

## Hands-on lab: a honeytoken tripwire and a restore-time check

No batch lab covers deception or recovery timing, so this mini-lab checks both with the Python
standard library (Python 3.14.7). Tokens are fictional identifiers that grant nothing; durations are
assumptions CR-6 to CR-9.

1. Save the script as `resilience_checks.py` and run `python3 resilience_checks.py`.
2. Explain which planted location the intruder read, and why the 02:30 event is not an alert.
3. Find the restore test that misses its RTO, and the one whose evidence is too old.
4. Change the order tracking full restore so data and deployment run serially; what is the path?

```python
"""Honeytoken tripwire and restore-time check (Python standard library only)."""
from datetime import date

TODAY = date(2026, 12, 17)

# Part A: decoys grant nothing; each is planted in one place, so a hit says where someone looked.
TOKENS = {  # identifier: (kind, where it is planted, last fire test)
    "adm-backup-svc": ("decoy account", "IT share runbook", date(2026, 12, 1)),
    "ht-key-0007": ("decoy cloud key id", "legacy CI job variables", date(2026, 12, 3)),
    "ht-db-0003": ("decoy connection string", "archived config repo", date(2026, 11, 2)),
    "bkp-legacy-01": ("decoy host", "backup network segment", date(2026, 12, 10)),
    "canary-0042@shop-canary.example": ("canary customer row", "customer DB", date(2026, 12, 5)),
}
EVENTS = [  # (time, log source, identifier seen, from, action)
    ("02:03", "file-share", "j.doe", "LT-0412", "read IT share runbook"),
    ("02:09", "idp", "adm-backup-svc", "LT-0412", "sign-in failed"),
    ("02:11", "network", "bkp-legacy-01", "LT-0412", "connect to admin port"),
    ("02:30", "cloud-audit", "deploy-role", "ci-runner", "assume role"),
]

print("TRIPWIRE ALERTS (high severity: no legitimate use exists)")
for when, log, ident, src, action in EVENTS:
    if ident in TOKENS:
        kind, planted, _ = TOKENS[ident]
        print(f"  {when} {ident} [{kind}, planted in {planted}]: {action} from {src} ({log})")
for ident, (kind, planted, tested) in TOKENS.items():
    if (TODAY - tested).days > 30:
        print(f"  STALE: {ident} not fire-tested for {(TODAY - tested).days} days")


# Part B: steps are name -> (minutes, prerequisite steps); durations from CR-6 to CR-8.
def tier1(data_step, minutes):
    """Open the recovery environment; restore data and deploy in parallel; validate; switch."""
    return {"open recovery env": (10, []), data_step: (minutes, ["open recovery env"]),
            "deploy signed images": (20, ["open recovery env"]),
            "validate and scan": (15, [data_step, "deploy signed images"]),
            "switch traffic": (5, ["validate and scan"])}


TESTS = [  # (service, tier, RTO minutes, last test, steps)
    ("order tracking, full restore", 1, 60, date(2026, 12, 4),
     tier1("restore 430 GB", 430_000 / 200 / 60)),
    ("order tracking, warm copy + WAL", 1, 60, date(2026, 12, 4), tier1("replay WAL", 20)),
    ("orders", 1, 60, date(2026, 12, 4), tier1("restore 250 GB", 250_000 / 200 / 60)),
    ("order history", 2, 240, date(2026, 8, 28), {
        "build cluster": (45, []), "restore 200 GB": (200_000 / 200 / 60, []),
        "deploy and sync": (30, ["build cluster"]),
        "validate and scan": (30, ["deploy and sync", "restore 200 GB"]),
        "switch traffic": (5, ["validate and scan"])}),
]
MAX_AGE = {1: 31, 2: 92}  # days: monthly tests for tier 1, quarterly for tier 2 (CR-9)


def critical_path(steps):
    finish = {}

    def done(step):
        if step not in finish:
            minutes, deps = steps[step]
            finish[step] = minutes + max((done(d) for d in deps), default=0)
        return finish[step]

    return max(done(s) for s in steps)


print("\nRESTORE TESTS vs RTO (minutes)")
for name, tier, rto, tested, steps in TESTS:
    path, serial = critical_path(steps), sum(m for m, _ in steps.values())
    verdict = "PASS" if path <= rto else "FAIL"
    if (TODAY - tested).days > MAX_AGE[tier]:
        verdict += f", evidence {(TODAY - tested).days} days old"
    print(f"  {name:<32} tier {tier} RTO {rto:>3} path {path:>4.0f} "
          f"(serial {serial:>3.0f}) margin {rto - path:>+4.0f}  {verdict}")
```

Output of step 1, as run for this page:

```text
TRIPWIRE ALERTS (high severity: no legitimate use exists)
  02:09 adm-backup-svc [decoy account, planted in IT share runbook]: sign-in failed from LT-0412 (idp)
  02:11 bkp-legacy-01 [decoy host, planted in backup network segment]: connect to admin port from LT-0412 (network)
  STALE: ht-db-0003 not fire-tested for 45 days

RESTORE TESTS vs RTO (minutes)
  order tracking, full restore     tier 1 RTO  60 path   66 (serial  86) margin   -6  FAIL
  order tracking, warm copy + WAL  tier 1 RTO  60 path   50 (serial  70) margin  +10  PASS
  orders                           tier 1 RTO  60 path   51 (serial  71) margin   +9  PASS
  order history                    tier 2 RTO 240 path  110 (serial 127) margin +130  PASS, evidence 111 days old
```

??? question "Hint: reading the output"
    The intruder on LT-0412 read the IT share runbook (02:03) and then tried the decoy account it
    names; the decoy host connection two minutes later confirms hands-on activity. The 02:30 event
    uses a real role from the CI runner, so the tripwire ignores it (other detections cover it). One
    token has not been fire-tested in 45 days. Run serially, the full restore takes 86 minutes.

## Knowledge check

1. Name the four cyber resiliency goals and one practice for each.
2. Why are deception alerts higher fidelity than most detection rules, and what keeps them that way?
3. Why must vault and recovery-environment administrators not federate from the corporate IdP?
4. Using the worked example, show why the full restore misses the 60-minute RTO even with
   parallel steps, and what change brings it back inside.
5. What are the three acceptable outcomes of a threat hunt?
6. What changed in ATT&CK v19 that affects older detection mappings?
7. Why is the newest backup not always the right restore point after ransomware, and who decides?

??? success "Answers"
    1. Anticipate (attack surface management), withstand (deception, ITDR), recover (immutable
       backups, recovery environment), adapt (purple teaming, hunts that become detections).
    2. No legitimate user or system touches a decoy, so false positives are rare. Unique tokens per
       location, an inventory, tokens that grant nothing, and regular fire tests keep them useful.
    3. Ransomware crews target identity; if the IdP is compromised, federated roles would hand over
       the backups and the recovery tools at the same moment.
    4. `10 + max(36, 20) + 15 + 5 = 66 > 60`. A warm copy from the nightly restore test replaces the
       36-minute restore with a 20-minute WAL replay: `10 + 20 + 15 + 5 = 50`.
    5. An incident, a new or tuned detection, or a documented telemetry gap.
    6. Defense Evasion was split into Stealth (TA0005) and Defense Impairment (TA0112).
    7. The attacker may have changed data before encrypting it; recovery goes to the last
       known-clean point, which investigation determines, not the backup schedule.

## Architecture discussion questions

1. AtlasMart's finance team asks whether keeping warm copies of every tier 1 database is worth the
   storage. How would you frame the decision with the restore-test numbers and the business impact?
2. The corporate IdP vendor offers to manage the vault accounts' identities "for simplicity". What
   would you answer, and what would you need to see before agreeing to any change?
3. A managed service provider needs administrative access to AtlasMart's warehouse systems. Design
   its access so that its compromise does not become AtlasMart's ransomware incident.

## Summary

Cyber resilience assumes the adversary is inside and designs for what happens next. Anticipate with
attack surface management, supply-chain risk management, and continuous control validation.
Withstand with deception where intruders stage, hypothesis-driven hunting, identity threat detection,
and tiered administration that keeps one stolen credential away from the recovery plane. Recover from
immutable, isolated backups into a recovery environment that depends on nothing in production, with
restore times measured against the RTO. Adapt through purple-team exercises mapped to current ATT&CK
tactics (v20.1). For AtlasMart, locked WAL archives close most of the ransomware RPO gap, and warm
copies keep order tracking inside its one-hour RTO with 10 minutes to spare.

## Related topics

- **Before:** [Security operations](../security-architecture/security-operations.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md);
  [Disaster recovery strategies](../reliability-and-disaster-recovery/disaster-recovery-strategies.md);
  [Infrastructure and supply-chain security](../security-architecture/infrastructure-and-supply-chain-security.md)
- **Alongside:** [Case study 07: logging and security monitoring](../end-to-end-case-studies/cs-07-centralized-logging-and-security-monitoring.md);
  [Case study 10: multi-region disaster recovery](../end-to-end-case-studies/cs-10-multi-region-disaster-recovery.md);
  [Security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md);
  [Network security architecture](../security-architecture/network-security-architecture.md);
  [Incident management and SRE practices](../observability-and-sre/incident-management-and-sre-practices.md)
- **Next:** [Privacy-preserving computing](privacy-preserving-computing.md);
  [Advanced AI architectures](advanced-ai-architectures.md)

## References

| Source | Type | Checked |
|---|---|---|
| NIST, [SP 800-160 Vol. 2 Rev. 1: Developing Cyber-Resilient Systems](https://doi.org/10.6028/NIST.SP.800-160v2r1) (December 2021) | Standard guidance | 2026-12-17 |
| NIST, [The NIST Cybersecurity Framework (CSF) 2.0](https://www.nist.gov/cyberframework) (February 2024) | Framework | 2026-12-17 |
| NIST, [IR 8374r1: Ransomware Risk Management: A CSF 2.0 Community Profile](https://doi.org/10.6028/NIST.IR.8374r1) (June 2026) | Profile | 2026-12-17 |
| NIST, [SP 800-184: Guide for Cybersecurity Event Recovery](https://csrc.nist.gov/pubs/sp/800/184/final) (December 2016) | Standard guidance | 2026-12-17 |
| NIST, [SP 800-61 Rev. 3: Incident Response Recommendations and Considerations](https://csrc.nist.gov/pubs/sp/800/61/r3/final) (April 2025) | Standard guidance | 2026-12-17 |
| NIST, [SP 800-161 Rev. 1 (update 1): Cybersecurity Supply Chain Risk Management Practices](https://doi.org/10.6028/NIST.SP.800-161r1-upd1) | Standard guidance | 2026-12-17 |
| CISA, [#StopRansomware Guide](https://www.cisa.gov/stopransomware/ransomware-guide) | Government guidance | 2026-12-17 |
| MITRE, [ATT&CK version history](https://attack.mitre.org/resources/versions/) (v20.1 current) and [Enterprise tactics](https://attack.mitre.org/tactics/enterprise/) | Knowledge base | 2026-12-17 |
| MITRE, [D3FEND Deceive tactic](https://d3fend.mitre.org/tactic/d3f:Deceive/) | Knowledge base (defensive techniques) | 2026-12-17 |

## Review notes

- Canonical page for D27-T06. In depth: ransomware-resilient design (immutable, isolated backups,
  tiered administration, recovery environment, restore critical paths against RTO), deception
  placement with a real-run tripwire lab, the hunting backlog, and the purple-team plan mapped to
  ATT&CK v20.1. Shorter: attack surface management, continuous control validation, ITDR,
  supply-chain risk (software depth on the infrastructure page). Defensive framing only: the plan
  states what is tested and what must happen, with no attack procedures, exploit code, or evasion.
- Maturity labels are this page's judgment as of 2026-12-17. No vendor or product is named.
- New AtlasMart assumptions CR-1 to CR-11. Reused: 430 GB at 200 MB/s and the 45/30-minute tier 2
  rebuild steps (DR page), 29 accounts and JIT sets (IAM page), 3,500 identities and 120 SaaS apps.
  Derived: 66-minute full-restore path (fails by 6), 50 with the warm copy, 51 for orders, 110 for
  order history; 86 minutes if serial. This supersedes the daily-copy RPO gap recorded on the
  security operations page (reconcile there).
- Checks on 2026-12-17: ATT&CK version history (v20.1 current since 13 October 2026; v19 of
  28 April 2026 split Defense Evasion into Stealth TA0005 and Defense Impairment TA0112; Enterprise
  tactics list of 15); technique IDs and tactics re-read for T1566, T1552, T1087, T1021, T1078, T1685,
  T1070, T1567, T1490, T1486, T1039, T1219, T1484, T1199 (T1562 now redirects to T1685); CSF 2.0
  functions in CSWP 29; NIST IR 8374 withdrawn 11 June 2026 and superseded by IR 8374r1 (June 2026);
  SP 800-160v2r1 definition text; SP 800-161r1-upd1 (updates as of 1 November 2024); SP 800-61r3
  (April 2025); CISA guide text on offline, encrypted, tested backups; D3FEND Deceive page. CSRC
  pages for 800-160 and 800-161 returned 503 repeatedly, so DOIs are cited. MITRE Engage blocked
  automated access and is not cited. Lab run with `.venv/bin/python` (Python 3.14.7).
