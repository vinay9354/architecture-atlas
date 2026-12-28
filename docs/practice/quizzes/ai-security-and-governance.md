---
title: "Quiz: AI evaluation, observability, security, safety, and governance"
description: "Twelve self-assessment questions across three levels for AI evaluation, observability, security, and governance, with hidden answers and links back to the pages."
sidebar_label: "Quiz: AI security and governance"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). The quiz covers testing, watching,
protecting and governing systems with language models. Questions about attacks are about defense only. Numbers are
assumptions.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** An assistant names its source, every sentence is supported by that source, and the answer is still
wrong. How can that be? Which test finds it, and which does not?

<details>
<summary>Answer</summary>

The search returned an old version of the rule, and the model repeated it faithfully. So the answer is
grounded, but not correct.

A test for groundedness compares the answer only with the passages that were found. It needs no prepared
solution, so it also works on real traffic, but here it says “all is well”. The mistake shows up with a
prepared case that states the expected fact, such as “10 days”. Look at the search separately as well: was the
right passage among the results? Else you will improve the prompt although the index is out of date.

([AI evaluation](../../learn/generative-ai/ai-evaluation.mdx))

</details>

**2.** When looking for an error, the full text of the questions and answers would be a great help. Why should
it still not be in the normal traces? What do you store instead, and what do you do if you need the text?

<details>
<summary>Answer</summary>

People write names and illnesses into a chat, and many employees can open traces. For most errors, numbers are
enough: the versions of prompt, model and index, the numbers of the passages, the token counts.

If you need the text, remove personal data before you store it, keep it in a separate place for a short time,
and record who reads it. Hiding it on the screen comes too late, since it is already in the database and in
the backups. Test the removal with an invented customer whose name must never appear. And if this store fails,
the customer still gets an answer.

([AI observability](../../learn/generative-ai/ai-observability.mdx))

</details>

**3.** A developer downloads a free model from the internet and wants to use it tomorrow. Which two dangers
are in the file? What do you write down about it?

<details>
<summary>Answer</summary>

First, the file itself can contain code that runs when it is opened. Choose a format that holds only numbers,
and open unknown files in an isolated place. Second, the model may behave differently from its description,
perhaps only when a certain word appears. So test it with your own cases.

Write down source, exact version, fingerprint, license, what is known about the training data, your test
results and an owner. Treat it like a program library from a stranger. “Many people use it” is not a check.
And never load “the latest version” automatically, because one day it is another model.

([Protecting models and their data](../../learn/generative-ai/attacks-on-models-and-data.mdx))

</details>

**4.** The OWASP list for language models, the NIST framework, ISO/IEC 42001 and the EU AI Act: which question
does each one answer? Someone says, “We have the ISO certificate, so our model is safe.” What do you reply?

<details>
<summary>Answer</summary>

OWASP: which weaknesses should this design withstand? NIST: what should an organization do about AI risk?
ISO/IEC 42001: is AI managed in an orderly way here? The AI Act: what does the law in the European Union
demand?

The certificate speaks about the management, and only for the scope written on it. It does not say that a
certain model answers correctly, and it does not replace the law. “We comply with OWASP” is just as wrong,
because nobody can comply with a list of weaknesses. Say which ones you have checked, and in which edition.

([Managing AI risk](../../learn/generative-ai/ai-risk-frameworks.mdx))

</details>

## Level 2 — Apply

**5.** A set has 400 questions. The old version answers 360 correctly, the new one 352. In detail, the new
version repaired 5 answers and broke 13. Is it worse? What do you do before you decide?

<details>
<summary>Answer</summary>

It is 2 points lower, 88% instead of 90%. But only the 18 answers that changed say anything about the
difference. If both versions were equally good, a split at least as uneven as 5 to 13 would still happen in
about one of ten cases. So you have not proved that it is worse, nor that it is as good.

Read the 13 broken answers. If they are all about one topic, you know what to repair. If one of them belongs
to the cases that must pass, the release stops, whatever the average says. Comparing only 90 with 88 leaves
out all of this.

([AI evaluation](../../learn/generative-ai/ai-evaluation.mdx))

</details>

**6.** A model shall judge answers. For a test, it and people mark the same 250 answers. People find 190 good
and 60 bad. Of the good ones, the judge calls 180 good; of the bad ones, it calls 36 bad. How often do they
agree? May the judge guard the release?

<details>
<summary>Answer</summary>

They agree on 180 + 36 = 216 of 250, which is 86%. That sounds fine. But the judge found only 36 of the 60 bad
answers. It misses four out of ten, and finding bad answers is its job.

It may help you to compare two versions. It may not guard the cases that must pass. Check those with code or
with people. A total like 86% is misleading whenever most answers are good: a judge that always says “good”
would reach 76% here. If you change the judge or its rules, compare it with people again.

([AI evaluation](../../learn/generative-ai/ai-evaluation.mdx))

</details>

**7.** One million input tokens cost 1 euro, one million output tokens 4 euros. A search answers 8,000
questions a day with 2,000 tokens in and 300 out. An agent handles 2,000 tasks with 15,000 in and 1,000 out.
What does each cost a day? What must your records contain to show this?

<details>
<summary>Answer</summary>

