---
title: "Quiz: Industry-specific solution architecture"
description: "Twelve self-assessment questions across three levels for industry-specific solution architecture, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Industry architectures"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). The questions use the invented
companies of the lessons: AtlasMart (a shop), Hollin Mutual Bank, Saltmere (hospitals), Lanternfish (video) and
Tarnhollow (plastic parts). They test ideas that you can take from one industry to another.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** A bank never changes an entry in its ledger, yet customers see a balance that changes all day. How can
both be true? And why is a hold not an entry?

<details>
<summary>Answer</summary>

The balance is a result: the sum of all entries. It is stored for speed, updated in the same transaction as
the entry, and compared with the sum every night. A mistake is corrected with a new entry that points to the
old one, so every number can still be explained.

A hold is a promise. The money has not moved, but it cannot be spent twice, so it lowers only the available
balance. The tempting mistake is to book the hold as a payment. At a petrol station the final amount is not
even known yet.

([Banking and payments](../../learn/enterprise-and-industry/banking-and-finance.mdx))

</details>

**2.** AtlasMart gets a message from the carrier for each scan of a parcel. Which three mechanisms keep the
status right when a carrier's messages come late, get lost or stop? What does each one catch?

<details>
<summary>Answer</summary>

An order of states catches late messages: a depot scan that arrives after “delivered” goes into the history
but does not change the status. A file from the carrier each night finds the scans that the fast channel lost.
Timers catch silence, for example no first scan within 12 hours or no scan for 72 hours on the way.

Measuring the delay of messages is the tempting answer to silence. It fails, because a message that never
comes has no delay.

([Logistics and supply chains](../../learn/enterprise-and-industry/logistics-and-supply-chain.mdx))

</details>

**3.** An exchange passes all orders for one share through a single numbered list and a single thread. Why is
that fair, fast and repeatable? Why would more threads not help?

<details>
<summary>Answer</summary>

Fair: the number decides who was first, not the clocks of many entrances. Fast: one thread needs no locks, and
the whole order book is in memory. Repeatable: the same orders in the same sequence give the same trades, so a
second engine can take over and a day can be played again as proof.

Several threads would mostly wait for each other's locks, and the order would become a matter of chance. To
grow, give each product its own engine.

([Trading and matching engines](../../learn/enterprise-and-industry/trading-and-matching-engines.mdx))

</details>

**4.** The first version of Tarnhollow's factory connection only reads from the machines. How does the network
make sure of that? What would a later way to send commands need?

<details>
<summary>Answer</summary>

The inner side opens every connection, from the machines out to the buffer zone and from there to the cloud.
No firewall rule lets anybody in, so an attacker who has taken over the cloud finds no open door to a press.
And there is no command channel to misuse.

Reusing the channel for measurements would be the easy mistake. Commands need a separate way with approval, an
expiry time, a confirmation, and a limit that the controller itself enforces.

([Connecting a factory](../../learn/enterprise-and-industry/connecting-a-factory.mdx) and [Connected devices](../../learn/enterprise-and-industry/iot-and-industrial.mdx))

</details>

## Level 2 — Apply

**5.** AtlasMart expects 420 searches a second at the peak of its sale and tests with 1.5 times as much. One
search machine manages 150 a second. How many machines are needed in three zones? What happens if a zone
fails, and when are the machines added?

<details>
<summary>Answer</summary>

420 × 1.5 = 630 a second, and 630 ÷ 150 = 4.2, so five machines. The fullest zone has two of them. If it
fails, three remain and manage 450 a second, still more than the expected 420.

Add them the day before, by hand. A new machine needs minutes to fill, and automatic scaling reacts only after
the rush has begun. The index is only 400 MB: here the number of queries decides the size, not the amount of
data.

([E-commerce systems](../../learn/enterprise-and-industry/e-commerce.mdx))

</details>

**6.** A newer way to compress saves Lanternfish 129,600 CU a month if all films use it. One hour of film
costs 128 CU to transcode. The catalog has 20,000 hours and grows by 400 hours a month. The most popular 10%
of the films get 60% of the viewing. Compare the time to pay back for all films and for the popular ones.

<details>
<summary>Answer</summary>

All films: 20,000 × 128 = 2,560,000 CU once. Each month 129,600 is saved and 400 × 128 = 51,200 is spent on
new films, so 78,400 remains. That takes about 33 months.

Popular films: 2,000 × 128 = 256,000 CU once. Each month 60% of 129,600 = 77,760 is saved and 40 × 128 = 5,120
spent, so 72,640 remains. That takes about 3.5 months. Start there, and keep the old version for devices that
cannot play the new one. Forgetting the new films each month is the usual error.

([Media and streaming](../../learn/enterprise-and-industry/media-and-streaming.mdx))

</details>

**7.** Saltmere expects 27,000 people in its app on a busy day. Each opens it 1.5 times and causes 6 requests
each time. The busiest hour gets 15% of the day, and the plan is for three times that. The maker of the health
record system allows 20 requests a second. Does it fit?

<details>
<summary>Answer</summary>

27,000 × 1.5 × 6 = 243,000 requests a day. The busiest hour gets 36,450, about 10 a second, and three times
that is 30. It does not fit.

