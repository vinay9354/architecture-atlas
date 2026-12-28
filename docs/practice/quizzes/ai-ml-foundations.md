---
title: "Quiz: AI and machine learning foundations"
description: "Twelve self-assessment questions across three levels for AI and ML foundations, with hidden answers and links back to the pages."
sidebar_label: "Quiz: AI and ML foundations"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). The examples are parcels, flats
and support messages. Everything you need for a calculation is in the question, and the numbers are invented.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** A table holds the average delivery time for each carrier and weekday, calculated from past parcels. Why
is that machine learning, while the rule “add two days at weekends” is not? What do both need before you use
them?

<details>
<summary>Answer</summary>

The numbers in the table come from examples with known answers, and they are used for new parcels. A person
wrote the rule from what they know. What counts is where the behavior comes from, not how complicated it is.

Both need a comparison with the simplest way you have, on the same cases: here the promise of the carrier. A
model that is wrong by 9 hours sounds good until you learn that the promise is wrong by 8.

([When a computer should learn from examples](../../learn/ai-and-machine-learning/learning-paradigms.mdx))

</details>

**2.** Supervised, unsupervised and self-supervised learning differ in one point. Which one? Why can the third
use so much more data, and what does that do for a team with only 2,000 examples of its own?

<details>
<summary>Answer</summary>

They differ in where the feedback comes from. Supervised: past cases with the right answer. Unsupervised: no
answers, only groups and odd cases. Self-supervised: the data hides a part of itself and guesses it, such as a
missing word.

Nobody has to write labels for the third kind, so it can learn from enormous amounts of text or images. The
team takes such a model and adapts it with its 2,000 examples, which is called transfer learning. Finding
groups in the 2,000 would not help if you already know the classes you want.

([When a computer should learn from examples](../../learn/ai-and-machine-learning/learning-paradigms.mdx))

</details>

**3.** Near the station, each extra square meter of a flat costs more than elsewhere. Why does a simple line
miss this, while a tree finds it? What can the tree not do?

<details>
<summary>Answer</summary>

A line gives a square meter one fixed value, near the station or not. A tree first asks “station near?”, then
splits each group by its own best question. So it handles effects that depend on each other.

But a tree answers with averages of what it has seen. For a flat larger than all in the examples, it gives the
price of the largest group it knows. If it may go on splitting, it learns every odd price by heart. Many small
trees, each of which corrects the ones before, are usually better than one large tree.

([Learning from tables with lines, trees and groups](../../learn/ai-and-machine-learning/classical-machine-learning.mdx))

</details>

**4.** Ana looked at 1 flat and 2 houses, Ben at 10 flats and 20 houses, Cleo at 2 houses and 5 farms. Who is
most like Ana? Why do cosine similarity and distance give different answers?

<details>
<summary>Answer</summary>

By cosine similarity it is Ben, with exactly 1.00: the mix is the same, and only the direction counts. By
distance it is Cleo, because Ben has looked ten times as often.

Neither is wrong. The first asks “same kind?”, the second “same kind and same amount?”. Recommendations
usually need the first. The cosine cannot tell a visitor who came once from a fan, and it does not exist for
somebody who has looked at nothing. For a distance, bring the features to one scale first.

([The mathematics behind machine learning](../../learn/ai-and-machine-learning/math-for-machine-learning.mdx))

</details>

## Level 2 — Apply

**5.** Of 1,000 parcels, 100 are late. A model raises 150 warnings, and 80 of them are right. Calculate
accuracy, precision and recall. Which number would you not put into the report alone?

<details>
<summary>Answer</summary>

False alarms: 150 − 80 = 70. Missed: 20. Right without a warning: 900 − 70 = 830. Accuracy: (80 + 830) ÷ 1,000
= 91%. Precision: 80 ÷ 150 = 53%. Recall: 80 ÷ 100 = 80%.

Accuracy alone is misleading. A model that never warns reaches 90% and catches nothing. Precision is what the
people see who get the warnings, and recall is what those feel who were not warned.

([Precision, recall and the threshold](../../learn/ai-and-machine-learning/precision-and-recall.mdx))

</details>

**6.** A model has one weight w and predicts 2 × w. The right answer is 6, and the loss is the squared error.
Start at w = 1, where the slope is −16. Do one step with a learning rate of 0.1, and one with 0.3. What do you
see in the training report if the rate is too large?

<details>
<summary>Answer</summary>

At the start the model says 2, and the loss is 16. With 0.1, w moves by 1.6 to 2.6. The model says 5.2, and
the loss falls to 0.64. With 0.3, w moves by 4.8 to 5.8. The model says 11.6, and the loss rises to 31.4.

The direction was right both times, but the second step jumped over the goal. In a report, the loss grows from
step to step and finally says “NaN”. More training makes it worse. Take a smaller rate, and check whether one
input is much larger than the others.

([The mathematics behind machine learning](../../learn/ai-and-machine-learning/math-for-machine-learning.mdx))

</details>

**7.** With a threshold of 0.4, a model finds 85 of 100 late parcels and raises 120 false alarms. With 0.6 it
finds 60 and raises 25. A missed parcel costs 10 euros. A false alarm costs 1 euro if a message goes out, and
6 euros if a person calls the carrier. Which threshold do you take in each case?

