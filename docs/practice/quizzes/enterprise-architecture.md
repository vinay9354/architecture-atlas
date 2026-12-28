---
title: "Quiz: Enterprise architecture, governance, hybrid cloud, and modernization"
description: "Twelve self-assessment questions across three levels for enterprise architecture and modernization, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Enterprise architecture"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). Many questions use the 120
programs of AtlasMart, our invented shop, and the move of its warehouse program out of an old data center.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** Some people think that an enterprise architect approves designs. Others think that it is a solutions
architect for very large systems. What is the work really, and why is each idea wrong?

<details>
<summary>Answer</summary>

It is knowing what the whole company runs, agreeing on a few common rules, and deciding what changes in which
order.

Approving every design makes one group the traffic jam. And the question is different from that of a solutions
architect, who asks what one system should look like. Here you ask what to change next among all systems. The
answer can make one system a little worse, for example when a team gives up its favorite tool because the
company cannot look after five of the same kind.

([Know what the company runs](../../learn/enterprise-and-industry/enterprise-architecture-practice.mdx))

</details>

**2.** What do you get from TOGAF, and what from Zachman? Why can Zachman never tell you what to do first?

<details>
<summary>Answer</summary>

TOGAF gives you steps and words for a change across the whole company. Zachman is a grid: six questions (what,
how, where, who, when, why) against rows from a rough idea to the running system. You hold it against a design
to see what nobody has described yet.

A grid has no order, so it cannot be a plan. The opposite mistake is to produce every document of every TOGAF
phase: the architects then write for months while the teams build something else.

([Enterprise architecture frameworks](../../learn/enterprise-and-industry/enterprise-architecture-frameworks.mdx))

</details>

**3.** What is the difference between a move group and a wave? Why must a move group never be split between
two waves?

<details>
<summary>Answer</summary>

A move group is the smallest set of parts that must move together. A wave is everything that moves in one
planned period, and it consists of whole groups.

Split a program from its database, and every small question between them crosses the line between building and
cloud. With 200 questions for each click and 5 ms more for each, a click takes one second longer, although
nobody changed the code. Waves by department look tidy but cause exactly this.

([Move many systems in waves](../../learn/enterprise-and-industry/migration-waves-and-cutover.mdx))

</details>

**4.** What is the difference between residency and sovereignty of data? Why is a sovereign cloud more like a
new provider than like one more region?

<details>
<summary>Answer</summary>

Residency asks where the data is. Sovereignty asks whose laws apply and who can demand access. A data center
in your country may belong to a company from another one, so the right place does not settle the second
question.

A sovereign cloud may be separate from the rest, with its own accounts and fewer services. So you pay for a
second foundation and more knowledge. If your rule speaks only of the place, a normal region is usually
enough. Remember the copies: logs, backups and the help desk count too.

([Do you need a second cloud provider?](../../learn/enterprise-and-industry/second-cloud-provider.mdx))

</details>

## Level 2 — Apply

**5.** The warehouse may stand still for two hours. The plan: stop 5 minutes, copy the last changes and
compare 20, point programs to the new place 10, test 25, keep 15 free for the way back. In a rehearsal,
copying and comparing takes 35 minutes. Does the plan still work? When is the point of no return?

<details>
<summary>Answer</summary>

5 + 35 + 10 + 25 = 75 minutes until the decision, and 90 with the way back. The reserve shrinks from 45 to 30
minutes, so the plan still fits.

The point of no return moves from minute 60 to minute 75. Before it, nobody has written to the new system, and
going back means changing a few addresses. After it, new orders exist only there. Do not be content because
the sum fits. Find out why the copy took longer, and rehearse again, once with the way back.

([Move many systems in waves](../../learn/enterprise-and-industry/migration-waves-and-cutover.mdx))

</details>

**6.** A page with reports has moved to the cloud. Its database is still in the building. For each view, the
page asks 35 questions one after the other, and each takes 10 ms on the line. The page may take 300 ms. What
happens, and what can you do?

<details>
<summary>Answer</summary>

35 × 10 = 350 ms on the line alone, so the limit is broken before any query has run. A faster database does
not help.

Move both together. Or ask one question that brings everything the page needs. Or keep a copy in the cloud
that is only read; for reports, a few seconds of age are usually fine. A queue helps only where nobody waits
for the answer. A trace would have shown the 35 questions before the move. Do not solve it with a database
that is changed in both places: then you need rules for conflicts.

([Your own building and the cloud together](../../learn/enterprise-and-industry/hybrid-and-multi-cloud.mdx))

</details>

**7.** One of 14 programs that shall be switched off sends text messages. Two other programs depend on it. In
which order do you proceed? What do the 14 bring if each costs 25 units a month and takes 10 working days to
switch off?

<details>
<summary>Answer</summary>

First move the two programs to the newer message service. Then watch the network for 30 days, and think of
work that is done once a year. Then switch it off without deleting it. Only then delete accounts, passwords,
firewall rules and data.

