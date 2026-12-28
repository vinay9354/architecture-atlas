---
title: "Quiz: Architecture problem-solving exercises"
description: "Twelve self-assessment questions across three levels for the architecture exercise collections, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Architecture exercises"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Each question is a small design problem of the kind you find in the [design exercises](../design-exercises/index.md). Answer
first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). At level 3, the answers are outlines;
other designs can be just as good. All numbers are assumptions.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** A support chat and a counter that shows the remaining stock both keep connections to thousands of
browsers open. Why are these two different problems?

<details>
<summary>Answer</summary>

In the chat, every message counts. So save it first, number it, and send what is missing after a lost
connection. For the counter, only the latest value counts. If a phone is slow, replace the waiting value by
the newer one, and after a break just send the current one.

If you treat the counter like a chat, messages that nobody needs pile up in memory. The other way round,
sentences disappear. The counter needs only one direction, so server-sent events are enough. In a chat, both
sides write, and there a WebSocket is worth its extra work.

([Real-time connections](../../learn/system-design/real-time-connections.mdx))

</details>

**2.** A colleague protects a job with a key in a cache that expires after 30 seconds. While it holds the key,
the program freezes for 40 seconds and then goes on writing. What happens? Why does it not help to look at the
clock before each write?

<details>
<summary>Answer</summary>

After 30 seconds, another program gets the key and starts to work. Then the first one wakes up, believes that
it still holds the key, and overwrites newer data. It can freeze right after its look at the clock, too, or
its message can be late.

So the place that saves the data must check. Each holder gets a number that only goes up, and the storage
refuses a lower one than it has seen. A longer time makes the case rarer and the pause after a crash longer.
If two runs would only waste some work, the simple key is enough.

([Locks and leases](../../learn/system-design/locks-and-leases.mdx))

</details>

**3.** You collect data from several sources for reports. Why should you sort the sources twice, once by size
and once by how sensitive they are? What does each table need so that it can still be trusted in two years?

<details>
<summary>Answer</summary>

The largest source is rarely the most delicate one. Clicks fill the disks, so there you think about
compression and how long you keep them. A small table with addresses decides who gets access and how you
delete a person. If you sort only by size, you notice the addresses when they are already in ten reports.

Each table needs an owner, one written meaning for each column, and an end date. Without an owner nobody
repairs it, and without an end it stays forever. The exercises in [Data platform exercises](../design-exercises/data-platform-exercises.md) let you practice both.

([Data models, owners and catalogs](../../learn/data/data-modeling-and-governance.mdx))

</details>

**4.** You design an assistant that answers from company documents and may later do things as well. Why must
you decide about rights before you choose a model? What do users see when the model is down?

<details>
<summary>Answer</summary>

Whatever is in the prompt can appear in the answer. So the search must find only what this person may read,
before anything reaches the model. An instruction such as “do not show secret documents” is a wish. For
actions, code decides with the rights of the person who asks.

Without the model, show the documents that were found, or pass the question on to a person. Plan this at the
beginning, since it changes the design: search and answer must be able to work separately. A second model is a
good plan as well, if it has passed the same tests before.

([Access rights and cost in a RAG system](../../learn/generative-ai/rag-platform-components.mdx) and [The design method](../../learn/system-design/design-method.mdx))

</details>

## Level 2 — Apply

**5.** 100 tasks a second arrive in a queue. 85% need 2 seconds, 15% need 40. How many are being worked on at
the same moment? How many of them are long? What does that mean for your design?

<details>
<summary>Answer</summary>

On average, a task takes 0.85 × 2 + 0.15 × 40 = 7.7 seconds, so 100 × 7.7 = 770 are in progress. 100 × 0.15 ×
40 = 600 of them are long, almost four out of five.

In a common pool, the long ones soon occupy all places, and a quick task waits behind them. Give each kind its
own queue and its own workers. Add workers when the oldest task gets too old. Watching the processor is
misleading, because workers that wait for something else look idle. A long task must renew its claim while it
works, or a second worker will start it again.

([Job scheduling](../../learn/system-design/job-scheduling.mdx) and [Queues and logs](../../learn/system-design/queues-and-logs.mdx))

</details>

**6.** A database of 2 TB must move to the cloud. The shop may be closed for 3 hours. The line carries 500
megabits a second. Can you copy it in that time? If not, what is your plan?

<details>
<summary>Answer</summary>

2 TB are 16 × 10¹² bits. At 500 million a second, that is 32,000 seconds, or almost 9 hours. It does not fit.

So copy it weeks before, and send all changes after it. In the night of the switch, stop writing, wait until
the last changes have arrived, compare counts and sums, and point the programs to the new place. That can take
minutes. Write down up to which moment you can go back, and what happens to new orders if you do. A faster
line for one night is the tempting way, but then the first complete attempt takes place when it counts.
Rehearse with a copy.

([Move many systems in waves](../../learn/enterprise-and-industry/migration-waves-and-cutover.mdx))

</details>

**7.** In an app, each new post is copied into the feed of every follower. There is room for 8,000 such writes
a second. A singer with 2 million followers posts something. What happens? How do you set the limit if every
post should arrive within 15 seconds?

