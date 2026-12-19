---
title: "Quiz: Advanced and emerging architecture (D27)"
description: "Twelve self-assessment questions across three levels for advanced and emerging architecture, with hidden answers and links back to the pages."
domain: "Advanced and emerging architecture"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - emerging-architectures
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Advanced and emerging architecture (D27)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use
the scenarios the D27 pages work through: AtlasMart's distribution-centre edge pair, live tracking
push and stock counter, product search, the Pellmora Foods reach measurement, the ransomware
design, and the 2027 support-assistant options, plus the fictional Kelderbay Trade Network. Cyber
resilience questions are defensive only. Nothing here tests product names, versions, or prices.

!!! abstract "Quiz facts"
    **Covers:** D27-T01 to D27-T07 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** A requirements document says both the sale stock counter and the sorter's divert decision
must be "real time". Explain why they belong to different classes, what each class does when the
system is overloaded, and why the divert decision never calls the cloud.

??? success "Answer"
    The counter is soft real time: a late value is still useful, so it is met with percentile
    targets and, under load, gets staler (coalescing, shedding optional work). The divert decision is
    firm: a late answer is worthless (the parcel goes round the recirculation loop), so it needs an
    explicit deadline and a default when it passes. With 1 m between scanner and diverter at 2 m/s
    the deadline is 0.5 s, so the on-site sorter controller decides from a plan downloaded in
    advance. Hard deadlines (the safety stop) never cross a WAN at all.
    ([Real-time systems](../emerging-architectures/real-time-systems.md))

**2.** AtlasMart joins its buyers with Pellmora's exposure list inside an attested confidential VM.
Explain what that protects, what trust it does not remove, and why the program still adds noise
before anything leaves.

??? success "Answer"
    The TEE gives input privacy: the host operator and administrators cannot read the rows in use.
    It moves trust to the CPU vendor, the attestation chain, and the reviewed program; it does not
    fix bugs or logging in that program, and side channels remain. It gives no output privacy: a
    perfect join can still release a count that describes one person or a small group. Laplace
    noise, one cell per buyer, a threshold on the noisy count, and a budget ledger protect the people
    in the output.
    ([Privacy-preserving computing](../emerging-architectures/privacy-preserving-computing.md))

**3.** Cyber resilience "adds the adversary to DR". Name three assumptions of an ordinary disaster
recovery plan that a ransomware intrusion breaks, and the design response to each.

??? success "Answer"
    (1) Backups are safe: the attacker deletes or encrypts them first, so backups need immutable
    locks in separate vault accounts. (2) The runbook's tools work: the identity provider or
    pipeline may be compromised, so recovery identities do not federate from the corporate IdP and
    the recovery environment depends on nothing in production. (3) The newest backup is good: it
    may contain the attacker's changes, so recovery goes to the last known-clean point that
    investigation finds, which locked WAL archives make reachable.
    ([Cyber resilience](../emerging-architectures/cyber-resilience.md))

**4.** The operations team asks why the support assistant should not simply keep training on new
data every night. Explain the risks of continual weight updates in production and what established
practice does instead.

??? success "Answer"
    Networks trained further lose earlier abilities (catastrophic forgetting); feedback flowing into
    training can be poisoned; every update is a new model that could regress silently; "which model
    answered?" needs a version per update; and personal data learned into weights is hard to erase.
    Established practice freezes weights between versioned releases that pass the same evaluation
    gate, and puts fast-changing knowledge in retrieval or agent memory, which can be updated,
    inspected, and deleted.
    ([Advanced AI architectures](../emerging-architectures/advanced-ai-architectures.md))

## Level 2 — Apply

**5.** On a sale day both links fail for 2 hours while the floor scans at the 60/s design peak.
When the link returns, the WMS accepts 90 scans/s in total and live traffic continues at 60/s.
How big is the backlog, how long does it take to drain, and what would shorten it?