They bring 14 × 25 = 350 units a month, or 4,200 a year, for 140 days of work that somebody must plan. Do not
trust “no alarm rang”: a confirmation that nobody sends causes no error.

([Know what the company runs](../../learn/enterprise-and-industry/enterprise-architecture-practice.mdx))

</details>

**8.** A wholesaler gives its abilities two marks from 1 to 5, for importance and for pain. “Take orders” gets
5 and 5, “set prices” 5 and 4, “know the customers” 4 and 4. Should it begin with a new order system? What
does a useful first step look like?

<details>
<summary>Answer</summary>

No. First draw what needs what. Three order systems cannot become one while there are three price lists and
the same customer exists three times. The ability that hurts most comes last here.

A good first step is a state that is useful on its own, such as “each customer has one number in all systems”.
If the money runs out after it, it was still worth it. “Part one finished” is a poor step, because it tells
nobody what the company can do now. Each step also names somebody who switches something off.

([Plan by what the business must be able to do](../../learn/enterprise-and-industry/capability-maps-and-roadmaps.mdx))

</details>

## Level 3 — Architect

**9.** Eight teams at AtlasMart want to work fast. The company still wants few technologies and no surprises.
Design the rules and say who does the work.

<details>
<summary>Answer</summary>

A small group in the middle and one person in each team. A central team alone is far from the work and
everybody waits for it; with nobody in the middle, nobody sees that four programs send messages.

Publish a short list of technologies with one word for each: adopt, trial, assess, caution. Teams decide
freely inside it. An exception gets an end date, otherwise it becomes a second rule. If all ask for the same
exception, change the rule. Decisions that are easy to undo stay in the team; only those that are hard to undo
or touch many teams go further. With 20 programs, one person with a table would be enough.

([Know what the company runs](../../learn/enterprise-and-industry/enterprise-architecture-practice.mdx) and [Record and review decisions](../../learn/architecture-practice/decisions-and-governance.mdx))

</details>

**10.** A shop delivers new versions 30 times a day. It goes to the stock market, and its auditors want COBIT.
A new partner works with ITIL and asks for a weekly meeting that approves each change. How do you meet both
demands without a second set of processes?

<details>
<summary>Answer</summary>

For COBIT, make a crosswalk: a table that shows which existing work answers which question, such as decision
records, logs of the delivery and reviews of access rights. Questions without an answer are real gaps, so
close those.

From ITIL, take the words. For the meeting, ask what it is meant to prevent. Show that no change goes out
without a second person, tests and a way back, with the pipeline as proof. Simply refusing, or holding the
meeting for show, are the two poor answers. It is different if a law or the contract demands the exact form:
read it first.

([Enterprise architecture frameworks](../../learn/enterprise-and-industry/enterprise-architecture-frameworks.mdx))

</details>

**11.** Three programs in the old data center write to one shared database. One of them shall be rebuilt, the
other two shall move unchanged. Plan the move.

<details>
<summary>Answer</summary>

They share a database, so they are one move group: all three and the database move together, unchanged. The
rebuild comes afterwards, in the cloud. If place and code change at once, nobody can say which of them caused
a mistake.

Copy the database weeks before and then each change, so that only the last seconds are missing in the night.
The price is a larger group and a harder night. The plan changes if the old design is the reason for the move.
Then give each program its own data first, which costs time before the move.

([What to do with an old system](../../learn/enterprise-and-industry/legacy-modernization.mdx) and [Move many systems in waves](../../learn/enterprise-and-industry/migration-waves-and-cutover.mdx))

</details>

**12.** A large customer will sign only if AtlasMart's tracking service runs at another cloud provider than
the rest of the shop. Is that a good reason for a second provider? If you do it, how?

<details>
<summary>Answer</summary>

It is, if the demand is in the contract and the contract pays the full cost: a second foundation, data that
leaves a provider, and people who can repair both at night. “Somebody might ask one day” is not enough.

Then run only this service there. Do not double the whole shop, which would need all data in both places at
all times. Use one login for people, short-lived proofs instead of stored keys for programs, the same security
rules, and all security logs in one place. Send results across, not raw data. Set a date on which you ask the
question again.

([Do you need a second cloud provider?](../../learn/enterprise-and-industry/second-cloud-provider.mdx) and [Your own building and the cloud together](../../learn/enterprise-and-industry/hybrid-and-multi-cloud.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: follow the move of the warehouse in every detail in [Case study 09: Hybrid migration with private connectivity](../../case-studies/hybrid-migration-with-private-connectivity.md).
- 6 to 9: read the lessons of the answers you missed again. Then take five programs that you know and sort
  them into the four boxes of [Know what the company runs](../../learn/enterprise-and-industry/enterprise-architecture-practice.mdx).
- Under 6: start with [Know what the company runs](../../learn/enterprise-and-industry/enterprise-architecture-practice.mdx) and [What to do with an old system](../../learn/enterprise-and-industry/legacy-modernization.mdx), then read [Move many systems in waves](../../learn/enterprise-and-industry/migration-waves-and-cutover.mdx).