A question costs 0.002 + 0.0012 = 0.0032 euros, so 25.60 a day. A task costs 0.015 + 0.004 = 0.019 euros, so
38 a day. A fifth of the requests causes 60% of the cost.

The provider's bill shows only the sum. So each call carries the feature, the team, the model and the version
of the prompt. The customer number does not belong in a metric, because each value becomes a series of its
own; put it into the trace, if anywhere. Take the token counts from the provider's answer. And do not count
twice: the step of the agent may already contain the sum of its calls.

([AI observability](../../learn/generative-ai/ai-observability.mdx))

</details>

**8.** On a scale from 1 to 5, a risk has likelihood 3 and harm 5: a planted text makes an agent propose a
wrong payment. Approval by a person lowers the likelihood to 2. A daily limit would lower the harm to 3. The
company accepts 6 at most. What do you decide?

<details>
<summary>Answer</summary>

Without protection it is 3 × 5 = 15, with approval 2 × 5 = 10. That is still too much, so somebody must decide
something. With the daily limit it is 2 × 3 = 6, which is allowed.

Look at what each measure does. Approval makes the event rarer, and a limit makes it less harmful when it
happens anyway, for example because a tired person clicks “yes”. Do not argue long about 2 or 3. The numbers
only serve to compare. What counts is the sentence behind them, the owner, and a proof that the limit works.

([Managing AI risk](../../learn/generative-ai/ai-risk-frameworks.mdx))

</details>

## Level 3 — Architect

**9.** A company sells software that sorts job applications with a language model from a large provider. “The
provider takes care of the law,” says the manager. What do you say about the EU AI Act? What do you build now,
although the strict duties apply only later?

<details>
<summary>Answer</summary>

The purpose decides, not the technology. Choosing applicants is on the list of high-risk uses. The company
offers the system under its own name, so it is the provider of this system, with most of the duties. The maker
of the general model is not.

As of December 2026, these duties apply from 2 December 2027. Build in now what is hard to add later: a record
of each ranking with all versions, a person who can really change the result, tests for different groups of
applicants, and documentation from the build. Ask the lawyers early whether the product must rank people at
all. A tool that only sorts documents into a common form may fall under other rules.

([The EU AI Act for architects](../../learn/generative-ai/eu-ai-act.mdx))

</details>

**10.** All charts are green, but customers get answers that are not supported by the documents. Which target
was missing? 300 answers are checked each day, and 95% shall be supported, over 7 days. How many may fail?
Whom does the alarm wake?

<details>
<summary>Answer</summary>

There was a target for errors and speed, and none for quality. Of 7 × 300 = 2,100 checked answers, 105 may
fail.

It wakes nobody. The number comes from a small sample, arrives late and jumps around, and nobody could repair
it at three in the morning. If it is missed, a ticket is opened, and there are no new releases of prompt or
model until it is clear why. Take the sample at random. If you mix in suspicious cases, you find causes, but
the percentage is no longer true. Watch also how often the search finds no good passage. That moves first.

([AI observability](../../learn/generative-ai/ai-observability.mdx))

</details>

**11.** An assistant suddenly recommends a strange website. How do you find the cause? What should you have
built before this day? How did the text get in?

<details>
<summary>Answer</summary>

Compare the traces of the bad answers. If they all used the same page of the wiki, take this page out of the
index, see who changed it and what else this person changed, and add the case to your tests.

To do that within minutes you need switches: turn off a tool, allow only reading, remove everything from one
source, go back to an older index or prompt. Try them once before you need them. The text probably got in by
the easiest way: someone was allowed to write where the assistant reads. “It is internal” is no protection,
because a ticket contains what a customer wrote.

([Protecting models and their data](../../learn/generative-ai/attacks-on-models-and-data.mdx))

</details>

**12.** An assistant shall read incoming mail, look up the customer's data and answer by itself. The security
team suggests a filter that detects planted instructions. Is that enough? How would you build it?

<details>
<summary>Answer</summary>

No. Researchers who adapted their attacks got past most published defenses of this kind. Use the filter as an
extra, and ask what a fooled model could do. Here everything comes together: text from strangers, private data
and a way to send something out.

Separate the parts. One model reads the mail, has no tools and returns only fixed fields. Another one decides
and never sees the raw text. Code checks each access with the rights of this one customer, and the answer goes
only to the address that is stored for them. Whatever cannot be undone is approved by a person who sees the
exact content. Then test the walls with a model that obeys every order.

([AI safety and security](../../learn/generative-ai/ai-safety-and-security.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: see in [Lab 24: Test prompt injection and demonstrate layered defenses in a safe toy application](../labs/lab-24-prompt-injection-defenses.md) which wall stops
  which attack, and take one wall away.
- 6 to 9: read the lessons behind the answers you missed. Then build a test set with rules for a release in
  [Lab 25: Compare model outputs using a small, versioned evaluation dataset](../labs/lab-25-versioned-evaluation-dataset.md).
- Under 6: start with [AI evaluation](../../learn/generative-ai/ai-evaluation.mdx) and [AI safety and security](../../learn/generative-ai/ai-safety-and-security.mdx). Look at one recorded task in [Lab 23: Record agent traces, token use, latency, and estimated cost](../labs/lab-23-agent-traces-tokens-and-cost.md)
  in between.
