---
title: "Quiz: Networking and hybrid connectivity (D09)"
description: "Twelve self-assessment questions across three levels for networking and hybrid connectivity, with hidden answers and links back to the pages."
domain: "Networking and hybrid connectivity"
level: Mixed
status: Draft
estimated_time: "25-35 minutes"
last_verified: 2026-12-18
tags:
  - quiz
  - networking
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Quiz: Networking and hybrid connectivity (D09)

Twelve questions in three levels. Write your answer before opening the hidden one; the point is to
notice what you cannot yet explain. Every answer links to the page that covers it. Questions use
AtlasMart's cloud network as the D09 pages build it (`10.10.0.0/16` for prod, the network hub and
transit router, the office VPN, and the planned data-centre link); nothing here tests product names,
port numbers, or limits you would look up in practice.

!!! abstract "Quiz facts"
    **Covers:** D09-T01 to D09-T04 · **Questions:** 12 (4 per level) · **Time:** 25-35 minutes ·
    **Status:** Draft · **Last verified:** 2026-12-18

## Level 1 — Understand

**1.** Why does AtlasMart's address plan allocate each `/16` by zone first and by tier second,
rather than giving each tier one block across all zones?

??? success "Answer"
    A summary prefix only works when the blocks it covers are aligned and contiguous. Allocating per
    zone first puts every subnet of a zone (public, application, data) inside one `/18`, so a single
    prefix such as `10.10.0.0/18` can stand for "zone a" in a route, a firewall rule, or a VPN
    advertisement. Reserved, aligned gaps inside each zone let a new tier or subnet be added later
    without touching existing routes.
    ([Networking fundamentals: IP, CIDR, routing, and DNS](../networking/networking-fundamentals-ip-cidr-routing-and-dns.md))

**2.** Why is connection reuse called the cheapest performance improvement in most services, and
what goes wrong when a client's pool keeps idle connections longer than a load balancer does?

??? success "Answer"
    A new connection pays the TCP handshake, the TLS handshake, and slow start before it can use the
    link fully; a reused connection pays only one round trip per request. Pools and keep-alive remove
    those costs for every request after the first. Intermediaries close idle connections after their
    own timeout; if the client pool keeps a connection longer, its next request is sent on a closed
    connection and gets a reset, a spurious error after idle periods. Set client pool timeouts below
    every intermediary's idle timeout.
    ([Transport and application protocols](../networking/transport-and-application-protocols.md))

**3.** What is the difference between a reverse proxy and a forward proxy, and which threat does
each mainly address?

??? success "Answer"
    A reverse proxy stands in front of servers: clients see only the proxy, which chooses a backend
    per connection or request; every L7 load balancer, ingress controller, and CDN edge is one, and it
    is where TLS termination and a WAF filter inbound attacks. A forward proxy stands in front of
    clients: it allows or denies outbound destinations, logs them, and presents one source address.
    Egress through a forward proxy or FQDN-aware firewall is the main defence against a compromised
    workload sending data to an arbitrary internet host.
    ([Network security, load balancing, and traffic flow](../networking/network-security-load-balancing-and-traffic-flow.md))

**4.** A dedicated private connection is often described as "secure". What does it give, what does
it not give, and why do two VPN tunnels from one office router not make the office path fully
redundant?

??? success "Answer"
    A dedicated connection gives predictable latency and capacity because traffic does not cross the
    public internet, but it is private, not encrypted: use TLS end to end, IPsec over the link, or
    link encryption where offered. Providers terminate a VPN on two tunnels to two endpoints, which
    protects against provider-side failures only; one customer device and one internet line remain
    single points of failure, so both tunnels fail together if either does. Full redundancy needs a
    second device, ideally on a second internet provider.
    ([Hybrid connectivity and VPNs](../networking/hybrid-connectivity-and-vpns.md))

## Level 2 — Apply

**5.** The prod network reserves `10.10.192.0/18` for a fourth zone. Following the same pattern as
zone a (a `/22` public, a `/20` application, and a `/22` data subnet, each on its own aligned
boundary), give the three subnets with their last addresses. How many addresses does the
application subnet hold, and why is it a `/20`?

