---
title: "Quiz: Data engineering, analytics, and big data"
description: "Twelve self-assessment questions across three levels for data engineering and analytics, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Data engineering and analytics"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). The examples come from invented
companies: a bicycle rental, a parcel service, a concert agency. All amounts of data are assumptions.

**Questions:** 12 (4 per level)

## Level 1: Understand

**1.** A table contains 39,400 orders. All pass the checks: numbers present, quantities possible, nothing
twice. The shop counts 40,000. Which kind of check was missing? Why does a green job prove so little?

<details>
<summary>Answer</summary>

Validation looks at the rows that are there. It cannot see the 600 that are not. For that, you need
reconciliation, the comparison with a number from outside the pipeline, such as the shop's own count and
total.

A job is green if it did not crash. It is also green with zero rows. Comparing with yesterday is only half a
help, because a public holiday changes the number as well. Exactly double the expected amount suggests a
second run. A few too many or too few often suggest an error with the time zone.

([Data pipelines](../../learn/data/data-pipelines.mdx))

</details>

**2.** Many pipelines first store the raw data unchanged and calculate afterwards. What do you gain? What does
the raw copy oblige you to do? When must you change the data before you store it?

<details>
<summary>Answer</summary>

You can repair. If you find an error in the calculation in May, you correct the code and calculate again from
March. Without the raw copy, you would have to ask the source, which has perhaps long since deleted the data.

In return, this copy contains everything, names and addresses too. Only a few people may read it, and it needs
an end date. How far back you want to repair decides how long it stays. Change the data first if something
must not arrive at all, for example names that may not leave the country. Reports that read the raw data
directly are the tempting shortcut. They count repeats twice.

([Data pipelines](../../learn/data/data-pipelines.mdx) and [Warehouse, lake or lakehouse](../../learn/data/warehouses-lakes-and-lakehouses.mdx))

</details>

**3.** A customer asks for her data to be deleted. You delete the rows from a table in the data lake, and a
query no longer finds them. Why are you not finished? What do you have to know before you promise her a date?

<details>
<summary>Answer</summary>

The table is a list of files. Deleting makes a new version, and the old one still points to the file with her
rows. Anyone who may look back in time, or open the files directly, can still read them.

Add up the longest way: until the next deletion run, until the old version expires, until the cleaning job has
removed the file. That can be two weeks. If deletions are only noted beside the file, it must also be written
anew. And lineage tells you which other tables contain a copy. “The query finds nothing” is a statement about
the current version only.

([Open table formats](../../learn/data/open-table-formats.mdx) and [Data models, owners and catalogs](../../learn/data/data-modeling-and-governance.mdx))

</details>

**4.** Which of these may you add up, and across what: number of rentals, bicycles standing at a station at
midnight, share of rides without a fault? What happens if you use a dashboard to average the shares of all
cities?

<details>
<summary>Answer</summary>

Rentals may be added across everything. Bicycles at midnight may be added across stations, but not across
days, because it is mostly the same bicycles each night. The share may not be added at all.

The average of the shares gives a village as much weight as a capital city. So store the two counts, rides and
rides without a fault, and divide at the very end. This error does not look like one, since the result is a
plausible percentage. A shared definition in one place prevents each new dashboard from repeating it.

([Star schemas for reports](../../learn/data/analytics-and-dimensional-modeling.mdx))

</details>

## Level 2: Apply

**5.** A stream writes 8 GB a day into a table, every two minutes with 6 tasks. How many files is that a day,
and how large are they? What becomes slow? What do you do about it, and when?

<details>
<summary>Answer</summary>

6 × 720 = 4,320 files of less than 2 MB, and almost 130,000 after 30 days. A question about one day must open
4,320 files, each with its own request. Not the amount is the problem but the number.

A job combines small files into large ones. With a target of 256 MB, an hour of 333 MB fits into two files, so
48 a day. Choose hours that are over, or the job gets in the way of the stream. Writing every ten minutes also
helps if nobody needs it faster. Dividing the table by customer as well would make everything worse.

([Open table formats](../../learn/data/open-table-formats.mdx))

</details>

**6.** A table has 50 million rows and 30 columns of 8 bytes, over 20 months. A report adds up one column by a
second one, for one month. How much is read at most if the data is stored by row, and how much if it is stored
by column and month? When would storage by column be wrong?

<details>
<summary>Answer</summary>

By row: 50 million × 30 × 8 bytes = 12 GB, without a suitable index. By column: two columns are 800 MB, and
one month of 20 is 40 MB. That is 300 times less, even before compression.

`SELECT *` would throw the largest part of this away. Storage by column is wrong where single records are
shown or changed. One order then lies in 30 places. So most companies keep both: rows for the business, and a
copy by column for questions. Sort the copy by time, otherwise no part can be skipped.

([Why analytics stores data by column](../../learn/data/column-storage.mdx))

</details>

**7.** Carrier A delivered 4,000 parcels, 3,920 of them on time. Carrier B delivered 16,000, of which 14,400
were on time. A report shows “94% on time”. How was that calculated? What is right?

