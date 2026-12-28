---
title: "Quiz: Software architecture styles and design patterns"
description: "Twelve self-assessment questions across three levels for software architecture styles and patterns, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Software architecture"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). The shops and teams in the questions
are invented, and so are their numbers.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** In a meeting, two people argue: “hexagonal architecture or microservices?” Why is this not a choice?
Which four questions should they answer instead?

<details>
<summary>Answer</summary>

One word is about the code inside a program, the other about how many programs there are. You can have both,
or neither.

The four questions: how is the code arranged inside a program? How many parts are released separately? How do
the parts talk to each other? Where does it run, and who shares it? A complete answer needs one entry for
each. The second is the most expensive to change later, so spend most of the time there. Choosing one famous
style for everything mixes up the four and leaves some of them open without anybody noticing.

([Architecture styles](../../learn/software-and-apis/architecture-styles.mdx))

</details>

**2.** A small feature takes three days of work, but customers wait three weeks for it. The company has a team
for the web pages, one for the server and one for the database. What does this have to do with architecture?
Would faster programmers help?

<details>
<summary>Answer</summary>

The parts of a system follow the teams that build it. Here, each feature crosses all three, and at each
handover it waits until the next team has time. The waiting is most of the three weeks, so faster work saves
hardly anything.

Form teams that own one part of the business, from the page to the data, and change the code to match in small
steps. New names alone do not help. If the “booking team” must still ask the database team for each column,
nothing has changed. Count how many features need a second team. That number should fall.

([Teams and architecture](../../learn/software-and-apis/teams-and-architecture.mdx))

</details>

**3.** A program has three layers: web, rules, database. Why is it hard to test the rules without a database?
What do a port and an adapter change?

<details>
<summary>Answer</summary>

The rules use the database layer, so they know it. Each test then needs a database too.

With a port, the rules themselves say what they need, in their own words: load this parcel, save this parcel.
An adapter connects a technology to it, and in a test a simple dictionary takes its place. While the program
runs, the calls still go from the rules to the database. What has turned around is the knowledge in the code.
A port called `run_query(sql)` gains nothing, because it brings SQL back into the rules. And for a program
with hardly any rules, plain layers are enough.

([Ports and adapters](../../learn/software-and-apis/ports-and-adapters.mdx))

</details>

**4.** A team says: “We do event sourcing, because our services send each other events.” How do you test
whether that is true? How is CQRS related to it?

<details>
<summary>Answer</summary>

Ask whether they could delete the tables with the current state and rebuild all of them from the events. If
not, the table is the truth and the events only report changes. That is more common, and usually better.

CQRS means a second model, made for reading. Event sourcing needs it in practice, because you cannot ask a
list of events for “all accounts below zero”. The other direction does not hold: a normal table can feed a
read model as well. So these are two decisions, and saying yes to one does not mean yes to both.

([CQRS and event sourcing](../../learn/software-and-apis/cqrs-and-event-sourcing.mdx))

</details>

## Level 2 — Apply

**5.** Two options get points from 1 to 5. Releasing alone: A 2, B 5. Little work to operate: A 4, B 2.
Surviving failures: A 3, B 4. Calculate both sums with the weights 40, 40, 20, and then with 20, 60, 20. What
do you tell the management?

<details>
<summary>Answer</summary>

With 40, 40, 20, A gets 80 + 160 + 60 = 300 and B gets 200 + 80 + 80 = 360. With 20, 60, 20, A gets 40 + 240 +
60 = 340 and B gets 100 + 120 + 80 = 300. The winner changes.

So do not say “the table proves B”. Say what the decision depends on: is it worth more operating work if teams
can release alone? That is a question the management can answer. Agree on the weights before you give points.
Otherwise, somebody will move them until the favorite wins.

([Architecture styles](../../learn/software-and-apis/architecture-styles.mdx))

</details>

**6.** An order calls four services one after the other, and each works 99.9% of the time. How many hours a
month (730 hours) can nobody order? Two of the four only send mails and collect statistics. What do you
change?

<details>
<summary>Answer</summary>

0.999 multiplied four times by itself gives about 99.6%. That is 0.4% of 730 hours, or 2.9 hours a month.

Ask only those services without whose answer you cannot go on. The other two get a message, which waits if
they are down. Two services remain in the chain: 99.8%, about 1.5 hours. Writing the message must not get lost
either, so it is stored together with the order. Running more copies of the mail service is the tempting way,
but it only makes a link stronger that should not be there.

([Microservices](../../learn/software-and-apis/microservices.mdx))

</details>

**7.** A class `Retrying` tries a call four times. The library below it tries three times, and the network
layer twice. How many calls can one order cause if the partner is down? What does `Measured(Retrying(x))`
measure, and what `Retrying(Measured(x))`?

<details>
<summary>Answer</summary>

4 × 3 × 2 = 24 calls, just when the partner is in trouble. Only one layer should repeat, the one that knows
whether a repeat is harmless.

