---
title: "Quiz: Networking and hybrid connectivity"
description: "Twelve self-assessment questions across three levels for networking and hybrid connectivity, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Networking"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). Take a sheet of paper for the
address ranges. Distances and loads are assumptions.

**Questions:** 12 (4 per level)

## Level 1: Understand

**1.** Does `10.0.50.9` belong to `10.0.32.0/20` or to `10.0.48.0/20`? Why must you know the ranges of all
offices and partners before you choose one for a new cloud network?

<details>
<summary>Answer</summary>

A `/20` leaves four bits free in the third number, so ranges start at multiples of 16: 32, 48, 64. 50 lies
between 48 and 64, so it belongs to `10.0.48.0/20`.

Private addresses may be used by everybody. If the office and the cloud have both chosen `10.0.0.0/16`, a
packet has two possible destinations, and the networks cannot simply be joined. Changing addresses later is
slow and risky. The range that a tool suggests is the most dangerous one, because it suggests the same to all
others.

([IP addresses, subnets and routes](../../learn/networking-and-security/ip-routing-and-dns.mdx))

</details>

**2.** A page of 100 KB loads slowly for visitors on another continent. Someone wants to buy a line with ten
times the bandwidth. Why will that hardly help? What does help?

<details>
<summary>Answer</summary>

Most of the time is spent waiting for messages to go there and back. Opening the connection, agreeing on the
encryption, and then the first small portions: a new connection starts carefully and doubles with each round
trip. The line is almost empty the whole time.

What helps is fewer round trips and shorter ones: keep connections open, send less, and answer close to the
visitors with a content delivery network. Bandwidth matters for large files. Measure the time for a round trip
first. If it is 150 ms, you know where to look.

([How TCP works](../../learn/networking-and-security/how-tcp-works.mdx))

</details>

**3.** You change the address of your shop in DNS. “It takes a day until the change has spread,” says a
colleague. What is wrong with this picture? How do you move without losing visitors?

<details>
<summary>Answer</summary>

Nothing spreads. Resolvers keep their copy until its time has run out. If you allowed a day, it takes up to a
day, and if you allowed a minute, a minute.

So lower the time to 60 seconds, and wait until the old, long time has passed. That is the step that is often
left out. Then change the address, watch both servers, and leave the old one running, since some programs hold
on to an address for longer. Lowering the time together with the change does not help. Whoever has the old
copy does not know about it.

([How DNS works](../../learn/networking-and-security/how-dns-works.mdx))

</details>

**4.** “We have our own private line to the cloud, so we do not need encryption.” Is that right? 5 TB a night
must be copied. Is a VPN tunnel with 1.25 Gbit/s enough for that?

<details>
<summary>Answer</summary>

Private only means that the traffic does not cross the internet. Equipment of other companies stands along the
way, and by default nothing is encrypted. So use TLS between the programs, or a VPN over the line.

5 TB are 40,000 gigabits. Divided by 1.25, that is 32,000 seconds, almost 9 hours, and in practice more. It
might just fit into a night, without any reserve. The line gives steady response times and more speed, and it
takes weeks to arrive. Begin with the VPN, measure, and keep it later as a backup.

([Connecting an office to the cloud](../../learn/networking-and-security/hybrid-connectivity.mdx))

</details>

## Level 2: Apply

**5.** In each zone, 25 machines run, each with 40 pods. Every pod and every machine needs an address. During
a release, twice as many may exist for a short time. Is a `/21` with 2,048 addresses enough?

<details>
<summary>Answer</summary>

25 + 25 × 40 = 1,025. Twice that is 2,050, two more than the range has. And the provider keeps a few for
itself. So take a `/20` with 4,096.

This error does not show on a normal day. It appears in the middle of a release, when new copies get no
address. Inside a private range, a larger subnet costs nothing, while enlarging it later is work. Also leave
one part free for a fourth zone. Counting servers and not pods is the usual mistake.

([Planning a cloud network](../../learn/networking-and-security/cloud-network-plan.mdx))

</details>

**6.** A page has 100,000 bytes. A round trip takes 60 ms, and the first portion is 14,600 bytes and then
doubles. Two round trips are needed for the connection and the encryption. How long does it take without loss?
And with 15 ms to a nearby server?

<details>
<summary>Answer</summary>

After one round trip, 14,600 bytes have arrived, after two 43,800, after three 102,200. So three for the page
and two for the opening make five: 300 ms. At 15 ms, it is 75 ms.

With a connection that is already open, two are saved, and its first portion is usually larger. HTTP/3
combines the two openings into one round trip. If the page had 40,000 bytes, one more would be saved. All
these savings can be calculated before anybody buys anything.

([How TCP works](../../learn/networking-and-security/how-tcp-works.mdx) and [TLS and QUIC](../../learn/networking-and-security/tls-and-quic.mdx))

</details>

**7.** The office is connected by a fast line and by a slow VPN as a backup. The line announces
`172.16.0.0/16`. For the VPN, somebody announces two halves of it, two `/17` ranges. Which way does the
traffic take? How do you notice?

<details>
<summary>Answer</summary>

