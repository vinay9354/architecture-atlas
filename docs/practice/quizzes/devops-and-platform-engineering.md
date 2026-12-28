---
title: "Quiz: DevOps, DevSecOps, CI/CD, IaC, and platform engineering"
description: "Twelve self-assessment questions across three levels for DevOps and platform engineering, with hidden answers and links back to the pages."
sidebar_label: "Quiz: DevOps and platform engineering"
level: mixed
minutes: 25-35
checked: 2026-12-18
---

Twelve questions in three levels. Write your answer before opening the hidden one; every answer links
to the page that covers it. The questions use AtlasMart's delivery setup from the [DevOps](../../learn/cloud-and-platforms/devops.md) pages:
trunk-based development with about 10-minute CI, a 5% → 25% → 100% canary for the Tracking API, 92
IaC states across 32 accounts, the SLSA Build L3 hardening plan, and the "new service" golden path.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** A Git commit id is a hash of the commit's content and ancestry. What does it prove, what does it
not prove, and what follows for a credential that was committed and then deleted in a later commit?

<details>
<summary>Answer</summary>

It proves integrity: the exact tree and the whole history behind it, since changing any ancestor
changes every descendant's id. It does not prove identity, because author fields are free text;
attribution needs signed commits or the server's record of who pushed. A deleted file still lives
in old blobs in every clone, so the credential must be revoked; scrubbing history is secondary.
([DevOps lifecycle and source control](../../learn/cloud-and-platforms/devops-lifecycle-and-source-control.md))

</details>

**2.** Compare rolling, blue-green, and canary deployments by how many users the new version first
reaches and how fast each rolls back.

<details>
<summary>Answer</summary>

Rolling replaces instances in batches, so first exposure is one instance's share (about a third of
traffic with 3 replicas) and rollback is another roll, in minutes. Blue-green switches all traffic
to a full new stack at once, so exposure is 100% at the switch, but switching back takes seconds.
Canary sends a small weighted share (1-5% typical) and compares it with the stable version; rollback
is setting the weight to zero, in seconds. All three need data compatible with both versions.
([CI/CD pipeline design and deployment strategies](../../learn/cloud-and-platforms/delivery-pipelines.md))

</details>

**3.** In AtlasMart's IaC pipeline, why does the plan job use a read-only role, and why does the apply
job apply the saved, reviewed plan rather than planning again?

<details>
<summary>Answer</summary>

The plan runs automatically on every push to a pull request, including unreviewed code, so it gets
a role that can read but not change the account; write credentials appear only after review and
merge. Applying the saved plan guarantees that what runs is what was reviewed. If state changed in
between, the tool refuses the stale plan and the pipeline re-plans. Saved plan files contain
sensitive values in clear text, so they are protected like state.
([Infrastructure as Code](../../learn/cloud-and-platforms/infrastructure-as-code.md))

</details>

**4.** A golden-path template can copy files once ("scaffold and forget") or reference shared pieces.
What goes wrong with the first over time, and which parts should a good path scaffold versus
reference?

<details>
<summary>Answer</summary>

Copied files drift: years later, forty repositories hold forty pipeline variants that no one can
upgrade from one place. Referencing shared, versioned pieces (pipeline definition, base image,
Kustomize base, telemetry library) keeps them upgradeable, at the cost of versioning discipline.
Scaffold what the team will change (application code); reference what it should not (pipeline,
policy, base manifests).
([Platform engineering](../../learn/cloud-and-platforms/platform-engineering.md))

</details>

## Level 2 — Apply

**5.** Using the page's conflict model 1 − (1 − q)^(r × d) with r = 11 merges per day and q = 1%,
compute the chance that a 3-day branch meets at least one conflicting merge and the expected number,
and compare it with a 1-day branch.

<details>
<summary>Answer</summary>

Exposure r × d = 11 × 3 = 33 merges. 1 − 0.99³³ ≈ 1 − 0.718 = about 28%; expected conflicting
merges 33 × 0.01 = 0.33. A 1-day branch: 1 − 0.99¹¹ ≈ 10.5% and 0.11. The model understates the
gap, because longer branches also carry more change (q grows) and late conflicts are harder to
resolve, and semantic conflicts follow the same exposure.
([DevOps lifecycle and source control](../../learn/cloud-and-platforms/devops-lifecycle-and-source-control.md))

</details>

**6.** The Tracking API's 25% stage needs at least 18,130 canary requests and at least 30 minutes.
How long do the requests take at the 210 reads/s design peak and at the 13.9 reads/s daily average,
and which condition decides when the stage can advance in each case?

<details>
<summary>Answer</summary>

Design peak: 210 × 0.25 = 52.5/s, so 18,130 ÷ 52.5 ≈ 345 s, about 5.8 minutes; the 30-minute floor
decides. Daily average: 13.9 × 0.25 = 3.475/s, so 18,130 ÷ 3.475 ≈ 5,217 s, about 87 minutes; the
request count decides. Detection depends on requests, not minutes, which is why the gates are
written in requests and why off-peak canaries run longer.
([CI/CD pipeline design and deployment strategies](../../learn/cloud-and-platforms/delivery-pipelines.md))

</details>

**7.** AtlasMart adds a ninth product team with dev, staging, and prod accounts, each with the usual
three states. Using the page's resource assumptions (135 per product team's workload account, 75 for each of
the platform team's 3 accounts, 14 platform states of 80), recompute the state count, the estate size, one-state refresh time at 0.05 s per resource, and
tracking prod's workload share.

