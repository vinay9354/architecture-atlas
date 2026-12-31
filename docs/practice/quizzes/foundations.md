---
title: "Quiz: Computer science and software engineering foundations"
description: "Twelve self-assessment questions across three levels for the CS and software engineering foundations, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Foundations"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). You need no example system. Each
question brings its own numbers, and they are assumptions unless the answer says otherwise.

**Questions:** 12 (4 per level)

## Level 1: Understand

**1.** Four jobs that calculate take 7.6 seconds one after the other in Python, and 7.5 seconds with four
threads. Four jobs that only wait for one second take 4 seconds in a row, and 1 second with threads. Explain
both results. What would help the first group?

<details>
<summary>Answer</summary>

A waiting thread needs no core, so all four wait at the same time. A calculating thread needs one. In the
usual version of Python, a lock lets only one thread run code at a time, so four threads take turns and
nothing is gained.

Use several processes, about as many as there are cores. More threads are the tempting answer and change
nothing here. In Java, Go or C#, four threads could calculate on four cores.

([Processes, threads and waiting](../../learn/foundations/processes-and-threads.mdx))

</details>

**2.** Choose a data structure for each question, and say why: (a) the customer with number 4711, (b) all
orders between eight and nine o'clock, (c) the reminder that is due next, (d) which services stop working if
this one fails.

<details>
<summary>Answer</summary>

(a) A hash table: it calculates the place from the key and goes straight there. (b) A tree: go to the first
match, then walk on in order. A hash table fails here, because it scatters neighbors on purpose. (c) A heap:
the first one is always at the top, and the rest need not be sorted. (d) A graph of the calls: follow the
arrows backward.

Start from the question, not from the product. A key-value interface does not tell you how the store indexes its data. A hash table alone will not find a time range cheaply. A store with [ordered sort keys](../../learn/data/modeling-by-access-pattern.mdx) can, if the query supplies the right partition and range.

([Trees, heaps and graphs](../../learn/foundations/trees-heaps-and-graphs.mdx) and [How cost grows with your data](../../learn/foundations/data-structures-and-algorithms.mdx))

</details>

**3.** Two services write to the same tables. In the diagram they are two boxes. Why are they really one? How
do you find out whether the border between two modules is in the right place?

<details>
<summary>Answer</summary>

Neither can change its tables without the other, so both must be planned, tested and released together.
Reaching into the data of another part is the strongest kind of coupling. The weakest is a small, documented
interface.

Look at the version history: list the last 30 changes with the files they touched. What always changes
together belongs together. Files of the same kind, such as all database code, look tidy in one folder, but
most changes in business software are about one topic.

([Coupling and cohesion](../../learn/foundations/software-design-principles.mdx))

</details>

**4.** A program writes an order to a file, and the operating system says “done”. Then the power fails, and
the order is gone. How is that possible? What does it cost to be certain?

<details>
<summary>Answer</summary>

The kernel first puts the data in memory and writes it to the disk a little later. “Done” only meant “in
memory”. A program that must be certain calls `fsync` and waits until the disk has confirmed.

On the laptop of the lesson, that wait took 4 ms instead of 3 µs. With one wait after each order, one after
the other, only 250 orders a second are possible. Databases let many orders share one wait. Buying a faster
processor would not help, since the program is not calculating.

([How a computer runs your program](../../learn/foundations/computers-and-operating-systems.mdx))

</details>

## Level 2: Apply

**5.** A request takes 40 ms: 8 ms of calculating and 32 ms of waiting for a database. There are 250 requests
a second. How many requests are in progress at any moment, and how many cores are busy? Is one event loop
enough?

<details>
<summary>Answer</summary>

In progress: 250 × 0.040 s = 10. Busy cores: 250 × 0.008 s = 2.

One event loop is a single thread, so it fills one core at most and falls behind. Start three processes with
one loop each: two would be busy all the time and have no room. An event loop saves threads for waiting, not
calculating time. And one request that calculates for two seconds stops all others in the same loop.

([Processes, threads and waiting](../../learn/foundations/processes-and-threads.mdx))

</details>

**6.** A program checks for each message whether its number is already in a list of seen numbers. With 10,000
messages this takes 0.65 seconds. How long will it take with 160,000? What do you change?

<details>
<summary>Answer</summary>

Sixteen times the messages, and each is compared with up to sixteen times as many: 16 × 16 = 256 times the
work, so 0.65 × 256 = 166 seconds, almost three minutes. Expecting 16 × 0.65 = 10 seconds is the usual error.

Use a set. It is a hash table and finds a number in about one step, however many there are. Give it an end,
such as a time after which entries go, or it grows until the memory is full. To spot this early, test with
10,000 and 20,000: twice the time is fine, four times is a warning.

([How cost grows with your data](../../learn/foundations/data-structures-and-algorithms.mdx))

</details>

**7.** Worker A reads parcel 42 at version 3 and then stands still for 70 seconds. Meanwhile worker B changes
the parcel twice. Each change is written only if the version is still the one that was read. What happens when
A wakes up? Why would a row lock be worse here?

<details>
<summary>Answer</summary>

