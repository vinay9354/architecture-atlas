---
title: "Quiz: Distributed systems"
description: "Twelve self-assessment questions across three levels for distributed systems, with hidden answers and links back to the pages."
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). It helps to draw the messages between
the machines as arrows, and to ask at each arrow: “What if this one gets lost?” The numbers are assumptions.

**Questions:** 12 (4 per level)

## Level 1: Understand

**1.** A shop asks a payment service to charge 40 euros and gets no answer within two seconds. The programmer
writes: “If timeout, then payment failed.” What is wrong with that? What is the safe reaction?

<details>
<summary>Answer</summary>

No answer is a third result: unknown. The request may have been lost, or only the answer. In the second case,
the customer has paid, and the shop cancels the order.

Ask again with the same key for this payment, until the answer is clear. The service recognizes the key and
charges once. A connection that was refused is different, because then the request never arrived. A longer
time limit makes the case rarer and does not remove it. And if you simply ask again without a key, the
customer may pay twice.

([What makes a distributed system different](../../learn/distributed-systems/time-and-coordination.mdx) and [Idempotency and delivery guarantees](../../learn/distributed-systems/idempotency-and-delivery.mdx))

</details>

**2.** Someone changes their address, reloads the page, and sees the old one. Another person sees a parcel
jump from “delivered” back to “on its way”. Which promise is broken in each case? What does it cost to keep
it?

<details>
<summary>Answer</summary>

The first is “read your own writes”, the second “monotonic reads”: time does not run backwards for you. In
both cases, the reads reached a copy that was behind.

Both promises apply to one person only, so they are cheap. For the first, read from the main copy for a short
time after a change, or send the number of the change along. For the second, stay with one copy or refuse an
answer older than the last. Sending all reads to the main copy also works, but then its failure stops even the
pages for which a minute-old value would have been fine.

([Consistency models](../../learn/distributed-systems/consistency-models.mdx))

</details>

**3.** A worker takes a message, does the work and confirms. Someone suggests confirming first, “so that
nothing runs twice”. What do you lose? Why does “exactly once” not exist between two systems, and what do you
build instead?

<details>
<summary>Answer</summary>

If the worker crashes after confirming, the message is gone and the work is not done. You have swapped double
work for lost work.

Between two systems, the confirmation itself can get lost. Then the sender must repeat or give up. So let
messages come twice and make the second time harmless: remember the key of the event, in the same transaction
as the effect. If the key is saved separately, a crash in between brings the old problem back. Products that
promise “exactly once” keep it inside their own walls. An email is outside.

([Idempotency and delivery guarantees](../../learn/distributed-systems/idempotency-and-delivery.mdx))

</details>

**4.** Two servers count with Lamport clocks. Event A has the number 4, event B on another server has 9. Did A
happen before B? What do you need to notice that two people have changed the same record without knowing about
each other?

<details>
<summary>Answer</summary>

You do not know. If A had led to B, its number would be smaller. But a smaller number alone proves nothing,
because B may never have heard of A.

For that you need a counter for each server, a vector clock. If one version contains all changes of the other,
it is newer. If each has something that the other lacks, it is a conflict that somebody must settle. The time
of day is the tempting solution, but clocks differ, and one that runs ahead would always win. For people, it
is a good label. As proof of an order, it is not.

([Logical and hybrid clocks](../../learn/distributed-systems/logical-and-hybrid-clocks.mdx))

</details>

## Level 2: Apply

**5.** A store keeps five copies. A write needs four confirmations, a read asks two. Does a read always meet
the latest confirmed write? How many failures do writing and reading survive? When would you rather take three
and three?

<details>
<summary>Answer</summary>

4 + 2 = 6 is more than 5, so at least one of the two copies that you ask has the write. Writing survives one
failure, reading three.

That fits if there is much reading and little writing. With three and three, both survive two failures, so
take it if writes must not stop. The rule has limits, though: if two clients write at the same time, someone
must still decide which one counts. And a write that reached only three copies reports an error and may still
be there. For a balance or a unique name, a quorum is not enough.

([Leaderless replication](../../learn/distributed-systems/leaderless-replication.mdx))

</details>

**6.** A click passes through three services. Each tries a failed call twice in total. The database is down,
and 150 clicks a second arrive. How many calls does it get? What does a limit on retries of 10% in one place
change?

<details>
<summary>Answer</summary>

2 × 2 × 2 = 8 calls for each click, so 1,200 a second, at the very moment when it wants to come back. With
retries in one place only and at most 10% extra, there are 165.

Also shorten the time limits from the outside to the inside. If the entrance gives up after a second, it is
useless for the database to calculate for three. Longer pauses with some chance prevent all from coming back
at the same moment. Each team only wanted to be careful. That is why somebody must decide for the whole chain
who repeats. Look for hidden repeats in libraries and gateways as well.

([Timeouts and retries](../../learn/distributed-systems/timeouts-retries-and-backpressure.mdx))

</details>

**7.** A server has 24 workers. It calls a rating service 60 times a second, normally 30 ms each. Now each
call takes 2 seconds. How many workers would the calls need, before and after? What saves the rest of the
page?

