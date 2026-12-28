---
title: "Quiz: Architecture thinking, requirements, and design fundamentals"
description: "Fifteen self-assessment questions across three levels for the architecture fundamentals domain, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Architecture fundamentals"
level: mixed
minutes: 30-40
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). Several questions follow a team that
builds a booking system for sports halls. The team is invented, and so are all numbers.

**Questions:** 15 (5 per level)

## Level 1 — Understand

**1.** “The booking page must be reliable,” says the manager of the sports halls. Which different things can
this mean? Why can you not build anything from this sentence?

<details>
<summary>Answer</summary>

It can mean that the page is there when somebody needs it, that no confirmed booking is ever lost, that no
hall is given away twice, or that a change is visible at once. Each has its own measure and its own
technology. Spare servers help the first and do nothing for the second.

Ask what would go wrong: “What if the page is down for an hour on Sunday evening? What if one booking
disappears?” Then write numbers, such as “99.5% of the bookings of a month succeed within 5 seconds”. “Always”
is no number. Offer two targets with two prices instead.

([Requirements](../../learn/architecture-practice/requirements.mdx) and [Quality attributes and trade-offs](../../learn/architecture-practice/quality-attributes-and-trade-offs.mdx))

</details>

**2.** Sort these four sentences: “Clubs can cancel a booking.” “95 of 100 pages appear within a second.”
“Everyone signs in with the city's account.” “Half of the empty hours shall be used.” Which kind shapes the
architecture most?

<details>
<summary>Answer</summary>

The first is a function, the second a quality, the third a constraint, the fourth the goal of the whole
project.

Qualities shape the design most, with the constraints. Cancelling a booking can be done by a small program or
by a large system in several places; the list of functions looks the same for both. If nobody asks “how
well?”, you learn the answer from the first failure or from the first bill. The goal is needed for something
else: it tells you which functions can be left out.

([Requirements](../../learn/architecture-practice/requirements.mdx))

</details>

**3.** Put these in order and explain them: “99.2% succeeded.” “At least 99.5% shall succeed.” “0.5% may
fail.” “Below 99%, the city gets money back.” What has happened this month?

<details>
<summary>Answer</summary>

The first is the measurement (service level indicator), the second the team's own target (objective), the
third the error budget that follows from it, the fourth the contract (agreement).

This month, the target was missed and the contract was kept. That is how it should work: the distance between
the two numbers warns the team before it costs money. So the team repairs before it builds new features. If
target and contract had the same number, the first warning would be the bill. And without a measurement, the
customer would be the one to tell you.

([Service levels and recovery objectives](../../learn/architecture-practice/service-levels-and-recovery-objectives.mdx))

</details>

**4.** You have five minutes with the head of the sports department, and later an hour with a new developer.
Which C4 diagram do you show to whom? Is a database that the cloud provider runs a container?

<details>
<summary>Answer</summary>

The head sees the context: one box for your system, with the people and other systems around it. She can say
at once that the caretakers are missing. The developer sees the containers: the programs and data stores
inside and how they talk.

Yes, the database is a container, if your data is in it. In C4, the word means something that must be running,
and has nothing to do with Docker. A program library is none, since it never runs alone. The tempting way is
one picture for both people. Then it is too much for the one and too vague for the other.

([Draw a system with the C4 model](../../learn/architecture-practice/c4-model.mdx))

</details>

**5.** “We are not allowed to store data outside the country.” “Clubs will enter their members themselves.”
One is a constraint, the other an assumption. Which is which? What do you write down about each?

<details>
<summary>Answer</summary>

The first is a constraint: it removes designs before you compare them. Write down who says so. Perhaps it is a
law, perhaps only a habit whose reason is gone, and then you can go and ask.

The second is an assumption. The small word “will” hides that nobody has checked it. Write down what happens
if it is false, how you find out and by when. Test first the one that would do the most damage. Treating an
assumption as a fact is comfortable until week 15, when a two-day problem has become a crisis.

([Constraints, risks and scope](../../learn/architecture-practice/constraints-risks-and-scope.mdx))

</details>

## Level 2 — Apply

**6.** 800,000 bookings a month, and 99.9% shall succeed. On Sunday at 18:00, bookings fail for ten minutes,
120 a minute. How much of the error budget is gone? Why is “ten minutes of downtime” not enough to answer
this?

