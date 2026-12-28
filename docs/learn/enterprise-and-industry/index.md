---
title: Enterprise and industry
description: Architecture at the size of a whole company, what is special in each industry, and technologies that are still settling.
---

The same building blocks meet different rules in a bank, a hospital and a factory. Start with the enterprise lessons if you
work in a large company, or go straight to your industry.

## The whole company

- [Know what the company runs](./enterprise-architecture-practice.mdx): how to make a list of all programs that people can trust, decide for each one whether to keep, replace or switch it off, and find out who would notice.
- [Plan by what the business must be able to do](./capability-maps-and-roadmaps.mdx): draw a map of what a company must be able to do, find the places where it hurts, and turn that into a plan of steps that each bring something.
- [Enterprise architecture frameworks](./enterprise-architecture-frameworks.mdx): which question TOGAF, Zachman, ArchiMate, ITIL, COBIT and others answer, and how to take the small part that helps you and leave the rest on the shelf.
- [The programs that every company buys](./enterprise-applications.mdx): what the big business programs for finance, customers and staff do, how to connect them without breaking them, and why each fact needs exactly one owner.
- [One customer, many records](./golden-records.mdx): how to find out that three records are the same person, which address wins, and how to keep several programs in step without losing changes silently.
- [Your own building and the cloud together](./hybrid-and-multi-cloud.mdx): how to run one system in two places, what must be shared between them, and why a page that asks the database twenty times becomes slow after half of it has moved.
- [Do you need a second cloud provider?](./second-cloud-provider.mdx): which reasons for a second provider hold up, what it really costs, how to write a plan for leaving, and what residency and sovereignty mean.
- [What to do with an old system](./legacy-modernization.mdx): seven ways to deal with an old system, the order in which to ask about them, and how to get a mainframe that nobody dares to touch under control again.
- [Move many systems in waves](./migration-waves-and-cutover.mdx): how to divide a hundred programs into groups and waves, and how to plan the night of the switch so that there is always a way back.
- [Recovering from ransomware](./cyber-resilience.mdx): how to bring a company back when attackers have encrypted everything, with a clean place to recover, a fixed order, and backups that nobody could delete.
- [Notice an intruder early](./decoys-and-attack-exercises.mdx): how to set traps that almost never give a false alarm, search for intruders that no rule has found, and practice attacks together with the defenders.

## Industries

- [Banking and payments](./banking-and-finance.mdx): how a bank keeps its books in balance with a double-entry ledger, how a payment moves between banks, and how daily reconciliation finds what went wrong.
- [Trading and matching engines](./trading-and-matching-engines.mdx): how an exchange brings buyers and sellers together in a fair order, why the core runs on one thread, and how copies and members rebuild exactly the same state.
- [Healthcare systems](./healthcare.mdx): how hospitals connect old and new systems with HL7 and FHIR, keep one record per patient, and prove who looked at which record and why.
- [E-commerce systems](./e-commerce.mdx): why an online shop is two systems in one, how it calculates a price, when it should hold stock for a customer, and how it prepares for its busiest day.
- [Logistics and supply chains](./logistics-and-supply-chain.mdx): how to follow a parcel through other companies' systems, notice when news stops coming, promise only stock you have, and plan routes nobody can solve exactly.
- [Media and streaming](./media-and-streaming.mdx): why video is cut into small pieces in many qualities, why live pictures arrive late, how paid films are protected, and why delivery is nearly the whole bill.
- [Online advertising and its auctions](./ad-auctions.mdx): what happens between opening a web page and seeing an ad, how a bidder answers in a fraction of a second, and how thousands of servers share one budget.
- [Connected devices](./iot-and-industrial.mdx): how to run thousands of small devices that nobody can log in to, give each its own identity, survive long periods offline, and update them without destroying them.
- [Connecting a factory](./connecting-a-factory.mdx): how to get data out of machines without opening a way in, what OPC UA is, why the control stays on site, and what a digital twin and early warnings are good for.
- [Finding your way in a new industry](./other-industries.mdx): three questions that show what is special about any industry, a map of twelve industries, and one booking problem worked out for travel, tickets and medical appointments.

## Special fields

- [Real-time systems](./real-time-systems.mdx): what "real time" means when a deadline has consequences, why fast on average is not enough, and how to design for hard, firm and soft deadlines.
- [Voice and video calls with WebRTC](./voice-and-video-calls.mdx): how two browsers find a direct path through home routers, why a late packet is better lost, and which server a group call needs.
- [Editing together in one document](./collaborative-editing.mdx): how several people can type in the same document at once, with operational transformation, CRDTs or a simple rule for each field, and how to show who is there.
- [Search that finds what people want](./search-architecture.mdx): what a search engine needs around it, from understanding the question and mixing ranking signals to filters, suggestions, typing errors and empty results.
- [Edge computing](./edge-and-distributed-cloud.mdx): when it pays to run programs near users or machines and not in a cloud region, what each kind of edge can do, and how to look after hundreds of small sites.
- [A site that works without the cloud](./sites-that-work-offline.mdx): how a warehouse, shop or ship keeps working when its line fails, which decisions it may take alone, and how its work gets back into the central system.
- [Blockchain, and when a database is better](./blockchain-and-web3.mdx): what a blockchain adds to an ordinary database, what that costs, and three questions that show whether you need one.
- [Records that show every change](./tamper-evident-records.mdx): how linked and signed entries make a secret change visible without a blockchain, why someone outside must keep a copy of the fingerprint, and where this is used every day.
- [Computing on data that nobody may see](./privacy-preserving-computing.mdx): how two parties can get a common result without showing each other their data, with confidential computing, secure aggregation and homomorphic encryption, each with a small example.
- [Statistics that protect each person](./differential-privacy.mdx): why even totals and averages can reveal a single person, how differential privacy adds just enough noise, and how to spend a privacy budget.
