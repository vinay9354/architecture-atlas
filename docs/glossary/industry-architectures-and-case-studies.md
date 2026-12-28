---
title: "Glossary: industry architectures and case studies"
description: "113 terms, each with one short definition."
sidebar_label: "Industry architectures and case studies"
sidebar_position: 35
---

## Absence timer

A rule that fires when an expected event has not arrived by a deadline.

## Adaptive bitrate (ABR)

A player choosing, segment by segment, which encoded version of a stream to fetch, based on measured throughput and buffer level.

## Adaptive concurrency limit

A cap on in-flight requests to a backend that adjusts to observed latency and sheds excess load before the backend saturates.

## Admission rate

How fast a waiting room admits customers, set by the tightest downstream limit plus a safety margin.

## Admission token

A signed, short-lived, single-use credential that lets a queued customer into a scarce-capacity flow.

## Advance ship notice (ASN)

A message from a sender describing goods on their way, sent before they arrive.

## API product and plan

A product is a published bundle of API operations with docs and terms; a plan is the rate, burst, quota, price, and support level under which a client uses it.

## Authoritative server

A game server whose state is the truth; clients send inputs and display predictions that the server corrects.

## Authorization hold

A reservation that reduces available balance without moving money, later released or replaced by a posting.

## Available balance

What a customer may spend now: the ledger balance minus holds, plus any agreed overdraft.

## Available to promise (ATP)

The quantity that can be committed to new orders by a given date, after existing commitments and buffers, including timed receipts.

## Available to sell (ATS)

On-hand stock minus reservations, allocations, and safety stock.

## Bitemporal data

Data that records both when a fact was true in the world and when the system recorded it.

## Bitrate ladder

The set of renditions of one title at different resolutions, bitrates, and codecs that a player can switch between.

## BPMN (Business Process Model and Notation)

The OMG standard notation for process models that workflow engines can execute.

## Bridge model

A tenancy model that silos some layers and pools others, for example shared compute with a database per tenant.

## Canonical status

An organization's own small set of shipment states onto which every partner's status codes are mapped.

## CDS Hooks

An HL7 specification for EHRs to call remote clinical decision support services at named workflow points and receive advisory cards.

## Change coupling

How often two parts of a codebase change in the same commit, measured from version history; it reveals dependencies the code's structure hides.

## Clearing and settlement

Exchanging and agreeing payment details between institutions, then actually transferring the funds.

## Client credentials grant

An OAuth flow in which a client obtains a token for itself, with no user involved, by authenticating with its own credential.

## CMAF (Common Media Application Format)

An MPEG segment format based on fragmented MP4 that both HLS and DASH manifests can reference, so one segment set serves both.

## Collapse identifier

A key on a push notification that makes the device replace an earlier notification with the same key instead of showing both.

## Connection registry

A short-lived mapping from each user to the gateway node holding their live connection, refreshed by heartbeats.

## Content decryption module (CDM)

The trusted component in a device or browser that receives DRM licences and decrypts protected media.

## Context map

A diagram of bounded contexts and the relationships and translations between them.

## Customer-managed key

An encryption key the customer controls and can disable, used by the provider to protect that customer's data.

## Data diode (one-way gateway)

A hardware-enforced link that lets data leave a protected network but physically prevents traffic from flowing back.

## Delivery receipt

A report from a provider or client saying a message was delivered, failed, or opened.

## Denial of inventory

Holding stock in carts or reservations without buying, so that real customers cannot get it.

## DICOM and DICOMweb

The medical imaging standard for image objects and network services, and its RESTful web services.

## Digital twin

A software model of a physical asset with explicitly defined state, kept current from its data and rebuildable from its events.

## Distributed order management (DOM)

Choosing which warehouse, store, or seller fulfils each order line, possibly splitting the shipment.

## Double-entry bookkeeping

Recording every financial event as postings whose debits equal their credits, so each entry, and the whole ledger, sums to zero.

## DPoP (Demonstrating Proof of Possession)

An OAuth mechanism that binds an access token to a client-held key, proven on each request with a signed proof header, so the binding survives proxies that terminate TLS.

## Durable execution engine

A runtime that persists each step, timer, and retry of workflow code so it resumes where it stopped after a crash.

## Dynamic client registration