A backend for the app can keep addresses and appointment lists for 5 minutes. If it answers 40% itself, 18 a
second remain, only just under the limit, so ask for a higher one as well. Do not keep laboratory results to
save more requests: a copy could show a value that the laboratory has just withdrawn.

([Healthcare systems](../../learn/enterprise-and-industry/healthcare.mdx))

</details>

**8.** A Tarnhollow plant sends 6.67 messages a second of 1 KB each, 576,000 a day. It must survive 72 hours
without a line. After an outage it may send at most 100 messages a second. How large is the buffer, and how
long does catching up take after 24 hours offline?

<details>
<summary>Answer</summary>

Buffer: 3 days × 576 MB = 1.73 GB, which is no problem for a disk. Catching up: new messages keep coming, so
only 100 − 6.67 = 93.3 a second are left for the pile. 576,000 ÷ 93.3 = about 6,170 seconds, or 1.7 hours.

Dividing by 100 forgets the new messages. The limit is there because all plants may come back at the same
moment and flood the broker. Send the quality records first; the temperatures can wait.

([Connected devices](../../learn/enterprise-and-industry/iot-and-industrial.mdx))

</details>

## Level 3 — Architect

**9.** A travel site sells seats that belong to an airline. The airline holds a seat for 15 minutes, and there
are 20 new holds a second. Design the hold and the booking so that no seat is sold twice and nobody pays for a
seat that is gone. What is different from concert tickets?

<details>
<summary>Answer</summary>

Both steps have a condition: hold only a free seat, and book only if this hold is still valid. Who pays too
late gets the money back instead of somebody else's seat. Open holds: 20 × 900 seconds = 18,000, each also at
the airline.

With tickets, the seat and the clock are yours. Here they are the airline's. So promise the customer less than
15 minutes, for example 12, and ask the airline before you take the money. Your own list of free seats is good
enough for the search, never for the booking.

([Finding your way in a new industry](../../learn/enterprise-and-industry/other-industries.mdx))

</details>

**10.** A bank in the euro area books everything in one run at night. It must now send and receive instant
payments around the clock. What do you recommend? And what does the customer see if the other bank does not
answer?

<details>
<summary>Answer</summary>

Put a new ledger in front of the old system. It owns holds and balances during the day and hands its entries
over at night. Products move across one at a time. The price is a second reconciliation, between the two
ledgers. Replacing the old system first would take too long.

No answer is not a “no”. Never send the payment again under a new number; ask about the same number until the
answer is definite. But do not keep the customer's money on hold meanwhile: without a confirmation 10 seconds
after the order, EU rules make the bank put the account back at once. The open case moves to an account of the
bank, with an owner who must bring it to zero.

A strong answer also splits the busy settlement account into several rows and watches that it does not run
dry.

([Banking and payments](../../learn/enterprise-and-industry/banking-and-finance.mdx))

</details>

**11.** On its sale day, 97% of AtlasMart's requests are people looking, and only about 33 a second belong to
buying. Design the shop so that the lookers cannot stop the buyers. What do you switch off first?

<details>
<summary>Answer</summary>

Give looking its own copies: a search index, product pages in the delivery network, and campaign rules in
memory. None of them reads the database of the checkout. Copies are hints, so the checkout asks the owners
again for price and stock. It holds the stock when the checkout starts, in one step that works only while
there is stock.

Prepare: load test, no more changes, machines added the day before. If it still gets tight, switch off
recommendations, then search filters, never the checkout. A larger database for everything is the tempting
answer, but then a million lookers still share it with the buyers.

([E-commerce systems](../../learn/enterprise-and-industry/e-commerce.mdx))

</details>

**12.** Each week 40 people leave AtlasMart, and their access must end within an hour. On average each had 7
accounts in programs that close them automatically, 3 in programs with only the central login, and 1 in a
program with neither. How large is the gap, and how do you close it?

<details>
<summary>Answer</summary>

280 accounts a week are closed within minutes. The other 40 × (3 + 1) = 160 stay open in some way. For 120 of
them nobody can log in centrally any more, but the account and its access keys remain. That is the part people
overlook: a blocked login is not a closed account. The last 40 depend on somebody remembering.

Ask for SCIM before you buy and at each renewal. Compare the users of each program with the HR system every
week. Put outside workers into the HR system too, with an end date. Unknown programs get an owner first, then
a decision.

([The programs that every company buys](../../learn/enterprise-and-industry/enterprise-applications.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: test the same ideas under extreme load in [Case study 04: E-commerce application with flash-sale traffic](../../case-studies/e-commerce-with-flash-sale-traffic.md)
  and [Payment processing platform](../../case-studies/payment-processing-platform.mdx).
- 6 to 9: read the lessons of the answers you missed again. Then do [Lab 05: Reproduce a race condition and fix it with synchronization](../labs/lab-05-race-condition.md), where two buyers want the same
  thing.
- Under 6: start with [E-commerce systems](../../learn/enterprise-and-industry/e-commerce.mdx) and [Banking and payments](../../learn/enterprise-and-industry/banking-and-finance.mdx), and do [Lab 04: Demonstrate idempotency and duplicate message handling](../labs/lab-04-idempotency-and-duplicates.md).
