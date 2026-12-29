---
title: "Glossary: networking"
description: "21 terms, each with one short definition."
sidebar_label: "Networking"
sidebar_position: 6
---

## OSI model / TCP/IP model

Two layered models of networking. OSI has seven conceptual layers; TCP/IP has four or five that
match real protocols. Architects mostly reason at the network (IP), transport (TCP/UDP/QUIC), and
application (HTTP, TLS) layers.

## IP address

A numeric identifier for a network interface. IPv4 addresses are 32 bits; IPv6 addresses are
128 bits. Private ranges are not routable on the public internet.

## CIDR

Classless Inter-Domain Routing notation: an address plus a prefix length (`10.0.0.0/16`) that
says how many leading bits identify the network. A `/16` holds 65,536 addresses; each extra bit
halves the block.

## Subnet

A contiguous block of addresses inside a larger network, usually tied to one zone and one role
(public, private application, private data), with its own route table.

## Route table

The rules that decide where a packet leaving a subnet goes next, matched by longest prefix.

## NAT (network address translation)

Rewriting addresses so that instances with private addresses can reach the internet through a
shared public address. Port address translation (PAT) is the many-to-one form.

## DNS

The Domain Name System: a distributed, cached directory that maps names to addresses and other
records. Time to live (TTL) on records limits how fast a change propagates.

## MTU

Maximum transmission unit: the largest packet a link carries without fragmentation.

## TCP / UDP / QUIC

Transport protocols. TCP: ordered, reliable byte stream with connection setup and congestion
control. UDP: unreliable datagrams, no setup. QUIC: a reliable, multiplexed, encrypted transport
on top of UDP, used by HTTP/3.

## TLS

Transport Layer Security: the protocol that encrypts and authenticates connections (the S in
HTTPS). TLS 1.3 completes its handshake in one round trip.

## Round-trip time (RTT)

The time for a packet to go to a peer and a reply to come back. Connection setup and handshakes
cost a number of RTTs, which dominates latency on mobile networks.

## Head-of-line blocking

A lost or delayed item holding back later, independent items behind it in the same queue or
stream; the reason HTTP/2 over TCP still stalls on packet loss and HTTP/3 over QUIC does not.

## 0-RTT

Application data sent in the first flight of a resumed TLS 1.3 or QUIC session, before the
handshake completes. It can be replayed, so only idempotent requests belong in it.

## Mutual TLS (mTLS)

TLS in which both sides present certificates, giving service-to-service authentication as well
as encryption.

## Supernet

A shorter prefix that covers several aligned subnets, used to summarize them in one route or
firewall rule.

## Load balancer

A component that spreads requests across instances and removes unhealthy ones. Layer 4 balances
connections; layer 7 understands HTTP and can route by path or header.

## Resolver (DNS)

The server that looks up a name on behalf of a device and keeps the answer for a while. See [How DNS works](../learn/networking-and-security/how-dns-works.mdx).

## Flow control / congestion control

Two limits on how much a TCP sender may have on the way: what the receiver has room for / what the network seems able to carry. See [How TCP works](../learn/networking-and-security/how-tcp-works.mdx).

## Reverse proxy

A server in front of your services that receives every client request and passes it to the right one. See [The front door, reverse proxy and API gateway](../learn/system-design/reverse-proxy-and-api-gateway.mdx).

## WebSocket

A connection that starts as an HTTP request and then stays open, so client and server can both send at any time. See [Real-time connections](../learn/system-design/real-time-connections.mdx).

## Origin

The server from which a content delivery network fetches the original content when it has no valid copy. See [Content delivery network](../learn/system-design/content-delivery-network.mdx).
