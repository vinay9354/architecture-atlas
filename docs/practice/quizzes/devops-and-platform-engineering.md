---
title: "Quiz: DevOps, DevSecOps, CI/CD, IaC, and platform engineering"
description: "Twelve self-assessment questions across three levels for DevOps and platform engineering, with hidden answers and links back to the pages."
sidebar_label: "Quiz: DevOps and platform engineering"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). The teams are invented and so are
their numbers. Replace them by your own if you like, and see whether the answer changes.

**Questions:** 12 (4 per level)

## Level 1: Understand

**1.** “We tested version 2.3 for a week, and version 2.3 is now in production.” Why can this sentence be true
and the tested program still not be the one that runs? How do you make sure?

<details>
<summary>Answer</summary>

“2.3” is a label, and a label can be moved to another image. Or the program was built again for production,
perhaps with a newer library.

Build once, and carry the same bytes through all environments. You recognize them by the digest, which is
calculated from the content. Only the settings differ, and they are kept outside the program. Compare the
digests of staging and production. If they are different, your test was about something else. That also makes
going back easy: the old digest still names exactly the old program.

([Delivery pipelines](../../learn/cloud-and-platforms/delivery-pipelines.mdx) and [What a container really is](../../learn/cloud-and-platforms/containers-and-images.mdx))

</details>

**2.** A new version calculates wrong discounts and reports no error. Who notices it with a rolling release,
with blue-green, with a canary?

<details>
<summary>Answer</summary>

Rolling: the copies answer “ready”, so the platform goes on until everybody has it. Blue-green: all get it at
the same moment, but going back takes seconds. Canary: only a few percent get it. But nobody notices there
either if you compare only errors and answer times.

So add a number from the business, such as the average discount or the completed orders, and compare with the
old version in the same minutes. The method decides how many are hit and how fast you get back. What counts as
bad, you must decide yourself. A canary that nobody evaluates is only a slow release.

([Rolling, blue-green and canary releases](../../learn/cloud-and-platforms/releasing-safely.mdx))

</details>

**3.** During an incident, somebody opened a port by hand in the cloud console. The code for the
infrastructure does not know it. What will happen? How do you notice it earlier, and what do you do then?

<details>
<summary>Answer</summary>

The next plan shows a difference, and the next person's harmless change closes the port again, perhaps at
noon.

Let a plan run every night and report differences. Then decide: if the repair was right, it goes into the code
until the plan is empty. If it was not, apply the code again and ask how it was possible. If another program
changes the value all the time, tell the tool to leave this one property alone. In the long run, people may
look in production, and only the pipeline may change. An emergency account that raises an alarm remains.

([Infrastructure as code](../../learn/cloud-and-platforms/infrastructure-as-code.mdx))

</details>

**4.** A large feature takes four weeks, but every day the work goes into the shared code. How does that work
without customers seeing half of it? What happens if nobody cleans up after that?

<details>
<summary>Answer</summary>

A feature flag keeps the new part switched off. If the flag service does not answer, the old behavior applies.
Later you switch it on in steps, and the same customer always gets the same answer.

After that, the flag and the old code must go. Six forgotten flags allow 64 combinations, and nobody tests
them all. The worst idea is to use an old name again: at Knight Capital in 2012, that woke up old code, and
the company lost more than 460 million dollars. So each flag gets an owner and an end date when it is created.
A branch of four weeks avoids the flag, and brings the conflicts at the end instead.

([Feature flags](../../learn/cloud-and-platforms/feature-flags.mdx))

</details>

## Level 2: Apply

**5.** 8 changes a day reach the shared code. Assume that each conflicts with yours with a chance of 1%. How
likely is at least one conflict after 5 days, and after 15? Why is the real number probably worse?

<details>
<summary>Answer</summary>

5 days are 40 changes: 1 − 0.99⁴⁰ = 33%. 15 days are 120: 1 − 0.99¹²⁰ = 70%.

In reality, your own branch grows too, so there is more that can collide. And Git reports only changes of the
same lines. If one person changes a rule for rounding and another one uses the old rule in a second file, only
a test of the combined code shows it. Bring in small parts at least once a day. If your tests are slow or fail
by chance, repair that first. Without good tests, daily merging only spreads errors faster.

([DevOps and small changes](../../learn/cloud-and-platforms/devops-lifecycle-and-source-control.mdx))

</details>

**6.** A shop gets 40 requests a second. A canary receives 5%. According to the table in the lesson, you need
2,210 requests to notice five times as many errors, and 18,130 for twice as many. How long does each take?
What do you do for the second one?

<details>
<summary>Answer</summary>

5% are 2 a second. 2,210 requests take about 18 minutes, 18,130 about two and a half hours.

For the finer question, increase to 25% when the first step has passed. Then there are 10 a second, and 18,130
requests take 30 minutes. So a small step finds large errors and hits few people, and a larger one finds
smaller errors. Set the rule in requests and not in minutes, because at night twenty minutes prove almost
nothing. Very small deteriorations will pass in any case. The alarms on the service level are for them.

([Rolling, blue-green and canary releases](../../learn/cloud-and-platforms/releasing-safely.mdx))

</details>

**7.** A company thinks about a platform team of 4 people (220 working days each). A product team starts 2
services a year, and each saves 6 days. It also looks after 5 services, with 3 days saved for each. From how
many teams on is it worth it? What does this calculation leave out?