??? success "Answer"
    Public `10.10.192.0/22` (to `10.10.195.255`). The `/20` must start on a multiple of 16 in the third
    octet, so the first aligned block after the public subnet is `10.10.208.0/20` (to
    `10.10.223.255`). Data `10.10.224.0/22` (to `10.10.227.255`). A `/20` holds 2^(32 − 20) = 4,096
    addresses, a little fewer usable after the provider's reservations. It is sized for one address
    per pod and blue/green doubling, because over-allocating inside private space costs nothing and
    under-allocating costs a migration.
    ([Networking fundamentals: IP, CIDR, routing, and DNS](../networking/networking-fundamentals-ip-cidr-routing-and-dns.md))

**6.** A phone with an 80 ms round-trip time opens the tracking page directly at the origin, with
DNS answered from the resolver's cache and 50 ms of server time. Estimate the time to first byte over
HTTP/2 with TLS 1.3, the same with TLS 1.2, and on an already-open warm connection.

??? success "Answer"
    TLS 1.3: DNS 1 + TCP 1 + TLS 1 + request 1 = 4 round trips, 4 × 80 + 50 = 370 ms. TLS 1.2 needs two
    round trips of its own, so 5 × 80 + 50 = 450 ms. Warm connection: one round trip plus processing,
    80 + 50 = 130 ms. The API meets its 300 ms gateway target in every case; the handshakes are what
    the customer feels, which is why the design adds a client-side time-to-first-byte metric and
    moves handshakes to a nearby edge.
    ([Transport and application protocols](../networking/transport-and-application-protocols.md))

**7.** AtlasMart puts a stateless ACL on the three private-data subnets so the API and Event
Processor in the three private-app `/20`s can reach PostgreSQL (5432) and Redis (6379). How many
rules does it need, and what happens if the outbound rules allow only 5432 and 6379?

