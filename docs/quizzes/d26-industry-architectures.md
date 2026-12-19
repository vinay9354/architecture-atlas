---
title: "Quiz: Industry-specific solution architecture (D26)"
description: "Twelve self-assessment questions across three levels for industry-specific solution architecture, with hidden answers and links back to the pages."
domain: "Industry-specific solution architecture"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - industry-architectures
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Industry-specific solution architecture (D26)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use the
pages' own scenarios (AtlasMart, Hollin Mutual Bank, Saltmere Health Network, Lanternfish Streaming,
Tarnhollow Plastics) and test the architecture reasoning that transfers between industries, not
regulation or standards trivia.

!!! abstract "Quiz facts"
    **Covers:** D26-T01 to D26-T08 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** A bank ledger never updates a posted entry, yet customers see a balance that changes all day.
Explain how both are true, and why a hold is not a posting.

??? success "Answer"
    The journal is append-only: each entry's postings sum to zero and are never edited, and a
    correction is a new reversing or correcting entry that references the original. The balance is a
    projection computed from (or updated with) the entries, so it can always be explained and
    rebuilt. A hold reduces the available balance without moving money, protecting funds while an
    outcome is unknown; a posting moves value. A card authorization holds an estimate and clearing
    posts the final amount. The pattern transfers to any system that must explain every number.
    ([Banking and finance](../industry-architectures/banking-and-finance.md))

**2.** AtlasMart receives carrier scans by signed webhook. Name the mechanisms it uses so that
the tracking page stays correct when a carrier misbehaves, and say what each one catches.

??? success "Answer"
    Signed webhooks give seconds-fresh status; a nightly reconciliation file finds events the webhook
    path never delivered; absence timers (no first scan 12 hours after handover, no scan for 72 hours
    in transit) fire when an expected event does not come, which a lag metric computed only on
    arriving events cannot see. Mapping each carrier's codes to canonical states, with terminal states
    winning over late scans, keeps the status from moving backwards. Any partner integration needs
    the same three: push, reconciliation, and expected-event timers.
    ([Logistics and supply chain](../industry-architectures/logistics-and-supply-chain.md))

**3.** Distinguish a system of record from a system of engagement, and explain why AtlasMart's CRM
calls order APIs instead of storing orders, while customer data uses ownership per attribute.

??? success "Answer"
    A system of record is the authoritative writer of a fact; a system of engagement is where people
    work with facts it does not own. The OMS owns orders, so the CRM reads them through the API
    gateway and never keeps a copy that could drift. Customers are created legitimately in several
    places, so ownership is set per attribute: commerce owns email, name, and addresses (agents
    propose changes through its API), the ERP owns VAT number and invoicing address, the CRM owns
    cases and interaction history. One writer per attribute removes most sync conflicts.
    ([Enterprise applications](../industry-architectures/enterprise-applications.md))

**4.** Tarnhollow's first release is described as read-only by design: "the safest command channel is
one that does not exist". What does that mean in the architecture, and what would a later command
path need?

??? success "Answer"
    Every connection is opened outbound by the lower zone (collector to the DMZ broker, bridge to the
    cloud), no OT component subscribes to any topic the cloud can write, the collector reads OPC UA
    with a read-only user, and no command topics exist. A compromised cloud account therefore has no
    path to a controller. If remote setpoint changes became a business requirement, they would need a
    separate, approved, expiring command path, brokered and authorized per command, not a reuse of the
    telemetry channel. The principle transfers to any safety-relevant asset.
    ([IoT and industrial](../industry-architectures/iot-and-industrial.md))

## Level 2 — Apply

**5.** AtlasMart's sale-day search peak is about 420 queries a second and readiness is tested at 1.5
times the forecast. One search node handles 150 queries a second at 70% CPU, and the 50,000-product
index is 400 MB. Size the search tier, check a zone failure, and say when the nodes are added.

