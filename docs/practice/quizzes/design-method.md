---
title: "Quiz: Architecture design method"
description: "Twelve self-assessment questions across three levels for the twelve-step design method and AI system design decisions, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Design method"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). The quiz is not about reciting the
twelve steps. It asks what each step is good for. All examples and numbers are invented.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** The twelve steps have an order, but you may go back. What is the order good for? Why should you become
suspicious if a design never went back?

<details>
<summary>Answer</summary>

Each step needs something from the ones before. You cannot choose a database before you know the questions
that it must answer, and you cannot size anything without numbers. The order says what you must know first,
not that a step is finished.

Later steps test the earlier ones. The failures may show that one check on every request uses up half of the
allowed downtime. The costs may show that a requirement is not worth its price. If nothing ever sent you back,
the late steps were probably filled in without a close look. Going through the list once, quickly and neatly,
only looks like a method.

([The design method](../../learn/system-design/design-method.mdx))

</details>

**2.** A design begins with the words “With Kafka and twelve services we can …”. At which step do such names
belong? What comes before them?

<details>
<summary>Answer</summary>

Product names come after step 7, when problem, requirements, numbers, borders, contracts, data and style are
clear. Then “a queue, because the carriers send in bursts” becomes a product.

If you begin with the product, you look for reasons afterwards and always find some. How many programs you
need follows from the teams, the load and the borders. With one team and a small load, it is one program. Ask
for each part of the drawing: to which requirement does it belong? If nobody can say, leave it out. A number
in step 3 often ends the discussion within a minute.

([The design method](../../learn/system-design/design-method.mdx))

</details>

**3.** “We take option A. It has only advantages.” Why does this convince nobody? How do you say it better in
three short sentences?

<details>
<summary>Answer</summary>

Each choice has a price. If you cannot name it, you have not looked long enough, or the other option was never
serious.

Say it like this: “We choose A over B because of this need. We accept this cost. We would change our mind if
this happened.” For that, you compare the options with two to four needs that have numbers, and not with each
other. A list of advantages and disadvantages has no end, and each line looks equally important. The third
sentence is no weakness. It tells the reader in a year whether the reason still exists.

([Compare options and explain your design](../../learn/system-design/presenting-a-design.mdx))

</details>

**4.** For a system with a language model, the question “what is good enough?” appears at step 2 and again at
step 11. Why twice? Why is a good demonstration no answer?

<details>
<summary>Answer</summary>

At step 2, you need it as a requirement: for example 90% of 200 fixed questions, and none of the 20 that must
never go wrong. Without it, you cannot say whether a cheaper model would do.

At step 11 it becomes a gate that every change must pass. Quality can fall although nobody touched the code,
because the prompt, the documents or the model have changed. A demonstration shows a few questions, usually
those that work. The same question can get another answer tomorrow. So decide on the number before you see the
first result, or it will move until it fits.

([The design method](../../learn/system-design/design-method.mdx) and [AI evaluation](../../learn/generative-ai/ai-evaluation.mdx))

</details>

## Level 2 — Apply

**5.** You practice a design in 45 minutes. After steps 1 to 3, 17 minutes have passed. The checklist plans 3,
5 and 4 minutes for them. How far behind are you? How do you save the rest?

<details>
<summary>Answer</summary>

12 minutes were planned, so you are 5 behind. The other nine steps need 33 minutes, and 28 are left.

Do not take the time from data and failures, where most designs succeed or fail. Take it from contracts, style
and operation, and write one line there about what is open. A thin answer to all twelve steps is better than
four perfect ones, because a missing step hides the largest mistakes. In an interview, say aloud what you are
doing: “I assume 5,000 reads per second and go on.” Next time, limit the requirements to the three most
important qualities.

([The design method](../../learn/system-design/design-method.mdx) and [Compare options and explain your design](../../learn/system-design/presenting-a-design.mdx))

</details>

**6.** A library has 2 million page views and 300,000 changes a day. Each change stores 1 KB, for a year, in
three copies. The peak is five times the average. Calculate reads and writes at the peak, and the storage.
What do these numbers rule out?

<details>
<summary>Answer</summary>

Reads: 2,000,000 ÷ 86,400 = 23 a second, 116 at the peak. Writes: 3.5 a second, 17 at the peak. Storage:
300,000 KB × 365 × 3 = about 330 GB, plus indexes.

A single ordinary database can do that. A database on many servers, a streaming platform or a split by
customer have no reason here. That is what step 3 is for: it ends discussions that would take weeks. “2
million a day” only sounds large. Write down which numbers you guessed, and correct them after the launch. The
weakest is usually how often people really look.

([Capacity estimation](../../learn/system-design/capacity-estimation.mdx))

</details>

**7.** An app has 2 million users. 15% are active on a day, with 40 requests each. The peak is three times the
average. A server handles 300 requests a second, a database 5,000 reads, and each request needs 10 reads. No
part shall be more than 70% full. What becomes too small first? What do you do?

<details>
<summary>Answer</summary>