<details>
<summary>Answer</summary>

For each team 2 × 6 + 5 × 3 = 27 days a year. The platform team costs 4 × 220 = 880 days. 880 ÷ 27 = 32.6, so
from 33 teams on.

It leaves out the waiting. If a service goes live three weeks earlier, that can be worth more than all the
days. It also leaves out errors that no longer happen, and on the other side the effort of moving to the
platform. With 8 teams, a good template, a ready-made service and one responsible person are enough. The
number of teams at a famous company is no argument for yours.

([Platform engineering](../../learn/cloud-and-platforms/platform-engineering.mdx))

</details>

**8.** A pipeline holds a cloud key that has been valid for years, uses foreign helpers by tag, and runs
without scanners. The security department wants to buy three scanners. What do you do first?

<details>
<summary>Answer</summary>

Get rid of the key. The pipeline proves its identity and gets access for minutes, bound to one repository and
to the protected environment for production. Try whether another branch is really refused. This takes away the
largest possible damage.

Then give each job only what it needs, and fix helpers by their full commit number, since a tag can be moved
to malicious code. After that, a second person for changes to the code and to the pipeline. Scanners are
useful, but they come later: they find weaknesses in your program and do not help when a helper steals the
key. They also run in the same pipeline.

([Secure delivery](../../learn/cloud-and-platforms/secure-delivery.mdx))

</details>

## Level 3: Architect

**9.** Today a person approves each release, usually within ten seconds. A developer suggests releasing
automatically. The manager says: “Then nobody is responsible.” How do you decide?

<details>
<summary>Answer</summary>

Ten seconds means that nobody reads. The approval gives a feeling of safety and costs waiting time.

It may go if something better takes its place: tests that you trust, a small first step with a comparison, an
automatic way back, and an alarm that reaches the team. Try for a month what would have happened without the
approval. Did it ever stop an error? Responsible is the team that brought in the change and gets the alarm. If
a rule demands a second person, the review of the code can often be this proof. For a change of the database
that cannot be reversed, keep the person.

([Delivery pipelines](../../learn/cloud-and-platforms/delivery-pipelines.mdx) and [Rolling, blue-green and canary releases](../../learn/cloud-and-platforms/releasing-safely.mdx))

</details>

**10.** With GitOps, an agent keeps the cluster as Git describes it. At three in the morning, the person on
call goes back to the old version in the cluster by hand, and a minute later the bad one is there again. What
went wrong? What should be written in the instructions?

<details>
<summary>Answer</summary>

The agent did its job. Git still asked for the bad version. The way back leads through Git: undo the change
there, and the agent installs the old one.

If that is too slow, pause the agent, repair by hand, write the same into Git, and switch the agent on again.
This must be in the instructions and be practiced. The same fight takes place in daylight when Git demands
three copies and the autoscaler wants eight. Each field needs exactly one owner. Switching off the automatic
correction forever would bring back the old state in which nobody knows what is running.

([GitOps](../../learn/cloud-and-platforms/gitops.mdx))

</details>

**11.** A security lead wants each finding of each scanner to stop the change. After two weeks, there are 50
findings for each change. What do you suggest?

<details>
<summary>Answer</summary>

A check that always says no is soon bypassed. Stop only if the finding is almost certainly right, is really
dangerous, and can be repaired by the author in this change. A key in the code always stops it. A weakness in
a library does if it is serious, can be reached, and a repair exists.

Everything else becomes a task with an owner and a date. Introduce each check first as a report, clear up the
old findings, and then switch it on. Each exception ends on a date. Also check every day what is already
running, because a library can become known as weak without any change. And no scanner notices that a customer
can see other people's invoices.

([Secure delivery](../../learn/cloud-and-platforms/secure-delivery.mdx))

</details>

**12.** A director wants two things by the end of the year: each team deploys daily, and all use the new
template for services. What will happen? What do you suggest instead?

<details>
<summary>Answer</summary>

Teams will cut one release into three, and the number will be right. They will use the template and build
detours beside it. A measure that becomes a target stops measuring.

Look at speed and failures together, for each service, compared with its own past. Then ask where changes
wait. For the template, the question is whether teams choose it although they need not. If they do not, sit
down beside two of them and watch. Only a few rules should be binding, such as a record of each change in
production, and the template is then the easiest way to comply. Also check what it copies and what it only
refers to, or a repair will later need forty changes.

([Measuring delivery](../../learn/cloud-and-platforms/delivery-metrics.mdx) and [Platform engineering](../../learn/cloud-and-platforms/platform-engineering.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: do [Lab 15: Create an infrastructure module and run static checks](../labs/lab-15-infrastructure-module-and-static-checks.md), and add a rule that stops a plan if it
  would delete data.
- 6 to 9: read the lessons behind the answers you missed. [Lab 13: GitOps reconciliation with a local Git repository](../labs/lab-13-gitops-reconciliation.md) shows what happened in question 10.
- Under 6: begin with [DevOps and small changes](../../learn/cloud-and-platforms/devops-lifecycle-and-source-control.mdx) and [Delivery pipelines](../../learn/cloud-and-platforms/delivery-pipelines.mdx), and draw the way of a change in a
  project that you know.
