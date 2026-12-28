---
title: "Quiz: Advanced and emerging architecture"
description: "Twelve self-assessment questions across three levels for advanced and emerging architecture, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Emerging architectures"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). The questions come from the special
fields: real time, edge, search, calculating with protected data, shared records and recovery after an attack. All
numbers are assumptions.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** In a list of requirements, two things must be “real time”: the display of remaining tickets and the
gate that pushes a parcel off a moving belt. Why are these different kinds? What does each do when it gets no
answer in time?

<details>
<summary>Answer</summary>

A ticket number that is two seconds old is still useful. That is a soft deadline: under load, show an older
value. The gate has a firm one. When the parcel has passed, the answer is worthless, so a decision without it
must be fixed in advance, for example to let the parcel go round once more.

“Real time” means in time every time, not fast. A controller that usually needs 2 ms and sometimes 400 is
useless for a brake. So ask for three numbers instead of the word: how late may it be, how often later, and
what happens then?

([Real-time systems](../../learn/enterprise-and-industry/real-time-systems.mdx))

</details>

**2.** Two companies want to count their common customers, and neither may see the other's list. They use a
protected area in a processor. What does this protect? What remains open?

<details>
<summary>Answer</summary>

While the program calculates, the operator of the computer cannot read the lists. Before that, the processor
proves which program is running, and only then do the companies hand over their keys. They must both check
this program. If it writes rows into a log, the protection is worth nothing.

The result itself remains open. If one side enters a list with only one name, the answer “1” says everything
about this person. That is a second leak, and it needs a second remedy: no answers about small groups, and
noise in the numbers.

([Computing on data that nobody may see](../../learn/enterprise-and-industry/privacy-preserving-computing.mdx) and [Statistics that protect each person](../../learn/enterprise-and-industry/differential-privacy.mdx))

</details>

**3.** A company has a good plan for the failure of its data center. Why is it not enough after a ransomware
attack? Name three assumptions that are no longer true.

<details>
<summary>Answer</summary>

First, that the backups are there. Attackers delete them before they encrypt anything, so keep them locked in
a separate account that the normal login does not open. Second, that your tools work. Login, build system and
chat may be taken over, so you need a few separate accounts and a plan on paper.

Third, that the newest backup is the right one. It may contain the back door. You need the last clean state,
and only the investigation tells you which one that is. Cleaning the old servers looks quicker, but if you
miss one door, you will start again in two weeks.

([Recovering from ransomware](../../learn/enterprise-and-industry/cyber-resilience.mdx))

</details>

**4.** Two people edit together: once a long text, once a board with cards. For each case, how do both copies
become equal again? Why should you not simply send the whole document when somebody saves?

<details>
<summary>Answer</summary>

For the board, one winner for each field is enough: whoever changes the color last wins, and moving the card
is not affected. For text, that would delete sentences. There, the server adjusts positions to earlier changes
(OT), or each letter has a fixed name and no server has to decide the order (CRDT). The second also works
after days without a network.

If the whole document is sent, the last one to save overwrites everything from the others. Use a library for
text, because the rare orders of events are the ones that break. Equal copies can still contain nonsense, so
show where the other person is writing.

([Editing together in one document](../../learn/enterprise-and-industry/collaborative-editing.mdx))

</details>

## Level 2 — Apply

**5.** A warehouse works without its line for 5 hours and stores 12 scans a second. Then the cloud accepts 40
scans a second from it, while 10 new ones arrive each second. How long does catching up take? What makes it
shorter?

<details>
<summary>Answer</summary>

The pile is 12 × 3,600 × 5 = 216,000 scans. Of the 40 a second, 10 are needed for new work, so 30 remain:
7,200 seconds, or 2 hours. Dividing by 40 is the usual error.

A faster line does not help, because the receiver is the limit. Hand in less, for example “task finished” once
and not each scan, and hand in first what others are waiting for. Limit the speed for each site, so that all
of them together do not bring down the cloud after a large failure. And tell staff that the numbers in the
cloud are old for this time.

([A site that works without the cloud](../../learn/enterprise-and-industry/sites-that-work-offline.mdx))

</details>

**6.** Eight people have a video call, and each video needs 1 Mbit/s. How much does each phone send if
everyone sends to everyone? How much does a server send if it only passes the videos on? What about 50 such
calls? Why do some calls fail in a hospital only?

<details>
<summary>Answer</summary>

Each phone would send 7 Mbit/s, which is too much for many of them. With a server, it sends 1. The server
sends 8 × 7 × 1 = 56 Mbit/s for a call and 2.8 Gbit/s for 50. So its bandwidth is what you plan first. Passing
on only the visible people saves much of it.

In a hospital, the network may block every direct path. Then a TURN server must carry the packets. If it is
missing, all tests in the office succeed, and some customers never get a connection. More delay is no way out:
above about 150 ms, people begin to interrupt each other.

([Voice and video calls with WebRTC](../../learn/enterprise-and-industry/voice-and-video-calls.mdx))

</details>

**7.** Somebody searches for “hiking boots”. The score is text score × (1 + sales ÷ 1,000). Hiking boots have
the text score 2.0 and 100 sales, rubber boots 1.2 and 1,200 sales. What comes first? What changes with the
factor 1 + 0.1 × log₁₀(1 + sales)?

<details>
<summary>Answer</summary>

