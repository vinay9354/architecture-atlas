---
title: Generative AI
description: Language models, retrieval, agents and the platforms they run on, from the first prompt to safe operation.
---

A language model is a component that is powerful, slow, expensive and sometimes wrong. The lessons show how it works, how to give
it the right information, how to let it act, and how to find out whether the result is good.

## Language models

- [How a language model works](./llm-fundamentals.mdx): tokens, next-token prediction, attention, the context window and temperature, and why a language model can state something wrong with full confidence.
- [Attention and transformers](./attention-and-transformers.mdx): how attention lets a word take in the meaning of its neighbors, calculated by hand with three words, and how layers of it are stacked into a transformer.
- [How image generation works](./image-generation-and-diffusion.mdx): how a diffusion model turns noise into a picture in a few dozen steps, what that costs, and what an architect must plan around it.
- [Prompt and context engineering](./prompt-and-context-engineering.mdx): how to write clear instructions for a language model, decide what else it sees within a token budget, and check what comes back before anyone uses it.
- [Choosing a language model and where it runs](./llm-architecture-decisions.mdx): hosted, reserved or self-hosted, open weights or not, how to pick a model with your own test, where your data is processed, and how to survive a model's retirement.
- [Adapting a model to your task](./adapting-a-model.mdx): when training a language model further is worth it, what adapters and smaller student models change, and how to compare the result with a good prompt.
- [What belongs in training data](./what-belongs-in-training-data.mdx): which examples a model may learn from, how to keep copies and related records out of the test, and what a test score still means after that.
- [The model gateway](./model-gateway.mdx): one door for all calls to language models, with limits in tokens, a plan for outages, and a cheap model that hands difficult requests to a strong one.
- [Reasoning models and thinking longer](./reasoning-models.mdx): what a model gains when it works longer on an answer, what that costs in time and money, and how to spend the effort only on the requests that need it.

## Give a model knowledge

- [Retrieval-augmented generation (RAG)](./rag-fundamentals.mdx): how an assistant answers from your own documents by searching first, when that beats fine-tuning or a long prompt, and how to find the stage that failed.
- [Ingestion and chunking](./document-ingestion-and-chunking.mdx): how documents become passages that a search can find, how to choose where to cut them, and what every passage must carry with it.
- [Keeping a RAG index fresh](./keeping-an-index-fresh.mdx): how changes, new versions, withdrawn access and deletions reach the index in time, and how to notice when one of them did not.
- [Embeddings and vector search](./embeddings-and-vector-indexes.mdx): how a model turns text into numbers so that a computer can search by meaning, how much memory and time that takes, and what happens when the model changes.
- [Approximate nearest neighbor search](./approximate-nearest-neighbor-search.mdx): how a graph, lists and compressed vectors find the nearest vectors without looking at all of them, what they miss, and why filters make it harder.
- [Retrieval and reranking](./retrieval-and-reranking.mdx): how to combine search by words with search by meaning, reorder the results with a careful model, and decide which passages the language model gets to read.
- [Measuring retrieval](./measuring-retrieval.mdx): how to build a small set of test questions, calculate recall at k and other measures by hand, and tell a real improvement from luck.
- [RAG for harder questions](./advanced-rag-patterns.mdx): what to do when one search is not enough, because the answer needs several steps, a live value, a calculation or a picture.
- [Knowledge graphs for assistants](./knowledge-graphs.mdx): how facts stored as named connections answer questions that no single document answers, what it takes to build such a graph, and when a table is enough.
- [Access rights and cost in a RAG system](./rag-platform-components.mdx): how to make sure that an assistant shows each person only the documents this person may read, and what keeps the running cost under control.

## Agents

- [What an AI agent is](./agent-fundamentals.mdx): how a program and a language model work in a loop to finish a task, message by message, what stops the loop, and when a plain workflow is the better choice.
- [Designing tools for an agent](./tools-and-actions.mdx): how to name, describe and limit the functions a language model may call, so that wrong calls are hard to make, errors help, and results do no harm.
- [Identity and approvals for agents](./agent-identity-and-approvals.mdx): whose rights an agent uses, how a person approves one exact action, and why a repeated approval must never pay a refund twice.
- [The agent runtime](./agent-components-and-runtime.mdx): what has to surround an agent's loop in production, where its state lives, which part enforces each limit, and how much capacity it needs.
- [Agent memory](./agent-memory.mdx): what an agent should carry from one step and one session to the next, what it must forget, and how to stop a planted note from steering it later.
- [Agent patterns, alone and in teams](./agent-and-multi-agent-patterns.mdx): how to arrange model calls for a task, what each arrangement costs, when several agents beat one, and what goes wrong between them.
- [Agents that work for days](./advanced-and-long-running-agents.mdx): how an agent survives restarts and long waits, why a workflow should lead and the model only decide, and whose rights it uses when nobody is signed in.
- [Agents that use a computer or write code](./computer-use-and-coding-agents.mdx): how agents work through a screen, a browser or a code repository, why they fail in different ways, and which limits belong around each kind.
- [MCP and A2A](./mcp-and-a2a-protocols.mdx): two open standards for agents, one for connecting to tools and data and one for passing work to another agent, with real messages and a way to choose.
- [Securing MCP servers](./mcp-security.mdx): how a client signs in to a server of the Model Context Protocol, why a pass must never be handed on, and how to guard against servers you did not write.

## Quality and safety

- [AI evaluation](./ai-evaluation.mdx): how to measure whether an AI feature is good enough to release, with a fixed set of test cases, scorers you can trust, and an honest reading of small differences.
- [Evaluating agents](./evaluating-agents.mdx): how to test an AI agent by what it changed, how it got there, what it cost, and whether it succeeds every time and not just once.
- [AI observability](./ai-observability.mdx): what to record when a language model answers or an agent acts, so that you can explain a wrong answer, find out where the money goes, and notice falling quality.
- [AI safety and security](./ai-safety-and-security.mdx): why a language model can be talked into following the wrong person, why no filter fully prevents it, and how to design a system in which a fooled model does little harm.
- [Protecting models and their data](./attacks-on-models-and-data.mdx): how poisoned documents, untrusted model files and curious questions can harm an AI system, and how to notice, stop and undo it.
- [Managing AI risk](./ai-risk-frameworks.mdx): what the frameworks of NIST, OWASP and ISO are good for, how they differ, and how to turn them into a short list of risks with owners, limits and proof.
- [The EU AI Act for architects](./eu-ai-act.mdx): which AI systems the law of the European Union forbids, controls or leaves alone, who has which duty, what applies from which date, and what that means for a design.

## Run models

- [Model serving](./model-serving.mdx): what happens on the GPU between a prompt and the last token of the answer, and why memory decides how many people a language model can serve at once.
- [Scaling model serving](./scaling-model-serving.mdx): reusing work, smaller weights, guessing ahead, separating the two phases and routing by cache, with what each of them improves and what it costs.
- [Serving technologies](./serving-technologies.mdx): which layer each serving program belongs to, what vLLM, Triton, KServe, Ray Serve and others do, and how to choose layers before you choose products.
- [GPUs for language models](./gpus-and-distributed-training.mdx): why graphics processors run neural networks, how to tell whether a model fits, how several teams share one GPU, and why 100 percent use can mean very little.
- [Training on many GPUs](./training-on-many-gpus.mdx): how a training job is split over many GPUs, how they exchange results in a ring, which network they need, and how such jobs are scheduled and survive failures.
- [AI platforms and releasing changes](./ai-platform-and-llmops.mdx): why a changed prompt is a release, how to test and undo it like code, and which parts of AI systems are worth sharing between teams.
