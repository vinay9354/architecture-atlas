---
title: "Quiz: Deep learning, ML lifecycle, and MLOps"
description: "Twelve self-assessment questions across three levels for deep learning, the ML lifecycle, and MLOps, with hidden answers and links back to the pages."
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). Many questions follow a model
that predicts when a parcel arrives, for an invented shop with twelve carriers. All numbers are assumptions.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** For a long time, the first layers of deep networks hardly learned anything. Why? Calculate what is left
of the signal after eight sigmoid layers. What does ReLU change?

<details>
<summary>Answer</summary>

Training sends the mistake backward and multiplies one slope after another. A sigmoid has a slope of at most a
quarter, so after eight layers at most 0.25 × 0.25 × … = 0.000015 of the signal is left. The first layers get
almost no correction.

ReLU has a slope of exactly 1 for positive sums, so nothing is lost there. More data or a longer training
would not have solved this. Shortcuts around layers and normalization between them help as well.

([How neural networks learn](../../learn/ai-and-machine-learning/deep-learning.mdx))

</details>

**2.** A model for delivery times learns only from parcels that were sent at least 14 days ago. A colleague
wants fresher data and suggests taking all parcels that have arrived by yesterday. What goes wrong?

<details>
<summary>Answer</summary>

Of the parcels sent last week, only the quick ones have arrived. The slow ones are still on their way and are
missing from the examples. The model learns that deliveries are faster than they really are, and it promises
too much.

The data looks complete, because every row has an answer. That is why the mistake is easy to make. After 14
days nearly all parcels have arrived. Count those that have not, and do not drop them silently.

([From a business question to a model in use](../../learn/ai-and-machine-learning/ml-lifecycle.mdx))

</details>

**3.** The error of a model rises. What is the difference between data drift, concept drift and broken data?
Which of them do you see at once, and why must you still watch the real results?

<details>
<summary>Answer</summary>

Data drift: the inputs look different, for example more parcels go abroad. Concept drift: the same inputs lead
to another result. Broken data: the world is the same, but a feed is faulty.

Moved and impossible inputs can be seen at once. Concept drift may show in no input at all, so only the real
results prove it, and they come days later. Training again is the reflex, but it is wrong for broken data:
repair the feed, or you build a broken model.

([When a model gets worse](../../learn/ai-and-machine-learning/model-drift.mdx))

</details>

**4.** A training step takes 1,000 ms on one machine. Eight machines share the examples and need 75 ms for
each step to average their slopes. How much faster is the training? What is this method called, and when does
it not help?

<details>
<summary>Answer</summary>

Each machine calculates for 1,000 ÷ 8 = 125 ms. With the exchange, a step takes 200 ms. That is five times as
fast, and you pay for eight machines.

This is data parallelism: every machine has the whole model and works on a part of the examples. It does not
help if the model itself is too large for one machine. Then the model must be cut into pieces, which is model
parallelism. Before either of them, try one larger machine.

([Serving predictions](../../learn/ai-and-machine-learning/ml-infrastructure.mdx))

</details>

## Level 2 — Apply

**5.** A model shall predict which customers will leave next month. In the test it is excellent, in real use
poor. The rows were shuffled before they were divided, each customer appears in several months, and one column
is “reason for the last call”, filled in by the support team at the end of a contract. Find the mistakes.

<details>
<summary>Answer</summary>

The column leaks the answer: it gets its value only when a customer leaves. At the moment of the prediction it
is empty. The shuffling leaks as well. The same customer is in training and in the test, and the model has
already seen later months.

Divide by time, keep each customer in one pile, and ask for each column when its value is known. A better
model would not help. A result that is too good is the sign to look for a leak.

([Testing a model honestly](../../learn/ai-and-machine-learning/testing-a-model.mdx))

</details>

**6.** At training, the values of a feature lay in four ranges with shares of 40%, 35%, 20% and 5%. Last week
they were 30%, 35%, 25% and 10%. Calculate the population stability index. Do you raise an alarm?

<details>
<summary>Answer</summary>

Each term is the change times the logarithm of new divided by old: −0.10 × ln(0.75) = 0.029, then 0, then 0.05
× ln(1.25) = 0.011, and 0.05 × ln(2) = 0.035. The sum is 0.075.

Many teams look at 0.1 and act at 0.2, so there is no alarm. These limits are habits. Compare them with weeks
in which your model really got worse. With sixty such checks a week, some cross a line by chance, so wait
until a value stays high two weeks in a row.

([When a model gets worse](../../learn/ai-and-machine-learning/model-drift.mdx))

</details>

**7.** A service makes one prediction at a time. It calculates for 10 ms and waits 60 ms for features from a
database. On a sale day, 210 requests a second arrive. How many machines does it need at least? Why does
autoscaling on processor load fail?

<details>
<summary>Answer</summary>

One prediction takes 70 ms, so one machine manages about 14 a second. 210 × 0.070 = 14.7, so at least 15
machines, and more to have room.

A completely full machine calculates only 10 of every 70 ms: its processor shows 14%. A rule that adds
machines above 70% never starts, and the queue grows. Scale on the requests in progress. Better still, let one
machine handle several requests while others wait, or shorten the wait. That saves more than a faster model.