<details>
<summary>Answer</summary>

Product-team workload accounts 9 × 3 = 27, states 27 × 3 + 3 × 2 + 14 = 101, accounts 27 + 3 + 5 =
35. Resources 27 × 135 + 3 × 75 + 14 × 80 = 3,645 + 225 + 1,120 = 4,990. A single monolithic state
would refresh 4,990 × 0.05 ≈ 250 s, about 4 minutes, per plan; tracking prod's workload state stays
60 × 0.05 = 3 s. One bad apply there touches 60 ÷ 4,990 ≈ 1.2% of resources and 1 of 35 accounts
(about 2.9%).
([Infrastructure as Code](../../learn/cloud-and-platforms/infrastructure-as-code.md))

</details>

**8.** Today's AtlasMart pipeline has persistent shared runners, provenance written by each team's
own script step, and a long-lived signing key readable by any step. Which SLSA Build level is it at,
which requirements does it miss, and which changes close them?

<details>
<summary>Answer</summary>

Build L1: provenance exists and the runners are platform-hosted, but provenance is neither
authentic (L2) nor unforgeable (L3), because a team step writes it and every step can read the key;
and builds are not isolated (L3), because runners and caches are shared. C2 (a platform-owned job
generates provenance from the output digest and signs it keylessly; the key is revoked) closes
authentic and unforgeable. C1 (a fresh runner per job, per-repository caches) closes isolation.
([DevSecOps and secure delivery](../../learn/cloud-and-platforms/secure-delivery.md))

</details>

## Level 3 — Architect

**9.** A team wants to move to trunk-based development next sprint, but its CI takes 25 minutes and
fails at random about once a day. What does a strong answer recommend, and in what order?

<details>
<summary>Answer</summary>

Decision: move, but fix CI first. Trunk-based development on a slow, flaky build fails within
weeks, because a red trunk blocks everyone and slow feedback pushes people back to batching. Order:
make CI fast and trustworthy (fix or quarantine flaky tests, aim for about 10 minutes), protect
trunk with a 2-day branch rule and branch-age reporting, add release flags with owners and expiry,
stop cutting release branches after a clean month, then automate promotion with canary gates,
lower tiers first. What would change it: several supported released versions, where release
branches still fit.
([DevOps lifecycle and source control](../../learn/cloud-and-platforms/devops-lifecycle-and-source-control.md))

</details>

**10.** Should the Tracking API move from one human approval before production to continuous
deployment? What does a strong answer contain?

<details>
<summary>Answer</summary>

Decision: possible once the gates are trusted, not before. Drivers: the approval adds a median 15
minutes to every change and checks evidence the gates already produce; the canary aborts
automatically and, with 80% power, catches 5× and 10× regressions at the 5% stage and a doubling
at 25%. Limits: much smaller rises (0.05% to 0.06%) slip past every stage, so SLO burn-rate alerts remain the backstop;
tier 1 may need a recorded second person. Trade-off: removing a human check against lead time.
What would change it: a per-change approval requirement, or unreliable production signals.
([CI/CD pipeline design and deployment strategies](../../learn/cloud-and-platforms/delivery-pipelines.md))

</details>

**11.** A security lead wants every SAST, SCA, and DAST finding to block merges. Argue where each check
should run and what should block.

<details>
<summary>Answer</summary>

Decision: block only on high-confidence, actionable findings: secrets, high-severity IaC findings,
known-exploited or critical reachable dependency issues, and tuned SAST rules. Run DAST nightly
against staging, ticketing findings and blocking promotion only for critical ones; re-run SCA
daily against deployed versions. Drivers: untriaged noise teaches developers to ignore results,
and slow checks push teams into big, risky batches. Add exceptions with an owner and an expiry, and
extend right with admission and runtime detection. What would change it: noisy rules once tuned.
([DevSecOps and secure delivery](../../learn/cloud-and-platforms/secure-delivery.md))

</details>

**12.** After the "new service" golden path ships, a director proposes mandating it for all 40
services and adopting a developer portal this quarter. What does a strong answer contain?

<details>
<summary>Answer</summary>

Decision: do not mandate yet and do not build a portal yet. Drivers: a mandate gets compliance, not
use, and hides whether the path is good (adoption alone is a poor grade); eight teams fit a catalog
file per repository. Instead, earn adoption toward the 30-of-40 target and track time from request
to first deploy (15 days to 1), template currency, self-service rate, satisfaction, and DORA per
service, never per person. What would change it: regulated controls needing uniformity (mandate
those parts), or dozens of teams unable to find owners and templates (portal).
([Platform engineering](../../learn/cloud-and-platforms/platform-engineering.md))

</details>

## Scoring yourself

- 10-12 explained without opening the answers: move on to the next domain, and build the GitOps loop
  in [Lab 13](../labs/lab-13-gitops-reconciliation.md) if you have not yet.
- 6-9: reread the pages linked in the answers you missed, then do
  [Lab 15](../labs/lab-15-infrastructure-module-and-static-checks.md) to practise the static, scan,
  and plan-based IaC checks.
- Under 6: start again from
  [DevOps lifecycle and source control](../../learn/cloud-and-platforms/devops-lifecycle-and-source-control.md),
  then deploy a service locally with [Lab 12](../labs/lab-12-local-kubernetes-deployment.md).
