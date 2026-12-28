# Contributing

Thank you for helping. Corrections, reviews, better diagrams and new labs are all welcome. Please follow the
[code of conduct](CODE_OF_CONDUCT.md).

## Small fixes

Every page has an "Edit this page" link. If you are not sure about a fix, open an
[issue](https://github.com/vinay9354/architecture-atlas/issues/new/choose) and say what is wrong and what your source is.

For a new lesson, case study or visual, open an issue before you write, so that two people do not do the same work.

## Set up

The [README](README.md) shows how to run the site. Run `pnpm check` before you open a pull request. It runs the
same checks as CI, except the labs. [Lab tests](tests/examples/README.md) need Python.

AI tools may help you, and you stay responsible for the result. Do not list a tool as co-author of a commit; a check
refuses that.

## Writing a lesson

[Consensus with Raft](docs/learn/distributed-systems/consensus-with-raft.mdx) is the example to follow.

- **Explain it to a beginner.** Use short sentences and plain words. Explain each term the first time, in the same way as
  the [glossary](docs/glossary/index.md).
- **Write it yourself.** Do not copy text or diagrams from books, courses, blogs or vendor documentation. Keep quotations
  short, mark them and name the source.
- **Give a source for every fact that a reader might doubt**: limits, defaults, prices, benchmarks, guarantees. Prefer
  standards, papers and official documentation. If you cannot find a source, leave the number out.
- **Say when advice holds.** A recommendation depends on a workload, so name it.
- **Label invented examples as invented.** AtlasMart is a fictional shop. Use its numbers from the
  [AtlasMart page](docs/case-studies/atlasmart.md).
- **Do not repeat another lesson.** Link to it.

Each lesson starts with these fields:

```yaml
---
title: Consensus with Raft
description: What the reader learns, in one sentence.
level: intermediate # beginner, intermediate, advanced or mixed
minutes: 25
checked: 2026-12-28 # when the facts were last compared with their sources
---
```

Add the page to `sidebars.ts`.

## Diagrams and visuals

Write diagrams in Mermaid, with a title:

````markdown
```mermaid title="A request passes the load balancer"
flowchart LR
  user[User] --> balancer[Load balancer] --> app[App server]
```
````

The build draws the diagram and writes its text version. Keep it small, and do not let color alone carry meaning.

An interactive visual needs a learning goal, a plain TypeScript model with tests in `src/viz/models/`, and a text version.
It must work with a keyboard, on a phone, and for readers who turn motion off.

## Labs

A lab runs on the reader's own computer with free tools. It never asks for credentials, wide permissions or private data,
and it never runs a destructive command. The code goes in `labs/local/`, the results in `labs/solutions/`, the
instructions in `docs/practice/labs/` and a test in `tests/examples/`.

## Reviews

Most pages have not been reviewed by a person. [REVIEWING.md](REVIEWING.md) explains how to review one. That may be the
most useful thing you can do here.

## Licenses

Your code is published under the [MIT License](LICENSE), and your text and diagrams under
[CC BY 4.0](LICENSE-DOCS.md). By opening a pull request you confirm that you have the right to contribute them.

Avoid material made by others. If you need it, check that its license allows reuse and record it in
[ASSET_ATTRIBUTION.md](ASSET_ATTRIBUTION.md). Licenses that forbid changes or commercial use, or that require the same
license, do not fit. Vendor logos and icon sets do not fit either, unless their terms clearly allow this use.
