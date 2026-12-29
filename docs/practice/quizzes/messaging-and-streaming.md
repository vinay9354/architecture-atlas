---
title: "Quiz: Messaging, event-driven systems, and streaming"
description: "Twelve self-assessment questions across three levels for messaging and streaming, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Messaging and streaming"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). For each question, imagine that one
machine stops in the middle of its work. All loads are assumptions.

**Questions:** 12 (4 per level)

## Level 1: Understand

**1.** A queue and a log both take messages and hand them out. Which one difference explains nearly all the
others? A new team wants to see last week's events too. With which of the two is that possible?

<details>
<summary>Answer</summary>

In a queue, a message is gone when the work is done. In a log it stays until it is too old, and each reader
remembers how far it has read.

So with the log, the new team can start a week back if the events are kept for that long. In a queue there is
nothing left to read. A queue is better for single jobs, each with its own repeats, and for adding workers
freely. In a log, one bad event holds up its partition until somebody deals with it. Some products can do both
today. Still ask first what should happen after reading. This is the hardest thing to change later.

([Queues and logs](../../learn/system-design/queues-and-logs.mdx) and [Messaging technologies compared](../../learn/software-and-apis/messaging-technologies-compared.mdx))

</details>

**2.** Which of these is an event, and which is a command: “order was paid”, “send the invoice”, “invoice mail
requested”? Why should an event not contain the customer's address, although a receiver could use it?

<details>
<summary>Answer</summary>

The first is an event: a fact that nobody can refuse. The second is a command to one receiver. The third looks
like an event and is a command too, because it tells one certain service what to do.

Whatever is in the event is copied to all receivers and stays in the log. If a customer wants to be deleted,
you must search everywhere. Send numbers, the new state and the few fields that most need. If the event is too
thin, though, everyone asks the sender again, and if a receiver catches up on a week, those questions arrive
all at once.

([Event-driven architecture](../../learn/software-and-apis/event-driven-architecture.mdx))

</details>

**3.** The sender gets a confirmation from the broker. Has the work been done? Which second confirmation is
there, and what happens if you leave out one of the two?

<details>
<summary>Answer</summary>

No. It only says that the message has been stored. The second one goes from the worker to the broker and says:
“Done, you can delete it.”

Without the first, a message can be lost in a restart of the broker, and the sender never learns of it. If the
worker confirms too early, the message is gone when it crashes. In both directions, a confirmation can get
lost, so messages come twice. Give each a number that stays the same. Even a confirmed message may have
reached no queue if its label fits no rule. Collect such messages, with an alarm.

([What a message broker does](../../learn/software-and-apis/message-queues-and-brokers.mdx))

</details>

**4.** “Kafka keeps the order.” Finish the sentence correctly. By what would you divide the events of a parcel
service: country, parcel number, or by chance?

<details>
<summary>Answer</summary>

It keeps the order within a partition, so for events with the same key. Between two parcels, topics or
services there is no common order.

Take the parcel number. The scans of one parcel must not overtake each other, and there are very many small
keys. The country would put a third of everything into one partition, and one bad event would stop a whole
country. By chance, the load is spread best, and “delivered” may be handled before “loaded”. Even with the
right key, receivers need a rule for late events, such as a number that only goes up for each parcel.

([Event streaming with a log](../../learn/software-and-apis/event-streaming.mdx) and [Event-driven architecture](../../learn/software-and-apis/event-driven-architecture.mdx))

</details>

## Level 2: Apply

**5.** At the peak, 450 events a second arrive. In two years it may be three times as many. One reader manages
100. Today the readers should be at most half busy, later 75%. How many partitions do you take, and why not
simply increase the number later?

<details>
<summary>Answer</summary>

Today: 450 ÷ (100 × 0.5) = 9. In two years: 1,350 ÷ (100 × 0.75) = 18. Take 18, which can be divided evenly
among 2, 3, 6, 9 or 18 readers.

The partition is calculated from the key and the number of partitions. If the number changes, most keys move.
The old events stay where they are, and for a while the order is lost for these keys. Taking 500 to be safe is
not free either: each partition has files, copies and management work. More readers than partitions do nothing
in a normal group.

([Event streaming with a log](../../learn/software-and-apis/event-streaming.mdx))

</details>

**6.** A worker needs 3 ms for a job. The way to the broker and back takes 12 ms. How many jobs a second does
it manage if it fetches them one by one? How many should it hold in advance? What happens if you use 200 for
jobs of 4 seconds?

<details>
<summary>Answer</summary>

One by one: 15 ms for each job, so 67 a second. It mostly waits. With (12 + 3) ÷ 3 = 5 in advance, plus a
small reserve, it never waits and manages 333.

With 200 jobs of 4 seconds, the first worker holds more than 13 minutes of work. You start five more, and they
find nothing, although customers are waiting. If the first one crashes, all 200 come back at once. For long
jobs, 1 or 2 are enough. The setting from the last project is the usual choice, and it is right only by
chance.

([What a message broker does](../../learn/software-and-apis/message-queues-and-brokers.mdx))

</details>

**7.** 40 messages arrive a second, and the workers manage 55. They stand still for 10 minutes. How long does
it take after the repair until the queue is empty? What do you measure for the alarm?

<details>
<summary>Answer</summary>

