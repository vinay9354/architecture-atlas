---
title: Infrastructure component exercises
description: "Ten design exercises for the building blocks other systems stand on, from caches and locks to gateways and multi-region, with worked numbers, strong answers, and a grading rubric."
domain: "Architecture problem-solving exercises"
level: Mixed
status: Draft
estimated_time: "40 minutes"
last_verified: 2026-12-17
coverage_ids:
  - D29-T02
tags:
  - system-design-exercises
  - infrastructure-components
  - distributed-systems
  - level-2-apply
  - level-3-architect
---

# Infrastructure component exercises

> Application designs keep saying "put a cache here", "take a lock", "schedule it", "publish an
> event". These exercises open those boxes: each one asks you to design a component that other teams
> will treat as a dependable primitive.

!!! abstract "Page facts"
    **Level:** Mixed (each brief is Level 2; the full exercises are Level 3) · **Status:** Draft ·
    **Time:** 40 minutes to read; 45-60 minutes per guided exercise, 60-90 minutes per full exercise ·
    **Last verified:** 2026-12-17

## How to use these exercises

Every exercise is meant to be worked with the [twelve-step design method](design-method.md): understand
the problem, write requirements, estimate, then design boundaries, contracts, data, style, deployment,
security, resilience, operations, and cost, recording trade-offs as you go.

- **Pick one, set a timer.** Give yourself 45-60 minutes for your own design before reading any reference
  solution. A design you produced and then compared teaches far more than one you read.
- **Use the stated scale.** The numbers in each brief are labelled assumptions, mostly derived from the
  fictional AtlasMart retailer used across this site. Do the arithmetic first; in several of these
  exercises it shows that the component is smaller than the name suggests.
- **Start from the three decisions.** Each brief names the decisions that dominate the design. A good
  answer makes each one explicitly, names the alternative it rejected, and says what would change the
  choice.
