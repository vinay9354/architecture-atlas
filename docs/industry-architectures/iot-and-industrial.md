---
title: IoT and industrial
description: "Device identity and provisioning, MQTT, OPC UA, edge store-and-forward, time series, digital twins, predictive maintenance, and OT/IT separation with the Purdue model and IEC 62443."
domain: "Industry-specific solution architecture"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D26-T05
prerequisites:
  - Message queues and brokers
  - Event streaming and log-based architecture
  - Network security architecture
  - ML lifecycle
tags:
  - industry-architectures
  - iot
  - mqtt
  - industrial-iot
  - ot-security
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# IoT and industrial

> A connected device is a computer that lives somewhere you cannot reach, on a network you do not
> control, for longer than most software is supported. An industrial machine adds a harder rule: the
> data may leave, but nothing from outside may reach the controller that moves a 300-tonne clamp.
> This page builds the reference shape for both, from the identity in each device to the model that
> says a hydraulic pump will fail on Thursday.

!!! abstract "Page facts"
    **Level:** Intermediate (devices, telemetry, and the OT/IT split are Level 1; MQTT design, buffer
    sizing, and storage arithmetic are Level 2; zone design, identity choices, and the predictive
    maintenance case are Level 3) · **Status:** Draft · **Time:** 60-75 minutes ·
    **Last verified:** 2026-12-12

## Learning objectives

After this page you should be able to:

- Explain per-device identity with X.509 certificates, and choose between provisioning at manufacture
  and provisioning by claim.
- Design an MQTT 5.0 topic tree with QoS levels, retained messages, Will messages, and session expiry,
  and say what each does not guarantee.
- Separate operational technology (OT) from IT with the Purdue levels, an industrial DMZ, and
  IEC 62443 zones and conduits, at principle level.
- Size an edge store-and-forward buffer and its drain time, and a time-series storage tier.
- Describe a digital twin as a model with defined state, and a predictive maintenance pipeline from
  sensor to work order.

## Prerequisites

- [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md) — publish and
  subscribe, acknowledgements, at-least-once delivery, and idempotent consumers.
- [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md)
  — partitions, event time, watermarks, and late data.
- [Network security architecture](../security-architecture/network-security-architecture.md) —
  segmentation, DMZs, and firewalls between trust zones.
- [ML lifecycle](../ai-ml-foundations/ml-lifecycle.md) — framing, labels, time-based evaluation, and
  serving, which the predictive maintenance pipeline reuses.

## The problem this solves

Business systems run in data centres with stable networks, patched servers, and administrators who
can log in. Devices break all three assumptions. A sensor fleet is thousands of small computers with
weak CPUs, intermittent links, and firmware that is updated rarely or never. A factory adds machines
that run for 20 or 30 years, controllers whose protocols predate authentication, and a physical
consequence for every bad command: a wrong setpoint scraps a batch or injures someone.

So the IoT architect solves four problems: **who is this device** (identity at scale, no shared
password), **how does its data get out** (over links that drop), **what does the data mean** (a value
without unit, time, and asset is noise), and, for industry, **how does data leave the plant without
opening a path back in**.

## What it is

The **Internet of Things (IoT)** is the practice of connecting physical devices (sensors, actuators,
vehicles, appliances) to software systems that collect their data and, sometimes, control them. The
**Industrial IoT (IIoT)** applies it to production assets: machines, process lines, utilities. The
plant's own control systems are **operational technology (OT)**: programmable logic controllers
(PLCs), human-machine interfaces (HMIs), supervisory control and data acquisition (SCADA), and the
networks between them. **IT** is everything that runs the business.

| | Consumer or commercial IoT | Industrial IoT |
|---|---|---|
| Typical device | Sensor, tracker, appliance, scooter | Machine controller, retrofitted sensor, edge gateway |
| Connects to the cloud | Directly, each device | Through a gateway at the plant edge |
| Lifetime | 3-10 years | 15-30 years for the machine |
| Main protocols | MQTT, HTTP, CoAP, cellular | OPC UA, fieldbuses, Modbus, then MQTT upward |
| Worst outcome of compromise | Privacy breach, botnet | Damaged equipment, injury, stopped production |
| Who can patch | The vendor, over the air | The plant, during planned downtime |

**Defining non-functional requirements:** **safety and integrity first** (no external path to
control), **availability at the edge** (the plant runs and records with the WAN down), **identity at
scale** (no shared secrets), **bounded local latency** (milliseconds at the edge, never via the
cloud), **years of time-series retention**, and **operability over decades**.

## Mental model

Think of a **ship and its harbour office**. On board (OT), the crew steers by instruments; nobody
ashore touches the wheel. The ship keeps a logbook out of radio range (store and forward) and sends it
when the link returns. Only the radio room (the DMZ) talks to the shore, which can read the log but
cannot steer. The harbour office (cloud) keeps a model of every ship (digital twin) and plans
maintenance before something breaks (predictive maintenance).

**Where the analogy breaks:** a fleet has thousands of radios, each needing its own credential, and
a logbook can be forged: edge data is evidence, not truth, until identity and integrity are checked.

## Key terms

