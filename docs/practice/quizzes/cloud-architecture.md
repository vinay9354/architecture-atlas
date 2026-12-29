---
title: "Quiz: Cloud and infrastructure architecture"
description: "Twelve self-assessment questions across three levels for cloud and infrastructure architecture, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Cloud architecture"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). The companies are invented, and all
prices and loads are assumptions. The questions work for every large provider.

**Questions:** 12 (4 per level)

## Level 1: Understand

**1.** A company moves its database from a rented machine to a managed service. Which jobs does it hand over?
Which three does it keep, whatever it rents?

<details>
<summary>Answer</summary>

The provider now looks after the hardware, the operating system and the updates of the database software. The
company keeps its data, its accounts with their rights, and its settings.

Most accidents happen with these three: a list that everybody can read, a password that never ends, backups
that are kept for only one day. “Managed” sounds as if somebody else were careful for you. So write down for
each service who updates, who backs up and who checks the access. An empty field in this list is a gap.

([Who does what in the cloud](../../learn/cloud-and-platforms/cloud-service-models.mdx))

</details>

**2.** “If we use this queue, we are locked in.” What is wrong with a simple yes or no here? How do you
calculate whether the queue is a good idea?

<details>
<summary>Answer</summary>

You can almost always leave. The question is what it costs in time, money and risk, and you pay only if you
really go.

Compare the two sides. A queue that saves 15 days of work a year and could be replaced in 25 days has earned
its exit after less than two years. Keep the calls to it in one place in the code, and the exit gets cheaper.
Harder to move are the rules about rights, large amounts of data, and what your people have learned. If you
avoid everything special from the first day, you pay the price of moving without ever moving.

([Who does what in the cloud](../../learn/cloud-and-platforms/cloud-service-models.mdx))

</details>

**3.** A shop has two servers in the same region, and still both were gone when one building lost its power.
How can that be? Which question should you ask about every service?

<details>
<summary>Answer</summary>

Both stood in the same zone. A region has several of these separate places, but the provider does not spread
your machines by itself. You have to say it.

Ask: “What falls down together with a zone?” A virtual machine and its disk do. Many managed services go on in
the other zones, though for a database you often have to switch this on. And ask the question once more for
the region, since hardly anything is copied there without your order. The number of servers alone says little
about safety.

([The building blocks of a cloud](../../learn/cloud-and-platforms/cloud-building-blocks.mdx))

</details>

**4.** A company has nightly backups, in the same cloud account as its shop. Why is this not enough? What
should it change first?

<details>
<summary>Answer</summary>

Whoever gets an administrator's login can delete the shop and the backups in one evening. An employee's
mistake can do the same. Rights inside an account help only as long as each one is correct.

Between two accounts, nothing is allowed until somebody allows it. So send copies into a second account that
has other administrators and allows no early deletion. Then do the same with the logs. It takes a few days and
needs no large project. If the same three people have the highest rights in both accounts, you have two
accounts and one border, and little is won.

([One cloud account is not enough](../../learn/cloud-and-platforms/multi-account-strategy.mdx))

</details>

## Level 2: Apply

**5.** A ticket shop needs two servers most of the time, and six during the 60 busiest hours of a month (730
hours). How much do you save by growing and shrinking? Why might the bill stay the same anyway?

<details>
<summary>Answer</summary>

Always six: 6 × 730 = 4,380 server hours. Growing: 2 × 730 + 4 × 60 = 1,700, so about 39% of that.

But look at what is on the bill. If the shop runs in containers on six machines that are always on, the number
of containers falls at night and the number of machines does not. You pay for machines. The same holds for a
database that is billed by its size. So first ask what exactly is counted, and then let that thing shrink. “We
scale automatically” is not yet a saving.

([Who does what in the cloud](../../learn/cloud-and-platforms/cloud-service-models.mdx) and [Autoscaling, and why it is always late](../../learn/cloud-and-platforms/autoscaling.mdx))

</details>

**6.** A service gets 300 requests a second at the peak. Each needs 8 ms of processor time and takes 200 ms in
all. The processors should be at most 60% busy, and one of three zones may fail. How many vCPUs do you need?

<details>
<summary>Answer</summary>

Working: 300 × 0.008 = 2.4 vCPUs. With room for waves: 2.4 ÷ 0.6 = 4.0. Two zones must be able to carry that
alone, so 2.0 in each zone and 6.0 in total.

If you calculate with 200 ms, you get 60 vCPUs, which is the most frequent error. During most of that time,
the program waits and the processor does something else. For the memory, though, the 200 ms count, because 300
× 0.2 = 60 requests are open at once. Two copies of 1 vCPU in each zone would be a good start. Then switch off
a zone on purpose and look.

([How many machines, and how large?](../../learn/cloud-and-platforms/sizing-machines.mdx))

</details>

**7.** Normally, three servers with 8 vCPUs each are running, and nine on the day of the sale. The provider
allows 100 vCPUs. Is that enough? When would you notice that it is not?

<details>
<summary>Answer</summary>

Normal are 24, on the day of the sale 72. That looks fine. But if you release a correction on that day and old
and new servers run side by side for a while, you need 144. Then some of the new ones do not start, in the
worst hour of the year.

