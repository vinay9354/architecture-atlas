---
title: "Quiz: Observability, monitoring, SRE, and production operations (D15)"
description: "Twelve self-assessment questions across three levels for observability and SRE, with hidden answers and links back to the pages."
domain: "Observability, monitoring, SRE, and production operations"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - observability-and-sre
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Observability, monitoring, SRE, and production operations (D15)

Twelve questions in three levels. Write your answer before opening the hidden one; every answer links
to the page that covers it. The questions follow the AtlasMart Order Tracking team through the D15
pages: one carrier event traced across four components, an alert set that pages only on SLO burn and
hard safety conditions, a six-engineer rotation, and the sale-day freshness incident.

!!! abstract "Quiz facts"
    **Covers:** D15-T01 to D15-T03 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** The Webhook Ingestor ignores any `traceparent` header a carrier sends and starts a new trace.
Why, and how does AtlasMart keep the link to the carrier's own request?

??? success "Answer"
    The Ingestor sits at a trust boundary, and the W3C specification allows a restart there: outside
    parties must not choose AtlasMart's trace ids or its sampling decisions, and a forged header could
    otherwise steer internal tracing. The Ingestor records the carrier's own request id as a span
    attribute, so the two can still be matched during an investigation.
    ([Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md))

**2.** What fields belong in every structured log line, and why should services write logs to standard
output instead of sending them straight to the log backend?

??? success "Answer"
    A fixed core schema: UTC timestamp with sub-second precision, level, service, version, environment,
    trace id, span id, and a stable event name, plus the event's own fields. The trace and span ids join
    the line to its trace. Writing to standard output lets a node agent collect and forward logs to the
    central store, so they survive the pod, follow one pipeline (where redaction is applied as a safety
    net), and services do not depend on the backend.
    ([Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md))

**3.** Why does "any pod CPU above 80% for 5 minutes" not page AtlasMart's on-call engineer, and what
does reach the pager?

??? success "Answer"
    It is a cause, not a symptom: causes are many, change with every release, and often hurt nobody
    (a busy replica while the SLO is met). Before the redesign it paged about once a day. The pager is
    driven by symptoms through SLO burn rates (P1-P3), plus a short list of hard safety alerts (H1-H4)
    for conditions with no budget, such as a risk of losing acknowledged events or being blind. The CPU
    rule becomes a ticket or a dashboard panel.
    ([Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md))

**4.** Distinguish a runbook from a playbook, and name what a good runbook for an alert contains.

??? success "Answer"
    A runbook is specific: one alert or task on one system, with exact steps. A playbook is broader:
    the response sequence for an incident type (a carrier outage, a sale-day surge), with decisions and
    roles, calling several runbooks. A good alert runbook gives the user impact and first dashboard,
    read-only quick checks, ordered safe mitigations with how to verify and undo each, when and to whom
    to escalate, and when it was last exercised.
    ([Incident management and SRE practices](../observability-and-sre/incident-management-and-sre-practices.md))

## Level 2 — Apply

**5.** The per-carrier lag histogram has 12 carriers, 3 Event Processor replicas, and 12 series per
histogram. How many series is that, and what happens if someone adds a `shipment_id` label with
300,000 shipments in transit?

??? success "Answer"
    12 × 3 × 12 = 432 series. Adding `shipment_id` multiplies that by up to 300,000: about 130 million
    series, against a platform total of 750,000. Metric cost follows the number of series, not traffic,
    so unbounded identifiers belong in span attributes and log fields; an exemplar on the metric links
    a spike to one real trace instead.
    ([Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md))

**6.** Using the multiwindow fast-burn rate of 14.4, compute the page threshold for SLO-A (99.9%) and
for the latency SLI "95% under 300 ms". What does the second result tell you, and how many failures
in an hour cross the first at 1 read/s overnight?

??? success "Answer"
    SLO-A: 14.4 × 0.1% = 1.44% errors over 1 hour and the last 5 minutes. The 300 ms SLI has a 5%
    budget: 14.4 × 5% = 72% of requests slow, which a loose objective will almost never reach, so it
    opens tickets and the pager watches the 800 ms SLI (14.4 × 1% = 14.4%). At 1 read/s an hour holds
    3,600 requests: 1.44% × 3,600 ≈ 52 failures, and P1 also requires at least 100 requests in the
    short window so a quiet five minutes cannot page alone.
    ([Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md))

**7.** The Order Tracking rotation has 6 engineers on week-long, primary-only shifts and expects about
0.81 pages a week at about 6 hours each, plus 5 tickets at 30 minutes. Check it against the 25%
on-call guideline, the pages per engineer per year, and the interrupt load per on-call week.

??? success "Answer"
    Primary-only: 1 ÷ 6 ≈ 16.7% of weeks, under 25%; a secondary from the same six would make it
    2 ÷ 6 ≈ 33%, so primary-plus-secondary needs eight. Weeks on call: 52 ÷ 6 ≈ 8.7 a year, so about
    8.7 × 0.81 ≈ 7 pages a year each. Interrupt load: (0.81 × 6 h + 5 × 0.5 h) ÷ 40 h ≈ (4.9 + 2.5) ÷ 40
    ≈ 18% of the on-call week, inside the 25% budget.
    ([Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md))

**8.** On sale day, inflow jumps to 210 events/s while two Event Processor replicas handle 100 events/s.
How fast does the backlog grow, when do events start breaching NFR-1, why did the CPU autoscaler stay
idle, and how did the impact compare with SLO-F's budget?

