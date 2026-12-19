---
title: Application design exercises
description: "Ten end-user application design exercises, from a URL shortener to video streaming: brief, scale, dominating decisions, worked numbers, a strong answer, and a grading rubric."
domain: "Architecture problem-solving exercises"
level: Mixed
status: Draft
estimated_time: "40 minutes"
last_verified: 2026-12-17
coverage_ids:
  - D29-T01
tags:
  - system-design-exercises
  - application-design
  - system-design
  - level-2-apply
  - level-3-architect
---

# Application design exercises

> These are the products people use every day: short links, shared files, notifications, chat,
> email, feeds, search, images, video, and live updates. Each one looks simple from the outside and
> hides two or three decisions that make or break it.

!!! abstract "Page facts"
    **Level:** Mixed (each brief is Level 2; the full exercises are Level 3) · **Status:** Draft ·
    **Time:** 40 minutes to read; 45-60 minutes per guided exercise, 60-90 minutes per full exercise ·
    **Last verified:** 2026-12-17

## How to use these exercises

Work every exercise with the [twelve-step design method](design-method.md): understand the problem,
write requirements, estimate, then design boundaries, contracts, data, style, deployment, security,
resilience, operations, and cost, recording trade-offs as you go.

- **Pick one, set a timer.** Spend 45-60 minutes on your own design before looking at any reference
  solution, then compare. Comparing your own attempt teaches more than reading a finished answer.
- **Use the stated scale.** Every number in a brief is a labelled assumption. Most come from the fictional
  AtlasMart retailer used across this site; a few exercises (the URL shortener, email) use their own
  fictional company because AtlasMart would not build that product. Do the estimate before any boxes and
  arrows; it decides which of the three decisions matters most.
- **Start from the three decisions.** Each brief names the decisions that dominate the design. A strong
  answer makes each one explicitly, names the rejected alternative, and says what would change the choice.
- **Read first.** The listed pages hold the concepts each exercise assumes; read them before you start,
  not after.
