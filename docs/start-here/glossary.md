---
title: Glossary
description: "One consistent definition per term, used the same way on every page."
---

# Glossary

One definition per term. Pages link here instead of redefining terms. If you find a page using a
term differently, that is a bug: open a content correction issue. Terms are grouped by theme;
use the search box for a specific word.

## Roles and process

**Solutions Architect (SA)**
:   The person accountable for the significant technical decisions of a solution: the decisions that
    are expensive to change later, cross team or system boundaries, or determine whether quality
    attribute targets can be met. Works between business stakeholders and engineering teams.

**Enterprise Architect (EA)**
:   Focuses on the organization's whole technology portfolio over years: capability maps, standards,
    roadmaps, and governance, rather than one solution.

**Software Architect**
:   Focuses on the internal structure of one application or service: modules, patterns, code-level
    quality, and the team's engineering practices.

**Stakeholder**
:   Anyone who affects or is affected by the system: sponsors, users, operators, security, compliance,
    finance, partner teams.

**Architecture Decision Record (ADR)**
:   A short, numbered document recording one significant decision: context, options, decision,
    consequences. Immutable once accepted; superseded by a newer ADR rather than edited.

**Trade-off**
:   A choice in which improving one quality attribute or goal worsens another. Architecture is largely
    the management of trade-offs under constraints.

**Constraint**
:   A fixed condition the design must satisfy and cannot negotiate away: a regulation, a budget, an
    existing system, a deadline, a mandated technology.

**Assumption**
:   Something taken to be true that has not been verified. Every assumption is a risk until checked.

**Technical debt**
:   The future cost created by a design or implementation shortcut taken now. Sometimes a deliberate
    trade-off; always something to record and pay down intentionally.

