---
title: "Glossary: emerging architectures and design practice"
description: "82 terms, each with one short definition."
sidebar_label: "Emerging architectures and design practice"
sidebar_position: 36
---

## Absence alert

An alert that fires when an expected file, feed, or log source has not arrived by a set time, because missing data raises no error.

## Analyzer (search)

The chain of character filters, a tokenizer, and token filters that turns field text into index terms, applied identically at index and query time.

## ArchiMate

The Open Group's modelling language for enterprise architecture, at version 4 since April 2026.

## Attack surface management

Continuous discovery of reachable assets, each with an assigned owner.

## Batching

Grouping many small operations into one call, statement, or transaction to spread a fixed per-operation cost.

## Bidirectional Forwarding Detection (BFD)

A lightweight protocol that detects a failed link between routers in well under a second, so routing fails over quickly.

## C4-PlantUML

A PlantUML macro library for C4 diagrams with element-specific shapes and generated legends.

## Client-side rendering (CSR)

Building a page in the browser from scripts and fetched data, after the server sends a minimal HTML shell.

## Coalescing (push)

Replacing pending updates for the same item with only the latest value before sending.

## Confidential VM

A whole virtual machine run as a TEE, with its memory encrypted by the CPU.

## Connection hold time

How long code keeps a pooled connection; multiplied by the request rate, it gives pool demand.

## Content coding (HTTP)

Compression of a response body, such as gzip or Brotli, declared in the Content-Encoding header.

## Continuous control validation

Scheduled, safe tests that confirm security controls still block or detect what they should.

## Cyber resiliency

The ability to anticipate, withstand, recover from, and adapt to attacks and compromises.

## Data clean room

A governed environment where parties combine data under rules that allow only approved aggregate outputs.

## Decentralized identifier (DID)

An identifier whose controller proves control with keys listed in a DID document, without one central registry.

## Decision engine

A component that evaluates versioned business rules or decision tables against facts held in memory.

## Diagram drift check

An automated comparison of a diagram or model with an inventory of what actually runs.

## Diagrams as code

Diagram source kept as text in version control and rendered by a tool, so it can be diffed and reviewed like code.

## Differential privacy

A guarantee that any output is almost equally likely whether or not one person's data is included.

## Distributed cloud

A provider's services and control plane extended to hardware in locations the provider does not own.

## Distributed ledger

A database replicated across several parties whose updates are agreed by consensus rather than accepted from one primary.

## Drain time

The time to clear a backlog, equal to the backlog divided by the drain rate minus the live arrival rate.

## Edge computing

Running compute and keeping data near where data is produced or used, outside the provider's cloud regions.

## Escalation rate

In a model cascade, the share of requests the small model passes to a larger model, which sets both cost and tail latency.

## Facet

A count of matching results per value of a field, shown to users as filters.

## Finality

The point after which a ledger entry cannot be reversed, either probabilistically or explicitly.

## Flame graph

A picture of sampled call stacks in which width shows the share of time spent in each function.

## Fog computing

A layered model in which fog nodes between end devices and the cloud process, store, and forward data.

## Hard, firm, and soft real time

Deadline classes in which a miss is a failure, makes the result worthless, or only makes it less useful.

## Homomorphic encryption

Encryption that allows computation on ciphertexts, so the result decrypts to the result of computing on the plaintexts.

## Honeypot

A decoy system with no production purpose, so any interaction with it is suspicious; a network of them is a honeynet.

## Honeytoken

A decoy credential, file, record, or identifier whose use raises a high-confidence alert.

## Hybrid fan-out

A feed strategy that pushes posts into followers' feeds for ordinary accounts but merges very popular accounts' posts in when the feed is read.

## Hydration

Attaching event handlers and client state to HTML the server already rendered, so the page becomes interactive.

## Identity threat detection and response (ITDR)

Detection of, and response to, attacks on identity systems and credentials.

## Incremental static regeneration (ISR)

Serving a stored static page while rebuilding just that page in the background when it expires or its data changes.

## Index segment (search)

An immutable piece of a search index; updates write new segments, and background merges drop deleted documents.

## Isolated recovery environment

Pre-built infrastructure, identities, and tools for restoring after a compromise, independent of production.

## Judged query set

Sample queries with graded relevance labels for their results, used to score ranking changes offline.

## Last known good configuration

