---
title: "Quiz: Security architecture and cybersecurity (D12)"
description: "Twelve self-assessment questions across three levels for security architecture, with hidden answers and links back to the pages."
domain: "Security architecture and cybersecurity"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - security-architecture
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Security architecture and cybersecurity (D12)

Twelve questions in three levels. Write your answer before opening the hidden one; every answer links
to the page that covers it. The questions use the AtlasMart Order Tracking System that runs through
the D12 pages (the carrier webhook path, the Tracking API, and the 29-account platform). All of them
are defensive: they ask which control belongs where and why, never how to break something.

!!! abstract "Quiz facts"
    **Covers:** D12-T01 to D12-T08 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** Least privilege and defense in depth are both said to "limit the damage" of a compromise.
Explain how each one does it, and name the condition under which two layers of defense in depth
fail together.

??? success "Answer"
    Least privilege limits the blast radius of one identity: a stolen credential can do only what that
    credential was granted, scoped by action, resource, and time. Defense in depth places several
    independent controls in sequence, so one failing control is not a breach. The layers must be
    independent: two layers that share one credential or one configuration file fail together.
    ([Security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md))

**2.** The Tracking Web UI receives both an ID token and an access token after sign-in. Why must the
Tracking API refuse an ID token presented as a bearer token, and which checks make it refuse?

??? success "Answer"
    The ID token's audience is the client application and its purpose is to tell the client who
    signed in; the access token's audience is the API and its purpose is to authorize calls. Accepting
    an ID token would let any token issued to any client pass as API authorization. The API rejects it
    by checking the explicit type (`typ`, for example `at+jwt`) and that the audience contains
    `tracking-api`, alongside the signature, issuer, and expiry checks.
    ([Identity and access management](../security-architecture/identity-and-access-management.md))

**3.** AtlasMart's database rule says "accept 5432 from the app security group" rather than "from
10.10.16.0/20", and the private-data subnets also carry a network ACL. Why reference a group, and
what job is left for the stateless ACL?

??? success "Answer"
    A group reference follows the workloads: it stays correct when the app tier scales into a new
    subnet, whereas a CIDR rule silently excludes the new subnet and silently admits every other
    workload in the old one. The network ACL is a coarse guard rail at the subnet boundary (the public
    tier never reaches the data tier) that still holds if someone mis-edits a security group. It is
    not the precise control, because it is stateless and sees only addresses and ports.
    ([Network security architecture](../security-architecture/network-security-architecture.md))

**4.** AtlasMart relies on a managed service whose SOC 2 Type 2 report lists complementary user
entity controls. What are they, and why do they matter to AtlasMart's own compliance?

??? success "Answer"
    They are the controls the report says the service's customers must operate themselves. The
    provider's report covers only its side of the shared responsibility model, so these controls are
    AtlasMart's: they belong in its own control set, with owners and evidence, rather than being
    assumed covered by the provider's report.
    ([Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md))

## Level 2 — Apply

**5.** At the 210 reads/s design peak, with three Tracking API replicas, estimate what token
introspection would cost compared with local JWT validation, and state the price AtlasMart pays for
choosing local validation.

??? success "Answer"
    Introspection adds one IdP call per read: 210 calls/s, or 210 / 3 = 70 per replica, plus a network
    round trip on every read against the 300 ms p95 budget (NFR-3), and it makes the IdP a hard
    dependency of every read (NFR-2). Local validation needs only a cached JWKS, refetched on an unknown
    `kid`. The price is revocation delay: a revoked token keeps working until `exp`, at most 5
    minutes, which AtlasMart accepts for status reads but would not for payment or account changes.
    ([Identity and access management](../security-architecture/identity-and-access-management.md))

**6.** Carriers send a free-text location field, and one writes "left with neighbour at number 12".
NFR-6 says the tracking stores hold no delivery addresses. Which controls keep NFR-6 true along the
webhook path, and how does AtlasMart check that they keep working?

??? success "Answer"
    Prevent: the Webhook Ingestor parses against a schema allowlist and drops address fields before
    enqueue; the Event Processor maps the location text to a depot or town code from a reference list
    and drops the original text; logs are redacted and never hold raw bodies. Detect: a weekly DLP scan
    of the Event Store and logs for address-like patterns, plus a contract test that sends a payload
    with address fields and expects none in the store. Because no Restricted field then remains,
    storage-level encryption and owner-scoped queries suffice, without field-level encryption.
    ([Data security and privacy](../security-architecture/data-security-and-privacy.md))

**7.** The Tracking API image scan reports 120 findings: 15 not affected, 1 P1, 8 P2, and 96 P3.
How many must be fixed within 14 days or less, what happens to the 15, and how long does rolling a
new node image across the prod cluster take?

??? success "Answer"
    1 + 8 = 9 findings: the P1 (a KEV-listed flaw on an internet-facing service) within 72 hours and
    the eight P2 within 14 days; the 96 P3 wait for the monthly base-image refresh. The 15 are
    suppressed with a recorded justification (build-stage only, or a supplier VEX statement), not
    silently ignored. Nodes: 6 nodes × about 10 minutes = 60 minutes, at 5 of 6 nodes' capacity,
    draining one at a time so pod disruption budgets keep at least 2 of the API's 3 replicas.
    ([Infrastructure and supply-chain security](../security-architecture/infrastructure-and-supply-chain-security.md))

