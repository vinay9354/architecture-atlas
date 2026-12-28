---
title: "Quiz: Application, API, and integration architecture"
description: "Twelve self-assessment questions across three levels for application, API, and integration architecture, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Application, API, and integration"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). You will meet web pages, phone apps,
partners and customers of invented companies. Their numbers are assumptions.

**Questions:** 12 (4 per level)

## Level 1 — Understand

**1.** A page appears after half a second, but for two more seconds nothing happens when you tap a button.
Why? What helps?

<details>
<summary>Answer</summary>

The server sent finished HTML, and the program behind the buttons is still on its way. Connecting this program
with the HTML that is already there is called hydration.

Send less program: only the interactive parts need one, and links and forms work without any. Faster servers
or a network of copies near the reader are tempting, but they make the page visible sooner and the buttons
hardly faster. So measure two times, not one: when is the content there, and when does the page react? And
measure on a cheap phone, not on your own laptop.

([Where should a web page be built?](../../learn/software-and-apis/web-rendering-choices.mdx))

</details>

**2.** Which of these may a program simply send again after a lost answer: `GET`, `PUT`, `DELETE`, `POST`? How
do you make the others safe? Why does a good API answer “not found” for somebody else's order?

<details>
<summary>Answer</summary>

`GET` changes nothing. `PUT` and `DELETE` leave the same result, whether they arrive once or three times.
`POST` adds something each time. So the caller sends a key with it, and if the same key comes again, the
server returns the first result.

“Forbidden” would confirm that the order exists. Whoever tries numbers one after another would then learn how
many there are. The answer is no protection by itself, though. The server must check on each request whether
this caller may see this order.

([API design](../../learn/software-and-apis/api-design.mdx))

</details>

**3.** You want to rename a field in the answer of an API that thousands of installed apps use. You also want
to add a new status, “lost”. Which of the two is a breaking change? How do you do both?

<details>
<summary>Answer</summary>

The rename breaks every app that reads the old name. The new status is in between: an app that knows only two
values may crash. So say in the contract from the start how to treat an unknown one.

For the rename you need no new version. Send both fields with the same value, mark the old one as outdated,
and count who still uses it. That number, not a date, tells you when it can go. Phones make it slow, because
some people update late, and an app may come back after two months in a drawer. Forcing an update is right for
a security hole, not for a name.

([API design](../../learn/software-and-apis/api-design.mdx) and [Offline-first mobile apps](../../learn/software-and-apis/offline-first-mobile-apps.mdx))

</details>

**4.** A phone needs data from three services for one screen. A round trip takes 120 ms, and each service
answers in 40 ms. The calls depend on each other. How long does it take directly, and how long with a helper
near the services? Who should own the helper?

<details>
<summary>Answer</summary>

Directly 3 × (120 + 40) = 480 ms. With a helper that asks all three and sends one answer: 120 + 3 × 40 = 240
ms.

This helper is called a backend for frontend. It knows a lot about the screen, so the team that builds the
screen owns it. Make one for each kind of client, such as web and phone, and not one for each screen. Putting
this code into the gateway is tempting, because the gateway is already there. But all teams share the gateway,
and soon everybody waits for changes in it.

([The front door, reverse proxy and API gateway](../../learn/system-design/reverse-proxy-and-api-gateway.mdx))

</details>

## Level 2 — Apply

**5.** A shop renders its search page on the server: 30 ms of processor time each, 400 searches a second at
the peak. How many processor cores are busy? How many do you need if they should be used to 70% at most? Why
not build these pages in advance, like the product pages?

<details>
<summary>Answer</summary>

400 × 0.03 = 12 cores are busy, so you need 12 ÷ 0.7 = 17.1, or 18 cores. Add spare ones for the case that a
zone fails.

There are too many possible searches to build them ahead. A product page is the same for everyone and is read
far more often than it changes, so it is built once and served from copies near the reader. When the price
changes, only this page is built again. Choose for each page, not for the whole site. And never let a page
with a customer's name into a copy that others get.

([Where should a web page be built?](../../learn/software-and-apis/web-rendering-choices.mdx))

</details>

**6.** An export takes 5 minutes, and customers start 600 of them an hour. Their programs ask for the status
every 5 seconds. How many requests a second is that? What changes with every 15 seconds? Why is a longer
timeout no solution?

<details>
<summary>Answer</summary>

An export is asked about 300 ÷ 5 = 60 times. That makes 36,000 requests an hour, or 10 a second. With 15
seconds it is a third, 3.3 a second, and the result is seen 7.5 seconds late on average instead of 2.5. After
five minutes, nobody notices.

Tell callers in the answer when to come back. With a longer timeout, one connection would have to survive for
five minutes through every proxy on the way, and you do not control all of them. So answer “accepted” at once,
with an address for the status, and save the operation before you answer.

([Long-running operations and webhooks](../../learn/software-and-apis/long-running-operations.mdx))

</details>

**7.** An app for nurses works without a network. A nurse enters a temperature, the server saves it, and the
connection breaks before the answer. What must the app and the server do? How do you handle it if two nurses
enter values for the same patient?

