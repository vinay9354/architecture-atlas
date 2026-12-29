---
title: "Quiz: Database, storage, and caching architecture"
description: "Twelve self-assessment questions across three levels for databases, storage, and caching, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Databases and storage"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). Where the behavior depends on the
product, the answers mean PostgreSQL. The numbers are assumptions.

**Questions:** 12 (4 per level)

## Level 1: Understand

**1.** There is an index on the column `status`, and still the database reads the whole table. Name two good
reasons and one bad one.

<details>
<summary>Answer</summary>

Good: nearly all rows have the status that you ask for. Then jumping back and forth between index and table
costs more than reading once from start to end. Or the table is tiny.

Bad: the statistics are old, for example right after a large import, and the database expects the wrong number
of rows. Another frequent cause is a function in the condition. An index on `email` does not help with
`lower(email)`. First look at the plan and compare expected and actual rows. An index on each column “to be
safe” makes every write slower, and it does not replace one on two columns together.

([Indexes and query plans](../../learn/data/indexes-and-query-plans.mdx))

</details>

**2.** In a document database, a recipe shall contain its ingredients and also all its comments. Why is that
right for the one and wrong for the other?

<details>
<summary>Answer</summary>

The ingredients are always read with the recipe, there are few of them, and they have no meaning alone. One
read brings everything.

Comments have no limit. Every view would load all of them to show five, and at some point the document reaches
its largest permitted size and refuses the next one. So keep them in a collection of their own, and copy the
newest five into the recipe if you like. Ask in each case: is it read together, how many can there be, does it
change by itself? Building the same tables as in a relational database would be the other extreme. Then your
program must join them itself.

([NoSQL databases: key-value, document and wide-column](../../learn/data/nosql-databases.mdx))

</details>

**3.** You take a snapshot of the disk of a running database. Can you start the database from it? Why is this
still not a backup?

<details>
<summary>Answer</summary>

Usually yes. A snapshot looks as if somebody had pulled the plug, and a database with a log is built for that.
The log must be part of it. If data and log are on two disks, both snapshots must show the same moment. A slow
copy of the files with an ordinary command is something else. The first file is then older than the last.

It is not a backup because it is usually in the same account. Whoever deletes the disk can delete it too. And
you only get back to the moments at which you made one. For a failed update this evening, it is just right.

([Snapshots, old versions and lifecycle rules](../../learn/data/snapshots-and-lifecycle.mdx) and [Backups that can be restored](../../learn/reliability-and-operations/backups.mdx))

</details>

**4.** When a price changes, should the program put the new price into the cache or delete the entry? Why do
you need an expiry time as well?

<details>
<summary>Answer</summary>

Delete it. Two changes can overtake each other: the later price is saved first in the cache, and the earlier
one overwrites it. If both only delete, the next reader loads what the database says. First save, then delete,
not the other way round.

The expiry time catches what nobody thought of: the nightly import, the repair by hand, a delete that got
lost. Choose it by asking: “How old may this be before it hurts someone?” For the payment itself, the answer
is zero, so read the database there. A cache from which nothing expires is right for months, and then wrong
for an equally long time.

([Caching](../../learn/data/caching.mdx))

</details>

## Level 2: Apply

**5.** A web service grows to 30 copies on busy days, each with 8 database connections. There are also 4
workers with 5 each and 10 connections for people. The database allows 200. When does it fail? 600 queries of
4 ms arrive per second. How many connections are really busy?

<details>
<summary>Answer</summary>

30 × 8 + 20 + 10 = 270. So it fails on the busiest day, when the service has grown, and not in the test.

Really busy are 600 × 0.004 = 2.4 on average. Even with much room for waves, 20 or 30 would do. So give each
copy fewer connections or put a pooler in between. If it returns them after each transaction, settings that
belong to a connection no longer work, so test that. Raising the limit to 500 is the obvious way. It only
moves the waiting from in front of the database into it.

([Running a relational database](../../learn/data/running-a-relational-database.mdx))

</details>

**6.** Query A takes 30 ms and runs 400 times a second. Query B takes 20 seconds and runs once an hour. Which
do you look at first? A page with 80 entries needs 162 ms, although each of its queries takes only 2 ms. What
is going on?

<details>
<summary>Answer</summary>

A causes 400 × 0.03 = 12 seconds of work in each second. B is only annoying for the person who waits for it.
So take A, although nobody complains about it.

162 ÷ 2 = 81 queries: one for the list, and one more for each entry. No single one appears in the list of slow
queries. One query for all 80, or a join, takes a few milliseconds. Count the queries of a page, not only
their duration. An index would hardly change anything here. Each query is already fast, and the time is spent
on the way back and forth.

([Indexes and query plans](../../learn/data/indexes-and-query-plans.mdx))

</details>

**7.** In a key-value store, a shop has 20,000 orders of 2 KB each, 50 of them open. A page shows the open
ones by filtering all orders of the shop. How much is read? How do you do it better?

<details>
<summary>Answer</summary>

The filter works only after reading. So 40 MB are read to show 100 KB, 400 times too much, and you pay for
what was read.