- **Read first, not after.** The "read first" pages hold the concepts the exercise assumes.
- **Then check yourself.** Each guided exercise ends with worked numbers, a strong answer, common
  mistakes, and two self-check questions. Read them after your own attempt, then score yourself with the
  [grading rubric](#how-to-grade-your-answer).
- **Full exercises** have a problem statement, requirements, scale arithmetic, progressive hints, a
  reference solution, alternatives, failure modes, and a rubric. Four exist today:
  [distributed cache](distributed-cache.md), [rate limiter](rate-limiter.md),
  [job scheduler](job-scheduler.md), and [multi-region disaster recovery](multi-region-disaster-recovery.md).
  The other six are guided exercises on this page.

## Exercises

### Distributed cache

- **Brief.** Design a shared, multi-tenant, in-memory cache service for all of AtlasMart's teams. It must
  hold more than one machine's memory, survive a node or zone loss, rebalance without an outage, and keep a
  flash-sale hot key from saturating a node.
- **Scale to assume.** 40 million live keys of 2 KB on average; 300,000 operations per second at peak, 90%
  reads; one key at 20,000 reads per second during a flash sale; replication factor 2 across three zones.
- **Decisions that dominate.** (1) Partitioning and placement: consistent hashing with virtual nodes versus
  fixed slots. (2) Replication and failover semantics: what a client sees, and what is lost, when a primary
  dies. (3) Routing: smart client versus proxy tier.
- **Read first.** [Caching architecture](../databases-and-storage/caching-architecture.md);
  [Distributed systems fundamentals](../distributed-systems/distributed-systems-fundamentals-time-and-coordination.md);
  [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md);
  [Lab 08: sharding and consistent hashing](../labs/lab-08-sharding-and-consistent-hashing.md).
- **Status.** Full exercise: [Design a distributed cache](distributed-cache.md).

### Distributed lock service

- **Brief.** Design a lock and lease service that AtlasMart's schedulers, leader elections, and
  one-at-a-time maintenance jobs can rely on. It must never grant the same lock to two live holders in a
  way that can corrupt a protected resource, and it must keep working when one zone is lost.
- **Scale to assume.** 2,000 active leases renewed every 5 s, so 2,000 ÷ 5 = 400 renewals per second; 50
  new acquisitions per second; a few kilobytes of state per lease; three zones (assumptions).
- **Decisions that dominate.** (1) Consensus group size and placement (three or five members across three
  zones) and what that does to write latency. (2) Lease semantics: duration, renewal, and the fencing token
  issued with every grant. (3) Client API: blocking acquire versus try-acquire, watches, and session
  expiry when a client disconnects.
- **Worked numbers.** 400 renewals + 50 acquisitions = 450 consensus writes per second, modest for one
  replicated log. At 4 KB per lease (assumption IE-1), 2,000 × 4 KB = 8 MB of state, held in memory on
  every member. Five members placed 2-2-1 need a quorum of 3 and keep it after losing any zone; three
  placed 1-1-1 need 2 and survive one zone. A 15 s lease, three renewal intervals (a design choice), means
  a crashed holder's lock is free again within 15 s.
- **A strong answer.**
    - **Consensus core:** a Raft-style replicated log, or an existing coordination service such as etcd or
      ZooKeeper; three members suffice for this load, five if two member failures at once must be
      survived. Every grant goes through the leader and is linearizable.
    - **Leases and sessions:** locks belong to a client session kept alive by heartbeats; expiry is
      decided on the server's clock, and the client treats its lease as lost a safety margin earlier.
    - **Waiting:** try-acquire plus a watch that wakes only the next waiter, so a release does not wake
      hundreds of clients at once.
    - **Scope:** coordination, not storage: small values, a lock quota per team, and no use as a general
      key-value store.
    - **Most forgotten:** fencing at the resource. Each grant returns a number that only increases (the
      log index works); the protected resource remembers the highest it has seen and rejects lower ones.
      A lease alone cannot stop a holder that paused past expiry and then wakes up and writes.
- **Common mistakes.**
    - A lock built from a cache key with an expiry and no fencing token.
    - An even number of members: four tolerate no more failures than three.
    - Very long leases to reduce renewals, so a dead holder blocks work for minutes.
- **Self-check.** (1) A holder pauses 20 s for garbage collection, another client takes the lock, then
  the first wakes and writes; what stops the write? (2) The zone holding the leader fails; how long are
  acquisitions unavailable, and what sets that time?
- **Read first.** [Distributed systems fundamentals](../distributed-systems/distributed-systems-fundamentals-time-and-coordination.md)
  (leases, fencing, quorums, consensus);
  [Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md);
  [Lab 05: race condition](../labs/lab-05-race-condition.md).
- **Status.** Guided exercise (this page); full write-up not planned. Leases and fencing tokens in use
  appear in the [job scheduler exercise](job-scheduler.md).

### Rate limiter

- **Brief.** Design the rate limiter that enforces AtlasMart's Tracking API limits (10 requests per second
  per customer with a burst of 20, 50 per second per support agent) consistently across three gateway
  instances, one per zone, without adding noticeable latency or becoming the reason tracking is down.
- **Scale to assume.** 210 legitimate requests per second at the sale-day design peak plus 2,100 per second
  of abusive traffic to reject, so 2,310 decisions per second; about 7,000 live counters of 150 B, roughly
  1 MB of limiter state.
- **Decisions that dominate.** (1) Algorithm: token bucket, fixed window, or sliding window, and how each
  treats bursts. (2) Where counters live: local per instance, a shared store, or a hybrid with periodic
  synchronization. (3) Failure behavior: fail open or fail closed when the counter store is unavailable.
- **Read first.** [Resilience mechanics: timeouts, retries, and backpressure](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md);
  [Caching architecture](../databases-and-storage/caching-architecture.md);
  [API design](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md).
- **Status.** Full exercise: [Design a rate limiter](rate-limiter.md).

### Configuration service

- **Brief.** Design a central configuration service from which every AtlasMart service reads its settings
  and feature flags, with changes reviewed, rolled out gradually, and rolled back in seconds. A bad
  configuration push is one of the most common causes of outages, so safety matters more than speed.
- **Scale to assume.** 200 services with 1,500 running instances, 5,000 configuration keys, about 50
  changes per day, and every instance seeing a change within 30 s (assumptions). Instances poll every 15 s:
  1,500 ÷ 15 = 100 requests per second, or far fewer with long-polling or push.