40 × 600 = 24,000 are waiting. New ones keep coming, so only 55 − 40 = 15 a second are left for the backlog.
24,000 ÷ 15 = 1,600 seconds, almost 27 minutes.

If you divide by 55, you get 7 minutes and promise too much. With 70 instead of 55, it would be 13 minutes, so
a little reserve changes a lot. Measure the age of the oldest message, not only the number. 24,000 can be a
few seconds of work or a whole day. And a message that always fails must leave the queue after some tries.

([Queues and logs](../../learn/system-design/queues-and-logs.mdx))

</details>

**8.** A reader fetches 400 events at once and calls a partner for each. Usually that takes 0.1 seconds, today
a full second. Suddenly the same events are handled again and again, and nothing moves forward. What is
happening? How do you repair it?

<details>
<summary>Answer</summary>

The batch takes 400 seconds. By default, Kafka expects a reader to come back within 5 minutes, or it counts as
hanging. Its partitions go to the next reader, which gets the same events and is just as slow.

Fetch fewer: 100 events are done in 100 seconds. Give the call to the partner a time limit, and put aside what
fails. Only then think about a longer limit, since a reader that really hangs is then noticed later. More
readers do not help. Each one gets thrown out in the same way, and the partner receives still more calls.

([Consumer groups and rebalancing](../../learn/software-and-apis/consumer-groups-and-rebalancing.mdx))

</details>

## Level 3: Architect

**9.** A ticket shop has two tasks: 5,000 tickets a day must be created as PDF files, and all clicks (12
million a day) shall be read by three teams, sometimes again after an error. One developer wants Kafka for
both, another a queue for both. What do you suggest?

<details>
<summary>Answer</summary>

A queue for the tickets: single jobs, each with its own repeats, and a place for the broken ones. A log for
the clicks: many readers, and going back is possible.

Everything in a queue: nobody can read last week again. Everything in a log: possible, but one broken ticket
can hold up others, unless you use the newer way of sharing out single events. Two systems cost double the
care, so take both as managed services. If a log is already running well here and order plays no role, one may
be enough. Write down the rule, or each team will bring its own favorite.

([Messaging technologies compared](../../learn/software-and-apis/messaging-technologies-compared.mdx))

</details>

**10.** After an error, a service reads the events of the last seven days again. An hour later, thousands of
customers complain about messages such as “your parcel is on its way”, for parcels that arrived long ago. What
was missing? What must be checked before the next time?

<details>
<summary>Answer</summary>

Effects on the outside must be switched off when reading again, or an age limit must prevent them: no message
about something that is older than a day, for example.

Also check that repeats do no harm in your own database, and that today's program understands the oldest
events. Late events must not turn “delivered” back into “on its way”. So compare the number of the change, not
the time. Reading again is one of the best reasons for a log. It only works if somebody has practiced it. Try
it first with one hour in a test environment.

([Event-driven architecture](../../learn/software-and-apis/event-driven-architecture.mdx))

</details>

**11.** A product advertises “exactly once”. A colleague therefore wants to delete the protection against
duplicates in the payment service. What do you say?

<details>
<summary>Answer</summary>

Ask where the promise ends. In Kafka, reading, calculating and writing can be one step as long as everything
stays in Kafka. Some queues recognize a repeat by the sender within a few minutes. None of this includes your
database or the bank.

If the service crashes after charging and before confirming, the event comes again. So the number of the
payment stays in the same transaction as the booking, and the bank gets it too. The protection costs one row
for each payment. Without it, everything goes well until the first crash at the wrong moment.

([Messaging technologies compared](../../learn/software-and-apis/messaging-technologies-compared.mdx) and [Idempotency and delivery guarantees](../../learn/distributed-systems/idempotency-and-delivery.mdx))

</details>

**12.** A team of four wants to run Kafka itself. The reason: 800 orders a day should be passed on to the
accounting system. What do you ask, and what do you recommend? When would your answer be different?

<details>
<summary>Answer</summary>

Ask what is needed: does anybody read twice, are there several receivers, how much will it become? 800 a day
is less than one a minute.

A table with jobs in the existing database, or a simple managed queue, is enough. The order and the job can
then be saved in the same transaction. Running Kafka means updates, disks, rights and practice for failures,
for four people beside their real work. If five teams wanted to read the same stream and go back in it, a log
would be right, and then rather a managed one. “We need Kafka” is a solution. Ask for the sentence before it.

([What a message broker does](../../learn/software-and-apis/message-queues-and-brokers.mdx) and [Messaging technologies compared](../../learn/software-and-apis/messaging-technologies-compared.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: do [Lab 16: Build a simple event-driven workflow](../labs/lab-16-event-driven-workflow.md), and design the [Exercise: design a distributed job scheduler](../design-exercises/job-scheduler.md) or the [Exercise: design a sale-day real-time analytics dashboard](../design-exercises/real-time-analytics.md).
- 6 to 9: read the lessons behind the answers you missed. [Lab 03: Simulate a queue with multiple consumers, retries, and a dead-letter queue](../labs/lab-03-queue-retries-and-dead-letter.md) shows questions 3 and 7
  in running code.
- Under 6: start with [Queues and logs](../../learn/system-design/queues-and-logs.mdx) and use its simulator.
  Predict each result before you press the button.
