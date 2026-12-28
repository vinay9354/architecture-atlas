---
title: "Quiz: Observability, monitoring, SRE, and production operations"
description: "Twelve self-assessment questions across three levels for observability and SRE, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Observability and SRE"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). The examples come from invented
services, and all their numbers are assumptions.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** A customer sees the status of a parcel one hour late. Each of the five programs on the way reports that
it worked fast. Metric, trace, log: in which order do you use them, and what does each one tell you?

<details>
<summary>Answer</summary>

The metric first: since when is it slow, and for whom? Then the trace of one slow case: where in the chain did
the hour pass? Then the log lines of that place: what exactly happened there?

Here the trace will probably show a gap between two steps. The message waited in a queue, and waiting belongs
to no program, so none of them reports it. Starting with the logs is tempting, because they contain the most
text. But then you compare clock times in five files without knowing what you are looking for.

([Logs, metrics and traces](../../learn/reliability-and-operations/logs-metrics-and-traces.mdx))

</details>

**2.** A partner sends requests with a `traceparent` header. Should your system continue the partner's trace?
Where inside your system does a trace break most easily?

<details>
<summary>Answer</summary>

No. At the entrance, start a new trace. Anybody can write such a header, and an attacker could use it to have
every request recorded at your expense. If you need the link, store the partner's own request number as a
field.

Inside, the queue is the weak place. With HTTP, libraries pass the number on. With a queue, the sender must
write it into the message and the receiver must read it there, or you get two separate pieces. Send one
request through the whole system and check that you find a single trace.

([Logs, metrics and traces](../../learn/reliability-and-operations/logs-metrics-and-traces.mdx))

</details>

**3.** The alert “processor above 80% for five minutes” is always right when it rings. Why should it still not
wake anybody? Which causes may?

<details>
<summary>Answer</summary>

It reports a cause, and most causes hurt nobody. A busy server that answers in time is no emergency. You also
cannot list all causes in advance, while every serious fault shows up as errors, slowness or wrong data. So
page for what users feel.

A few causes are allowed, if waiting would be too late: a disk that is full in four hours, a backup that did
not run. Keep that list short, and link each page to an instruction. The processor belongs on a dashboard or
in a ticket. The right question is not “is the alert true?” but “must somebody act now?”

([Monitoring and alerting](../../learn/reliability-and-operations/monitoring-and-alerting.mdx))

</details>

**4.** Three minutes after a release, one in five orders fails. One engineer wants to read the logs to find
the fault. What comes first? What is the difference between mitigated and resolved?

<details>
<summary>Answer</summary>

Go back to the old version. Finding the fault can wait until customers can order again. Save the logs first if
they would disappear; that takes a minute.

Mitigated means that users are fine again, even if nobody understands the fault. Resolved means that
everything has been healthy for a while and nothing temporary is forgotten. Going home at “mitigated” is a
common mistake, because the quick fixes are still in place. And only one group changes the system. If six
people help at once, nobody can say afterwards what worked.

([Running an incident](../../learn/reliability-and-operations/incidents-and-sre.mdx))

</details>

## Level 2 — Apply

**5.** A metric for response times has 12 series for each combination of labels. The labels are 10 routes, 4
copies of the program and 5 regions. How many series are stored? A colleague adds the customer number, with
50,000 customers. What happens? What do you do instead?

<details>
<summary>Answer</summary>

12 × 10 × 4 × 5 = 2,400 series. With the customer number, up to 2,400 × 50,000 = 120 million.

The amount of traffic is not the problem, although most people think of it first. A counter takes the same
space whether it goes up once a day or a million times. What costs is each new combination. So a label may
only have values that fit on a sheet of paper. The customer number belongs in logs and traces. An exemplar on
the chart leads from a peak to one real request.

([Telemetry that you can afford](../../learn/reliability-and-operations/opentelemetry-and-telemetry-cost.mdx))

</details>

**6.** The target is 99.5% over 30 days. Suddenly 4% of the requests fail, and it stays like that. What is the
burn rate, and when is the budget gone? Does the fast page (14.4 over 1 hour) ring? Does the slow page (6 over
6 hours)?

<details>
<summary>Answer</summary>

0.5% may fail, so the burn rate is 4 ÷ 0.5 = 8. The budget is gone after 30 ÷ 8 = 3.75 days.

The fast page needs 14.4 × 0.5% = 7.2% errors, so it stays silent. The slow page needs 6 × 0.5% = 3%. If there
were no errors before, the average over six hours reaches 3% after 3 ÷ 4 × 6 = 4.5 hours. That is not a gap in
the method. The less harm there is, the later it rings. A fixed limit such as “page above 1%” would also ring
for a hiccup of two minutes.

([Monitoring and alerting](../../learn/reliability-and-operations/monitoring-and-alerting.mdx))

</details>

**7.** A team of five looks after a service in shifts of one week. The manager wants two people on call at all
times. Check this against the limit of 25%. Last month there were 30 calls a week, and 29 of them needed no
action. What do you change first?

<details>
<summary>Answer</summary>

With two on call, each person has duty in 2 ÷ 5 = 40% of the weeks. That is too much: two at a time need eight
people. One at a time gives 20%, which is within the limit but tight with holidays and illness.