([Serving predictions](../../learn/ai-and-machine-learning/ml-infrastructure.mdx))

</details>

**8.** A new model competes with the one in use. Error in hours, new and old: carrier A 6.9 and 7.0, B 8.8 and
9.0, C 11.5 and 11.0, K 13.0 and 15.0, all twelve 8.87 and 9.17. The promise of the carriers is wrong by 14.5
in total, and by 11.0 for K. The rules: 2% better than the old model, 15% better than the promise, no carrier
more than 5% worse. What happens?

<details>
<summary>Answer</summary>

8.87 is below 0.98 × 9.17 = 8.99, and below 0.85 × 14.5 = 12.33. Carrier C may be at most 11.0 × 1.05 = 11.55,
and 11.5 is just below. All three rules are met.

It does not go to all customers now. First it predicts for live parcels without showing anything, then for a
small share of the parcels. Carrier K keeps the promise, because 11.0 is still better than 13.0. The better
total hides that. The limits were chosen before the result was known, and must not be moved for a close case.

([Releasing a new model safely](../../learn/ai-and-machine-learning/mlops.mdx))

</details>

## Level 3 — Architect

**9.** A shop gets 300 photos of damaged parcels a day and wants to sort them into five kinds of damage. It
has 2,000 photos that people have already sorted. Which way do you choose?

<details>
<summary>Answer</summary>

Take a network that somebody has trained on a large collection. Let it turn each photo into a list of numbers,
an embedding, and train a small model on those with the 2,000 examples. If that is not good enough, go on
training the network itself.

Training a network from zero needs far more photos, and most of what it learns first is general. A cheaper
test comes before all of this: use a ready-made network as it is. Check it on your own dark and blurred
photos, check its license, and store its version, because embeddings of two versions cannot be compared.

([Networks for images, sequences and text](../../learn/ai-and-machine-learning/neural-network-types.mdx))

</details>

**10.** Customer service wants to know which parcels will lead to the question “Where is my order?”, so that
it can write to these customers first. Plan the model from the decision to its end.

<details>
<summary>Answer</summary>

Decision: whom do we write to today? Success: fewer such questions for 1,000 orders, not a smaller error.
Baseline: write to everybody whose parcel is later than promised. A list calculated once each night is enough,
since nobody waits for it.

The trap: a customer who gets a message no longer asks, so the next model learns that such parcels cause no
questions. Write down who got a message, and leave a small random share without one, if that is acceptable.
And say today under which condition you will switch the model off.

([From a business question to a model in use](../../learn/ai-and-machine-learning/ml-lifecycle.mdx) and [When a model gets worse](../../learn/ai-and-machine-learning/model-drift.mdx))

</details>

**11.** A service that calculates delivery dates runs on two machines all month, 1,460 processor hours. On
average they are 3% busy. The same calculation as one job each night takes about 12.5 hours a month. Should
you switch the service off?

<details>
<summary>Answer</summary>

Ask first who needs a value within seconds of a scan. If the page changes a date only when the prediction
moves by a day, an hourly or nightly job may do. What costs money here is being ready, not calculating, so a
faster model saves nothing.

Between the two ways are others: a job every hour, or the model as a library inside the program that handles
the scans. Then both are released together. If you keep the service and the nightly job, store with each value
the time of its inputs. Otherwise the job replaces a newer date with an older one.

([Serving predictions](../../learn/ai-and-machine-learning/ml-infrastructure.mdx))

</details>

**12.** A shop wants to show recommendations that depend on what the visitor has just looked at. At the peak,
185 requests a second arrive, and each needs features from a database. Design the service, including the day
on which it fails.

<details>
<summary>Answer</summary>

The input exists only now, so it must be calculated on request. The service mostly waits for the database, so
scale on requests in progress. New machines need time to load the model, so keep enough running for a sudden
jump.

Give the call a short time limit and a default: the best sellers. The page never waits for a recommendation.
Only known services may call the model, and they get product numbers without scores, since many answers would
let somebody copy it. Leave a small random share of visitors without its influence, or it will only learn what
it has shown itself.

([Serving predictions](../../learn/ai-and-machine-learning/ml-infrastructure.mdx) and [When a model gets worse](../../learn/ai-and-machine-learning/model-drift.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: see how such a model decides within milliseconds in [Case study 13: Real-time fraud detection pipeline](../../case-studies/real-time-fraud-detection-pipeline.md).
- 6 to 9: read the lessons behind the answers you missed. Then calculate the two tables in [When a model gets worse](../../learn/ai-and-machine-learning/model-drift.mdx) and [Releasing a new model safely](../../learn/ai-and-machine-learning/mlops.mdx) again on paper.
- Under 6: start with [From a business question to a model in use](../../learn/ai-and-machine-learning/ml-lifecycle.mdx) and [Testing a model honestly](../../learn/ai-and-machine-learning/testing-a-model.mdx), and come back to [How neural networks learn](../../learn/ai-and-machine-learning/deep-learning.mdx) after that.