Hiking boots get 2.0 × 1.1 = 2.2, rubber boots 1.2 × 2.2 = 2.64. The best seller wins, although nobody asked
for it. With the logarithm it is 2.0 × 1.20 = 2.40 against 1.2 × 1.31 = 1.57, and the order is right.

Sales should decide between good matches, not turn a poor match into a good one. Test the change with a fixed
list of real searches, and look at each group: words, codes, typing errors. One good example proves nothing.
Clicks alone mislead too, because people click on what is at the top.

([Search that finds what people want](../../learn/enterprise-and-industry/search-architecture.mdx))

</details>

**8.** A partner gets the number of buyers for a campaign, protected with ε = 0.6. In 95 of 100 cases the
noise is smaller than 3 ÷ ε. In six weeks there are 900 buyers. The partner now wants a number for each week
from the same budget. What does that mean?

<details>
<summary>Answer</summary>

For one number, the noise is at most about 3 ÷ 0.6 = 5, so half a percent of 900. For six weekly numbers, each
gets ε = 0.1, because all answers about the same people are added up. Then the noise is up to 30, with about
150 buyers a week: 20%.

That shows a rough trend at best. Offer two periods, or keep the one total. Giving each week the full 0.6
looks generous, but together it would be 3.6, and the protection would be gone. Let a program keep the account
of the budget, and tell the partner the range of the error.

([Statistics that protect each person](../../learn/enterprise-and-industry/differential-privacy.mdx))

</details>

## Level 3 — Architect

**9.** Six carriers and a shop argue about when parcels were handed over. A consultant suggests a common
blockchain. How do you decide?

<details>
<summary>Answer</summary>

Ask whether there is somebody whom all of them accept as the operator. If so, take a database in which each
side signs its own entries, with its own key. Each entry contains the fingerprint of the one before, and the
newest fingerprint goes to an outside witness. Secret changes are then noticed, and nobody can deny their own
entry.

A blockchain is worth its effort only if nobody accepts any operator. And it does not solve one problem
either: if the driver enters a wrong time, it keeps the wrong time forever. Write down what would change your
mind. The hard part is to get seven companies to cooperate, not the technology.

([Blockchain, and when a database is better](../../learn/enterprise-and-industry/blockchain-and-web3.mdx) and [Records that show every change](../../learn/enterprise-and-industry/tamper-evident-records.mdx))

</details>

**10.** After an attack, these steps are planned: open the clean environment 8 minutes, restore 120 GB at 100
MB per second, replay the log 15, install programs 25 (at the same time as the data), check 15, switch over 5.
The promise is one hour. Is it kept? What do you change?

<details>
<summary>Answer</summary>

Restoring takes 20 minutes. The data needs 20 + 15 = 35 minutes, longer than the programs. So 8 + 35 + 15 + 5
= 63 minutes, three too many.

If the nightly restore test leaves its copy in the clean environment, the 20 minutes are gone. Then the
programs are the longer branch: 8 + 25 + 15 + 5 = 53 minutes. This works only if the last clean state is newer
than this copy. And the hour begins when the investigation has released a state, which can take days. So make
two promises: one for a failure, one for an attack.

([Recovering from ransomware](../../learn/enterprise-and-industry/cyber-resilience.mdx))

</details>

**11.** A warehouse can go on for hours without the cloud. The manager wants staff to be able to do three more
things during that time: correct stock numbers, cancel orders and add new users. What do you allow?

<details>
<summary>Answer</summary>

Correct stock: yes, as a change such as “minus 2, broken”, not as a new total. Changes from both sides can be
added up afterwards; a total overwrites the other side.

Cancel orders: no. Orders belong to the cloud, which can still accept changes from the customer. The hall can
put a parcel aside and report it. New users: no, because nobody can check or withdraw rights without the
center. Whoever has signed in before can go on for some hours.

The rule behind it: each piece of data has one owner while the line is down. Using the latest time to decide
is tempting, but one wrong clock then deletes a cancellation silently.

([A site that works without the cloud](../../learn/enterprise-and-industry/sites-that-work-offline.mdx))

</details>

**12.** A shop wants to move its product page to the edge, “closer to the customer”. The customer is 90 ms
from the region and 10 ms from the edge. The page asks the database four times in a row. The database stays in
the region, 80 ms from the edge and 1 ms from the page's present place. What do you advise?

<details>
<summary>Answer</summary>

Today: 90 + 4 × 1 = 94 ms. At the edge: 10 + 4 × 80 = 330 ms. The page would be more than three times slower,
because a program should be near what it talks to most often.

Better: store the finished page at the edge, combine the four questions into one, or leave the page where it
is. The edge is right for things that need no data, such as redirects.

A server at a site of your own needs one of four reasons: work must go on without a line, the delay is too
long, there is too much data for the line, or the data must not leave. Otherwise you only get more machines to
look after.

([Edge computing](../../learn/enterprise-and-industry/edge-and-distributed-cloud.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: take a problem from the [design
  exercises](../design-exercises/index.md) and defend your design in front of a colleague.
- 6 to 9: read the lessons behind the answers you missed, and calculate the same question again with other
  numbers.
- Under 6: begin with two lessons, [Real-time systems](../../learn/enterprise-and-industry/real-time-systems.mdx) and [Edge computing](../../learn/enterprise-and-industry/edge-and-distributed-cloud.mdx). Calculate their tables
  yourself, then return to this quiz.