??? success "Answer"
    The backlog grows by 210 − 100 = 110 events/s. Events are later than 60 s once the backlog exceeds
    60 s of work (6,000 events), after about 6,000 ÷ 110 ≈ 55 s. Each event takes 20 ms of which 8 ms is
    CPU, so a saturated replica uses 50 × 8 ms = 0.4 vCPU, 50% of its 0.8 vCPU request, below the 70%
    target. About 520,000 late events against a 144,000-event monthly budget used about 3.6 times it.
    ([Incident management and SRE practices](../observability-and-sre/incident-management-and-sre-practices.md))

## Level 3 — Architect

**9.** To save gateway memory, an engineer proposes cutting the tail-sampling decision wait for event
traces from 90 s to 30 s, or switching to 10% head sampling. What does a strong answer contain?

??? success "Answer"
    Decision: keep tail sampling with a 90 s wait. Drivers: the policy exists to keep every error and
    every slow trace; an event trace may legitimately last up to 60 s (NFR-1), so a 30 s wait silently
    cuts the slowest traces, and 10% head sampling keeps only about 96 of 960 daily error traces.
    Trade-off accepted: a stateful gateway tier, about 1,005 spans/s × 90 s × 1 KB ≈ 90 MB of buffer, and
    routing by trace id. SLIs stay on unsampled metrics either way. What would change it: traces longer
    than any affordable buffer, which argues for span links and shorter traces.
    ([Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md))

**10.** NFR-8 says to "alert" when one carrier's p95 lag stays above 120 s for 5 minutes. Should that
alert page? Argue the routing decision.

??? success "Answer"
    Decision: route it to the team channel and a ticket, linked to the per-carrier dashboard, and let
    P3 (freshness burn across all carriers) page when NFR-1 is at risk; group the two when both fire.
    Drivers: one carrier's lag is often its own batching, and the old paging rule produced about 6
    pages a week from 12 carriers for little user impact. Trade-off: a single carrier's delay may wait
    for working hours. Record it as a decision, not an omission. What would change it: a declared sale
    day, when headroom signals are routed to the pager, or one carrier's lag becoming user-visible
    without moving SLO-F.
    ([Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md))

**11.** After the sale-day incident, a manager wants the postmortem to say "root cause: carrier
replay" and to ask for an exception to the error budget freeze because the trigger was external. What
does a strong answer contain?

??? success "Answer"
    Record the replay as the trigger and list the contributing factors separately: CPU-based
    autoscaling on a database-bound processor, an NFR-4 and load test without replay bursts, a stale
    runbook, and a headroom alert routed to a ticket. Act on several: lag-based autoscaling (prevent),
    a burst load test and sale-day paging of headroom (detect), the runbook check (mitigate), and the
    NFR-4 amendment (process). No budget exception: customers felt the delay whoever started it, so
    ingestion changes freeze except reliability fixes while the Tracking API keeps shipping.
    ([Incident management and SRE practices](../observability-and-sre/incident-management-and-sre-practices.md))

**12.** A four-engineer team wants to launch a new tier 2 service under "you build it, you run it" next
month. What would a production readiness review ask, and what do you recommend about on-call?

??? success "Answer"
    The review checks an owning team and catalog entry, SLIs with working queries and an agreed budget
    policy, burn-rate and hard safety alerts with tested runbooks, L0 and L1 dashboards, a load test,
    dependency degradation, a tested rollback, a restore drill, DR tier, security, tags, and incident
    readiness. On-call: four people primary-only is exactly 25% with no slack for leave, and the
    checklist asks for a rotation of at least six. Recommend merging into a larger rotation or a shared
    operations arrangement until the team grows, with functional escalation to the platform team. What
    would change it: a larger team or very low expected page volume.
    ([Incident management and SRE practices](../observability-and-sre/incident-management-and-sre-practices.md)
    and [Monitoring, alerting, and on-call](../observability-and-sre/monitoring-alerting-and-on-call.md))

## Scoring yourself

- 10-12 explained without opening the answers: move on to DevOps and platform engineering, and write
  an alert set with pages and tickets for a service you know.
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 11](../labs/lab-11-tracing-and-structured-logging.md) to follow one trace id through logs and
  spans.
- Under 6: start again from
  [Observability fundamentals](../observability-and-sre/observability-fundamentals-logs-metrics-and-traces.md),
  then rerun the queue simulation in the hands-on lab of
  [Incident management and SRE practices](../observability-and-sre/incident-management-and-sre-practices.md).

## Review notes

- Questions 5, 6, 7, and 8 are calculations on assumptions that may be re-tuned: 12 carriers and 3
  replicas, the 1 read/s night rate and 100-request minimum, 0.81 pages a week and 5 tickets, and the
  sale-day replay (210 events/s, 20 ms per event with 8 ms CPU, 0.8 vCPU request). The 520,000 late
  events come from the page's simulation, not hand arithmetic.
- Cardinality figures differ between pages by construction, not by conflict: the fundamentals page
  multiplies the 432-series histogram by 300,000 when `shipment_id` is added (about 130 million);
  the monitoring page replaces the carrier label and ignores replicas (300,000 × 12 ≈ 3.6 million).
  Question 5 states that a label is added, matching the fundamentals page.
- Question 12 relies on the PRR table's "rotation of at least 6" and the monitoring page's "4 people,
  no slack for leave; 6 is the practical floor"; both agree.