- **Decisions that dominate.** (1) Source of truth: a consensus-backed key-value store, or a version-
  controlled repository with a distribution layer. (2) Distribution: push, long-poll, or poll, and how
  instances behave when the service is unreachable (keep the last known good configuration). (3) Safe
  rollout: schema validation, staged rollout by percentage or zone, and automatic rollback on error-rate
  regression.
- **Worked numbers.** Most of the 100 polls per second carry a snapshot version and get "not modified",
  so bandwidth is negligible. If the 50 changes land in an 8-hour working day (assumption IE-2), one
  starts every 480 ÷ 50 ≈ 9.6 minutes; a four-stage rollout (1%, 10%, 50%, 100%) with a 5-minute watch per
  stage (a design choice) takes about 20 minutes, so two or three rollouts overlap and must be tracked
  separately. The 30 s target applies to each stage, not to the whole rollout.
- **A strong answer.**
    - **Source of truth:** a version-controlled repository with review, schema checks, and tests in the
      pipeline, which publishes immutable, versioned snapshots to a replicated distribution store.
      Fast-changing feature flags may sit in a consensus-backed store under the same review and audit.
    - **Distribution:** long-poll or watch keyed on the snapshot version; every instance keeps the last
      known good snapshot on local disk and starts from it if the service is unreachable.
    - **Rollout:** each change goes to a canary percentage or one zone first, with automatic rollback if
      error rate or latency regresses during the watch; a separate, audited emergency path for kill
      switches.
    - **Client library:** validates a snapshot before applying it and keeps the old one on failure, so
      one malformed value cannot crash 1,500 instances.
    - **Most forgotten:** the first boot during an outage. A new instance has no cached snapshot; decide
      whether it uses a built-in default, waits, or refuses to start.
- **Common mistakes.**
    - Configuration changes that skip the review and testing that code changes get.
    - Every instance applying a change at the same moment.
    - The configuration service on the start-up critical path with no local cache.
- **Self-check.** (1) A bad value reaches the canary stage; what detects it, and how many instances did it
  touch? (2) The configuration service is down for an hour; what still works, and what does not?
- **Read first.** [Trade-offs, principles, ADRs, and architecture governance](../architecture-fundamentals/trade-offs-principles-adrs-and-architecture-governance.md);
  [High availability design](../reliability-and-disaster-recovery/high-availability-design.md) (static
  stability); [CI/CD pipeline design and deployment strategies](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md).
- **Status.** Guided exercise (this page); full write-up not planned.

### Service discovery

- **Brief.** Design how AtlasMart's services find healthy instances of each other as instances start,
  stop, and move during deployments and autoscaling. Discovery sits on every request path, so its failure
  modes become everyone's failure modes.
- **Scale to assume.** 200 services, 1,500 instances, about 10 instance changes per minute during deployment
  windows, and lookups on every inter-service call but cached by clients (assumptions).
- **Decisions that dominate.** (1) Client-side discovery (a registry the caller queries) versus server-side
  (DNS, a load balancer, or a service mesh sidecar). (2) Registration and health: self-registration with
  heartbeats or platform-driven registration from the orchestrator. (3) Registry consistency: favor
  availability and tolerate brief staleness, or favor consistency and risk the registry blocking lookups.
- **Worked numbers.** 10 changes per minute is 10 ÷ 60 ≈ 0.17 registry writes per second, but heartbeats
  every 5 s from 1,500 instances (assumption IE-3) are 1,500 ÷ 5 = 300 per second: liveness, not change,
  is the load. At about 200 B per entry (assumption IE-3), the whole catalogue is 1,500 × 200 B = 300 KB,
  small enough for every client or sidecar to hold in full.
- **A strong answer.**
    - **Platform-driven registration:** the orchestrator adds an instance when its readiness check passes
      and removes it when it fails or is terminated, so services carry no registration code (in
      Kubernetes, the endpoints behind a service name).
    - **Lookup:** DNS or a virtual IP for most calls; a mesh sidecar where per-request load balancing,
      retries, and mutual TLS are wanted.
    - **Availability over consistency:** clients cache the endpoint list and keep using it if the registry
      is unreachable; brief staleness is absorbed by retrying another instance and by ejecting endpoints
      that fail real requests.
    - **Health:** readiness checks plus passive detection from live traffic, because a check can pass
      while requests fail.
    - **Most forgotten:** shutdown order. Remove the instance from discovery, wait for that to propagate,
      finish in-flight requests, then stop; reversed, every deployment causes a burst of errors.
