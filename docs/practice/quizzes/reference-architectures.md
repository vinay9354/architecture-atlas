---
title: "Quiz: Architecture frameworks and reference models"
description: "Twelve self-assessment questions across three levels for architecture frameworks and reference models, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Frameworks and reference models"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). The questions are about using
frameworks, reviews and ready-made designs well. You need not know any list of pillars or phases by heart.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** Three questions arrive in one week: “Is the shop ready for the sale?”, “What keeps us from moving 120
programs to the cloud?” and “Which systems do we have, and which should we have?” Which kind of framework fits
each? What happens if you take the wrong one?

<details>
<summary>Answer</summary>

The first is about one system: a well-architected framework. The second is about the organization, so take a
cloud adoption framework: who decides, pays, builds and operates? The third is about the whole company:
enterprise architecture.

With the wrong one you get right answers to a question that nobody asked. A review of the shop never notices
that nobody may approve the evening of a move.

([Moving to the cloud: what the company has to settle](../../learn/cloud-and-platforms/cloud-adoption-frameworks.mdx))

</details>

**2.** A well-architected review gives no grade. What comes out of it instead? What is the difference between
a risk that was accepted and one that was ignored?

<details>
<summary>Answer</summary>

A short list: each finding with how bad it would be, how much work it is, and what was decided. The review is
over when something has been repaired, not when the report is written.

An accepted risk has a name under it. Somebody who may decide it knows the cost, signs, and sets a day to look
again, for example for a second region that would double the cost. An ignored risk stands in a report that
nobody opens. Writing “known” next to it does not turn one into the other.

([Well-architected frameworks: review a system with a list of questions](../../learn/cloud-and-platforms/well-architected-frameworks.mdx))

</details>

**3.** A company uses TOGAF, C4 and the NIST CSF side by side without trouble. Then a second way of approving
changes arrives, and there is a quarrel. Why did the first three not disturb each other?

<details>
<summary>Answer</summary>

They answer different questions: how to plan a change across the company, how to draw a system, and who is
responsible for security and how to prove it. Frameworks for the same question compete. With two ways of
approving changes, people ignore both in the end.

So ask which question a new framework answers, and whether you already have an answer. Counting frameworks
says little. Drawings are a small exception: engineers and the managers of the whole company may have
different ones.

([Enterprise architecture frameworks](../../learn/enterprise-and-industry/enterprise-architecture-frameworks.mdx))

</details>

**4.** In drawings of cloud adoption, governance, security and operation often stand on the right or at the
bottom. Which mistake does this invite, and what does it cost?

<details>
<summary>Answer</summary>

People read it as an order: move first, make it safe later. But the first application already needs logs, a
responsible person and a limit on cost. If they are missing, each account must be repaired afterwards, while
the teams are busy with the next move.

These subjects begin with the first account and never end. A small baseline that every new account gets by
itself is enough at the start. Building the perfect foundation for a year is the opposite mistake.

([Moving to the cloud: what the company has to settle](../../learn/cloud-and-platforms/cloud-adoption-frameworks.mdx) and [Landing zones: a new account that is safe from the first day](../../learn/cloud-and-platforms/landing-zones.mdx))

</details>

## Level 2 — Apply

**5.** A database has 900 GB. The goal is to run again one hour after a failure, and checking the data takes
20 minutes of that hour. In a test, a copy of 100 GB came back in 10 minutes. Is the goal met? What do you
write into the review?

<details>
<summary>Answer</summary>

40 minutes remain for the restore: 900,000 MB ÷ 2,400 s = 375 MB a second. The test reached 100,000 MB ÷ 600 s
= 167 MB a second. At that speed the full restore takes 90 minutes, and 110 with the check.

So the finding is “goal of one hour not met”, with a high risk, and the proof is missing for the full size.
“Backups run every night” would be an answer, not a proof. Find another method or less data in the main
database, or have somebody accept a longer goal. Then test with all 900 GB.

([Well-architected frameworks: review a system with a list of questions](../../learn/cloud-and-platforms/well-architected-frameworks.mdx))

</details>

**6.** A city administration wants to move ten applications by June. Its list has seven gaps. Among them:
nobody may approve the evening of a move, nobody installs updates on moved servers, and nobody can say when
the old basement may be closed. Which do you work on first? What does each line of the list need?

<details>
<summary>Answer</summary>

Ask of each gap: does it stop June? The first two do. The approval is a decision that takes the right person
an hour. The updates need work from the platform team. The basement does not stop June, so it waits, but it
keeps its owner.

Each line needs what you can see today, an owner, and what closes the gap. A grade such as “governance: 2.5
out of 5” tells nobody what to do on Monday. The architect cannot close every gap, and exactly those must be
carried to the person who can.

([Moving to the cloud: what the company has to settle](../../learn/cloud-and-platforms/cloud-adoption-frameworks.mdx))

</details>

