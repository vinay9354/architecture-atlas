---
title: "Glossary: computers, concurrency, and algorithms"
description: "25 terms, each with one short definition."
sidebar_label: "Computers, concurrency, and algorithms"
sidebar_position: 10
---

## vCPU

A virtual CPU sold by a cloud provider or allotted to a container; often one hardware thread rather than a whole core.

## Hardware thread (SMT)

One of the instruction streams a single core interleaves, sharing that core's execution units with its sibling.

## Cache line

The fixed-size block, commonly 64 bytes, in which data moves between main memory and the CPU caches.

## Page fault

An access to a memory page that is not mapped; minor when the kernel resolves it from memory, major when it must read from disk.

## Page cache

Kernel memory holding recently used file data, so repeated reads skip the storage device.

## Context switch

The kernel saving one thread's state and restoring another's on a core; frequent switches cost CPU time.

## cgroup

A Linux control group that limits and accounts CPU, memory, and I/O for a set of processes; the mechanism behind container resource limits.

## Steal time

Time a virtual CPU was ready to run while the hypervisor ran another tenant's work.

## Big O

An upper bound on how an algorithm's time or memory grows with input size, ignoring constant factors.

## Amortized cost

The average cost per operation over a long sequence, even though a few operations in it are expensive.

## Hash table

A structure that stores key-value pairs in buckets chosen by hashing the key, giving constant expected-time lookups. Its load factor (entries per bucket) is kept bounded by resizing.

## B-tree

A balanced tree with many keys per node, each node sized to a storage page, so a lookup reads only a few pages. Most database indexes are B-trees.

## Heap (binary)

An array-backed tree in which every parent is no larger than its children, so the smallest item is always at the root. The usual structure behind priority queues and timers.

## Topological sort

An ordering of a directed acyclic graph in which every node comes after everything it depends on; it fails exactly when there is a cycle.

## Race condition

A bug whose outcome depends on the timing or order of concurrent operations.

## Lost update

Two concurrent read-modify-write operations in which one silently overwrites the other's result.

## Deadlock

A set of actors each waiting for a resource another holds, so none can proceed.

## Starvation

A runnable actor that never gets a resource because others are always chosen first.

## Mutex / semaphore

A mutex is a lock held by one owner at a time. A semaphore is a counter of permits that lets up to N holders in at once.

## Compare-and-set (CAS)

An atomic write that succeeds only if the value is still what the writer last read; the basis of optimistic concurrency control.

## Event loop

A single thread that runs many tasks, switching to another whenever the current one waits on I/O.

## Garbage collection pause

A period when a language runtime stops application threads to reclaim unreachable memory; it shows up as tail latency.

## Process / thread

A running program with its own memory / one line of work inside it, which shares that memory with the other threads. See [Processes, threads and waiting](../learn/foundations/processes-and-threads.mdx).

## System call

A request from a program to the kernel, for example to read a file or send data. See [How a computer runs your program](../learn/foundations/computers-and-operating-systems.mdx).

## Bloom filter

A small row of bits that answers "surely not seen" or "maybe seen" for an item, without storing the items. See [Approximate counting](../learn/system-design/approximate-counting.mdx).
