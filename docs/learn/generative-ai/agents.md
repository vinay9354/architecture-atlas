---
title: "Agentic AI, multi-agent systems, MCP, and A2A"
description: "Agents are LLM-driven programs that plan, call tools, observe results, and iterate toward a goal."
---

Agents are LLM-driven programs that plan, call tools, observe results, and iterate toward a goal.
This section covers what distinguishes an agent from an assistant, the components of an agent
runtime, single- and multi-agent patterns (ReAct, plan-and-execute, supervisor-worker, critic loops,
human-in-the-loop), memory, tool design and authorization, the Model Context Protocol (MCP) and
Agent-to-Agent (A2A) protocols, and the hard parts of long-running, durable, governed agents.
Protocol details are checked against current specifications and dated.

## What you will learn here

- Decide when a deterministic workflow beats an autonomous agent
- Design an agent runtime with tool registry, authorization, approvals, and audit
- Choose a multi-agent pattern and bound its autonomy and cost
- Explain MCP hosts, clients, servers, tools, resources, and transports, and A2A discovery and delegation
- Make agents durable: checkpoint, resume, loop detection, execution limits

**Prerequisites:** [Generative AI and LLMs](./llms.md) and [RAG and vector search](./rag.md).

## Lessons

- [Agent fundamentals](./agent-fundamentals.md): what makes an AI agent different from a chatbot, an assistant, or a fixed workflow: the reason-act-observe loop, autonomy levels, stopping conditions, governance, and lifecycle.
- [Agent components and runtime](./agent-components-and-runtime.md): the parts of a production agent platform, from gateways to tool authorization, approvals, audit, and limits, with the request path for one task and AtlasMart's runtime sized.
- [Agent and multi-agent patterns](./agent-and-multi-agent-patterns.md): reAct, plan-and-execute, reflection, routers, supervisor-worker, hierarchies, critics, debate, handoff, and human oversight compared on control, model-call cost, and failure modes.
- [Agent memory](./agent-memory.md): working, conversation, and long-term memory for agents: episodic, semantic, and procedural stores, retrieval, consolidation, expiry, isolation, authorization, and defenses against memory poisoning.
- [Tools and actions](./tools-and-actions.md): how agents call functions, APIs, databases, browsers, and code safely: schemas, validation, least-privilege authorization, sandboxing, untrusted output, approvals, idempotency, compensation, and audit.
- [MCP and A2A protocols](./mcp-and-a2a-protocols.md): how the Model Context Protocol connects AI applications to tools and data, how A2A lets agents delegate to agents, and how to secure, deploy, and combine them at AtlasMart.
- [Advanced and long-running agents](./advanced-and-long-running-agents.md): durable execution for agents that run for hours or days: event history, checkpoint and resume, replay versus LLM nondeterminism, timers, identity, tenancy, lifecycle, and hard limits.
