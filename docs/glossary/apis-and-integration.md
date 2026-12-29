---
title: "Glossary: APIs and integration"
description: "14 terms, each with one short definition."
sidebar_label: "APIs and integration"
sidebar_position: 9
---

## API contract

The agreed, versioned description of an API's requests, responses, and errors (for example an
OpenAPI document) that producers and consumers build against.

## Pagination

Returning a large result in pages. Offset pagination skips N items; cursor pagination returns an
opaque pointer to continue from, which stays correct while data changes.

## Deprecation

Announcing, while it still works, that an API operation or version will be removed on a stated
date, with its replacement named.

## Transactional outbox

Writing an outgoing event to a table inside the same database transaction as the state change,
with a relay publishing it afterwards, so that neither happens without the other.

## Anti-corruption layer

A translation boundary that keeps another system's data model and vocabulary from leaking into
your own.

## Master data

Shared reference entities (customers, products, locations) with one designated authoritative
source that other systems take their copies from.

## Rate limiting / throttling / quota

Rate limiting rejects requests above a rate; throttling slows them; a quota caps total usage
over a period. All three protect capacity and fairness.

## Enterprise service bus (ESB) / iPaaS

Centralized integration middleware that routes and transforms messages between systems. An
iPaaS is the hosted, subscription form. Both centralize integration logic, with the risks that
implies.

## EDI

Electronic Data Interchange: standardized document formats for business transactions between
organizations, still common with carriers, retailers, and suppliers.

## Reconciliation

Comparing two systems' records after the fact to find and repair differences that event delivery
missed.

## REST

A style of API in which each thing has its own address and a few standard HTTP methods work on all of them. See [API design](../learn/software-and-apis/api-design.mdx).

## gRPC

A way to call functions in another program over HTTP/2, with code for both sides generated from one description file. See [Choosing a protocol](../learn/networking-and-security/protocols.mdx).

## Backward / forward compatible

New receivers can still read old messages / old receivers can already read new messages. See [Changing event schemas between teams](../learn/software-and-apis/changing-event-schemas.mdx).

## Polling

Asking for news or a status again and again at intervals, instead of being told. See [Long-running operations and webhooks](../learn/software-and-apis/long-running-operations.mdx).
