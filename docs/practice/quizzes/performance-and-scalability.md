---
title: "Quiz: Performance engineering and scalability"
description: "Twelve self-assessment questions across three levels for performance and scalability, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Performance and scalability"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). You need a calculator for
the second level. All loads and times are assumptions.

**Questions:** 12 (4 per level)

## Level 1: Understand

**1.** A load test uses 50 clients. Each one sends a request, waits for the answer, and only then sends the
next. The result looks excellent. On the day of the sale, visitors wait for many seconds. What did the test
hide?

<details>
<summary>Answer</summary>

The test can never have more than 50 requests in progress. When the server becomes slower, the clients also
send less, so no long line can form. Real visitors do not wait for each other. They keep arriving.

Use an open test, which starts requests at a fixed rate, whatever the server does. The first kind is right
only if the number of callers is really fixed, such as ten workers at a queue. More clients in the same test
would not repair it. They would only move the limit.

([Load tests](../../learn/reliability-and-operations/load-tests.mdx))

</details>

**2.** A server needs 20 ms of work for each request. How long does a request take on average when the server
is 50%, 80%, 90% and 95% busy? Why is “it still has 5% free” no comfort?

<details>
<summary>Answer</summary>

With the rule of thumb, work divided by the free share: 40, 100, 200 and 400 ms. Between 50% and 80%, you lose
60 ms. Between 90% and 95%, you lose 200.

Requests do not arrive evenly. The fuller the server is, the less often a gap comes in which the line can
shrink. So a small rise near the end has a large effect. Plan with 60 to 70% at the peak. The rule is for one
line in front of one server with random arrivals. Many servers that share one line do better, but they have
the same bend.

([Scaling laws and queues](../../learn/reliability-and-operations/scaling-laws-and-queues.mdx))

</details>

**3.** Three servers report their 95th percentile: 80, 90 and 700 ms. The dashboard shows the average, 290 ms.
What is wrong with that number? What should the servers send instead?

<details>
<summary>Answer</summary>

It describes nobody. A percentile is a place in a sorted list, and from three places you cannot calculate the
place in the common list. It also ignores how many requests each server had. And it hides the real news: one
server is ill.

Let each server count its requests in fixed ranges of time, a histogram. Counts can be added, and from the sum
you can estimate the percentile for all. Show each server separately as well. Weighting the average by
requests looks more careful, but it is still wrong.

([Tail latency](../../learn/reliability-and-operations/tail-latency.mdx))

</details>

**4.** Writing one record to a database takes 2 ms for the trip and 0.1 ms for the work. How many can one
connection write per second, one at a time or 50 together? If only 100 records arrive per second, what does
the bundle cost?

<details>
<summary>Answer</summary>

One at a time: 1,000 ÷ 2.1 = about 476. Fifty together take 2 + 5 = 7 ms, so about 7,100 per second. That is
15 times the throughput.

But at 100 per second, the first record waits almost half a second until the bundle is full. Throughput went
up, and so did the latency. So give the bundle two limits: send it when it has 50 records or when 20 ms have
passed, whichever comes first. At a low load, bundles are small and nobody waits long. At a high load, they
fill up by themselves.

([Latency and throughput](../../learn/reliability-and-operations/performance-fundamentals.mdx))

</details>

## Level 2: Apply

**5.** At night, a page takes 130 ms: 50 ms on the way and 80 ms of work. In the evening it takes 450 ms.
Where do the other 320 ms come from? What brings more: servers closer to the users, twice as many servers, or
a program that needs half the work?

<details>
<summary>Answer</summary>

They are waiting time. The way and the work are the same as at night. 80 ms have become 400, five times as
much, which fits a server that is 80% busy.

Closer servers save 50 ms at most. Twice as many servers are 40% busy: 80 ÷ 0.6 = 133 ms, with the way 183.
Half the work also makes them 40% busy, and in addition each request is shorter: 40 ÷ 0.6 = 67 ms, with the
way 117. So look for unnecessary work first, then add servers. The comparison of a quiet hour with a busy one
tells you which part to attack.

([Latency and throughput](../../learn/reliability-and-operations/performance-fundamentals.mdx) and [Scaling laws and queues](../../learn/reliability-and-operations/scaling-laws-and-queues.mdx))

</details>

**6.** A travel page asks 30 airlines' offers from 30 servers at the same time. Each server is slow in 1 of
100 cases. How many pages are slow? What does a second request to another copy change? When is that dangerous?

<details>
<summary>Answer</summary>

0.99 multiplied by itself 30 times is 0.74, so about 26% of the pages are slow. If the second copy also has a
bad moment in 1 of 100 cases, and independently of the first, both are slow in 1 of 10,000. Then about 0.3% of
the pages are slow.

Send the second request only after the time in which 95% have answered, so it adds about 5% load and not 100%.
It is dangerous for bookings and payments, because they could run twice, and when all servers are overloaded.
So set a limit for the extra requests. The page can also appear without the slowest offers.

([Tail latency](../../learn/reliability-and-operations/tail-latency.mdx))

</details>

**7.** A job reads 60,000 rows in pages of 100, with “skip N rows, then give me 100”. How many rows does the
database go through in total? How do you get this down to 60,000?

<details>
<summary>Answer</summary>

There are 600 pages. Page 1 goes through 100 rows, page 2 through 200, and the last through 60,000. The sum is
100 × 600 × 601 ÷ 2 = about 18 million, 300 times as much as needed.