<details>
<summary>Answer</summary>

2,000,000 ÷ 8,000 = 250 seconds, more than four minutes. During that time, the posts of everybody else wait as
well.

Copying works up to 15 × 8,000 = 120,000 followers. For larger accounts, copy nothing and fetch their latest
posts when somebody opens the feed. Only a few accounts are that large, so their posts can stay in memory.
Fetching everything at the moment of reading would be simpler, but people read far more often than they write.
More workers help only until the storage is full. Put the limit into a setting, because you will change it.

([Fan-out on write or on read](../../learn/system-design/fan-out-on-write-or-read.mdx))

</details>

**8.** At midnight on the first of the month, 60,000 invoices are due. Each takes half a second, and there are
40 workers. When is the last one finished? How many workers do you need if you have two hours? What about an
email with a new password at 00:01?

<details>
<summary>Answer</summary>

40 workers finish 80 a second, so it takes 750 seconds, or 12.5 minutes. Spread over two hours, 8.3 a second
are due, and that keeps only 4 to 5 workers busy.

Nobody needs an invoice at exactly midnight, so give the job a window. The password email must not stand in
the same line. Give urgent work its own queue and workers. And give each invoice a name such as “invoice,
March, customer 812”, which may exist only once. Then a second start after a crash does no harm.

([Job scheduling](../../learn/system-design/job-scheduling.mdx))

</details>

## Level 3 — Architect

**9.** 150,000 people want a message when a sold-out toy is back. Only 400 pieces arrive. You can send 500
messages a second. Design the sending.

<details>
<summary>Answer</summary>

All at once would take 5 minutes. The toys would be gone after the first few hundred buyers, and more than
149,000 people would open the shop for nothing, all at the same moment.

Send in waves in the order of the wishes, for example 2,000 people, look at the stock again, and stop when it
is gone. Say in the message that there are only a few. Use the lane for bulk messages, so that no login code
has to wait. Each message has a name made of event, person and channel, so nobody gets it twice, and it
expires. The price: the later waves learn it later or never. With 100,000 pieces, one wave would be right.

([Notification delivery](../../learn/system-design/notification-delivery.mdx))

</details>

**10.** Each night a program compares the day's payments with the bank's list. It must run once, never twice
at the same time, and never be left out unnoticed. Its machine may fail in the middle. Outline the design.

<details>
<summary>Answer</summary>

The plan is stored in a database: one row for each night, with a name that may exist only once. A worker takes
the row for a limited time and renews it. If it dies, another one takes over after that time.

Then the first may still wake up. So each attempt has a higher number, and the results table accepts only the
latest. The results are stored under the date, so that a second run replaces them and does not add. “Exactly
once” is not something a scheduler can promise; a harmless repeat is something you can build. And a check
outside of all this rings if there is no success by six in the morning.

([Job scheduling](../../learn/system-design/job-scheduling.mdx) and [Locks and leases](../../learn/system-design/locks-and-leases.mdx))

</details>

**11.** Teams want a new cloud account within a day. The security department wants proof that no administrator
of an account can delete or switch off its logs. How do you achieve both?

<details>
<summary>Answer</summary>

A pipeline creates the accounts: request in, finished account out, with login, network, budget alarm, labels
and the recording of all management actions. The rules of the group hold before anything is built, so the team
gets its access last.

The logs go into a separate account, into storage that refuses to delete for a fixed time. A preventive rule
that nobody in the account can lift forbids switching them off. In addition, an alarm rings when an account
sends nothing any more. A check by hand for each request would please the security department for a month, and
then the teams would find a way around it.

([Landing zones: a new account that is safe from the first day](../../learn/cloud-and-platforms/landing-zones.mdx))

</details>

**12.** The buyers of a company want an agent that reads mails from suppliers and changes delivery dates in
the orders. Outline the design. How do you decide after three months whether it may do more?

<details>
<summary>Answer</summary>

The agent reads mails as data. It may look up only orders of this supplier, and it suggests a change: order,
old date, new date, and the sentence from the mail. A buyer approves exactly this. Code makes the change, with
a key against repeats.

Before the start, collect real mails with the right result, also ones where nothing should happen and ones
with a planted order. If the model fails, the mails go to the buyers as before. After three months, look at
how many suggestions were corrected, and at which. Then small shifts of a few days could run alone, within a
limit in code, with samples. “Everybody clicks yes anyway” is no evidence; perhaps nobody reads.

([Identity and approvals for agents](../../learn/generative-ai/agent-identity-and-approvals.mdx) and [Evaluating agents](../../learn/generative-ai/evaluating-agents.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: set a timer and do a complete exercise, such as the
  [Exercise: design a URL shortener](../design-exercises/url-shortener.md) or the [Exercise: design an AI gateway](../design-exercises/ai-gateway.md). Then compare with its solution.
- 6 to 9: read the lessons behind the answers you missed. Then take one short problem from [Infrastructure component exercises](../design-exercises/infrastructure-component-exercises.md) and write your own answer
  before you read theirs.
- Under 6: begin with [The design method](../../learn/system-design/design-method.mdx), and work through the
  numbers of the [Exercise: design a rate limiter](../design-exercises/rate-limiter.md) by hand.
