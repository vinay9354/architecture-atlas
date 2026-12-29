---
title: "Glossary: testing"
description: "10 terms, each with one short definition."
sidebar_label: "Testing"
sidebar_position: 12
---

## Test double

A stand-in for a real dependency in a test: a stub returns canned answers, a fake is a working lightweight implementation, a mock checks how it was called.

## Flaky test

A test that both passes and fails on the same code; it erodes trust in the whole suite.

## Test pyramid / testing trophy

Two suite shapes. The pyramid favors many unit tests, fewer integration tests, and few end-to-end tests; the trophy puts static checks at the base and makes integration tests the largest layer.

## Consumer-driven contract

A contract generated from a consumer's tests, listing exactly what it uses of a provider, which the provider's pipeline verifies before release.

## Quality gate

A pipeline stage whose failing checks block promotion to the next environment.

## Soak test

A long run at realistic load that exposes leaks, drift, and slow resource exhaustion.

## Steady-state hypothesis

The measurable normal behavior a chaos experiment expects to hold while a failure is injected.

## Unit / integration / end-to-end test

A test of one or a few functions / of your code with one real neighbor, such as the database / of the whole system as a user meets it. See [What to test, and at which level](../learn/foundations/software-testing.mdx).

## Contract test

A check of consumer and provider against the same written example, without starting both together. See [Contract tests between services](../learn/foundations/contract-tests.mdx).

## Load test

Sending artificial traffic to a system to learn how much it carries, what breaks first, and whether it recovers. See [Load tests](../learn/reliability-and-operations/load-tests.mdx).
