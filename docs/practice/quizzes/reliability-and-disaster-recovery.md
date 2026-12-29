---
title: "Quiz: High availability, reliability, resilience, and DR"
description: "Twelve self-assessment questions across three levels for reliability and disaster recovery, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Reliability and disaster recovery"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). A month has 30 days here,
which is 43,200 minutes. All other numbers are assumptions.

**Questions:** 12 (4 per level)

## Level 1: Understand

**1.** One server works 99% of the time. “So two are at 99.99%,” says a colleague. Which two conditions must
be true for that? Name an ordinary event that brings both down.

<details>
<summary>Answer</summary>

The colleague multiplies 1% by 1%. That is allowed only if the two fail independently of each other, and if
one alone can carry the whole load.

A faulty setting reaches both within a minute. So does an expired certificate, a full database behind them, or
a new version with a mistake. And if each is 60% busy, the one that remains would have to do 120%. So
calculate the load after a failure, and change the servers one after the other, with a pause to look. A third
copy with the same faulty setting would bring nothing.

([High availability in numbers](../../learn/reliability-and-operations/high-availability.mdx))

</details>

**2.** A standby database is 3 seconds behind. At the peak, 40 orders are saved per second. How many are
missing after a switch? What do you gain, and what do you pay, if the main server waits for the standby?

<details>
<summary>Answer</summary>

Up to 120 orders that customers believe to be saved. If the main server waits, everything that was confirmed
is also on the standby.

The price is time for each write, which is small between zones and large between distant regions. And if the
standby is gone, writing either stops or goes on without protection. You have to choose that beforehand. Even
with waiting, one case stays open: whoever got no answer does not know whether the order counts, so it must be
possible to send it twice without harm.

([Failover](../../learn/reliability-and-operations/failover.mdx))

</details>

**3.** A plan says: if a zone fails, start new servers in the other two. What does this plan secretly depend
on? What is the alternative, and how many servers does it need if 18 are necessary at the peak?

<details>
<summary>Answer</summary>

On the part of the cloud that makes changes. It has to find free machines, at a moment when all other
customers of the zone want some too. Images, passwords and settings must also be within reach.

The alternative is static stability: the spare servers are already running. With three zones, the remaining
two must have 18, so 9 in each and 27 in total, 50% more. With two zones it would be 36. Autoscaling stays
useful for the daily rise and fall, and for filling the gap afterwards. It is not what saves you in the first
few minutes.

([Static stability](../../learn/reliability-and-operations/failure-containment.mdx))

</details>

**4.** Two sites each have a copy of the database. The line between them breaks. Site B hears nothing from A
and takes over. What can happen? Why is a second line between them not a full answer?

<details>
<summary>Answer</summary>

A may still be running, with users who can reach it. Then both accept changes, and afterwards nobody can put
the two histories together cleanly. This is called split brain, and it is worse than a few minutes without
service.

B cannot tell a dead partner from a broken line. A second line makes that case rarer, but it does not solve
the question. You need a third voter in a third place, so that only the side with the majority goes on. In
addition, the old server must be locked out before the new one begins. Without a third place, a person has to
decide.

([Failover](../../learn/reliability-and-operations/failover.mdx))

</details>

## Level 2: Apply

**5.** To buy something, a visitor needs the load balancer (99.99%), the shop (99.95%), the database (99.9%)
and a sign-in service (99.9%). How many minutes a month will this fail? The target is 99.9%. What do you
change first?

<details>
<summary>Answer</summary>

Add up the minutes: 4.3 + 21.6 + 43.2 + 43.2 = about 112. The target allows 43. The multiplication gives the
same, about 99.74%. The chain is always worse than its weakest part.

Making the shop itself better would save 21 minutes at most. First ask who really has to be there. If the shop
checks the signature of a token by itself, people who are signed in can go on buying without the sign-in
service. For most purchases, that takes its 43 minutes out. Then the database is left as the largest part: a
standby that takes over by itself, or a cache for pages that only show something.

([High availability in numbers](../../learn/reliability-and-operations/high-availability.mdx))

</details>

**6.** Three servers are each available 99% of the time and fail independently. How available is the group if
two are enough for the load? And if traffic grows and all three are needed?

<details>
<summary>Answer</summary>

If two are enough: all three run with 0.99³ = 97.03%, and exactly one is missing with 3 × 0.99² × 0.01 =
2.94%. Together 99.97%, or 13 minutes a month.

If all three are needed, only the first number counts: 97.03%, or more than 21 hours. The number of servers is
the same, and nobody has changed anything. The traffic has eaten the reserve. That is why you need an alarm
that says “one server fewer, and the rest would be too full”. A chart of today's load alone does not show
this.

([High availability in numbers](../../learn/reliability-and-operations/high-availability.mdx))

</details>

**7.** A recovery plan has these steps: notice 4 minutes, decide 20, start servers 12, promote the database 6,
move the traffic 5, test 6. Servers and database can be done at the same time. Is a target of 45 minutes met?
Where do you save time?

<details>
<summary>Answer</summary>

One after the other, it takes 53 minutes. With two steps side by side, only the longer one counts: 4 + 20 + 12
+ 5 + 6 = 47. Two minutes too many, and without any reserve.