??? success "Answer"
    Readiness load 420 × 1.5 = 630/s; 630 ÷ 150 = 4.2, so 5 nodes spread across three zones. The
    400 MB index fits one shard with a full copy on each node. Losing a zone leaves at least 3 nodes,
    450/s, still above the 420/s peak. An ordinary day (about 140/s) runs on 3, so replicas are added
    the day before the sale, because copying an index takes minutes and cannot be done reactively.
    The same arithmetic keeps browse traffic off the stores that serve checkout.
    ([E-commerce](../industry-architectures/e-commerce.md))

**6.** Lanternfish weighs a newer codec saving 30% of bits on the 50% of viewing done by capable
devices; the full saving is 129,600 CU a month. The head (10% of hours) carries 60% of viewing.
Re-encoding costs 128 CU per content hour (8 rungs × 16). Compare payback for the head with the
whole 20,000-hour catalogue.

??? success "Answer"
    Whole catalogue: 20,000 × 128 = 2,560,000 CU once, plus 400 new hours × 128 = 51,200 CU a month;
    net saving 129,600 − 51,200 = 78,400 CU a month; payback 2,560,000 ÷ 78,400 ≈ 33 months. Head
    only: 2,000 × 128 = 256,000 CU; saving 60% × 129,600 = 77,760; new head releases 40 × 128 = 5,120
    a month; net 72,640; payback 256,000 ÷ 72,640 ≈ 3.5 months. Effort follows popularity: encode the
    head and forecast hits, keep the universal fallback for everything.
    ([Media and streaming](../industry-architectures/media-and-streaming.md))

**7.** Saltmere's patient app expects 27,000 users on a peak day, 1.5 sessions each, 6 FHIR reads per
session, 15% of reads in the peak hour, and a design peak of 3 times the peak-hour average. The EHR
vendor allows the app 20 requests a second. Does it fit, and what does the design do about it?

??? success "Answer"
    27,000 × 1.5 × 6 = 243,000 reads a day; peak hour 243,000 × 0.15 = 36,450, about 10.1/s; design
    peak 3 × 10.1 ≈ 30/s, above the 20/s limit. The backend-for-frontend caches low-volatility
    resources per patient for 5 minutes; at an assumed 40% hit rate the EHR sees 30 × 0.6 = 18/s,
    under the limit with little headroom, so Saltmere also asks the vendor for more. Lab results are
    always read live so a corrected result is never served stale: cache only what can be stale safely.
    ([Healthcare](../industry-architectures/healthcare.md))

**8.** A Tarnhollow plant sends 6.67 messages a second (576,000 a day at about 1 KB each) and must
survive a 72-hour WAN outage. Catch-up drain is capped at 100 messages a second per plant. Size the
buffer and the drain time after a 24-hour outage, and say how quality data is protected.

??? success "Answer"
    Buffer: 72 h × 576 MB a day ÷ 24 = 1.73 GB per plant, provisioned several times larger for
    headroom. After 24 hours the backlog is 576,000 messages; the net drain is 100 − 6.67 = 93.3/s
    because live traffic continues, so 576,000 ÷ 93.3 ≈ 6,171 s, about 1.7 hours. A priority drain
    sends cycle records first, bringing quality data up to date in about 20 minutes. Disk is cheap;
    the drain rate is the limit, which holds for any store-and-forward edge.
    ([IoT and industrial](../industry-architectures/iot-and-industrial.md))

## Level 3 — Architect

**9.** A travel site holds seats that a supplier owns, with 15-minute supplier holds and about 20
holds a second at peak. Design the hold-and-confirm flow so that no seat is sold twice and no
customer is charged for a released seat. What changes compared with ticketing?

??? success "Answer"
    A strong answer: both writes are conditional (hold only a free unit; confirm only if hold H is
    still current) so a late payment is voided rather than double-selling; Little's Law sizes the open
    holds at 20 × 900 = 18,000, each mirrored at the supplier. The difference: the supplier's clock
    decides, so set your hold shorter than the supplier's and confirm with the supplier before
    charging; cached availability serves search only, never confirmation; overbooking, where allowed,
    is a capacity number set by policy, never a race. In ticketing your own seat ledger owns the clock.
    ([Other industries](../industry-architectures/other-industries.md))