| Term | Meaning on this page |
|---|---|
| Device identity | A unique, verifiable credential per device, usually an X.509 certificate with a private key that never leaves the device |
| MQTT | A lightweight publish-subscribe protocol over TCP, standardized by OASIS; version 5.0 is current |
| QoS (MQTT) | Delivery level per message: 0 at most once, 1 at least once, 2 exactly once between two hops |
| Retained message | The last message on a topic, kept by the broker and sent to each new subscriber |
| Session expiry interval | How long the broker keeps a disconnected client's session (subscriptions, queued messages) |
| OPC UA | An industrial client-server and publish-subscribe standard with typed information models and built-in security |
| Store-and-forward | Buffering messages locally during a link outage and sending them, in order, when it returns |
| Purdue model | A layered reference model of industrial systems, from the physical process to the enterprise |
| Industrial DMZ | A network zone between OT and IT where every cross-boundary connection terminates |
| Zone / conduit (IEC 62443) | A group of assets with common security requirements / the controlled communication channels between zones |
| Digital twin | A software model of a physical asset with defined state, kept current from its data |

## How it works

### Device provisioning, identity, and authentication

Every device needs its **own** identity. A shared fleet password means one extracted credential
impersonates every device, and revoking it bricks the fleet. The common choice is an **X.509
certificate** per device ([RFC 5280](https://www.rfc-editor.org/rfc/rfc5280.html) profile): a key
pair generated inside the device, ideally in a secure element or TPM so the private key cannot be
read out, and a certificate signed by a certificate authority (CA) the platform trusts. The device
authenticates with mutual TLS; the broker maps the certificate's subject to a registry entry and to
topic permissions. There are two ways to get the certificate there:

- **Provisioning at manufacture.** The factory generates the key in the secure element, signs a
  certificate with the manufacturer's (or customer's) CA, and uploads the serial and certificate to
  the registry before shipping. The device connects with its final identity on first boot. Strong,
  but it needs a secure factory process, and the customer must trust the maker's CA or have
  certificates issued under its own.
- **Provisioning by claim.** The device ships with a bootstrap credential (a per-batch claim
  certificate, or a manufacturer device identity such as an IEEE 802.1AR IDevID). On first connect it
  may only call a provisioning service, which checks that an owner has **claimed** it (a code scanned
  at installation, a purchase record) and then issues a unique operational certificate, often from a
  CSR the device generated. EST ([RFC 7030](https://www.rfc-editor.org/rfc/rfc7030.html)) and BRSKI
  ([RFC 8995](https://www.rfc-editor.org/rfc/rfc8995.html)) standardize enrolment flows of this kind.
  The bootstrap credential must be useless for anything else.

```mermaid
sequenceDiagram
    participant D as Device (key in TPM)
    participant P as Provisioning service
    participant R as Device registry
    participant T as Technician app
    T->>R: claim serial SN-0042 for plant 2 (signed in, MFA)
    D->>P: connect with bootstrap certificate, send CSR
    P->>R: is SN-0042 claimed, by whom, which policy?
    R-->>P: claimed, plant 2, gateway policy
    P-->>D: operational certificate, 1-year validity
    P->>R: state ACTIVE, certificate serial recorded
```

*Figure 1. Provisioning by claim: the device generates its key and CSR, the owner's claim in the
registry authorizes issuance, and the bootstrap certificate is then retired.*

**Authentication and authorization** then work per device: the certificate proves identity, and
per-device policy limits topics (write only under its own prefix). Certificates are **rotated**
before expiry and **revoked** when a device is compromised or retired
([IAM](../security-architecture/identity-and-access-management.md)); NIST IR 8259 lists baseline
device capabilities manufacturers should provide.

### Device management

The **device registry** is the system of record: identity, owner, model, location, firmware, and
lifecycle state (manufactured, claimed, active, suspended, retired). **Configuration** is held as
desired versus reported state (often called a device shadow): the platform writes what it wants, the
device reports what it runs, and a controller reconciles when the device is online. **Firmware
updates over the air** use signed images, staged rings (1%, 10%, all), A/B partitions so a failed
boot falls back, and a halt when health metrics drop; an unsigned update channel is a fleet-wide
remote-code-execution path. **Monitoring** tracks last seen, errors, battery, and signal.
**Decommissioning** revokes the certificate, wipes keys, and keeps the history.

### Sensors and telemetry

**Sensors** measure physical quantities: temperature, pressure, current, vibration, position. Three
properties matter to the architect. **Sampling rate**: vibration for bearing diagnosis needs
thousands of samples per second, temperature needs one per second or less. **Calibration and units**:
a value without unit and calibration date cannot be compared across machines. **Time**: stamp at the
source with a synchronized clock (NTP, or PTP where sub-millisecond accuracy matters); receive time is
not event time ([time and coordination](../distributed-systems/distributed-systems-fundamentals-time-and-coordination.md)).

Device messages come in four kinds, and each wants a different handling rule:

| Kind | Example | Rule |
|---|---|---|
| Telemetry | Oil temperature every second | High volume; the next value supersedes; aggregate early |
| Event | Machine entered alarm 3104 | Low volume; every one matters; deliver at least once, deduplicate |
| State | Machine status RUNNING | Latest value matters; retain it for new subscribers |
| Command | Change setpoint | Rare, dangerous; authorize, expire, acknowledge, or forbid entirely |

### MQTT and IoT messaging

**MQTT** is the common device-to-cloud protocol: a small binary header over TCP (TLS on port 8883), a
broker, and hierarchical **topics** such as `plant2/line4/m17/condition`. Subscribers use wildcards:
`+` matches one level, `#` the rest. The current version is **MQTT 5.0**, an OASIS Standard of
7 March 2019; MQTT 3.1.1 is the older version, also an ISO/IEC standard. Features an architect uses:

- **QoS per message.** QoS 0 is fire-and-forget; QoS 1 resends until acknowledged, so duplicates
  happen; QoS 2 uses a four-step handshake for exactly-once delivery **between client and broker
  only**, not end to end into your database. Most designs use QoS 1 with a sequence number and
  deduplicate downstream, as on the [broker page](../messaging-and-streaming/message-queues-and-brokers.md).
  Some managed brokers support only part of the specification (for example not QoS 2); check yours.
- **Retained messages.** With the RETAIN flag the broker keeps the last message per topic and sends
  it to every new subscriber, so a dashboard sees current state at once. Publishing a zero-byte
  retained message removes it. Retain state, never telemetry streams.
- **Will message.** Registered at connect; the broker publishes it if the client disappears without
  a clean disconnect, with an optional **Will Delay Interval**. Combined with a retained
  `online`/`offline` status topic it gives presence.
- **Clean Start and Session Expiry Interval.** With Clean Start 0 and a non-zero Session Expiry
  Interval (seconds), the broker keeps the session's subscriptions and queued QoS 1 and 2 messages
  after a disconnect; with 0 or absent, the session ends with the connection. A session is a short
  outage absorber, not a durable store: size it in minutes and leave long outages to the edge buffer.
- **Message Expiry Interval** drops a message too old to act on (essential for commands); **shared
  subscriptions** (`$share/{group}/{filter}`) spread a topic across a group of cloud consumers.

Other options: **AMQP** or HTTPS for devices that send rarely; **CoAP** over UDP for constrained
devices; Eclipse **Sparkplug** (3.0), an MQTT topic and payload convention for industrial data. Behind
the broker, a bridge usually writes into an event log for replay and fan-out
([messaging technologies compared](../messaging-and-streaming/messaging-technologies-compared.md)).

### OPC UA at principle level

**OPC UA** (OPC Unified Architecture, OPC Foundation, specification series 1.05) is how modern
machines expose data. A server publishes an **address space** of typed nodes: objects (a machine, a
heater zone), variables (a temperature), methods (a command), and references between them.
**Information models** standardize those types per industry through companion specifications (OPC
40077 covers injection moulding machines and MES), so a client finds the same structure on every
compliant machine. Clients **subscribe** to monitored items with a sampling interval instead of
polling. **Security is built in**: application instance certificates, messages signed or signed and
encrypted, users authorized by role; security mode `None` belongs in a lab only. **PubSub** (Part 14)
adds publish-subscribe, including over MQTT.

Older machines speak fieldbuses or Modbus, which have no authentication at all: a protocol converter
at the edge reads them and exposes OPC UA or MQTT, and the unauthenticated segment stays physically
small.

### Industrial control, the Purdue model, and OT/IT separation

**Industrial control** runs in tight, deterministic loops: a PLC reads inputs, executes its program,
and writes outputs every few milliseconds; **safety instrumented systems** are separate and stop the
process independently. The cloud is never in these loops. Its latency and availability are not
deterministic, and a control decision that depends on a WAN is a hazard.

The **Purdue model** (the Purdue reference model for computer-integrated manufacturing, on which
ISA-95 builds its levels 0 to 4) layers the plant:

```mermaid
flowchart TB
    subgraph L45["Levels 4-5: enterprise IT and cloud"]
        ERP["ERP, CMMS, analytics"] ~~~ CLD["Cloud IoT platform"]
    end
    subgraph DMZ["Level 3.5: industrial DMZ"]
        BR["MQTT broker and<br/>store-and-forward bridge"] ~~~ JH["Remote access<br/>jump host"]
    end
    subgraph L3["Level 3: site operations"]
        COL["OT data collector"] ~~~ HIS["Historian, MES"]
    end
    subgraph L12["Levels 1-2: control and supervision"]
        PLC["PLCs, HMIs, SCADA"]
    end
    L0["Level 0: the physical process"]
    L0 --- PLC
    PLC -->|"OPC UA, read-only"| COL
    COL -->|"outbound MQTT, TLS"| BR
    BR -->|"outbound MQTT, TLS"| CLD
    L45 ~~~ DMZ
    DMZ ~~~ L3
    L3 ~~~ L12
```

*Figure 2. Purdue levels: data flows up through outbound connections, the DMZ broker is the only
meeting point, and remote access goes through a jump host in the DMZ.*

The **industrial DMZ** (often called level 3.5; not one of ISA-95's levels) holds the services that
both sides need, so no packet crosses from IT to OT directly: the broker and bridge, a jump host for
vendor remote access with MFA and session recording, patch and antivirus staging. A firewall on each
side allows only named flows. For the highest-consequence zones, a **unidirectional gateway** (data
diode) makes the outbound-only rule physical.

**IEC 62443** (ISA/IEC 62443 series, industrial automation and control systems security) generalizes
this. Assets with common security requirements form a **zone**; communication between zones passes
only through a **conduit** with its own controls; a risk assessment (Part 3-2) assigns each zone a
**target security level** (SL 1 to 4, against increasingly capable attackers), and Parts 3-3 and 4-2
define system and component requirements per level. Parts 2-1 and 2-4 cover the asset owner's and
service providers' security programmes. Which zones, levels, and certifications a plant needs is a
judgment for the asset owner and its assessor: confirm with an IEC 62443 assessor and, where
regulation applies, counsel. NIST SP 800-82 Rev. 3 is a free, practical guide to the same ground.

### Edge computing and store-and-forward

An **edge gateway** translates protocols (OPC UA, Modbus, fieldbus to MQTT), buffers, **reduces**
(1 kHz vibration into features; raw kept locally), runs **local analytics** that must act in
milliseconds, and keeps the shift's dashboards working offline.
[Edge and distributed cloud](../emerging-architectures/edge-and-distributed-cloud.md) covers the
platform topic; this page covers the gateway pattern only.

**Store-and-forward** writes every outbound message to local disk with a sequence number before
sending, deletes it only after the broker acknowledges it (QoS 1), and on reconnect replays the
backlog oldest first at a **capped drain rate** so the catch-up does not saturate the uplink. Three
sizing rules:

- **Capacity** = live rate × longest outage to survive, with headroom.
- **Drain time** = backlog ÷ (drain rate − live rate); new data keeps arriving during the catch-up.
- **Priority classes**: when the disk fills, drop the least valuable data first (bulk telemetry
  before events and quality records), and count what was dropped.

Downstream, event time decides which window a late message belongs to, and consumers deduplicate on
`(gateway, sequence)`, as [case study 12](../end-to-end-case-studies/cs-12-data-lakehouse-with-batch-and-streaming-ingestion.md)
shows for scooters reconnecting after a city-wide mobile outage.

### Real-time analytics and time-series storage

Telemetry lands in two places. **Stream processing** computes windowed aggregates and rule alerts
within seconds: overall equipment effectiveness (OEE = availability × performance × quality) per
machine and shift, "temperature above limit for 5 minutes", "no data for 2 minutes"
([stream processing](../messaging-and-streaming/event-streaming-and-log-based-architecture.md);
[real-time analytics exercise](../system-design-exercises/real-time-analytics.md)). **Time-series
storage** keeps the history in tiers:

| Tier | Content | Retention (typical choice) | Query |
|---|---|---|---|
| Hot time-series database | Raw points keyed by series (asset, tag) and time | Days to weeks | Last value, recent windows, plots |
| Downsampled | 1-minute min, max, mean, count per series | Years | Trends, reports |
| Lakehouse (columnar files) | Raw points and cycle records, partitioned by date and site | Years | Model training, engineering analysis |

Time-series stores compress well (neighbouring points are similar); measure the ratio on your data.
See [NoSQL databases](../databases-and-storage/nosql-databases.md) and
[lakehouses](../data-engineering-and-analytics/warehouses-lakes-lakehouses-and-data-mesh.md).

### Digital twins

A **digital twin** is useful only when it is a **model with defined state**, not a 3D picture. For each
asset it defines: identity and type; **static attributes** (model, installed components, the mould
currently mounted); **dynamic state** from telemetry (last values with timestamps and quality);
**derived state** (an operating mode from a state machine, a health score, a remaining-useful-life
estimate with its model version); **relationships** (plant, line, machine, component); and **history**.
Every state change has a source event, so the twin can be rebuilt by replay. Twins of increasing
ambition add simulation (what-if on cycle time) and, only with great care, write-back to the machine.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Running: cycle records arriving
    Running --> Idle: no cycle for 5 min
    Running --> Alarm: alarm event from controller
    Alarm --> Running: alarm cleared, cycles resume
    Idle --> Setup: mould change started (MES)
    Setup --> Idle: mould change done
    Running --> Maintenance: work order started (CMMS)
    Idle --> Maintenance: work order started (CMMS)
    Maintenance --> Idle: work order closed
    Running --> Unknown: gateway offline
```

*Figure 3. Twin modes: each transition names its source, so a planner can tell "stopped for a mould
change" from "silent because the gateway is down".*

### Predictive maintenance

**Predictive maintenance** replaces fixed intervals (too early) and run-to-failure (too late) with
maintenance when predicted condition calls for it. It is the
[ML lifecycle](../ai-ml-foundations/ml-lifecycle.md) applied to time series:

1. **Frame**: the failure mode, the warning the planner needs (horizon), and the alert budget.
2. **Labels** from maintenance-system (CMMS) work orders: few and noisy, so start with physics
   thresholds and per-machine anomaly scores ([learning paradigms](../ai-ml-foundations/ai-ml-and-learning-paradigms.md)).
3. **Features** per machine and hour: rolling means, trends, vibration band energies, time since
   service, operating mode from the twin.
4. **Model and evaluation**: often boosted trees on tabular features
   ([classical machine learning](../ai-ml-foundations/classical-machine-learning.md)), evaluated on
   later periods and by machine, with precision and recall at the alert budget.
5. **Action**: the alert suggests a work order with evidence; a planner decides; outcomes become
   labels ([MLOps](../ai-ml-foundations/mlops.md) for retraining and monitoring).

## Worked example: Tarnhollow Plastics connects machine telemetry without exposing control

**Context.** Tarnhollow Plastics (fictional) makes injection-moulded parts in three plants. Unplanned
hydraulic pump failures stop machines for most of a shift, and maintenance today is calendar-based.
The goal: predict pump failures early enough to plan the repair, without any path from the internet
or the corporate network into the machine controllers. All figures are **Tarnhollow assumptions
(TP-n)** or arithmetic from them.

| ID | Assumption |
|---|---|
| TP-1 | 3 plants × 40 injection moulding machines = 120 machines; plants run 24 hours a day, 7 days a week |
| TP-2 | 90 machines expose an OPC UA server on the controller; 30 older ones need a protocol converter |
| TP-3 | Average cycle (shot) 30 s; one cycle record per shot (about 60 values) |
| TP-4 | 12 condition tags per machine sampled at 1 Hz, sent as 10-second batches |
| TP-5 | 2 retrofitted vibration sensors per machine (pump, screw drive); features every 60 s, raw kept at the edge for 7 days |
| TP-6 | Average message 1 KB; raw time-series point 16 bytes (8-byte timestamp, 8-byte value) before compression |
| TP-7 | The plant must survive a 72-hour WAN outage without losing quality records |
| TP-8 | Pump failures in 3 years of CMMS history: 41; planners need 48 h of warning |
| TP-9 | Catch-up drain rate capped at 100 messages/s per plant |
| TP-10 | Unplanned pump failure: 16 machine-hours lost; planned replacement: 4 machine-hours; inspection after an alert: 1 hour |

### Step 1 — Zones, conduits, and flows

| Zone | Contents | Conduit | Rule |
|---|---|---|---|
| Control (levels 1-2) | PLCs, HMIs, protocol converters | Level 3 collector connects on OPC UA 4840 | Read-only OPC UA user; the collector may subscribe, never write or call methods |
| Site operations (level 3) | OT data collector, historian, MES | To the DMZ broker, MQTT over TLS 8883 | Outbound only; collector buffers 4 hours if the DMZ is down |
| Industrial DMZ (3.5) | MQTT broker with disk-backed bridge; jump host | To the cloud, MQTT over TLS 8883 | Outbound only; no inbound from IT except the jump host, with MFA and session recording |
| Cloud | IoT platform, stream processing, storage, ML | none into the plant | No command topics exist in version 1 |

The safest command channel is one that does not exist: version 1 is **read-only by design**; no OT
component subscribes to any topic the cloud can write.

### Step 2 — Identity and provisioning

Machines never hold internet identities; the **gateways** do. Each plant has an OT collector and a DMZ
bridge (industrial PCs with TPMs), provisioned **by claim**: a technician claims the serial in the
registry, the device sends a CSR from a TPM-held key, and Tarnhollow's private CA issues a 1-year
certificate, renewed 30 days before expiry. Provisioning at manufacture was rejected: the PCs come
from a general-purpose supplier whose CA Tarnhollow does not control. Broker policy binds each
certificate to its plant (the plant 2 bridge publishes only under `tarnhollow/v1/p2/#`). The 240
vibration sensors use a plant-local sensor network with per-sensor keys, never the broker.

### Step 3 — Topics, QoS, retained state, and sessions

| Topic (`tarnhollow/v1/{plant}/{line}/{machine}/...`) | QoS | Retained | Notes |
|---|---|---|---|
| `.../cycle` | 1 | No | Every shot matters for quality traceability; sequence per gateway |
| `.../condition` | 1 | No | 10-second batches of 12 tags |
| `.../vibration` | 1 | No | Features only; raw stays at the edge |
| `.../status` | 1 | Yes | Machine mode for dashboards; cleared with a zero-byte retained message when a machine is retired |
| `tarnhollow/v1/{plant}/gateway/{id}/state` | 1 | Yes | `online` on connect; Will message `offline` with a 60 s Will Delay Interval |

The bridge uses Clean Start 0 and a 3,600 s Session Expiry Interval (longer outages rely on the disk
buffer). Three ingest workers share `$share/ingest/tarnhollow/v1/#` and deduplicate on `(gateway, seq)`.

### Step 4 — Volumes, buffer, and storage

- **Messages:** cycle records 120 ÷ 30 s = 4.0/s; condition batches 120 ÷ 10 s = 12.0/s; vibration
  features 240 ÷ 60 s = 4.0/s; total **20 messages/s**, or 20 × 86,400 = 1,728,000 a day, about
  1.73 GB at 1 KB each. Per plant: 6.67/s, 400 a minute, 576,000 messages (576 MB) a day.
- **Buffer (TP-7):** 72 h × 576 MB/day ÷ 24 = 1.73 GB per plant; provision several times that for
  headroom, and size the 7-day raw vibration store separately. Disk is cheap; the drain is the limit.
- **Drain after a 24-hour outage:** backlog 576,000 messages; drain 100/s minus live 6.67/s = 93.3/s
  net; 576,000 ÷ 93.3 = 6,171 s ≈ **1.7 hours**. Sending cycle records first brings quality data up
  to date in about 20 minutes (the lab shows both).
- **Time series:** condition points 120 × 12 = 1,440/s, or 1,440 × 86,400 = 124.4 million a day;
  raw at 16 bytes ≈ 1.99 GB/day before compression, about 60 GB for 30 days in the hot tier.
  One-minute downsampling gives 120 × 12 × 1,440 = 2.07 million rows a day for the long tier.

### Step 5 — The predictive maintenance case, honestly

Labels are scarce: 41 failures over 3 years (TP-8). Scoring each machine hourly gives
120 × 24 × 365 × 3 = 3,153,600 machine-hours, of which 41 × 48 = 1,968 fall in a 48-hour pre-failure
window: **0.06% positives**. A model that is 99.9% accurate can still be useless, so the team reports
precision and recall at an alert budget instead. Phase 1 uses per-machine anomaly scores on oil
temperature trend, pump current, and vibration band energy; a supervised "failure within 48 h"
classifier follows once labels and evaluation by machine support it.

The business case uses only assumptions to be measured in a pilot: about 41 ÷ 3 ≈ 13.7 failures a
year cost 13.7 × 16 = 219 machine-hours (TP-10). If the pipeline catches 60% with 48 h warning at 50%
precision (pilot targets, not results), the saving is 13.7 × 0.6 × (16 − 4) ≈ 98.6 hours, and the
false alarms cost about 8.2 inspections × 1 hour, a net gain of about **90 machine-hours a year**.
Recall of 30% would halve it: the numbers say what the pilot must show.

```mermaid
flowchart TB
    subgraph PLANT["Plant 2 (OT and DMZ)"]
        M["40 machines:<br/>PLCs with OPC UA<br/>or protocol converters"] --> COL["OT collector:<br/>OPC UA subscriptions,<br/>4 h buffer"]
        VS["80 vibration sensors"] --> COL
        COL -->|"MQTT TLS, outbound"| BR["DMZ broker and bridge:<br/>72 h disk buffer,<br/>priority drain"]
    end
    subgraph CLOUD["Tarnhollow cloud"]
        IOT["IoT broker endpoint<br/>and device registry"] --> LOG[("Event log")]
        LOG --> SP["Stream processing:<br/>OEE, rules, dedup"]
        LOG --> LH[("Lakehouse:<br/>raw and cycle records")]
        SP --> TS[("Time-series store:<br/>hot and downsampled")]
        SP --> TW["Twin service:<br/>machine state"]
        LH --> ML["PdM training<br/>and scoring"]
        ML --> TW
        TW --> CMMS["CMMS:<br/>suggested work orders"]
    end
    BR -->|"MQTT TLS, outbound"| IOT
```

*Figure 4. Tarnhollow containers (C4-style), one plant shown: data moves one way from machines to the
CMMS; what flows back to the plant is people with work orders, through the maintenance process.*

## Real-world architecture example

A common reference shape: devices or gateways with per-device X.509 identity; an MQTT broker cluster
with per-device topic policies; a bridge into an event log; stream processing; a time-series store
plus a lakehouse; a twin service; device management with signed updates; and, in plants,
Purdue-style zoning with an industrial DMZ. Fleets of vehicles follow the same skeleton with cellular links
([case study 12](../end-to-end-case-studies/cs-12-data-lakehouse-with-batch-and-streaming-ingestion.md)),
and field technicians who repair the machines need cited manuals offline
([case study 24](../end-to-end-case-studies/cs-24-multimodal-knowledge-assistant.md)); neither case
is repeated here. Logistics fleets reuse the telemetry path for location
([logistics and supply chain](logistics-and-supply-chain.md)).

## Design choices and trade-offs

| Choice | Favour when | Avoid when |
|---|---|---|
| Provisioning at manufacture | You control the factory and CA; high volumes; no installer step | Generic hardware from many suppliers |
| Provisioning by claim | Installers or buyers can claim; you need your own CA | No trusted claim channel (anyone could claim) |
| Device direct to cloud vs edge gateway | Direct: standalone devices on cellular or Wi-Fi | Direct in plants with OT networks and legacy machines: use a gateway |
| QoS 2 | A broker-to-client hop where duplicates are costly and both sides support it | High-rate telemetry; managed brokers without it |
| Read-only integration (no commands) | First release; any safety-relevant asset | Remote setpoint changes are a business requirement: then a separate, approved, expiring command path |
| Rules and anomaly scores before supervised ML | Few failure labels | Many labelled failures and stable operating conditions |

## Failure modes and anti-patterns

- **Shared fleet credentials** let one extracted key impersonate everything; **unsigned firmware**
  turns updates into fleet-wide code execution. Prevent: per-device keys in hardware, signed images.
- **Cloud in the control loop.** A WAN blip stops a process. Keep control at levels 1-2.
- **Flat OT/IT network.** Ransomware on an office PC reaches HMIs. Prevent: zones, conduits, DMZ,
  outbound-only flows, checked as in [lab 14](../labs/lab-14-network-segmentation.md).
- **Retained telemetry** shows new subscribers a stale value as current: retain state only.
- **Broker session as the outage buffer**, and its twin, the **catch-up storm** when plants
  reconnect at line rate. Prevent: edge disk buffer, minutes of session expiry, capped drain, priority
  classes, an alert on backlog age.
- **Receive time used as event time** puts late data in the wrong window: use source timestamps.
- **Twin as a picture** with no defined state, and **accuracy theatre** in predictive maintenance
  (99.9% on 0.06% positives). Prevent: an explicit state model; precision and recall at the budget.

## Security considerations

- **Threat model** the fleet and the plant separately ([threat modeling](../security-architecture/security-principles-and-threat-modeling.md)):
  device cloning, firmware tampering, topic abuse, and lateral movement from IT into OT.
- **Identity and topics:** keys in secure elements or TPMs, short-lived certificates, revocation
  checked by the broker; each identity publishes only under its own prefix; command topics, if they
  ever exist, need approval, expiry, and an audit trail.
- **OT specifics:** patches wait for planned downtime, so compensate with segmentation, allowlisting,
  passive monitoring, an asset inventory, and PLC program backups; vendor access only through the DMZ
  jump host, time-boxed and recorded. Duties for critical infrastructure vary by country (confirm
  with counsel). Gateways need signed firmware and SBOMs
  ([supply chain security](../security-architecture/infrastructure-and-supply-chain-security.md)).
- **Incident response** in OT puts safety first: isolating a zone may stop production, so playbooks
  are agreed with plant engineering in advance ([security operations](../security-architecture/security-operations.md)).

## Performance, reliability, and cost

- **Performance:** local decisions in milliseconds at the edge; cloud alerts in seconds to minutes;
  measure end-to-end freshness from source timestamp to twin update.
- **Reliability:** the plant runs and records without the cloud; backlog age per plant is the key
  metric, alerting well before the buffer fills; brokers clustered across zones in the cloud.
- **Cost:** reduce at the edge (features, not raw kilohertz data); tier time series; check how a
  managed broker prices (often per message or connection time), since batching changes the bill.

## Hands-on lab: store-and-forward with priority classes

This standard-library mini-lab (Python 3.14.7) simulates one plant for 48 hours with a 24-hour outage.

1. Save the script as `store_forward.py` and run `python3 store_forward.py`.
2. Compare the 72-hour and 12-hour buffers: what was dropped, and what was never dropped?
3. Change `DRAIN` to 1,200 messages a minute (20/s) and predict the catch-up time before running it.

```python
from collections import deque

LIVE = {"cycle": 80, "condition": 240, "vibration": 80}  # msgs/min, one plant (TP-3 to TP-5)
DRAIN, IN_FLIGHT = 6_000, 100   # catch-up cap 100/s (TP-9); unacked QoS 1 msgs resent on reconnect
DOWN, UP, HOURS = 10 * 60, 34 * 60, 48  # WAN down from hour 10 to hour 34


def run(cap_hours):
    cap = cap_hours * 60 * sum(LIVE.values())
    queues = {"cycle": deque(), "bulk": deque()}   # batches [minute, kind, count]; cycle first
    dropped, sent, late, cleared = dict.fromkeys(LIVE, 0), 0, 0, {}
    for minute in range(HOURS * 60):
        for kind, n in LIVE.items():
            queues["cycle" if kind == "cycle" else "bulk"].append([minute, kind, n])
        size = sum(b[2] for q in queues.values() for b in q)
        bulk = queues["bulk"]
        while size > cap and bulk:                 # full: drop the oldest bulk telemetry
            take = min(bulk[0][2], size - cap)
            bulk[0][2] -= take; dropped[bulk[0][1]] += take; size -= take
            if not bulk[0][2]:
                bulk.popleft()
        if DOWN <= minute < UP:
            continue
        budget = DRAIN
        for name, q in queues.items():
            while q and budget:
                take = min(q[0][2], budget)
                late = max(late, minute - q[0][0])
                q[0][2] -= take; budget -= take; sent += take
                if not q[0][2]:
                    q.popleft()
            if minute > UP and not q:
                cleared.setdefault(name, (minute - UP) / 60)
    print(f"buffer {cap_hours} h ({cap:,} msgs): dropped {dropped}")
    print(f"  caught up after reconnect: cycle {cleared['cycle']:.2f} h, all {cleared['bulk']:.2f} h;"
          f" oldest arrived {late / 60:.1f} h late")
    print(f"  delivered {sent + IN_FLIGHT:,} incl. {IN_FLIGHT} duplicates; after dedup: {sent:,}")


live = sum(LIVE.values())
backlog = live * (UP - DOWN)
print(f"live {live}/min; backlog {backlog:,}; backlog/(drain-live) = {backlog / (DRAIN - live) / 60:.2f} h")
run(72)
run(12)
```

Output of step 1, as run for this page:

```text
live 400/min; backlog 576,000; backlog/(drain-live) = 1.71 h
buffer 72 h (1,728,000 msgs): dropped {'cycle': 0, 'condition': 0, 'vibration': 0}
  caught up after reconnect: cycle 0.32 h, all 1.70 h; oldest arrived 24.3 h late
  delivered 1,152,100 incl. 100 duplicates; after dedup: 1,152,000
buffer 12 h (288,000 msgs): dropped {'cycle': 0, 'condition': 216320, 'vibration': 72080}
  caught up after reconnect: cycle 0.32 h, all 0.85 h; oldest arrived 24.0 h late
  delivered 863,700 incl. 100 duplicates; after dedup: 863,600
```

??? question "Hint: reading the two runs"
    The simulation matches the formula (1.70 h against 1.71 h). With 12 hours of disk, half the outage
    is lost, but only bulk telemetry: the drop policy protects cycle records. At 20 messages/s the net
    drain is 800 a minute, so 576,000 messages take 12 hours of stale dashboards.

## Knowledge check

1. Why is a fleet-wide shared password worse than per-device certificates, in two concrete ways?
2. When would you choose provisioning by claim over provisioning at manufacture?
3. What does MQTT QoS 2 guarantee, and what does it not?
4. Which Tarnhollow topics are retained, and why not the condition topic?
5. In the Purdue design, which component initiates each connection, and why does that matter?
6. Why is 99.9% accuracy meaningless for Tarnhollow's pump model?

??? success "Answers"
    1. One extracted secret impersonates every device, and revoking it cuts off the whole fleet;
       per-device certificates confine both to one device and allow per-device topic policy.
    2. When devices come from suppliers whose CA you do not control, or you must issue identities from
       your own CA at installation, and a trustworthy claim step (a technician, a purchase record) exists.
    3. Exactly-once delivery between one client and one broker. Not end to end: the broker-to-subscriber
       hop and the write into storage need their own deduplication.
    4. `status` and the gateway `state`: they are current state that a new subscriber needs at once.
       Condition data is a stream where the latest batch alone would mislead and is soon superseded.
    5. Each lower zone initiates outbound: collector to DMZ broker, bridge to cloud. Nothing in IT or
       the cloud can open a connection into OT, so a compromised cloud account has no path to a PLC.
    6. Only 0.06% of machine-hours are positive; predicting "no failure" always scores 99.94%. Use
       precision and recall at the alert budget, evaluated per machine on later periods.

## Architecture discussion questions

1. Tarnhollow's production manager wants to change mould temperature setpoints from the cloud. Design
   the command path: zones, approvals, expiry, acknowledgement, audit, and what stays forbidden.
2. A plant's WAN is down for a week. What would you change in the buffer, the drop policy, and the
   catch-up plan, and what would you tell the quality team in advance?
3. A machine vendor offers its own cloud connector that needs an inbound VPN to each machine. How
   would you evaluate it against IEC 62443 zones and conduits, and what alternative would you offer?

## Summary

IoT architecture starts with identity: a unique key per device, in hardware, provisioned at
manufacture or by claim, rotated and revocable. MQTT 5.0 carries data with QoS, retained state, Will
messages, and session expiry, none of which removes sequence numbers and deduplication. Plants add
OPC UA, control loops that never depend on the cloud, and OT/IT separation: Purdue levels, an
industrial DMZ, IEC 62443 zones and conduits. The edge translates, reduces, and stores and forwards
with sized buffers and capped drains. A digital twin is a state model with sources; predictive
maintenance is the ML lifecycle under label scarcity. Tarnhollow gets pump warnings out, and nothing in.

## Related topics

- **Before:** [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md);
  [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md);
  [Network security architecture](../security-architecture/network-security-architecture.md);
  [ML lifecycle](../ai-ml-foundations/ml-lifecycle.md)
- **Alongside:** [Case study 12](../end-to-end-case-studies/cs-12-data-lakehouse-with-batch-and-streaming-ingestion.md)
  (scooter telemetry); [Case study 24](../end-to-end-case-studies/cs-24-multimodal-knowledge-assistant.md)
  (field technicians); [Logistics and supply chain](logistics-and-supply-chain.md);
  [MLOps](../ai-ml-foundations/mlops.md); [Hybrid connectivity and VPNs](../networking/hybrid-connectivity-and-vpns.md)
- **Next:** [edge and distributed cloud](../emerging-architectures/edge-and-distributed-cloud.md);
  [real-time systems](../emerging-architectures/real-time-systems.md);
  [cyber resilience](../emerging-architectures/cyber-resilience.md).

## References

| Source | Type | Checked |
|---|---|---|
| [MQTT Version 5.0](https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html), OASIS Standard, 7 March 2019 | Standard | 2026-12-12 |
| [MQTT specifications](https://mqtt.org/mqtt-specification/), mqtt.org (status of 5.0 and 3.1.1) | Official overview | 2026-12-12 |
| [OPC UA Online Reference](https://reference.opcfoundation.org/), OPC Foundation (Parts 1-20 at 1.05.x; OPC 40077) | Specification | 2026-12-12 |
| [ISA/IEC 62443 series of standards](https://www.isa.org/standards-and-publications/isa-standards/isa-iec-62443-series-of-standards), ISA | Standards overview | 2026-12-12 |
| [ISA-95 standard](https://www.isa.org/standards-and-publications/isa-standards/isa-95-standard), ISA (levels and the Purdue model) | Standards overview | 2026-12-12 |
| [NIST SP 800-82 Rev. 3, Guide to Operational Technology (OT) Security](https://csrc.nist.gov/pubs/sp/800/82/r3/final), September 2023 | Government guide | 2026-12-12 |
| [NIST IR 8259, Foundational Cybersecurity Activities for IoT Device Manufacturers](https://csrc.nist.gov/pubs/ir/8259/final), May 2020 | Government guide | 2026-12-12 |
| [RFC 5280](https://www.rfc-editor.org/rfc/rfc5280.html) X.509 certificate profile; [RFC 7030](https://www.rfc-editor.org/rfc/rfc7030.html) EST; [RFC 8995](https://www.rfc-editor.org/rfc/rfc8995.html) BRSKI | IETF standards | 2026-12-12 |
| [Sparkplug specification](https://sparkplug.eclipse.org/specification/), Eclipse Foundation (version 3.0) | Specification | 2026-12-12 |

## Review notes

- Canonical page for D26-T05. In depth: per-device X.509 identity and both provisioning routes, MQTT
  5.0 QoS, retained messages, Will, Clean Start and session expiry, store-and-forward sizing, Purdue
  levels with an industrial DMZ, IEC 62443 zones and conduits (principle level), the twin as a state
  model, and predictive maintenance arithmetic. Defined or summarized: device management and OTA,
  sensors, OPC UA, CoAP, AMQP, Sparkplug, OEE, time-series tiers, industrial control and safety
  systems. Edge and distributed cloud (D27-T01) is named without a link.
- New Tarnhollow assumptions: TP-1 to TP-10, a 4 h collector buffer, 1-year certificates renewed 30
  days early, 3,600 s session expiry, 60 s Will delay, and pilot targets of 60% recall at 50%
  precision (targets, not results).
- Checks on 2026-12-12: the OASIS MQTT 5.0 text ("OASIS Standard 07 March 2019"; Session Expiry
  Interval, RETAIN, QoS 0, and `$share` wording); mqtt.org (5.0 current, 3.1.1 older ISO and OASIS
  standard); the OPC UA online reference (Parts 1-20 at 1.05.x, Part 14 PubSub, OPC 40077 1.01);
  ISA's 62443 page (Part 3-2 zones, conduits, target security levels) and ISA-95 page (Purdue model,
  levels 0-4); NIST SP 800-82 Rev. 3 (September 2023), with a Rev. 4 initial public draft whose
  comments closed 30 November 2026, so recheck later; Sparkplug 3.0 (October 2022); RFC titles. All
  reference URLs returned HTTP 200 (opcfoundation.org's overview page returned 403 to scripts).
- The lab ran with `.venv/bin/python` (Python 3.14.7); output pasted unchanged.