<details>
<summary>Answer</summary>

0.1% of 800,000 are 800 bookings that may fail. 10 × 120 = 1,200 failed, so 150% of the budget is gone after
ten minutes.

By the clock, ten of 43.2 allowed minutes would be only 23%. But at three in the morning, the same ten minutes
might have hit 20 bookings. Count what the users wanted to do, not minutes. The consequence should be agreed
before it happens: for the rest of the period, repairs come first. If the team decides that only on Sunday
evening, it will be a quarrel.

([Service levels and recovery objectives](../../learn/architecture-practice/service-levels-and-recovery-objectives.mdx) and [Working with an error budget](../../learn/architecture-practice/error-budgets.mdx))

</details>

**7.** Each night at 2:00, a backup is made. At 14:00 somebody deletes the table with the bookings by mistake.
The restore takes 5 hours. What are the lost data and the downtime? An RPO of 15 minutes and an RTO of 2 hours
were promised. Would a second copy of the database have helped?

<details>
<summary>Answer</summary>

12 hours of bookings are lost, and the system is back at 19:00. Both promises are broken: the RPO is about the
data, the RTO about the time.

The second copy would not have helped. It repeats the deletion within a second. It helps if a machine breaks.
Against mistakes, you need backups, and for 15 minutes also a list of all changes that is saved every few
minutes in another place. For two hours, the restore must be prepared and practiced with a clock. A promise
that nobody has tried is a guess.

([Service levels and recovery objectives](../../learn/architecture-practice/service-levels-and-recovery-objectives.mdx))

</details>

**8.** A shop gets 3,000 calls about parcels for 200,000 orders a week. The target is “at most 2,000 calls”.
After half a year, there are 250,000 orders and 2,500 calls. Was the project a failure? How should the target
have been written?

<details>
<summary>Answer</summary>

It was 1.5 calls for every 100 orders, and now it is 1.0. That is a third less, exactly what was intended. The
target of 2,000 is missed only because the shop has grown.

Write it for each order: “from 1.5 to 1.0 calls for every 100 orders, six months after the launch, reported by
the head of support”. Measure today's value before you change anything. Add an early sign, such as how many
customers open the page. But do not make this sign the goal. A page that everybody opens while the phone goes
on ringing has not solved anything.

([Stakeholders and success metrics](../../learn/architecture-practice/stakeholders-and-success-metrics.mdx))

</details>

**9.** 800 prices are read 1,600 times a second in total. A cache keeps each for 4, 40 or 400 seconds. How
many reads reach the database at most in each case? Which time do you suggest?

<details>
<summary>Answer</summary>

After the time is over, each price is read once again: 800 ÷ 4 = 200, 800 ÷ 40 = 20 and 800 ÷ 400 = 2 a
second. The first step saves 87.5% of the work, the second 98.8%, the third 99.9%.

From 40 to 400 seconds you save 18 reads a second, and a wrong price may be shown for more than six minutes.
So take 4 or 40, depending on how much the database can carry, and let the checkout read the true price. The
first bit of a trade is usually cheap and the last bit expensive. That is why “how much?” is a better question
than “fast or fresh?”.

([Quality attributes and trade-offs](../../learn/architecture-practice/quality-attributes-and-trade-offs.mdx))

</details>

**10.** Last year, a team wrote a decision record: “We use a queue.” Now it wants to replace it by something
else. May it change the record? Three parts are usually missing in such records. Which ones?

<details>
<summary>Answer</summary>

No. It writes a new one, says there which one it replaces, and marks the old one as replaced. Otherwise nobody
can see any more why the queue was right last year.

Often missing are the options that lost, with an honest reason; the disadvantages of the choice; and the
sentence that says when to think again. Without the first, someone will propose the same alternative every six
months. A record does not forbid a change. It makes the change safe, because you can check whether the old
reason still holds.

([Record and review decisions](../../learn/architecture-practice/decisions-and-governance.mdx))

</details>

## Level 3 — Architect

**11.** Build: two people for four months at 10,000 a month each, then 4,000 a month. Buy: 10,000 for the
start, 120 a month for each hall, and 1,000 a month of own work. Compare both over three years for 40 halls
and for 60. What else decides?

<details>
<summary>Answer</summary>