- **Common mistakes.**
    - A registry call on every request with no client cache.
    - Assuming clients honour DNS TTLs; some cache resolved addresses far longer.
    - A strongly consistent registry that refuses lookups during a partition.
- **Self-check.** (1) An instance is killed without warning; how many requests fail, and for how long?
  (2) The registry is down for ten minutes during a deployment; what breaks?
- **Read first.** [Networking fundamentals: IP, CIDR, routing, and DNS](../networking/networking-fundamentals-ip-cidr-routing-and-dns.md);
  [Distributed system patterns](../software-architecture/distributed-system-patterns.md);
  [Consistency models, CAP, and PACELC](../distributed-systems/consistency-models-cap-and-pacelc.md);
  [Kubernetes networking, storage, and service mesh](../containers-and-kubernetes/kubernetes-networking-storage-and-service-mesh.md).
- **Status.** Guided exercise (this page); full write-up not planned.

### Job scheduler

- **Brief.** Design a shared scheduler for one-off and cron-style jobs, such as AtlasMart's 13-month
  retention deletion, nightly carrier reconciliation, and reminder notifications. It must never silently
  skip work, start jobs close to their due time, and behave sensibly across daylight-saving changes.
- **Scale to assume.** About 240,000 runs per day (design ceiling 720,000), 460,000 pending one-off jobs,
  and a burst of 60,000 reminders due at 19:00.
- **Decisions that dominate.** (1) Due-time storage and index: a relational table with a partial index,
  a time-bucketed table, or in-memory timing wheels. (2) Coordination: single leader, leased partitions with
  fencing tokens, or competing dispatchers. (3) Execution semantics: at-least-once with idempotent handlers,
  plus retry, dead-letter, and catch-up policies.
- **Read first.** [Distributed systems fundamentals](../distributed-systems/distributed-systems-fundamentals-time-and-coordination.md);
  [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md);
  [Lab 03: queue retries and dead letters](../labs/lab-03-queue-retries-and-dead-letter.md);
  [Lab 04: idempotency and duplicates](../labs/lab-04-idempotency-and-duplicates.md).
- **Status.** Full exercise: [Design a distributed job scheduler](job-scheduler.md).

### Event bus

- **Brief.** Design the event bus through which AtlasMart's domains publish facts (order placed, shipment
  delivered, price changed) for any number of other teams to consume, replay, and evolve against without
  coordinating releases.
- **Scale to assume.** About 1,000,000 events per day (assumption, including 480,000 tracking events and
  60,000 orders), so 1,000,000 ÷ 86,400 ≈ 11.6 per second on average and about 150 per second at peak;
  30 consumer groups; 7-day retention for replay.
- **Decisions that dominate.** (1) Log-based (partitioned, replayable) versus broker-based (queues per
  subscriber) and what replay costs in each. (2) Partition key and ordering: which events must stay in
  order relative to which. (3) Schema governance: a registry, compatibility rules, and versioning of event
  contracts.
- **Worked numbers.** At 1 KB per event with three replicas (assumption IE-4), 7 days hold 1,000,000 × 7
  × 1 KB = 7 GB, × 3 = 21 GB. Reads at peak are 30 groups × 150 = 4,500 events per second. A new consumer
  replaying all 7,000,000 retained events at 1,000 per second (assumption IE-4) needs 7,000 s, about two
  hours. Partition counts follow consumer parallelism and ordering keys, not throughput.
- **A strong answer.**
    - **Log-based:** partitioned, replicated, replayable topics; each consumer group tracks its own
      offsets, so the 31st consumer joins without the producer noticing. Single-consumer work stays on
      the task queue.
    - **Keys and ordering:** partition by the aggregate's id (order id, shipment id), so events about one
      order stay in order; no promise of order across aggregates.
    - **Contracts:** a schema registry with backward-compatibility checks in the producer's pipeline;
      events are past-tense facts, owned and versioned by the producing domain.
    - **Consumers and data:** at-least-once delivery with idempotent handlers, access control per topic,
      and personal data kept out of events where possible (NFR-6 keeps addresses out of tracking).
    - **Most forgotten:** the producer's dual write. Without a transactional outbox, a database commit
      and its event can diverge, and no consumer design can repair a fact that was never published.
