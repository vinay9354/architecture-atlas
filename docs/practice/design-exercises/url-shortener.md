---
title: "Exercise: design a URL shortener"
description: "Design a service for short links: how codes are made, which redirect to send, what to cache, how to count clicks and how to stop abuse. With hints, a rubric and a full case study to compare with."
sidebar_label: "Exercise: URL shortener"
level: intermediate
minutes: 45-60
checked: 2026-12-29
---

A URL shortener looks like a single table and a redirect. Your task is to find what that hides. This is a good first exercise, because the system is
small enough to calculate all of it.

## The problem

Quillo is a fictional company. Its customers paste a long web address and get a short one, such as `https://qil.example/aB3x9Kq`. They print it on
posters, put it into messages and share it on social media. Whoever opens it is sent on to the long address, and Quillo counts the click.

Paying customers see their clicks per day, can choose their own name for a link, and can set an end date. The safety team must be able to switch off
a link quickly when somebody reports it as spam or as a fake page.

Design the service that creates short links, sends visitors on, and counts. The company and all numbers are assumptions.

## Your task

**Time:** 45 minutes, alone. See [how to work](./index.md#how-to-work-on-an-exercise). Produce:

- an estimate of the load, the storage and the number of servers;
- a diagram of the parts;
- the API for creating and opening a link;
- a data model;
- a way to make codes, with a calculation of how often two are equal;
- a list of failures, and what a visitor notices of each.

## Requirements

What it does:

1. A signed-in customer submits a long address and gets a short link. You decide how many characters the code has.
2. Anybody who opens the link is redirected.
3. Paying customers may choose a name, if it is free.
4. A link may have an end date. After that, it no longer redirects.
5. The owner sees the clicks per link and day.
6. The owner or the safety team can switch a link off.

How well it does it:

| Quality | Target |
|---|---|
| Time for a redirect, measured at our servers | 50 ms for 99 of 100 |
| Availability of redirects | 99.95% a month |
| Availability of creating links | 99.9% a month |
| Links lost after they were confirmed | None |
| Delay of the statistics | At most 10 minutes; 0.1% of clicks may be lost |
| A link that was switched off stops working | Within 1 minute |
| Single clicks with details | Deleted after 90 days |
| Codes | Knowing some of them must not help to guess others |

### Questions to ask first

Write down your own questions before you open the list. A good candidate asks most of these.

<details>
<summary>Questions and answers</summary>

- **Can the destination of a link be changed?** No.
- **Must the same long address always give the same code?** No. Each creation gets its own code and its own statistics.
- **How long do links live?** Until their end date, or until they are switched off. Plan the storage for five years.
- **Do some customers need a permanent redirect, for search engines?** Yes, a few.
- **Where are the visitors?** On one continent. One region is enough at the start.
- **Can customers use their own domains?** Not now.

</details>

## Numbers to assume

| Assumption | Value |
|---|---|
| New links a month | 10 million |
| Opens for each link | 100 |
| Peak factor in the evening, and again for a campaign | 3, and 3 |
| Size of a stored link | 500 bytes, plus 30% for indexes |
| Size of a recorded click | 100 bytes |
| Traffic for one open, with its new connection | 5 KB |
| Opens that a cache can answer, if it keeps links for a day | 85% |
| Size of a link in the cache | 300 bytes |
| One redirect server, at 70% of its processor | 1,000 opens per second |
| One copy of the database | 1,500 lookups per second |

## Hints

<details>
<summary>Hint 1: where does the effort go?</summary>

Compare how often links are created and opened. Which of the two must be fast and always work, and which can be slower? What is the least that the
redirect has to know about a link? Which other parts can fail without anybody noticing at the poster?

</details>

<details>
<summary>Hint 2: how long is a code, and what if two are equal?</summary>

Count the possible codes with 6, 7 and 8 characters from 62 letters and digits. Then compare them with the links of five years, once for storing and
once for somebody who tries codes at random. Which part of the system can notice that a code already exists, even if two programs draw it at the same moment?

</details>

<details>
<summary>Hint 3: what do others remember?</summary>

Your caches are not the only ones. What may a browser keep after a 301, and what after a 302? What does that do to the statistics, and to a link that
must stop within a minute? Since a destination never changes, in which case is an old copy wrong at all?

</details>

<details>
<summary>Hint 4: the bad evening</summary>

One link gets 4,000 opens per second. The cache node that holds it dies. Calculate what reaches the database. Then find the smallest change that keeps this
number low.

</details>

## Compare your answer

Now read the case study [URL shortener](../../case-studies/url-shortener.mdx). It solves this problem with the same numbers. It is one good answer, and not the only one.
Where yours differs, look at its table of decisions and say what your choice costs.

## Rubric

| Area | Weak answer | Strong answer |
|---|---|---|
| Requirements | Starts to draw at once | Asks about changes, end dates and statistics; names targets for time and availability |
| Estimate | No numbers | Average and peak for creating and opening, storage with indexes, size of the cache, servers for a failed data center |
| Making codes | “Use a hash”, without a plan for equal codes | Compares two ways, calculates how often codes are equal, and lets the database refuse the second one |
| Redirect | Picks 301 without a reason | Explains what each choice does to statistics and to switching off a link |
| Cache | “Add a cache” | Says how long copies live, how a switched-off link gets past them, and what happens without the cache |
| Counting | Changes a counter before the visitor is sent on | Counts later, says how much may get lost, and avoids counting twice |
| Abuse | Not mentioned | Checks destinations at the start and again later, limits new accounts, calculates how fast codes can be guessed |
| Failures | “Everything has a copy” | Says for each failure what happens to opening, creating and statistics |
| Trade-offs | One option, shown as the only one | Names what would make another choice better |

## Go further

1. **Three regions.** Links are created and opened in all of them. How do you keep codes unique without asking another region each time?
2. **A hundred times the load.** What happens to the length of the code, and which part of your design gives way first?
3. **Customers' own domains.** Plan how certificates are issued and renewed, how a request finds its customer, and what happens if the customer's domain is set up
   wrongly.
4. **Live statistics.** Clicks must be visible within 5 seconds during a campaign.

## Lessons that help

- [The design method](../../learn/system-design/design-method.mdx) and [capacity estimation](../../learn/system-design/capacity-estimation.mdx)
- [Unique IDs](../../learn/system-design/unique-ids.mdx)
- [Caching](../../learn/data/caching.mdx), and [cache tiers and hot keys](../../learn/system-design/cache-tiers-and-hot-keys.mdx)
- [API design](../../learn/software-and-apis/api-design.mdx)
- [Rate limiting](../../learn/system-design/rate-limiting.mdx), or its [exercise](./rate-limiter.md) as your next one
