---
title: Media and streaming
description: "Reference architecture for streaming: transcoding ladders, HLS/DASH/CMAF, origin and CDN, live vs VOD latency, DRM, storage tiers, egress cost, and WebRTC."
domain: "Industry-specific solution architecture"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-12
coverage_ids:
  - D26-T04
prerequisites:
  - Caching architecture
  - Transport and application protocols
  - Storage architecture
  - Cloud cost models and FinOps
tags:
  - industry-architectures
  - video-streaming
  - adaptive-bitrate
  - cdn
  - drm
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Media and streaming

> A streaming service is a factory that turns one master file into hundreds of small, cacheable
> pieces, and a delivery network that moves those pieces to millions of screens at the moment they
> are wanted. Almost every hard decision trades three things against each other: picture quality on
> a shaky network, delay behind the live event, and the bill for bytes leaving the network, which
> dwarfs everything else the service pays for.

!!! abstract "Page facts"
    **Level:** Intermediate (segments, manifests, and CDNs: Level 1; ladders, latency budgets,
    and egress arithmetic: Level 2; packaging, DRM, multi-CDN, and live-versus-real-time choices:
    Level 3) · **Status:** Draft · **Time:** 60-75 minutes · **Last verified:** 2026-12-12

## Learning objectives

After this page you should be able to:

- Trace a title from ingest through transcoding, packaging, origin, and CDN to a player, explain
  adaptive bitrate, and compare player rules from measurements.
- Build a live latency budget for standard segments, low-latency HLS, and WebRTC, and say what
  each step costs in requests, resilience, and money.
- Describe the DRM key and licence flow at principle level and separate it from URL signing and
  watermarking.
- Estimate egress, origin traffic, storage tiers, and a codec's payback, and use the arithmetic to
  decide where engineering effort goes.

## Prerequisites