- **Common mistakes.**
    - Update the database, then publish, with nothing to recover when the second step fails.
    - One partition for "total order", which caps throughput and parallelism for no business need.
    - Commands dressed as events ("send the email"), which tie the producer to one consumer.
- **Self-check.** (1) A consumer ran with a bug for three days; how does it rebuild correct state?
  (2) A producer must rename a field; what sequence of releases avoids breaking 30 consumer groups?
- **Read first.** [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md);
  [Integration architecture](../application-and-api-architecture/integration-architecture.md);
  [Transactions, sagas, and delivery guarantees](../distributed-systems/transactions-sagas-and-delivery-guarantees.md);
  [Event-driven architecture](../messaging-and-streaming/event-driven-architecture.md);
  [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md).
- **Status.** Guided exercise (this page); full write-up not planned.

### Task queue

- **Brief.** Design a background task queue for work that must happen soon but not inside a user's
  request: generating invoice PDFs, resizing product images, and sending order emails. Unlike the job
  scheduler, tasks run as soon as a worker is free; unlike the event bus, each task is done by exactly one
  consumer.
- **Scale to assume.** 2,000,000 tasks per day (assumption), so about 23 per second on average and 200 per
  second at peak; task durations from 100 ms to 5 minutes; three priority levels.
- **Decisions that dominate.** (1) Acknowledgement and visibility timeout semantics, and how long-running
  tasks extend them. (2) Retries, poison tasks, and dead-letter handling. (3) Priority, fairness, and
  autoscaling workers on queue depth and age rather than CPU.
- **Worked numbers.** Little's Law: tasks in progress = arrival rate × duration. If 90% of tasks average
  1 s and 10% average 60 s (assumption IE-5), the mean is 0.9 × 1 + 0.1 × 60 = 6.9 s, so the 200 per
  second peak keeps 200 × 6.9 = 1,380 tasks in progress, and the long tenth holds 200 × 0.1 × 60 = 1,200
  of them. Long tasks need their own pool, and a 5-minute task needs a visibility timeout above 5 minutes
  or a heartbeat that extends it.
- **A strong answer.**
    - **Semantics:** at-least-once with explicit acknowledgement and a visibility timeout per task class,
      set above its p99 duration; long tasks heartbeat to extend it; handlers are idempotent by task id.
    - **Failures:** exponential backoff with jitter, a maximum attempt count, then a dead-letter queue
      with an owner and a replay tool; a task that keeps crashing workers is quarantined early.
    - **Priority and fairness:** a queue per priority, consumed by weight rather than strict order so low
      priority is never starved, and per-team limits so one bulk job cannot fill the queue.
    - **Autoscaling:** on the age of the oldest task against each class's target, not on CPU; I/O-bound
      workers can be hours behind at 20% CPU.
    - **Most forgotten:** task status. Callers need to know a task finished (a status record or a
      completion event), and support staff need to find a customer's stuck invoice.
- **Common mistakes.**
    - One queue and one worker pool for 100 ms and 5-minute tasks.
    - A visibility timeout shorter than the task, so it runs twice at once.
    - Unlimited retries of a poison task.
- **Self-check.** (1) A worker dies 4 minutes into a 5-minute task; when does the task run again, and
  what makes the second run safe? (2) Which metric pages the on-call engineer, and at what threshold?