`Measured` on the outside measures the time until the customer gets an answer, with all attempts and pauses.
On the inside, it measures each attempt. Both numbers are useful, but they answer different questions, and a
chart with the second one looks fine while customers wait. Such wrappers are called decorators: they have the
same interface as the thing inside, so nobody who uses them notices the order. Write it down where the parts
are put together.

([Design patterns that earn their place](../../learn/software-and-apis/application-design-patterns.mdx))

</details>

**8.** One team owns two services. In ten weeks, 12 of 15 releases changed both, and each of these cost an
extra half day. Looking after a service costs one day in ten weeks. Merging would take 14 days. When has it
paid off? What do you check first?

<details>
<summary>Answer</summary>

12 half days are 6 days, and one service less to look after saves 1 more. That is 7 days in ten weeks, so 14
days are paid back after 20 weeks.

Check first why they were split. If one of them must survive a failure of the other, or needs stricter
protection, the border may still be worth its price. If the old reason is gone, merge in small steps: bring
the code together but keep the wall between the modules, compare the answers, switch the calls, move the
tables last. Tearing down the walls as well would bring back the old tangle.

([When to merge services again](../../learn/software-and-apis/merging-services.mdx))

</details>

## Level 3 — Architect

**9.** A car rental company wants the services Customer, Car, Contract and Invoice. “These are the things in
our business,” says the developer. How do you test this before anyone builds it? What would you try as an
alternative?

<details>
<summary>Answer</summary>

Take the last 20 or 30 change requests and count how many parts each one touches. With a cut by things, a wish
such as “extend the rental by phone” usually touches three of the four.

For the alternative, bring the people who do the work to a wall, collect what happens (“car returned”, “damage
found”), and look for the places where other people take over and a word changes its meaning. For the counter,
a car is a class and a price; for the workshop, it is one object with a frame number. So cut by work: booking,
handing over, repairing, billing. Each part stores what it needs, without one shared “car”.

([Finding boundaries with event storming](../../learn/software-and-apis/finding-service-boundaries.mdx))

</details>

**10.** The event “order shipped” has the field `address`. It must become three fields. Three other teams read
the event, and they need 2, 3 and 6 weeks. The log keeps events for 14 days. How do you do it without a common
release day? When can the old form disappear?

<details>
<summary>Answer</summary>

First look for the cheap way: add the three fields with a default and go on filling the old one. Readers
change when they have time, and nobody must wait. Remove `address` when no one reads it any more: after 6
weeks at the earliest. Old events stay in the log for 14 days longer, so reckon with 8 weeks for programs that
read them again.

If the old form would be wrong, send two versions side by side, with the same event number in both, so that a
reader who switches can recognize repeats. A schema registry checks the form. It cannot see that a field has
got a new meaning.

([Changing event schemas between teams](../../learn/software-and-apis/changing-event-schemas.mdx))

</details>

**11.** A 15-year-old system calculates insurance prices. The management wants a complete new one “on 1
January”. What do you suggest? What is the greatest danger of your own plan?

<details>
<summary>Answer</summary>

Replace it piece by piece. First build a switch in front that still sends everything to the old system. Then,
for each kind of insurance: build it new, let both calculate while only the old result counts, explain each
difference, move a small part of the customers, then all. Until the old code is removed, a setting brings you
back.

The new system must not learn the old codes; a layer at the border translates them. The danger is to stop at
80%. The hard pieces remain, and you pay for two systems for years. So give the last step a date and a budget,
and add nothing new to the old one.

([Replacing a system piece by piece](../../learn/software-and-apis/strangler-fig-migration.mdx))

</details>

**12.** A page shows orders, payments and parcels from three services. Today it asks all three each time.
Someone wants a table made for this page, fed by events. When do you agree?

<details>
<summary>Answer</summary>

Asking all three is right as long as it is fast enough. The slowest decides the time, so set a limit and
decide which part the page can do without.

A read model pays off if the page needs a form that the services cannot provide well, such as a list that is
filtered by all three, or if reading disturbs their work. The number of queries alone is often no reason. The
price is a program that keeps the table up to date and handles repeats, and data that is a little old. Show
its age, and never decide a payment with it. If an index solves the problem, stop there.

([CQRS and event sourcing](../../learn/software-and-apis/cqrs-and-event-sourcing.mdx) and [Microservices](../../learn/software-and-apis/microservices.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: read how a shop divides its program in [Case study 02: Monolith to modular monolith and then microservices modernization](../../case-studies/monolith-to-modular-monolith-and-microservices.md), and look for a step
  that you would not take.
- 6 to 9: read the lessons behind the answers you missed. Then see in [Lab 16: Build a simple event-driven workflow](../labs/lab-16-event-driven-workflow.md) how services work together through events.
- Under 6: start with [Architecture styles](../../learn/software-and-apis/architecture-styles.mdx) and
  [Microservices](../../learn/software-and-apis/microservices.mdx). The other lessons are about details of
  these two.