**8.** Triage takes 8 minutes per alert. How many alerts per day can one analyst handle in half an
8-hour shift, how does that compare with the untuned 300 alerts per day, and which tuning steps close
the gap?

??? success "Answer"
    Half a shift is 240 minutes; 240 / 8 = 30 alerts. Untuned, 300 × 8 = 2,400 minutes = 40 hours a day,
    five analysts doing nothing else, which is how alert fatigue starts. Tuning to about 30 a day:
    suppress known-benign automation (the CI role's own actions), group repeats per principal and hour,
    and drop rules with near-zero precision. Every suppression gets an owner and an expiry date so it
    does not become a blind spot.
    ([Security operations](../security-architecture/security-operations.md))

## Level 3 — Architect

**9.** A product manager asks for carrier proof-of-delivery photos, fetched from a URL in the
carrier payload. Design the feature so that it cannot be used to reach internal addresses. What does
a strong answer contain?

??? success "Answer"
    Decision: keep the Webhook Ingestor fetch-free and add a separate Media Fetcher worker fed from the
    queue. Drivers: SSRF risk, internal endpoints, and the metadata service. Controls: a per-carrier
    domain allowlist, checks on the resolved IP address (not the hostname string), connecting to the
    checked address, no redirects, minimal cloud permissions (write to one bucket), and egress through
    the hub firewall with the same allowlist. Trade-off: one more component to run. What would change
    it: carriers agreeing to push the photo to AtlasMart, which removes outbound fetching entirely.
    ([Application security](../security-architecture/application-security.md))

**10.** The Notification Worker's flow (it looks up contact details from the Order Management System
and calls the external Notification Provider with an API key) is being brought into the threat
model. How do you scope and run the session, and how do you know it is finished?

??? success "Answer"
    Scope to this one flow. Draw its data-flow diagram with trust boundaries (worker to OMS, worker to
    secrets manager, worker to the internet provider) and walk it with STRIDE per element, writing
    "not applicable because ..." where a cell does not apply. Likely findings: contact details leaking
    into events or logs, and the API key leaking (keep it send-only in the secrets manager and rotate
    it yearly). Rate likelihood × impact on a small scale, record decisions with owners, and give each
    high-rated threat a preventive and a detective control. Done means each mitigation has a test or
    alert; reopen when a flow, store, or boundary changes.
    ([Security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md))

**11.** A security lead proposes TLS interception for all workload egress at the hub firewall to
catch data exfiltration. Argue the decision. What does a strong answer contain?

??? success "Answer"
    Likely decision: do not decrypt by default; keep the domain allowlist, DNS filtering, and flow and
    DNS logs. Drivers: interception needs an internal CA that every client trusts, makes the
    decrypting device a high-value store of plaintext, adds latency, and breaks pinning and mTLS.
    Cheap, broad metadata usually finds more. Trade-off accepted: exfiltration to an allowed destination
    is not seen on the wire, so data controls, access logging, and least privilege must cover it. What
    would change it: a regulation or contract that requires content inspection in transit.
    ([Network security architecture](../security-architecture/network-security-architecture.md))

**12.** AtlasMart considers a second region outside the EU to cut latency for new markets. What does
a strong answer contain on residency and compliance before any design starts?

??? success "Answer"
    Decision: no change to EU customer data until counsel has answered the transfer questions;
    constraint C-4 (a company decision stricter than transfer rules alone) keeps EU data in the EU
    region. Drivers: GDPR regulates transfers rather than requiring EU storage, so the question is
    lawful transfer plus contracts and policy. Work: list every copy (replicas, backups, logs, KMS
    keys, support access, processors), keep region-deny policies, and treat sovereignty (who can compel
    access) separately from residency. What would change it: a counsel-approved transfer mechanism and a
    business case strong enough to revise C-4.
    ([Compliance and regulatory frameworks](../security-architecture/compliance-and-regulatory-frameworks.md)
    and [Data security and privacy](../security-architecture/data-security-and-privacy.md))

## Scoring yourself

- 10-12 explained without opening the answers: move on to the reliability and DR domain, and try
  [Lab 10](../labs/lab-10-rest-api-auth-and-validation.md) to see each token check fail in code.
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 14](../labs/lab-14-network-segmentation.md) to test one network control from the threat model.
- Under 6: start again from
  [Security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md),
  STRIDE one flow you know using its hands-on lab, then continue in page order.

## Review notes

- Questions 5, 7, and 8 are calculations on AtlasMart assumptions that may be re-tuned: the 5-minute
  token lifetime and 210 reads/s peak, the 120-finding scan split and 10-minute node replacement,
  and the 300 versus 30 alerts at 8 minutes each. Recheck them if those pages change.
- Avoided conflict: tracking-event retention differs between pages. The data security page sets
  180 days after delivery (about 44.4 GB of events) with weekly partitions; the compliance page says
  periods are "set with counsel" with monthly partitions; other pages (scaling, DR, exercises) use
  13-month retention and about 430 GB. Question 6 tests the NFR-6 controls and uses no retention
  period or storage size.
- Question 12 is deliberately phrased so the answer says "ask counsel"; no question states that any
  law applies to AtlasMart.
