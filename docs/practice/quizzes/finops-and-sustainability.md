---
title: "Quiz: FinOps, cost architecture, and sustainability"
description: "Twelve self-assessment questions across three levels for FinOps and sustainability, with hidden answers and links back to the pages."
sidebar_label: "Quiz: FinOps and sustainability"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). All prices are invented. They are
given in cost units (CU) or euros, and everything you need for a calculation is in the question.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** A team makes its containers smaller, and at night only half of them run. The bill for the servers does
not change. Why? What is missing?

<details>
<summary>Answer</summary>

You pay for the size of a server and the hours it exists, not for the work it does. A server at 10% costs as
much as one at 90%. Smaller and fewer containers leave more empty space on the same servers. Money is saved
only when a server disappears.

So capacity must follow demand all the way down to the servers. Asking for a discount next would be the wrong
order: then you promise to pay for the empty space for years.

([What drives a cloud bill](../../learn/reliability-and-operations/cloud-cost.mdx))

</details>

**2.** How does each cost of a cloud bill get an owner? Why are separate accounts more reliable than labels,
and what do you do with systems that everybody shares?

<details>
<summary>Answer</summary>

If each team has its own account, most of the bill is already sorted and nobody can forget to do it. Labels do
the finer work, but people forget and misspell them. Let the delivery pipeline refuse resources without the
required ones.

Shared systems need a rule that was agreed before the bill arrives, based on something a team can measure and
change. For a cluster, that is the processor time a team reserved. Measured use sounds fairer, but then a team
can reserve half of the cluster, use nothing and pay nothing.

([Who spends what, and is it worth it?](../../learn/reliability-and-operations/unit-cost-and-allocation.mdx))

</details>

**3.** Software causes emissions in two ways. Which are they? Which of the three levers (less electricity,
less hardware, cleaner electricity) works on which?

<details>
<summary>Answer</summary>

Operation: servers, disks, networks and cooling use electricity, and its carbon intensity depends on the power
stations. Manufacture: a server caused emissions before it calculated anything, and you carry a part according
to how much of it you reserve and for how long.

Less electricity and cleaner electricity work on operation. Less hardware works on manufacture, and usually on
electricity too, because an idle server still needs a good part of it. Counting only electricity is the common
mistake: reserved hardware counts even if it is idle.

([Energy and carbon in design](../../learn/reliability-and-operations/sustainable-architecture.mdx))

</details>

**4.** The Software Carbon Intensity is a score for one unit of work, not a total. What is the advantage? Why
does the score stay the same if the company buys certificates for green electricity?

<details>
<summary>Answer</summary>

The total grows with success. A shop with twice as many orders would look worse, even if each order caused
less. The score for one order, video or user shows whether the system itself improves.

Certificates do not count, because the system uses exactly as much electricity as before. Only a change to the
system lowers the score: less electricity, less hardware, or cleaner hours and places. Leaving out the
network, the backups or the standby copy also makes the score look better, and is not allowed.

([Energy and carbon in design](../../learn/reliability-and-operations/sustainable-architecture.mdx))

</details>

## Level 2 — Apply

**5.** A server costs 4 CU an hour, or 2.4 CU with a commitment for one year. A new job will run 16 hours a
day on 30 days a month. A month has 730 hours. Do you commit? What could make this decision wrong?

<details>
<summary>Answer</summary>

The break-even point is 2.4 ÷ 4 = 60% of all hours. The job runs 16 × 30 = 480 of 730 hours, or 66%. So
commit: 730 × 2.4 = 1,752 CU instead of 480 × 4 = 1,920 CU.

The commitment lasts a year, and this month is only one of twelve. If the job is made faster after six months
or is no longer needed, the share falls below 60% and you pay for nothing. So ask the engineers whether it
will still run in ten months. The table of the bill cannot know that.

([What drives a cloud bill](../../learn/reliability-and-operations/cloud-cost.mdx))

</details>

**6.** A shared cluster costs 14,496 CU a month. All teams together reserve 12,800 processor hours. A new team
reserves two processors for the whole month of 730 hours. What do you show it as its cost? Why is this more
than the bare price of 1 CU an hour?

<details>
<summary>Answer</summary>

One reserved hour costs 14,496 ÷ 12,800 = 1.13 CU. The team reserves 2 × 730 = 1,460 hours, so its part is
about 1,650 CU.

The price of an hour includes the empty space and the programs of the cluster itself. Somebody has to pay for
them. If they are spread silently over all teams, nobody makes the cluster smaller, so show the empty space as
a line of its own. Give the team something it can act on as well, such as “you reserve four times what you
use”.

([Who spends what, and is it worth it?](../../learn/reliability-and-operations/unit-cost-and-allocation.mdx))

</details>

**7.** A nightly job uses 0.5 kWh and carries 40 g for the manufacture of the server. It handles 50,000
orders. At night the electricity has 300 g per kWh, at noon 120 g. Calculate the score for 1,000 orders for
both times. Then compare: the job stays at night but reads only what has changed, and needs half the time.

<details>
<summary>Answer</summary>

Night: (0.5 × 300 + 40) ÷ 50 = 3.8 g. Noon: (0.5 × 120 + 40) ÷ 50 = 2.0 g. Half the work at night: (75 + 20) ÷
50 = 1.9 g.