300,000 × 40 = 12 million requests a day, 139 a second and 417 at the peak. The server is at 417 ÷ 300 = 139%,
the database at 4,170 ÷ 5,000 = 83%. Both are above 70%, the server by more.

Two servers would carry it exactly at 70%, so three leave room for a failure. For the database, first remove
work: if a cache answers 80% of the reads, 834 remain. Copies of the database come later, and splitting the
data much later. Counting users instead of load is the usual error: 2 million who come once a month would be a
small system.

([Growing a design from 1,000 to 100 million users](../../learn/system-design/growing-a-design.mdx))

</details>

**8.** A test shows that one server can handle 300 requests a second. Your peak is 240. How many servers do
you use in a region with three data centers? A request takes 150 ms. How many are in progress at the same
time?

<details>
<summary>Answer</summary>

For the load, one would be enough, though with 80% it is already quite full. For safety, take three, one in
each data center. If one fails, the other two get 120 each, and that is fine.

240 × 0.15 = 36 requests are in progress at any time, on all servers together. This formula, Little's law,
also finds the hidden limits: with only 30 connections to the database, some would have to wait. Doubling one
server instead of having three is the tempting way. It solves the question of load, which was not the problem.

([Capacity estimation](../../learn/system-design/capacity-estimation.mdx) and [The design method](../../learn/system-design/design-method.mdx))

</details>

## Level 3 — Architect

**9.** The parcel page exists. Now customers shall also be able to choose another delivery day. Must you go
through all twelve steps again? What do you write down?

<details>
<summary>Answer</summary>

Go through the list, and write “unchanged” where that is true. It takes five minutes and shows that you
thought about it.

Something changes at the requirements (until when may the day be changed?), at the contracts (a new call that
may arrive twice), at security (does this parcel belong to this customer?), at the failures (the carrier does
not answer) and at operation (how do we notice that changes get lost?). The numbers will hardly move. “It is
only one more button” is the sentence with which the check of the owner is forgotten. If the change depends on
a carrier that may not deliver, make it optional.

([The design method](../../learn/system-design/design-method.mdx))

</details>

**10.** An app shows free places in 600 car parks. At the peak, 30,000 people have it open. A place count may
be 30 seconds old. Compare: phones ask every 15 seconds and a network of copies keeps each answer for 10
seconds, or each phone keeps a connection open.

<details>
<summary>Answer</summary>

Asking causes 30,000 ÷ 15 = 2,000 requests a second. But your servers see at most 600 ÷ 10 = 60, because there
is one copy for each car park. (A real network has several places, so expect a multiple.) At worst, a number
is 10 + 15 = 25 seconds old, plus the time until the car park reports.

That fits if car parks report within 5 seconds. Open connections are faster, but nobody needs that, and 30,000
of them must be spread, watched and moved at each release. Choose asking, and say when you would change your
mind: if the city wants to show every single place live.

([Compare options and explain your design](../../learn/system-design/presenting-a-design.mdx))

</details>

**11.** A design uses the language model of a provider. Shortly before the end, a new rule arrives: no text
may leave the company's own data center. Go through the steps. What changes, and what must be in the record?

<details>
<summary>Answer</summary>

The rule enters at step 2 as a constraint. Write down who says so and ask whether it is a law or a wish. At
step 8, the hosting changes: a model with open weights on your own machines. So the model must be tested again
with the same questions.

Step 3 gets a new meaning, because tokens per second now decide how many graphics processors you buy. Step 10
needs another spare: a second machine, or an answer without a model. Step 12 gets much more expensive. The
record says that the rule forced this, what it costs, and when to look again. The old record stays and is
marked as replaced.

([The design method](../../learn/system-design/design-method.mdx) and [Choosing a language model and where it runs](../../learn/generative-ai/llm-architecture-decisions.mdx))

</details>

**12.** A startup with 3,000 users and four developers shows you its plan: two regions, eight services, a
split database. “We want to be ready for growth.” What do you advise? What should it really do early?

<details>
<summary>Answer</summary>

Calculate the load. With 3,000 users, it is probably below ten requests a second, and one server with a
database is enough. The large plan costs money and, above all, time in which the four learn nothing about
their customers.

Do the things that are cheap now and hard later: servers that keep nothing important to themselves, files
outside the database, identifiers that stay unique across machines, and backups that were restored once. Write
down the next limit and the number that warns you, such as “database above 70% at the peak”. Then grow when a
measurement says so, and not when a famous company writes about it.

([Growing a design from 1,000 to 100 million users](../../learn/system-design/growing-a-design.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: take the [Exercise: design a URL shortener](../design-exercises/url-shortener.md), set a timer for 45 minutes, and mark each step as done,
  half done or missing.
- 6 to 9: read the lessons behind the answers you missed. Copy the checklist from [The design method](../../learn/system-design/design-method.mdx), and use it for one problem from the [Application design exercises](../design-exercises/application-design-exercises.md).
- Under 6: go back to steps 2 and 3. [Requirements](../../learn/architecture-practice/requirements.mdx) and
  [Capacity estimation](../../learn/system-design/capacity-estimation.mdx) explain them slowly.
