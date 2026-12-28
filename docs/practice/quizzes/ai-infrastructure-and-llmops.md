---
title: "Quiz: AI infrastructure, model serving, and LLMOps/GenAIOps"
description: "Twelve self-assessment questions across three levels for AI infrastructure and LLMOps, with hidden answers and links back to the pages."
sidebar_label: "Quiz: AI infrastructure and LLMOps"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). The topics are graphics processors
(GPUs), serving a model yourself, and releasing changes to an AI feature. All times, sizes and prices are assumptions.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** Two departments want to share one GPU. Each has a small model and has promised its users a certain
speed. The GPU can be divided in hardware, or the jobs can take turns. What do you choose, and why?

<details>
<summary>Answer</summary>

Divide it in hardware (Multi-Instance GPU). Each part has its own units and its own memory. If one model
crashes or gets too much work, the other notices nothing.

Taking turns uses idle time better, which makes it tempting. But the memory is common: one job can fill it,
and then the other fails. That is fine for notebooks and experiments of one team. The price of fixed parts is
that an idle neighbor cannot lend you anything. And check first whether each model fits into a part, with its
caches.

([GPUs for language models](../../learn/generative-ai/gpus-and-distributed-training.mdx))

</details>

**2.** Somebody asks: “Should we take vLLM or KServe?” Why is that the wrong question? Which part is
responsible for collecting requests into common passes, which for starting more copies, and which for the
budget of each team?

<details>
<summary>Answer</summary>

The two belong to different layers and are often used together. vLLM is an engine: it makes the tokens. KServe
is a platform: it runs copies of programs on many machines.

The engine forms the common passes, because only it sees the memory of the GPU. The platform, or plain
Kubernetes, starts copies. The gateway in front keeps the budgets, because all teams and also hosted models go
through it. If two layers do the same job, they work against each other. For one model, an engine in a normal
container is often enough.

([Serving technologies](../../learn/generative-ai/serving-technologies.mdx))

</details>

**3.** A GPU writes for one user, and its calculating units do nothing for most of the time. Why? What does it
change if 30 users are served in the same pass? What do they notice?

<details>
<summary>Answer</summary>

For every token, all weights must be read from memory, and with one user hardly anything is calculated with
them. The memory is the limit, not the calculating. A chip that calculates twice as fast would be wasted
money.

If the weights are read anyway, one pass can produce a token for each of 30 users. The total rises many times
over. Each person's text gets somewhat slower, because their caches are read as well. So first decide what
people need, such as the first word within a second and 20 tokens a second after that, and then fill the
passes up to that limit.

([Model serving](../../learn/generative-ai/model-serving.mdx) and [GPUs for language models](../../learn/generative-ai/gpus-and-distributed-training.mdx))

</details>

**4.** On Thursday, someone complains about an answer from Tuesday. The team has a version number for the
prompt, but cannot repeat the answer. What is missing? How does going back work if you do it well?

<details>
<summary>Answer</summary>

The prompt is only one of the parts. The exact model, the search settings, the index, the tools and the rules
for the output all influence the answer. Give the whole set one number, a release bundle, and write this
number into each trace.

The program asks for the bundle called “production”. To go back, you move this name to the older bundle;
nothing has to be built. It may take a minute until every copy has noticed. And the old index must still
exist. Keeping only the prompt in Git feels orderly, but it does not bring Tuesday back.

([AI platforms and releasing changes](../../learn/generative-ai/ai-platform-and-llmops.mdx))

</details>

## Level 2 — Apply

**5.** A model has 13 billion parameters. How much memory do its weights need with 2 bytes each? How much does
training need with 16 bytes for each parameter? Does either fit on a GPU with 80 GB? What does LoRA change,
with 30 million extra parameters?

<details>
<summary>Answer</summary>

The weights need 26 GB, so using the model fits, with room for caches. Training needs 208 GB plus intermediate
results. That does not fit on one GPU; you would have to spread it over at least three, in practice more.

With LoRA, the weights stay as they are. You need 26 GB for them and 30 million × 16 bytes = 0.5 GB for the
new part, plus intermediate results: one GPU. But that it fits is no reason to do it. If the model lacks
facts, put them into the prompt. Training is for behavior that instructions cannot achieve.

([GPUs for language models](../../learn/generative-ai/gpus-and-distributed-training.mdx) and [Choosing a language model and where it runs](../../learn/generative-ai/llm-architecture-decisions.mdx))

</details>

**6.** After weights and reserve, a GPU has 60 GB left for caches. Each token of a request takes 131,072
bytes. How many requests of 4,000 tokens fit at once? How many if the first 2,000 tokens are the same for all?
What else gets better?

<details>
<summary>Answer</summary>

One request needs 4,000 × 131,072 bytes = 524 MB, so about 114 fit. If the common beginning is stored only
once, each needs 262 MB, and about 228 fit.

The first word also comes earlier, because the common part need not be read again. It works only if the
beginning is equal token for token; a date in the first line ruins it. If several customers share the machine,
separate their caches, since a very quick answer reveals that someone else has sent the same text. A larger
GPU helps too, but costs more than sorting the prompt.

([Scaling model serving](../../learn/generative-ai/scaling-model-serving.mdx) and [Model serving](../../learn/generative-ai/model-serving.mdx))