B has moved the row to version 5. A's update asks for version 3 and changes zero rows, so nothing is lost. A
reads again, decides again, and perhaps finds that there is nothing left to do. This works well if the
decision is a function without side effects, because it can simply run twice.

With `SELECT … FOR UPDATE`, A would hold the lock during its whole pause, and everybody who needs this parcel
would wait. A lock fits when conflicts are frequent and the transaction is short.

([Race conditions, locks and deadlocks](../../learn/foundations/programming-paradigms-and-concurrency.mdx))

</details>

**8.** A team has 60 end-to-end tests. Each fails independently in 1 of 100 runs although nothing is broken. How many runs
are completely green? What happens to the team, and what do you suggest?

<details>
<summary>Answer</summary>

0.99 multiplied by itself 60 times is 0.55, so nearly every second run is red without a reason. Soon everybody
presses “run again”, also when the mistake is real. “Only 1%” sounds harmless because one forgets to multiply.

Keep a few end-to-end tests for the most important paths and move the other checks to unit and integration
tests. Take an unreliable test out on the day you notice it, and repair or delete it. If the reason is a race
condition in the program, you have found a real mistake.

([What to test, and at which level](../../learn/foundations/software-testing.mdx))

</details>

## Level 3: Architect

**9.** You take over one long function that checks a scan from a carrier, looks whether it is known,
calculates the new status, saves it and sends an email. New features must go on. How do you improve the
function?

<details>
<summary>Answer</summary>

First write tests that record what it does today, even if it is strange. Then small steps, each followed by
the tests and each released: take out the decision about the status as a function that gets values and returns
a value, then keep saving and sending behind small interfaces of their own.

Never change the structure and the behavior in one step. Repair “look first, then insert” separately, with a
unique rule in the database. A rewrite on a long branch is tempting, but the features go on in the old code
meanwhile. If the function will soon be switched off, leave it.

([Coupling and cohesion](../../learn/foundations/software-design-principles.mdx) and [Race conditions, locks and deadlocks](../../learn/foundations/programming-paradigms-and-concurrency.mdx))

</details>

**10.** To save database reads, a developer wants to keep the status of all 300,000 parcels in the memory of
the program. One entry needs 4 KB. The container may use 1 GB and runs two processes. Do you agree?

<details>
<summary>Answer</summary>

No. 300,000 × 4 KB = 1.2 GB, more than the limit, and each process has its own copy: 2.4 GB. When the limit is
reached, the kernel kills a process. It starts again with an empty cache, and the same thing happens again.
Too little processor time makes a program slow; too little memory ends it.

Better: a shared cache on another server, or a small cache with an upper limit, sized with room above the
measured peak. The larger limit alone would only move the day of the failure, because the list grows with the
business.

([Processes, threads and waiting](../../learn/foundations/processes-and-threads.mdx) and [How cost grows with your data](../../learn/foundations/data-structures-and-algorithms.mdx))

</details>

**11.** Hundreds of people want the last 20 tickets within a few seconds. The shop runs on several servers.
One developer suggests a lock in the program, another a version number in the row. What do you recommend?

<details>
<summary>Answer</summary>

One statement in the database with a condition: subtract one where the stock is greater than zero. The
database reads, checks and writes as one operation. One changed row means sold, zero means sold out.

A lock in the program protects only one server; the others do not know about it. A version number is correct,
but it hopes that conflicts are rare. Here nearly everybody conflicts, so most attempts are repeated for
nothing. If the decision is too complicated for one statement, lock the row in a short transaction, and never
call a payment service while you hold it.

([Race conditions, locks and deadlocks](../../learn/foundations/programming-paradigms-and-concurrency.mdx))

</details>

**12.** A new service for returns mostly moves data between a web interface and a database. Two other teams
use it. Plan the tests so that a developer has an answer within a few minutes.

<details>
<summary>Answer</summary>

There are few rules, so integration tests carry the weight, with a real database of the same main version as
in production. A stand-in that behaves “nearly the same” hides exactly the mistakes you are looking for. Add a
few unit tests for the rules that exist, and one or two end-to-end tests for the most important path.

For the two teams, use contract tests: they say what they rely on, and your pipeline checks it before each
release. Run the quick tests first. If the service gets many rules later, add unit tests, because each risk
belongs to the cheapest test that can notice it.

([What to test, and at which level](../../learn/foundations/software-testing.mdx) and [Contract tests between services](../../learn/foundations/contract-tests.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: go on with [Architecture styles](../../learn/software-and-apis/architecture-styles.mdx) and [What makes a distributed system different](../../learn/distributed-systems/time-and-coordination.mdx).
- 6 to 9: read the lessons of the answers you missed again. To see questions 7 and 11 happen on your own
  computer, do [Lab 05: Reproduce a race condition and fix it with synchronization](../labs/lab-05-race-condition.md).
- Under 6: start with [How a computer runs your program](../../learn/foundations/computers-and-operating-systems.mdx) and [Processes, threads and waiting](../../learn/foundations/processes-and-threads.mdx), and do [Lab 01: Measure latency and throughput for a simple HTTP service](../labs/lab-01-latency-and-throughput.md).