??? success "Answer"
    Backlog: 60 × 7,200 s = 432,000 scans × 2 KB ≈ 0.86 GB, which the edge node holds easily. Drain
    time = backlog ÷ (drain rate − live rate) = 432,000 ÷ (90 − 60) = 14,400 s = 4 hours: a 2-hour
    outage costs 4 hours of catch-up because the receiver, not the link, sets the drain rate.
    Replaying one completion per task instead of every raw scan would cut messages to about a third
    (about 1.3 hours), if the WMS API accepts completions, which is a question for the vendor.
    ([Edge and distributed cloud](../emerging-architectures/edge-and-distributed-cloud.md))

**6.** Marketing asks to coalesce the stock counter harder, to one update per client per second
instead of two. Using the page's per-node limits and zone rule, what happens to messages,
bandwidth, and fleet size?

??? success "Answer"
    Messages: 100,000 × 1 = 100,000/s; bandwidth 100,000 × 100 B = 10 MB/s = 80 Mbit/s, half of
    today's 160. Nodes for messages: 100,000 ÷ 50,000 = 2; for connections: 100,000 ÷ 30,000 = 3.3,
    so 4. Connections now bind, so any two zones must hold 4 nodes: 2 per zone × 3 = 6 nodes, the
    same fleet as at 2 updates/s. The change halves egress and message work but saves no nodes;
    only a higher tested connection limit per node would.
    ([Real-time systems](../emerging-architectures/real-time-systems.md))

**7.** Merchandising plans to publish 40,000 price changes at 09:59 for a 10:00 sale. Using the
search update path's numbers, what goes wrong, and what is the fix?

??? success "Answer"
    The indexer applies at most 500 updates/s to the live index, so 40,000 ÷ 500 = 80 s, beyond the
    60 s freshness target, on top of the 18 s worst-case pipeline for each change (5 + 5 + 5 + 2 +
    1). Shoppers would see old prices for over a minute at the moment traffic peaks. The page's fix:
    bulk price changes carry an effective time and are published at least an hour before the sale.
    Checkout re-reads the owners anyway, so the index price is only ever a hint.
    ([Search architecture](../emerging-architectures/search-architecture.md))

**8.** Pellmora accepts that daily cells are noise and asks for weekly cells instead, spending the
final release's ε = 0.5 as four weekly releases. What is the 95% noise half-width per weekly cell,
and is it useful?

??? success "Answer"
    The four releases are about the same people, so their ε add: 0.5 ÷ 4 = 0.125 each. Then
    b = 1 ÷ 0.125 = 8 and the 95% half-width is b × ln 20 ≈ 8 × 3.0 = ±24 people. An average cell is
    750 buyers over 28 days, about 187 a week, so ±24 is roughly ±13%, against ±0.8% for one final
    release. Usable for trends, but small cells fall under the threshold of 50 far more often; the
    page's "weekly totals at most" is the limit, and the budget, once spent, cannot be bought back.
    ([Privacy-preserving computing](../emerging-architectures/privacy-preserving-computing.md))

## Level 3 — Architect

**9.** AtlasMart's 12 carriers dispute proof-of-delivery records with AtlasMart every week, and a
team proposes a blockchain shared with the carriers. Decide, using the ledger-or-database
framework. What does a strong answer contain?

??? success "Answer"
    The decision: almost certainly a shared registry with signed, witnessed records, not a ledger.
    Drivers: several writers exist, but load is tiny (480,000 events a day, about 5.6/s) so trust
    decides; the dispute is "who claimed what, when", which per-carrier signatures (keys each
    carrier holds, not a shared secret), receipts, and checkpoints countersigned by carrier witness
    services solve. The oracle problem stays either way: a ledger records "delivered" faithfully
    even when it is false. Trade-off: carriers trust AtlasMart's availability and non-censorship,
    observable through missing receipts. It changes if carriers refuse AtlasMart, or any joint
    operator, as the operator.
    ([Blockchain and Web3](../emerging-architectures/blockchain-and-web3.md))

**10.** Assume the corporate identity provider is compromised during a ransomware attack. Walk
through how AtlasMart recovers order tracking inside its 1-hour RTO, and what the design accepted
to make that possible.

