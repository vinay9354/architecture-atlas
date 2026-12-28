---
title: Reliability and operations
description: Keeping a system fast, available and affordable, and knowing what to do when it is not.
---

A system that works on the first day is the easy part. These lessons are about the years after: staying fast as the load
grows, surviving failures, seeing what is going on, and paying a fair price for it.

## Performance

- [Latency and throughput](./performance-fundamentals.mdx): what makes a system fast for one user and what lets it serve many, where the time of a request goes, and how to split a time limit over the steps of a request.
- [Finding a bottleneck](./finding-a-bottleneck.mdx): how to find the one part that limits a slow system, tell the cause from the symptom, and fix one thing at a time, with a full example from measurement to result.
- [Scaling laws and queues](./scaling-laws-and-queues.mdx): why systems become slow long before they are full, and why ten times the servers rarely gives ten times the throughput, with three formulas you can use.
- [Tail latency](./tail-latency.mdx): why the slowest one percent of requests decides how fast a large system feels, how to measure it honestly, and how to shorten it with a second request.
- [Load tests](./load-tests.mdx): how to find out what a system can really carry before your users do, which kind of test answers which question, and why many load tests show numbers that are too good.

## Survive failures

- [High availability in numbers](./high-availability.mdx): how to calculate what availability a design can reach, why more copies often do not help, and which change brings the most minutes.
- [Failover](./failover.mdx): what happens in the minute between a failure and the moment a standby takes over, how to keep two servers from both being in charge, and why the switch needs practice.
- [Static stability](./failure-containment.mdx): how to build systems that keep running through a failure without having to start, fetch or change anything first, and how to bring parts back in a safe order.
- [Disaster recovery](./disaster-recovery.mdx): how to decide how much data and time you may lose in a disaster, choose the cheapest preparation that keeps to it, and check with a clock whether the plan works.
- [Backups that can be restored](./backups.mdx): why a copy is not yet a backup, how to go back to the minute before a mistake, how to keep backups safe from attackers, and how to prove that a restore works.
- [Chaos experiments and game days](./reliability-engineering.mdx): how to find out whether your protections really work, by causing small failures on purpose, with a prediction, a limit and a stop button, and by practicing with people.
- [Is it ready for production?](./production-readiness.mdx): how to check before a launch whether a service can be operated, with a short list of questions that ask for proof, and a launch in steps that can be undone.

## See and react

- [Logs, metrics and traces](./logs-metrics-and-traces.mdx): three kinds of data that a running system can report about itself, which question each one answers, and how one shared number connects them.
- [Telemetry that you can afford](./opentelemetry-and-telemetry-cost.mdx): what OpenTelemetry does, why one wrong label can multiply your bill, and how to keep only some traces without losing the interesting ones.
- [Monitoring and alerting](./monitoring-and-alerting.mdx): how to wake somebody only when users are being hurt, with burn-rate alerts calculated step by step, and how to build dashboards that answer a question.
- [On call without burning out](./on-call-and-toil.mdx): how many people a rotation needs, how many calls are too many, what happens when nobody answers, and how to get rid of work that repeats itself.
- [Running an incident](./incidents-and-sre.mdx): how a team stops the harm first, who decides and who does what, how severity and updates work, and when an incident is really over.
- [Learning from incidents](./incident-reviews.mdx): how to review an incident without blame, why looking for a single root cause misleads, and how to write follow-up work that really gets done.

## Money and energy

- [What drives a cloud bill](./cloud-cost.mdx): which design decisions create cloud costs, how to use less, when a commitment of a year or more pays off, and why moving data is a cost of its own.
- [Who spends what, and is it worth it?](./unit-cost-and-allocation.mdx): how to divide a cloud bill between teams, share the cost of common systems fairly, and use the cost of one order to see whether growth or waste made the bill rise.
- [Energy and carbon in design](./sustainable-architecture.mdx): where the emissions of software come from, how to calculate them for one unit of work, and which design decisions lower them without hurting users.