Moving the job changes only the electricity. The share of manufacture stays, because the server is blocked for
the same time. Half the work halves both, and the bill too. So first do less, then look for a better hour.
Also look at the size: the whole job causes less than 200 g a night, so do not spend a week on it.

([Energy and carbon in design](../../learn/reliability-and-operations/sustainable-architecture.mdx))

</details>

**8.** Four test servers cost 4 CU an hour each and run all month (730 hours). They are needed 12 hours a day,
Monday to Friday. How much do you save if they are switched off for the rest? Is that better than a commitment
for them?

<details>
<summary>Answer</summary>

They cost 4 × 4 × 730 = 11,680 CU. They are needed for 60 of the 168 hours in a week, so 108 hours, or 64%,
can go. That saves about 7,500 CU a month, and electricity and hardware as well.

A commitment at 60% of the price would save only 40%, and you would pay for nights and weekends all year. 60
of 168 hours is a use of 36%, far below the break-even point. First switch off what nobody uses, then choose
the right size, and only then look at the price.

([What drives a cloud bill](../../learn/reliability-and-operations/cloud-cost.mdx) and [Energy and carbon in design](../../learn/reliability-and-operations/sustainable-architecture.mdx))

</details>

## Level 3 — Architect

**9.** A cluster needs six servers in every hour of the month. In about six months a team wants to make its
services smaller, and then five will be enough. A commitment lasts one year and costs 60% of the normal price.
For how many servers do you commit, and how do you go on after that?

<details>
<summary>Answer</summary>

For five. The sixth would be used for only about half of the year, below the break-even point of 60%. The
current month says six, and that is the trap: the term counts, not today.

If the type of server may change too, promise an amount of money per hour and not a certain type. Buy the rest
at the normal price, and use spare capacity for work that can be interrupted. Later add more in steps, so that
not all contracts end on the same day. If the plan to make the services smaller is dropped, commit the sixth.

([What drives a cloud bill](../../learn/reliability-and-operations/cloud-cost.mdx))

</details>

**10.** A company wants to divide the costs of its cluster, its logs and its network among twelve teams, and
to take the money from their budgets at once. What do you suggest?

<details>
<summary>Answer</summary>

Only show the costs for now. New rules contain mistakes, and if money already moves, the teams will argue about the
rules instead of saving. Take the money from their budgets after some quiet months, and only if finance needs it.

Divide by what a team can change: reserved processor time, gigabytes of logs sent, data passed through the
network. Small items get equal parts or are not divided, because measuring would cost more than it is worth.
Watch the part of the bill without an owner, which should shrink. Do not blame the team with the largest bill.
It may carry most of the business.

([Who spends what, and is it worth it?](../../learn/reliability-and-operations/unit-cost-and-allocation.mdx))

</details>

**11.** A chain with 40 shops needs a program for bookings, for three years. Building: 80,000 euros, then
1,000 a month for the cloud and 3,000 for people. Buying: 30,000 to connect it, 120 for each shop a month,
1,000 a month for people, 20,000 to leave at the end. Which is cheaper? How sure are you?

<details>
<summary>Answer</summary>

Building: 80,000 + 36 × 4,000 = 224,000. Buying: 30,000 + 36 × 40 × 120 + 36,000 + 20,000 = 258,800.

Now change the numbers you trust least. If only 20 shops take part, buying costs 172,400 and wins. If building
takes 50% longer, it costs 264,000 and loses. So the real questions are how many shops there will be and
whether you can build on time. Do not count money that is already spent. And ask whether the program makes you
different from others. If not, buying is the better start even at a similar price.

([Comparing costs, build or buy, and vendors](../../learn/architecture-practice/comparing-costs-and-vendors.mdx))

</details>

**12.** The management wants one report each month that shows cost and carbon of the order system together.
Which numbers do you put in? Where do cost and carbon agree, and where do they pull apart?

<details>
<summary>Answer</summary>

Show the totals and the values for one unit, such as 1,000 orders. If the total rises and the unit cost falls,
that is healthy growth. For carbon, use something that reacts at once: processor hours, stored and transferred
gigabytes for 1,000 orders. The provider's own figures come weeks later, so compare with them every few
months.

Both fall when you switch off what is idle, do less work and delete old data. They pull apart with a cleaner
region that is far away. And the empty reserve for the failure of a zone looks like waste in both. Ask which
promise it keeps, and report it as the price of that promise.

([Who spends what, and is it worth it?](../../learn/reliability-and-operations/unit-cost-and-allocation.mdx) and [Energy and carbon in design](../../learn/reliability-and-operations/sustainable-architecture.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: calculate the cost of one unit for a system that you know,
  and take it to your next design review.
- 6 to 9: read the lessons behind the answers you missed. Then calculate the parcel example in [Who spends what, and is it worth it?](../../learn/reliability-and-operations/unit-cost-and-allocation.mdx) again
  without looking.
- Under 6: start with [What drives a cloud bill](../../learn/reliability-and-operations/cloud-cost.mdx).
  Change one price in the example with the committed servers, and find out whether five is still the right
  number.