<details>
<summary>Answer</summary>

Before: 60 × 0.03 = 1.8 at the same time. After: 60 × 2 = 120, so all 24 are stuck within less than a second,
and even pages without ratings no longer load.

Allow at most, say, six open calls to this service. The seventh request gets the page without ratings at once.
18 workers stay free, however slow the service is. A time limit shortens the waiting, and a circuit breaker
ends it for a while. More workers seem to help, but you would need five times as many, and they too would only
wait. Also test the page without ratings now and then.

([Circuit breakers and bulkheads](../../learn/distributed-systems/circuit-breakers-and-bulkheads.mdx))

</details>

**8.** Five servers of a store with Raft are in two zones, three in A and two in B. What happens if A fails?
What if the line between them breaks? How would you distribute them with three zones?

<details>
<summary>Answer</summary>

Three of five must agree. If A fails, two are left, and nothing can be decided any more. The data are there,
but there are no new writes. If the line breaks, A goes on and B refuses, because B cannot know whether A is
still alive.

With three zones, take 2, 2 and 1. Then any zone can fail. Two zones can never survive the loss of either one,
however many servers you buy, because one of them always holds the majority or neither does. Letting B decide
alone in an emergency would give two leaders as soon as only the line was broken.

([Consensus with Raft](../../learn/distributed-systems/consensus-with-raft.mdx) and [Network partitions and CAP](../../learn/distributed-systems/network-partitions-and-cap.mdx))

</details>

## Level 3: Architect

**9.** A travel site books a train, a hotel and a payment with three companies. Sometimes the hotel has no
room after the train has been booked. Design it. At which step is there no way back any more?

<details>
<summary>Answer</summary>

One transaction over three companies is not possible. So take single steps, each with a counter-step: reserve
the train, reserve the hotel, reserve the amount. If one fails, release what was reserved before. First take
what fails often and is easy to undo.

There is no way back once the customer has read “confirmed”. After that, steps are only repeated until they
work. Write each step down before you send the next request, so that the program can go on after a crash. No
answer does not mean “no”. The reservations must last longer than everything up to the confirmation. And while
it is running, show “we are booking”, since others can already see the parts.

([Transactions across services](../../learn/distributed-systems/transactions-and-sagas.mdx))

</details>

**10.** Two regions both accept changes, even when the line between them is down. For likes, for customer
addresses and for the last ticket: how do you settle conflicts? What do you never do without thinking about
it?

<details>
<summary>Answer</summary>

Likes: each region counts its own, and the sum is right in any order. Addresses: combine field by field, and
ask if the same field was changed twice. The last ticket cannot be settled afterwards. Either one place
decides, or each region gets its own share in advance, or you sell twice now and then and make up for it.

Many stores let the latest time win if you say nothing. Then a change that was already confirmed disappears
without an error. That is fine for “last seen at”. Look up what your store does. No clever data type can save
a rule that needs to see both sides at once.

([Write conflicts](../../learn/distributed-systems/write-conflicts.mdx))

</details>

**11.** A service saves an order and then sends a message to the warehouse. About once a month, a message is
missing. “Then we send first and save afterwards,” suggests a colleague. What do you say?

<details>
<summary>Answer</summary>

Then the warehouse packs an order that does not exist if saving fails. Between two systems, there is always a
gap, whatever the order.

Save the message in a table of the same database, in the same transaction as the order. A small program sends
what is there and marks it. After a crash, it may send something twice, so the warehouse must recognize the
number of the event. You need an alarm on the age of the oldest unsent message, and a cleaning job. For page
views, this would be too much. There a lost message now and then hurts nobody.

([Outbox and inbox](../../learn/distributed-systems/outbox-and-inbox.mdx))

</details>

**12.** A database gets 60 writes a second at the peak, growing by 40% a year. Your test says that one server
manages 480. The team wants to distribute the data over four servers now, by customer. What do you answer?

<details>
<summary>Answer</summary>

There is room for a factor of 8, and at 40% a year this takes a little more than six years. Not now. Check the
storage in the same way, since the time for a restore is often the first limit.

Distributing costs a lot every day: no simple transactions across parts, no unique rule for email addresses,
questions to all four servers. And “by customer” only fits if nearly every question names the customer, and no
single one is gigantic. Reads can be relieved by a cache and copies long before. Agree on a trigger, such as
240 writes a second, and look at it every quarter.

([Choosing how to scale](../../learn/distributed-systems/partitioning-and-replication.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: do [Lab 16: Build a simple event-driven workflow](../labs/lab-16-event-driven-workflow.md), stop a worker in the middle, and check what arrives
  twice.
- 6 to 9: read the lessons behind the answers you missed. [Lab 04: Demonstrate idempotency and duplicate message handling](../labs/lab-04-idempotency-and-duplicates.md) and [Lab 09: Eventual consistency and replication lag](../labs/lab-09-replication-lag.md) let you see questions 3 and 2 in code.
- Under 6: start with [What makes a distributed system different](../../learn/distributed-systems/time-and-coordination.mdx). If the idea of an unknown result is
  clear, most of the other answers follow from it.
