---
title: "Glossary: design exercises and ai decisions"
description: "10 terms, each with one short definition."
sidebar_label: "Design exercises and AI decisions"
sidebar_position: 16
---

## Timebox

A fixed time allowance for a step; when it ends, open items are recorded and the work moves on.

## Base62

Encoding numbers with the ten digits plus lower- and upper-case letters, 62 symbols in all; common for short identifiers.

## Birthday bound

The approximation that among n random values drawn from N possibilities, the chance of at least one collision is about 1 − e^(−n²/2N).

## Open redirect

An endpoint that sends users to any URL it is given, which attackers use to make phishing links look trustworthy.

## Token bucket / leaky bucket

Rate-limiting algorithms. A token bucket refills at a fixed rate up to a capacity and each request spends a token, allowing bursts. A leaky bucket drains requests at a fixed rate, smoothing them.

## Fail open / fail closed

When a protective check is unavailable, allow traffic (open) or reject it (closed); the right choice depends on what the check protects.

## Misfire (catch-up) policy

What a scheduler does with runs missed during an outage: run them all, run one, or skip them.

## Dead-man's switch

An alert that fires when an expected success has not happened within a time limit, catching jobs that silently stopped running.

## Retrieval-augmented generation (RAG)

Fetching relevant documents at request time and adding them to a language model's prompt, instead of relying only on what the model learned in training.

## Guardrail (AI)

A control outside the model that checks, filters, or blocks unsafe inputs, outputs, or actions.
