---
title: Foundations
description: How computers, programs and tests work, for readers who want the ground under software architecture.
---

Architecture decisions rest on a few basics: what a processor, a disk and an operating system do, how the choice of a data
structure changes the speed, and what makes code easy to change. If you have programmed for a few years, skim the titles
and read what is new to you.

## Lessons

- [How a computer runs your program](./computers-and-operating-systems.mdx): why memory is so much faster than a disk or a network, what the operating system does in between, and which design rules follow from it.
- [Processes, threads and waiting](./processes-and-threads.mdx): how a few processor cores serve hundreds of requests at once, what a context switch costs, and why more processors sometimes change nothing.
- [How cost grows with your data](./data-structures-and-algorithms.mdx): why a program that is fine with 1,000 records can take hours with a million, how to see it coming, and how a hash table turns minutes into milliseconds.
- [Trees, heaps and graphs](./trees-heaps-and-graphs.mdx): three ways to arrange data that answer questions about ranges, about what comes next, and about what depends on what, with their uses in real systems.
- [Race conditions, locks and deadlocks](./programming-paradigms-and-concurrency.mdx): how two correct steps at the same time give a wrong result, how a lock prevents it, how two locks can stop everything, and what helps across several servers.
- [Coupling and cohesion](./software-design-principles.mdx): why a small change sometimes touches nine files, how to divide software so that it stays in one place, and which of the famous design rules help with that.
- [What to test, and at which level](./software-testing.mdx): how to find the cheapest test for each risk, when to replace a real part with a stand-in, and why a few unreliable tests can ruin a whole suite.
- [Contract tests between services](./contract-tests.mdx): how two teams can change their services independently and still know, before a release, that the services understand each other.
