---
title: "Quiz: Generative AI, LLMs, prompt engineering, and context engineering"
description: "Twelve self-assessment questions across three levels for generative AI and LLMs, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Generative AI and LLMs"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). Prices, times and token counts are
assumptions. Each question contains the ones you need.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** A product owner wants temperature 0, “so that the assistant stops inventing things and our tests can
compare exact texts”. What does temperature 0 do, and what does it not do? What helps against invented facts?

<details>
<summary>Answer</summary>

It makes the model take the most likely token each time, so the answers become more alike. If the most likely
token is wrong, you get the same wrong answer again and again. And no provider promises exactly the same text,
so test for properties, such as “names a source that exists”.

Against invented facts, put the right document into the prompt, allow “I don't know”, and let ordinary code do
sums and dates. No step of the model looks anything up, so a true and a false sentence are made in the same
way.

([How a language model works](../../learn/generative-ai/llm-fundamentals.mdx))

</details>

**2.** Your configuration names the model as “latest”. Which two surprises can this bring? What do you do
instead?

<details>
<summary>Answer</summary>

One day the answers change, although you changed nothing. And when somebody asks about an answer from March,
you cannot say which model wrote it.

Name the exact version and write it down with each answer. Pinning brings a duty: every hosted model ends, and
after that date the requests fail. So keep a list of the versions in use with owner and end date. When a
successor appears, test it at once with the same questions. Instructions often need small changes, and that
takes days, not minutes.

([Choosing a language model and where it runs](../../learn/generative-ai/llm-architecture-decisions.mdx))

</details>

**3.** In “old river bank”, the word “bank” must find out what it means. Which parts do query, key and value
play in this? Why do twice as many words need about four times as many comparisons?

<details>
<summary>Answer</summary>

The query of “bank” is its question: what am I looking for? The key of each word is its badge: what can I help
with? Where they fit, as with “river”, the word gets a large share. The values are then mixed by these shares,
and “bank” leans toward water.

Each word is compared with itself and all earlier ones, so the comparisons grow with the square of the length.
The shares are calculated anew for each text. What stays fixed after the training are the tables that produce
query, key and value. Mixing up these two is the usual mistake.

([Attention and transformers](../../learn/generative-ai/attention-and-transformers.mdx))

</details>

**4.** What is the difference between prompt engineering and context engineering? An assistant ignores a rule
about strikes. How do you find out which of the two to work on?

<details>
<summary>Answer</summary>

Prompt engineering is about the instructions: what shall the model do, and what shall the answer look like?
Context engineering is about what it needs to know for this one request, and what it must not see.

Look into the log before you touch the wording. If the rule was not in the prompt, work on the search, the
permissions or the budget. If it was there among fifteen others, send fewer and better ones. Only if it was
there and clear do you work on the instructions. Writing “VERY IMPORTANT” does not replace a missing passage.

([Prompt and context engineering](../../learn/generative-ai/prompt-and-context-engineering.mdx))

</details>

## Level 2 — Apply

**5.** In a chat, each question has 100 tokens and each answer 400. How many tokens does the application send
with the eighth question? How many with all eight together, although the user typed only 800?

<details>
<summary>Answer</summary>

The model remembers nothing between two requests, so the application sends the whole conversation each time.
The eighth request contains seven earlier rounds and the new question: 7 × 500 + 100 = 3,600 tokens. All eight
together are 14,800.

A larger context window does not solve this. It only lets the bill grow for longer, and a passage in the
middle is easily overlooked. Keep the last rounds word for word, replace older ones by a summary, and store
hard facts such as a ticket number as data in your application.

([How a language model works](../../learn/generative-ai/llm-fundamentals.mdx) and [Prompt and context engineering](../../learn/generative-ai/prompt-and-context-engineering.mdx))

</details>

**6.** The large model costs 60 euros a day for all requests, the small one 5. Every request first goes to the
small model, and 40% must then go to the large one. The small model needs 1 second, the large one 3. Calculate
cost and average time. From which share on is the detour not worth it?

<details>
<summary>Answer</summary>

Cost: 5 + 0.4 × 60 = 29 euros instead of 60. Average time: 0.6 × 1 + 0.4 × 4 = 2.2 seconds instead of 3. But
40% now wait 4 seconds, longer than before. The detour costs more than it saves from 5 + share × 60 = 60 on,
so above 92%.

The falling bill hides the important number: how many wrong answers pass the check and never reach the large
model? Measure that with your test questions. “How sure are you?” is a weak check. Plain code is better, for
example whether the amount appears in the letter.

([The model gateway](../../learn/generative-ai/model-gateway.mdx))

</details>

**7.** Each request has 5,000 tokens, and the first 1,500 are always the same. There are 2,000 requests in an
hour. Writing to the cache costs 1.25 times the normal price, reading 0.1 times. How much do you save? What
destroys the effect?

<details>
<summary>Answer</summary>