A standard endpoint (RFC 7591) through which a client registers itself with an authorization server, often presenting a signed software statement.

## Enabling team

A small, usually temporary team that helps other teams learn a new capability and then steps away.

## Event storming

A workshop in which domain experts and engineers place business events on a timeline to discover processes, rules, and bounded contexts.

## Expand-then-contract migration

A schema change made in steps (add, migrate, remove) so that old and new code versions both work during a rollout.

## Fair queuing

Scheduling shared work from per-tenant queues in turn, often weighted, so that no single tenant's backlog delays the others.

## Fan-out on write

Pushing a new post into each follower's stored timeline when it is written, rather than assembling timelines when they are read.

## FAPI 2.0 Security Profile

An OpenID Foundation profile of OAuth for high-value APIs that requires PAR, PKCE, strong client authentication, and sender-constrained tokens.

## FHIR (Fast Healthcare Interoperability Resources)

HL7's standard of typed, linked health-data resources exchanged mainly over RESTful APIs.

## Flash sale (limited drop)

A sale of a small, fixed quantity at an announced time, where demand far exceeds supply within minutes.

## Geofence

A geographic boundary whose entry or exit by a tracked object creates an event.

## Golden record

The best current version of one real-world entity, assembled from several source systems by match and survivorship rules.

## HL7 v2

A family of pipe-delimited, event-triggered messaging standards from HL7 International, such as admission, order, and result messages exchanged between clinical systems.

## Hotspot (code)

A file or class that changes far more often than the rest of a codebase, making it a likely first place to split or simplify.

## Industrial DMZ

A network zone between OT and IT where every connection crossing the boundary terminates, so no traffic passes directly between them.

## Integration engine (healthcare)

Middleware that receives, acknowledges, transforms, routes, and monitors clinical messages between hospital systems.

## Inverse Conway maneuver

Deliberately changing team structure so that the desired architecture follows from how teams communicate.

## ISO 20022

The international standard for financial messages, used by most modern payment schemes.

## Journal entry

One immutable, balanced record of a financial event, made of two or more postings and corrected only by a reversing entry.

## Look-to-book ratio

The number of searches per completed booking; high ratios push availability answers into caches.

## Lottery allocation

Selling scarce stock by a random draw among entries collected over a window, instead of first come, first served.

## Master patient index (MPI)

A service that links one person's records across systems by matching demographics, with human review for uncertain matches.

## Mezzanine file

A high-quality master kept as the single source from which all delivery renditions are produced.

## Minor unit

The smallest unit of a currency, such as a cent; amounts are stored as integers of it, with the number of digits taken from the currency.

## MQTT

A lightweight publish-subscribe protocol over TCP, standardized by OASIS, that devices use to exchange messages with a broker by hierarchical topic.

## Noisy neighbor

A tenant whose heavy use of shared resources degrades service for other tenants on the same infrastructure.

## OCSF (Open Cybersecurity Schema Framework)

An open schema defining common event classes and attributes so security events from different products can be queried alike.

## Online charging

A real-time decision on whether a telecom session may continue, based on the customer's balance or allowance.

## OPC UA

An industrial standard for client-server and publish-subscribe data exchange with typed information models and built-in application security.

## Origin shield

A regional mid-tier cache that CDN edges query on a miss, so the origin sees one request per region instead of one per edge.

## OSS and BSS

Telecom operations support systems (inventory, provisioning, assurance) and business support systems (catalog, ordering, charging, billing).

## PACS (picture archiving and communication system)

The system that stores and serves medical images to viewing workstations.

## Partial capture

Collecting less than the authorized amount and releasing the remainder of the authorization.

## Peak readiness

The forecasts, load tests, pre-scaling, change freezes, and runbooks that prepare a shop for its busiest days.

## Permission trimming

Removing from search or retrieval results every item the requesting user may not open in its source system.

## Pivot transaction

The saga step after which the workflow only moves forward and earlier steps are no longer compensated automatically.

## Platform team

A team that provides self-service internal tools and infrastructure so stream-aligned teams can deliver without waiting on others.

## Pool model

A tenancy model in which tenants share the same compute and storage, with tenant identity enforced in software and data.

## Posting

One line of a journal entry, naming an account, a debit or credit, and an amount.

## Price quote

A priced cart that records the versions of every price and promotion used and expires after a set time.