**Architecture principle**
:   A short, durable rule that guides decisions across a portfolio ("prefer managed services unless
    the data cannot leave our network"), always stated with its rationale and implications.

**Architecture review board (ARB)**
:   A standing group that reviews significant designs against principles and standards. Useful for
    irreversible decisions; harmful when it must approve every change.

**Design review**
:   A structured conversation about a proposed design before it is built, focused on requirements
    coverage, trade-offs, risks, and the decisions that are expensive to reverse.

**Threat model**
:   A structured analysis, per trust boundary, of how an attacker could compromise a system and which
    control mitigates each threat; STRIDE is a common checklist of threat types.

**Technology lifecycle / end of life (EOL)**
:   The stages a technology passes through in an organization (assess, trial, adopt, hold, retire).
    End of life is the date after which the vendor stops support and security fixes, which must be
    planned for before it arrives.

**Business capability**
:   Something the organization does or needs to do, stated independently of how ("track shipments"),
    used to map stakeholders, systems, and investment.

**Key performance indicator (KPI)**
:   A business measure with a target and a baseline that tells whether a goal is being met, for
    example the number of order-status support calls per week.

**RAID log**
:   A living register of Risks, Assumptions, Issues, and Dependencies, each with an owner, a status,
    and what will resolve it.

**MoSCoW**
:   A prioritization scheme that sorts requirements into Must have, Should have, Could have, and Won't
    have (this time).

**As-Is / To-Be architecture**
:   The current state of a system or landscape (As-Is) and the intended future state (To-Be); the
    difference between them is the gap analysis.

**Gap analysis**
:   A comparison of As-Is against To-Be that lists what must be built, bought, changed, or retired to
    get from one to the other.

**Proof of concept (PoC) / Minimum viable product (MVP)**
:   A PoC answers one technical question ("can carrier webhooks arrive within 60 seconds?") and is
    thrown away. An MVP is the smallest product that delivers real value to real users and is kept.

**Fitness function**
:   An automated check that measures whether the architecture still has a required property (for
    example "no module in the domain layer imports the web layer", or "p95 latency under 300 ms").

**Architecture Tradeoff Analysis Method (ATAM)**
:   A structured review method from the Software Engineering Institute (SEI) that elicits quality
    attribute scenarios, builds a utility tree, and identifies sensitivity points, trade-off points,
    and risks.

## Requirements

**Business requirement**
:   A statement of what the organization needs to achieve: an outcome, usually measurable, such as
    "reduce order-status support calls by 40%".

**Functional requirement (FR)**
:   A statement of what the system must do: a behavior, feature, or capability, such as "a customer
    can see the current location of each shipment".

**Non-functional requirement (NFR)**
:   A statement of how well the system must do it: a quality attribute target with a measure, such as
    "shipment status is visible within 60 seconds of the carrier scan for 99% of events". Also called a
    quality attribute requirement. Constraints are often grouped with NFRs but are distinct.

**Quality attribute**
:   A measurable property of a system that determines whether it is fit for its purpose: availability,
    performance, security, maintainability, and so on. Often called "-ilities".

**Quality attribute scenario**
:   A structured way to write an NFR so it can be tested: source, stimulus, artifact, environment,
    response, response measure.

**Acceptance criteria**
:   Conditions that must be true for a requirement to be considered met; the test that decides done.

**Use case**
:   A description of how an actor achieves a goal through the system, including main and alternative
    flows.

**User story**
:   A short, user-centered statement of a need ("As a ..., I want ..., so that ..."), elaborated with
    acceptance criteria.

## Quality attributes

**Availability**
:   The fraction of time a system is able to perform its function, usually stated as a percentage over
    a period ("99.9% monthly"). Measured, not promised.

**Reliability**
:   The probability that the system performs correctly for a given period under stated conditions.
    A reliable system fails rarely; an available system is reachable often. They are related but not
    identical.

**Resilience**
:   The ability to continue operating, possibly in a degraded mode, when components or dependencies
    fail, and to recover afterwards.

**Fault tolerance**
:   The property of continuing correct operation despite the failure of some components, usually
    through redundancy.

**Durability**
:   The guarantee that data, once acknowledged as written, will not be lost.

**Scalability**
:   The ability to handle more load by adding resources, with cost growing in a predictable and
    acceptable way.

**Elasticity**
:   The ability to add and remove resources automatically as load changes, so that capacity tracks
    demand.

**Performance**
:   How quickly and efficiently the system does its work, typically measured as latency, throughput,
    and resource utilization.

**Latency**
:   The time between a request being issued and its response being received. Reported with
    percentiles, not averages.

**Throughput**
:   The amount of work completed per unit of time, for example requests per second (RPS) or
    megabytes per second.

**Tail latency**
:   The latency experienced by the slowest requests, described by high percentiles such as p99.
    Tail latency dominates user experience when a page depends on many backend calls.

**Percentile (p50, p95, p99)**
:   The value below which that percentage of observations fall. p95 = 300 ms means 95% of requests
    completed in 300 ms or less.

**Consistency**
:   The degree to which all readers see the same data at the same time. Ranges from strong to
    eventual; defined precisely in the distributed-systems pages.

**Maintainability**
:   How easily the system can be understood, modified, tested, and extended. Includes modularity,
    reusability, analysability, modifiability, and testability.

**Observability**
:   How well the internal state of the system can be inferred from its external outputs (logs,
    metrics, traces). A prerequisite for operability.

**Operability**
:   How easily the system can be run day to day: deployed, configured, monitored, diagnosed, scaled,
    and recovered.

**Portability / Interoperability**
:   Portability: how easily the system moves to a different environment. Interoperability: how easily
    it exchanges information with other systems.

**Sustainability**
:   The energy and carbon cost of running the system, treated as a quality attribute alongside
    financial cost.

## Service levels and recovery

**Service Level Indicator (SLI)**
:   A quantitative measure of some aspect of service, such as the fraction of requests served under
    300 ms, or the fraction of successful requests.

**Service Level Objective (SLO)**
:   A target value or range for an SLI over a period, such as "99.9% of requests succeed per 30 days".
    Internal; drives engineering priorities.

**Service Level Agreement (SLA)**
:   A contract with consequences (credits, penalties) if service levels are not met. External; set
    looser than the SLO.

**Error budget**
:   The amount of unreliability an SLO permits (100% minus the SLO). Spent by incidents and risky
    changes; when exhausted, reliability work takes priority.

**Recovery Time Objective (RTO)**
:   The maximum acceptable time between a failure and restoration of service.

**Recovery Point Objective (RPO)**
:   The maximum acceptable amount of data loss measured in time: an RPO of 5 minutes means losing at
    most the last 5 minutes of writes.

**Mean Time To Recovery (MTTR), Mean Time To Detect (MTTD), Mean Time Between Failures (MTBF)**
:   Averages of recovery time, detection time, and operating time between failures. Availability over
    many cycles ≈ MTBF ÷ (MTBF + MTTR).

**Single point of failure (SPOF)**
:   A component whose failure alone takes the whole system down.

**Fault domain / failure domain**
:   A set of components that fail together: a host, a rack, an availability zone, a region, a
    deployment. Redundancy only helps across fault domains.

**Availability zone (AZ)**
:   A provider-defined fault domain within a region: separate power, cooling, and networking, with
    low-latency links to the other zones in the same region.

**Active-active / active-passive**
:   Two redundancy arrangements. Active-active: all copies serve traffic at once. Active-passive: one
    serves, the other waits and takes over on failure (with a failover delay).

**Failover**
:   Switching traffic or a role (such as database primary) from a failed component to a healthy one,
    automatically or by hand.

**Health check**
:   A periodic probe that decides whether an instance should receive traffic; a failing check removes
    the instance from the load balancer or triggers failover.

**Error budget policy**
:   The agreed rules for what happens as the error budget is consumed: for example, freezing risky
    releases when it is exhausted.

**Burn rate**
:   How fast an error budget is being spent relative to the rate that would use it up exactly at the
    end of the window; a burn rate of 1 exhausts the budget in one window, 10 exhausts it in a tenth.

**Critical (hard) dependency**
:   A dependency whose failure makes the service's own SLI fail; its availability caps the SLO the
    service can promise.

**Measurement point**
:   Where an SLI is observed (client, gateway, service, synthetic prober); different points give
    different numbers, so an SLO must name one.

**Region**
:   A group of availability zones in one geography; regions are far enough apart that replication
    between them is asynchronous.

**Failover window**
:   The time from a failure to a completed failover; it counts as downtime unless something masks it.

**Cell-based architecture**
:   Partitioning customers across independent, full-stack copies of a system (cells) behind a thin
    router, so a failure affects one cell's customers rather than everyone.

**Static stability**
:   The property of continuing to operate through a dependency's failure without needing that
    dependency to recover first, usually by relying only on state already held locally.

## Capacity and load

**Load**
:   Demand placed on a system, described by request rate, concurrent users, data volume, or job size.

**Capacity**
:   The maximum load a system can handle while meeting its SLOs.

**Capacity planning**
:   Estimating future load and provisioning capacity, with headroom, ahead of need.

**Headroom**
:   Spare capacity kept above expected peak load to absorb surprises; expressed as a utilization target
    (for example, run at 60-70% of capacity).

**Peak factor**
:   The ratio of peak load to average load over a period. Daily patterns commonly give peak factors of
    2-5; events can give far more.

**Daily Active Users (DAU)**
:   The number of distinct users who use the system in a day. The usual starting point for load
    estimates.

**Concurrency**
:   The number of requests (or users) in the system at the same moment. Related to throughput and
    latency by Little's Law.

**Little's Law**
:   For a stable system, average number in system = average arrival rate × average time in system
    (L = λW). Lets you convert between concurrency, throughput, and latency.

**Back-of-the-envelope estimate**
:   An order-of-magnitude calculation from a few stated assumptions, good enough to choose between
    designs and spot impossibilities.

**Bottleneck**
:   The component with the least capacity relative to its load; it determines the system's throughput.

**Horizontal / vertical scaling**
:   Horizontal: adding more instances. Vertical: making one instance bigger.

**Utilization**
:   The fraction of a resource's capacity in use (CPU busy time, worker threads occupied). Queueing
    delay grows steeply as utilization approaches 100%.

**Saturation**
:   The state in which a resource has no spare capacity: more arriving work only lengthens the queue.
    Throughput stops rising; latency keeps rising.

**Queueing delay**
:   Time a request spends waiting for a resource before service begins. The part of latency that
    load adds.

**Closed-loop / open-loop load**
:   Closed-loop: each client waits for a response before sending the next request, so requests in
    flight are bounded. Open-loop: requests arrive at a rate independent of responses, as real
    traffic does, so an overloaded system's queue grows without bound.

**IOPS**
:   Input/output operations per second: a storage throughput measure, distinct from bandwidth
    (bytes per second).

**Service time**
:   The time a resource spends doing one unit of work, excluding any waiting. Latency = queueing
    delay + service time (+ network).

**Fan-out**
:   One request causing many parallel downstream requests; the slowest of them governs the response,
    so the tail of each dependency becomes the median of the whole.

**Latency budget**
:   The allocation of a latency target across the hops of a request path, so each component owns a
    number.

**Hedged request**
:   Sending a duplicate of a slow request to another replica after a short delay and using whichever
    response arrives first; trades extra load for a shorter tail.

**Coordinated omission**
:   A measurement error in which a load generator that waits for responses stops sampling during slow
    periods and therefore under-reports tail latency.

**Baseline (performance)**
:   A recorded measurement of normal latency, throughput, and utilization under a known load, used to
    detect regressions.

## Networking

**OSI model / TCP/IP model**
:   Two layered models of networking. OSI has seven conceptual layers; TCP/IP has four or five that
    match real protocols. Architects mostly reason at the network (IP), transport (TCP/UDP/QUIC), and
    application (HTTP, TLS) layers.

**IP address**
:   A numeric identifier for a network interface. IPv4 addresses are 32 bits; IPv6 addresses are
    128 bits. Private ranges are not routable on the public internet.

**CIDR**
:   Classless Inter-Domain Routing notation: an address plus a prefix length (`10.0.0.0/16`) that
    says how many leading bits identify the network. A `/16` holds 65,536 addresses; each extra bit
    halves the block.

**Subnet**
:   A contiguous block of addresses inside a larger network, usually tied to one zone and one role
    (public, private application, private data), with its own route table.

**Route table**
:   The rules that decide where a packet leaving a subnet goes next, matched by longest prefix.

**NAT (network address translation)**
:   Rewriting addresses so that instances with private addresses can reach the internet through a
    shared public address. Port address translation (PAT) is the many-to-one form.

**DNS**
:   The Domain Name System: a distributed, cached directory that maps names to addresses and other
    records. Time to live (TTL) on records limits how fast a change propagates.

**MTU**
:   Maximum transmission unit: the largest packet a link carries without fragmentation.

**TCP / UDP / QUIC**
:   Transport protocols. TCP: ordered, reliable byte stream with connection setup and congestion
    control. UDP: unreliable datagrams, no setup. QUIC: a reliable, multiplexed, encrypted transport
    on top of UDP, used by HTTP/3.

**TLS**
:   Transport Layer Security: the protocol that encrypts and authenticates connections (the S in
    HTTPS). TLS 1.3 completes its handshake in one round trip.

**Round-trip time (RTT)**
:   The time for a packet to go to a peer and a reply to come back. Connection setup and handshakes
    cost a number of RTTs, which dominates latency on mobile networks.

**Head-of-line blocking**
:   A lost or delayed item holding back later, independent items behind it in the same queue or
    stream; the reason HTTP/2 over TCP still stalls on packet loss and HTTP/3 over QUIC does not.

**0-RTT**
:   Application data sent in the first flight of a resumed TLS 1.3 or QUIC session, before the
    handshake completes. It can be replayed, so only idempotent requests belong in it.

**Mutual TLS (mTLS)**
:   TLS in which both sides present certificates, giving service-to-service authentication as well
    as encryption.

**Supernet**
:   A shorter prefix that covers several aligned subnets, used to summarize them in one route or
    firewall rule.

**Load balancer**
:   A component that spreads requests across instances and removes unhealthy ones. Layer 4 balances
    connections; layer 7 understands HTTP and can route by path or header.

## Data and caching

**ACID**
:   Atomicity, consistency, isolation, durability: the guarantees a transactional database gives to
    a group of operations.

**Isolation level**
:   How much a transaction is protected from seeing other concurrent transactions' effects: read
    uncommitted, read committed, repeatable read, serializable. Stronger isolation costs throughput.

**Index**
:   A data structure (usually a B-tree) that lets the database find rows by a column value without
    scanning the table. Indexes speed reads and slow writes.

**Normalization / denormalization**
:   Normalization structures tables so each fact is stored once. Denormalization copies data to make
    specific reads cheaper at the cost of update complexity.

**Replication**
:   Keeping copies of data on several nodes. Synchronous replication waits for the copy before
    acknowledging a write; asynchronous replication acknowledges first and copies later (replication
    lag).

**Connection pool**
:   A set of reusable database connections kept open by an application so that requests do not pay
    connection setup each time. Sized from concurrency (Little's Law) plus headroom.

**Cache-aside / read-through / write-through / write-behind**
:   Caching patterns. Cache-aside: the application checks the cache, then loads and fills it on a
    miss. Read-through: the cache loads on a miss itself. Write-through: writes go to cache and store
    together. Write-behind: writes go to cache and are flushed to the store later.

**Time to live (TTL)**
:   How long a cached item (or DNS record) is considered valid before it must be refreshed.

**Cache stampede**
:   Many requests missing the same cache key at once and all hitting the backing store, typically
    when a popular item expires.

**Hot key**
:   A single key that receives a disproportionate share of traffic, overloading the one node or
    partition that holds it.

**Working set**
:   The data that is actively used over a period; if it fits in the cache, hit rates can be high.

## Messaging and distributed systems

**Message queue / broker**
:   Infrastructure that accepts messages from producers, stores them, and delivers them to consumers
    asynchronously, decoupling the two in time and rate.

**At-most-once / at-least-once / exactly-once delivery**
:   Delivery guarantees. At-most-once may lose messages; at-least-once may duplicate them; exactly-once
    end to end is only achievable with idempotent or transactional consumers.

**Idempotency**
:   The property that doing an operation more than once has the same effect as doing it once. An
    idempotency key lets a server recognize and ignore a retried request.

**Dead-letter queue (DLQ)**
:   A queue that receives messages that failed processing after the allowed retries, so they can be
    inspected and replayed instead of blocking others.

**Visibility timeout**
:   In a queue, the period during which a message handed to a consumer is hidden from others; if it
    is not acknowledged in time it becomes visible again for redelivery.

**Backpressure**
:   A mechanism by which a slow consumer slows its producer (or a queue bounds its depth) instead of
    accepting work it cannot finish.

**Webhook**
:   An HTTP request a provider sends to a consumer's URL when an event happens; the consumer must
    verify its origin and tolerate duplicates.

**Partial failure**
:   The defining difficulty of distributed systems: some nodes or links fail while others keep
    working, and a node cannot always tell which happened.

**Network partition**
:   A failure that splits a system into groups of nodes that cannot communicate with each other
    while each group keeps running.

**Clock skew**
:   The difference between two machines' clocks. Wall-clock timestamps cannot be used to order
    events across machines without a bound on skew.

**Logical clock (Lamport timestamp, vector clock)**
:   Counters that order events by causality rather than by wall-clock time. Lamport timestamps give a
    total order consistent with causality; vector clocks can also detect concurrent events.

**Leader election**
:   Choosing one node to perform a role that must not be done by two at once; usually implemented
    with a consensus service and a lease.

**Lease**
:   Time-limited ownership of a role or lock that expires unless renewed, so a crashed holder does
    not block forever.

**Fencing token**
:   A number that increases with each lease grant; a resource rejects requests carrying an older
    token, which stops a stale holder from acting after its lease expired.

**Quorum**
:   The minimum number of nodes that must agree for an operation to count, chosen so that any two
    quorums overlap (for example, a majority).

**Consensus**
:   Agreement among nodes on one value or sequence of operations despite failures; implemented by
    protocols such as Paxos and Raft and used for leader election and replicated logs.

**Split brain**
:   Two parts of a partitioned system each believing they are the leader and both accepting writes,
    which produces conflicting state.

**Gossip protocol**
:   A way for nodes to spread membership and state information by periodically exchanging it with
    random peers, without a central coordinator.

## APIs and integration

**API contract**
:   The agreed, versioned description of an API's requests, responses, and errors (for example an
    OpenAPI document) that producers and consumers build against.

**Pagination**
:   Returning a large result in pages. Offset pagination skips N items; cursor pagination returns an
    opaque pointer to continue from, which stays correct while data changes.

**Deprecation**
:   Announcing, while it still works, that an API operation or version will be removed on a stated
    date, with its replacement named.

**Transactional outbox**
:   Writing an outgoing event to a table inside the same database transaction as the state change,
    with a relay publishing it afterwards, so that neither happens without the other.

**Anti-corruption layer**
:   A translation boundary that keeps another system's data model and vocabulary from leaking into
    your own.

**Master data**
:   Shared reference entities (customers, products, locations) with one designated authoritative
    source that other systems take their copies from.

**Rate limiting / throttling / quota**
:   Rate limiting rejects requests above a rate; throttling slows them; a quota caps total usage
    over a period. All three protect capacity and fairness.

**Enterprise service bus (ESB) / iPaaS**
:   Centralized integration middleware that routes and transforms messages between systems. An
    iPaaS is the hosted, subscription form. Both centralize integration logic, with the risks that
    implies.

**EDI**
:   Electronic Data Interchange: standardized document formats for business transactions between
    organizations, still common with carriers, retailers, and suppliers.

**Reconciliation**
:   Comparing two systems' records after the fact to find and repair differences that event delivery
    missed.

## Computers, concurrency, and algorithms

**vCPU**
:   A virtual CPU sold by a cloud provider or allotted to a container; often one hardware thread rather than a whole core.

**Hardware thread (SMT)**
:   One of the instruction streams a single core interleaves, sharing that core's execution units with its sibling.

**Cache line**
:   The fixed-size block, commonly 64 bytes, in which data moves between main memory and the CPU caches.

**Page fault**
:   An access to a memory page that is not mapped; minor when the kernel resolves it from memory, major when it must read from disk.

**Page cache**
:   Kernel memory holding recently used file data, so repeated reads skip the storage device.

**Context switch**
:   The kernel saving one thread's state and restoring another's on a core; frequent switches cost CPU time.

**cgroup**
:   A Linux control group that limits and accounts CPU, memory, and I/O for a set of processes; the mechanism behind container resource limits.

**Steal time**
:   Time a virtual CPU was ready to run while the hypervisor ran another tenant's work.

**Big O**
:   An upper bound on how an algorithm's time or memory grows with input size, ignoring constant factors.

**Amortized cost**
:   The average cost per operation over a long sequence, even though a few operations in it are expensive.

**Hash table**
:   A structure that stores key-value pairs in buckets chosen by hashing the key, giving constant expected-time lookups. Its load factor (entries per bucket) is kept bounded by resizing.

**B-tree**
:   A balanced tree with many keys per node, each node sized to a storage page, so a lookup reads only a few pages. Most database indexes are B-trees.

**Heap (binary)**
:   An array-backed tree in which every parent is no larger than its children, so the smallest item is always at the root. The usual structure behind priority queues and timers.

**Topological sort**
:   An ordering of a directed acyclic graph in which every node comes after everything it depends on; it fails exactly when there is a cycle.

**Race condition**
:   A bug whose outcome depends on the timing or order of concurrent operations.

**Lost update**
:   Two concurrent read-modify-write operations in which one silently overwrites the other's result.

**Deadlock**
:   A set of actors each waiting for a resource another holds, so none can proceed.

**Starvation**
:   A runnable actor that never gets a resource because others are always chosen first.

**Mutex / semaphore**
:   A mutex is a lock held by one owner at a time. A semaphore is a counter of permits that lets up to N holders in at once.

**Compare-and-set (CAS)**
:   An atomic write that succeeds only if the value is still what the writer last read; the basis of optimistic concurrency control.

**Event loop**
:   A single thread that runs many tasks, switching to another whenever the current one waits on I/O.

**Garbage collection pause**
:   A period when a language runtime stops application threads to reclaim unreachable memory; it shows up as tail latency.

## Software design and architecture styles

**Coupling / cohesion**
:   Coupling is how far a change in one module forces changes in another; cohesion is how far a module's parts serve one purpose. Good designs have low coupling and high cohesion.

**Dependency injection / inversion of control**
:   Passing a component its collaborators instead of letting it create them; control over wiring moves to a framework or a composition root.

**Composition root**
:   The single place near program start where concrete implementations are created and wired together.

**Design by contract**
:   Stating each routine's preconditions, postconditions, and invariants explicitly so callers and implementers know who is responsible for what.

**Refactoring**
:   Changing code structure without changing behavior, in small steps each protected by tests.

**Design pattern**
:   A named, reusable arrangement of code elements with a stated intent and known trade-offs.

**Repository / Unit of Work**
:   A Repository is a collection-like interface that loads and saves domain objects without exposing storage. A Unit of Work tracks the changes of one business operation and commits or rolls them back together.

**State machine**
:   A set of states and the only transitions allowed between them, each triggered by a named event.

**Architecture style**
:   A named structure for a whole system, defined by its kinds of components, its connectors, and the rules for combining them.

**Modular monolith**
:   One deployable unit split into modules with enforced public interfaces and their own data.

**Hexagonal architecture (ports and adapters)**
:   The domain defines interfaces (ports) that technology code (adapters) implements, so source-code dependencies point toward the domain. Clean and onion architecture share the same dependency rule.

**Bounded context**
:   A part of the domain inside which one model and vocabulary stay consistent; the usual unit for drawing service boundaries.

**Conway's law**
:   The observation that systems tend to mirror the communication structure of the organizations that build them.

**Blast radius**
:   The share of users or functions affected by a single failure.

**Event-driven architecture**
:   A style in which components announce facts as events and others react, without the sender knowing who listens.

**Microservice**
:   An independently deployable service that owns one bounded context and its data.

**Distributed monolith**
:   Services that deploy separately but must still change, release, or fail together; the costs of distribution without its benefits.

**Temporal coupling**
:   Two components must both be available at the same moment for an operation to succeed, as with a synchronous call chain.

**API gateway**
:   The single public entry point that terminates TLS, checks tokens, applies rate limits, and routes requests to services.

**Backend for frontend (BFF)**
:   A server-side API tailored to one kind of client, owned by that client's team.

**Service mesh**
:   Sidecar proxies plus a control plane that handle mutual TLS, retries, timeouts, and telemetry for service-to-service traffic.

**Service discovery**
:   Resolving a service name to the addresses of its currently healthy instances.

**CQRS**
:   Command Query Responsibility Segregation: separating the model that changes state from read models shaped for queries.

**Event sourcing**
:   Storing every state change as an event in an append-only log and deriving current state by replaying it.

**Read model (projection)**
:   A copy of data shaped for specific queries, built from the write side's changes and usually eventually consistent with it.

**Strangler fig**
:   Replacing a legacy system piece by piece behind an interception point until nothing routes to the old system.

**Sidecar / ambassador**
:   A sidecar is a helper process deployed beside each application instance and sharing its lifecycle. An ambassador is a sidecar that handles the application's outbound calls.

**Claim check**
:   Storing a large payload elsewhere and passing only a reference to it through the message broker.

**Competing consumers**
:   Several consumers reading one queue so that each message is processed by only one of them.

## Testing

**Test double**
:   A stand-in for a real dependency in a test: a stub returns canned answers, a fake is a working lightweight implementation, a mock checks how it was called.

**Flaky test**
:   A test that both passes and fails on the same code; it erodes trust in the whole suite.

**Test pyramid / testing trophy**
:   Two suite shapes. The pyramid favors many unit tests, fewer integration tests, and few end-to-end tests; the trophy puts static checks at the base and makes integration tests the largest layer.

**Consumer-driven contract**
:   A contract generated from a consumer's tests, listing exactly what it uses of a provider, which the provider's pipeline verifies before release.

**Quality gate**
:   A pipeline stage whose failing checks block promotion to the next environment.

**Soak test**
:   A long run at realistic load that exposes leaks, drift, and slow resource exhaustion.

**Steady-state hypothesis**
:   The measurable normal behavior a chaos experiment expects to hold while a failure is injected.

## Consistency and transactions

**Linearizability**
:   The strongest single-object consistency model: every operation appears to take effect at one instant between its start and end, so all clients see one up-to-date order.

**CAP theorem**
:   The result that, during a network partition, a replicated system must give up either linearizable consistency or availability for some requests. It says nothing about systems without partitions.

**PACELC**
:   An extension of CAP: if there is a Partition, choose Availability or Consistency; Else, choose Latency or Consistency. The else-branch is the everyday trade-off.

**Eventual consistency**
:   A guarantee only that replicas converge once writes stop, with no promise about what a read returns before then.

**Session guarantees**
:   Consistency promises made to one client's sequence of operations: read-your-writes (you see your own writes), monotonic reads (you never go back in time), monotonic writes, and writes-follow-reads.

**Replication lag / stale read**
:   Replication lag is the time between a write committing on the leader and a follower applying it. A stale read returns a version older than one already committed.

**Log sequence number (LSN)**
:   The position of a write in a database's ordered log, used to tell whether a replica has applied it.

**Last-write-wins (LWW)**
:   Resolving concurrent writes by keeping the one with the latest timestamp and silently discarding the rest.

**CRDT**
:   Conflict-free replicated data type: a data structure whose replicas can be updated independently and always merge to the same result without coordination.

**Two-phase commit (2PC)**
:   A protocol in which a coordinator asks all participants to prepare, then tells them all to commit or abort. A coordinator failure between the phases leaves participants blocked.

**Saga**
:   A long-running business transaction split into local transactions, each with a compensating action that semantically undoes it if a later step fails. Coordinated by choreography (events) or orchestration (a central coordinator).

**Compensating transaction**
:   An action that semantically undoes an earlier committed step, such as refunding a captured payment; it is not a rollback.

**Inbox (idempotent consumer)**
:   A table of processed message IDs that a consumer checks inside its own transaction so redelivered messages have no second effect.

## Resilience mechanics

**Timeout**
:   The maximum time a caller waits for a response before treating the call as failed; chosen from the callee's latency percentiles and the caller's own budget.

**Exponential backoff with jitter**
:   Waiting longer after each failed attempt (doubling the delay) and randomizing the wait, so retrying clients do not synchronize into waves.

**Retry amplification / retry storm**
:   Retries at several layers multiplying load on a struggling dependency (three layers of three attempts can mean 27 calls), which keeps it from recovering.

**Circuit breaker**
:   A guard that stops calls to a failing dependency after a threshold (open), fails fast while open, and lets trial calls through (half-open) to detect recovery.

**Bulkhead**
:   Separate resource pools per dependency or tenant, so exhaustion in one cannot consume the capacity of the others.

**Load shedding**
:   Deliberately rejecting some work when overloaded, cheapest and least important first, to keep serving the rest within its targets.

**Graceful degradation**
:   Continuing to serve a reduced but useful response when a dependency fails, such as cached data with a staleness notice.

**Cascading failure**
:   A failure that spreads because each overloaded component pushes extra load or latency onto the next.

**Liveness / readiness check**
:   Liveness asks whether a process should be restarted; readiness asks whether it should receive traffic now. Mixing them up causes restart loops and cascades.

**Poison message**
:   A message that fails processing every time it is delivered; without a receive limit and a dead-letter queue it blocks or wastes consumers forever.

## Partitioning and replication

**Partition (shard) / partition key**
:   A partition is a subset of a dataset stored and served independently. The partition key is the field whose value decides which partition a record lives in.

**Hot partition**
:   A partition receiving a disproportionate share of traffic, usually because of a skewed partition key.

**Consistent hashing**
:   Placing both nodes and keys on one hash ring so that adding or removing a node moves only about one node's share of keys.

**Virtual node**
:   One of many ring positions owned by a physical node, which evens out load and spreads recovery work.

**Rendezvous (highest random weight) hashing**
:   Each node scores a key from a hash of node and key together, and the highest score owns the key; like a ring, it moves few keys on membership change.

**Stable hash**
:   A hash function that returns the same value for the same input in every process and language; Python's built-in hash() is randomized per process and is not one.

**Leader-follower / multi-leader / leaderless replication**
:   Three replication arrangements: one node accepts writes and others copy it; several nodes accept writes and reconcile; or any replica accepts writes and quorums decide reads and writes.

**Rebalancing**
:   Moving partitions between nodes when the cluster grows, shrinks, or becomes uneven, ideally without downtime and without moving more data than necessary.

## Design exercises and AI decisions

**Timebox**
:   A fixed time allowance for a step; when it ends, open items are recorded and the work moves on.

**Base62**
:   Encoding numbers with the ten digits plus lower- and upper-case letters, 62 symbols in all; common for short identifiers.

**Birthday bound**
:   The approximation that among n random values drawn from N possibilities, the chance of at least one collision is about 1 − e^(−n²/2N).

**Open redirect**
:   An endpoint that sends users to any URL it is given, which attackers use to make phishing links look trustworthy.

**Token bucket / leaky bucket**
:   Rate-limiting algorithms. A token bucket refills at a fixed rate up to a capacity and each request spends a token, allowing bursts. A leaky bucket drains requests at a fixed rate, smoothing them.

**Fail open / fail closed**
:   When a protective check is unavailable, allow traffic (open) or reject it (closed); the right choice depends on what the check protects.

**Misfire (catch-up) policy**
:   What a scheduler does with runs missed during an outage: run them all, run one, or skip them.

**Dead-man's switch**
:   An alert that fires when an expected success has not happened within a time limit, catching jobs that silently stopped running.

**Retrieval-augmented generation (RAG)**
:   Fetching relevant documents at request time and adding them to a language model's prompt, instead of relying only on what the model learned in training.

**Guardrail (AI)**
:   A control outside the model that checks, filters, or blocks unsafe inputs, outputs, or actions.

## Cloud foundations

**IaaS**
:   Renting virtual machines, storage, and networks while you run everything from the operating system up.

**PaaS**
:   A managed runtime or component where the provider runs the OS and engine and you supply code, configuration, and data.

**SaaS**
:   A complete application run by a vendor; you keep configuration, users, and data.

**FaaS**
:   Code run per event, scaled to zero, billed per invocation and duration.

**CaaS**
:   A service that runs containers for you, usually with a provider-managed orchestrator.

**Private cloud**
:   Cloud-style self-service infrastructure dedicated to one organization.

**Shared responsibility model**
:   The provider's statement of which security and operational duties it owns and which stay with the customer.

**Control plane / data plane**
:   Management APIs that create and change resources / the part that does the service's job for existing resources.

**Lock-in**
:   The cost, time, and risk of moving a workload to another provider or platform.

**Resource hierarchy**
:   The tree of containers (organization, groups, accounts or projects) where policy, billing, and quotas attach and inherit.

**Principal**
:   An identity (person, group, or workload) that can be granted permissions.

**Service quota**
:   A provider-enforced cap per scope, sometimes raisable on request.

**Availability domain**
:   OCI's term for an isolated data-centre group within a region.

**Hypervisor**
:   Software that runs virtual machines and shares physical hardware among them (type 1 on hardware, type 2 on a host OS).

**Virtual machine**
:   An emulated computer with its own kernel and virtual devices, run by a hypervisor.

**Bare metal instance**
:   A whole physical server rented from a provider with no provider hypervisor in between.

**Instance group**
:   Identical VMs from one template managed as a unit, with autoscaling and health-based replacement.

**Spot capacity**
:   Discounted spare provider capacity that the provider can reclaim after a short notice (also called preemptible); fits interruptible work.

**Serverless function**
:   Code the provider runs per event, scaling sandboxes with demand, billed per invocation and duration.

**Cold start**
:   Extra latency when an invocation must first create and initialize a new sandbox.

**Landing zone**
:   A governed, multi-account cloud environment whose shared foundation (identity, network, logging, guardrails) every account inherits before workloads arrive.

**Organizational unit (OU)**
:   A group of cloud accounts under an organization that receives the same inherited policies (Azure management group, Google Cloud folder).

**Guardrail (cloud)**
:   An automated rule that keeps accounts within policy; preventive ones block an action, proactive ones reject a definition before creation, detective ones report non-compliance.

**Account vending**
:   An automated, self-service process that turns an approved request into a new account with the full baseline applied and verified.

**Infrastructure as code (IaC)**
:   Defining infrastructure in version-controlled files that a tool applies to reach the described state.

**Policy as code**
:   Guardrails and compliance rules written as versioned, testable code that machines evaluate.

**Drift**
:   Any difference between live resources or objects and the declared desired state in code or Git.

**Golden image**
:   A hardened, scanned, signed, versioned base image that all compute in an estate starts from.

**Immutable infrastructure**
:   Never changing running servers in place; every change ships as a new image that replaces them.

**Hub-and-spoke**
:   A topology where every network connects only to a central hub, which owns shared routing, inspection, egress, and hybrid links.

**Service control policy (SCP)**
:   An organization-level policy that caps the maximum permissions principals in member accounts can use, whatever their own policies grant (AWS term; Azure Policy and Google Cloud organization policies play similar roles).

**Data perimeter**
:   A set of preventive policies that let only trusted identities, from expected networks, reach trusted resources.

**Tenant isolation**
:   Keeping one customer's data, performance, and failures from affecting another customer on a shared platform.

## Containers and Kubernetes

**Container image**
:   A read-only, content-addressed package of filesystem layers plus the configuration to start a container.

**Image layer**
:   A tar archive of filesystem changes; layers stack to form the image's root filesystem.

**Digest**
:   A content hash identifying exact bytes; any change gives a new digest.

**Registry**
:   A service that stores and serves images over the OCI distribution API.

**OCI (Open Container Initiative)**
:   The Open Container Initiative, publisher of the image, runtime, and distribution specifications.

**Linux namespace**
:   A kernel feature giving a process its own view of one resource type.

**Pod**
:   The smallest unit Kubernetes schedules; one or more containers sharing a network identity and volumes.

**Kubernetes control plane**
:   The API server, etcd, scheduler, and controller managers that store desired state and drive the cluster toward it.

**Controller / reconciliation loop**
:   A process that repeatedly compares declared state with actual state and acts to close the gap; the core mechanism of Kubernetes (not the same as data reconciliation above).

**Request / limit**
:   The resources the scheduler reserves for a container / the ceiling the kernel enforces.

**Allocatable**
:   A node's capacity minus what is reserved for the OS, kubelet, and eviction thresholds.

**QoS class**
:   Guaranteed, Burstable, or BestEffort, derived from requests and limits; decides eviction order.

**Taint / toleration**
:   A node mark that repels Pods / a Pod's permission to ignore it.

**Topology spread constraint**
:   A scheduling rule that keeps a workload's replicas balanced across zones or nodes.

**PodDisruptionBudget**
:   A limit on how many replicas voluntary disruptions such as drains may take down at once.

**Cordon / drain**
:   Mark a node unschedulable / also evict its Pods while respecting their disruption budgets.

**CNI / CSI / CRI**
:   Plugin interfaces for Pod networking, volumes, and container runtimes.

**Service (Kubernetes)**
:   A stable virtual IP and DNS name in front of the ready Pods matching a label selector.

**NetworkPolicy**
:   A Kubernetes object stating which traffic may reach or leave selected Pods, enforced by the network plugin.

**PersistentVolumeClaim / StorageClass**
:   A request for storage / the recipe used to provision it.

**Gateway API**
:   A role-based family of Kubernetes routing resources (GatewayClass, Gateway, routes) that succeeds Ingress.

**Ambient (sidecarless) mesh**
:   A mesh data plane using shared per-node L4 proxies and optional L7 waypoints instead of a proxy per Pod.

**Admission controller**
:   Code in the Kubernetes API server's request path that can change or reject an object before it is stored; policy engines and image-signature checks run here.

**Pod Security Admission**
:   The built-in check that rejects Pods not meeting the privileged, baseline, or restricted profile set on their namespace.

**CustomResourceDefinition (CRD)**
:   An extension that adds a new object type to the Kubernetes API.

**Operator**
:   A controller plus CRDs that encodes how to run one piece of software.

**GitOps**
:   Operating a system from desired state kept in a versioned store, pulled and continuously reconciled by agents inside the system.

**Helm chart / release**
:   A package of templated manifests with default values / one installed copy of it, with revision history.

**Kustomize overlay**
:   A directory that points at base manifests and patches them for one environment.

**kind**
:   A tool that runs a Kubernetes cluster with each node as a Docker container.

## Network security and hybrid connectivity

**East-west / north-south traffic**
:   Traffic between services inside the platform / traffic entering or leaving it.

**Security group / network ACL**
:   Stateful allow-list on an interface vs stateless numbered allow/deny list on a subnet that also needs return-traffic rules.

**Ephemeral port**
:   The temporary source port a client picks for a connection; replies are addressed to it.

**WAF (web application firewall)**
:   A filter that inspects decrypted HTTP requests and blocks attack or abuse patterns.

**DMZ**
:   A perimeter network for internet-facing components, filtered on both sides.

**Anycast**
:   One prefix announced from many locations so routing picks a nearby one.

**Private endpoint**
:   A private-address interface in your network that fronts a provider or partner service.

**Transit router**
:   A managed router that networks attach to, segmented by its route tables.

**Site-to-site VPN**
:   An IPsec tunnel joining two networks through gateway devices.

**IPsec / IKE**
:   IP-layer encryption / the protocol that negotiates its keys.

**BGP / ASN**
:   The inter-network routing protocol / the number identifying each routing domain.

**Route propagation**
:   Automatically copying learned routes into chosen route tables.

**AS path prepending**
:   Repeating your own ASN so a path looks longer and less preferred.

**Conditional forwarding**
:   A resolver rule that sends one domain's queries to named servers.

**MSS clamping**
:   Rewriting the TCP maximum segment size so segments fit a smaller path MTU.

**Dedicated private connection**
:   A private circuit into a provider's network that carries BGP sessions.

**ZTNA (zero trust network access)**
:   A broker grants one user on a healthy device access to one application per session instead of network-level access.

**Content delivery network (CDN)**
:   A network of edge caches that serves static and cacheable content close to users and shields the origin from traffic surges.

**Flow registry**
:   A reviewed list of allowed network flows between segments, each with an owner and an expiry, from which firewall rules are generated.

## Security principles, identity, and data protection

**CIA triad**
:   Confidentiality, integrity, availability, the three properties security controls protect.

**Defense in depth**
:   Layering independent controls so one failing control does not mean a breach.

**Least privilege**
:   Each identity gets only the access its task needs, for only as long as needed.

**Zero Trust**
:   No implicit trust from network location; every request authenticated and authorized against dynamic policy.

**STRIDE**
:   Six threat categories (spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege), each violating one security property.

**Identity provider (IdP)**
:   The service that authenticates users and issues signed assertions or tokens about them to applications.

**OAuth 2.0**
:   A framework that issues a client a limited access token for an API, on behalf of a user or itself.

**OpenID Connect (OIDC)**
:   An identity layer on OAuth 2.0 adding an ID token that tells the client who signed in.

**JSON Web Token (JWT)**
:   A compact signed set of claims (issuer, audience, subject, expiry) the recipient must verify before trusting.

**PKCE (Proof Key for Code Exchange)**
:   A one-time secret whose hash accompanies the authorization request so a stolen code cannot be redeemed without it.

**Phishing-resistant MFA**
:   Authentication whose cryptographic response is bound to the genuine site's origin.

**Workload identity**
:   A short-lived credential the platform issues to a running workload instead of a stored key.

**Just-in-time (JIT) access**
:   Privileged rights granted on approved request for a short window, then removed automatically.

**SQL injection**
:   Input that becomes part of a SQL statement's text, so the database runs it as code.

**Cross-site scripting (XSS)**
:   Attacker-supplied script that runs in another user's browser with that user's session.

**Cross-site request forgery (CSRF)**
:   A hostile site gets the victim's browser to send a request the target accepts because cookies are attached automatically.

**Server-side request forgery (SSRF)**
:   The server is tricked into requesting a destination the attacker chooses, often an internal one.

**BOLA (broken object level authorization)**
:   Broken object level authorization; an API acts on an object without checking the caller may access it.

**SAST (static application security testing)**
:   Static application security testing; analyzes source or bytecode without running it.

**DAST (dynamic application security testing)**
:   Dynamic application security testing; probes the running application from outside.

**SCA (software composition analysis)**
:   Software composition analysis; inventories third-party components and matches known vulnerabilities and licenses.

**Data classification**
:   Giving each data element a sensitivity level that decides its handling rules.

**Envelope encryption**
:   Data encrypted with a data key that is itself encrypted by a key-encryption key that never leaves the KMS.

**Key management service (KMS)**
:   A managed service that creates, stores, and uses keys without exposing root keys, with access policies and audit logs.

**HSM (hardware security module)**
:   Tamper-resistant hardware that generates and uses keys so they never leave it in plaintext.

**Tokenization**
:   Replacing a sensitive value with a random token, the mapping held in a separate protected vault.

**Pseudonymization**
:   Processing personal data so it cannot be linked to a person without separately kept extra information.

**Anonymization**
:   Irreversibly removing the ability to identify a person by any means reasonably likely to be used.

**Crypto-shredding**
:   Making data unreadable everywhere, backups included, by destroying its encryption key.

**Policy enforcement point (PEP)**
:   The component in front of a resource (proxy, gateway, or sidecar) that lets a request through only when a policy decision allows it.

**Policy decision point (PDP)**
:   The logic that evaluates identity, device, and context signals against policy and returns allow or deny.

**Identity-aware proxy**
:   A reverse proxy that authenticates the user through single sign-on and checks device state before forwarding a request to one application.

**Device posture**
:   A device's security state (managed or not, patch level, encryption, endpoint protection), used as an input to access decisions.

**Sender-constrained token**
:   An access token bound to a key the client holds (mTLS certificate binding or DPoP), so a stolen copy is useless without that key.

**Break-glass access**
:   A few sealed emergency identities that work outside the normal sign-in path, are used only in a declared emergency, alert on every use, and are rotated afterwards.

**Separation of duties**
:   Splitting change, approval, and oversight of a control between different people, so no single person can both act and hide the act.

**Access package**
:   A bundle of group memberships and application rights for one purpose, with an approver, an expiry, and a renewal rule.

**SCIM (System for Cross-domain Identity Management)**
:   A standard protocol (RFC 7643 and RFC 7644) that an identity provider uses to create, update, and remove user accounts in other applications.

## Security operations, supply chain, and compliance

**SBOM (software bill of materials)**
:   A machine-readable list of the components in an artifact, with versions and identifiers.

**Provenance**
:   Verifiable metadata, produced by the build platform, about how an artifact was built (source, builder, inputs).

**Artifact signing**
:   A cryptographic signature over an artifact's digest that lets consumers verify who produced it and that it is unchanged.

**SLSA (Supply-chain Levels for Software Artifacts)**
:   An OpenSSF framework of tracks and levels for software supply-chain integrity.

**CSPM / CWPP / CIEM**
:   Continuous checks of cloud configuration, workload security, and cloud entitlements.

**KEV (Known Exploited Vulnerabilities catalog)**
:   CISA's catalogue of vulnerabilities with evidence of exploitation in the wild.

**SIEM (security information and event management)**
:   A central store and analytics engine for security events that produces alerts.

**SOAR (security orchestration, automation, and response)**
:   Workflow automation that runs response playbooks on alerts.

**Detection rule**
:   A versioned query that turns matching events into an alert with a severity and an owner.

**Playbook**
:   A documented, often partly automated, sequence of response steps for one alert or incident type.

**Threat intelligence**
:   Evidence-based knowledge about adversaries, their methods, and indicators, used to guide detection and response.

**IOC / TTP**
:   Observable artifacts tied to malicious activity / how an adversary operates.

**Chain of custody**
:   A record of who collected and handled each piece of evidence, when, and how its integrity was protected.

**Immutable backup**
:   A backup that cannot be changed or deleted before its retention ends, even by an administrator.

**Compliance**
:   Showing, with evidence an outsider accepts, that an organization meets a defined set of external requirements.

**Control (security)**
:   A safeguard or practice that addresses a risk or requirement, with an owner and a way to test it.

**Control mapping**
:   A table linking each internal control to the framework requirements it helps satisfy.

**Attestation report**
:   An independent practitioner's opinion on a described system and its controls, such as a SOC 2 report.

**Data controller / data fiduciary**
:   The party that decides why and how personal data is processed (GDPR / India DPDP term).

**DPIA (data protection impact assessment)**
:   A documented assessment of risks to individuals, done before high-risk processing.

**Cardholder data environment (CDE)**
:   People, processes, and systems that store, process, or transmit card data, plus connected systems.

**Data residency**
:   Where data is stored, processed, and accessed from; a design choice sometimes required by law, contract, or policy.

**Write-once retention (WORM)**
:   Storage that blocks overwriting or deleting an object until its retention period ends; in compliance mode not even administrators can shorten it.

## Deployment and data recovery

**Rolling deployment**
:   Replacing a fleet's instances with a new version in small batches while the rest keep serving traffic.

**Blue-green deployment**
:   Running two complete environments and switching traffic from the old one to the new one in one step, which also gives a fast rollback.

**Golden signals**
:   The four service-health measures of latency, traffic, errors, and saturation, tracked for every tier.

**Synchronous standby**
:   A database replica that must confirm each change before the primary acknowledges the commit, so promoting it loses no committed data.

**Read replica**
:   An asynchronously updated database copy that serves reads and may lag behind the primary.

**Point-in-time recovery (PITR)**
:   Restoring a database to a chosen moment by replaying archived transaction logs on top of a base backup.

## Reliability and disaster recovery

**FMEA (failure mode and effects analysis)**
:   A table of each component's failure modes with effects, causes, and current controls, scored to rank risk.

**Risk priority number (RPN)**
:   Severity × occurrence × detection; a rough ranking aid, not a measure of risk.

**Fault tree analysis**
:   A top-down diagram from one undesired event through AND/OR gates to the basic events that cause it.

**Minimal cut set**
:   A smallest set of basic events that together cause the top event.

**Reliability block diagram**
:   A diagram of which components must all work (series) and which can stand in for each other (parallel or k-out-of-n).

**Common-cause failure**
:   One cause that fails several redundant copies at once.

**Fault injection**
:   Deliberately introducing errors, latency, crashes, or partitions to observe how a system responds.

**Metastable failure**
:   A degraded state that persists after its trigger is gone because a feedback loop keeps load above capacity.

**Shuffle sharding**
:   Giving each customer a nearly unique combination of shared resources so one customer's failure rarely takes out another's whole combination.

**Witness**
:   A data-less voting member in a third fault domain that breaks ties between two data nodes.

**Epoch (term)**
:   A number that increases with every leadership change and is stamped on writes so stale leaders can be recognized.

**Thundering herd**
:   Many clients acting at the same instant, for example reconnecting after an outage.

**Degraded operating mode**
:   A designed, labelled reduced service with a trigger, a scope, and an exit criterion.

**Quorum loss**
:   Losing enough members that no majority can form, so the cluster stops accepting writes.

**Pilot light**
:   A DR strategy where data is replicated and core infrastructure exists in the recovery location, but compute stays off until a disaster is declared.

**Warm standby**
:   A scaled-down but fully working copy of the stack in the recovery location that can serve traffic immediately.

**Hot standby**
:   A full-scale running copy of the stack that serves no traffic until failover.

**Full / incremental / differential backup**
:   A complete copy / changes since the previous backup of any kind / changes since the last full backup.

**Air-gapped backup**
:   A copy the production environment cannot reach by network or identity ("logical" when separated by account, credentials, and policy).

**Runbook**
:   A written step-by-step procedure with owners, commands, checks, and expected durations.

**Game day**
:   A planned exercise in which a team injects a failure or runs a recovery and measures the result.

**BCP / DRP**
:   The plan that keeps business functions going during a disruption / the plan that restores the technology.

**Failback**
:   Returning service to the original region after a failover, as a planned switchover after re-seeding, never by merging old data.

**Global load balancer**
:   An entry point with one address that spreads traffic across regions by health and proximity at the connection level, rather than through DNS caches.

**Waiting room (virtual queue)**
:   A front-end queue that admits users to a scarce-capacity flow at a controlled rate, recording each place in a signed pass.

**Recovery wave**
:   A group of recovery steps run together that may start only after the previous wave's gate checks pass.

**Decision deadline**
:   A tier's RTO minus the work that follows a failover declaration: the latest moment a failover can still meet the target.

**Capacity reservation**
:   Compute capacity held in a region in advance, so scale-out during a regional event does not depend on on-demand availability.

## Observability and operations

**Trace**
:   All spans sharing one trace id, describing one request's or message's journey through a system.

**Span**
:   One timed operation within a trace, with its own id, its parent's id, a duration, attributes, and a status.

**Context propagation**
:   Carrying trace identifiers between services by writing them into outgoing requests or messages and reading them on arrival.

**Structured logging**
:   Writing log records as named fields, usually JSON, so they can be filtered, counted, and joined to traces.

**Cardinality**
:   The number of distinct values a field takes; for metrics, each distinct label combination is a separate time series.

**Head sampling / tail sampling**
:   Deciding whether to keep a trace when it starts / after its spans arrive and its outcome is known.

**OpenTelemetry Collector**
:   A vendor-neutral process that receives, processes (batching, redaction, sampling), and exports telemetry.

**OTLP (OpenTelemetry Protocol)**
:   The OpenTelemetry Protocol for sending traces, metrics, and logs between SDKs, Collectors, and backends.

**APM (application performance monitoring)**
:   In-process measurement of each request's latency, errors, and downstream calls, usually through tracing.

**RUM (real user monitoring)**
:   Timings and errors measured in real users' browsers and apps.

**Synthetic monitoring**
:   Scripted requests or journeys run on a schedule from outside the system to test availability and correctness.

**RED method**
:   For each request-driven service, track Rate, Errors, and Duration.

**USE method**
:   For each resource, check Utilization, Saturation, and Errors.

**Alert fatigue**
:   Responders get more alerts than they can handle and start ignoring them.

**Escalation policy**
:   The written order of who is notified next, and after how long, when a page is not acknowledged or needs help.

**Interruption budget**
:   The page and ticket load an on-call shift is designed to absorb, used as the target for alert tuning.

**Incident commander**
:   Holds the overall state of an incident, assigns roles, and makes decisions without hands-on fixing.

**Postmortem**
:   A written review after an incident covering impact, timeline, contributing factors, and tracked actions.

**Contributing factor**
:   One of several conditions that together allowed an incident, none sufficient alone.

**Toil**
:   Manual, repetitive, automatable operational work with no lasting value that grows with the service.

**Production readiness review**
:   A structured check that a service meets operational standards before launch or handover.

**Service catalog**
:   A registry of services with owners, on-call, tier, SLOs, runbooks, and dependencies.

**Severity level**
:   An impact-based incident grade that decides who is engaged and how often updates go out.

## Delivery and platforms

**Trunk-based development**
:   Everyone integrates into one shared branch at least daily, using short-lived branches or direct commits.

**GitFlow**
:   A branching model with long-lived main and develop branches plus feature, release, and hotfix branches.

**Pull request**
:   A proposal to merge a branch, carrying the diff, automated check results, and review discussion.

**Feature flag**
:   A runtime switch that changes behaviour without deploying new code.

**Flag debt**
:   The cost of flags that outlive their purpose; n flags allow 2^n code paths.

**Change lead time**
:   The time from a change being committed to it running in production.

**Continuous integration**
:   Merging every change to trunk often and verifying it with an automated build and tests.

**Continuous delivery**
:   Every change that passes the pipeline could be deployed to production at any moment.

**Continuous deployment**
:   Every change that passes the pipeline is deployed to production automatically.

**Canary release**
:   Sending a small share of real traffic to a new version, comparing it with the old, and widening only if healthy.

**Progressive delivery**
:   Canary-style rollouts whose steps, analysis, and abort are automated by a controller.

**Shadow traffic**
:   Copying live requests to a new version and discarding its responses.

**Promotion**
:   Moving the same artifact to the next environment by changing what that environment references.

**Roll-forward**
:   Fixing a bad deployment by deploying a newer version instead of reverting.

**IaC state**
:   The tool's record mapping each declared resource to its real object id and last known attributes.

**State locking**
:   A backend mechanism that lets only one run write a given state at a time.

**Plan (IaC)**
:   The list of create, update, replace, and destroy actions a declarative tool computes before changing anything.

**Module (IaC)**
:   A reusable, versioned package of infrastructure code with inputs and outputs.

**DevSecOps**
:   Making security a shared, automated, continuous part of delivery rather than a final gate.

**Shift left**
:   Moving security and quality activities earlier in the lifecycle, where fixes cost less.

**Poisoned pipeline execution**
:   Getting a CI/CD pipeline to run attacker-controlled commands by changing its definition or injecting input.

**Workload identity federation**
:   Exchanging a platform-issued identity token (such as a CI job's OIDC token) for short-lived cloud credentials with no stored key.

**Compliance gate**
:   A pipeline check that blocks promotion unless required signed evidence is present and passing.

**Platform engineering**
:   Building and running an internal platform as a product that gives developers self-service capabilities with the organization's rules built in.

**Internal developer platform (IDP)**
:   The integrated capabilities, automation, and interfaces a platform team provides to internal teams.

**Developer portal**
:   A web interface to the platform (catalog, templates, docs, status), one of several possible interfaces.

**Golden path (paved road)**
:   A supported, opinionated route for a common job, packaged as a template, automation, and documentation.

**Thinnest viable platform**
:   The smallest platform layer that delivers consistency, built mostly on managed services.

**DORA metrics**
:   DORA's software delivery measures of throughput and instability, meant to be applied per service.

**SPACE framework**
:   A view of developer productivity along five dimensions, so no single metric stands for productivity.

**Self-heal / prune (GitOps)**
:   Reverting live-state drift automatically / deleting live objects whose manifests were removed from Git.

**Snowflake cluster**
:   A cluster built and changed by hand until no two are alike, so none can be rebuilt or upgraded the same way.

**Soft / hard multi-tenancy**
:   Tenants sharing a cluster under namespace controls because they partly trust each other, versus tenants kept apart by separate clusters, nodes, or control planes.

**Blue-green cluster upgrade**
:   Upgrading by building a new cluster at the target version, shifting traffic to it, and retiring the old one.

**Policy exception**
:   A recorded, scoped, time-limited object that lets named resources skip a named admission policy.

**Emergency signer**
:   A separately controlled signing identity, used only under two-person approval when normal CI cannot build, whose every admission raises an alert.

**Evidence pack**
:   The linked records that prove one change or one running workload went through the required controls.

**Sync window**
:   A scheduled period in which a GitOps controller allows or denies automatic syncs.

**Version skew**
:   The allowed difference in minor versions between Kubernetes components, such as kubelets and the API server.

## Cost and sustainability

**FinOps**
:   A cross-functional practice that makes technology spend attributable and timely so teams can trade cost against business value.

**Showback**
:   Reporting each team's allocated cost to it without moving money between budgets.

**Chargeback**
:   Debiting allocated cost to the consuming team's budget.

**Unit economics**
:   Cost expressed per unit of business output, such as per order or per API call.

**Commitment coverage**
:   The share of eligible usage billed at a committed rather than on-demand rate.

**Commitment utilization**
:   The share of a purchased commitment actually consumed; unused commitment is still paid.

**Cost unit (CU)**
:   An abstract, illustrative unit of money this site uses for arithmetic instead of real prices.

**FOCUS (FinOps Open Cost and Usage Specification)**
:   The FinOps Open Cost and Usage Specification, a common format for billing data across vendors.

**Carbon intensity**
:   Grams of CO2-equivalent emitted per kWh of electricity for a given grid and time.

**Operational emissions**
:   Energy consumed by software multiplied by the carbon intensity of that energy.

**Embodied emissions**
:   Emissions from making, shipping, and disposing of hardware, allocated by time and resource share.

**Carbon-aware computing**
:   Software that changes when, where, or how much it computes in response to a grid carbon signal.

**Time shifting**
:   Running deferrable work in the lowest-intensity window before its deadline.

**Software Carbon Intensity (SCI)**
:   The Green Software Foundation specification, published as ISO/IEC 21031:2024, scoring emissions per functional unit as ((E × I) + M) per R.

**Functional unit**
:   The unit of useful output a carbon score is divided by.

**Power usage effectiveness (PUE)**
:   Total facility energy divided by the energy delivered to IT equipment.

## Enterprise architecture, migration, and frameworks

**Enterprise architecture (practice)**
:   Keeping strategy, business capabilities, and the application, data, and technology portfolio aligned across an organization over years.

**Application portfolio**
:   The inventory of applications with owner, capabilities served, cost, technical health, business fit, and lifecycle dates, used for keep, change, or retire decisions.

**TIME (Tolerate, Invest, Migrate, Eliminate)**
:   A rationalization model attributed to Gartner that places each application by functional and technical fit.

**Transition architecture**
:   An intermediate state between current and target architecture that the organization actually runs for a period.

**System of record**
:   The one application whose copy of a data entity is authoritative.

**Reference architecture**
:   A reusable solution template for a recurring problem, with components and decisions already made.

**Framework tailoring**
:   Choosing in writing which parts of a framework to use, renaming them locally, and dropping the rest with reasons.

**Framework theatre**
:   Producing a framework's artifacts and ceremonies without them changing any decision.

**7 Rs**
:   The seven migration strategies (rehost, replatform, refactor or re-architect, repurchase, retain, retire, relocate) chosen per application in a portfolio.

**Migration wave**
:   A batch of applications whose changes go live in the same planned window, grouped by dependency and risk.

**Move group**
:   The smallest set of components that must change together because splitting them across environments breaks or slows them.

**Cutover**
:   The controlled switch of traffic, writes, and ownership from an old system to its replacement.

**Parallel run**
:   Running old and new systems on the same inputs and comparing outputs before trusting the new one.

**Change data capture (CDC)**
:   Reading a database's change log to replicate inserts, updates, and deletes continuously to another store.

**Cloud adoption framework (CAF)**
:   Provider guidance on the organizational capabilities, decisions, and sequence needed to adopt its cloud.

**Cloud operating model**
:   Who decides, builds, runs, secures, and pays for cloud resources, and how those roles interact.

**Workload**
:   A set of components (code, configuration, cloud resources) that together deliver a business outcome; the unit an architecture review covers.

**Pillar (Well-Architected)**
:   One quality area, such as reliability or cost, under which a Well-Architected framework groups its principles and review questions.

**Lens (AWS Well-Architected)**
:   An extra set of questions and best practices for a technology, industry, or organization-specific context.

**High risk issue / medium risk issue (HRI / MRI)**
:   AWS's labels for a missing best practice that could cause significant, or lesser, business impact.

**Improvement plan**
:   The prioritised list of actions, with owners and targets, that removes risks found in a review.

**Milestone (review)**
:   A saved snapshot of a workload's review answers, used to show progress between reviews.

**Hybrid cloud**
:   On-premises or private infrastructure and at least one public cloud run as one estate with shared identity, network, data flows, and operations.

**Multi-cloud**
:   Using two or more public cloud providers, split by workload or running one workload on several.

**Cloud bursting**
:   Sending excess load from on premises (or one cloud) to a cloud when demand peaks.

**Data gravity**
:   The tendency of large data sets to keep applications near them because moving data costs time and money.

**Egress (data transfer)**
:   Data leaving a provider's network, usually metered per gigabyte.

**Exit plan**
:   A documented, periodically tested procedure and estimate for leaving a provider.

**Sovereign cloud**
:   A cloud offering designed so operations, access, and legal control stay within one jurisdiction.

**Rollback point**
:   The last moment at which returning to the old system is only a re-point, with no new writes to copy back.

**Logical replication**
:   Replicating row changes per table from a publisher to a subscriber, rather than copying physical storage blocks.

**Replication slot**
:   A server-side marker that keeps write-ahead log until a replica confirms receipt, so changes are not lost while it lags.

**Hypercare**
:   A fixed period of heightened monitoring and support right after go-live, during which rollback stays possible.

## Databases and storage

**Sort key**
:   A second key that orders items within one partition key and supports range and prefix queries.

**Item collection**
:   All items sharing one partition key value, readable together in one query.

**Access pattern**
:   A named question the application asks, with its inputs, ordering, rate, and latency target.

**Single-table design**
:   Storing several entity types in one table, keyed so items read together share a partition key.

**Global secondary index**
:   An index with its own partition key, stored apart from the base table and updated asynchronously.

**Local secondary index**
:   An index that keeps the base table's partition key but orders items by a different sort key.

**Write sharding (key salting)**
:   Adding a suffix to a hot partition key so its writes spread over several partitions, at the cost of read fan-out.

**Adaptive capacity**
:   A managed-service behaviour that shifts throughput toward, or splits, partitions that run hot.

**Declarative partitioning**
:   Declaring a table as partitioned in the schema so the engine routes rows to child tables by key and can prune them.

**Partition pruning**
:   The planner skipping partitions whose bounds cannot match a query's predicate.

**Federation (database)**
:   Splitting data into separate databases by function or domain, each owned by one service.

**Distributed SQL**
:   A SQL database that partitions and replicates data across nodes while keeping transactional guarantees across them.

**Logical decoding**
:   Converting write-ahead log records into row-level change events for consumers.

**Connection pooler**
:   A proxy that shares a small pool of server connections among many client connections.

**Write-ahead log (WAL)**
:   The ordered change log written before data pages, used for crash recovery, replication, and PITR.

**Hot/warm/cold data**
:   Data classified by how often it is read, which decides its storage tier and lifecycle.

**Query plan**
:   The access path and steps the engine has chosen for a query, as shown by EXPLAIN.

**Covering index**
:   An index containing every column a query needs, so the table is never visited.

**Composite index**
:   An index on several columns, sorted by the first column and then by each next one.

**Expression index**
:   An index on a computed expression, serving predicates written with that same expression.

**Block storage**
:   Raw volumes addressed by block offset that one host formats with its own filesystem.

**Object storage**
:   A flat namespace of whole, immutable objects read and written by key over HTTP.

**File storage (NAS)**
:   A shared directory tree served over NFS or SMB to many clients.

**Erasure coding**
:   Storing data as k fragments plus m parity fragments so that any k can rebuild it.

**Crash-consistent vs application-consistent snapshot**
:   A disk image as if power was cut, versus an image taken after the application flushed and marked a consistent point.

**Lifecycle policy**
:   Rules on a bucket that move objects to cheaper tiers and delete them by age or condition.

**Content-addressable storage**
:   Storing data under the hash of its bytes, so identical content has one address.

## Data engineering and analytics

**Data lineage**
:   The recorded path of data from its sources through each transformation to its consumers.

**Data steward**
:   The role that maintains a data set's definitions, quality rules, and catalog entry day to day.

**Data profiling**
:   Computing statistics on actual data (null rates, distinct values, ranges) to discover its real shape.

**Data quality dimension**
:   A measurable aspect of fitness for use, such as completeness, validity, or timeliness.

**OLTP (online transaction processing)**
:   A workload of many short transactions that read or write a few rows by key with strict correctness.

**OLAP (online analytical processing)**
:   A workload of large queries that scan many rows, read few columns, and aggregate them.

**Fact table**
:   A table of measurements of a business process, one row per event or state at the declared grain.

**Dimension table**
:   A table of descriptive attributes used to filter and group facts.

**Grain**
:   The exact business meaning of one row in a fact table.

**Star schema**
:   A fact table joined directly to denormalized dimension tables.

**Slowly changing dimension**
:   A technique (types 1, 2, 3, and hybrids) for handling changes to dimension attributes over time.

**Semantic layer**
:   A governed layer that defines business metrics and joins once for all BI tools.

**ETL / ELT**
:   ETL transforms data in a separate engine before loading; ELT loads raw data first and transforms it inside the destination.

**DAG (pipeline)**
:   A directed acyclic graph of tasks with dependency edges and no cycles, the shape an orchestrator runs.

**Backfill**
:   Running a pipeline for past periods to fill a gap or apply corrected logic to history.

**Idempotent task**
:   A pipeline task whose rerun for the same period gives the same output and no duplicates.

**Schema registry**
:   A service that stores versioned schemas per subject and checks each new version against a compatibility mode.

**Data contract**
:   An agreement between a producing team and consumers about a dataset's schema, meaning, quality, and how changes are announced.

**Write-audit-publish**
:   Writing new data where readers cannot see it, checking it, and making it visible only if checks pass.

**Late-arriving data**
:   Records whose event time falls in a period that has already been processed.

**Shuffle (data processing)**
:   Redistributing records across workers by key between stages (not shuffle sharding).

**Data skew**
:   Uneven spread of records over keys or partitions so one task does far more work than the rest.

**Salting**
:   Adding a suffix to a hot key so its records spread over several tasks, then merging partial results.

**Time travel**
:   Querying a table as of an earlier snapshot, version, or timestamp.

**Watermark**
:   A stream engine's running estimate that no more events older than time T will arrive, used to decide when a window can be finalized.

**Event time vs processing time**
:   When something happened at the source versus when the engine processes it.

**Data warehouse**
:   A database designed for analytical queries over integrated, historical, structured data, with its schema defined before loading.

**Data lake**
:   Low-cost object storage holding raw data in its original formats, given structure only when read.

**Lakehouse**
:   A data lake whose files are managed by an open table format, so warehouse-style SQL and machine learning share one transactional copy.

**Data mart**
:   A subset of analytical data shaped for one business area, fed from an EDW (dependent) or straight from sources (independent).

**Operational data store (ODS)**
:   An integrated, frequently updated, current-state copy of data from several operational systems, used for operational reporting.

**Data mesh**
:   An approach in which business domains own and publish analytical data as products on a self-serve platform under federated governance.

**Data product**
:   A data set published by its owning domain with a named owner, documented schema and meaning, quality and freshness objectives, and access rules.

**Medallion architecture**
:   A lake or lakehouse layering convention of Bronze (raw), Silver (cleaned, conformed), and Gold (business aggregates), with a contract at each boundary.

**Open table format**
:   A metadata specification over immutable data files that records each table version as a snapshot, giving atomic commits, schema evolution, and time travel.

**Data catalog**
:   A searchable register of datasets with owners, meanings, classifications, lineage, and the metadata pointers engines use to find and commit tables.

**Compaction**
:   Rewriting many small data files of a table into fewer large ones to cut metadata, request, and query-planning overhead.

**Snapshot expiry**
:   Removing old table versions so files only they reference can be deleted; retention and erasure are not physically complete until it runs.

**Schema drift**
:   An unannounced change in incoming data structure (renamed field, changed type) that breaks or silently corrupts downstream processing.

**Card chargeback (dispute)**
:   A cardholder's bank reversing a card payment on the merchant after a dispute (not the FinOps cost-allocation sense of chargeback).

**Feature store (online / offline)**
:   A system that serves the latest feature values per key at low latency (online) and keeps full feature history for training (offline) from shared definitions.

**Training/serving skew**
:   A model receiving different feature values in production than it was trained on, because of different code, data, or timing.

**Point-in-time join**
:   A join that attaches to each training example the feature values as they were at that example's timestamp, never later ones.

**Label maturity**
:   The age after which a decision's outcome label is treated as final for training.

## Event-driven systems and streaming

**Event time**
:   The time an event actually happened at its source, as opposed to when the pipeline received or processed it.

**Domain event**
:   An event belonging to one bounded context's internal model that may change whenever that model changes.

**Integration event**
:   An event published across team or service boundaries as a stable, versioned contract.

**Event contract**
:   The envelope, payload schema, meaning, and compatibility promises of an event type.

**CloudEvents**
:   A CNCF specification for common event metadata (id, source, type, specversion, and optional attributes) across systems.

**AsyncAPI**
:   A specification for describing event-driven APIs as channels, operations (send/receive), and messages.

**Dual write**
:   Updating a database and a broker as two separate operations, so one can succeed without the other.

**Offset**
:   The fixed position number a record receives when appended to a partition; consumers use it to remember where they stopped.

**Consumer lag**
:   How far a consumer group is behind the newest record in a partition, measured in records or, more usefully, in time.

**In-sync replica (ISR)**
:   A partition copy that is alive and caught up with the leader within a configured bound, so it can take over without losing acknowledged records.

**Hopping / sliding / session window**
:   Overlapping fixed-size windows / windows aligned to record timestamps / per-key windows that close after a gap of inactivity.

**Consumer group**
:   Consumer instances sharing one subscription to a topic, each partition read by one member at a time.

**Kafka-compatible**
:   A service that accepts the Kafka wire protocol, so Kafka clients connect by configuration change alone.

**Server-side filtering**
:   The broker evaluates a subscription's rule and delivers only matching messages.

**Replay**
:   Re-delivering already-consumed messages from retained data or an archive.

**Replica identity**
:   The columns PostgreSQL writes as the old-row key in update and delete events so a subscriber can find the affected row.

**Tombstone**
:   A record with a key and a null value that marks the key deleted, so log compaction can drop the key's earlier records.

**Log compaction**
:   A retention mode that keeps at least the newest record for each key instead of deleting records by age.

**Incremental (chunked) snapshot**
:   Copying existing rows in key-ordered chunks while change streaming continues, so no long transaction holds the source open.

**Heartbeat table**
:   A small table a CDC connector writes to regularly so the replication slot keeps advancing when captured tables are quiet.

**Allowed lateness**
:   How long a window's state is kept after the watermark passes, so late events can still update its result.

**Tumbling window**
:   A fixed-size event-time window that does not overlap the next one, such as each whole minute.

**Real-time OLAP store**
:   A column-oriented database that ingests continuously and answers aggregation queries over fresh data in under a second.

**HyperLogLog**
:   A small, mergeable sketch that estimates how many distinct items a set contains within a known error.

**Two-phase (local) aggregation**
:   Combining counts per key locally before sending them to the keyed operator, so one hot key cannot overload a single task.

**Request coalescing**
:   Merging identical concurrent requests into one backend query whose result is shared.

## AI and machine learning

**Machine learning**
:   Building software whose behaviour comes from fitting a model to examples instead of hand-written rules.

**Model (ML)**
:   A function with adjustable parameters that maps inputs to a prediction.

**Feature (ML)**
:   One input value given to a model.

**Label**
:   The known correct answer recorded for a training example.

**Inference**
:   Running a trained model on new inputs to get predictions.

**Supervised learning**
:   Learning from examples that each come with a correct answer.

**Foundation model**
:   A large model trained broadly, usually with self-supervision, then adapted to many tasks.

**Knowledge graph**
:   Facts stored as entities linked by named relations, which software can query and reason over.

**Dot product**
:   Multiplying two equal-length vectors element by element and adding the results.

**Cosine similarity**
:   How closely two vectors point the same way, ignoring their lengths.

**Euclidean distance**
:   The straight-line distance between two points.

**Standard deviation**
:   The square root of the average squared distance from the mean, in the data's own units.

**Learning rate**
:   The size of each gradient descent step.

**Loss function**
:   A formula scoring how wrong predictions are, which training minimizes.

**Mean absolute error (MAE)**
:   The average of the absolute prediction errors.

**Target leakage**
:   A feature that carries information not available when the prediction is made, usually because it was recorded after the outcome.

**Overfitting / underfitting**
:   A model that learns noise in its training data and does worse on new data / one too simple to capture the real pattern.

**Bias-variance trade-off**
:   Expected error splits into bias, variance, and irreducible noise, so more flexible models lower bias but raise variance.

**Cross-validation**
:   Repeating training and validation over several splits and averaging the scores, with forward-chaining folds when data is ordered in time.

**Precision / recall**
:   Of the cases a model flags, the share truly positive / of the truly positive cases, the share the model flags.

**PR-AUC**
:   The area under the precision-recall curve, more informative than ROC-AUC when positives are rare.

**Calibration**
:   How closely a model's predicted probabilities match the frequencies actually observed.

**Neural network**
:   A function made of layers of neurons, each taking a weighted sum of its inputs plus a bias and passing it through a non-linear activation, with weights learned from examples.

**Activation function**
:   The non-linear function applied after a neuron's weighted sum (such as sigmoid, tanh, or ReLU), which lets stacked layers model curved relationships.

**Backpropagation**
:   Computing how much each parameter contributed to the loss by applying the chain rule backwards from the output.

**Gradient descent**
:   Repeatedly moving every parameter a small step against its gradient so the loss decreases.

**Embedding**
:   A learned vector standing for a discrete item such as a word piece or a product, arranged so similar items get nearby vectors.

**Attention (self-attention)**
:   A layer in which each position's output is a softmax-weighted average of value vectors, with weights from query-key similarity.

**Transformer**
:   A neural network architecture built from stacked self-attention and feed-forward blocks with residual connections and layer normalization.

**Mixture of Experts**
:   A layer with several expert sub-networks and a router that sends each input to only a few of them, so capacity grows faster than computation per input.

**Model registry**
:   A versioned store of trained models with lineage, evaluation results, approvals, and aliases marking the version in use.

**Data drift**
:   A change in the distribution of a model's inputs compared with its training data.

**Concept drift**
:   A change in how inputs relate to the outcome, so the same inputs now lead to different results.

**Continuous training**
:   Retraining automatically through a pipeline, on a schedule or trigger, instead of by hand.

**Champion / challenger**
:   The model currently serving production / a candidate compared with it on the same data.

**Model card**
:   A short document stating a model's intended use, data, performance by relevant groups, and limitations.

**Population stability index (PSI)**
:   A number summarizing how far a binned distribution has moved from a reference distribution.

**Data parallelism**
:   Every worker holds the full model and processes a different slice of each batch, with gradients averaged every step.

**Model parallelism**
:   Splitting one model across devices by layers or within layers.

**Parameter server**
:   Central servers hold the parameters; workers push gradients and pull updated parameters.

**All-reduce**
:   Every worker contributes a value and every worker receives the combined result, with no central hub.

**Gang scheduling**
:   Starting all pods of a multi-worker job together or none of them.

**Model server / endpoint**
:   A process that loads model artifacts and answers prediction requests / the authenticated address and API in front of it.

**Model extraction**
:   Approximating a model by querying its prediction API and learning from the answers.

**Collaborative filtering**
:   Recommending from many users' behaviour patterns rather than item content.

**Candidate generation**
:   A cheap first stage that narrows a catalogue to a few hundred items to rank.

**Precision@k / recall@k**
:   The share of the top k that is relevant / the share of all relevant items that appear in the top k.

**Popularity bias**
:   A recommender's tendency to over-recommend already popular items.

**Feedback loop (recommender)**
:   Recommendations shape the behaviour later used to train them.

**A/B test**
:   Randomly splitting users between variants to measure a change's effect.

**Exploration slot**
:   A list position reserved for items with little data, so they can earn exposure.

## Generative AI and RAG

**Chunk**
:   A short passage cut from a source document; the unit that is embedded, retrieved, and cited.

**Hybrid search**
:   Running a keyword search and a vector search for the same query and merging their ranked results.

**Reciprocal rank fusion (RRF)**
:   Merging ranked lists by scoring each item from its rank position in each list, without comparing raw scores.

**Reranker (cross-encoder)**
:   A model that reads the query and one candidate passage together and scores their relevance, used to reorder a short list.

**Pre-filtering (permission-aware retrieval)**
:   Applying the user's access filter inside the search so only permitted chunks can rank, rather than removing results afterwards.

**ACL drift**
:   A mismatch between a document's permissions in its source system and the copy stored in a search index.

**Indirect prompt injection**
:   Instructions planted in content a model later retrieves (such as a wiki page) that try to change its behaviour.

**Model gateway**
:   An internal service every model call passes through, handling authentication, routing, quotas, token caps, logging, and failover.

**Chunk overlap / stride**
:   Tokens repeated between consecutive chunks / the distance between the starts of consecutive chunks.

**Recursive (structure-aware) chunking**
:   Splitting at the largest structural boundary first (section, paragraph, sentence) until every piece fits the size limit.

**Semantic chunking**
:   Placing chunk boundaries where embedding similarity between neighbouring sentences drops.

**Parent-child (small-to-big) retrieval**
:   Matching on small child chunks but giving the model the larger parent section they belong to.

**OCR (optical character recognition)**
:   Producing machine-readable text from an image of a page.

**Incremental indexing**
:   Re-processing only documents and chunks whose content changed since the last ingestion run.

**Access label**
:   Document metadata, copied from the source system's permissions into every chunk, naming who may retrieve it.

**Approximate nearest neighbour (ANN)**
:   Vector search that scores only part of the collection to save time, accepting it may miss some true nearest neighbours.

**Exact (flat) search**
:   Scoring a query against every stored vector, always returning the true top-k at a cost that grows linearly with the collection.

**HNSW**
:   A layered proximity graph searched greedily from a sparse top layer down to a bottom layer holding every vector.

**IVF (inverted file index)**
:   Vectors grouped by nearest k-means centroid so a query scans only the few closest groups.

**Product quantization (PQ)**
:   Compressing a vector by splitting it into sub-vectors and storing each as the index of its nearest entry in a small codebook.

**Recall@k (ANN)**
:   The share of the exact top-k results that an approximate index also returns.

**Dense / sparse vector**
:   A vector with nearly every value non-zero, as from neural embeddings / one with mostly zeros and one position per vocabulary term.

**Embedding inversion**
:   Reconstructing some or all of the original text from its embedding vector.

**Token (LLM)**
:   The unit an LLM reads and writes, such as a word, part of a word, or a byte sequence, identified by an integer id (not the data-security sense of tokenization).

**Context window**
:   The maximum number of tokens, input plus generated output, that a model can attend to in one request.

**Logits**
:   The raw scores a model gives every vocabulary token before softmax turns them into probabilities.

**Temperature**
:   A divisor applied to logits before softmax; below 1 it sharpens the distribution, above 1 it flattens it.

**Top-p (nucleus) sampling**
:   Sampling only from the smallest set of tokens whose probabilities add up to p.

**Supervised fine-tuning (SFT)**
:   Further training on example prompts paired with good responses.

**Direct Preference Optimization (DPO)**
:   Preference tuning directly from pairs of better and worse responses, without a separate reward model or reinforcement-learning loop.

**Hallucination**
:   Fluent model output that is not supported by the input or by fact.

**Cascade (LLM)**
:   Calling a cheaper model first and escalating to a stronger one only when its answer fails checks.

**Fallback (model)**
:   Sending a request to an alternative deployment when the first choice errors or times out.

**Version pinning (model)**
:   Calling an exact model version instead of an alias the provider can move.

**Open-weight model**
:   A model whose trained weights are published to download and run under a licence, not necessarily open source.

**Reserved (provisioned) capacity**
:   Dedicated model throughput on a managed platform, paid for over time whether used or not.

**Context engineering**
:   Choosing, ordering, compressing, and budgeting the information a model sees on each request.

**Prompt engineering**
:   Designing the instructions, examples, and output format a model is given.

**Few-shot prompting**
:   Putting a few worked input-output examples in the prompt to show the task.

**Chain-of-thought prompting**
:   Asking a model to write out intermediate reasoning steps before its answer.

**Structured output**
:   Model output constrained to a declared format, such as a JSON Schema.

**Prompt injection**
:   Text that tries to override an application's instructions, typed by a user or hidden in retrieved content.

**Prompt caching**
:   Reusing the processing of an identical prompt prefix from a recent request to cut latency and cost.

**Vector index**
:   A data structure that finds the vectors nearest to a query vector, usually approximately.

**Grounding**
:   Basing a model's answer on supplied sources rather than on what it memorized.

**BM25**
:   A lexical ranking function that sums each query term's rarity weight times a term-frequency factor that saturates and is normalized for document length.

**Inverted index**
:   A map from each term to the documents containing it, so a search reads only documents sharing a term with the query.

**Bi-encoder**
:   A model that embeds query and document separately, so document vectors can be computed ahead of time and compared quickly.

**Mean reciprocal rank (MRR)**
:   The average over queries of one divided by the rank of the first relevant result.

**nDCG**
:   Graded relevance summed with a logarithmic discount by rank, divided by the best possible value for that query.

**GraphRAG**
:   Answering corpus-wide questions by having an LLM build an entity graph, group entities into communities, and pre-write a summary of each.

**Query decomposition**
:   Splitting a question into sub-questions retrieved and answered separately, then combined.

**Text-to-SQL**
:   A model translating a natural-language question into a SQL query run against a database.

**Row-level security (RLS)**
:   A database feature that filters which rows a role may read or change, enforced on every query.

**Token exchange**
:   Swapping one OAuth token for another with a different audience or scope (RFC 8693) so a downstream service acts for the user.

**Index alias (blue-green index)**
:   A stable name pointing at one physical index, switched atomically to a newly built, checked index.

**Citation (RAG)**
:   An id in an answer pointing to the chunk that supports a statement.

**TF-IDF**
:   Term weighting that scores words by how often they appear in a passage and how rare they are across the corpus.

**Ethical wall**
:   A barrier set by a firm that stops named people from reaching named matters.

**Entitlement version**
:   A number stamped on a user's computed readable scope that increases on every change.

**Retention hold**
:   A flag that stops deletion of a matter's records while it applies.

**Canary document**
:   A planted document with a unique phrase whose appearance proves a leak.

**Groundedness**
:   The degree to which each statement in an answer is supported by its cited source.

## Agentic AI, MCP, and A2A

**Agent (AI)**
:   A system in which a model chooses the next action toward a goal in a loop, through tools, within limits enforced by code.

**Deterministic workflow**
:   Control flow fixed in code; model calls may be steps, but code decides what runs next.

**Reason-act-observe loop**
:   The agent cycle: decide the next step, run it as a tool call, read the result back into context, and repeat.

**Trajectory**
:   The full sequence of model calls, tool calls, and observations for one agent task.

**Stopping condition**
:   A rule that ends an agent loop, such as reaching the goal, hitting a limit, detecting a loop, or needing a human.

**Autonomy level**
:   How much an agent may do without a human decision inside its loop, usually set per tool.

**Bounded autonomy**
:   A design where agents decide only the content of their own step, while code and people decide order, limits, stopping, and release.

**Excessive agency**
:   OWASP's term for harm caused when an LLM system has more functionality, permission, or autonomy than its task needs.

**Tool calling**
:   A model replies with a structured request to run a named tool with arguments; the application decides whether to run it and returns the result.

**Tool registry**
:   The allowlist of tools an agent may call, with each tool's schema, owner, version, risk class, and required scopes.

**Tool gateway**
:   The policy enforcement point every agent tool call passes through: it validates arguments, authorizes the call as the end user, checks approvals, and records the outcome.

**Risk class (action)**
:   A label such as read, write, or irreversible that decides an action's approval, retry, and compensation rules.

**Confused deputy**
:   A component with broad authority that is tricked into using it for a caller who should not have it.

**Sandbox (code execution)**
:   An isolated, short-lived environment with restricted filesystem, network, and resources for running untrusted or model-written code.

**Agent runtime**
:   The service that runs an agent's loop: calling the model, executing tools through a gateway, keeping state, enforcing limits, and emitting traces.

**Loop detection**
:   A check outside the model that stops an agent repeating the same call or making no progress, backed by hard limits on calls, tokens, and time.

**Budget envelope**
:   The model calls, tokens, time, and other resources a workflow grants one agent activity before it starts.

**ReAct**
:   A loop in which each model call reasons about the current state, picks an action, and sees its result before the next call.

**Plan-and-execute**
:   A pattern where a planner call writes a step list, executors carry it out, and a re-planner revises it when results contradict it.

**Reflection (agent)**
:   An agent critiques its own output or failed attempt and uses the critique in its next attempt.

**Supervisor-worker**
:   A coordinating agent splits a task into sub-tasks, hands each to a specialized worker with its own context, and merges the results.

**Generator-critic**
:   One role drafts and a second role evaluates the draft against criteria and returns feedback.

**Handoff (agent)**
:   Transfer of a task or conversation, with its context, from one agent or human to another.

**Handoff packet**
:   The structured context passed to a human agent at escalation: identity status, summary, transcript, tool results, and pending actions.

**Human-in-the-loop**
:   A design where a person must approve, reject, or correct a proposed action before it takes effect.

**Human-on-the-loop**
:   A design where a person monitors an agent and can step in after it acts.

**Approval record**
:   A stored proposal holding the exact action arguments, their hash, the required approvers, the decisions so far, and an expiry.

**Approval binding (argument binding)**
:   Tying a human approval to a hash of the exact tool name and arguments, with an expiry, so any change voids it.

**Hash chain**
:   A log in which each entry includes the previous entry's hash, so an edit, deletion, or reordering breaks verification from that point on.

**Log anchor**
:   A copy of a log's head hash kept where the log's writer cannot change it, exposing a full rewrite of the chain.

**Working memory (agent)**
:   The information in the context of the current model call.

**Episodic memory**
:   Stored records of an agent's past experiences, such as finished tasks and their outcomes.

**Semantic memory**
:   Stored facts about the world or about a person that an agent can retrieve later.

**Procedural memory**
:   Stored knowledge of how to act, such as prompts, policies, and reviewed procedure notes.

**Memory consolidation**
:   Merging, deduplicating, and generalizing stored memories into fewer, more useful records.

**Memory poisoning**
:   Planting false facts or instructions in an agent's memory so they influence later sessions.

**Durable execution**
:   Running workflow code so its progress survives crashes, by recording every step in an event history and replaying the code against it.

**Activity (workflow)**
:   A workflow step with side effects or nondeterminism, such as an API or LLM call, whose result is recorded and reused on replay.

**Durable timer**
:   A wait recorded in the workflow history that fires even if every worker restarted in the meantime.

**Delegation grant**
:   A stored, scoped, expiring permission that lets a workflow act on a task a human started, without keeping that human's credentials.

**Model Context Protocol (MCP)**
:   An open JSON-RPC protocol through which AI applications discover and call tools, read resources, and fetch prompt templates from servers.

**MCP host, client, and server**
:   The AI application; its connector to exactly one server; and the program that exposes tools, resources, and prompts.

**Streamable HTTP**
:   MCP's remote transport: each message is a POST to one endpoint, answered with JSON or a request-scoped event stream.

**MCP gateway**
:   A shared entry point in front of MCP servers that checks tokens, scopes, rate limits, and tool definitions, and records each call.

**Approved tool manifest**
:   The reviewed, hashed set of tool names, descriptions, and schemas a server may serve; a gateway blocks any drift from it.

**Protected resource metadata**
:   A document an API publishes (RFC 9728) naming the authorization servers that issue its tokens and the scopes it supports.

**Resource indicator**
:   An OAuth request parameter (RFC 8707) naming the server a token is meant for, so the token is valid only there.

**Token passthrough**
:   The anti-pattern of a server forwarding a token it received to another API instead of obtaining one issued for that API.

**Agent2Agent protocol (A2A)**
:   An open protocol for one agent to discover another agent and delegate tasks to it without seeing its internals.

**Agent Card**
:   An A2A agent's published JSON description of its interfaces, skills, capabilities, and authentication requirements.

**Operation catalogue**
:   The closed list of parameterized runbooks an operations agent may propose, each with bounds, dry run, checks, and undo.

**Dry run**
:   Running a change through validation and planning with no side effects, to show what it would do.

**Plan hash**
:   A digest of an operation's exact parameters, targets, and computed plan, so an approval covers one specific change.

**Credential broker**
:   A service that issues short-lived, narrowly scoped credentials only after checking a valid approval.

**Semantic conventions (OpenTelemetry)**
:   OpenTelemetry's standard names and meanings for span, metric, and attribute data.

**JSON Lines**
:   A text format with one JSON value per line, convenient for append-only logs and traces.

## AI platforms, evaluation, and safety

**GPU (accelerator)**
:   A processor with thousands of simple cores that apply the same instruction to many values at once, with its own high-bandwidth memory.

**High-bandwidth memory (HBM)**
:   A GPU's main memory, holding the weights and KV cache read on every step; much slower to reach than on-chip memory.

**Tensor parallelism**
:   Splitting each layer's weight matrices across GPUs, which exchange partial results inside every layer.

**Pipeline parallelism**
:   Placing consecutive groups of layers on different GPUs and streaming micro-batches through them.

**Sharded data parallelism (ZeRO, FSDP)**
:   Data parallelism in which optimizer state, gradients, and optionally weights are partitioned across workers instead of copied to each.

**GPU partitioning and time-slicing**
:   Splitting one GPU into isolated hardware instances, versus interleaving several workloads on one GPU with no memory or fault isolation.

**Device plugin (Kubernetes)**
:   A vendor component that advertises hardware to the kubelet as a whole-number extended resource that Pods request.

**Dynamic Resource Allocation (DRA)**
:   The Kubernetes API in which Pods claim devices by attributes through ResourceClaims, matched against DeviceClasses and driver-published ResourceSlices.

**Prefill and decode**
:   The two phases of generation: processing the whole prompt in one parallel pass, then producing one output token per step.

**KV cache**
:   Stored attention keys and values for tokens already processed, reused for each new token instead of being recomputed.

**Paged KV cache**
:   A KV cache split into fixed-size blocks allocated on demand through a per-sequence block table, so memory is not reserved for the longest possible sequence.

**Continuous batching**
:   Scheduling at every decode step, so requests join and leave a running batch without waiting for the whole batch to finish.

**Time to first token (TTFT)**
:   The time from sending a request to receiving its first output token, covering queueing and prefill.

**Inter-token latency (ITL)**
:   The gap between consecutive output tokens of one streamed response.

**Quantization (inference)**
:   Storing weights, activations, or the KV cache in fewer bits to save memory and bandwidth, at some cost in accuracy.

**Speculative decoding**
:   A cheap draft proposes several tokens and the large model verifies them in one pass, without changing the output distribution.

**Inference engine**
:   The component that runs a model on accelerators with serving-grade scheduling: batching, KV-cache management, and optimized kernels.

**Inference gateway (endpoint picker)**
:   A proxy that picks a model-server endpoint from metrics the servers report, such as queue length or prefix-cache contents.

**Scale to zero**
:   Letting a deployment drop to no replicas when idle, at the cost of a cold start on the next request.

**LLMOps**
:   The practice of versioning, testing, releasing, and monitoring prompts, model pins, retrieval settings, and guardrails for applications built on large language models.

**GenAIOps**
:   LLMOps widened to cover agents, tools, multimodal pipelines, and the policies around them.

**Release bundle (AI)**
:   The versioned set of everything that decides an AI feature's behaviour (model pin, prompt versions, retrieval configuration, tool manifest, guardrail policy), released and rolled back as one unit.

**Prompt registry**
:   A store of prompt templates with immutable versions and movable aliases that applications resolve at run time.

**Agent registry**
:   A catalogue of deployed agents recording owner, version, tool grants, limits, and approval status.

**Model route**
:   One provider, model version, processing region, and prompt variant that a gateway can send a use case's request to.

**Semantic cache**
:   A cache that returns a stored answer when a new request's embedding is close enough to an earlier one, rather than identical.

**Token reservation**
:   Holding a call's maximum possible cost against a budget before the call, then settling it to the provider-reported usage afterwards.

**Quota ledger**
:   A record of how much of each provider quota has been promised to teams as limits.

**Golden set**
:   A curated, versioned set of realistic evaluation cases with expected outcomes or sources, used to compare system versions offline.

**LLM-as-a-judge**
:   Using a language model with a written rubric to grade another model's output.

**Judge calibration**
:   Measuring a judge model's agreement with human labels and adjusting the rubric or judge until it is fit for its purpose.

**Evaluation gate (release gate)**
:   A pipeline step that blocks a release unless it meets rules, agreed before the run, on a versioned evaluation set.

**Must-pass case**
:   An evaluation case, usually safety-related, whose single failure blocks a release regardless of aggregate scores.

**Data contamination (evaluation)**
:   Evaluation cases, or near copies, that leaked into training data or prompts, so scores overstate quality.

**Paired bootstrap**
:   Resampling the same cases with replacement for both versions to estimate the uncertainty of their score difference.

**Perplexity**
:   The exponential of the average negative log-probability a model assigns to each token of a text; lower means the text was less surprising to the model.

**pass^k**
:   The probability that all k independent attempts at the same agent task succeed; a measure of consistency rather than best-case ability.

**Content capture**
:   Recording prompts, responses, tool arguments, and tool results in telemetry, usually off by default and stored separately with masking.

**Context utilization**
:   A call's input tokens as a share of the context budget the application allows for that call.

**Jailbreak**
:   Prompt injection whose goal is to make a model ignore its safety behaviour.

**Spotlighting**
:   Marking untrusted input with delimiters, interleaved markers, or an encoding so the model can tell where it came from.

**Hidden context exposure**
:   Extraction of context the user does not see, such as the system prompt, tool schemas, or guardrail rules.

**RAG poisoning**
:   Planting or altering documents in an indexed corpus so that retrieval steers answers.

**Membership inference**
:   Deciding from a model's outputs whether a particular record was in its training data.

**Model inversion**
:   Reconstructing training inputs, or their sensitive attributes, from a model's outputs or stored embeddings.

**AI bill of materials (AI-BOM)**
:   An inventory of the models, datasets, adapters, and tools a system uses, with source, version, hash, and licence.

**Kill switch (AI)**
:   A central control that immediately stops AI traffic for a chosen use case, model, tool, or tenant.

**Risk tier (AI use case)**
:   A category assigned to an AI use case that decides which reviews, evidence, and runtime controls it needs.

**AI RMF**
:   NIST's voluntary framework of outcomes for managing AI risk, organized into the functions Govern, Map, Measure, and Manage.

**Profile (AI RMF)**
:   A tailoring of the AI RMF's outcomes to a use case, sector, technology, or point in time.

**TEVV**
:   Test, evaluation, verification, and validation of AI systems.

**Confabulation**
:   NIST's term for confidently stated false content produced by a generative AI system.

**Residual risk**
:   The risk left after controls are applied, compared against the organization's tolerance.

**Reasoning model**
:   A model trained to generate intermediate reasoning before answering, usually spending more output tokens and time per answer.

**Test-time compute**
:   Compute spent at inference to improve an answer, for example by longer reasoning or several sampled attempts.

**Small language model (SLM)**
:   A cheaper, faster model aimed at narrow tasks, often run alongside a larger model behind a router.

**Knowledge distillation**
:   Training a small student model to imitate the outputs of a larger teacher model.

**Catastrophic forgetting**
:   Loss of earlier abilities after a model is trained further on new data.

**Multimodal embedding model**
:   A model that maps images and text into one vector space so either can retrieve the other.

**Layout-aware parsing**
:   Document parsing that detects page blocks, their positions, and reading order, not just the text.

**Region citation**
:   A citation to a bounding box on a specific page and revision of a document.

## Industry architectures and case studies

**Absence timer**
:   A rule that fires when an expected event has not arrived by a deadline.

**Adaptive bitrate (ABR)**
:   A player choosing, segment by segment, which encoded version of a stream to fetch, based on measured throughput and buffer level.

**Adaptive concurrency limit**
:   A cap on in-flight requests to a backend that adjusts to observed latency and sheds excess load before the backend saturates.

**Admission rate**
:   How fast a waiting room admits customers, set by the tightest downstream limit plus a safety margin.

**Admission token**
:   A signed, short-lived, single-use credential that lets a queued customer into a scarce-capacity flow.

**Advance ship notice (ASN)**
:   A message from a sender describing goods on their way, sent before they arrive.

**API product and plan**
:   A product is a published bundle of API operations with docs and terms; a plan is the rate, burst, quota, price, and support level under which a client uses it.

**Authoritative server**
:   A game server whose state is the truth; clients send inputs and display predictions that the server corrects.

**Authorization hold**
:   A reservation that reduces available balance without moving money, later released or replaced by a posting.

**Available balance**
:   What a customer may spend now: the ledger balance minus holds, plus any agreed overdraft.

**Available to promise (ATP)**
:   The quantity that can be committed to new orders by a given date, after existing commitments and buffers, including timed receipts.

**Available to sell (ATS)**
:   On-hand stock minus reservations, allocations, and safety stock.

**Bitemporal data**
:   Data that records both when a fact was true in the world and when the system recorded it.

**Bitrate ladder**
:   The set of renditions of one title at different resolutions, bitrates, and codecs that a player can switch between.

**BPMN (Business Process Model and Notation)**
:   The OMG standard notation for process models that workflow engines can execute.

**Bridge model**
:   A tenancy model that silos some layers and pools others, for example shared compute with a database per tenant.

**Canonical status**
:   An organization's own small set of shipment states onto which every partner's status codes are mapped.

**CDS Hooks**
:   An HL7 specification for EHRs to call remote clinical decision support services at named workflow points and receive advisory cards.

**Change coupling**
:   How often two parts of a codebase change in the same commit, measured from version history; it reveals dependencies the code's structure hides.

**Clearing and settlement**
:   Exchanging and agreeing payment details between institutions, then actually transferring the funds.

**Client credentials grant**
:   An OAuth flow in which a client obtains a token for itself, with no user involved, by authenticating with its own credential.

**CMAF (Common Media Application Format)**
:   An MPEG segment format based on fragmented MP4 that both HLS and DASH manifests can reference, so one segment set serves both.

**Collapse identifier**
:   A key on a push notification that makes the device replace an earlier notification with the same key instead of showing both.

**Connection registry**
:   A short-lived mapping from each user to the gateway node holding their live connection, refreshed by heartbeats.

**Content decryption module (CDM)**
:   The trusted component in a device or browser that receives DRM licences and decrypts protected media.

**Context map**
:   A diagram of bounded contexts and the relationships and translations between them.

**Customer-managed key**
:   An encryption key the customer controls and can disable, used by the provider to protect that customer's data.

**Data diode (one-way gateway)**
:   A hardware-enforced link that lets data leave a protected network but physically prevents traffic from flowing back.

**Delivery receipt**
:   A report from a provider or client saying a message was delivered, failed, or opened.

**Denial of inventory**
:   Holding stock in carts or reservations without buying, so that real customers cannot get it.

**DICOM and DICOMweb**
:   The medical imaging standard for image objects and network services, and its RESTful web services.

**Digital twin**
:   A software model of a physical asset with explicitly defined state, kept current from its data and rebuildable from its events.

**Distributed order management (DOM)**
:   Choosing which warehouse, store, or seller fulfils each order line, possibly splitting the shipment.

**Double-entry bookkeeping**
:   Recording every financial event as postings whose debits equal their credits, so each entry, and the whole ledger, sums to zero.

**DPoP (Demonstrating Proof of Possession)**
:   An OAuth mechanism that binds an access token to a client-held key, proven on each request with a signed proof header, so the binding survives proxies that terminate TLS.

**Durable execution engine**
:   A runtime that persists each step, timer, and retry of workflow code so it resumes where it stopped after a crash.

**Dynamic client registration**
:   A standard endpoint (RFC 7591) through which a client registers itself with an authorization server, often presenting a signed software statement.

**Enabling team**
:   A small, usually temporary team that helps other teams learn a new capability and then steps away.

**Event storming**
:   A workshop in which domain experts and engineers place business events on a timeline to discover processes, rules, and bounded contexts.

**Expand-then-contract migration**
:   A schema change made in steps (add, migrate, remove) so that old and new code versions both work during a rollout.

**Fair queuing**
:   Scheduling shared work from per-tenant queues in turn, often weighted, so that no single tenant's backlog delays the others.

**Fan-out on write**
:   Pushing a new post into each follower's stored timeline when it is written, rather than assembling timelines when they are read.

**FAPI 2.0 Security Profile**
:   An OpenID Foundation profile of OAuth for high-value APIs that requires PAR, PKCE, strong client authentication, and sender-constrained tokens.

**FHIR (Fast Healthcare Interoperability Resources)**
:   HL7's standard of typed, linked health-data resources exchanged mainly over RESTful APIs.

**Flash sale (limited drop)**
:   A sale of a small, fixed quantity at an announced time, where demand far exceeds supply within minutes.

**Geofence**
:   A geographic boundary whose entry or exit by a tracked object creates an event.

**Golden record**
:   The best current version of one real-world entity, assembled from several source systems by match and survivorship rules.

**HL7 v2**
:   A family of pipe-delimited, event-triggered messaging standards from HL7 International, such as admission, order, and result messages exchanged between clinical systems.

**Hotspot (code)**
:   A file or class that changes far more often than the rest of a codebase, making it a likely first place to split or simplify.

**Industrial DMZ**
:   A network zone between OT and IT where every connection crossing the boundary terminates, so no traffic passes directly between them.

**Integration engine (healthcare)**
:   Middleware that receives, acknowledges, transforms, routes, and monitors clinical messages between hospital systems.

**Inverse Conway maneuver**
:   Deliberately changing team structure so that the desired architecture follows from how teams communicate.

**ISO 20022**
:   The international standard for financial messages, used by most modern payment schemes.

**Journal entry**
:   One immutable, balanced record of a financial event, made of two or more postings and corrected only by a reversing entry.

**Look-to-book ratio**
:   The number of searches per completed booking; high ratios push availability answers into caches.

**Lottery allocation**
:   Selling scarce stock by a random draw among entries collected over a window, instead of first come, first served.

**Master patient index (MPI)**
:   A service that links one person's records across systems by matching demographics, with human review for uncertain matches.

**Mezzanine file**
:   A high-quality master kept as the single source from which all delivery renditions are produced.

**Minor unit**
:   The smallest unit of a currency, such as a cent; amounts are stored as integers of it, with the number of digits taken from the currency.

**MQTT**
:   A lightweight publish-subscribe protocol over TCP, standardized by OASIS, that devices use to exchange messages with a broker by hierarchical topic.

**Noisy neighbor**
:   A tenant whose heavy use of shared resources degrades service for other tenants on the same infrastructure.

**OCSF (Open Cybersecurity Schema Framework)**
:   An open schema defining common event classes and attributes so security events from different products can be queried alike.

**Online charging**
:   A real-time decision on whether a telecom session may continue, based on the customer's balance or allowance.

**OPC UA**
:   An industrial standard for client-server and publish-subscribe data exchange with typed information models and built-in application security.

**Origin shield**
:   A regional mid-tier cache that CDN edges query on a miss, so the origin sees one request per region instead of one per edge.

**OSS and BSS**
:   Telecom operations support systems (inventory, provisioning, assurance) and business support systems (catalog, ordering, charging, billing).

**PACS (picture archiving and communication system)**
:   The system that stores and serves medical images to viewing workstations.

**Partial capture**
:   Collecting less than the authorized amount and releasing the remainder of the authorization.

**Peak readiness**
:   The forecasts, load tests, pre-scaling, change freezes, and runbooks that prepare a shop for its busiest days.

**Permission trimming**
:   Removing from search or retrieval results every item the requesting user may not open in its source system.

**Pivot transaction**
:   The saga step after which the workflow only moves forward and earlier steps are no longer compensated automatically.

**Platform team**
:   A team that provides self-service internal tools and infrastructure so stream-aligned teams can deliver without waiting on others.

**Pool model**
:   A tenancy model in which tenants share the same compute and storage, with tenant identity enforced in software and data.

**Posting**
:   One line of a journal entry, naming an account, a debit or credit, and an amount.

**Price quote**
:   A priced cart that records the versions of every price and promotion used and expires after a set time.

**Priority lane**
:   A separate queue and consumer pool for one class of message, so lower-priority traffic cannot delay higher-priority traffic.

**Product information management (PIM)**
:   The system of record where merchandisers maintain product content, attributes, categories, and media.

**Purdue model**
:   A layered reference model of industrial systems, from the physical process (level 0) up to business systems, used to plan network segmentation.

**Pushed Authorization Request (PAR)**
:   An OAuth step in which the client sends its authorization request directly to the authorization server and receives a short-lived reference to use in the browser redirect.

**QoS (MQTT)**
:   The delivery level set per MQTT message: 0 at most once, 1 at least once, 2 exactly once between one client and one broker.

**Quiet hours**
:   A recipient's local-time window in which non-urgent notifications are deferred or dropped.

**Reconnect storm**
:   A surge of clients reconnecting at once after a node, zone, or deployment drops their connections.

**Request collapsing**
:   A cache holding concurrent misses for the same object and sending a single request upstream.

**Reservation hold**
:   A temporary, expiring claim on a scarce unit, such as a seat, room, slot, or capacity, before the customer confirms it.

**Retained message**
:   The last message on an MQTT topic, which the broker keeps and sends to every new subscriber.

**Safety stock**
:   Inventory held back from promising to absorb variability in demand and supply.

**Scalping (automated)**
:   Buying scarce goods by unfair automated means, usually to resell them.

**Security data lake**
:   Low-cost, queryable object storage that holds all security logs as the system of record, while a SIEM keeps a fresh subset.

**Selective forwarding unit (SFU)**
:   A WebRTC server that receives each participant's stream and forwards it to others without decoding or mixing.

**Settlement file**
:   A payment provider's periodic report of captures, refunds, fees, and payouts, used to reconcile a merchant's records.

**Shadow comparison**
:   Sending a copy of real requests to a new implementation, discarding its responses, and comparing them with the old system's before switching over.

**Silo model**
:   A tenancy model in which a tenant gets dedicated resources while still using the provider's shared identity, onboarding, and operations.

**SKU (stock keeping unit)**
:   One sellable variant of a product, such as a size and colour, and the unit in which stock and price are kept.

**SMART App Launch**
:   An HL7 profile of OAuth 2.0 and OpenID Connect that lets apps obtain scoped access to FHIR servers.

**Stock reservation**
:   A time-limited, atomically created claim on units that is either converted into a sale or released when it expires.

**Store-and-forward**
:   Writing outbound messages to local storage during a link outage and sending them in order, at a capped rate, once the link returns.

**Stream-aligned team**
:   A team that owns one flow of business change, such as a product area or bounded context, from design to running it in production.

**Subledger**
:   A detailed record of one kind of transaction, such as orders or invoices, that posts totals to the general ledger.

**Sunset header**
:   An HTTP response field (RFC 8594) giving the date after which a resource is expected to stop responding.

**Survivorship rule**
:   The rule deciding which source's value of an attribute wins in a golden record, such as source priority or most recent change.

**Suspense account**
:   A ledger account that temporarily holds money whose correct destination is not yet known.

**System of engagement**
:   An application built for interactions that reads, combines, and proposes changes to records it does not own.

**Tamper-evident log**
:   A log whose batches are hash-chained and signed so that any later change or deletion can be detected.

**Tenant catalog**
:   The control-plane record of each tenant's tier, region, placement, status, and limits, used for routing and automation.

**Tenant context**
:   The verified tenant identity attached to a request, taken from its token and carried explicitly to every data access, message, and log line.

**Third-party provider (TPP)**
:   A licensed firm that, with the customer's consent, reads account data or initiates payments through a bank's regulated APIs.

**Three-way match**
:   The check that a purchase order, goods receipt, and supplier invoice agree within tolerance before payment.

**TMS (transport management system)**
:   The system that chooses carriers, tenders shipments, plans loads and routes, and audits freight invoices.

**Unknown outcome**
:   The state of a remote operation whose request was sent but whose result never arrived, so it may or may not have happened.

**Value date**
:   The date from which an entry counts for balances and interest, which can differ from when it was recorded.

**Vehicle routing problem (VRP)**
:   Choosing routes for a fleet to visit many stops under constraints such as capacity and time windows, usually solved with heuristics.

**WMS (warehouse management system)**
:   The system that owns stock by location inside a warehouse and directs receiving, put-away, picking, packing, and shipping.

**Zone and conduit (IEC 62443)**
:   A group of assets with shared security requirements, and the controlled channel through which zones communicate.

## Emerging architectures and design practice

**Absence alert**
:   An alert that fires when an expected file, feed, or log source has not arrived by a set time, because missing data raises no error.

**Analyzer (search)**
:   The chain of character filters, a tokenizer, and token filters that turns field text into index terms, applied identically at index and query time.

**ArchiMate**
:   The Open Group's modelling language for enterprise architecture, at version 4 since April 2026.

**Attack surface management**
:   Continuous discovery of reachable assets, each with an assigned owner.

**Batching**
:   Grouping many small operations into one call, statement, or transaction to spread a fixed per-operation cost.

**Bidirectional Forwarding Detection (BFD)**
:   A lightweight protocol that detects a failed link between routers in well under a second, so routing fails over quickly.

**C4-PlantUML**
:   A PlantUML macro library for C4 diagrams with element-specific shapes and generated legends.

**Client-side rendering (CSR)**
:   Building a page in the browser from scripts and fetched data, after the server sends a minimal HTML shell.

**Coalescing (push)**
:   Replacing pending updates for the same item with only the latest value before sending.

**Confidential VM**
:   A whole virtual machine run as a TEE, with its memory encrypted by the CPU.

**Connection hold time**
:   How long code keeps a pooled connection; multiplied by the request rate, it gives pool demand.

**Content coding (HTTP)**
:   Compression of a response body, such as gzip or Brotli, declared in the Content-Encoding header.

**Continuous control validation**
:   Scheduled, safe tests that confirm security controls still block or detect what they should.

**Cyber resiliency**
:   The ability to anticipate, withstand, recover from, and adapt to attacks and compromises.

**Data clean room**
:   A governed environment where parties combine data under rules that allow only approved aggregate outputs.

**Decentralized identifier (DID)**
:   An identifier whose controller proves control with keys listed in a DID document, without one central registry.

**Decision engine**
:   A component that evaluates versioned business rules or decision tables against facts held in memory.

**Diagram drift check**
:   An automated comparison of a diagram or model with an inventory of what actually runs.

**Diagrams as code**
:   Diagram source kept as text in version control and rendered by a tool, so it can be diffed and reviewed like code.

**Differential privacy**
:   A guarantee that any output is almost equally likely whether or not one person's data is included.

**Distributed cloud**
:   A provider's services and control plane extended to hardware in locations the provider does not own.

**Distributed ledger**
:   A database replicated across several parties whose updates are agreed by consensus rather than accepted from one primary.

**Drain time**
:   The time to clear a backlog, equal to the backlog divided by the drain rate minus the live arrival rate.

**Edge computing**
:   Running compute and keeping data near where data is produced or used, outside the provider's cloud regions.

**Escalation rate**
:   In a model cascade, the share of requests the small model passes to a larger model, which sets both cost and tail latency.

**Facet**
:   A count of matching results per value of a field, shown to users as filters.

**Finality**
:   The point after which a ledger entry cannot be reversed, either probabilistically or explicitly.

**Flame graph**
:   A picture of sampled call stacks in which width shows the share of time spent in each function.

**Fog computing**
:   A layered model in which fog nodes between end devices and the cloud process, store, and forward data.

**Hard, firm, and soft real time**
:   Deadline classes in which a miss is a failure, makes the result worthless, or only makes it less useful.

**Homomorphic encryption**
:   Encryption that allows computation on ciphertexts, so the result decrypts to the result of computing on the plaintexts.

**Honeypot**
:   A decoy system with no production purpose, so any interaction with it is suspicious; a network of them is a honeynet.

**Honeytoken**
:   A decoy credential, file, record, or identifier whose use raises a high-confidence alert.

**Hybrid fan-out**
:   A feed strategy that pushes posts into followers' feeds for ordinary accounts but merges very popular accounts' posts in when the feed is read.

**Hydration**
:   Attaching event handlers and client state to HTML the server already rendered, so the page becomes interactive.

**Identity threat detection and response (ITDR)**
:   Detection of, and response to, attacks on identity systems and credentials.

**Incremental static regeneration (ISR)**
:   Serving a stored static page while rebuilding just that page in the background when it expires or its data changes.

**Index segment (search)**
:   An immutable piece of a search index; updates write new segments, and background merges drop deleted documents.

**Isolated recovery environment**
:   Pre-built infrastructure, identities, and tools for restoring after a compromise, independent of production.

**Judged query set**
:   Sample queries with graded relevance labels for their results, used to score ranking changes offline.

**Last known good configuration**
:   The most recent configuration that passed validation, kept on local disk by a client and used when the configuration service is unreachable.

**Late fact**
:   A fact row, such as a return, that arrives after its reporting period is closed, forcing a choice between restating the period and booking it on arrival.

**Lazy loading**
:   Deferring a fetch until it is needed, whether an off-screen image or a related object.

**Learning to rank**
:   A machine-learned model that reorders the top search candidates using features such as per-field text scores and business signals.

**Load ledger**
:   A record of each completed load, keyed by source, business date, and checksum, that makes reruns and duplicate files safe.

**Long polling**
:   A pattern in which the server holds a client request open until there is news or a timeout.

**Model-based diagramming**
:   Elements and relationships live in one model, and each diagram is a generated view of it.

**N+1 query pattern**
:   One query for a list followed by one query per row for related data, often caused by lazy loading in an object-relational mapper.

**Offline-first**
:   A design in which users work on a local copy and synchronization runs in the background whenever a network is present.

**Operational transformation (OT)**
:   Adjusting a concurrent edit's position so that it applies correctly after other edits.

**Oracle (blockchain)**
:   A service that brings off-ledger data onto a ledger, which then records it faithfully whether or not it is true.

**Package hallucination**
:   A code assistant suggesting a dependency that does not exist, which an attacker could then register.

**Permissioned ledger**
:   A distributed ledger whose validating participants are known organizations admitted by governance.

**Privacy budget (epsilon)**
:   The total privacy loss a population may incur across all releases, enforced by refusing releases beyond it.

**Private set intersection (PSI)**
:   An MPC protocol that reveals the intersection of two sets, or only its size or a sum over it, and nothing else.

**Progressive web app (PWA)**
:   A web application with a manifest and a service worker, so it can be installed and work offline.

**Proof of Work and Proof of Stake**
:   Open-membership consensus in which block producers are chosen by expended computation or by locked, slashable stake.

**Purple teaming**
:   Attack-side and defence-side staff working through behaviours together to test and tune detections.

**Query-then-fetch**
:   Two-phase distributed search in which shards return ids and scores, the coordinator merges them, and then fetches only the chosen documents.

**Refresh (search)**
:   Opening newly written segments for search, which makes indexing near-real-time rather than immediate.

**Remote attestation**
:   Hardware-signed evidence that specific code runs in a genuine TEE, checked by a verifier before anyone trusts it.

**Resume by sequence**
:   A reconnecting client sends the last sequence number it saw and receives only what it missed.

**Rolling summary**
:   A model-written condensation of older conversation turns that replaces them in the context, to cap tokens per call.

**Rotation overlap**
:   The window in which both the old and new value of a rotated secret are valid, so consumers can switch without an outage.

**Run key**
:   A unique identifier for one scheduled run, such as a job name plus business date, claimed atomically so only one node starts it.

**Secure multiparty computation (MPC)**
:   Protocols that let parties compute a joint function of their inputs while each learns only the output.

**Server-Sent Events (SSE)**
:   A browser API and HTTP stream format for one-way server push with automatic reconnect and resume.

**Server-side rendering (SSR)**
:   Building a page's HTML on the server for each request, then attaching client behaviour in the browser.

**Signed URL**
:   A time-limited link that grants access to one storage object without further authentication; its lifetime is effectively the revocation window.

**Single-page application (SPA)**
:   A web application that loads one HTML shell and changes views in the browser without full page loads.

**Smart contract**
:   Code stored on a ledger and executed identically by every validating node.

**Static site generation (SSG)**
:   Building pages' HTML ahead of time so a CDN can serve them without running application code.

**Straight-through rate**
:   The share of documents a pipeline processes end to end without a person touching them.

**Structurizr DSL**
:   A text language that defines a C4 model once and declares the views generated from it.

**Text alternative**
:   A short name and a longer description that give an image's information to readers who cannot see it.

**Threat hunting**
:   A proactive, hypothesis-driven search for intrusions that existing detections missed.

**Tiered administration**
:   Separating admin identities and devices by what they control, so lower tiers cannot reach higher ones.

**Trusted execution environment (TEE)**
:   Hardware-isolated execution whose memory the host operating system, hypervisor, and operator cannot read or change.

**Upload quarantine**
:   Holding a newly uploaded file in a state no one else can download until scanning marks it clean.

**Verifiable credential**
:   A signed set of claims from an issuer about a subject, which a holder presents to a verifier.

**Version vector**
:   Per record, one counter per replica; comparing two vectors shows which copy is newer or that the updates were concurrent.

**Zero-result rate**
:   The share of search queries that return no results, tracked as a relevance and content-gap metric.

## Diagrams and documentation

**C4 model**
:   A set of four zoom levels for describing software architecture: System Context, Container,
    Component, and Code, plus supplementary System Landscape, Dynamic, and Deployment diagrams.

**Container (C4)**
:   A separately deployable or runnable unit that executes code or stores data: a web application, an
    API service, a database, a message broker, a mobile app. Not the same as a Docker container,
    although a Docker container often hosts one.

**Component (C4)**
:   A grouping of related functionality inside a container with a well-defined interface, for example
    a module or a set of classes.

**System context diagram**
:   The C4 Level 1 diagram: the system as one box, the people who use it, and the external systems it
    talks to.

**Deployment diagram**
:   Shows where containers run at runtime: regions, zones, networks, hosts, and the infrastructure
    around them.

**Trust boundary**
:   A line in a diagram across which the level of trust changes, for example between the internet
    and a private network, or between tenants. Controls (authentication, validation, encryption) belong
    at trust boundaries.

**Mermaid**
:   A text syntax for diagrams rendered in the browser; the default diagram format in this repository.