The VPN, for everything. The more specific range always wins, before any preference that you set. The fast
line stands empty.

At first nobody notices, because everything works. Then the VPN fills up, and people say that “the cloud is
slow”. So announce exactly the same ranges on both ways and let the preference decide. Watch the traffic on
each. Each side should also accept only what it expects, or a wrong default route can lead all of the traffic
into the office. Turn the main line off on a quiet evening, and see whether the switch works.

([Connecting an office to the cloud](../../learn/networking-and-security/hybrid-connectivity.mdx) and [IP addresses, subnets and routes](../../learn/networking-and-security/ip-routing-and-dns.mdx))

</details>

**8.** At the peak, a shop needs 8 servers. It runs in three zones. How many do you start so that one zone may
fail? In one zone, there are 2 servers and in another 6, and each zone gets half of the traffic. What happens?

<details>
<summary>Answer</summary>

Two zones must provide 8, so 4 in each and 12 in total. With 3 in each, 9 would run, and after a failure only
6 would be left.

In the second case, each of the 2 servers gets 25% of the traffic, and each of the 6 about 8%. The two are
overloaded while the others rest. Either let the load balancer send requests across zones, which may cost
something, or keep the numbers equal. The total of 8 looks right in both cases. What counts is how the traffic
reaches them.

([Bringing users to a healthy region](../../learn/networking-and-security/load-balancing-and-traffic-flow.mdx))

</details>

## Level 3: Architect

**9.** The shop runs in two regions. A check asks each region every 30 seconds, and three failures in a row
count. DNS answers are valid for 60 seconds. How long do visitors see errors? Should the switch between
regions happen by itself?

<details>
<summary>Answer</summary>

3 × 30 + 60 = 150 seconds, longer for programs that ignore the time. An entry with one address in many places
reacts within seconds, but it costs money and stands in the path of every request.

For a server, switch automatically. For a region, a person should decide, with one prepared command. The check
itself may be broken, the other region may not be ready for everybody, or it may lack the last orders. Then
the automatic switch turns a small fault into a large one. Move 10% first and look. And practice it, or the
command will not work on the day.

([Bringing users to a healthy region](../../learn/networking-and-security/load-balancing-and-traffic-flow.mdx))

</details>

**10.** Since yesterday, the branch office has been connected by a tunnel. Signing in works, short pages load,
but downloads stop at once. The provider says that the tunnel is fine. What do you suspect? How do you prove
it?

<details>
<summary>Answer</summary>

Large packets do not fit. The tunnel needs some room for its own wrapping, so a packet of 1,500 bytes is too
large. The message “please send smaller ones” is often thrown away by a firewall, and the sender never learns
why.

Test with growing packets that must not be divided: small ones get through, and from a certain size on, none
do. The repair is a smaller limit for the size, which the router agrees on when a connection opens. Set it on
both tunnels, not only on the first. If you look only at the firewall rules for ports, you will find nothing,
because the port is open.

([Connecting an office to the cloud](../../learn/networking-and-security/hybrid-connectivity.mdx))

</details>

**11.** 30 cloud networks of a company are connected to a hub, which also leads to the internet. The security
team wants every visitor to come in through the hub too. And a test shows that test machines reach production.
What do you answer?

<details>
<summary>Answer</summary>

One central way out is useful: one list of allowed destinations, one log. For visitors, I would let each team
keep its own entrance with common rules. Otherwise a fault in the hub stops all shops at once, and each
gigabyte is paid for several times.

Test reaches production probably because both have a default route to the shared network, and that one knows
both. Put a line into the table for test that drops everything for production. It is more specific, so it
wins. And check forbidden connections regularly and automatically. Also ask what is really needed: for a
single service, a private endpoint is enough.

([Connecting many networks](../../learn/networking-and-security/connecting-many-networks.mdx))

</details>

**12.** “From now on, all our interfaces use gRPC. It is faster.” The company has a website, partners that
report deliveries, and two services that call each other 5,000 times a second. What do you suggest?

<details>
<summary>Answer</summary>

gRPC for the two services: both ends are ours, there are many small calls, and the contract is checked when
building. But the load balancer must distribute requests and not connections, or one server gets everything.

The website stays with HTTP and JSON, because browsers cannot speak gRPC directly. Partners send a signed
HTTPS request, which they can do today. What nobody waits for goes into a queue. Whether it is faster must be
measured. If each call waits 30 ms for a database, the format does not matter. Each additional protocol needs
tools and knowledge, so have few, and a reason for each.

([Choosing a protocol](../../learn/networking-and-security/protocols.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: design the [Exercise: design a multi-account landing zone](../design-exercises/multi-account-landing-zone.md), and calculate every address range yourself.
- 6 to 9: read the lessons behind the answers you missed. [Lab 14: Network segmentation with security groups and network ACLs](../labs/lab-14-network-segmentation.md) lets you test which connections must not work.
- Under 6: begin with [What happens when you open a web page](../../learn/networking-and-security/opening-a-web-page.mdx) and [IP addresses, subnets and routes](../../learn/networking-and-security/ip-routing-and-dns.mdx). With them, the rest becomes much
  easier.
