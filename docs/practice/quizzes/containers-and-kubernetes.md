---
title: "Quiz: Containers, Kubernetes, and cloud-native architecture"
description: "Twelve self-assessment questions across three levels for containers and Kubernetes, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Containers and Kubernetes"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). You need no cluster for the quiz, but
some answers are easy to try in the labs named at the end. All loads and sizes are assumptions.

**Questions:** 12 (4 per level)

## Level 1: Understand

**1.** “A container is a small virtual machine.” Name two decisions that go wrong if you believe this.

<details>
<summary>Answer</summary>

You let customers run their own programs in containers on a shared machine. But all containers use the same
kernel, and a hole in it opens the way to the neighbors. For strangers, take a virtual machine or a runtime
with a second wall.

You store uploads inside, as on a server. But the writable layer is deleted with the container, usually at the
next release. A container is an ordinary process with its own view of files, network and processes. That is
why it starts so fast. And that is why, without a memory limit, it can take everything from its neighbors.

([What a container really is](../../learn/cloud-and-platforms/containers-and-images.mdx))

</details>

**2.** A controller was switched off for ten hours. During this time, two of five pods disappeared and a
certificate became due for renewal. Nobody stored these events. Why does everything get repaired anyway?

<details>
<summary>Answer</summary>

After its restart, the controller does not ask what happened. It compares what is wanted with what is there:
five wanted, three found, so create two. Certificate due, so renew it. A missed message does no harm, because
the difference is still visible.

This works because each step can be repeated without damage. “There shall be five” may run ten times, “add
two” may not. The price is that a change takes effect a little later. So a release script must wait for the
result: “accepted” only means that the wish was saved.

([Controllers and operators in Kubernetes](../../learn/cloud-and-platforms/kubernetes-controllers-and-operators.mdx))

</details>

**3.** You add a first network policy to a namespace. It selects all pods and allows nothing. At once, even
calls that you have just allowed between two pods fail. What have you forgotten? And how do you know that the
policy does anything at all?

<details>
<summary>Answer</summary>

Probably the name lookup. The pods may not reach the DNS service, so they cannot find any address. Allow port
53 for UDP and TCP. Also check both ends: the caller must be allowed to send, and the called one to receive.

Policies only add permissions. There is no order and no “deny” line, unlike in many firewalls. Whether the
policy works depends on the network plugin. If it does not know policies, Kubernetes stores the file and lets
everything through. So test a connection that must fail, and repeat that automatically.

([Networking and storage in Kubernetes](../../learn/cloud-and-platforms/kubernetes-networking-and-storage.mdx))

</details>

**4.** The database was slow for two minutes. After that, all pods of the shop had been restarted, and the
outage lasted for twenty. What was probably wrong with the health check? What should each of the two checks
ask?

<details>
<summary>Answer</summary>

The liveness check also asked the database. When it answered “no”, Kubernetes killed healthy programs. Their
restart threw away open requests and brought a rush of new connections to a database that was already
struggling.

Liveness asks only: “Is this program stuck so badly that a restart helps?” Readiness asks: “Can this pod take
requests now?” A “no” there only keeps traffic away. Even there, be careful with things that all pods share,
because otherwise all of them say “no” at the same moment. A thorough check sounds like the safer one. Here it
was the cause.

([Healthy pods and safe releases](../../learn/cloud-and-platforms/kubernetes-health-and-rollouts.mdx))

</details>

## Level 2: Apply

**5.** A team builds an image 30 times a day. The recipe copies all files first and then installs the
libraries, which takes 80 seconds. Copying takes 2. How much time does another order save? The image also
contains a compiler and a deleted password file. What do you change?

<details>
<summary>Answer</summary>

Today, each build takes 82 seconds, in total 41 minutes a day. If you copy only the list of libraries first,
install, and copy the code last, most builds take 2 seconds, so one minute a day. The cache helps only up to
the first line that has changed.

Build in one image and copy the result into a second one without a compiler. The password is still in an older
layer. Deleting hides it and does not remove it. So change the password, not only the recipe. Next time, mount
the secret for this one step.

([Building a small and safe image](../../learn/cloud-and-platforms/building-container-images.mdx))

</details>

**6.** A service needs 1,000 requests a second. Five pods run, and each can handle 220. During a release, the
default settings apply. Is there enough capacity? The namespace has a quota for five pods. What happens then?

<details>
<summary>Answer</summary>

25% of 5 is 1.25. One pod may be missing (rounded down), and two may be added (rounded up). In the worst
moment, four pods are ready and handle 880. That is too little.

Set “at most missing” to 0. Then the new pods must come first, and there may be up to seven at once. With a
quota for five, none can start, and the release hangs. So the quota needs room for seven. You notice this only
if an alarm looks for missing pods, because the deployment itself is accepted. Taking the average load instead
of the peak would have hidden all of this.

([Healthy pods and safe releases](../../learn/cloud-and-platforms/kubernetes-health-and-rollouts.mdx) and [Sharing one Kubernetes cluster](../../learn/cloud-and-platforms/sharing-a-cluster.mdx))

</details>

**7.** Pods get their addresses from the cloud network. Each zone has 1,024 addresses. Each node takes 64 for
pods and one for itself. How many nodes fit? You will need 18 for each zone. What are the ways out?

<details>
<summary>Answer</summary>

1,024 ÷ 65 = 15.75, so 15 nodes, and some addresses are always reserved by the provider. For 18 nodes you need
1,170.