- **Read first.** [Message queues and brokers](../messaging-and-streaming/message-queues-and-brokers.md);
  [Resilience mechanics: timeouts, retries, and backpressure](../distributed-systems/resilience-mechanics-timeouts-retries-and-backpressure.md);
  [Performance fundamentals and Little's Law](../performance-and-scalability/performance-fundamentals-and-littles-law.md);
  [Lab 03: queue retries and dead letters](../labs/lab-03-queue-retries-and-dead-letter.md).
- **Status.** Guided exercise (this page); full write-up not planned. Scaling workers on queue signals is
  covered in [Scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md).

### API gateway

- **Brief.** Design the gateway in front of AtlasMart's public and mobile APIs: one entry point that
  authenticates callers, routes to about 60 backend routes, applies quotas, and isolates backends from each
  other's failures, without becoming the bottleneck or the place where all business logic accumulates.
- **Scale to assume.** 5,000 requests per second at peak across all APIs (assumption, of which the
  tracking reads are 210), 70% from mobile web, p99 gateway overhead under 10 ms.
- **Decisions that dominate.** (1) One shared gateway versus a gateway per domain or per client type
  (backend for frontend). (2) What runs at the edge: token validation, rate limiting, request
  transformation, and what must stay in services. (3) Resilience: per-route timeouts, circuit breakers,
  and load shedding so one slow backend cannot exhaust the gateway.
- **Worked numbers.** At a 200 ms average backend time (assumption IE-6), Little's Law gives 5,000 × 0.2 =
  1,000 requests in flight. If one route carrying 500 requests per second slows to 5 s (assumption IE-6),
  it alone holds 500 × 5 = 2,500, two and a half times the normal total, so without per-route limits one
  slow backend exhausts the gateway. The 10 ms overhead budget also rules out calling the identity
  provider on every request.
- **A strong answer.**
    - **Shape:** one shared edge gateway for cross-cutting concerns (TLS, token validation, quotas,
      routing), plus thin backends for frontends owned by client teams where web and mobile need different
      shapes; no business logic in the gateway.
    - **At the edge:** token signature and expiry checked locally with cached signing keys; coarse scope
      checks per route at the gateway, fine-grained authorization in services; quotas as in the
      [rate limiter exercise](rate-limiter.md).
    - **Isolation:** per-route timeouts, concurrency limits, and circuit breakers; load shedding by
      priority, so checkout and tracking survive while recommendations are shed.
    - **Operations:** stateless instances across three zones, routes generated from API definitions and
      deployed like code, and latency and error metrics per route.
    - **Most forgotten:** the gateway's own dependencies. Decide for each (signing keys, limiter store,
      configuration source) whether the gateway fails open or closed when it is unreachable.
- **Common mistakes.**
    - Orchestration and business rules in gateway plugins.
    - A token introspection call on every request.
    - One global timeout for every route.
- **Self-check.** (1) The recommendations backend hangs; what happens to tracking requests in the next 30
  s? (2) A token is revoked; how long can it still be used at your gateway, and is that acceptable?
- **Read first.** [API design: REST, GraphQL, gRPC, and async APIs](../application-and-api-architecture/api-design-rest-graphql-grpc-and-async-apis.md);
  [Transport and application protocols](../networking/transport-and-application-protocols.md);
  [Microservices architecture](../software-architecture/microservices-architecture.md);
  [Network security, load balancing, and traffic flow](../networking/network-security-load-balancing-and-traffic-flow.md);
  [Identity and access management](../security-architecture/identity-and-access-management.md).
- **Status.** Guided exercise (this page); full write-up not planned.
  [Case study 14](../end-to-end-case-studies/cs-14-enterprise-api-platform.md) builds an enterprise API
  platform at full depth for a different fictional company (one edge gateway, layered limits with local
  fallback and priority shedding, generated gateway configuration); concurrency limits and load shedding
  are covered in [Scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md).

### Multi-region application

- **Brief.** Take the AtlasMart Order Tracking System, today in one region with three zones, and design it
  to survive the loss of a whole region. Decide what runs where, how data crosses regions, how traffic
  moves, and what customers see during and after a regional failover.
- **Scale to assume.** The tracking system's own figures: 210 reads per second and 70 events per second at
  design peak, about 430 GB of event storage, NFR-7 (no acknowledged event lost, RPO 5 minutes, RTO 1 hour).
- **Decisions that dominate.** (1) Active-passive versus active-active, and which components are which.
  (2) Cross-region data replication: asynchronous with a stated loss window, or synchronous at a latency
  cost, and how conflicts are handled. (3) Traffic routing and failover: DNS or a global load balancer,
  automated or human-triggered.
