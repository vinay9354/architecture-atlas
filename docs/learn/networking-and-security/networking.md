---
title: "Networking and hybrid connectivity"
description: "Every distributed system is a network application: IP, CIDR, routing, and DNS, protocols, network security and load balancing, and hybrid connectivity."
---

Every distributed system is a network application. Architects who cannot reason about CIDR blocks,
routing, DNS, TLS, load balancing, and private connectivity design systems that fail in production for
reasons they cannot diagnose. This section builds networking knowledge from the OSI and TCP/IP models to
hybrid connectivity between data centers and clouds.

## What you will learn here

- Plan IP address space, subnets, and route tables for a multi-environment cloud network
- Explain TCP, UDP, QUIC, HTTP/1.1-3, and TLS at the level that affects application design
- Design segmentation, firewalls, load balancing (L4/L7), and traffic flows with trust boundaries
- Connect on-premises and cloud networks with VPN and dedicated links, including DNS and failover

**Prerequisites:** None beyond basic Linux familiarity.

## Lessons

- [Networking fundamentals: IP, CIDR, routing, and DNS](./ip-routing-and-dns.md): how packets find their way: the layer models, IP addressing and CIDR arithmetic, subnets and route tables, NAT, and DNS, applied to planning a cloud network for a real workload.
- [Transport and application protocols](./protocols.md): TCP, UDP, QUIC, TLS, and HTTP/1.1 through HTTP/3 explained at the level that changes application design, with the round-trip arithmetic for one mobile request and a tour of the other protocols an architect meets.
- [Network security, load balancing, and traffic flow](./load-balancing-and-traffic-flow.md): segmentation, stateful and stateless filters, WAF, L4 and L7 load balancing, proxies, CDN, DDoS, private endpoints, and hub-and-spoke transit, traced through one workload's traffic flows.
- [Hybrid connectivity and VPNs](./hybrid-connectivity.md): site-to-site and client VPNs, dedicated private connections, transit gateways, BGP advertisements and failover, hybrid DNS, MTU, flow logs, and a troubleshooting method for cloud-to-premises links.
