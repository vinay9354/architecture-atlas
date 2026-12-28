---
title: "Observability, monitoring, SRE, and production operations"
description: "You cannot operate what you cannot see: logs, metrics, and traces; monitoring, alerting, and on-call; incident management and SRE practices."
---

You cannot operate what you cannot see. This section covers logs, metrics, traces, and profiles;
OpenTelemetry and telemetry pipelines; monitoring, golden signals, alerting, and on-call; and the
operational practices (incident management, postmortems, runbooks, production readiness, SLO
management) that Site Reliability Engineering (SRE) made mainstream.

## What you will learn here

- Instrument a service with correlated logs, metrics, and traces
- Design dashboards and alerts around golden signals and SLOs rather than noise
- Run incidents and blameless postmortems
- Define production-readiness and service ownership for a platform

**Prerequisites:** [Reliability and disaster recovery](./reliability.md).

## Lessons

- [Observability fundamentals: logs, metrics, and traces](./logs-metrics-and-traces.md): the telemetry signals, how trace context crosses HTTP calls and queues, structured logging, sampling arithmetic, OpenTelemetry, and the pipeline that carries it all to storage.
- [Monitoring, alerting, and on-call](./monitoring-and-alerting.md): what to watch and when to wake someone: monitoring vantage points, golden signals, RED and USE, dashboards, thresholds, alert noise, SLO-based paging, and on-call design.
- [Incident management and SRE practices](./incidents-and-sre.md): running incidents and learning from them: lifecycle, roles, severity, ITSM practices, runbooks, blameless postmortems, readiness reviews, service ownership, toil, and maturity.