- **Read first.** [High availability design](../reliability-and-disaster-recovery/high-availability-design.md);
  [SLAs, SLOs, SLIs, error budgets, and recovery objectives](../architecture-fundamentals/slas-slos-slis-error-budgets-and-recovery-objectives.md);
  [Scaling, partitioning, and replication](../distributed-systems/scaling-partitioning-and-replication.md);
  [Lab 09: replication lag](../labs/lab-09-replication-lag.md);
  [Disaster recovery strategies](../reliability-and-disaster-recovery/disaster-recovery-strategies.md).
- **Status.** Full exercise: [Multi-region disaster recovery for a retail platform](multi-region-disaster-recovery.md),
  which recovers all of AtlasMart's services with order tracking in tier 1;
  [case study 10](../end-to-end-case-studies/cs-10-multi-region-disaster-recovery.md) is a full-depth case
  study for a different fictional company.

## How to grade your answer

Score your design row by row after comparing it with the strong answer or the full exercise. Clear
every "weak" cell before chasing "strong" ones: a primitive that is adequate everywhere is safer for
other teams than one that is brilliant on throughput and vague about failure.

| Dimension | Weak | Adequate | Strong |
|---|---|---|---|
| Requirements and numbers | Starts drawing; no estimate | Lists operations and their rates | Derives load from the brief, notices when the component is small (450 writes per second, 21 GB of log), and designs for correctness rather than imagined scale |
| Data model | "It stores the data" | Names the state held | States exactly what state the component holds (leases, offsets, snapshots, endpoint lists), its size, and who may change it |
| Scaling | "Add nodes" | Scales horizontally | Knows what limits one node (consensus round trips, connections, consumer parallelism) and partitions or replicates for that limit |
| Failure handling | "It is highly available" | Names replication and failover | States what clients get during a failure (fail open or closed, stale reads, duplicates) and how they behave when the component is unreachable |
| Security | Not mentioned | Service-to-service authentication | Per-team or per-topic authorization, audited changes, and quotas so one team cannot exhaust a shared primitive |
| Cost | Not mentioned | Counts nodes | Sizes the component from the numbers and says what a second zone or region adds |
| Trade-offs | One option presented as the answer | Mentions an alternative | For each dominating decision: the choice, the rejected alternative, what would change it, and when an existing product beats building one |

## How the exercises map to the curriculum

**Figure 1 — Which domains each infrastructure exercise practises.** Each arrow points from an exercise
to a domain whose ideas it exercises most heavily.

```mermaid
flowchart LR
    subgraph EX["Infrastructure component exercises"]
        CA["Distributed cache"]
        LK["Lock service"]
        RL["Rate limiter"]
        CF["Configuration service"]
        SD["Service discovery"]
        JS["Job scheduler"]
        EB["Event bus"]
        TQ["Task queue"]
        GW["API gateway"]
        MR["Multi-region app"]
    end
    subgraph DOM["Curriculum domains"]
        D04["D04 Distributed systems"]
        D06["D06 Databases, storage, caching"]
        D08["D08 Messaging and streaming"]
        D05["D05 Application and API"]
        D09["D09 Networking"]
        D13["D13 Reliability and DR"]
    end
    CA --> D04
    CA --> D06
    LK --> D04
    RL --> D05
    RL --> D06
    CF --> D04
    CF --> D13
    SD --> D09
    SD --> D04
    JS --> D04
    JS --> D08
    EB --> D08
    TQ --> D08
    GW --> D05
    GW --> D09
    MR --> D13
    MR --> D04
```

How to read it: domains with many incoming arrows (distributed systems, messaging) are the ones these
exercises drill hardest; if a domain is new to you, read its pages before attempting the exercises that
point at it.

