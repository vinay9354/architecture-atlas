---
title: "Computer science and software engineering foundations"
description: "Architecture decisions rest on how computers actually work: operating systems, data structures and algorithms, concurrency, design principles, and testing."
---

Architecture decisions rest on how computers actually work: how a CPU schedules threads, why a
disk's IOPS limit shows up as application latency, what a hash map costs, and how concurrency bugs
appear under load. This section fills those gaps for readers who came to architecture from operations
or cloud work rather than from a computer science degree.

Nothing here is academic for its own sake. Each page connects a foundation concept to an architecture
consequence: Big O to capacity planning, virtual memory to container limits, race conditions to
distributed locking, testing types to deployment confidence.

## What you will learn here

- Reason about CPU, memory, storage, and I/O limits when sizing systems
- Choose data structures and recognize their complexity trade-offs in real services
- Explain concurrency hazards (races, deadlocks, starvation) and the primitives that prevent them
- Apply SOLID, cohesion, and coupling to service boundaries, not just classes
- Pick the right kind of test for the risk being reduced

**Prerequisites:** [Architecture fundamentals](../architecture-practice/index.md) helps but is not required.

## Lessons

- [Computers, operating systems, and Linux for architects](./computers-and-operating-systems.md): what an architect must know about the machine to size and debug systems: cores, caches, memory, processes, scheduling, system calls, storage I/O, Linux, and virtualization.
- [Programming fundamentals, data structures, and algorithms](./data-structures-and-algorithms.md): why data structure choice shows up in architecture: indexes are B-trees, caches are hash maps and lists, schedulers are heaps, and Big O decides what survives at production volumes.
- [Programming paradigms and concurrency](./programming-paradigms-and-concurrency.md): OOP and functional styles, exceptions, memory management and GC pauses, and the concurrency hazards (races, deadlocks, starvation) that reappear between services.
- [Software design principles and clean code](./software-design-principles.md): SOLID, coupling and cohesion, dependency injection, immutability, contracts, and refactoring, and how the same principles scale up into service boundaries and hexagonal architecture.
- [Software testing types and strategies](./software-testing.md): unit to end-to-end, contract, performance, chaos, and security testing, the pyramid versus trophy debate, TDD and BDD, and a CI test strategy tied to NFRs.