- [Caching architecture](../databases-and-storage/caching-architecture.md#cdn-and-http-caching) — CDN headers, hit ratios.
- [Transport and application protocols](../networking/transport-and-application-protocols.md) — HTTP, WebSocket.
- [Storage architecture](../databases-and-storage/storage-architecture.md#tiering-and-lifecycle-management)
  — object storage tiers and lifecycle policies.
- [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md#data-transfer-and-egress-as-an-architecture-cost-driver)
  — egress as a cost driver and unit economics.

## The problem this solves

A one-hour studio master is tens of gigabytes. A viewer on a train has a few megabits per second
that change every minute, a living-room television fifty, and both expect a picture in two seconds
that never freezes; a live final is watched by hundreds of thousands at the same second. Media
architecture answers by **preparing many versions in advance, cutting them into small pieces, and
pushing the pieces close to viewers**, while protecting licensed content and keeping a petabyte
delivery bill affordable.

## What it is

**Media and streaming architecture** covers the systems that acquire, prepare, protect, store,
deliver, and personalize audio and video: video on demand (VOD), live streaming, audio and podcast
streaming, and real-time communication. Its core capabilities:

| Capability | What it does | Where on this page |
|---|---|---|
| Ingest and media asset management | Receives masters and live feeds; holds titles, rights, artwork, subtitles | Storage; worked example |
| Transcoding | Produces a **ladder** of renditions at several resolutions, bitrates, and codecs | Transcoding |
| Packaging | Cuts renditions into segments and writes manifests (HLS, DASH, CMAF); encrypts | Packaging; DRM |
| Origin and CDN | Serves segments to a cache hierarchy close to viewers | Origin and CDN; global distribution |
| Playback and entitlement | Decides what a viewer may watch, where, and on which device; issues licences | DRM |
| Discovery | Search, browse, and recommendations | Recommendations |
| Real-time communication | Interactive audio and video with sub-second delay | WebRTC |
| Quality of experience (QoE) analytics | Measures start time, stalls, and bitrate from players | Performance |

**Defining non-functional requirements:** video start time, **rebuffering ratio** (stall time ÷
watch time), average delivered bitrate, playback failure rate, live latency, peak concurrent
streams on the biggest night, and **cost per streamed hour**. Availability matters most at
predictable peaks (a premiere, a final), which is when it is hardest.

**Hard problems unique to the industry:** egress dominates cost; live events create synchronized
peaks that cannot be cached in advance; rights differ by territory, window, and device; content
must be protected on devices the service does not control; and quality is perceptual, so "better"
needs measurement, not only bitrate.

## Mental model

Think of a **newspaper printing and distribution network**. The editorial master is kept safely;
presses print editions in several sizes (transcoding) and crate them (packaging) for regional
depots (origin shields) and corner kiosks (CDN edges); readers pick the size that fits their bag
today (adaptive bitrate). **Where it breaks:** a viewer switches edition every few seconds
mid-story, kiosk copies cost little to make but a lot to move, and no newspaper locks itself to
paying readers' glasses (DRM).

## Key terms

| Term | Meaning on this page |
|---|---|
| Mezzanine | A high-quality master file kept as the source for all renditions |
| Rendition / ladder | One encoded version (resolution, bitrate, codec) / the set of renditions for a title |
| Segment / part | A few seconds of one rendition, fetched by HTTP / a sub-segment for low latency |
| Manifest (playlist, MPD) | The index the player reads: renditions, segments, and keys |
| Adaptive bitrate (ABR) | The player choosing a rendition per segment from throughput and buffer |
| HLS / DASH / CMAF | Apple's HTTP Live Streaming / MPEG-DASH / a common segment format both can carry |
| Origin / shield / edge | Source of segments / mid-tier cache that collapses misses / cache near viewers |
| DRM, CDM, licence | Digital rights management / the device's content decryption module / the keys and rules it receives |
| SFU | Selective forwarding unit: a WebRTC server that forwards streams without mixing them |

## How it works

**Figure 1 — From master to screen.** Every VOD title takes this path once; live takes it
continuously.

```mermaid
flowchart TB
    subgraph PREP["Prepare (once per title, or continuously for live)"]
        I["Ingest<br/>mezzanine upload or live feed"] --> T["Transcode<br/>ladder of renditions"]
        T --> P["Package<br/>CMAF segments, HLS and DASH manifests, encryption"]
    end
    subgraph DELIVER["Deliver (per viewer request)"]
        O[("Origin<br/>object storage + origin servers")] --> S["Origin shield<br/>regional mid-tier cache"]
        S --> E["CDN edges<br/>near viewers"]
        E --> PL["Player<br/>ABR, CDM, QoE beacons"]
    end
    P --> O
    PREP ~~~ DELIVER
```

*Figure 1. The preparation pipeline writes to the origin; the delivery path is a cache hierarchy.*

How to read it: preparation is batch compute; delivery is caching and bandwidth, and costs most.

### Video and audio streaming: segments, manifests, and adaptive bitrate

Early web video used **progressive download**: one file over HTTP, played while downloading. It
cannot change quality mid-stream. **HTTP adaptive streaming** cuts each rendition into segments of
a few seconds and publishes a manifest listing them. The player fetches segments with ordinary HTTP
GETs, which is why any HTTP cache or CDN can serve video, and for **each segment** chooses a
rendition:

- **Rate-based** rules estimate throughput from recent downloads and pick the highest rendition
  below a safety fraction of it.
- **Buffer-based** rules pick by how many seconds of video are buffered: low buffer, low bitrate.
- **Hybrid** rules combine both and add hysteresis so quality does not flicker.

All renditions of a title must have **aligned keyframes** at segment boundaries, or switching
mid-stream shows glitches. The lab below compares rules on a train journey.

**Audio streaming** uses the same machinery at tens to hundreds of kilobits per second, so request
rates and catalogue size matter more than bandwidth; players prefetch the next track, podcasts are
often one progressive file, and offline listening relies on an expiring **persistent licence**.

### Transcoding and the bitrate ladder

Transcoding decodes the mezzanine and encodes each rung of the **ladder**. Design points:

- **The ladder** spans the weakest mobile link to the largest screen. A fixed ladder wastes bits on
  simple content (animation) and starves complex content (sport, grain); **per-title** or per-scene
  ladders are chosen from a complexity analysis, judged with perceptual quality metrics (PSNR,
  SSIM, VMAF) rather than bitrate alone.
- **Codecs.** H.264/AVC plays almost everywhere; HEVC and AV1 need fewer bits for the same quality
  but cost more encode compute and need device support, so services publish **multi-codec
  ladders**. Audio has its own ladder (stereo, surround, languages).
- **Chunked parallel encoding.** The mezzanine is split at keyframe boundaries into chunks encoded
  on many workers and stitched, turning hours into minutes. Chunk jobs are idempotent (output path
  derived from title, rung, chunk), so they suit preemptible capacity: a lost chunk is re-queued
  (see [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md)).
- **Live transcoding** runs in real time with no retry window, so encoders run in redundant pairs.

### Packaging: HLS, DASH, and CMAF

| Format | Manifest | Segments | Standard |
|---|---|---|---|
| HLS | Text playlists (`.m3u8`): a multivariant playlist pointing to media playlists | MPEG-2 TS historically; fragmented MP4 (CMAF) today | RFC 8216 (Informational); second-edition draft with low-latency features |
| MPEG-DASH | XML Media Presentation Description (MPD) | Fragmented MP4 | ISO/IEC 23009-1 |
| CMAF | None of its own: HLS or DASH manifests point at it | Fragmented MP4 segments and chunks | ISO/IEC 23000-19 |

Before CMAF, a service stored and cached **two copies** of every segment (TS for HLS, MP4 for
DASH). With CMAF segments and the `cbcs` encryption scheme that both ecosystems accept, **one set
of encrypted segments** serves both manifests, halving storage and doubling the useful size of
every cache. The DASH Industry Forum's interoperability guidelines (IOP version 5) constrain DASH
to CMAF content. Packaging is either **static** (write all segments at publish time) or
**just-in-time** (origin servers package on request from a stored mezzanine rendition), trading
storage for origin CPU and complexity.

### Media storage: masters, renditions, and tiers

| Object | Can it be recreated? | Access | Tier and protection |
|---|---|---|---|
| Mezzanine masters | No (or only from the studio, slowly) | Rare: re-encodes | Archive tier, two regions, versioning and object lock |
| Renditions and segments | Yes, by re-transcoding | Heavy for popular titles, rare for the tail | Standard tier for the head, infrequent-access for the tail |
| Manifests, subtitles, artwork | Yes | Very frequent, small | Standard tier; short TTLs for live manifests |
| Live DVR window | Becomes VOD or expires | Hot for hours | Standard tier with an expiry rule |

Masters are the only irreplaceable asset: protect them like a database backup (see
[object lock](../databases-and-storage/storage-architecture.md#object-versioning-and-object-lock-worm)).
Renditions are derived data, so the question for the long tail is "store or regenerate?" (worked
example: storage nearly always wins). Rights metadata (territory, window, device class) lives with
the title in the asset management system, not in storage paths.

### Origin, shield, and CDN

A **CDN** caches segments at edges near viewers (mechanics on the
[caching page](../databases-and-storage/caching-architecture.md#cdn-and-http-caching) and the
[traffic flow page](../networking/network-security-load-balancing-and-traffic-flow.md#global-load-balancing-anycast-cdn-and-ddos)).
Media-specific rules:

- **Immutable segment URLs** (version or content hash in the path) with long TTLs; only manifests
  change. Live media playlists get TTLs below one segment duration.
- **Origin shield**: a regional mid-tier cache that all edges in a region use on a miss, so a
  popular segment is fetched from the origin once per region, not once per edge.
- **Request collapsing**: when a thousand viewers miss the same new live segment at once, the edge
  and shield send **one** request upstream and hold the rest; without it, live events stampede the
  origin.
- **Byte hit ratio** drives cost; **request hit ratio** drives origin load. Short-lived signed
  URLs stop link sharing cheaply; they are not DRM.

### Global distribution and multi-CDN

Large services use **several CDNs** for resilience, regional performance, and price, steering
viewers by DNS, by the playback API at session start, or mid-stream (the HLS second-edition draft
adds **content steering**, a server-provided list of pathways). The largest also place caches
**inside internet service providers' networks** and pre-position new releases overnight. The
**control plane** (catalogue, entitlements, playback API, licences) runs in a few cloud regions;
the **data plane** (segments) runs on CDNs. Territorial rights are enforced in the control plane:
no manifest and no licence outside the licensed territory.

### VOD and live: the latency budget

VOD has no latency target beyond start time; the player can buffer 30 seconds or more, which
absorbs network dips. Live is a pipeline running against the clock: contribution feed (commonly
SRT or RTMP, increasingly WebRTC ingest via WHIP, RFC 9725), live encoder, packager, origin, CDN,
player. A segment can only be published once it is complete, and the player stays a few segments
behind the live edge for safety. The HLS draft requires a playback distance (`HOLD-BACK`) of at
least three target durations, and for partial segments a `PART-HOLD-BACK` of at least two part
durations (three recommended).

| Mode | Arithmetic (illustrative; measure your own pipeline) | Roughly |
|---|---|---|
| HLS or DASH, 6 s segments | 6 s to complete a segment + 3 × 6 s hold-back + about 2 s encode and delivery | about 26 s |
| 2 s segments | 2 + 3 × 2 + 2 | about 10 s |
| Low-latency HLS, 1/3 s parts | 1/3 + 3 × 1/3 + about 2 | about 3.3 s |
| WebRTC | No segments; frames forwarded as they are encoded | under 1 s |

Low latency is not free: a small buffer stalls on a throughput dip, request rates rise with every
shorter piece (worked example), the CDN must support blocking playlist requests and chunked
transfer (low-latency DASH uses CMAF chunks the same way), and less buffer means less time to fail
over a broken encoder. Choose by what the audience does: a concert can lag 25 seconds; an in-app
quiz or betting on the next point cannot.

### DRM: keys, licences, and entitlements

Studios license content on condition that it is encrypted and decrypted only inside trusted
components. The principle:

1. A **key service** creates content keys per title (often per track or resolution group) under
   HSM-backed protection; the packager fetches them by key ID and encrypts segments once with
   Common Encryption (ISO/IEC 23001-7), `cbcs` scheme.
2. The manifest and initialization segment carry the **key ID** and DRM system data, never the key.
3. The player passes that data to the device's **CDM** (via the W3C Encrypted Media Extensions in
   browsers, or platform media APIs), which produces a **licence request**.
4. The **licence server** checks the **entitlement** (subscription, territory, device, concurrent
   streams) and returns a licence with the content key encrypted to that CDM, plus rules: expiry,
   offline persistence, output protection, and a resolution cap by device security level.
5. Decryption happens inside the CDM; hardware-backed CDMs usually get the top rungs.

**Figure 2 — Starting a protected stream.** The service never sends a content key to application
code.

```mermaid
sequenceDiagram
    participant P as Player app
    participant A as Playback API
    participant C as CDN
    participant M as CDM in device
    participant L as Licence server
    P->>A: play title 812, session token
    A->>A: entitlement, territory, device class, stream count
    A-->>P: manifest URL signed for 6 h, licence token
    P->>C: manifest, init segment
    C-->>P: key ID, DRM system data
    P->>M: create licence request for key ID
    M-->>P: opaque licence request
    P->>L: licence request + licence token
    L->>L: verify token, rules for device security level
    L-->>P: licence, key encrypted to this CDM, 1080p cap
    P->>M: install licence
    P->>C: segments by ABR choice
    M->>M: decrypt and render inside the CDM
```

*Figure 2. The playback API decides entitlement once; the licence server enforces it per device.*

Major device ecosystems each have their own DRM system (Widevine, PlayReady, FairPlay are common
examples), so services run a **multi-DRM** licence front end over one encrypted segment set.
**Signed URLs** stop casual link sharing; **DRM** stops decryption outside trusted devices;
**forensic watermarking** (an invisible per-session mark) identifies the source of a leak that
DRM failed to prevent, for example a camera pointed at a screen.

### Recommendations (reference depth)

Discovery decides what people watch, and so what the CDN serves. The shape is the
[recommendation engine exercise](../system-design-exercises/recommendation-engine.md): viewing
events into a lakehouse, batch candidate generation and ranking, per-profile **rows** precomputed
and cached, and a regional non-personalized fallback. Media adds three twists: a **rights filter**
on every candidate (no title recommended where it is not licensed), **artwork** chosen per
profile, and **cache pre-positioning** driven by predicted demand.

### Real-time communication with WebRTC

Streaming to large audiences tolerates seconds of delay; a conversation does not. **WebRTC** (W3C
WebRTC 1.0; the IETF protocol suite, overview in RFC 8825) sends audio and video over UDP with
media encrypted by DTLS-SRTP, discovering a network path with ICE, STUN, and, when firewalls block
direct paths, a TURN relay. Signalling (offers, answers, candidates) is left to the application,
usually a WebSocket service. Topologies:

| Topology | How | Fits |
|---|---|---|
| Mesh | Every participant sends to every other | Two or three people |
| SFU | Each participant sends one stream (or a few qualities, **simulcast**) to a server that forwards selectively | Meetings, watch parties, interactive classes |
| MCU | Server decodes, mixes, and re-encodes one composite | Legacy endpoints; costly per room |

**Figure 3 — Real-time and broadcast paths side by side.** An SFU serves dozens of interactive
participants; the CDN path serves the large audience.

```mermaid
flowchart TB
    subgraph RT["Real-time path, under 1 s"]
        H["Host and guests<br/>WebRTC"] --> SFU["SFU cluster<br/>forwards simulcast layers"]
        SFU --> G["Interactive participants<br/>tens to hundreds"]
        SIG["Signalling service<br/>WebSocket"] ~~~ TURN["TURN relays<br/>for blocked networks"]
    end
    subgraph BC["Broadcast path, 3-30 s"]
        SFU -->|"WHIP or composite feed"| ENC["Live encoder<br/>ladder"]
        ENC --> PK["Packager<br/>CMAF, low-latency HLS"]
        PK --> CDN["CDN<br/>hundreds of thousands"]
    end
    RT ~~~ BC
```

*Figure 3. A common hybrid: a small interactive group in WebRTC, re-published to a CDN audience.*

How to read it: SFU cost grows per participant, CDN cost only with bytes: use WebRTC where people
interact and HTTP streaming where they watch. The signalling service is a WebSocket fleet like the
one in [case study 06](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md).

## Worked example: Lanternfish Streaming's delivery bill and codec decision

**Lanternfish Streaming** (fictional, `lanternfish.example`) is a subscription video service in
20 countries on three continents, with a library of films and series and a growing live slate
(concerts and a weekly interactive quiz show). It runs its control plane in three cloud regions
and buys delivery from two CDNs. All numbers are **Lanternfish assumptions** (LF-n) or arithmetic
from them; cost rates reuse the repository's illustrative CU rates.

| # | Lanternfish assumption | Value |
|---|---|---|
| LF-1 | Subscribers | 3,000,000 |
| LF-2 | Viewing per subscriber per month | 40 hours |
| LF-3 | Average delivered bitrate, video + audio, after ABR | 4 Mbit/s |
| LF-4 | Peak concurrent VOD streams | 8% of subscribers |
| LF-5 | Edge byte hit ratio / shield hit ratio on edge misses | 90% / 70% |
| LF-6 | Catalogue / new content per month | 20,000 hours / 400 hours |
| LF-7 | Mezzanine bitrate (average) | 50 Mbit/s |
| LF-8 | HD ladder (Mbit/s): 6.0, 4.5, 3.0, 2.0, 1.2, 0.8, 0.5, 0.25, plus 0.75 of audio tracks | 19 Mbit/s total |
| LF-9 | 4K rung | 15 Mbit/s, for 25% of catalogue hours |
| LF-10 | Encode cost: H.264 per HD rung / 4K rung / newer codec per rung | 2 / 20 / 16 vCPU-hours per content hour |
| LF-11 | Newer codec: bit saving at equal quality / share of viewing on capable devices | 30% / 50% |
| LF-12 | Head of the catalogue: share of hours / share of viewing | 10% / 60% |
| LF-13 | Committed CDN rate / cloud internet egress rate | 0.004 / 0.1 CU per GB |
| LF-14 | Biggest live event: concurrent viewers | 400,000 |

Storage rates are the storage page's illustrative 0.05 / 0.025 / 0.005 CU per GB-month (standard /
infrequent / archive); 1 vCPU-hour = 1 CU.

### Step 1 — Delivery volume and peak

- **Viewing:** 3,000,000 × 40 = **120,000,000 hours a month**.
- **Bytes per hour:** 4 Mbit/s × 3,600 s ÷ 8 = 1,800 MB = **1.8 GB**.
- **Delivered:** 120,000,000 × 1.8 GB = **216,000,000 GB (216 PB) a month**.
- **Peak:** 8% × 3,000,000 = 240,000 streams × 4 Mbit/s = **960 Gbit/s**, before any live event.

### Step 2 — The CDN bill and the origin behind it

- **At the committed CDN rate:** 216,000,000 × 0.004 = **864,000 CU a month**. At the cloud
  internet egress rate it would be 21,600,000 CU, 25 times more: at this scale delivery is bought
  under contract, not at list price.
- **Origin traffic:** misses at the edge are 10%; the shield answers 70% of those, so the origin
  serves 10% × 30% = **3%** = 6.48 PB a month. If that left a cloud region at the 0.1 CU egress
  rate it would cost **648,000 CU**, nearly as much as the CDN bill. Lanternfish therefore puts
  shields on private interconnects to the origin regions (a negotiated transfer rate) and works on
  the hit ratio: at 1% origin share the same traffic is 2.16 PB.

### Step 3 — Storage tiers

- **Masters:** 20,000 h × 50 Mbit/s × 3,600 ÷ 8 = **450 TB**; two archive copies in two regions:
  900,000 GB × 0.005 = **4,500 CU a month**.
- **HD renditions:** 19 Mbit/s × 3,600 ÷ 8 = 8.55 GB per content hour × 20,000 = 171 TB; **4K:**
  5,000 h × 6.75 GB = 33.75 TB; total **204.75 TB**. All standard tier: 10,238 CU; head (30% of
  bytes, assumption) standard and the rest infrequent: **6,654 CU**. Without CMAF (separate HLS and
  DASH copies) storage doubles and caches hold half as many titles.
- **Store or regenerate the tail?** One tail hour's HD renditions cost 8.55 GB × 0.025 =
  0.21 CU a month to keep, against 8 rungs × 2 = 16 CU to re-encode: storing is cheaper unless
  the title goes untouched for about 75 months. Regeneration is for format changes, not savings.
- **Storage in total** is about 11,000 CU a month, roughly **1.3% of the CDN bill**.

### Step 4 — Should Lanternfish encode a newer codec?

- **Saving:** 216 PB × 30% × 50% = 32.4 PB a month × 0.004 = **129,600 CU a month**.
- **Whole catalogue:** a one-time re-encode of 20,000 h × 8 rungs × 16 = **2,560,000 CU**, plus
  400 h × 128 = 51,200 CU a month for new content; net saving 78,400 CU a month; payback
  2,560,000 ÷ 78,400 ≈ **33 months**.
- **Head only:** re-encode 10% of hours (2,000 h × 128 = **256,000 CU**), which carry 60% of
  viewing, so the saving is 60% × 129,600 = 77,760 CU a month; new releases forecast into the head
  add 40 h × 128 = 5,120 CU a month; net 72,640; payback 256,000 ÷ 72,640 ≈ **3.5 months**.

**Decision:** encode the newer codec for the head and for new releases predicted to enter it
(the recommendation system's demand forecast is the input), keep H.264 for everything as the
universal fallback, and review the head list monthly. Encode effort follows popularity.

### Step 5 — The live quiz show

Viewers answer questions in the app within 10 seconds, so 26 seconds of latency makes the game
unplayable. With 400,000 viewers (LF-14) at 4 Mbit/s the event needs **1.6 Tbit/s**. Request rates
at the edges: 6 s segments, 400,000 ÷ 6 ≈ 66,700 segment requests/s; 2 s segments, 200,000/s;
low-latency parts of 1/3 s, **1,200,000 part requests/s**, plus blocking playlist requests at a
similar rate. Request collapsing keeps the origin calm: per shield region it sees about three part
requests a second per rendition. **Decision:** low-latency HLS for the quiz (about 3-4 s), standard
2 s segments for concerts, both from one CMAF pipeline; questions are timed against the stream's
embedded program time, so every viewer gets the same answer window whatever their delay.

### Step 6 — Watch parties

Up to eight friends watch together with voice chat: video comes from the CDN as usual, a **sync
service** over WebSocket shares play, pause, and position, and voice goes through an **SFU**. Only
the small interactive part uses real-time infrastructure.

## Real-world architecture example

**Figure 4 — Reference container view of a streaming service** (C4 level 2, generic shape).

```mermaid
flowchart TB
    subgraph CP["Control plane, several cloud regions"]
        API["Playback API<br/>entitlement, CDN steering"] ~~~ LIC["Licence front end<br/>multi-DRM"]
        CAT[("Catalogue and rights<br/>titles, territories, windows")] ~~~ REC["Recommendations<br/>precomputed rows"]
        KEY["Key service<br/>HSM-backed"] ~~~ QOE["QoE analytics<br/>player beacons, stream + lakehouse"]
    end
    subgraph MP["Media pipeline"]
        ING["Ingest and asset management"] --> TRQ["Transcode queue<br/>chunked jobs"]
        TRQ --> TW["Transcode workers<br/>preemptible pool"]
        TW --> PKG["Packager<br/>CMAF, encryption"]
        LIVE["Live encoders<br/>redundant pairs"] --> PKG
    end
    subgraph DP["Delivery plane"]
        ORG[("Origin storage<br/>masters archive, renditions")] --> SH["Origin shields"]
        SH --> CDN1["CDN A"]
        SH --> CDN2["CDN B"]
    end
    CP ~~~ MP
    MP ~~~ DP
    PKG --> ORG
    KEY --> PKG
    KEY --> LIC
    CAT --> API
```

*Figure 4. Control plane in cloud regions, preparation as batch compute, delivery on CDNs.*

How generic patterns from earlier sections apply:

| Generic pattern | Media use |
|---|---|
| Queues, idempotent workers, dead-letter queues | Transcode chunk jobs; failed chunks retried then parked for a human |
| Caching hierarchy, immutable keys, stampede protection | Segments, shields, request collapsing |
| Object storage tiers and object lock | Masters in archive with lock; renditions by popularity |
| Control plane versus data plane | Entitlement and licences (active-active) versus segment bytes |

## Design choices and trade-offs

| Choice | Favour when | Avoid when |
|---|---|---|
| CMAF single segment set | Serving HLS and DASH devices; storage and cache efficiency matter | Old devices that only play TS and cannot be retired |
| Just-in-time packaging | Huge long-tail catalogue; frequent format changes | Peak traffic on few titles, where static segments are cheaper to serve |
| Newer codec | Head titles with many capable devices | Tail titles; few capable devices |
| Low-latency HLS or DASH | Interaction with the stream (quiz, betting, live shopping) | Passive viewing; unstable networks; CDNs without low-latency support |
| WebRTC | Conversation; tens to hundreds of interactive participants | Hundreds of thousands of passive viewers |
| Multi-CDN | Large audience; resilience and price leverage needed | Small service; the steering and monitoring cost more than they save |

## Failure modes and anti-patterns

- **Live stampede on the origin.** Detect: origin request rate tracks viewers, not renditions.
  Prevent: shields, request collapsing, manifest TTLs below a segment, load tests at event scale.
- **One licence server region.** Detect: playback failures everywhere at once. Prevent: licence
  servers active-active across regions; short licence cache in the player for rewinds.
- **Cacheable personal manifests.** Detect: viewers receive someone else's session tokens.
  Prevent: personalized manifests marked `private`, or tokens in cookies, not in shared objects.
- **Egress surprise from a new feature.** Detect: CU per streamed hour jumps (autoplay previews,
  higher default rung). Prevent: unit-cost dashboard per feature; previews at low rungs.
- **Rights checked only in the UI.** Detect: titles play outside their territory through the API.
  Prevent: enforce in the playback API and licence server.

## Security considerations

- **Content protection layers**: signed short-lived URLs, DRM with per-device security levels,
  forensic watermarking for premium titles, and HDCP output rules in licences.
- **Keys**: content keys never leave the key service, packager, and licence servers; access is by
  workload identity, with every key fetch logged (see
  [Data security and privacy](../security-architecture/data-security-and-privacy.md)).
- **Account sharing and credential stuffing**: concurrent-stream limits in the licence server, rate
  limits on login, and device registration.
- **Ingest**: uploaded masters are untrusted files; parse them in sandboxed workers.
- **Personal data**: viewing history is revealing; pseudonymize it in analytics. Privacy law and
  studio security terms add obligations: confirm them with counsel.

## Performance, reliability, and cost

- **Performance**: start time depends on the first segment and the licence round trip; start on a
  modest rung, prefetch the licence while the user browses the title page, and keep the manifest
  small. Measure QoE from player beacons, not server logs.
- **Reliability**: redundant live encoders in two zones feeding two packagers; origins in two
  regions; at least two CDNs for major events; a rehearsed fallback to standard latency if the
  low-latency path misbehaves.
- **Cost**: cost per streamed hour = delivery + origin transfer + storage + encode, divided by
  hours watched. Lanternfish: (864,000 + about 11,000 + 8,400) ÷ 120,000,000 h ≈ **0.0074 CU per
  hour**, about 98% of it delivery. Encode here is the monthly H.264 work for new content:
  400 × 16 + 100 × 20 = 8,400 CU; origin transfer over the negotiated interconnect is left
  unpriced. Bits saved beat almost every other lever.

## Hands-on lab: compare adaptive bitrate rules on a train journey

This mini-lab (Python 3 standard library, run with Python 3.14.7) simulates a player fetching
50 four-second segments from Lanternfish's HD ladder while throughput drops in a tunnel and
recovers. It compares three rate-based rules with different safety factors and a buffer-based rule.

1. Save the script as `abr_sim.py` and run `python3 abr_sim.py`.
2. Which rule stalls, and why does a safety factor of 0.8 avoid it?
3. Add hysteresis to the buffer rule (switch only after two segments agree) and compare switches.

```python
LADDER = [0.25, 0.5, 0.8, 1.2, 2.0, 3.0, 4.5, 6.0]  # Mbit/s, Lanternfish HD ladder (LF-8)
SEG, MAX_BUF = 4.0, 30.0                             # seconds per segment, buffer cap
# Throughput (Mbit/s) seen while fetching each segment: a train ride with a tunnel.
TRACE = [8.0] * 15 + [2.5] * 8 + [0.7] * 5 + [1.5] * 6 + [6.0] * 16


def rate_rule(safety):
    def choose(history, buffer):
        est = len(history[-3:]) / sum(1 / t for t in history[-3:]) if history else 2.0
        fits = [r for r in LADDER if r <= safety * est]
        return fits[-1] if fits else LADDER[0]
    return choose


def buffer_rule(low=8.0, high=24.0):
    def choose(history, buffer):
        if buffer <= low:
            return LADDER[0]
        frac = min(1.0, (buffer - low) / (high - low))
        return LADDER[int(frac * (len(LADDER) - 1))]
    return choose


def play(choose):
    buf, history, stall, stalls, switches, bits, prev = 0.0, [], 0.0, 0, 0, 0.0, None
    startup = None
    for bw in TRACE:
        rung = choose(history, buf)
        fetch = rung * SEG / bw                      # seconds to download this segment
        if startup is None:
            startup = fetch                          # time to first frame
        elif fetch > buf:
            stall += fetch - buf
            stalls += 1
            buf = 0.0
        else:
            buf -= fetch
        buf = min(buf + SEG, MAX_BUF)                # player idles when the buffer is full
        history.append(bw)
        switches += prev is not None and rung != prev
        prev, bits = rung, bits + rung
    return startup, bits / len(TRACE), stall, stalls, switches


print(f"{len(TRACE)} segments of {SEG:.0f} s; mean throughput "
      f"{sum(TRACE) / len(TRACE):.2f} Mbit/s")
print("policy              startup_s  avg_Mbps  stall_s  stalls  switches")
for name, rule in [("rate x1.0", rate_rule(1.0)), ("rate x0.8", rate_rule(0.8)),
                   ("rate x0.6", rate_rule(0.6)), ("buffer 8-24 s", buffer_rule())]:
    s, avg, st, n, sw = play(rule)
    print(f"{name:<18} {s:>9.2f} {avg:>9.2f} {st:>8.2f} {n:>7} {sw:>9}")
```

Output of step 1, as run for this page:

```text
50 segments of 4 s; mean throughput 4.97 Mbit/s
policy              startup_s  avg_Mbps  stall_s  stalls  switches
rate x1.0               1.00      4.09     2.46       2        12
rate x0.8               0.60      3.48     0.00       0        10
rate x0.6               0.60      2.54     0.00       0        10
buffer 8-24 s           0.12      3.59     0.00       0        21
```

??? question "Hint: reading the rows"
    The greedy rule's estimate lags the tunnel, so the buffer drains: two stalls. A 0.8 margin
    gives up about 15% of bitrate and never stalls; 0.6 gives up more for nothing. The buffer rule
    starts fastest but switches 21 times (visible flicker), hence hysteresis or hybrid rules.

## Knowledge check

1. What does CMAF change for storage and cache efficiency, and why does the encryption scheme
   matter?
2. Build the latency arithmetic for 2 s segments with a hold-back of three segments.
3. In the DRM flow, where is the entitlement decided and where is it enforced on the device?
4. Lanternfish's edge hit ratio is 90% and its shield hit ratio 70%. What share of bytes reaches
   the origin, and what happens to origin traffic if the shield is removed?
5. Why does the newer codec pay back in 3.5 months for the head but 33 months for the catalogue?
6. When would you choose WebRTC over low-latency HLS, and what grows with each participant?

??? success "Answers"
    1. One fragmented-MP4 segment set serves HLS and DASH, halving storage and doubling what caches
       hold. Both ecosystems accept the `cbcs` scheme, so one encrypted set serves all DRM systems.
    2. 2 s to complete a segment + 3 × 2 s hold-back + about 2 s of encode and delivery ≈ 10 s.
    3. The playback API decides (subscription, territory, device, stream count) and issues a
       licence token; the licence server enforces it per device, and the CDM enforces the licence
       rules (expiry, resolution cap, output protection) on the device.
    4. 10% × 30% = 3%. Without the shield every edge miss goes to the origin: 10%, more than three
       times the traffic.
    5. The head's 10% of hours carries 60% of viewing, so 10% of the encode cost earns 60% of the
       saving; tail titles cost the same to encode but are rarely watched.
    6. When viewers interact in conversation or need sub-second delay. SFU connections, forwarded
       streams, and server capacity grow per participant, whereas CDN cost grows with bytes only.

## Architecture discussion questions

1. Lanternfish wants autoplay trailers on the home page. Estimate the egress effect for 3,000,000
   subscribers and propose limits that keep cost per streamed hour stable.
2. A sports league offers Lanternfish rights to live matches with betting partners in the app.
   Which latency mode, CDN contract terms, and failure rehearsals would you require?
3. The studio asks for 4K only on hardware-backed CDMs and forensic watermarking for new releases.
   Where in the architecture does each requirement land, and what does it cost?

## Summary

Streaming prepares renditions once and delivers small, cacheable segments through a cache
hierarchy, with each player choosing quality per segment. Ladders are per-title and multi-codec
with aligned keyframes; CMAF and `cbcs` let one encrypted set serve HLS, DASH, and every DRM
system. Masters are archived; renditions are tiered by popularity. Shields and request collapsing
protect the origin; multi-CDN and control-plane rights checks handle global reach. Live latency is
segment duration times hold-back plus pipeline delay, and cutting it costs buffer and requests.
DRM keeps keys in licence servers and CDMs. WebRTC serves conversation; HTTP streaming serves
audiences. For Lanternfish, delivery is about 98% of cost, so codec effort follows popularity.

## Related topics

- **Before:** [Caching architecture](../databases-and-storage/caching-architecture.md);
  [Transport and application protocols](../networking/transport-and-application-protocols.md);
  [Storage architecture](../databases-and-storage/storage-architecture.md);
  [Cloud cost models and FinOps](../finops-and-sustainability/cloud-cost-models-and-finops.md)
- **Alongside:** [Network security, load balancing, and traffic flow](../networking/network-security-load-balancing-and-traffic-flow.md);
  [Recommendation engine exercise](../system-design-exercises/recommendation-engine.md);
  [Application design exercises](../system-design-exercises/application-design-exercises.md#video-streaming)
  (video streaming brief); [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md);
  [Case study 06: real-time notification and event platform](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md);
  [Multi-region disaster recovery](../end-to-end-case-studies/cs-10-multi-region-disaster-recovery.md);
  [Sustainable and carbon-aware architecture](../finops-and-sustainability/sustainable-and-carbon-aware-architecture.md);
  [Other industries](other-industries.md)
- **Next:** [edge and distributed cloud](../emerging-architectures/edge-and-distributed-cloud.md);
  [real-time systems](../emerging-architectures/real-time-systems.md);
  [scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md).

## References

| Source | Type | Checked |
|---|---|---|
| R. Pantos, W. May, [RFC 8216: HTTP Live Streaming](https://www.rfc-editor.org/rfc/rfc8216) (IETF, 2017) | Specification (Informational) | 2026-12-12 |
| R. Pantos, [HTTP Live Streaming 2nd Edition, draft-pantos-hls-rfc8216bis](https://datatracker.ietf.org/doc/draft-pantos-hls-rfc8216bis/) | Internet-Draft (low-latency parts, hold-back rules, content steering) | 2026-12-12 |
| DASH Industry Forum, [Guidelines (IOP version 5)](https://dashif.org/guidelines/) | Industry guidelines (DASH constrained to CMAF, ISO/IEC 23009-1 and 23000-19) | 2026-12-12 |
| W3C, [Encrypted Media Extensions](https://www.w3.org/TR/encrypted-media-2/) | Web standard (CDM interface for browsers) | 2026-12-12 |
| W3C, [WebRTC: Real-Time Communication in Browsers](https://www.w3.org/TR/webrtc/) | W3C Recommendation | 2026-12-12 |
| H. Alvestrand, [RFC 8825: Overview: Real-Time Protocols for Browser-Based Applications](https://www.rfc-editor.org/rfc/rfc8825) | IETF specification | 2026-12-12 |
| [RFC 8656: Traversal Using Relays around NAT (TURN)](https://www.rfc-editor.org/rfc/rfc8656) | IETF specification | 2026-12-12 |
| [RFC 9725: WebRTC-HTTP Ingestion Protocol (WHIP)](https://www.rfc-editor.org/rfc/rfc9725) | IETF specification (Standards Track, March 2025) | 2026-12-12 |
| IETF, [Media Over QUIC working group](https://datatracker.ietf.org/wg/moq/about/) | Working group charter (emerging alternative to segment-based live delivery) | 2026-12-12 |

## Review notes

- Canonical page for D26-T04. In depth: the ingest-transcode-package-origin-CDN path, ABR (real-run
  mini-lab), ladders and codecs, HLS/DASH/CMAF, storage tiers, shields and request collapsing, live
  latency including low-latency HLS, the DRM key and licence flow, egress and codec arithmetic, and
  WebRTC versus streaming. Defined only: audio and podcasts, multi-CDN steering, ISP-embedded
  caches, watermarking, recommendations (linked to the exercise), Media over QUIC. No real company
  is used; DRM systems and codecs are named neutrally as technology.
- New Lanternfish assumptions: LF-1 to LF-14, head renditions at 30% of bytes, about 2 s of encode
  and delivery in the latency table, 100 h of new 4K content a month, eight-person watch parties.
  Recheck: 216 PB, 960 Gbit/s, 864,000 CU, 3% origin (648,000 CU at list egress), 4,500 and
  6,654 CU storage, 75-month break-even, payback 33 vs 3.5 months, 1,200,000 part requests/s,
  0.0074 CU per streamed hour (all rerun in Python on 2026-12-12).
- Checked 2026-12-12: RFC 8216 is Informational; the second edition is
  draft-pantos-hls-rfc8216bis-22, with the RFC Editor, not yet an RFC, and states the `HOLD-BACK`
  (at least 3 target durations) and `PART-HOLD-BACK` (at least 2, recommended 3 part durations)
  rules and content steering. WebRTC 1.0: W3C Recommendation, 13 March 2025. EME: Recommendation
  of 18 September 2017; /TR/ now serves a version 2 Working Draft of 26 November 2026. RFC 9725
  (WHIP): Standards Track, March 2025. DASH-IF IOP v5 constrains DASH to CMAF.
- Not verified: iso.org returned HTTP 403 to scripted checks, so no edition years are given for
  ISO/IEC 23009-1, 23000-19, or 23001-7. Codec savings and encode costs are assumptions. Studio
  security terms and privacy law are left to counsel. All external links returned HTTP 200.