| Exercise | Main domains | Secondary domains | Go deeper |
|---|---|---|---|
| Distributed cache | D04 Distributed systems, D06 Databases and storage | D14 Performance and scalability | [Full exercise](distributed-cache.md) |
| Distributed lock service | D04 Distributed systems | D13 Reliability | [Job scheduler exercise](job-scheduler.md) (leases and fencing) |
| Rate limiter | D05 Application and API, D06 Databases and storage | D12 Security (abuse protection) | [Full exercise](rate-limiter.md); [Case study 14](../end-to-end-case-studies/cs-14-enterprise-api-platform.md) |
| Configuration service | D04 Distributed systems, D13 Reliability | D16 DevOps (safe rollout) | [CI/CD pipeline design and deployment strategies](../devops-and-platform-engineering/ci-cd-pipeline-design-and-deployment-strategies.md) |
| Service discovery | D09 Networking, D04 Distributed systems | D11 Containers and Kubernetes | [Kubernetes networking, storage, and service mesh](../containers-and-kubernetes/kubernetes-networking-storage-and-service-mesh.md) |
| Job scheduler | D04 Distributed systems, D08 Messaging | D15 Observability | [Full exercise](job-scheduler.md) |
| Event bus | D08 Messaging and streaming | D05 Integration, D07 Data | [Event streaming and log-based architecture](../messaging-and-streaming/event-streaming-and-log-based-architecture.md) |
| Task queue | D08 Messaging and streaming | D14 Performance and scalability | [Scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md) |
| API gateway | D05 Application and API, D09 Networking | D12 Security | [Case study 14](../end-to-end-case-studies/cs-14-enterprise-api-platform.md); [Scaling and optimization techniques](../performance-and-scalability/scaling-and-optimization-techniques.md) |
| Multi-region application | D13 Reliability and DR, D04 Distributed systems | D17 FinOps (the cost of a second region) | [Full exercise](multi-region-disaster-recovery.md); [Case study 10](../end-to-end-case-studies/cs-10-multi-region-disaster-recovery.md) |

## Review notes

- Canonical page for D29-T02, status Draft (moved from Outline on 2026-12-17). Every inventory item has a
  brief, a stated scale, three dominating decisions, reading, and a status. Full exercises exist for the
  distributed cache, rate limiter, job scheduler, and multi-region application (the D29-T04 multi-region
  disaster recovery exercise, whose scope is the whole platform with order tracking in tier 1); the other
  six are guided exercises with worked numbers, a strong answer (including the component most often
  forgotten), common mistakes, and two self-check questions.
- Changes in this revision: guided-exercise blocks added; the grading rubric added; every former
  "planned" reading replaced by a link to the page that now exists; the multi-region status line now
  links its full exercise and case study 10; the API gateway links case study 14 and the scaling and
  optimization page; a "Go deeper" column added to the mapping table. No existing brief, scale, or
  decision was changed.
- Collection pages have no knowledge check and no references table by design; sources live on the full
  exercise pages and the topic pages they link. Products named in strong answers (etcd, ZooKeeper) are
  neutral examples, not recommendations.
- New AtlasMart assumptions introduced in the briefs: 2,000 active leases renewed every 5 s and 50
  acquisitions per second (lock service); 200 services, 1,500 instances, 5,000 configuration keys, 50 changes
  per day, 30 s propagation, 15 s polling (configuration service); about 10 instance changes per minute
  during deployments (service discovery); 1,000,000 events per day, 150 per second peak, 30 consumer groups,
  7-day retention (event bus); 2,000,000 tasks per day, 200 per second peak (task queue); 5,000 requests per
  second gateway peak, about 60 routes, 10 ms p99 overhead target (API gateway). Cache and scheduler figures
  come from their full exercise pages, as do the rate limiter figures (copied from the rate limiter
  exercise as it stood on 2026-11-20); the multi-region figures come from the capacity page and NFR-7.
- Assumptions added with the guided exercises (2026-12-17): IE-1 4 KB per lease; IE-2 the 50 daily
  configuration changes fall in an 8-hour working day; IE-3 heartbeats every 5 s and about 200 B per
  registry entry; IE-4 1 KB events, three replicas, and replay at 1,000 events per second; IE-5 a task mix
  of 90% averaging 1 s and 10% averaging 60 s; IE-6 a 200 ms average backend time and one 500 per second
  route slowing to 5 s. The 15 s lease and the four-stage, 5-minute-per-stage rollout are design choices,
  not assumptions about AtlasMart.
- Figure 1 is a left-to-right flowchart with two subgraphs and 17 links; check it renders legibly at phone
  width.