**10.** A bank whose core posts in an end-of-day batch must send and receive instant payments around
the clock. Recommend an approach and describe what a strong answer contains.

??? success "Answer"
    Decision: front the batch core with a real-time ledger that owns holds, available balances, and
    intraday postings, feeding the old core a nightly posting file; replace the core later, product by
    product. Drivers: instant payments cannot wait for core replacement, and the volume (about 180
    entries a second at design) is easy; correctness, availability, and audit are the hard parts.
    Include bucketed rows for the hot settlement account, unknown outcomes handled by keeping the hold
    and asking the scheme (never resending under a new id), and three-way nightly reconciliation.
    Trade-off: a second reconciliation someone must own. Would change: a core replaceable soon.
    ([Banking and finance](../industry-architectures/banking-and-finance.md))

**11.** About 97% of AtlasMart's sale-day peak requests are browsing (search, product pages,
pricing) and about 33 a second are buying. Design the platform so that browsing load cannot take
down checkout, and say what is shed first when it is overloaded.

??? success "Answer"
    Keep browse traffic away from the stores that serve buying: a separate search index fed by
    events, product pages cached at the CDN, and promotion rules held in memory so pricing reads no
    database; results are hints, so checkout re-reads price and stock from their owners. Reserve
    stock at checkout start for a short hold with an atomic conditional decrement, and orchestrate
    checkout with order creation as the pivot. Run a readiness plan (load test at 1.5×, freeze,
    pre-scale). Under overload, shed recommendations first, then search facets, never checkout.
    Would change: a doorbuster tens of times larger needs a waiting room and stock splitting.
    ([E-commerce](../industry-architectures/e-commerce.md))

**12.** AtlasMart must revoke a leaver's access everywhere within 1 hour across 120 SaaS
applications: 70 support SSO and SCIM, 35 SSO only, 15 neither. A worker averages 7, 3, and 1
accounts in those groups, and 40 people leave a week. Quantify the gap and design the fix.

??? success "Answer"
    Per week: 40 × 7 = 280 deactivations happen automatically within minutes; 40 × 3 = 120 SSO-only
    accounts are blocked at sign-in but keep a seat, API tokens, and open sessions until the weekly
    reconciliation; 40 × 1 = 40 manual tickets cannot meet the hour. So 160 accounts a week sit outside
    the automated path. Fix: make the HRMS the source of joiner-mover-leaver events, record contractors
    there as contingent workers so their end date triggers the flow, require SCIM (or an equivalent
    connector) at each renewal, move the 15 unmanaged applications to SSO or retire them, and bring
    discovered unsanctioned applications under an owner. Trade-off: renewal leverage takes a cycle.
    ([Enterprise applications](../industry-architectures/enterprise-applications.md))

## Scoring yourself

- 10-12 explained without opening the answers: test the patterns under extreme load in
  [case study 04](../end-to-end-case-studies/cs-04-e-commerce-with-flash-sale-traffic.md) and
  [case study 05](../end-to-end-case-studies/cs-05-payment-and-order-saga-with-idempotency.md).
- 6-9: reread the pages linked in the answers you missed and run their in-page labs, starting with
  the seat-hold lab on [Other industries](../industry-architectures/other-industries.md).
- Under 6: start again from [E-commerce](../industry-architectures/e-commerce.md) and
  [Banking and finance](../industry-architectures/banking-and-finance.md), and do their stock-hold
  and double-entry ledger labs rather than only reading.

## Review notes

- Questions 5 to 8 and 12 depend on page assumptions (E-6, E-12, LF-10 to LF-12, SH-3, SH-4, SH-9,
  TP-7, TP-9, BO-8, BO-9); re-check them if those pages re-tune their numbers.
- Media and streaming (D26-T04), healthcare (D26-T03), logistics (D26-T06), and other industries
  (D26-T08) are covered once; the other four pages twice.
- The "Favour" and "Favor" column headings differ between D26 pages (e-commerce, banking, media,
  IoT, and logistics use "Favour"; healthcare, enterprise applications, and other industries use
  "Favor"); this quiz avoids both words.