</details>

**7.** A new copy of a model needs 150 s for the machine, 48 s for the program image, 32 s for the weights and
30 s for tests. At nine o'clock, 3 requests a second arrive more than the present copies can handle. How long
is the queue when the new copy starts? What do you do about it?

<details>
<summary>Answer</summary>

150 + 48 + 32 + 30 = 260 seconds. By then, 3 × 260 = 780 requests are waiting. Adding copies as a reaction
comes too late for a steep rise.

You know the peak at nine, so start copies before it. For surprises, keep a reserve, store the image and the
weights near the GPU, and refuse early once the queue is too long. As the signal, take the length of the queue
or the memory used by caches. “GPU use” is tempting, but it can show 100% with a single request, so it says
nothing about how many more would fit.

([Scaling model serving](../../learn/generative-ai/scaling-model-serving.mdx))

</details>

**8.** Eight GPUs train together. In each step, each one sends 2 × 7 ÷ 8 of a list of 14 GB. A step calculates
for 1.5 seconds. How long does sending take at 1.25 GB a second, and how long at 50? What does this mean for
buying?

<details>
<summary>Answer</summary>

Each sends 1.75 × 14 = 24.5 GB. That takes 19.6 seconds on the slow network and 0.49 on the fast one. On the
slow one, the GPUs would wait more than nine tenths of the time.

So the network belongs in the plan before the GPUs do. Measure the time for a step with 1, 2, 4 and 8 GPUs
before you buy more. Two other things belong to it: a job must get all its places at once or wait, or two
half-started jobs block each other. And it must save its state regularly, because one failed GPU stops all of
them.

([Training on many GPUs](../../learn/generative-ai/training-on-many-gpus.mdx))

</details>

## Level 3 — Architect

**9.** A chat runs on your own GPUs. Since the legal department uploads contracts of 50,000 tokens, the text
of all other users stops for a second or two now and then. What is happening? What do you try first, and what
later?

<details>
<summary>Answer</summary>

Reading a long prompt keeps the GPU busy in one piece, and everybody else waits for their next token.

First cut long prompts into pieces. Each pass then serves the running answers and takes one piece more. The
contract itself takes a little longer. Check also whether the whole contract must go into the prompt. Later,
with many GPUs and strict promises, one group can read and another can write. For that, the caches must travel
over a very fast network. More copies alone help little: each of them stops as soon as it gets a contract.

([Scaling model serving](../../learn/generative-ai/scaling-model-serving.mdx))

</details>

**10.** A bank wants to run one language model in its own data center, for 1,500 summaries a day. Kubernetes
exists. A team suggests a platform for models, separate machines for reading and writing, and a new gateway.
What do you say?

<details>
<summary>Answer</summary>

Begin with the smallest set that is enough: an engine in a normal container, the drivers for the GPUs, and a
simple gateway for sign-in and logs. 1,500 in ten hours are 150 an hour, one every 24 seconds. A single GPU is
mostly idle, and a second is the reserve.

A platform pays off when several teams bring their own models. Compare two engines with your own model, your
own texts and a rising number of requests, and write down how much each can do within your limit. Look at the
date of the last release, too. Known names have been given up, and nobody repairs their security holes any
more.

([Serving technologies](../../learn/generative-ai/serving-technologies.mdx))

</details>

**11.** At noon, the provider of your model answers “too many requests”, and later not at all. Design what the
gateway does. Which mistake would make things worse or break a promise?

<details>
<summary>Answer</summary>

Try once more after a short random wait, or as long as the provider asks. Then use the same model in another
region or with another provider. Only then another model, and only one that has passed your test. If nothing
answers, the application needs a plan without a model, such as showing the letter without a summary.

It gets worse if application, gateway and library all repeat: three layers with three attempts are 27 calls. A
promise is broken if the spare processes the data in another part of the world. That rule must hold on the bad
day as well.

([The model gateway](../../learn/generative-ai/model-gateway.mdx))

</details>

**12.** Twelve teams build features with language models. The management wants a central AI team that writes
all the prompts, “so that the quality is the same everywhere”. What do you suggest? Where are walls needed?

<details>
<summary>Answer</summary>

The center should own how something is released, and each team what is right. Common are the gateway with
budgets, the test path, the storage for versions, and a search service that checks rights. The prompts, the
test cases and the limits stay with the team, which knows its customers. A center that writes for twelve teams
becomes a queue.

Walls are needed for capacity, so that a nightly job does not block customers, and for data: one index for
each collection, and traces that only the owner sees. Offer a template with all of it switched on. People
choose the safe way if it is also the quickest.

([AI platforms and releasing changes](../../learn/generative-ai/ai-platform-and-llmops.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: size a whole installation in the exercise [Exercise: design a GPU inference cluster](../design-exercises/gpu-inference-cluster.md).
- 6 to 9: read the lessons behind the answers you missed. Then compare two versions of a feature in [Lab 25: Compare model outputs using a small, versioned evaluation dataset](../labs/lab-25-versioned-evaluation-dataset.md).
- Under 6: start with [Model serving](../../learn/generative-ai/model-serving.mdx), and watch the player with
  the two requests until you can predict each step.
