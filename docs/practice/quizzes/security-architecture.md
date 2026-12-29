---
title: "Quiz: Security architecture and cybersecurity"
description: "Twelve self-assessment questions across three levels for security architecture, with hidden answers and links back to the pages."
sidebar_label: "Quiz: Security architecture"
level: mixed
minutes: 25-35
checked: 2026-12-29
---

Answer first, then open the solution ([how to use a quiz](./index.md#how-to-use-a-quiz)). For each question, also ask
yourself what the attacker would try next. The companies and numbers are invented.

**Questions:** 12 (4 per level)

## Level 1: Understand

**1.** A customer of a dentist's website changes the number in the address and sees the appointment of a
stranger. All customers must sign in, and the scanner has found nothing. Which check is missing? Do long
random numbers solve it?

<details>
<summary>Answer</summary>

Signing in only tells the server who is asking. Nobody checked whether this appointment belongs to that
person. Put the owner into the query itself: number of the appointment and customer from the checked session.
If nothing is found, answer the same as for a number that does not exist.

Random numbers make guessing harder, but they appear in shared links and logs. They are a second layer, not
permission. A scanner cannot know whose appointment it is. So write the test yourself: customer A asks for
something of customer B and must be refused.

([Application security](../../learn/networking-and-security/application-security.mdx))

</details>

**2.** “Our database is encrypted,” says a company after customer data was copied through a reporting tool.
Why did the encryption not help? What does it help against? Would a new main key have changed anything?

<details>
<summary>Answer</summary>

The storage was encrypted. Whoever is allowed to query gets readable data, and the reporting tool was allowed.
Encrypted storage helps when a disk or a file is carried away.

For a few very sensitive fields, the application can encrypt by itself, with a key that the tool may not use.
Then nobody can search or sort these fields in the database. A new main key would have changed nothing. It
only protects the keys of the data from now on. Better questions are why the tool may read all customers, and
why nobody noticed the large query.

([Encryption and keys](../../learn/networking-and-security/encryption-and-keys.mdx))

</details>

**3.** A subnet has a firewall that does not remember connections. Its rules: port 5432 in, port 5432 out. The
application cannot reach the database. There is no error, it just hangs. Why? And why should the other rule
name a group and not an address range?

<details>
<summary>Answer</summary>

The question arrives at port 5432. The reply goes back to a random high port that the application has chosen,
and no rule allows that. So the reply is thrown away silently. A firewall without memory needs a rule for the
high ports on the way out. A security group remembers the connection and lets the reply through.

An address range also admits every other program that lives there. And it locks out new copies of the
application in another subnet. “Everything in the group _application_” stays right when copies come and go.
Opening all ports would also end the hanging, but it would remove the fence.

([Firewalls and segmentation](../../learn/networking-and-security/network-security.mdx) and [Lab 14: Network segmentation with security groups and network ACLs](../labs/lab-14-network-segmentation.md))

</details>

**4.** After signing in, an app holds an ID token and an access token. A developer sends the ID token to the
API. “It has a valid signature.” Why must the API refuse it? What does it check besides the signature?

<details>
<summary>Answer</summary>

The ID token tells the app who signed in. It is addressed to the app, not to the API. A valid signature only
shows who issued a token, not what it is for.

The API checks the kind of token and the allowed algorithm, the signature, the issuer, the receiver, the time
and the permitted actions. Then comes its own rule: does this object belong to this person? Without a check of
the receiver, a token that somebody gave to a small partner app would open your API too. Test it with a token
that is correct in every way but made for another API.

([OAuth 2.0 and OpenID Connect](../../learn/networking-and-security/oauth-and-openid-connect.mdx) and [Lab 10: Build a small REST API with authentication and request validation](../labs/lab-10-rest-api-auth-and-validation.md))

</details>

## Level 2: Apply

**5.** A scan of a public service reports 80 weaknesses: 14 with a severity of “high” or “critical”. One of
them is on the list of weaknesses that are used in attacks. Six are in a library that is only needed for
building. In which order do you work? Why not simply by severity?

<details>
<summary>Answer</summary>

Severity says how bad an attack would be, not whether anybody attacks or whether you are affected. So first
take out the six, if the library is really not in the finished image, and write down the reason.

Then the one on the list: a new image within days, and a look into the logs, because somebody may already be
inside. The other high ones get a date, such as two weeks. The rest disappears with the next new base image.
Do not repair running machines by hand. Build new ones and replace them. As a measure, take “urgent ones
repaired in time”. The number of open findings depends mostly on the scanner.

([Finding and fixing weaknesses](../../learn/networking-and-security/vulnerability-management.mdx))

</details>

**6.** A small team gets 240 security alarms a day and needs 6 minutes for each. It has 3 hours a day. How
many alarms can it afford? How do you get there without becoming blind?

<details>
<summary>Answer</summary>

3 hours are 180 minutes, so 30 alarms. The 240 would take 24 hours. In practice, most of them are clicked
away, and the real one with them.

Measure each rule: how many of its alarms were real? Repair or remove the ones that are nearly always wrong.
Combine repeats into one alarm, and exclude known jobs with an end date. The same event is urgent in the
payment system and can wait in a test account. Let a program collect the owner and the history before a person
looks. And test each important rule daily with an invented event, or you will not know whether silence means
peace or a broken rule.

([Detecting attacks](../../learn/networking-and-security/security-operations.mdx))

</details>

**7.** A shop gets 300 requests a second, and one server handles 60. A flood of 30,000 more arrives. How many
servers would you need to answer everything? Now copies at the edge answer 95% of the flood, and limits stop
80% of the rest. How many do you need? What must be closed for this to work?

<details>
<summary>Answer</summary>

Everything: 30,300 ÷ 60 = 505 servers, and the database would fail long before. With the layers, 30,000 × 5% ×
20% = 300 are left. Together with the customers that makes 600, so 10 servers.

The servers must accept connections only from the edge. Otherwise the attacker goes around it, with an address
from an old DNS record. The attacker can also invent addresses such as `?x=123` to miss the copies, so decide
which parts of an address count. Growing alone means that you pay for the attack. If the flood fills your
internet line, only a provider with a larger line can help.

([Surviving a flood of traffic (DDoS)](../../learn/networking-and-security/ddos-defense.mdx))

</details>

**8.** A running app keeps training routes for 120 days, and backups for 30. An error tracker receives
complete requests and keeps them for 90 days. A customer wants everything deleted today. When is the last copy
gone? What happens if you restore a backup next week?

<details>
<summary>Answer</summary>

The rows go today, and the last backup with them expires in 30 days. But the error tracker keeps them for up
to 90. It is the forgotten copy, and it decides the answer. Better send it no routes at all.

A restore next week brings the customer back. So keep a list of deleted customer numbers and apply it before
the system opens again. Without a request, a route disappears from the last backup after 120 + 30 = 150 days.
Replacing the name by a code would not be deletion: whoever has the list of codes finds the person again, and
a route that begins at the front door needs no list.

([Data security and privacy](../../learn/networking-and-security/data-security-and-privacy.mdx) and [What privacy law changes in a design](../../learn/networking-and-security/privacy-law-in-a-design.mdx))

</details>

## Level 3: Architect

**9.** In a chat, the server shall open each link that a user sends and show a small preview. What can go
wrong? A developer checks the host name before opening it. Is that enough?

<details>
<summary>Answer</summary>

The request comes from your server, which stands inside your network. A user can send a link to an internal
page, or to the service that gives cloud machines their credentials.

The check of the name is not enough. The name can lead to an internal address, or to a different one at the
second lookup, and a harmless page can redirect. So check the real address at the moment of connecting, and
again for every redirect. A list of allowed hosts would be stronger, but here users may send any link. So let
a small separate program do it: without access to the internal network, almost without rights, with limits for
size and time. If one layer has a gap, the next one holds.

([XSS, CSRF and SSRF: attacks through browsers and URLs](../../learn/networking-and-security/attacks-through-browsers-and-urls.mdx) and [Firewalls and segmentation](../../learn/networking-and-security/network-security.mdx))

</details>

**10.** A shop wants to add a function: customers upload a photo of a damaged product and get their money
back. You lead the discussion about threats. What do you draw, what do you ask, and when are you finished?

<details>
<summary>Answer</summary>

Only this function: customer, upload, store for photos, the employee's page, payment company. Draw where data
moves and where it crosses from less trusted to more trusted places. At each crossing, go through six
questions: pretend to be another, change, deny, read, block, get more rights.

Examples: the same photo is used for ten refunds. A file is not a photo and attacks the employee's browser.
The photo shows an address label. For each, decide: reduce, avoid, transfer or accept, and whoever accepts
signs with a name. You are finished when the decisions have become tests, such as “the second refund for the
same order is refused”. A session that only talks about hackers misses the honest customer with the label.

([Threat modeling](../../learn/networking-and-security/threat-modeling.mdx))

</details>

**11.** A company has bought an access service “for zero trust”. All web applications can be opened through
it. The VPN is still there, and from a laptop in it, 380 machines can be reached, as before. What has been
achieved? What comes next?

<details>
<summary>Answer</summary>

Comfort, but hardly any safety. An attacker on a laptop still has 380 targets, because the old way is open.
The applications have a new door beside the old one.

Take one application at a time: allow connections only from the access service, let the application verify its
signed statement about the user, and remove the address from the VPN. After each step, count again. Then the
administrators, with rights for an hour. At the end, the VPN leads only to the few old programs that need it.
The access service itself now needs several zones, few administrators and a tested emergency way. It does not
replace the check of who may see which salary.

([Zero trust networks](../../learn/networking-and-security/zero-trust-networks.mdx))

</details>

**12.** At 23:00 you find that somebody has been using an administrator's account for five days. A colleague
wants to switch off the affected server, change the password and restore last night's backup. What do you
change about this plan?

<details>
<summary>Answer</summary>

All three steps. Switching off destroys the memory with its traces, so save it first, and then cut the server
off from the network. A new password alone does not end open sessions or additional keys, so end those too.
And last night's backup is from the middle of the attack. You need the last clean state, or a new system from
trusted sources.

First get an overview, on a channel that the attacker cannot read. If data is flowing out right now, stop that
at once. Look for the way in and for other accounts he created. One person writes down times. If personal data
may have been seen, the lawyers must know today: in the European Union, the authority must usually be told
within 72 hours.

([Responding to a security incident](../../learn/networking-and-security/security-incident-response.mdx))

</details>

## Scoring yourself

- 10 to 12 explained without opening the answers: take the last function that you built, and spend one hour on
  its threats with two colleagues.
- 6 to 9: look at the lessons behind the wrong answers. [Lab 10: Build a small REST API with authentication and request validation](../labs/lab-10-rest-api-auth-and-validation.md) lets you try to fool the check of a
  token, and [Lab 14: Network segmentation with security groups and network ACLs](../labs/lab-14-network-segmentation.md) a firewall.
- Under 6: begin with [Principles of secure design](../../learn/networking-and-security/secure-design-principles.mdx) and [Identity and access management](../../learn/networking-and-security/identity-and-access-management.mdx), then answer the first
  four questions again.