- **Then check yourself.** Each guided exercise ends with worked numbers, a strong answer, common
  mistakes, and two self-check questions. Read them only after your own attempt, then score yourself with
  the [grading rubric](#how-to-grade-your-answer). A different choice with a stated reason and an honest
  trade-off is not a mistake.
- **Full exercises** contain a problem statement, requirements, scale arithmetic, progressive hints, a
  reference solution, alternatives, failure modes, and an evaluation rubric. The
  [URL shortener](url-shortener.md) has one; the other nine are guided exercises on this page, and the
  status line names the case study or topic page that goes deeper where one exists.
  For infrastructure building blocks (caches, rate limiters, schedulers), see the
  [infrastructure component exercises](infrastructure-component-exercises.md).

## Exercises

### URL shortener

- **Brief.** Design a service that turns long URLs into short codes, redirects anyone who opens a short
  link, and shows owners daily click statistics. The fictional company Quillo must also be able to disable
  a phishing link everywhere within a minute.
- **Scale to assume.** 10,000,000 new links per month and 100 redirects per link, so about 390 redirects
  per second on average and 3,500 per second at the campaign design peak; 600 million links over five
  years.
- **Decisions that dominate.** (1) Short-code generation: random codes with collision checks, a counter
  with encoding, or pre-allocated ranges, and how unpredictable the codes must be. (2) The redirect read
  path: cache placement, permanent versus temporary redirects, and how a disabled link is purged from
  caches. (3) Click analytics kept off the redirect path: an asynchronous event pipeline with aggregation.
- **Read first.** [Capacity estimation](../performance-and-scalability/capacity-estimation.md);
  [Caching architecture](../databases-and-storage/caching-architecture.md);
  [API design](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md);
  [Transport and application protocols](../networking/transport-and-application-protocols.md) (HTTP
  redirects and caching).
- **Status.** Full exercise: [Design a URL shortener](url-shortener.md).

### File sharing

- **Brief.** Design a file-sharing service for AtlasMart's business portal, where suppliers and business
  customers upload invoices, specification sheets, and product media and share them with named people or
  by expiring link. Files must be scanned for malware before anyone else can download them.
- **Scale to assume.** 20,000 business users, 50,000 uploads per day averaging 2 MB with a 2 GB maximum
  (assumptions): 50,000 × 2 MB = 100 GB per day, about 36.5 TB per year before versions and copies.
- **Decisions that dominate.** (1) Upload path: resumable, chunked uploads directly to object storage with
  short-lived signed URLs, keeping large bodies away from the application servers. (2) The sharing and
  permission model: owners, groups, expiring links, and how every download is authorized and audited.
  (3) Storage lifecycle: versioning, deduplication, quarantine until scanned, and tiering cold files.
- **Worked numbers.** Request rate is trivial: 50,000 ÷ 86,400 s ≈ 0.58 uploads per second. Bandwidth and
  storage are not: 100 GB ÷ 86,400 s ≈ 1.2 MB/s (about 9 Mbit/s) on average, and 36.5 TB a year. A 2 GB
  file sent in 8 MB parts (assumption AE-1) is 2,000 ÷ 8 = 250 parts, each retryable on its own. Metadata
  stays small: 50,000 × 365 ≈ 18.3 million file records a year, comfortable for one relational database.
- **A strong answer.**
    - **Upload:** the API opens an upload session and returns a short-lived signed URL per part; the
      client sends parts straight to object storage, then calls "complete". Application servers never
      carry file bodies.
    - **Quarantine:** a completed upload is stored with state `pending`; an object-created event starts
      the scanner, which marks the version `clean` or `blocked`. Download endpoints refuse anything else.
    - **Permissions:** relational tables for files, versions, shares, and grants; the service authorizes
      every download, then issues a signed download URL valid for minutes. Expiring links are random
      tokens stored hashed, with an expiry and a revoked flag. Every upload, share, and download is
      written to an append-only audit log.
    - **Lifecycle:** a per-file version limit, deduplication by content hash only within one tenant
      (across tenants it reveals that someone else holds the same file), and a rule that moves files
      nobody has opened for a long time to a cheaper tier.
    - **Most forgotten:** revocation latency. A signed URL already handed out works until it expires, so
      its lifetime is the real revocation window; keep it to minutes.
- **Common mistakes.**
    - Streaming 2 GB uploads through application servers, which then need large buffers, long timeouts,
      and their own retry logic.
    - Making files downloadable before the scan completes, or never rescanning when signatures update.
    - Public, non-expiring links as the default way to share.
- **Self-check.** (1) A supplier loses access at 10:00; until when can they still download a file they
  opened at 09:59, and why? (2) Where does a 2 GB upload resume after the network drops at 1.5 GB?
- **Read first.** [API design](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md);
  [Relational databases and SQL internals](../databases-and-storage/relational-databases-and-sql-internals.md)
  (metadata); [Storage architecture](../databases-and-storage/storage-architecture.md);
  [Data security and privacy](../security-architecture/data-security-and-privacy.md).
- **Status.** Guided exercise (this page); full write-up not planned. The business portal this serves is
  part of [Application architecture for web, mobile, and SaaS](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md).

### Notification service

- **Brief.** Generalize AtlasMart's Notification Worker into a notification service every team can use
  for email, SMS, and mobile push, honoring customer preferences and quiet hours. Transactional messages
  ("your parcel is out for delivery") must never wait behind a marketing campaign.
- **Scale to assume.** 60,000 orders per day × about 4 transactional notifications = 240,000 per day; plus
  marketing campaigns of 2,000,000 recipients sent within an hour: 2,000,000 ÷ 3,600 ≈ 556 per second
  (assumptions).
- **Decisions that dominate.** (1) Separation of transactional and bulk traffic: separate queues, quotas,
  and provider capacity. (2) Channel abstraction with provider failover and per-provider rate limits.
  (3) Deduplication and idempotency (one message per event even with retries), plus preferences, opt-out,
  and quiet-hours rules applied before sending.
- **Worked numbers.** Transactional traffic averages 240,000 ÷ 86,400 s ≈ 2.8 per second; a campaign at
  556 per second is about 556 ÷ 2.8 ≈ 200 times that, which is why the lanes must be separate. The
  deduplication store takes 240,000 + 2,000,000 = 2,240,000 keys on a campaign day; at about 100 B per key
  kept 7 days (assumption AE-2), 2,240,000 × 7 × 100 B ≈ 1.6 GB.
- **A strong answer.**
    - **Lanes:** a transactional lane and a bulk lane with separate queues, consumer pools, and reserved
      provider quota, so a campaign can be slowed or paused without touching parcel updates.
    - **Idempotency:** a deterministic notification id (source event id + template + recipient) recorded
      before the provider call; a retry with the same id does nothing, and an ambiguous provider timeout
      is resolved by priority (re-send a delivery notice, drop a duplicate marketing message).
    - **Rules at send time:** preferences, consent, frequency caps, and quiet hours in the recipient's
      time zone are checked when the message is about to leave, not when the campaign was queued.
    - **Channels:** one adapter per channel, two providers for email and SMS with health-based failover,
      and a per-provider rate limiter set to the contracted rate. A campaign expander pages through the
      audience and feeds the bulk lane at the target 556 per second, with a kill switch.
    - **Most forgotten:** the feedback loop. Bounces, complaints, unsubscribes, and dead device tokens
      must flow back into the preference store, or the service keeps paying to reach dead addresses and
      erodes its sender reputation.
- **Common mistakes.**
    - One shared queue, so a password reset waits behind two million marketing emails.
    - Retrying provider calls without an idempotency key: the customer gets the same SMS three times, and
      AtlasMart pays three times.
    - Checking preferences only when a campaign is created, an hour before the last message leaves.
- **Self-check.** (1) A campaign starts at 18:00; how long does an "out for delivery" message created at
  18:00:05 wait in your design? (2) The SMS provider times out after possibly accepting a message; what
  does your service do next, and why?
- **Read first.** [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md);
  [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md);
  [Integration architecture](../application-and-api-architecture/integration-architecture.md);
  [Lab 04: idempotency and duplicates](../labs/lab-04-idempotency-and-duplicates.md);
  [Case study 06: real-time notification and event platform](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md).
- **Status.** Guided exercise (this page); full write-up not planned. [Case study 06](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md)
  builds the same shape at full depth for a different fictional company (priority lanes, idempotent sends,
  provider failover), and the [e-commerce page](../industry-architectures/e-commerce.md) places it among
  AtlasMart's bounded contexts.

### Chat

- **Brief.** Design customer-support chat for AtlasMart: a customer opens a conversation from the app,
  it is routed to an available agent, both see messages in order with delivery and read receipts, and the
  history is kept for later review. Agents handle several conversations at once.
- **Scale to assume.** 2% of 400,000 DAU start a chat each day: 8,000 conversations × 20 messages =
  160,000 messages per day; 300 agents online at peak; up to 10,000 concurrently connected customers
  (assumptions).
- **Decisions that dominate.** (1) Connection layer: persistent connections (WebSocket) through a
  connection gateway, and how a message reaches the gateway holding the recipient's connection.
  (2) Ordering and storage per conversation: a per-conversation sequence number and an append-only message
  store. (3) Offline delivery and resynchronization after reconnect, plus agent routing and assignment.
- **Worked numbers.** 160,000 ÷ 86,400 s ≈ 1.85 messages per second on average, 1.85 × 5 ≈ 9.3 at a
  ×5 daily peak (the top of the capacity page's 2-5× range). At 1 KB stored per message with metadata
  (assumption AE-3), 160,000 × 1 KB = 160 MB a day, about 58 GB a year. 10,000 + 300 = 10,300
  connections fit on a few gateway nodes, one or more per zone. Chat is a correctness problem far more
  than a scale problem.
- **A strong answer.**
    - **Connections:** WebSocket to a stateless gateway fleet; a connection registry (user to gateway
      node) in a shared store with a TTL refreshed by heartbeats; the chat service looks up the node and
      forwards the message to it.
    - **Ordering:** the chat service assigns the per-conversation sequence number on write (a conditional
      insert on conversation id and sequence); clients order by it, never by device clocks, and a
      client-generated message id makes resends idempotent.
    - **Storage and receipts:** an append-only message table partitioned by conversation id; read
      receipts kept as one "last read sequence" per participant, not one row per message.
    - **Reconnect:** the client sends the last sequence it saw and the server replays the gap; a mobile
      push notification wakes a customer whose app is closed.
    - **Routing:** an assignment queue that respects agent skills and a per-agent conversation limit, and
      shows the customer their position.
    - **Most forgotten:** an agent whose laptop disconnects mid-conversation. Define a grace period, then
      reassign with the full history, so the customer is not left talking to nobody.
- **Common mistakes.**
    - Treating "written to the WebSocket" as "delivered"; without acknowledgements and resynchronization,
      messages vanish silently on reconnect.
    - Ordering by client timestamps, which drift.
    - Forgetting that transcripts are personal data: agents see only conversations assigned to them, and
      retention has a stated limit.
- **Self-check.** (1) The gateway node holding a customer's connection crashes; trace how the customer
  receives the two messages the agent sent while they reconnected. (2) How does a client know message 41 is
  missing when message 42 arrives?
- **Read first.** [Transport and application protocols](../networking/transport-and-application-protocols.md);
  [Distributed systems fundamentals](../distributed-systems/distributed-systems-fundamentals-time-and-coordination.md)
  (ordering); [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md);
  [Real-time systems](../emerging-architectures/real-time-systems.md).
- **Status.** Guided exercise (this page); full write-up not planned. Connection gateways and registries
  are covered in [Real-time systems](../emerging-architectures/real-time-systems.md) and in ADR-04 of
  [case study 06](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md).

### Email

- **Brief.** Design a hosted email service for a fictional regional provider: receive mail for customer
  domains, store mailboxes, let users read and search them on the web and in mail clients, and send
  outbound mail that recipients' providers accept rather than mark as spam.
- **Scale to assume.** 1,000,000 mailboxes receiving 40 messages each per day: 40,000,000 ÷ 86,400 ≈ 463
  messages per second on average; 75 KB average message, so about 3 TB of new mail per day (exercise
  assumptions).
- **Decisions that dominate.** (1) Inbound pipeline: mail exchangers, spam and malware filtering, and
  queueing before delivery to mailboxes. (2) Mailbox storage: message metadata in a database partitioned by
  mailbox, bodies and attachments in object storage, and a per-user search index. (3) Outbound deliverability:
  sender authentication (SPF, DKIM, DMARC), reputation management, and retrying queues.
- **Worked numbers.** 3 TB × 365 ≈ 1.1 PB a year before replicas, so storage, not message rate, drives
  cost. Per mailbox, 40 × 75 KB × 365 ≈ 1.1 GB a year, which is why quotas exist. Metadata grows by
  40,000,000 × 365 ≈ 14.6 billion rows a year, so the metadata store must be partitioned by mailbox.
- **A strong answer.**
    - **Inbound:** mail exchangers in at least two zones behind several MX records; they check sender
      authentication and reputation during the SMTP session, accept a message only after writing it to a
      durable queue, and filter content asynchronously before mailbox delivery.
    - **Storage:** per-message metadata (folder, flags, a per-folder increasing id that mail clients
      rely on) partitioned by mailbox; bodies and attachments in object storage, with an attachment sent
      to many local recipients stored once.
    - **Search and access:** a per-mailbox index updated on delivery, so a search never touches another
      user's data; stateless web and mail-client front ends over one mailbox service.
    - **Outbound:** DKIM signing per customer domain, SPF and DMARC records published by each customer,
      separate sending IP pools by traffic type, and retry queues that back off for days before bouncing.
    - **Most forgotten:** abuse from inside. One compromised account sending spam damages the reputation
      of every customer's mail, so outbound needs per-account rate limits and anomaly alerts.
- **Common mistakes.**
    - Answering the sending server's "250 OK" before the message is durably stored, so a crash loses mail
      the sender believes was delivered.
    - Bodies and attachments stored in the relational database next to the metadata.
    - Treating deliverability as one-time configuration rather than ongoing operation (reputation
      monitoring, complaint feedback, gradual warm-up of new sending addresses).
- **Self-check.** (1) A disk fails between accepting a message and delivering it to the mailbox; is the
  message lost? (2) A customer's domain has no DMARC record; what do you tell them, and what can you not
  fix on their behalf?
- **Read first.** [Networking fundamentals: IP, CIDR, routing, and DNS](../networking/networking-fundamentals-ip-cidr-routing-and-dns.md);
  [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md);
  [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md);
  [Storage architecture](../databases-and-storage/storage-architecture.md);
  [Application security](../security-architecture/application-security.md).
- **Status.** Guided exercise (this page); full write-up not planned.

### Social feed

- **Brief.** AtlasMart adds a social shopping feed: customers follow sellers, creators, and friends and see
  their posts and reviews in a personalized feed. A handful of popular sellers have hundreds of thousands
  of followers.
- **Scale to assume.** 400,000 DAU opening the feed 5 times a day = 2,000,000 feed reads per day; 50,000
  posts per day; 200 followers on average and 500,000 for the most-followed accounts (assumptions). Fan-out
  on write: 50,000 × 200 = 10,000,000 feed inserts per day ≈ 116 per second.
- **Decisions that dominate.** (1) Fan-out on write versus fan-out on read, and the hybrid for accounts with
  huge followings. (2) Feed storage and caching per user: how many items, how long, and in what store.
  (3) Ranking: chronological versus scored, and where the ranking runs.
- **Worked numbers.** Reads average 2,000,000 ÷ 86,400 s ≈ 23 per second, 23 × 5 ≈ 116 at a ×5 daily
  peak. One post by a 500,000-follower account is 500,000 inserts in one burst, 5% of the day's 10,000,000.
  Feeds materialized only for daily-active users and capped at 500 entries of 16 B (post id and score;
  assumption AE-4) take 400,000 × 500 × 16 B = 3.2 GB, which fits in memory.
- **A strong answer.**
    - **Hybrid fan-out:** fan-out on write for ordinary accounts; accounts above a follower threshold
      (10,000 here, a tunable design parameter, assumption AE-5) are not fanned out, and their recent
      posts are merged in at read time.
    - **Feed store:** a capped list of post ids per active user in an in-memory store, partitioned by user
      id and rebuilt on demand for someone returning after a long absence.
    - **Hydration:** posts stored once and fetched by id through a cache, so an edit or delete never
      rewrites millions of feed entries.
    - **Ranking:** start chronological; when scoring arrives, rank a few hundred candidates at read time
      in a ranking service, with chronological order as the fallback when it is slow.
    - **Most forgotten:** deletes, blocks, and privacy changes. Posts already fanned out must disappear,
      which is simplest as a filter applied at read time.
- **Common mistakes.**
    - Pure fan-out on write, which falls over on the first very popular account.
    - Copying full post bodies into every follower's feed.
    - Keeping feeds warm for every registered user, most of whom never open the feed.
- **Self-check.** (1) A seller with 500,000 followers posts; what work happens in the next second, and
  what happens when a follower opens the feed? (2) A post is removed for breaking the rules; how long
  until it disappears from every feed?
- **Read first.** [Caching architecture](../databases-and-storage/caching-architecture.md);
  [Capacity estimation](../performance-and-scalability/capacity-estimation.md);
  [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md);
  [NoSQL databases](../databases-and-storage/nosql-databases.md).
- **Status.** Guided exercise (this page); full write-up not planned.

### Search engine

- **Brief.** Design AtlasMart's product search engine: customers type a query and get relevant,
  in-stock products in a fraction of a second, with filters and typo tolerance. Price and stock changes
  must appear in results within a minute. (A web-scale crawler and search engine is a stretch variant.)
- **Scale to assume.** 50,000 products (150,000 SKUs); 400,000 DAU × 6 searches = 2,400,000 queries per day ≈ 28 per
  second on average, × 5 daily peak × 3 sale-day factor ≈ 420 per second; 50,000 product updates per day
  (assumptions, using the capacity page's peak factors).
- **Decisions that dominate.** (1) Index build and update path: full rebuilds plus near-real-time updates
  from catalogue change events. (2) Relevance: text matching, ranking signals, and how relevance is
  evaluated. (3) Index sharding and replication for query throughput and availability.
- **Worked numbers.** The [e-commerce page](../industry-architectures/e-commerce.md) sizes it: 50,000 × 8
  KB = 400 MB of documents (about 600 MB on disk once indexed, as the
  [search page](../emerging-architectures/search-architecture.md) sizes it), one shard with a full copy on each node; a readiness test at 420 × 1.5 = 630
  queries per second ÷ 150 per node = 4.2, so 5 nodes across three zones. Updates average 50,000 ÷
  86,400 s ≈ 0.58 per second, so freshness is threatened by bursts (a bulk price change), not the average.
- **A strong answer.**
    - **Derived index:** the catalogue store stays the system of record; an indexer consumes catalogue,
      price, and stock change events (published through an outbox) and applies partial updates in
      seconds, rate-limited so a bulk publish cannot flood the cluster.
    - **Rebuild:** a nightly full rebuild into a new index, switched by an alias after checks, repairs
      drift and allows mapping changes without downtime.
    - **Size by queries, not data:** replicate the single shard and add replicas the day before a sale.
    - **Relevance:** text matching with typo tolerance and synonyms, boosted by business signals such as
      availability and conversion; price and stock in results are hints that checkout re-reads.
    - **Most forgotten:** measuring relevance. A judged set of common queries, the zero-result rate, and
      click-through show whether a ranking change helped; without them relevance is opinion.
- **Common mistakes.**
    - `LIKE` queries against the catalogue database.
    - Sharding a 400 MB index "for scale" when the load needs replicas, not shards.
    - No full rebuild, so an index that drifts from the catalogue can never be repaired.
- **Self-check.** (1) A product sells out; trace the path, and the time, until it stops showing as in
  stock. (2) Which number would make you split the index into several shards?
- **Read first.** [Relational databases and SQL internals](../databases-and-storage/relational-databases-and-sql-internals.md)
  (why the database is not the search engine); [Programming fundamentals, data structures, and algorithms](../foundations/programming-fundamentals-data-structures-and-algorithms.md);
  [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md);
  [Search architecture](../emerging-architectures/search-architecture.md);
  [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md).
- **Status.** Guided exercise (this page); full write-up not planned. AtlasMart's search tier is worked
  in [E-commerce architecture](../industry-architectures/e-commerce.md) and
  [Search architecture](../emerging-architectures/search-architecture.md).

### Image hosting

- **Brief.** Design how AtlasMart stores, processes, and serves product images uploaded by marketplace
  sellers: originals kept, several sizes and formats generated, and every product page loading images fast
  on mobile networks.
- **Scale to assume.** 200,000 new images per day at 3 MB each = 600 GB of originals per day; 5 renditions
  per image; 40,000,000 image views per day ≈ 463 per second, with 95% served from the CDN, so about 23
  per second reach the origin (assumptions).
- **Decisions that dominate.** (1) Processing pipeline: asynchronous resizing after upload versus
  on-the-fly transformation with caching. (2) Storage and delivery: object storage behind a CDN with
  immutable, versioned URLs so caches never need purging. (3) Upload safety: content-type validation,
  size limits, metadata stripping, and moderation.
- **Worked numbers.** 200,000 ÷ 86,400 s ≈ 2.3 uploads per second, × 5 renditions ≈ 11.6 resize jobs per
  second: a small worker pool. At 200 KB per rendition (assumption AE-6), renditions add 200,000 × 5 ×
  200 KB = 200 GB a day, so 600 + 200 = 800 GB a day, about 292 TB a year. Originals are three quarters
  of that and are rarely read after processing, so they belong in a cheaper tier.
- **A strong answer.**
    - **Upload safety:** a signed URL into a quarantine area; a worker checks the file's real format, not
      the declared content type, enforces byte and pixel limits, decodes in a sandbox, strips metadata
      such as location, and re-encodes.
    - **Renditions:** generated asynchronously for the five known sizes; on-the-fly transformation, if
      used at all, accepts only an allow-list of sizes.
    - **Immutable URLs:** a content hash or version in every URL with a long cache lifetime; a replaced
      image gets a new URL, so routine changes never need a CDN purge.
    - **Delivery:** CDN with an origin shield; modern formats with a fallback, and the format in the cache
      key. Moderation (automated checks plus a human queue) runs before a new seller's images go public.
    - **Most forgotten:** takedown. Immutable URLs remove routine purges, but a legal or safety takedown
      must still delete the object, purge the CDN, and deal with copies in backups.
- **Common mistakes.**
    - Resizing on the fly from arbitrary width and height parameters, which lets anyone fill the cache
      and burn origin CPU with unique URLs.
    - Serving uploaded files byte for byte, without re-encoding or stripping metadata.
    - Reusing one URL for a changed image, then fighting stale caches.
- **Self-check.** (1) The CDN hit ratio falls from 95% to 80% on sale day; how many requests per second
  reach your origin, and does it cope? (2) A seller uploads a 50,000 × 50,000 pixel image; which check
  stops it, and where does that check run?
- **Read first.** [Caching architecture](../databases-and-storage/caching-architecture.md) (CDN and HTTP
  caching); [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md);
  [Capacity estimation](../performance-and-scalability/capacity-estimation.md);
  [Storage architecture](../databases-and-storage/storage-architecture.md);
  [Network security, load balancing, and traffic flow](../networking/network-security-load-balancing-and-traffic-flow.md).
- **Status.** Guided exercise (this page); full write-up not planned. Media storage tiers and origin
  shielding are covered in [Media and streaming](../industry-architectures/media-and-streaming.md); the
  product pages that show these images are in [E-commerce architecture](../industry-architectures/e-commerce.md).

### Video streaming

- **Brief.** Design video for AtlasMart: a library of on-demand product videos and live shopping events
  where a presenter demonstrates products to a large audience who can buy while watching.
- **Scale to assume.** 50,000 on-demand videos; a live event with 100,000 concurrent viewers at 3 Mbit/s
  average = 300 Gbit/s of delivery, which only a CDN can serve (assumptions).
- **Decisions that dominate.** (1) Transcoding and packaging: the bitrate ladder and adaptive streaming
  formats. (2) Delivery: CDN distribution, origin shielding, and what happens when a CDN edge fails mid-event.
  (3) Live latency target: a few seconds of delay with standard segments versus lower latency at higher cost,
  and how the purchase button stays in sync with the stream.
- **Worked numbers.** A one-hour event (assumption AE-7) delivers 300 Gbit/s × 3,600 s ÷ 8 = 135,000 GB,
  about 135 TB. With 2 s segments and a 5-rung ladder (assumption AE-8), each origin shield asks the origin
  for 5 ÷ 2 = 2.5 segments per second plus playlists, however many viewers sit behind it, provided requests
  are collapsed. The [media page's](../industry-architectures/media-and-streaming.md) latency budget puts
  2 s segments at about 10 s behind live and low-latency parts at about 3.3 s.
- **A strong answer.**
    - **VOD:** transcode each upload once into the ladder, package once as CMAF with HLS and DASH
      playlists, keep masters in a cold tier, and serve segments from the CDN with immutable URLs.
    - **Live pipeline:** a contribution feed with a backup encoder, cloud transcoding and packaging,
      origin, shield, and CDN; two CDNs for an event this size, with viewers steered at session start.
    - **Latency and sync:** low-latency parts, because viewers act on what they see; the "now showing"
      product travels as timed metadata inside the stream, so the buy button changes when the viewer sees
      the product, not when a server clock says so.
    - **Protection:** short-lived signed playlist URLs and no DRM, because these are AtlasMart's own
      promotional videos; licensed content would change that judgment.
    - **Most forgotten:** the commerce spike. The product reveal turns viewers into buyers within seconds,
      so the buy path needs flash-sale protections
      ([case study 04](../end-to-end-case-studies/cs-04-e-commerce-with-flash-sale-traffic.md)).
- **Common mistakes.**
    - Live segments served from the origin with no shield or request collapsing.
    - The lowest latency everywhere, paying higher request rates and more stalls where 10 s would do.
    - A purchase button driven by a server timer rather than by the stream.
- **Self-check.** (1) One CDN fails ten minutes into the event; what do viewers see, and for how many
  seconds? (2) What does each extra rung in your ladder cost in storage, encoding, and cache hit ratio?
- **Read first.** [Transport and application protocols](../networking/transport-and-application-protocols.md);
  [Caching architecture](../databases-and-storage/caching-architecture.md);
  [Performance fundamentals and Little's Law](../performance-and-scalability/performance-fundamentals-and-littles-law.md);
  [Media and streaming architecture](../industry-architectures/media-and-streaming.md);
  [Network security, load balancing, and traffic flow](../networking/network-security-load-balancing-and-traffic-flow.md).
- **Status.** Guided exercise (this page); full write-up not planned. The full reference architecture,
  with a worked delivery bill, is [Media and streaming](../industry-architectures/media-and-streaming.md).

### Real-time messaging

- **Brief.** Design the service that pushes live updates to connected browsers and apps: tracking status
  changes as they happen and flash-sale stock counters that tick down in front of shoppers. Unlike chat,
  this is one-to-many publish and subscribe, mostly server to client.
- **Scale to assume.** 100,000 concurrently connected clients at sale peak (assumption, 70% mobile web);
  70 tracking events per second at peak (NFR-4), each delivered to the few clients watching that shipment;
  a stock counter updated 10 times per second broadcast to all 100,000 clients = 1,000,000 messages per
  second.
- **Decisions that dominate.** (1) Protocol and connection gateway: WebSocket or server-sent events,
  connection limits per node, and reconnect storms after a deployment. (2) Publish-subscribe backbone and
  topic routing between producers and the gateways holding subscribers. (3) Delivery semantics: best effort
  with resynchronization on reconnect, coalescing updates (send only the latest counter), and backpressure
  for slow clients.
- **Worked numbers.** The counter dominates: 1,000,000 messages per second against 70 for tracking. At
  about 100 B per message (assumption AE-9) that is 100 MB/s, about 800 Mbit/s of egress; coalescing to
  one counter update per client per second cuts it tenfold, to 100,000 messages per second. If a
  deployment drops every client and all reconnect within 10 s (assumption AE-10), gateways face 100,000 ÷
  10 = 10,000 new connections per second; random jitter over 60 s brings that to 100,000 ÷ 60 ≈ 1,667.
- **A strong answer.**
    - **Protocol:** server-sent events where push is one-way, WebSocket where clients also send; either
      way a gateway fleet across three zones, sized by connections per node rather than by CPU.
    - **Backbone:** publish-subscribe between producers and gateways, one topic per shipment and per hot
      counter; each gateway subscribes only to topics its clients watch.
    - **Semantics:** best effort with a version number per topic; a reconnecting client sends the versions
      it holds and receives current state, not every missed message.
    - **Coalescing and backpressure:** the gateway keeps only the latest value per topic per client, so a
      slow client gets fewer, newer updates instead of a growing buffer. Deployments drain gateways
      gradually and tell clients to reconnect with jitter.
    - **Most forgotten:** authorization per subscription. A customer may watch only their own shipments
      (NFR-5), checked when they subscribe, not only when they connect.
- **Common mistakes.**
    - Queueing every counter update for every client, so slow mobile clients exhaust gateway memory.
    - Durable, exactly-once messaging for transient state that is replaced ten times a second.
    - Restarting all gateways at once and creating the reconnect storm the design should absorb.
- **Self-check.** (1) A client is offline for two minutes; what does it receive when it returns? (2) How
  many gateway nodes do you need, and which resource limits each one?
- **Read first.** [Transport and application protocols](../networking/transport-and-application-protocols.md);
  [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md);
  [Resilience mechanics: timeouts, retries, and backpressure](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md);
  [Real-time systems](../emerging-architectures/real-time-systems.md);
  [Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md).
- **Status.** Guided exercise (this page); full write-up not planned. AtlasMart's live tracking push and
  stock counter are worked in [Real-time systems](../emerging-architectures/real-time-systems.md); the
  WebSocket gateway fleet of [case study 06](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md)
  is a full-depth example.

## How to grade your answer

Score your design row by row after comparing it with the strong answer. Aim to clear every "weak"
cell before chasing "strong" ones; a design that is adequate everywhere beats one that is brilliant on
scaling and silent on security.

| Dimension | Weak | Adequate | Strong |
|---|---|---|---|
| Requirements and numbers | Starts drawing; no estimate | Lists functional requirements and average rates | Derives average and peak from the brief, finds the number that dominates (bandwidth for video, fan-out for feeds, storage for email), and lets it drive the design |
| Data model | "A database" | Names entities and a store for each | Keys and partitioning follow the access pattern (messages by conversation, mail by mailbox, feeds by user); says which store is the source of truth |
| Scaling | "Add servers" | Scales stateless tiers and caches reads | Finds the real bottleneck (hot accounts, connections, egress, provider quotas) and handles it explicitly |
| Failure handling | "It is replicated" | Names retries and replication | Says what the user sees when each dependency fails and how state resynchronizes afterwards |
| Security | Not mentioned | Authentication and TLS | Per-object authorization, the product's abuse case (phishing, malware, spam, scraping), personal data minimized and retained for a stated period |
| Cost | Not mentioned | Names the expensive resource | Puts a number on the dominant cost (storage per year, CDN delivery, provider messages) and one way to cut it |
| Trade-offs | One option presented as the answer | Mentions an alternative | For each dominating decision: the choice, the rejected alternative, and what would change the choice |

## How the exercises map to the curriculum

**Figure 1 — Which domains each application exercise practises.** Each arrow points from an exercise to
a domain whose ideas it exercises most heavily.

```mermaid
flowchart LR
    subgraph EX["Application design exercises"]
        US["URL shortener"]
        FS["File sharing"]
        NS["Notification service"]
        CH["Chat"]
        EM["Email"]
        SF["Social feed"]
        SE["Search engine"]
        IH["Image hosting"]
        VS["Video streaming"]
        RT["Real-time messaging"]
    end
    subgraph DOM["Curriculum domains"]
        D05["D05 Application and API"]
        D06["D06 Databases, storage, caching"]
        D08["D08 Messaging and streaming"]
        D09["D09 Networking and CDN"]
        D04["D04 Distributed systems"]
        D27["D27 Search and real-time"]
        D26["D26 Media industry"]
    end
    US --> D06
    US --> D05
    FS --> D06
    FS --> D05
    NS --> D08
    CH --> D27
    CH --> D04
    EM --> D08
    EM --> D06
    SF --> D06
    SF --> D04
    SE --> D27
    SE --> D06
    IH --> D09
    IH --> D06
    VS --> D26
    VS --> D09
    RT --> D27
    RT --> D08
```

How to read it: databases, storage, and caching (D06) receive the most arrows, because most consumer
products are read-heavy and their designs turn on where data lives and how it is cached; the D26 and D27
arrows lead to the pages with the most product-specific depth (media and streaming, search
architecture, real-time systems).

| Exercise | Main domains | Secondary domains | Go deeper |
|---|---|---|---|
| URL shortener | D06 Databases, storage, caching; D05 Application and API | D14 Performance; D12 Security (abuse) | [Full exercise](url-shortener.md) |
| File sharing | D06 Storage; D05 Application and API | D12 Security (sharing, malware) | [Storage architecture](../databases-and-storage/storage-architecture.md); [Application architecture](../application-and-api-architecture/application-architecture-for-web-mobile-and-saas.md) |
| Notification service | D08 Messaging and streaming | D05 Integration; D04 Delivery guarantees | [Case study 06](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md) |
| Chat | D27 Real-time systems; D04 Distributed systems (ordering) | D09 Networking | [Real-time systems](../emerging-architectures/real-time-systems.md) |
| Email | D08 Messaging (queues and retries); D06 Storage | D09 Networking (DNS); D12 Security | [Storage architecture](../databases-and-storage/storage-architecture.md); [Application security](../security-architecture/application-security.md) |
| Social feed | D06 Databases and caching; D04 Partitioning | D14 Performance | [NoSQL databases](../databases-and-storage/nosql-databases.md) |
| Search engine | D27 Search architecture; D06 Databases | D08 Change events; D07 Data | [Search architecture](../emerging-architectures/search-architecture.md); [E-commerce](../industry-architectures/e-commerce.md) |
| Image hosting | D09 Networking and CDN; D06 Storage | D08 Asynchronous processing | [Media and streaming](../industry-architectures/media-and-streaming.md) |
| Video streaming | D26 Media and streaming; D09 CDN | D14 Performance; D17 Cost | [Media and streaming](../industry-architectures/media-and-streaming.md); [Case study 04](../end-to-end-case-studies/cs-04-e-commerce-with-flash-sale-traffic.md) |
| Real-time messaging | D27 Real-time systems; D08 Publish and subscribe | D04 Backpressure; D09 Networking | [Real-time systems](../emerging-architectures/real-time-systems.md); [Case study 06](../end-to-end-case-studies/cs-06-real-time-notification-and-event-platform.md) |

## Review notes

- Canonical page for D29-T01, status Draft (moved from Outline on 2026-12-17). Every inventory item has a
  brief, a stated scale, three dominating decisions, reading, and a status. The URL shortener has a full
  exercise; the other nine are guided exercises with worked numbers, a strong answer (including the
  component most often forgotten), common mistakes, and two self-check questions.
- Changes in this revision: guided-exercise blocks added; the grading rubric added; every former
  "planned" reading replaced by a link to the page that now exists; status lines point to case study 06,
  case study 04, the e-commerce and media industry pages, and the search architecture, real-time systems,
  and application architecture pages; a "Go deeper" column added to the mapping table. No existing brief,
  scale, or decision was changed.
- Collection pages have no knowledge check and no references table by design; sources live on the full
  exercise pages and the topic pages they link. The search worked numbers are copied from the e-commerce
  page (8 KB per document, 150 queries per second per node, ×1.5 readiness test); the video latency figures
  come from the media and streaming page's latency budget table.
- Chat and real-time messaging are deliberately separated: chat is conversational, ordered, and stored;
  real-time messaging is one-to-many push of transient state. A reviewer should check the distinction is
  clear.
- The URL shortener scale is copied from its full exercise page (fictional company Quillo). Email also uses
  a fictional provider rather than AtlasMart.
- New AtlasMart assumptions introduced: business portal of 20,000 users and 50,000 uploads per day at 2 MB
  (2 GB maximum); about 4 transactional notifications per order and 2,000,000-recipient campaigns sent in an
  hour; 2% of DAU starting a support chat, 20 messages per conversation, 300 agents, 10,000 connected
  customers; a social feed with 5 opens per DAU, 50,000 posts per day, 200 average and 500,000 maximum
  followers; 50,000 products (150,000 SKUs), 6 searches per DAU, 50,000 product updates per day; 200,000 images per day
  at 3 MB, 5 renditions, 40,000,000 views per day, 95% CDN hit rate; 50,000 on-demand videos and 100,000 live
  viewers at 3 Mbit/s; 100,000 connected clients and a 10-per-second stock counter. Email figures are
  exercise assumptions for a fictional provider.
- Assumptions added with the guided exercises (2026-12-17): AE-1 upload parts of 8 MB; AE-2 deduplication
  keys of about 100 B kept 7 days; AE-3 1 KB stored per chat message; AE-4 feeds materialized for
  daily-active users only, 500 entries of 16 B; AE-5 a fan-out threshold of 10,000 followers (a tunable
  parameter); AE-6 200 KB per image rendition; AE-7 a one-hour live event; AE-8 a 5-rung live ladder with
  2 s segments; AE-9 about 100 B per real-time message; AE-10 all clients reconnecting within 10 s after
  an unjittered deployment. The ×5 daily peak used for chat and the feed is the top of
  the capacity page's 2-5× range, as in the search brief.
- Figure 1 is a left-to-right flowchart with two subgraphs and 19 links; check it renders legibly at phone
  width.