??? success "Answer"
    The three application `/20`s are not contiguous, so each needs its own rules: 3 subnets × 2 ports
    = 6 inbound allows, plus 3 outbound allows for TCP 1024-65535 to each application `/20` (replies to
    the clients' ephemeral ports), plus the default deny: 10 entries. With "symmetric" outbound rules
    for 5432 and 6379, every database reply goes to an ephemeral port, matches nothing, and is dropped:
    connections hang and time out while the database logs nothing wrong, and flow logs show the
    inbound packet accepted and the reply rejected.
    ([Network security, load balancing, and traffic flow](../networking/network-security-load-balancing-and-traffic-flow.md))

**8.** After provider maintenance on office tunnel 1, traffic moves to tunnel 2. The staging
dashboard opens, but CSV exports hang. The tunnel MTU is 1,400 bytes. What is the likely cause, what
MSS values should be clamped for IPv4 and IPv6, and what change prevents a repeat?

??? success "Answer"
    Size-dependent hangs after a path change point to MTU: full-size segments enter tunnel 2 and are
    dropped because the MSS clamp was configured only on tunnel 1 and "packet too big" messages do not
    get back. MSS = MTU − IP header − TCP header: IPv4 1,400 − 20 − 20 = 1,360 bytes; IPv6
    1,400 − 40 − 20 = 1,340 bytes. Clamp both tunnel interfaces (and later every path to the
    smallest MTU), and add "tunnels configured identically" to the change checklist.
    ([Hybrid connectivity and VPNs](../networking/hybrid-connectivity-and-vpns.md))

## Level 3 — Architect

**9.** AtlasMart plans a second EU prod region for disaster recovery. Design its addressing and the
DNS changes it needs, and say what you would check before committing.

??? success "Answer"
    A strong answer takes `10.11.0.0/16`, left free for this purpose, so the single prefix
    `10.10.0.0/15` summarizes all of AtlasMart prod in routes, rules, and advertisements, and repeats
    the zone-first `/18` plan inside it. It registers the block centrally and checks it against the
    office, data-centre, and other cloud ranges. DNS: records that take part in failover keep short
    TTLs (30-60 s), clients re-resolve on connection failure, and private zones exist per region.
    Trade-off accepted: large blocks reserved early. What would change it: `10.11` already in use
    elsewhere, which breaks the clean summary and needs a separate advertisement.
    ([Networking fundamentals: IP, CIDR, routing, and DNS](../networking/networking-fundamentals-ip-cidr-routing-and-dns.md))

**10.** A security reviewer asks AtlasMart to replace the HMAC signature on carrier webhooks with
mutual TLS. How would you decide, and what would a strong recommendation contain?

??? success "Answer"
    The decision: keep the signature on every request as the primary control, with TLS 1.2 minimum
    and TLS 1.3 preferred on the endpoint. Drivers: a signature over the body works through any
    intermediary (the WAF and load balancer terminate TLS before the Ingestor), and twelve carriers
    would otherwise have to manage client certificates. mTLS suits partners able to manage
    certificates where strong transport identity is needed. Trade-off accepted: identity is proven at
    the application layer, not the transport. What would change it: few partners who can run
    certificates, or a requirement that names client certificates.
    ([Transport and application protocols](../networking/transport-and-application-protocols.md))

**11.** The central security team wants all public ingress for every workload moved into one ingress
hub with a single WAF policy. AtlasMart currently runs ingress per workload network. Make the case
either way.

??? success "Answer"
    A strong answer keeps per-workload ingress for the Order Tracking System. Drivers: customer reads
    (about 1.2 million a day, 4.8 GB) and scans stay off the hub; a hub outage then breaks only egress
    and cross-network flows, not customers; latency against the 300 ms p95 target; each team owns its
    edge. It meets the security goal differently: WAF policy and certificates enforced as code in
    every workload network, and origins that accept traffic only from their edge. Trade-off accepted:
    more WAF instances to keep consistent. What would change it: partners needing one public range to
    allowlist, or a requirement for one centrally operated WAF policy.
    ([Network security, load balancing, and traffic flow](../networking/network-security-load-balancing-and-traffic-flow.md))

**12.** The corporate WAN between the office and the distribution-centre data centre is slow, and
both site teams propose routing office-to-data-centre traffic through the cloud transit router
instead. What do you recommend?

??? success "Answer"
    The default is to decline: the design deliberately does not advertise each site's prefix to the
    other, because the cloud would become an uninspected corporate WAN with its own cost and an
    unplanned dependency. If it is accepted as a deliberate decision, a strong answer requires it to be
    designed: advertise exactly the needed prefixes with filters both ways, associate both sites'
    attachments so traffic passes the hub firewall, size and price transit and data transfer, and test
    failover in both directions. What would change the recommendation: a funded plan to retire the
    WAN, recorded as an ADR with the residency check for every path.
    ([Hybrid connectivity and VPNs](../networking/hybrid-connectivity-and-vpns.md))

## Scoring yourself

- 10-12 explained without opening the answers: move on to the cloud architecture pages, or follow
  the design end to end in
  [case study 09](../end-to-end-case-studies/cs-09-hybrid-migration-with-private-connectivity.md).
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 14](../labs/lab-14-network-segmentation.md) (network segmentation, security groups, and
  network ACLs).
- Under 6: start again from
  [Networking fundamentals: IP, CIDR, routing, and DNS](../networking/networking-fundamentals-ip-cidr-routing-and-dns.md)
  and do each page's mini-lab (the address plan, the curl timings, the ephemeral-port trap) rather
  than reading only.

## Review notes

- Question 5 extends the zone a pattern to the reserved `10.10.192.0/18` block; the page names it
  only as "a fourth zone or a new tier", so the subnets are derived here, not quoted.
- Question 6's TLS 1.2 case (450 ms) is derived from the page's statement that TLS 1.2 adds two round
  trips; the 370 ms and 130 ms figures are the page's.
- Question 7 counts the default deny as an entry (10 in total); the page counts "6 inbound plus 3
  return plus the default deny", which is the same.
- The fundamentals page uses a NAT gateway per zone in prod, and the security page later moves egress
  to the hub with a firewall and NAT per zone. The security page states this as a deliberate change,
  not a conflict, and no question depends on which design is current.