## Priority lane

A separate queue and consumer pool for one class of message, so lower-priority traffic cannot delay higher-priority traffic.

## Product information management (PIM)

The system of record where merchandisers maintain product content, attributes, categories, and media.

## Purdue model

A layered reference model of industrial systems, from the physical process (level 0) up to business systems, used to plan network segmentation.

## Pushed Authorization Request (PAR)

An OAuth step in which the client sends its authorization request directly to the authorization server and receives a short-lived reference to use in the browser redirect.

## QoS (MQTT)

The delivery level set per MQTT message: 0 at most once, 1 at least once, 2 exactly once between one client and one broker.

## Quiet hours

A recipient's local-time window in which non-urgent notifications are deferred or dropped.

## Reconnect storm

A surge of clients reconnecting at once after a node, zone, or deployment drops their connections.

## Request collapsing

A cache holding concurrent misses for the same object and sending a single request upstream.

## Reservation hold

A temporary, expiring claim on a scarce unit, such as a seat, room, slot, or capacity, before the customer confirms it.

## Retained message

The last message on an MQTT topic, which the broker keeps and sends to every new subscriber.

## Safety stock

Inventory held back from promising to absorb variability in demand and supply.

## Scalping (automated)

Buying scarce goods by unfair automated means, usually to resell them.

## Security data lake

Low-cost, queryable object storage that holds all security logs as the system of record, while a SIEM keeps a fresh subset.

## Selective forwarding unit (SFU)

A WebRTC server that receives each participant's stream and forwards it to others without decoding or mixing.

## Settlement file

A payment provider's periodic report of captures, refunds, fees, and payouts, used to reconcile a merchant's records.

## Shadow comparison

Sending a copy of real requests to a new implementation, discarding its responses, and comparing them with the old system's before switching over.

## Silo model

A tenancy model in which a tenant gets dedicated resources while still using the provider's shared identity, onboarding, and operations.

## SKU (stock keeping unit)

One sellable variant of a product, such as a size and colour, and the unit in which stock and price are kept.

## SMART App Launch

An HL7 profile of OAuth 2.0 and OpenID Connect that lets apps obtain scoped access to FHIR servers.

## Stock reservation

A time-limited, atomically created claim on units that is either converted into a sale or released when it expires.

## Store-and-forward

Writing outbound messages to local storage during a link outage and sending them in order, at a capped rate, once the link returns.

## Stream-aligned team

A team that owns one flow of business change, such as a product area or bounded context, from design to running it in production.

## Subledger

A detailed record of one kind of transaction, such as orders or invoices, that posts totals to the general ledger.

## Sunset header

An HTTP response field (RFC 8594) giving the date after which a resource is expected to stop responding.

## Survivorship rule

The rule deciding which source's value of an attribute wins in a golden record, such as source priority or most recent change.

## Suspense account

A ledger account that temporarily holds money whose correct destination is not yet known.

## System of engagement

An application built for interactions that reads, combines, and proposes changes to records it does not own.

## Tamper-evident log

A log whose batches are hash-chained and signed so that any later change or deletion can be detected.

## Tenant catalog

The control-plane record of each tenant's tier, region, placement, status, and limits, used for routing and automation.

## Tenant context

The verified tenant identity attached to a request, taken from its token and carried explicitly to every data access, message, and log line.

## Third-party provider (TPP)

A licensed firm that, with the customer's consent, reads account data or initiates payments through a bank's regulated APIs.

## Three-way match

The check that a purchase order, goods receipt, and supplier invoice agree within tolerance before payment.

## TMS (transport management system)

The system that chooses carriers, tenders shipments, plans loads and routes, and audits freight invoices.

## Unknown outcome

The state of a remote operation whose request was sent but whose result never arrived, so it may or may not have happened.

## Value date

The date from which an entry counts for balances and interest, which can differ from when it was recorded.

## Vehicle routing problem (VRP)

Choosing routes for a fleet to visit many stops under constraints such as capacity and time windows, usually solved with heuristics.

## WMS (warehouse management system)

The system that owns stock by location inside a warehouse and directs receiving, put-away, picking, packing, and shipping.

## Zone and conduit (IEC 62443)

A group of assets with shared security requirements, and the controlled channel through which zones communicate.