Take the next larger range with 2,048, or reserve fewer addresses for each node if only a few pods run there.
Or use a separate network for the pods that exists only in the cluster. Then systems outside see the node and
no longer the pod. The error does not show up in the monitoring of processors: there is room, and still new
pods do not start. Changing the range later is much work, so calculate before the first node.

([Networking and storage in Kubernetes](../../learn/cloud-and-platforms/kubernetes-networking-and-storage.mdx))

</details>

**8.** Three pods serve 150 requests a second. Each can manage 100, and the target is 50%. Then 900 arrive at
once. How many rounds does the autoscaler need until there are enough? What do you do if every round takes a
minute and a half?

<details>
<summary>Answer</summary>

It sees at most 100%, no matter how much too much arrives. So it can only double: 3 × 100 ÷ 50 = 6, then 12.
Twelve can serve 1,200, so two rounds, about three minutes with errors. Later it goes to 18, because twelve
pods at 75% are still above the target.

A shorter start time helps in every round. If you know when the wave comes, raise the minimum before it. If
you do not, pay for a higher minimum, nine pods or more. For the rest, refuse some requests early so that the
others work. A larger maximum changes nothing here. The limit was never reached.

([Autoscaling, and why it is always late](../../learn/cloud-and-platforms/autoscaling.mdx))

</details>

## Level 3: Architect

**9.** New pods stay “pending”. The dashboard says that the 12 nodes are 33% busy. The operations team wants
to buy four more nodes. What do you look at first?

<details>
<summary>Answer</summary>

At the reservations. Each node offers 3.5 vCPUs, 42 together. If the pods have asked for 41, the cluster is
full, even if they really use 14. The scheduler looks at the requests and not at the work.

`kubectl describe pod` says what was missing. Measure what the pods use at the peak, and lower the requests
with some room left. Perhaps no purchase is needed. But also look at other reasons: a pod that is larger than
any gap, or a zone rule that cannot be met. If you remove the requests completely, everything fits, and then a
node collapses under too many pods.

([How Kubernetes chooses a node](../../learn/cloud-and-platforms/kubernetes-scheduling.mdx) and [How many machines, and how large?](../../learn/cloud-and-platforms/sizing-machines.mdx))

</details>

**10.** A team wants to run its own database in the cluster, one pod with a disk from the cloud. “If a node
fails, Kubernetes starts it again.” What do you ask the team?

<details>
<summary>Answer</summary>

If a node fails, that is true after some minutes, as long as there is room in the same zone. If the zone
fails, the pod waits, because the disk cannot be reached from elsewhere. So who copies the data into another
zone? Kubernetes does not.

Then ask about backups, a tested restore, updates, and who gets up at night. And what happens to the disk if
somebody deletes the claim? An operator can take on much of it, but the team must understand it. For an
ordinary relational database, a managed service is usually the better start. For a cache whose content can be
lost, the pod is fine.

([Networking and storage in Kubernetes](../../learn/cloud-and-platforms/kubernetes-networking-and-storage.mdx) and [Controllers and operators in Kubernetes](../../learn/cloud-and-platforms/kubernetes-controllers-and-operators.mdx))

</details>

**11.** A policy program checks the signature of each image before a pod may start. One night, all its copies
are down. Should pods then start without a check, or not at all?

<details>
<summary>Answer</summary>

It depends on the rule. A rule that protects against foreign code should refuse. A rule about missing labels
may let things through.

But refusing has a sharp edge: if nodes fail that same night, nobody can start replacements, perhaps not even
the policy program itself. So run several copies on different nodes, leave out its own namespace and those of
the system, and set a short time limit. Let an alarm ring as soon as it does not answer. For simple rules, use
what is built into Kubernetes, since nothing can fail separately there. Introduce each rule first as a record
only, then as a warning.

([Choosing add-ons for Kubernetes](../../learn/cloud-and-platforms/cloud-native-ecosystem-tools.mdx))

</details>

**12.** Seven services of one team call each other a little and a managed database a lot. The architect wants
a service mesh for encryption and repeats. In the code, each call already makes three attempts. What do you
advise?

<details>
<summary>Answer</summary>

No mesh for now. It would protect a few short paths and not the most important one, because the way to the
database leaves it. Network policies, encryption at the entrance and an encrypted database connection are
enough, with much less to look after.

And the repeats would multiply. If the mesh also tries three times, one call can become nine, just when the
called service is in trouble. Repeat in one place only. With 40 services of several teams and a rule that
every path must be encrypted, the answer would be different. Then somebody must have the time to look after
the mesh. It would begin with one proxy on each node, not in each pod.

([Do you need a service mesh?](../../learn/cloud-and-platforms/service-mesh.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: read how a whole platform fits together in [Internal platform on Kubernetes](../../case-studies/enterprise-kubernetes-platform-with-gitops.mdx).
- 6 to 9: read the lessons behind the answers you missed, then do [Lab 12: Deploy a small application to local Kubernetes](../labs/lab-12-local-kubernetes-deployment.md). Delete a pod there and empty a node.
- Under 6: start with [What a container really is](../../learn/cloud-and-platforms/containers-and-images.mdx)
  and [Kubernetes: pod, deployment, service](../../learn/cloud-and-platforms/kubernetes.mdx). The simulator in
  [How Kubernetes chooses a node](../../learn/cloud-and-platforms/kubernetes-scheduling.mdx) also helps with
  question 9.