Building: 80,000 + 36 × 4,000 = 224,000. Buying for 40 halls: 10,000 + 172,800 + 36,000 = 218,800. For 60
halls: 10,000 + 259,200 + 36,000 = 305,200. So the number of halls decides, and you should ask how sure it is.
Calculate also what happens if building takes half as long again.

Then ask whether this system makes you different from others. If not, there is much to be said for buying,
even if it costs a little more. Look at the way out before you sign: which data do you get back, and in which
form? What you have already spent does not count.

([Comparing costs, build or buy, and vendors](../../learn/architecture-practice/comparing-costs-and-vendors.mdx))

</details>

**12.** One machine can stop all sales. It did so twice last year, for three hours each time, with a loss of
15,000 an hour. The repair costs 70,000 once and 1,500 a month, and would probably prevent one failure a year.
How do you present this to the directors?

<details>
<summary>Answer</summary>

Start with the decision and not with the database: “We suggest spending 124,000 over three years, so that one
broken machine no longer stops all sales.” It prevents 3 × 45,000 = 135,000 of losses. That is 11,000 more
than it costs.

Then say which number you trust least. If half of the customers come back later and buy anyway, only 67,500 is
prevented, and the repair does not pay for itself. The directors must hear that from you. Promising that all
failures will end would look better and be wrong. There may be other reasons, such as a contract. Then name
them as reasons.

([Presenting architecture to people who decide](../../learn/architecture-practice/presenting-architecture.mdx))

</details>

**13.** A new system shall replace an Excel list that is sent around every morning. The developers have drawn
the new system. Which picture is missing? What must be in the plan for the list?

<details>
<summary>Answer</summary>

The picture of today. Follow the list and ask each person who gets it: “Who has it from you?” Usually somebody
turns up whom nobody knew, such as the cleaning company.

Then go through every arrow: new, changed, retired or unchanged. The list is “retired”, and this line is often
forgotten. It needs a person and a date. Its readers must move, and you should check who still opens it; leave
it out for one day and see who calls. While both exist, write down which one is right if they differ.
Otherwise two truths live side by side for years.

([From the current system to the target](../../learn/architecture-practice/current-and-target-architecture.mdx))

</details>

**14.** Prices are kept in two places, because there was no time. Each month, this costs two days. The clean
solution takes 15 days. Do you build it? What if the system will be replaced in five months? How do you make
sure that no third place appears?

<details>
<summary>Answer</summary>

The repair pays for itself after 15 ÷ 2 = 7.5 months. If the system stays for years, do it now. If it is
replaced in five months, you pay 10 days for waiting and 15 for the repair, so leave it.

Ugly code alone is no reason; what counts is what it costs you each month. Write down the shortcut with its
reason, its price and an event at which it is due, such as “when a third place is needed”. “Later” never
comes. And let a test in the build look for the third place. Its message should name the decision, not only
say that a rule was broken.

([Keep decisions true over the years](../../learn/architecture-practice/fitness-functions-and-technical-debt.mdx))

</details>

**15.** A company with 40 developers wants no more surprises in its architecture. A manager suggests a
committee that approves every design. What do you suggest instead? How do you notice that it does not work?

<details>
<summary>Answer</summary>

Sort decisions by the damage that a mistake could do. If something is easy to undo and affects one team, the
team decides alone. If it is expensive to undo or affects others, the team writes one page, asks all who are
affected and those who know the subject, and then decides itself. Only a few questions, such as those of the
law, need an approval.

Add about ten principles that really exclude something, and automatic checks for the most important ones. A
bad sign is waiting: if a decision waits longer than it takes to think it through, people go around the
process. Then the records describe decisions that were made somewhere else.

([Record and review decisions](../../learn/architecture-practice/decisions-and-governance.mdx) and [Keep decisions true over the years](../../learn/architecture-practice/fitness-functions-and-technical-debt.mdx))

</details>

## Scoring yourself

- 12 to 15 explained without opening the answers: go on with the [quiz on the design
  method](./design-method.md), or write a decision record for something that you decided last month.
- 8 to 11: read the lessons behind the answers you missed. They are short.
- Under 8: start with [What does a solutions architect do?](../../learn/architecture-practice/the-solutions-architect-role.mdx), then
  [Requirements](../../learn/architecture-practice/requirements.mdx). Do the tasks at the end of the lessons
  in writing.