Without a cache: 2,000 × 5,000 = 10 million units. With it: 2,000 × 3,500 = 7 million for the changing part,
1,875 to write once, and 1,999 × 150 = about 300,000 to read. Together 7.3 million, so 27% less.

A date with the time in the first line destroys it, because one different token ends the match and everything
after it counts as new. So put first what never changes, then the data of the case, then the question. Making
the prompt shorter helps as well, but it is not the same thing: order alone saves here.

([Prompt and context engineering](../../learn/generative-ai/prompt-and-context-engineering.mdx))

</details>

**8.** A request may have 4,000 tokens: instructions 1,000, data 200, question 300, five passages of 400,
conversation 500. Now you add examples with 450 tokens to the instructions. What do you cut, and in which
order? What must never happen?

<details>
<summary>Answer</summary>

The request is 450 over the budget. First shorten the conversation to a summary, or drop it: that frees up to
500. If the conversation is needed, for “and what about the return trip?”, drop the least relevant passage as
a whole and shorten the rest a little.

Never cut a passage in the middle. “Passengers get 25 percent” may continue with “except for strikes”. And
never leave the cutting to a library, which may remove the end, where the question is. Perhaps the examples
are not worth their place: you pay for them with each request, so test with and without them.

([Prompt and context engineering](../../learn/generative-ai/prompt-and-context-engineering.mdx))

</details>

## Level 3 — Architect

**9.** A new model leads a public ranking. The management wants to use it for the summaries of 8,000 letters a
day. How do you choose?

<details>
<summary>Answer</summary>

Use the ranking only for a short list. It tests other tasks, some rankings measure what people like, and test
questions find their way into training texts. Build a set of about 200 real letters, also nasty ones, with the
facts that must appear. Run each candidate over it, and note errors, time and price.

Then count the mistakes into the price. Three percent more errors are 240 letters a day, and if a person needs
2 minutes for each, that is 8 hours of work. A cheap model can be the expensive one. If a mistake costs
nothing, take the small one.

([Choosing a language model and where it runs](../../learn/generative-ai/llm-architecture-decisions.mdx))

</details>

**10.** Each night, 200,000 old support tickets shall be summarized, until all are done. During the day, a
chat for customers uses the same model provider. Somebody suggests buying servers for the job. What do you
recommend?

<details>
<summary>Answer</summary>

Use the hosted model and pay by token. Your own servers cost the same at three in the morning as at noon, so
they pay off only with steady, high load. This job ends one day, and people who run the servers cost money
too.

Send it through the gateway with a limit of its own that applies only at night, so that it cannot use up what
the chat needs. Limit tokens, not only requests. Take the smallest model that passes your test, and remove
personal data first. Ask also where the texts are processed. An address in your country does not prove that
the work is done there.

([Choosing a language model and where it runs](../../learn/generative-ai/llm-architecture-decisions.mdx) and [The model gateway](../../learn/generative-ai/model-gateway.mdx))

</details>

**11.** After a complaint about the tone, a team leader changes the instructions directly in production. The
next day, the assistant names wrong sources more often. Design a better way to change a prompt.

<details>
<summary>Answer</summary>

Treat it like code. The instructions have a version, a second person reads each change, and the version is
stored with every answer. Then you can compare the two days and go back within minutes.

Before a release, code runs each new version over the same collection of test questions, with normal cases, odd ones and
one that contains a planted order. The better tone may have cost something elsewhere. Checking only the
complaint that caused it would have shown a success here. Code also checks each answer: does the source that
it names exist in the prompt?

([Prompt and context engineering](../../learn/generative-ai/prompt-and-context-engineering.mdx))

</details>

**12.** A furniture shop wants pictures of its 3,000 armchairs in nice living rooms, made by an image model.
For each it wants four drafts. One picture takes 2 seconds on a graphics processor. How long does this take?
What must your design prevent?

<details>
<summary>Answer</summary>

12,000 pictures × 2 seconds = 24,000 seconds, less than 7 hours on one processor. The length of the text
hardly matters; steps and size decide. Put the work into a queue.

The danger is a chair that does not exist. A model that gets only a sentence draws some armchair that fits it.
Give it the real photo and let it change only the background. A person approves every picture before customers
see it. Store model version, seed, text and settings, or nobody can repeat a result. Check the license for
business use, and say that the picture is generated.

([How image generation works](../../learn/generative-ai/image-generation-and-diffusion.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: go on with the [quiz on RAG](./rag-and-vector-search.md), or
  see many teams share their models in [Case study 18: Multi-model AI gateway with routing, fallback, quotas, and cost controls](../../case-studies/multi-model-ai-gateway.md).
- 6 to 9: read the lessons behind the answers you missed. Then calculate the example with 1,000 stable tokens
  in [Prompt and context engineering](../../learn/generative-ai/prompt-and-context-engineering.mdx) again with
  your own numbers.
- Under 6: start with [How a language model works](../../learn/generative-ai/llm-fundamentals.mdx), then read
  [Prompt and context engineering](../../learn/generative-ai/prompt-and-context-engineering.mdx). The other
  lessons build on these two.
