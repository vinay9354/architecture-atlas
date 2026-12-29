---
title: "Glossary: observability and operations"
description: "26 terms, each with one short definition."
sidebar_label: "Observability and operations"
sidebar_position: 24
---

## Trace

All spans sharing one trace id, describing one request's or message's journey through a system.

## Span

One timed operation within a trace, with its own id, its parent's id, a duration, attributes, and a status.

## Context propagation

Carrying trace identifiers between services by writing them into outgoing requests or messages and reading them on arrival.

## Structured logging

Writing log records as named fields, usually JSON, so they can be filtered, counted, and joined to traces.

## Cardinality

The number of distinct values a field takes; for metrics, each distinct label combination is a separate time series.

## Head sampling / tail sampling

Deciding whether to keep a trace when it starts / after its spans arrive and its outcome is known.

## OpenTelemetry Collector

A vendor-neutral process that receives, processes (batching, redaction, sampling), and exports telemetry.

## OTLP (OpenTelemetry Protocol)

The OpenTelemetry Protocol for sending traces, metrics, and logs between SDKs, Collectors, and backends.

## APM (application performance monitoring)

In-process measurement of each request's latency, errors, and downstream calls, usually through tracing.

## RUM (real user monitoring)

Timings and errors measured in real users' browsers and apps.

## Synthetic monitoring

Scripted requests or journeys run on a schedule from outside the system to test availability and correctness.

## RED method

For each request-driven service, track Rate, Errors, and Duration.

## USE method

For each resource, check Utilization, Saturation, and Errors.

## Alert fatigue

Responders get more alerts than they can handle and start ignoring them.

## Escalation policy

The written order of who is notified next, and after how long, when a page is not acknowledged or needs help.

## Interruption budget

The page and ticket load an on-call shift is designed to absorb, used as the target for alert tuning.

## Incident commander

Holds the overall state of an incident, assigns roles, and makes decisions without hands-on fixing.

## Postmortem

A written review after an incident covering impact, timeline, contributing factors, and tracked actions.

## Contributing factor

One of several conditions that together allowed an incident, none sufficient alone.

## Toil

Manual, repetitive, automatable operational work with no lasting value that grows with the service.

## Production readiness review

A structured check that a service meets operational standards before launch or handover.

## Service catalog

A registry of services with owners, on-call, tier, SLOs, runbooks, and dependencies.

## Severity level

An impact-based incident grade that decides who is engaged and how often updates go out.

## Telemetry

The data a system sends out about itself, mainly metrics, traces, and logs. See [Logs, metrics and traces](../learn/reliability-and-operations/logs-metrics-and-traces.mdx).

## Histogram

Counts of measurements in fixed ranges. Unlike finished percentiles, they can be added up across servers. See [Tail latency](../learn/reliability-and-operations/tail-latency.mdx).

## Site reliability engineering (SRE)

An approach from Google that treats running a service as a software problem with measured targets. See [Running an incident](../learn/reliability-and-operations/incidents-and-sre.mdx).