<details>
<summary>Answer</summary>

Message: at 0.4 it is 15 × 10 + 120 × 1 = 270 euros, at 0.6 it is 40 × 10 + 25 × 1 = 425. Take 0.4. Person:
150 + 720 = 870 against 400 + 150 = 550. Take 0.6.

It is the same model both times. The right threshold depends on what is done with the answer, so whoever owns
the process sets it. Leaving it at 0.5 because that is the default is right only if both mistakes cost the
same.

([Precision, recall and the threshold](../../learn/ai-and-machine-learning/precision-and-recall.mdx))

</details>

**8.** A model finds 80 of 100 late parcels and rings falsely for 5% of the punctual ones. Now it is used for
a better carrier, where only 50 of 10,000 parcels are late. How many of its warnings are right? Has the model
become worse?

<details>
<summary>Answer</summary>

Right warnings: 80% of 50 = 40. False alarms: 5% of 9,950 = about 500. So 40 of 540 warnings are right, or 7%.

The model is as good as before. There are simply many more punctual parcels that can cause a false alarm.
Fraud and rare diseases have the same problem. An impressive area under the ROC curve hides it, because that
curve is the same for both carriers. For rare events, ask for precision and recall.

([Precision, recall and the threshold](../../learn/ai-and-machine-learning/precision-and-recall.mdx))

</details>

## Level 3 — Architect

**9.** A warehouse wants “an AI” that decides how many extra people to book for each shift. Which parts does
the solution have, and which of them need machine learning?

<details>
<summary>Answer</summary>

Two questions hide in this wish. How much work will there be? That can be learned from past days, with the
weekday, the season and planned sales as features. Begin with the same week of last year, and stop if that is
good enough.

How many people do we book? That is a search for the best plan under limits you can write down: hours, costs,
rules for shifts. An optimizer does it, because there is no right answer in the past to learn from. Around
both stand rules, such as a minimum number of people. One large model for everything could explain none of its
plans.

([When a computer should learn from examples](../../learn/ai-and-machine-learning/learning-paradigms.mdx))

</details>

**10.** 100,000 support messages are waiting to be sorted to eight teams. For 2,000 of them the right team is
known. How do you build this, and what happens with messages for which the model is unsure?

<details>
<summary>Answer</summary>

Use a text model that somebody has already trained, and adapt it with the 2,000 examples. Hold back a part of
them for the test, and look at each team separately, because a small team disappears in the total.

The model gives a number, and you draw the lines. Above a high value the message goes straight to the team, in
the middle a person decides, and the decision becomes a new example. Check first that the numbers mean what
they say: of 200 messages with a value around 0.8, about 160 should be right. A rule stays in front for clear
cases, such as a form with a fixed subject.

([When a computer should learn from examples](../../learn/ai-and-machine-learning/learning-paradigms.mdx) and [Precision, recall and the threshold](../../learn/ai-and-machine-learning/precision-and-recall.mdx))

</details>

**11.** A vendor offers a model against fraud: “accuracy 99.5%, AUC 0.95”. In your shop, 3 of 1,000 payments
are fraud. Which questions do you ask?

<details>
<summary>Answer</summary>

Accuracy first: a model that never warns has 99.7% in your shop, so 99.5% proves nothing. Then: under which
curve is the area? For rare events, only the precision-recall curve shows how many alarms are false.

Ask for the table with four numbers, at the threshold you would use, on your own payments. How many alarms a
day does that make, and who handles them? How did they find out about fraud that raised no alarm? Whoever
checks only the alarms never learns what was missed, so a small random sample of the others must be checked as
well.

([Precision, recall and the threshold](../../learn/ai-and-machine-learning/precision-and-recall.mdx))

</details>

**12.** Boosted trees predict delivery times from a table with twenty columns. A colleague wants to replace
them with a neural network, “because we have a lot of data”. What do you answer?

<details>
<summary>Answer</summary>

Much data alone is no reason. The input is a table whose columns people can name, and there trees are hard to
beat. They run on ordinary processors, and it is easier to say why they gave an answer. A better column, such
as “hours since the last scan”, often brings more than another method.

Agree to a fair test: the same later month, compared for each carrier, with the cost of running both. A
network becomes interesting when the input is something for which nobody can name the columns, such as photos
of labels or free text.

([Learning from tables with lines, trees and groups](../../learn/ai-and-machine-learning/classical-machine-learning.mdx) and [How neural networks learn](../../learn/ai-and-machine-learning/deep-learning.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: go on with the [quiz on deep learning and
  MLOps](./deep-learning-ml-lifecycle-and-mlops.md).
- 6 to 9: read the lessons behind the answers you missed. Then fill in the table with four numbers in
  [Precision, recall and the threshold](../../learn/ai-and-machine-learning/precision-and-recall.mdx) for
  another threshold.
- Under 6: start with [When a computer should learn from examples](../../learn/ai-and-machine-learning/learning-paradigms.mdx). After that, calculate every number in
  [The mathematics behind machine learning](../../learn/ai-and-machine-learning/math-for-machine-learning.mdx)
  by hand.