??? success "Answer"
    The vault and recovery environment use local identities with hardware keys and PAWs, so they
    stay reachable. Order: recovery-environment identity, network and DNS, tier 1 data, tier 1
    services, payment and carrier connectivity, then customer communication, over out-of-band
    channels. Investigation picks the last known-clean point; locked WAL segments every 60 s allow
    restoring to it. The nightly warm copy plus WAL replay gives a 50-minute critical path; a full
    restore would be 66 minutes. Accepted: a second identity system to keep disciplined, warm-copy
    storage, and a signed-off exception if the clean point predates the warm copy.
    ([Cyber resilience](../emerging-architectures/cyber-resilience.md))

**11.** Warehouse Operations asks to allow stock write-offs and new scanner-user enrolments during
edge mode, because outages now last a whole shift. Decide, and say what would change your answer.

??? success "Answer"
    Refuse both, and say why. Write-offs and reallocation need the global stock position; "stock
    never below zero" is an invariant no merge rule can enforce across a partition, so the floor
    records exceptions (a grow-only set) and planners decide after resync. Identity changes cannot be
    verified or revoked centrally offline, so sign-in stays limited to cached credentials younger
    than 12 hours. Trade-off: some work waits for resync. It would change if a class of stock could
    be owned by the floor alone (avoidance), making its adjustments safe offline; logged break-glass
    covers emergencies.
    ([Edge and distributed cloud](../emerging-architectures/edge-and-distributed-cloud.md))

**12.** Operations proposes that the AI operations assistant scale and restart workloads at night
without waiting for a human. What does a strong answer decide and require?

??? success "Answer"
    Split the catalogue by reversibility. Scaling within fixed limits may move to human-on-the-loop
    with alerts once approval history shows the proposals are reliable; destructive or
    hard-to-undo operations stay human-approved. Unchanged: the model only proposes from a
    catalogue; a deterministic executor builds and dry-runs the plan; credentials are just in time
    per operation; post-checks trigger a pre-approved undo; logs remain untrusted input. Accepted:
    some night incidents wait for a person. It changes back if post-checks or undos start firing;
    watch for autonomy creep (near-instant approvals) either way.
    ([Advanced AI architectures](../emerging-architectures/advanced-ai-architectures.md))

## Scoring yourself

- 10-12 explained without opening the answers: you are ready for the
  [design method](../system-design-exercises/design-method.md) and the
  [system design exercises](../system-design-exercises/application-design-exercises.md).
- 6-9: reread the pages linked in the answers you missed, then run their in-page labs (the floor
  resync script on [Edge and distributed cloud](../emerging-architectures/edge-and-distributed-cloud.md)
  and the coalescing simulation on [Real-time systems](../emerging-architectures/real-time-systems.md)
  are the quickest), and [Lab 13: GitOps reconciliation](../labs/lab-13-gitops-reconciliation.md).
- Under 6: start again from the [section overview](../emerging-architectures/index.md), and for
  each page work its worked example by hand before reading its trade-offs table.

## Review notes

- Questions 5-8 depend on numbers that may be re-tuned: the 60/s and 90/s edge rates (ED and case
  study 09 figures), the RT-3 and RT-4 per-node limits, the S-5 500/s indexer cap and S-6 budget,
  and PP-6's ε split. Question 8's weekly figure is quiz arithmetic from the page's formulas, not
  a figure the page states; question 6's "connections now bind" result is likewise derived.
- Avoided conflict: the edge page's summary says "a 2-4 hour drain on an ordinary day", while its
  worked example gives 7.1 hours at the 30/s throttle (3.0 and 2.2 hours at 60/s and 90/s).
  Question 5 uses only the sale-day formula and states its own rates.
- The advanced AI page uses Established/Emerging/Experimental maturity labels while the other D27
  pages use Established/Maturing/Emerging; no question tests maturity labels.
- Question 9 introduces a new scenario (carrier proof-of-delivery disputes) built only from
  existing AtlasMart facts (12 carriers, 480,000 events a day); a reviewer should check it reads as
  an application of the KTN framework rather than a new design claim.