<details>
<summary>Answer</summary>

A has 98%, B 90%, and the middle is 94%. But 18,320 of 20,000 parcels were on time, and that is 91.6%. B
carries four times as many parcels, so it counts four times as much.

Keep the two counts in the table and calculate the share only at the end. The question of who is better is a
second one: does B perhaps drive to the more distant places? For that you need the grain “one row per parcel”.
From a daily total, you can never get back to it.

([Star schemas for reports](../../learn/data/analytics-and-dimensional-modeling.mdx))

</details>

**8.** A bicycle rental has 2 million rides a day. Some bicycles report late: 99% have arrived after one day,
99.9% after four. The nightly job calculates only yesterday. How many rides are missing for good? How do you
repair that, and what does it cost?

<details>
<summary>Answer</summary>

One percent, so 20,000 rides a day, arrive after the job and are never counted. If you count them on the day
they arrive, the other day's numbers become wrong instead.

Every night, calculate the last five days again: yesterday and the four before it. 2,000 rides, or 0.1%, are
then still missing. The work is five times as much as for one day, and still small compared with a year. The
job must replace each day and not add to it. Mark the last days as provisional. For the settlement with the
cities, wait longer or correct in the next month.

([Incremental processing, late data and backfills](../../learn/data/incremental-processing.mdx))

</details>

## Level 3: Architect

**9.** A job distributes 120 GB over 300 tasks. 299 are finished after a minute, the last one takes three
quarters of an hour. Your colleague wants to double the machines. What is probably going on, and what do you
do?

<details>
<summary>Answer</summary>

One key has far more data than the others. If 15% belong to it, 18 GB go to one task, while a fair share is
0.4 GB. That is 45 times as much. More machines would only add more that wait, and you pay for them.

First look at which key it is. Often it is an empty value, and then a filter is enough. If a small table is
joined, copy it to all machines, so that the large one need not travel. Otherwise split the key into 20 or
more parts and combine the results. The average time of the tasks shows nothing. Look at the slowest.

([Processing data on many machines](../../learn/data/processing-engines-and-table-formats.mdx))

</details>

**10.** A stream connects clicks on an advertisement (500 a second, 200 bytes each) with ticket sales. The job
has been getting slower for weeks. What is missing? The marketing team wants to count sales up to 14 days
after the click. What do you suggest?

<details>
<summary>Answer</summary>

A time limit is missing. Without it, the job must remember each click forever, since the sale might still
come.

With 30 minutes, it holds 900,000 clicks, or 180 MB. With 14 days, it is 605 million and 121 GB, which must be
saved and restored after each crash. It is possible, but what for? If the numbers are read once a day, a daily
job over stored files does the same more simply. If the team wants a quick picture, show the sales within 30
minutes at once and the complete number the next morning. Ask who does what with it before you choose the
technology.

([Windows and joins in a stream](../../learn/data/windows-and-stream-joins.mdx))

</details>

**11.** The order team wants to rename a column that is used by two dashboards, a forecast and a job that
finance runs once a quarter. “We will send an email on Friday and change it on Monday.” What do you suggest?

<details>
<summary>Answer</summary>

For the readers, renaming is the same as deleting. Put the new column next to the old one, name an end date,
and let everybody switch in their own time. The slowest one decides: the job of the finance team must run once
with the new column, so at least one quarter plus some days.

Who reads the old column? The log of accesses or the lineage says so, not memory. A check in the order team's
build should have refused the change and named the readers. If the unit changes too, choose a new name as
well. No tool notices when euros become cents.

([Data contracts between teams](../../learn/data/data-contracts.mdx))

</details>

**12.** A concert agency has 150 GB of tables from two systems and three analysts who know SQL. A consultant
recommends a lakehouse with three layers, streaming, and a data mesh. What do you recommend? What would change
your mind?

<details>
<summary>Answer</summary>

A managed warehouse and a nightly job. For 150 GB, no cluster is needed, and the reports are read in the
morning. Add from the start what is cheap now and expensive later: raw copies with an end date, an owner for
each table, a comparison with the sources.

A mesh solves the problem that a central team has a long queue. Three people with a short queue do not have
it. Streaming is worth it when somebody names a decision that must be made within minutes. A lakehouse becomes
interesting with much raw data and machine learning. Write these signs down. A list of modern words is no
requirement.

([Warehouse, lake or lakehouse](../../learn/data/warehouses-lakes-and-lakehouses.mdx) and [Central data team or data mesh](../../learn/data/data-mesh.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: design the [Exercise: design an analytics data lake](../design-exercises/data-lake.md) or the [Exercise: design a sale-day real-time analytics dashboard](../design-exercises/real-time-analytics.md), and calculate the number of files in your design.
- 6 to 9: read the lessons behind the answers you missed. Repeat questions 5 to 8 with the numbers of a system
  that you know.
- Under 6: start with [Data pipelines](../../learn/data/data-pipelines.mdx) and [Star schemas for reports](../../learn/data/analytics-and-dimensional-modeling.mdx). The others build on them.
