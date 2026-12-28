---
title: Cloud and platforms
description: Renting computers instead of owning them, running containers with Kubernetes, and getting changes to production safely.
---

The cloud lets you rent almost any part of a system. The question is which parts, and what it costs you in money and freedom.
After that come containers and Kubernetes, and the path of a change from a commit to production.

## Cloud

- [Who does what in the cloud](./cloud-service-models.mdx): what a cloud provider takes over with a rented machine, a managed service or a finished application, what always stays your job, and what leaving costs.
- [The building blocks of a cloud](./cloud-building-blocks.mdx): region, zone, network, identity and account explained with one small system, and what the three large providers call them.
- [Virtual machine, container or function?](./compute-options.mdx): how to choose where your code runs in the cloud, what functions do when a thousand events arrive at once, and when borrowed cheap machines are a good idea.
- [How many machines, and how large?](./sizing-machines.mdx): work out the size and number of machines from processor time, memory and the loss of a zone, and see why some sizes waste almost half of each machine.
- [Reading another cloud: AWS, Azure and Google Cloud side by side](./choosing-cloud-services.mdx): seven questions that open up any cloud, translation tables for the services of AWS, Azure and Google Cloud, and how to choose a provider without a points race.
- [One cloud account is not enough](./multi-account-strategy.mdx): why companies spread their systems over many cloud accounts, how to group them so that rules stay simple, and how to find a sensible number.
- [Landing zones: a new account that is safe from the first day](./landing-zones.mdx): how a prepared foundation, three kinds of guardrails and an automatic way to create accounts replace weeks of tickets, and how to introduce a rule without stopping everyone.
- [Moving to the cloud: what the company has to settle](./cloud-adoption-frameworks.mdx): cloud adoption frameworks are long lists of what companies forget. Learn what AWS, Microsoft and Google offer, and how to turn one into a page with owners and dates.
- [Well-architected frameworks: review a system with a list of questions](./well-architected-frameworks.mdx): what the frameworks of AWS, Microsoft and Google ask about a system, how to run a review that ends in a few finished repairs, and how to keep the vendor out of the answers.

## Containers and Kubernetes

- [What a container really is](./containers-and-images.mdx): what Linux isolates for a container and what it still shares, how an image is built from layers, and why a tag can point to different software tomorrow.
- [Building a small and safe image](./building-container-images.mdx): how to turn a careless Dockerfile into one that builds quickly, contains only what the program needs, runs as an ordinary user and stops cleanly.
- [Kubernetes: pod, deployment, service](./kubernetes.mdx): the three objects that carry almost every application on Kubernetes, and what happens step by step after you apply them, lose a pod or lose a machine.
- [Healthy pods and safe releases](./kubernetes-health-and-rollouts.mdx): how probes, limits and release settings decide whether Kubernetes repairs your service or makes a small problem worse, with the numbers behind a rolling update.
- [How Kubernetes chooses a node](./kubernetes-scheduling.mdx): how the scheduler filters and scores nodes, why a pod can stay pending in a half-empty cluster, and how to spread copies over zones.
- [Controllers and operators in Kubernetes](./kubernetes-controllers-and-operators.mdx): how Kubernetes keeps comparing what you want with what is running, and how operators use the same loop to manage databases and certificates.
- [Networking and storage in Kubernetes](./kubernetes-networking-and-storage.mdx): how a request finds a pod, how to open a service to the internet, how to forbid all other traffic, and what happens to a disk when its pod moves.
- [Do you need a service mesh?](./service-mesh.mdx): what a service mesh adds between your services, how it does this with or without a proxy in each pod, what it costs, and when simpler means are enough.
- [Autoscaling, and why it is always late](./autoscaling.mdx): how Kubernetes adds pods and machines when traffic grows, how to calculate what it will do, and how to survive the minutes before help arrives.
- [Choosing add-ons for Kubernetes](./cloud-native-ecosystem-tools.mdx): how to decide which tools a Kubernetes cluster needs, when to use Helm or Kustomize, and how to set rules for what may run without blocking every release.
- [eBPF, small programs inside the kernel](./ebpf.mdx): how eBPF runs checked programs inside the Linux kernel, why networking, monitoring and security tools use it, and what it asks of you.
- [WebAssembly on servers](./webassembly-on-servers.mdx): how WebAssembly runs code you do not trust inside your own service, what WASI adds, and when a container is still the better choice.

## Deliver changes

- [DevOps and small changes](./devops-lifecycle-and-source-control.mdx): why small changes that reach the shared code every day are safer than large ones, and how branches, reviews and automatic tests make that possible.
- [Feature flags](./feature-flags.mdx): how a switch in the code separates putting a program on a server from showing it to users, and why every switch needs an owner and an end date.
- [Measuring delivery](./delivery-metrics.mdx): the five delivery measures of the DORA research program, how to calculate them for one service, and how to use them without causing harm.
- [Delivery pipelines](./delivery-pipelines.mdx): how a change travels from a commit to production without hand work, why you build a program only once, and who should approve what.
- [Rolling, blue-green and canary releases](./releasing-safely.mdx): three ways to replace a running version, how much traffic a canary needs before it proves anything, and how to keep the road back open when a database changes.
- [Infrastructure as code](./infrastructure-as-code.mdx): how to describe networks, servers and databases in files, how a tool turns that description into changes, and how to avoid deleting a database by renaming it.
- [GitOps](./gitops.mdx): how a program inside the cluster keeps the running system equal to what is written in Git, and what that changes for releases, repairs and access rights.
- [Secure delivery](./secure-delivery.mdx): how to protect the pipeline that may change production, with checks that block for good reasons, access that lasts for minutes, and clear rules about who may approve.
- [Platform engineering](./platform-engineering.mdx): how an internal platform saves product teams from building the same tools again and again, what a golden path contains, and when a platform team is worth its cost.
- [Sharing one Kubernetes cluster](./sharing-a-cluster.mdx): how several teams or customers can use one cluster without disturbing or attacking each other, and when each of them should have a cluster of its own.