<details>
<summary>Answer</summary>

The app cannot know whether the value arrived, so it must send it again. For that, each change gets its own
number on the phone, before it is sent for the first time. The server recognizes the number and does not store
the value twice.

Two measurements are not a conflict. Store each as a new fact with time and name, and nothing gets lost. “The
last one wins” sounds fair, but it depends on the clocks of two phones and deletes a value without a word. It
is different with a bed that both want to give away: there the phone may only ask, and the server decides.

([Offline-first mobile apps](../../learn/software-and-apis/offline-first-mobile-apps.mdx))

</details>

**8.** Seven systems exchange data, each directly with each other one. How many connections are possible? How
many with an eighth system? A partner reports 200,000 deliveries for a day, and you have 199,700, but no error
in any log. What does that tell you?

<details>
<summary>Answer</summary>

7 × 6 ÷ 2 = 21, and 8 × 7 ÷ 2 = 28. With a message system in the middle, each system connects once. It may
pass on and translate, but it should not decide, or one team must soon approve every change.

300 deliveries are missing, 0.15%. What never arrived raises no error. Only a comparison of two independent
records finds it. Count first, then compare single items, because equal totals can hide gaps and doubles.
Compare by the time of the delivery and not of its arrival. And decide in advance from which share on somebody
calls the partner.

([Integrating systems](../../learn/software-and-apis/integration.mdx))

</details>

## Level 3 — Architect

**9.** Eight teams release one web shop together every week. Each has a 4% chance of holding up the release.
How often is it on time? The teams want micro-frontends. When do you agree, and what do you begin with?

<details>
<summary>Answer</summary>

0.96 multiplied eight times by itself is 0.72, so it is late in more than one week out of four.

Ask first why releases are held up. If tests by hand are slow, automate them; that helps with less work. If
the teams really own different areas and wait for each other, cut by what visitors do, one part for each page
or group of pages. Begin with separate pages behind one address: ordinary links, no special library. Keep the
look common, and give someone responsibility for the speed of the whole page. Different frameworks for each
team are no good reason, because visitors must download all of them.

([Micro-frontends](../../learn/software-and-apis/micro-frontends.mdx))

</details>

**10.** Support staff want to see new parcel scans on the screen without reloading. A developer wants a
WebSocket, “because it is the fastest”. What do you choose? What happens after a connection breaks?

<details>
<summary>Answer</summary>

The news flows only one way, so server-sent events are enough. They arrive just as fast. If half a minute of
delay is fine, asking every 30 seconds is simpler still. A WebSocket is worth its work if the client talks as
often as the server, as in a chat.

The browser reconnects by itself and names the last message that it has. So number the messages, and send what
is missing, or the complete state if it is too much. After a restart, all clients must not come back in the
same second: let each wait for a random time. And check for each parcel whether this person may see it.

([Real-time connections](../../learn/system-design/real-time-connections.mdx))

</details>

**11.** A program for dentists stores all practices in the same tables. One wrong query showed a practice the
patients of another. How do you make sure that one forgotten condition is not enough for this? A large chain
wants its own system. What do you say?

<details>
<summary>Answer</summary>

Build two walls. The practice comes from the signed-in user's token, never from the address, and one shared
place in the program adds it to each query. In addition, the database itself filters the rows. The program
must sign in with a role to which that filter applies. Then test it with two practices in every release, also
for files, cache and exports.

A separate system for the chain is fine if the price covers its cost. But it runs the same program with the
same updates. A special version for one customer is the start of fifty.

([Many customers, one system](../../learn/software-and-apis/saas-tenancy.mdx))

</details>

**12.** Partners want to be told when a parcel is delivered. Your server shall call an address that each
partner enters. What do you put into the message? What if a partner is down, and what if one enters an
internal address?

<details>
<summary>Answer</summary>

Send little: the kind of event, its number and the number of the parcel. The partner fetches the rest and must
sign in for it. Sign each message with a secret for this partner, including the time, so that nobody can forge
it or send it again next week.

After a failure, repeat with growing pauses for some days, always with the same event number. A separate queue
for each partner keeps a slow one from delaying the others. After a long failure, only asking helps, so offer
a way to do that. And send through a proxy that refuses internal addresses, or a partner can use your server
to look into your network.

([Long-running operations and webhooks](../../learn/software-and-apis/long-running-operations.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: compare your own ideas with [Case study 14: Enterprise API platform with authentication, quotas, and developer onboarding](../../case-studies/enterprise-api-platform.md).
- 6 to 9: read the lessons behind the answers you missed, and build an API with sign-in and checks in [Lab 10: Build a small REST API with authentication and request validation](../labs/lab-10-rest-api-auth-and-validation.md).
- Under 6: start with [API design](../../learn/software-and-apis/api-design.mdx). Then send the same request
  twice in [Lab 04: Demonstrate idempotency and duplicate message handling](../labs/lab-04-idempotency-and-duplicates.md) and see what happens.
