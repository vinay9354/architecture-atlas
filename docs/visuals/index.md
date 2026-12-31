---
title: Visuals
description: Simulators and step-by-step players for ideas that are easier to understand when you change something and watch what happens.
---

Predict first, then change a setting and watch. That is the fastest way to find out whether you have understood an idea.

Every visual runs in your browser and sends nothing anywhere. It works with a keyboard and says what it leaves out. If
you prefer to read, each page has the same content as text. The numbers are models, not benchmarks: to measure real
systems, use the [labs](../practice/labs/index.md).

## Simulators

### Request path and load

| Simulator | The question it answers |
|---|---|
| [Latency budget calculator](./latency-budget-calculator.mdx) | Will this request path meet its target, and what does calling many services at once do? |
| [Load balancer](../learn/system-design/load-balancing.mdx) | Why does one slow server hurt everyone, and which way of choosing servers avoids it? |
| [Rate limiter](../learn/system-design/rate-limiting.mdx) | Which requests get through a limit, and where does a simple counter let too many pass? |
| [Scaling curves](../learn/reliability-and-operations/scaling-laws-and-queues.mdx) | Why do servers get slow before they are full, and why does adding workers stop helping? |
| [Queue lag](../learn/system-design/queues-and-logs.mdx) | How long does a queue need to recover from a burst, and where do broken messages go? |
| [Cache hits and misses](./cache-hit-miss-explorer.mdx) | How do popularity, cache size and time to live change the load on the database? |

### Data on many machines

| Simulator | The question it answers |
|---|---|
| [Raft](../learn/distributed-systems/consensus-with-raft.mdx) | Can a cluster still accept writes after a failure? |
| [Refuse or answer?](../learn/distributed-systems/network-partitions-and-cap.mdx) | What does each choice cost while the network is split? |
| [Consistency timeline](./consistency-timeline.mdx) | Which reads see the latest write? |
| [Hash ring](../learn/system-design/consistent-hashing.mdx) | How many keys move when a server is added or removed? |
| [Two transactions](../learn/data/isolation-and-mvcc.mdx) | What can go wrong when two transactions work on the same rows? |
| [Bloom filter](../learn/system-design/approximate-counting.mdx) | How can a tiny filter know what it has not seen? |

### Platforms and growth

| Simulator | The question it answers |
|---|---|
| [Pod scheduler](../learn/cloud-and-platforms/kubernetes-scheduling.mdx) | Where does Kubernetes put a pod, and why does one stay pending? |
| [Autoscaler](../learn/cloud-and-platforms/autoscaling.mdx) | Why does new capacity arrive after the traffic does? |
| [One service, five sizes](../learn/system-design/growing-a-design.mdx) | What has to change between 1,000 and 100 million users? |

### AI systems

| Simulator | The question it answers |
|---|---|
| [The price of a parcel warning](../learn/ai-and-machine-learning/precision-and-recall.mdx) | When does a staff call justify a different threshold from an automatic message? |
| [RAG pipeline](./rag-pipeline-explorer.mdx) | How do cutting and ranking documents change what the model sees? |
| [Agent trace viewer](./agent-trace-viewer.mdx) | What happened inside an agent run, and where did time and cost go? |

## Step by step

These players show one event from start to end, one step at a time.

- [Opening a web page](../learn/networking-and-security/opening-a-web-page.mdx)
- [Looking up a name](../learn/networking-and-security/how-dns-works.mdx)
- [Two packets on their way through a network](../learn/networking-and-security/ip-routing-and-dns.mdx)
- [Connecting with TCP and TLS](../learn/networking-and-security/how-tcp-works.mdx)
- [Electing a leader, and saving one write](../learn/distributed-systems/consensus-with-raft.mdx)
- [Finding out that a server is gone](../learn/distributed-systems/failure-detection-and-membership.mdx)
- [Repairing a copy that missed a write](../learn/distributed-systems/leaderless-replication.mdx)
- [Two workers and one lease](../learn/system-design/locks-and-leases.mdx)
- [Filling a social feed](../learn/system-design/fan-out-on-write-or-read.mdx)
- [One write in an LSM tree](../learn/data/storage-engines.mdx)
- [A Kubernetes controller at work](../learn/cloud-and-platforms/kubernetes-controllers-and-operators.mdx)
- [Writing an answer, one token at a time](../learn/generative-ai/model-serving.mdx)

These follow one failure through a complete system, in a case study:

- [One link goes viral as its cache dies](../case-studies/url-shortener.mdx)
- [Holds run out while people are paying](../case-studies/e-commerce-with-flash-sale-traffic.mdx)
- [A payment whose answer never came](../case-studies/payment-processing-platform.mdx)
- [A famous person posts](../case-studies/social-media-platform.mdx)
- [A delivery network slows down in the evening](../case-studies/video-streaming-platform.mdx)
- [A chat server dies, and 100,000 phones come back](../case-studies/chat-application.mdx)
- [A provider slows down during a campaign](../case-studies/real-time-notification-and-event-platform.mdx)
- [A crawler overloads a small website](../case-studies/search-engine-with-crawler.mdx)
- [A region is only half dead](../case-studies/multi-region-application.mdx)
- [A cache node dies, and the database is next](../case-studies/distributed-cache.mdx)
- [A stream job catches up after 40 minutes](../case-studies/real-time-analytics-platform.mdx)
- [A cache key forgets the customer](../case-studies/multi-tenant-saas-platform-with-tenant-isolation.mdx)
- [A key is published by mistake](../case-studies/multi-account-landing-zone-and-hub-and-spoke-network.mdx)
- [One change on its way to every cluster](../case-studies/enterprise-kubernetes-platform-with-gitops.mdx)
- [A right is taken away, but the index is late](../case-studies/enterprise-document-rag-with-access-control.mdx)
- [An issue with hidden instructions](../case-studies/ai-developer-assistant.mdx)
- [An invented source travels through the team](../case-studies/multi-agent-research-workflow.mdx)
- [A new model needs more memory than planned](../case-studies/model-serving-platform-on-kubernetes.mdx)
