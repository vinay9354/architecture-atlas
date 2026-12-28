---
title: "Glossary: testing"
description: "7 terms, each with one short definition."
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