A faster database would bring nothing, because it is not on the longest path. The decision is the largest
part. So write down beforehand who decides, who stands in for that person, and by which signs. With 8 minutes
instead of 20, the plan takes 35. The servers come next, if a few are always running in the second region.
Then try it with a clock. The numbers in a plan are hopes until somebody has measured them.

([Disaster recovery](../../learn/reliability-and-operations/disaster-recovery.mdx))

</details>

**8.** A database has 300 GB, and 15 GB change each day. You keep 14 days. Compare a full copy every day with
one full copy a week and only the changes on the other days. What do you pay for the smaller number?

<details>
<summary>Answer</summary>

Every day in full: 14 × 300 = 4,200 GB. With two full copies and twelve daily changes: 600 + 180 = 780 GB,
less than a fifth.

You pay at the restore. On the sixth day after a full copy, you need it and six further pieces in the right
order. If one is damaged, everything after it is lost. A middle way saves all changes since the last full
copy, so two pieces are enough. Copying 300 GB back at 150 MB per second takes 33 minutes, plus the changes.
Test this automatically every day, with an alarm that rings when no success was reported.

([Backups that can be restored](../../learn/reliability-and-operations/backups.mdx))

</details>

## Level 3: Architect

**9.** “Let us run the shop in two regions, and both sell. Then we are safe.” The shop has one region with
three zones and has never tried a restore. What do you answer?

<details>
<summary>Answer</summary>

Safe from what? Two active regions help against the loss of a region. A deleted table or a faulty release
would reach both.

I would ask the business for two numbers: how long may the shop be closed, and how many orders may be lost? If
the answer is four hours, a copy of the data in the second region and tested instructions may be enough. A
warm standby is the next step. Selling in both places means that two people can buy the last item, so
conflicts must be solved, and everything is paid for twice. The first action costs little: restore a backup
this month, and measure the time.

([Disaster recovery](../../learn/reliability-and-operations/disaster-recovery.mdx) and [Backups that can be restored](../../learn/reliability-and-operations/backups.mdx))

</details>

**10.** A team wants to test what happens when the payment company fails, in the real system. Its plan: “We
block the address and see.” What must be added before you agree? Which kind of failure should it try as well?

<details>
<summary>Answer</summary>

Five things. What is normal, in numbers, such as orders per minute? What do you expect: “payments wait in a
line, and the rest of the shop works”? What is the smallest test: 1% of the visitors, at a quiet hour, with
the team present? At which value do you stop, and does it stop by itself? Where will the result be written
down?

A blocked address fails at once, which is the friendly case. Let the company answer after 20 seconds instead.
That fills up connections and workers, and it is more frequent. First try it outside the real system. If you
already know that it will break, repair it before you test.

([Chaos experiments and game days](../../learn/reliability-and-operations/reliability-engineering.mdx))

</details>

**11.** A service that distributes settings had a bug and delivered an empty list of customers. All 200
servers took it over, and nobody could sign in. “We need a second settings service,” says the manager. What do
you suggest?

<details>
<summary>Answer</summary>

A second one would have delivered the same empty list. The service was not down. It was wrong.

Each server should check what it receives: complete, readable, and not suddenly much smaller than before. If
in doubt, it keeps the last good copy and raises an alarm. That copy belongs on the disk, so that a server can
also start while the service is away. New settings should go to a few servers first. There is one exception to
think about: if somebody was locked out on purpose, the old list lets them in for longer. So give old copies
an age limit.

([Static stability](../../learn/reliability-and-operations/failure-containment.mdx))

</details>

**12.** For two hours, no messages could be processed. 200 arrive per second, and the system can handle 260.
How long does it take to catch up? The team wants to start everything at once. What do you say?

<details>
<summary>Answer</summary>

200 × 7,200 = 1.44 million are waiting. New ones keep coming, so only 60 per second are left for the old ones:
24,000 seconds, almost 7 hours. Whoever says “it is running again” should also say this number.

Add workers, if the database behind them can take it. Handle new and urgent messages first, and throw away
what no longer helps anybody. Then the order: network and names, sign-in, databases, services, and last the
workers. After each step, wait until a check is good. Let in a small part of the traffic first. Caches are
empty and all clients connect again, so a start at full speed can bring the second outage.

([Static stability](../../learn/reliability-and-operations/failure-containment.mdx) and [Load shedding and backpressure](../../learn/system-design/load-shedding-and-backpressure.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: go on with this one: [Exercise: multi-region disaster recovery for a retail platform](../design-exercises/multi-region-disaster-recovery.md).
- 6 to 9: go back to the lessons under your wrong answers. Then write the recovery plan of a system that you
  know, and put a time beside each step.
- Under 6: start with [High availability in numbers](../../learn/reliability-and-operations/high-availability.mdx) and [Backups that can be restored](../../learn/reliability-and-operations/backups.mdx). [Lab 03: Simulate a queue with multiple consumers, retries, and a dead-letter queue](../labs/lab-03-queue-retries-and-dead-letter.md) shows how a
  queue turns a failure into a delay.