**7.** A concert opens at 10:00. Its scenario: 8,000 people sign in between 9:55 and 10:00, and all can buy at
10:00. A partner runs the sign-in and handles 20 a second. Is the scenario met? What do you call this finding,
and what could you change?

<details>
<summary>Answer</summary>

8,000 ÷ 20 = 400 seconds, but there are only 300. The last ones get in at 10:01:40. This is a risk: a decision
that endangers a goal. Nothing on the drawing showed it, because the box “sign-in” looks the same with any
number.

Open a waiting page at 9:30, and 8,000 sign-ins over 30 minutes are 4 to 5 a second. Write it down together
with the theme behind it: at the most important moment, everything depends on a service that is not yours.

([Test an architecture with scenarios](../../learn/architecture-practice/evaluating-an-architecture.mdx))

</details>

**8.** A list of questions from a provider says: “Do you use service X to exchange the secrets of your
partners?” Turn it into a question that fits any provider. What would be a good proof, and how do you write a
finding?

<details>
<summary>Answer</summary>

Ask for the ability: “Can we replace a partner's secret without refusing valid requests, and who does it?” A
good proof is the record of the last exchange, not “yes, we could”.

A finding names what is missing: “we cannot replace a secret without a break in service”. “Service X is
missing” is a product to buy, and the author of the list sells it. With questions like this, you can also
review systems in your own data center.

([Well-architected frameworks: review a system with a list of questions](../../learn/cloud-and-platforms/well-architected-frameworks.mdx))

</details>

## Level 3 — Architect

**9.** You take over fourteen templates, lists and regular meetings from your predecessor, all from well-known
frameworks. How do you decide what stays?

<details>
<summary>Answer</summary>

Ask of each: which decision did this change in the last year? What has no answer goes, and half a page says
why. If two pieces answer the same question, keep one. If two authorities need proof, do the work once and
make a crosswalk that shows which part answers which question.

Be fair to things for rare events. An emergency plan may lie there for years and still be worth it. Throwing
everything away on the first day is as thoughtless as keeping everything. Each piece that stays gets somebody
who looks after it.

([Enterprise architecture frameworks](../../learn/enterprise-and-industry/enterprise-architecture-frameworks.mdx))

</details>

**10.** The management wants a table that ranks the eight teams by the result of their reviews, “to motivate
them”. What do you answer, and what do you offer instead?

<details>
<summary>Answer</summary>

Do not rank. Whoever is afraid of the result answers as in an examination: carefully, and not completely. The
table would get better and the systems would not.

The management has a real need: is the risk getting smaller? Show for each system the serious findings that
are open, and since when, compared with its own last review. Show also what many teams lack, for example a
tested restore. That is worth solving once for all. If one number is demanded, count closed risks.

([Well-architected frameworks: review a system with a list of questions](../../learn/cloud-and-platforms/well-architected-frameworks.mdx))

</details>

**11.** A year ago your team decided that contact data stays in the order system. Today it is found in three
other places, and nobody did it on purpose. How do you keep a decision true? Where are the limits?

<details>
<summary>Answer</summary>

Let a program check it. A test that looks for columns such as address or phone in the other systems runs with
each change. Its message names the decision, so the developer can read the reason. Then there are two good
endings: find another way, or propose openly to change the decision.

A reminder in the next meeting is forgotten on the next busy day. The check has limits too: a column called
`note` can contain an address. And a rule that no program can check belongs on the list of questions for the
review.

([Keep decisions true over the years](../../learn/architecture-practice/fitness-functions-and-technical-debt.mdx) and [Record and review decisions](../../learn/architecture-practice/decisions-and-governance.mdx))

</details>

**12.** A team wants to build a data platform exactly like the reference architecture of its provider.
“Experts designed it, so it is good.” What do you suggest?

<details>
<summary>Answer</summary>

Use it as a starting shape, not as a proof. It solves a common problem, but it does not know your goals: how
much data, how many people look after it, where the data must stay.

Collect your scenarios with numbers and walk the most important ones through the design. Which decision takes
care of each? Is that enough, in numbers? Look above all for scenarios that nothing takes care of, because
what was left out is the most frequent kind of risk. Change what does not fit, and write down why. For a
system that is small and easy to undo, just try it.

([Test an architecture with scenarios](../../learn/architecture-practice/evaluating-an-architecture.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: hold a small review yourself. [Test an architecture with scenarios](../../learn/architecture-practice/evaluating-an-architecture.mdx) has a plan for one afternoon.
- 6 to 9: go back to the lessons behind your wrong answers. Then write three questions for a system that you
  know, and ask for a proof for each.
- Under 6: start with [Well-architected frameworks: review a system with a list of questions](../../learn/cloud-and-platforms/well-architected-frameworks.mdx) and [Record and review decisions](../../learn/architecture-practice/decisions-and-governance.mdx), because many answers here end in
  a written decision.
