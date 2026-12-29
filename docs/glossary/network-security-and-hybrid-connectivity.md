---
title: "Glossary: network security and hybrid connectivity"
description: "22 terms, each with one short definition."
sidebar_label: "Network security and hybrid connectivity"
sidebar_position: 19
---

## East-west / north-south traffic

Traffic between services inside the platform / traffic entering or leaving it.

## Security group / network ACL

Stateful allow-list on an interface vs stateless numbered allow/deny list on a subnet that also needs return-traffic rules.

## Ephemeral port

The temporary source port a client picks for a connection; replies are addressed to it.

## WAF (web application firewall)

A filter that inspects decrypted HTTP requests and blocks attack or abuse patterns.

## DMZ

A perimeter network for internet-facing components, filtered on both sides.

## Anycast

One prefix announced from many locations so routing picks a nearby one.

## Private endpoint

A private-address interface in your network that fronts a provider or partner service.

## Transit router

A managed router that networks attach to, segmented by its route tables.

## Site-to-site VPN

An IPsec tunnel joining two networks through gateway devices.

## IPsec / IKE

IP-layer encryption / the protocol that negotiates its keys.

## BGP / ASN

The inter-network routing protocol / the number identifying each routing domain.

## Route propagation

Automatically copying learned routes into chosen route tables.

## AS path prepending

Repeating your own ASN so a path looks longer and less preferred.

## Conditional forwarding

A resolver rule that sends one domain's queries to named servers.

## MSS clamping

Rewriting the TCP maximum segment size so segments fit a smaller path MTU.

## Dedicated private connection

A private circuit into a provider's network that carries BGP sessions.

## ZTNA (zero trust network access)

A broker grants one user on a healthy device access to one application per session instead of network-level access.

## Content delivery network (CDN)

A network of edge caches that serves static and cacheable content close to users and shields the origin from traffic surges.

## Flow registry

A reviewed list of allowed network flows between segments, each with an owner and an expiry, from which firewall rules are generated.

## Firewall

Anything that enforces rules about which network connections are allowed. A stateful one remembers a request and lets its reply through. See [Firewalls and segmentation](../learn/networking-and-security/network-security.mdx).

## Segmentation

Splitting a network into parts and permitting only the necessary connections between them, so a break-in does not spread. See [Firewalls and segmentation](../learn/networking-and-security/network-security.mdx).

## Distributed denial-of-service attack (DDoS)

An attempt by many machines together to use up something a service needs, so that its real users cannot reach it. See [Surviving a flood of traffic (DDoS)](../learn/networking-and-security/ddos-defense.mdx).