Calculate with the largest moment, including the release and the loss of a zone. Ask for more in time, because
someone has to approve it. Look up the limit in your own account, not in a blog. A second way out is to
replace the servers in small groups. Then the release takes longer and needs less room.

([The building blocks of a cloud](../../learn/cloud-and-platforms/cloud-building-blocks.mdx))

</details>

**8.** A function handles uploads, 0.5 seconds each. Usually 20 arrive per second, but for ten minutes it is
300. The database accepts 100 connections. What happens without a limit? What happens with a limit of 40 and a
queue?

<details>
<summary>Answer</summary>

Without a limit, 300 × 0.5 = 150 run at once, and each wants a connection. The database refuses some, also
those of the shop.

With 40, the function manages 40 ÷ 0.5 = 80 a second. After ten minutes, 180,000 have arrived and 48,000 are
done. The other 132,000 shrink by 80 − 20 = 60 a second, so it takes 2,200 seconds, about 37 minutes. Is that
acceptable? For pictures, probably. For a payment, no; then you need fewer connections for each upload or
another store. The function itself was never the problem. It grows as asked.

([Virtual machine, container or function?](../../learn/cloud-and-platforms/compute-options.mdx))

</details>

## Level 3: Architect

**9.** You change one property of a database in the code. The plan says: “1 to add, 0 to change, 1 to
destroy”. A colleague has already clicked on “approve”, because the tests are green. What do you do? What
protects you next time?

<details>
<summary>Answer</summary>

Stop. The tool wants to delete the database and create an empty one, because this property cannot be changed
on a living object, or because the name in the code is new and it no longer recognizes the old one. Tests of
the code do not see that.

If only the name changed, tell the tool so. If the property really forces a new database, plan a move with
copied data. For the future: a rule in the pipeline that stops every deletion of data, protection against
deletion in the cloud itself, and a backup that was restored once. A protection that stands only in the code
disappears together with the code.

([Infrastructure as code](../../learn/cloud-and-platforms/infrastructure-as-code.mdx))

</details>

**10.** A platform runs 5 machines at night and 14 at the peak. The finance team wants to take the 9
additional ones as cheap machines that the provider may take back. What do you answer?

<details>
<summary>Answer</summary>

Ask first what they do. For calculations that can be repeated, yes: small jobs, saved progress, and normal
machines at a fixed hour if none are available.

For the shop, the number that you need at least must stand on normal machines. If at the peak all nine
disappear, 5 of 14 are left, or 36%. That is most likely when many customers want machines at once, perhaps on
your own busiest day. The warning is two minutes at best, and with some providers only seconds. So make a part
cheap, with several machine sizes and zones, and test the loss. “It has never happened so far” describes the
past week.

([Virtual machine, container or function?](../../learn/cloud-and-platforms/compute-options.mdx))

</details>

**11.** A new team of three wants to put its first service into the production account of another team, “just
for the start, it is faster”. What do you say?

<details>
<summary>Answer</summary>

It is faster this week. After that, both share the rights, the limits and the bill. A load test by one uses up
what the other needs, and a wrong permission opens both systems. Moving out later is a project of its own.

But the request also shows something: a new account takes too long here. If it came ready within a day, with
login, network, logs and budget alarm, nobody would ask. So give the team its own accounts for test and
production, and repair the way there. The opposite error is an account for each small service. Then the
connections between them become the main work.

([One cloud account is not enough](../../learn/cloud-and-platforms/multi-account-strategy.mdx) and [Landing zones: a new account that is safe from the first day](../../learn/cloud-and-platforms/landing-zones.mdx))

</details>

**12.** After an outage of three hours, the board wants every important system to run at two cloud providers.
Today it runs in one region of one provider. What do you suggest?

<details>
<summary>Answer</summary>

First name what is meant. If each system is at one of two providers, there are more failures than before. Only
the doubled kind helps, and it needs all data in both places, a second foundation, people who know both, and
regular switching. Otherwise nobody knows if it works.

Most of the protection is cheaper: first several zones, then a second region of the same provider, with a
tested switch. Against the rest, a plan for leaving helps: where to, in which format, how long, tried once a
year. If the contract or a supervisor demands two providers for one service, do it for this one. The three
hours should also be compared with their real cost.

([Do you need a second cloud provider?](../../learn/enterprise-and-industry/second-cloud-provider.mdx) and [Disaster recovery](../../learn/reliability-and-operations/disaster-recovery.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: go on to the [quiz on containers and
  Kubernetes](./containers-and-kubernetes.md), or design the [Exercise: design a multi-account landing zone](../design-exercises/multi-account-landing-zone.md).
- 6 to 9: read the lessons behind the answers you missed. Then do [Lab 15: Create an infrastructure module and run static checks](../labs/lab-15-infrastructure-module-and-static-checks.md), which needs no cloud account.
- Under 6: begin with [The building blocks of a cloud](../../learn/cloud-and-platforms/cloud-building-blocks.mdx) and [Who does what in the cloud](../../learn/cloud-and-platforms/cloud-service-models.mdx). Then calculate questions 5 to 8 again with
  your own numbers.
