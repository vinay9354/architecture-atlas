---
title: Architecture practice
description: "The work of an architect: finding out what is needed, choosing between options, and explaining and recording decisions."
---

An architect decides with incomplete information, and has to bring others along. These lessons cover that work: what to
ask, how to turn wishes into numbers, how to compare options, and how to write a decision down so that it survives you.

## Find out what is needed

- [What does a solutions architect do?](./the-solutions-architect-role.mdx): follow one request from “we need an app” to a working solution, and see which decisions an architect makes, which ones the team makes, and why.
- [Stakeholders and success metrics](./stakeholders-and-success-metrics.mdx): find the people a system touches before they surprise you, and agree on one number that will show whether the work was worth it.
- [Requirements](./requirements.mdx): say what a system must do and how well it must do it, in sentences that somebody can test, and see how a single number changes the whole design.
- [Constraints, risks and scope](./constraints-risks-and-scope.mdx): write down what you cannot change, what you only believe, what could go wrong and what you will not build, so that surprises come early and stay cheap.
- [From the current system to the target](./current-and-target-architecture.mdx): draw what really runs today, describe where you want to be on a certain date, and turn the difference into a list of work without breaking anybody's day.

## Decide

- [Quality attributes and trade-offs](./quality-attributes-and-trade-offs.mdx): name the qualities that a system needs, see where they pull against each other, and choose on purpose which one wins in which part.
- [Test an architecture with scenarios](./evaluating-an-architecture.mdx): find the weak spots of a design on paper, by walking concrete situations through it and writing down which decision helps, which one hurts and what is missing.
- [Service levels and recovery objectives](./service-levels-and-recovery-objectives.mdx): six short terms, from SLI to RPO, that turn "it must be reliable" into numbers you can measure, promise and build for.
- [Working with an error budget](./error-budgets.mdx): define what counts as a good request, check whether your target is possible at all, and agree in advance what happens when too much has gone wrong.
- [Comparing costs, build or buy, and vendors](./comparing-costs-and-vendors.mdx): estimate what an option really costs over several years, decide whether to build or buy, and choose a supplier with evidence instead of sales talks.
- [Record and review decisions](./decisions-and-governance.mdx): write a decision on one page so that people understand it years later, agree on a few principles, and let others look at it without slowing everybody down.
- [Keep decisions true over the years](./fitness-functions-and-technical-debt.mdx): let the computer check the rules that you agreed on, write down shortcuts before they get expensive, and replace old software before its support ends.

## Draw and explain

- [Draw a system with the C4 model](./c4-model.mdx): show a system at the right distance, first with its neighbors, then with its running parts, in diagrams that people understand without you standing next to them.
- [Diagram tools](./diagram-tools.mdx): choose between drawing, writing and modeling a diagram, by asking who will keep it correct, and see the same picture in two languages.
- [Presenting architecture to people who decide](./presenting-architecture.mdx): explain one architecture decision to executives, reviewers and engineers, write a proposal that gets an answer, and handle hard questions honestly.
