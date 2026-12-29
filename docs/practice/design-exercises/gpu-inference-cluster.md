---
title: "Exercise: design a GPU inference cluster"
description: "Decide with numbers whether a shop should run its own language model on GPUs, and design the cluster for the day when the answer is yes. With hints, a rubric and a case study to compare with."
sidebar_label: "Exercise: GPU inference cluster"
level: advanced
minutes: 60-75
checked: 2026-12-29
---

Buying tokens costs money for each answer. Owning GPUs costs money for each hour, busy or not. Your task has two halves: design a small cluster that
would work, and find out whether anybody should build it.

## The problem

[AtlasMart](../../case-studies/atlasmart.md) is a fictional online shop in one cloud region in the EU, with 400 support agents. Two assistants help them:

- The **knowledge assistant** answers 10,000 questions a day from the shop's documents.
- The **agent assistant** works through 3,000 tasks a day and calls the model three times for each.

All calls go through an internal [model gateway](../../learn/generative-ai/model-gateway.mdx) to a provider that processes them in the EU. The head of technology asks the platform team to
examine a model of their own, with open weights, on GPUs in the same region. The reasons: control over versions, prompts that stay in the house, and the expectation of growth.

Five engineers would run the cluster. None of them has run GPUs before. Two more look after models and their tests. Until the numbers say otherwise, the
provider stays.

## Your task

**Time:** 50 minutes, alone. See [how to work](./index.md#how-to-work-on-an-exercise). Produce:

- the tokens per second at the peak, and the number of GPUs;
- a check whether the conversations fit into the memory;
- a diagram, and the way of a request when the cluster is full or broken;
- a signal for adding copies, and a plan for the minutes until a new one is ready;
- the way of a new model version to the users, and back;
- the cost of both ways, the point where they are equal, and **a recommendation**.

## Requirements

What it does:

1. Both assistants get their answers as a stream, through the gateway they use today. The applications do not change.
2. The gateway can send any share of the calls of each assistant to the cluster, and the rest to the provider.
3. A new version reaches users only after a test.
4. Every month there is a report: what did a million tokens cost, here and there?

How well it does it:

| Quality | Target |
|---|---|
| First token | Within 1.5 s for 95 of 100, in the busiest hour |
| Speed of the text | At least 20 tokens a second for half of the answers |
| Availability | 99.9% a month, the provider included |
| A further copy is ready | Within 15 minutes |
| Place of processing | Model, logs and measurements in the EU |
| Answers compared with today | At most 2 points worse on 300 questions and 100 tasks; no failure in 25 safety cases |

### Questions to ask first

Write down your own questions before you open the list.

<details>
<summary>Questions and answers</summary>

- **Which model?** One with open weights whose license allows this use. The tests choose it.
- **Must both assistants move together?** No. Each can move alone.
- **May the provider remain as a second way?** Yes. The contract exists.
- **Must the model call tools and return fixed formats?** Yes, for the agent assistant.
- **Is there always a free GPU in the region?** No. A small reservation is possible.
- **Who is on call at night?** Nobody today. Say what that means for your recommendation.

</details>

## Numbers to assume

CU is the cost unit of this site for AtlasMart. It is not a real price.

| Assumption | Value |
|---|---|
| Model calls a day, both assistants | 19,000 |
| Tokens a day | 53.5 million in, 4.3 million out |
| Busiest hour | 15% of the day, with bursts of twice its average |
| Growth | 3 times as much in two years |
| Provider | 0.5 CU for a million tokens in, 2 CU for a million out |
| One GPU | 40 CU an hour, 80 GB of memory, 90% of it usable |
| Tokens per second of one GPU, in and out together | 5,000 in a load test; plan with 70% of that |
| Model | 8 billion parameters with 2 bytes each; 131,072 bytes of cache for each token |
| Duration of a call | 10 seconds |
| Longest call | 16,384 tokens |

## Hints

<details>
<summary>Hint 1: which limit do you hit first?</summary>

Calculate three numbers for the worst minute: tokens per second, calls at the same time with their memory, and copies needed so that a data center may fail. The
largest result decides the number of GPUs. One of the three has nothing to do with load.

</details>

<details>
<summary>Hint 2: what does an empty GPU cost?</summary>

If the busiest hour has 15% of the day, how busy is a cluster on average that is just large enough for this hour? Write the cost of a million tokens on your own GPU as a
formula with the busy share in it. Then set it equal to the price of the provider.

</details>

<details>
<summary>Hint 3: the cluster is full. Who helps?</summary>

A new GPU machine takes minutes, if there is one. Who could answer in these minutes? What must have been tested for that, and how large must the limit at the provider be if the whole cluster disappears?

</details>

<details>
<summary>Hint 4: what is a release?</summary>

The weights are not the only thing that can change answers or speed. List everything else. Then find a way back that needs no installation.

</details>

## Compare your answer

Read the case study [GPU inference platform](../../case-studies/model-serving-platform-on-kubernetes.mdx). It designs a larger platform for a company that may not send its texts away, so its
decision differs from yours. Compare how it calculates memory, refuses requests, releases versions and finds the point where owning pays. The result for this shop is in its section [The answer to the
exercise](../../case-studies/model-serving-platform-on-kubernetes.mdx#the-answer-to-the-exercise).

## Rubric

| Area | Weak answer | Strong answer |
|---|---|---|
| Requirements | “Buy GPUs and run the model” | Asks about license, tools, reservations, the second way and the nights |
| Estimate | No numbers, or a speed from an advertisement | Average and burst per second, calls at the same time, memory for the caches, and a load test to confirm the speed |
| Number of GPUs | Only from the load | From load, memory and a failed data center, and says which one decides |
| Engine | “A web server with the model” | Names what it needs: requests join and leave at any time, memory in blocks, reuse of equal beginnings, measurements |
| Growing | Watches the processor or “GPU use” | Watches waiting requests and memory, shrinks slowly, and bridges the start of a machine |
| Failures | The cluster stands alone | The provider takes over on errors and long waits, and its limit is large enough for everything |
| Release | Replaces the weights | Tests every change, begins with a small share, goes back in the gateway |
| Protection | Shared machines, open network | Only the gateway gets in, checked weights, no prompts in logs, all in the EU |
| Cost | “Our own is cheaper” | Compares both with the busy share, adds the people, and gives a clear recommendation with the events that would change it |

## Go further

1. **Three tones.** Each support team wants its own small addition to the model (LoRA). What changes in memory, tests and releases?
2. **Small models too.** Search needs a model that turns text into numbers, and one that sorts results. A part of a GPU, a GPU of their own, or ordinary processors?
3. **Fill the night.** Which work could run between 18:00 and 08:00? Calculate the busy share and the cost again.
4. **An assistant for customers.** It brings ten times as many calls. Which of your three limits decides now?

## Lessons that help

- [Model serving](../../learn/generative-ai/model-serving.mdx) and [scaling it](../../learn/generative-ai/scaling-model-serving.mdx)
- [GPUs for language models](../../learn/generative-ai/gpus-and-distributed-training.mdx) and [serving technologies](../../learn/generative-ai/serving-technologies.mdx)
- [Choosing a language model and where it runs](../../learn/generative-ai/llm-architecture-decisions.mdx)
- [Unit cost and allocation](../../learn/reliability-and-operations/unit-cost-and-allocation.mdx)
- The [AI gateway exercise](./ai-gateway.md), for the part in front of the cluster
