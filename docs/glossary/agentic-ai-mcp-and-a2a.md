---
title: "Glossary: agentic ai, mcp, and a2a"
description: "57 terms, each with one short definition."
sidebar_label: "Agentic AI, MCP, and A2A"
sidebar_position: 33
---

## Agent (AI)

A system in which a model chooses the next action toward a goal in a loop, through tools, within limits enforced by code.

## Deterministic workflow

Control flow fixed in code; model calls may be steps, but code decides what runs next.

## Reason-act-observe loop

The agent cycle: decide the next step, run it as a tool call, read the result back into context, and repeat.

## Trajectory

The full sequence of model calls, tool calls, and observations for one agent task.

## Stopping condition

A rule that ends an agent loop, such as reaching the goal, hitting a limit, detecting a loop, or needing a human.

## Autonomy level

How much an agent may do without a human decision inside its loop, usually set per tool.

## Bounded autonomy

A design where agents decide only the content of their own step, while code and people decide order, limits, stopping, and release.

## Excessive agency

OWASP's term for harm caused when an LLM system has more functionality, permission, or autonomy than its task needs.

## Tool calling

A model replies with a structured request to run a named tool with arguments; the application decides whether to run it and returns the result.

## Tool registry

The allowlist of tools an agent may call, with each tool's schema, owner, version, risk class, and required scopes.

## Tool gateway

The policy enforcement point every agent tool call passes through: it validates arguments, authorizes the call as the end user, checks approvals, and records the outcome.

## Risk class (action)

A label such as read, write, or irreversible that decides an action's approval, retry, and compensation rules.

## Confused deputy

A component with broad authority that is tricked into using it for a caller who should not have it.

## Sandbox (code execution)

An isolated, short-lived environment with restricted filesystem, network, and resources for running untrusted or model-written code.

## Agent runtime

The service that runs an agent's loop: calling the model, executing tools through a gateway, keeping state, enforcing limits, and emitting traces.

## Loop detection

A check outside the model that stops an agent repeating the same call or making no progress, backed by hard limits on calls, tokens, and time.

## Budget envelope

The model calls, tokens, time, and other resources a workflow grants one agent activity before it starts.

## ReAct

A loop in which each model call reasons about the current state, picks an action, and sees its result before the next call.

## Plan-and-execute

A pattern where a planner call writes a step list, executors carry it out, and a re-planner revises it when results contradict it.

## Reflection (agent)

An agent critiques its own output or failed attempt and uses the critique in its next attempt.

## Supervisor-worker

A coordinating agent splits a task into sub-tasks, hands each to a specialized worker with its own context, and merges the results.

## Generator-critic

One role drafts and a second role evaluates the draft against criteria and returns feedback.

## Handoff (agent)

Transfer of a task or conversation, with its context, from one agent or human to another.

## Handoff packet

The structured context passed to a human agent at escalation: identity status, summary, transcript, tool results, and pending actions.

## Human-in-the-loop

A design where a person must approve, reject, or correct a proposed action before it takes effect.

## Human-on-the-loop

A design where a person monitors an agent and can step in after it acts.

## Approval record

A stored proposal holding the exact action arguments, their hash, the required approvers, the decisions so far, and an expiry.

## Approval binding (argument binding)

Tying a human approval to a hash of the exact tool name and arguments, with an expiry, so any change voids it.

## Hash chain

A log in which each entry includes the previous entry's hash, so an edit, deletion, or reordering breaks verification from that point on.

## Log anchor

A copy of a log's head hash kept where the log's writer cannot change it, exposing a full rewrite of the chain.

## Working memory (agent)

The information in the context of the current model call.

## Episodic memory

Stored records of an agent's past experiences, such as finished tasks and their outcomes.

## Semantic memory

Stored facts about the world or about a person that an agent can retrieve later.

## Procedural memory

Stored knowledge of how to act, such as prompts, policies, and reviewed procedure notes.

## Memory consolidation

Merging, deduplicating, and generalizing stored memories into fewer, more useful records.

## Memory poisoning

Planting false facts or instructions in an agent's memory so they influence later sessions.

## Durable execution

Running workflow code so its progress survives crashes, by recording every step in an event history and replaying the code against it. See [Workflows that survive a crash](../learn/distributed-systems/workflows-that-survive-a-crash.mdx).

## Activity (workflow)

A workflow step with side effects or nondeterminism, such as an API or LLM call, whose result is recorded and reused on replay.

## Durable timer

A wait recorded in the workflow history that fires even if every worker restarted in the meantime.

## Delegation grant

A stored, scoped, expiring permission that lets a workflow act on a task a human started, without keeping that human's credentials.

## Model Context Protocol (MCP)

An open JSON-RPC protocol through which AI applications discover and call tools, read resources, and fetch prompt templates from servers.

## MCP host, client, and server

The AI application; its connector to exactly one server; and the program that exposes tools, resources, and prompts.

## Streamable HTTP

MCP's remote transport: each message is a POST to one endpoint, answered with JSON or a request-scoped event stream.

## MCP gateway

A shared entry point in front of MCP servers that checks tokens, scopes, rate limits, and tool definitions, and records each call.

## Approved tool manifest

The reviewed, hashed set of tool names, descriptions, and schemas a server may serve; a gateway blocks any drift from it.

## Protected resource metadata

A document an API publishes (RFC 9728) naming the authorization servers that issue its tokens and the scopes it supports.

## Resource indicator

An OAuth request parameter (RFC 8707) naming the server a token is meant for, so the token is valid only there.

## Token passthrough

The anti-pattern of a server forwarding a token it received to another API instead of obtaining one issued for that API.

## Agent2Agent protocol (A2A)

An open protocol for one agent to discover another agent and delegate tasks to it without seeing its internals.

## Agent Card

An A2A agent's published JSON description of its interfaces, skills, capabilities, and authentication requirements.

## Operation catalogue

The closed list of parameterized runbooks an operations agent may propose, each with bounds, dry run, checks, and undo.

## Dry run

Running a change through validation and planning with no side effects, to show what it would do.

## Plan hash

A digest of an operation's exact parameters, targets, and computed plan, so an approval covers one specific change.

## Credential broker

A service that issues short-lived, narrowly scoped credentials only after checking a valid approval.

## Semantic conventions (OpenTelemetry)

OpenTelemetry's standard names and meanings for span, metric, and attribute data.

## JSON Lines

A text format with one JSON value per line, convenient for append-only logs and traces.

## Multi-agent system

Several agents that work on one job, each with its own instructions, tools, and conversation. See [Agent patterns, alone and in teams](../learn/generative-ai/agent-and-multi-agent-patterns.mdx).