Remember the last row of a page and ask for the rows after it. With an index in the same order, the database
jumps there directly. The order needs a second column that is unique, or rows with the same time get lost at
the edge of a page. Larger pages help less: with 1,000 rows, it is still 1.8 million. The price is that nobody
can jump to page 57.

([Finding a bottleneck](../../learn/reliability-and-operations/finding-a-bottleneck.mdx))

</details>

**8.** A nightly report takes 100 minutes with one worker. 8 minutes of it cannot be divided. How long does it
take with 10, 20 and 40 workers? What is the best you can ever reach?

<details>
<summary>Answer</summary>

8 + 92 ÷ 10 = 17.2 minutes, then 12.6, then 10.3. The first ten workers save 83 minutes, the last twenty save
a little more than two. It will never take less than 8 minutes, so it can become 12.5 times faster at most.

This is Amdahl's law. From about 20 workers on, look at the 8 minutes: can the last sum be calculated in
parts, or the file be written earlier? Halving them brings about as much as another hundred workers. And the
calculation is still too friendly, because workers also have to coordinate with each other.

([Scaling laws and queues](../../learn/reliability-and-operations/scaling-laws-and-queues.mdx))

</details>

## Level 3: Architect

**9.** Pages take 1.5 seconds. The web servers are 25% busy, the database 92%. Requests wait 1.1 seconds for
one of 40 connections. One engineer wants 200 connections, another twice as many web servers. What do you
answer?

<details>
<summary>Answer</summary>

Neither. The web servers have nothing to do. More of them would only bring more connections. And the
connections are all in use because each query takes long in a full database. With 200, more queries would
fight over the same processors. The full pool is a symptom.

I would ask why the database is busy and sort the queries by total time. Often one job or a missing index is
behind it. Change one thing, measure again, and compare with the numbers from before. Then check whether
requests hold a connection while they do something else. The bottleneck may move after the first repair. Stop
when the target is met with some reserve.

([Finding a bottleneck](../../learn/reliability-and-operations/finding-a-bottleneck.mdx) and [Lab 06: Database indexing and query plans](../labs/lab-06-indexing-and-query-plans.md))

</details>

**10.** Tickets for a concert go on sale at 10:00. You expect 40,000 people in the first minute, each with 6
requests. A colleague has tested: load rising slowly for 30 minutes, a database with 1,000 rows, all servers
running. “Passed.” What is missing?

<details>
<summary>Answer</summary>

40,000 × 6 ÷ 60 = 4,000 requests per second, and they come at once. A slow rise gives new servers and caches
time that they will not have. So test a jump, at a fixed rate, with cold caches.

Also use data of the real size and the real mix: everybody wants the same few seats. Switch off one server
during the test. Write down before it what counts as passed, for example 95% within 500 ms and fewer than 0.1%
errors. Then go beyond 4,000. What breaks first, does the rest still get answers, and does the system recover
alone when the load falls? For more than the limit, prepare a waiting room. Put a stand-in where the payment
company would be.

([Load tests](../../learn/reliability-and-operations/load-tests.mdx))

</details>

**11.** A job with 16 workers takes 60 minutes. With 32 workers it takes 54, and with 64 it takes 71. The
manager has approved the money for 128. What do you say?

<details>
<summary>Answer</summary>

It would probably get slower still. From 16 to 32, twice the price brought 10%. After that, it cost time. This
is typical when each worker has to agree with every other, or when all of them want the same lock or the same
row. The number of pairs grows much faster than the number of workers.

I would go back to 16 and look for what they share. Give each worker its own part of the data and bring the
results together at the end. Let them ask for work in larger portions. Then measure again at 8, 16, 32 and 64,
and draw the curve. A fixed remainder alone cannot explain it: in Amdahl's law, more workers bring less and
less, but they do no harm.

([Scaling laws and queues](../../learn/reliability-and-operations/scaling-laws-and-queues.mdx))

</details>

**12.** A service runs on 6 servers that are 65% busy at the peak. To save money, someone wants to raise the
target of the autoscaler to 85%. The load would then fit on 5. What do you check before you answer?

<details>
<summary>Answer</summary>

The load equals 6 × 0.65 = 3.9 full servers. On 5 they are 78% busy. That is still below the target, so the
autoscaler sees no reason to act. The time per request rises from about 2.9 to 4.5 times the work.

Now one server fails. Of 6, five remain, 78% busy. Of 5, four remain, and they are 97.5% busy. The line then
grows almost without limit, exactly at the peak and until a new server is ready. The change saves a sixth of
the bill. I would first look for wasted work and for servers that run at night for nothing. If the target
rises, then a little at a time, after a test with one server switched off.

([Scaling laws and queues](../../learn/reliability-and-operations/scaling-laws-and-queues.mdx) and [Load tests](../../learn/reliability-and-operations/load-tests.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: take a service that you know, and write a latency budget and
  the pass condition for its next load test. Then go on with the [quiz on
  observability](./observability-and-sre.md).
- 6 to 9: read the lessons behind your wrong answers. In [Lab 01: Measure latency and throughput for a simple HTTP service](../labs/lab-01-latency-and-throughput.md), you can watch the line in front of a server grow.
- Under 6: begin with [Latency and throughput](../../learn/reliability-and-operations/performance-fundamentals.mdx) and [Scaling laws and queues](../../learn/reliability-and-operations/scaling-laws-and-queues.mdx). Do [Lab 02: Add a cache and compare hit/miss behavior](../labs/lab-02-cache-hit-and-miss.md) afterwards.
