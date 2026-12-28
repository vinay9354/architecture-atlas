---
title: "Glossary: deployment and data recovery"
description: "6 terms, each with one short definition."
sidebar_label: "Deployment and data recovery"
sidebar_position: 22
---

## Rolling deployment

Replacing a fleet's instances with a new version in small batches while the rest keep serving traffic.

## Blue-green deployment

Running two complete environments and switching traffic from the old one to the new one in one step, which also gives a fast rollback.

## Golden signals

The four service-health measures of latency, traffic, errors, and saturation, tracked for every tier.

## Synchronous standby

A database replica that must confirm each change before the primary acknowledges the commit, so promoting it loses no committed data.

## Read replica

An asynchronously updated database copy that serves reads and may lag behind the primary.

## Point-in-time recovery (PITR)

Restoring a database to a chosen moment by replaying archived transaction logs on top of a base backup.