The most recent configuration that passed validation, kept on local disk by a client and used when the configuration service is unreachable.

## Late fact

A fact row, such as a return, that arrives after its reporting period is closed, forcing a choice between restating the period and booking it on arrival.

## Lazy loading

Deferring a fetch until it is needed, whether an off-screen image or a related object.

## Learning to rank

A machine-learned model that reorders the top search candidates using features such as per-field text scores and business signals.

## Load ledger

A record of each completed load, keyed by source, business date, and checksum, that makes reruns and duplicate files safe.

## Long polling

A pattern in which the server holds a client request open until there is news or a timeout.

## Model-based diagramming

Elements and relationships live in one model, and each diagram is a generated view of it.

## N+1 query pattern

One query for a list followed by one query per row for related data, often caused by lazy loading in an object-relational mapper.

## Offline-first

A design in which users work on a local copy and synchronization runs in the background whenever a network is present.

## Operational transformation (OT)

Adjusting a concurrent edit's position so that it applies correctly after other edits.

## Oracle (blockchain)

A service that brings off-ledger data onto a ledger, which then records it faithfully whether or not it is true.

## Package hallucination

A code assistant suggesting a dependency that does not exist, which an attacker could then register.

## Permissioned ledger

A distributed ledger whose validating participants are known organizations admitted by governance.

## Privacy budget (epsilon)

The total privacy loss a population may incur across all releases, enforced by refusing releases beyond it.

## Private set intersection (PSI)

An MPC protocol that reveals the intersection of two sets, or only its size or a sum over it, and nothing else.

## Progressive web app (PWA)

A web application with a manifest and a service worker, so it can be installed and work offline.

## Proof of Work and Proof of Stake

Open-membership consensus in which block producers are chosen by expended computation or by locked, slashable stake.

## Purple teaming

Attack-side and defence-side staff working through behaviours together to test and tune detections.

## Query-then-fetch

Two-phase distributed search in which shards return ids and scores, the coordinator merges them, and then fetches only the chosen documents.

## Refresh (search)

Opening newly written segments for search, which makes indexing near-real-time rather than immediate.

## Remote attestation

Hardware-signed evidence that specific code runs in a genuine TEE, checked by a verifier before anyone trusts it.

## Resume by sequence

A reconnecting client sends the last sequence number it saw and receives only what it missed.

## Rolling summary

A model-written condensation of older conversation turns that replaces them in the context, to cap tokens per call.

## Rotation overlap

The window in which both the old and new value of a rotated secret are valid, so consumers can switch without an outage.

## Run key

A unique identifier for one scheduled run, such as a job name plus business date, claimed atomically so only one node starts it.

## Secure multiparty computation (MPC)

Protocols that let parties compute a joint function of their inputs while each learns only the output.

## Server-Sent Events (SSE)

A browser API and HTTP stream format for one-way server push with automatic reconnect and resume.

## Server-side rendering (SSR)

Building a page's HTML on the server for each request, then attaching client behaviour in the browser.

## Signed URL

A time-limited link that grants access to one storage object without further authentication; its lifetime is effectively the revocation window.

## Single-page application (SPA)

A web application that loads one HTML shell and changes views in the browser without full page loads.

## Smart contract

Code stored on a ledger and executed identically by every validating node.

## Static site generation (SSG)

Building pages' HTML ahead of time so a CDN can serve them without running application code.

## Straight-through rate

The share of documents a pipeline processes end to end without a person touching them.

## Structurizr DSL

A text language that defines a C4 model once and declares the views generated from it.

## Text alternative

A short name and a longer description that give an image's information to readers who cannot see it.

## Threat hunting

A proactive, hypothesis-driven search for intrusions that existing detections missed.

## Tiered administration

Separating admin identities and devices by what they control, so lower tiers cannot reach higher ones.

## Trusted execution environment (TEE)

Hardware-isolated execution whose memory the host operating system, hypervisor, and operator cannot read or change.

## Upload quarantine

Holding a newly uploaded file in a state no one else can download until scanning marks it clean.

## Verifiable credential

A signed set of claims from an issuer about a subject, which a holder presents to a verifier.

## Version vector

Per record, one counter per replica; comparing two vectors shows which copy is newer or that the updates were concurrent.

## Zero-result rate

The share of search queries that return no results, tracked as a relevance and content-gap metric.