Build an index that contains only open orders: a field such as “open since” is present only as long as the
order is open, and the index is sorted by it. When the order is finished, the program removes the field. The
price: more writes, and the index is a moment behind. In a test with 30 orders, the filter looks perfect. So
compare how many entries were read and how many returned. The status as a key would gather all open orders of
all shops in one place.

([Modeling by access pattern](../../learn/data/modeling-by-access-pattern.mdx))

</details>

**8.** 200 shops have opening hours that are read 1,000 times a second. Each entry is valid for 20 seconds.
How many reads reach the database? Why does the same cache do nothing for a page on which each customer sees
their own parcel four times a day?

<details>
<summary>Answer</summary>

At most 200 ÷ 20 = 10 a second, so 99% are answered by the cache. This assumes that only one request loads an
expired entry.

For the parcels, each key is read again only hours later, and by then it has long expired. The total number of
reads does not matter. What matters is how often the same key is read within its time. A longer time would
show an old status, so it is no way out. There, a good index helps more. And test what happens when the cache
is empty: can the database bear 1,000 a second?

([Caching](../../learn/data/caching.mdx))

</details>

## Level 3: Architect

**9.** A course has 20 places. The program counts the bookings, sees 19, and inserts one. In the test, that
works. In September, there are 22 participants. Why? Name two repairs and one that does not help.

<details>
<summary>Answer</summary>

Two requests counted 19 at the same time, and both inserted. In between, nobody was stopped, even though both
ran in a transaction. The default level does not check whether something you have read has changed.

Repair one: keep the number of free places in the row of the course, and reduce it in one statement only if it
is above zero. Then look at how many rows changed. Repair two: lock the row of the course before counting, or
use the strictest level and repeat after an error. Counting twice does not help, nor does a faster server. The
gap gets smaller and the error rarer, and then it is harder to find.

([Transaction isolation and row versions](../../learn/data/isolation-and-mvcc.mdx))

</details>

**10.** A column in a table with 30 million rows shall be replaced by two new ones. The service must not stop.
Plan it. How long does filling take in portions of 2,000 rows with 0.3 seconds each?

<details>
<summary>Answer</summary>

Add the new columns, empty. Release a program that writes both forms and still reads the old one. Fill the old
rows: 15,000 × 0.3 = 4,500 seconds, or 75 minutes. Compare. Then read the new ones, and only later stop
writing the old one. Delete the old column in a release of its own.

Up to the last step, you can go back at any time, because old and new programs run side by side during every
release. A single command for all rows would hold its locks until the end. Even the short command at the
beginning can block if a long query is running, so give it a time limit.

([Running a relational database](../../learn/data/running-a-relational-database.mdx))

</details>

**11.** A service writes 40 GB of logs a day. They are searched for 30 days, and the contract demands a year.
The cheap class costs a quarter. Compare “keep everything in the normal class for a year” with a better plan.
What do you check before you switch the rule on?

<details>
<summary>Answer</summary>

A year in the normal class is 14,600 GB. With 30 days normal and 335 days cheap, it is 1,200 + 13,400 ÷ 4 =
4,550, so 69% less.

Check whether “delete” really deletes. If old versions are kept, they stay on the bill and in the storage. Are
the files large enough, or do the fees for moving and the smallest sizes eat up the saving? How long does it
take to get something back from the cheap class, and what does it cost? And do the logs contain names? Then
there is also a date by which they must be gone. Try the rule on one folder first.

([Snapshots, old versions and lifecycle rules](../../learn/data/snapshots-and-lifecycle.mdx) and [Storage: blocks, files and objects](../../learn/data/storage.mdx))

</details>

**12.** An app stores 3 million measurements a day, 300 bytes each, for two years. Deleting old ones takes
hours each night. The team wants to distribute the table over four servers. What do you suggest?

<details>
<summary>Answer</summary>

3 million a day are 35 a second and 0.9 GB. In two years, that is about 660 GB. One server can hold that. The
problem is the deleting, not the size.

Divide the table inside the server by month. Dropping an old month takes a moment, and queries for last week
skip the rest. The price: a query without a date searches all 24 pieces, and somebody must create next month's
piece in time. Distributing over servers costs joins, simple transactions and quiet nights. It is right when
the writes are too much for the largest server. “We will grow” is no measurement. Write down the number at
which you will think again.

([Beyond one ordinary database](../../learn/data/advanced-databases.mdx) and [Modeling time series and places](../../learn/data/time-series-and-geospatial-modeling.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: design the [Exercise: design a distributed cache](../design-exercises/distributed-cache.md), or read [How databases store data on disk](../../learn/data/storage-engines.mdx) and explain question 12 again with what you learned.
- 6 to 9: read the lessons behind the answers you missed. [Lab 06: Database indexing and query plans](../labs/lab-06-indexing-and-query-plans.md) and [Lab 02: Add a cache and compare hit/miss behavior](../labs/lab-02-cache-hit-and-miss.md) let you measure the answers to questions 1 and 8.
- Under 6: start with [Relational databases: tables, keys and joins](../../learn/data/relational-databases.mdx), then [Indexes and query plans](../../learn/data/indexes-and-query-plans.mdx). [Lab 05: Reproduce a race condition and fix it with synchronization](../labs/lab-05-race-condition.md) shows the error of question 9.