Change the alerts first. At 15 minutes each, 30 calls cost 7.5 hours a week, and people learn to ignore them.
More people would only spread the noise. Turn alerts on causes into tickets or charts. If the team stays
small, share the duty with a neighboring team, or agree on daytime only.

([On call without burning out](../../learn/reliability-and-operations/on-call-and-toil.mdx))

</details>

**8.** Two copies of a program process 120 messages a second together. For 30 minutes, 180 arrive each second,
then 40. A message should be processed within a minute. When is the promise broken? How long does the delay
last if nobody acts? What changes with six copies after 10 minutes?

<details>
<summary>Answer</summary>

The queue grows by 60 a second. One minute of work is 7,200 messages, reached after 120 seconds. After 30
minutes, 108,000 are waiting. Then 120 − 40 = 80 a second are cleared, which takes another 22.5 minutes.

Six copies process 360 a second, if the database can take it. After 10 minutes, 36,000 wait, and 360 − 180 =
180 a second are cleared: 200 seconds. So the harm does not end when the new copies start, but when the queue
is short again. Tell customers that moment. Show the age of the oldest message, because “36,000 waiting” says
little.

([Running an incident](../../learn/reliability-and-operations/incidents-and-sre.mdx) and [Monitoring and alerting](../../learn/reliability-and-operations/monitoring-and-alerting.mdx))

</details>

## Level 3 — Architect

**9.** Of 200,000 traces a day, 500 contain an error. The longest takes 45 seconds. Today a collector waits 60
seconds and then keeps all errors, all slow ones and 2% of the rest. To save memory, somebody suggests a wait
of 20 seconds, or keeping 5% by lot at the start. What do you say?

<details>
<summary>Answer</summary>

Keep the 60 seconds. A wait of 20 would cut off the slow traces, which are the reason for the whole effort. A
lot at the start does not know yet which request will fail, so it would keep about 25 of the 500 errors.

First calculate what is to be saved. At 2,000 steps a second with 1 KB each, 60 seconds are 120 MB. That is
little. The real price is another one: all steps of a trace must reach the same collector. With so few traces,
about two a second, it is even worth asking whether you need sampling at all.

([Telemetry that you can afford](../../learn/reliability-and-operations/opentelemetry-and-telemetry-cost.mdx))

</details>

**10.** A shop promises that 99.9% of the purchases succeed. A purchase needs the shop itself (99.9%), its
database (99.95%) and a payment company (99.8%). Is the target possible? What do you suggest to the product
owner?

<details>
<summary>Answer</summary>

No. The parts that may fail add up: 0.1 + 0.05 + 0.2 = 0.35%, so about 99.65% remain. The payment company
alone uses twice the budget.

There are three honest ways out: need it less, for example by accepting the order now and charging it a little
later; add a second payment company; or change the target to 99.6% and say so. Keeping the number “as an
ambition” is worse than no target, because everyone learns to ignore it. Then agree in writing what happens
when the budget is gone, and let the product owner sign it too.

([Working with an error budget](../../learn/architecture-practice/error-budgets.mdx))

</details>

**11.** A partner sent a flood of old messages, and your service was slow for an hour. A manager wants the
review to say: “Root cause: the partner.” The error budget is gone, but he wants to go on releasing, “because
it was not our fault”. What do you answer?

<details>
<summary>Answer</summary>

The flood was the trigger. It became an incident because of conditions on your side: no test with such a load,
copies added only when the processor is busy, an instruction that was out of date. Next time the trigger will
be a different one, and these weak spots will still be there.

So choose actions of several kinds: one that prevents, one that detects sooner, one that lessens the harm,
each with an owner, a date and an end that can be checked. As for the releases, do what the written policy
says. Users felt the hour, whoever caused it. An exception is decided by the one person named there.

([Learning from incidents](../../learn/reliability-and-operations/incident-reviews.mdx) and [Working with an error budget](../../learn/architecture-practice/error-budgets.mdx))

</details>

**12.** Four people want to launch a service next month that customers will depend on. They say that backups
exist, but nobody has restored one. Test alarms arrive. One cleaning job is still done by hand. How do you
sort these points? What about the duty at night?

<details>
<summary>Answer</summary>

Before the launch: a restore that was really done, with date and duration. Without it, data could be lost for
good. “We have backups” is not a proof. By a fixed date: the cleaning job, with a name. It is unpleasant, not
dangerous. The alarm is fine if it reached a person who had instructions to follow.

Four people with one on call are exactly at 25%, without room for holidays. Let them join the rotation of a
neighboring team, or promise support only during the day. Then launch in steps: 1% of the users first. And ask
these questions at the design stage next time.

([Is it ready for production?](../../learn/reliability-and-operations/production-readiness.mdx) and [On call without burning out](../../learn/reliability-and-operations/on-call-and-toil.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: write three pages and three tickets for a service you know.
  For each page, name what the person who wakes up will do.
- 6 to 9: read the lessons behind the answers you missed, then follow one number through two services in [Lab 11: Distributed tracing and structured logging across two services](../labs/lab-11-tracing-and-structured-logging.md).
- Under 6: start with [Logs, metrics and traces](../../learn/reliability-and-operations/logs-metrics-and-traces.mdx), then [Monitoring and alerting](../../learn/reliability-and-operations/monitoring-and-alerting.mdx). Calculate the table with the
  burn rates yourself.
