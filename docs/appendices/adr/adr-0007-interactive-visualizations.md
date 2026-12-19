---
title: "ADR-0007: Interactive visualizations"
description: "Dependency-free JavaScript per visualization, with tested pure models, a static fallback, and no network access."
---

# ADR-0007: Dependency-free interactive visualizations with tested models

**Status:** Accepted  
**Date:** 2026-12-18  
**Deciders:** Repository maintainer, AI build agent  
**Related:** [ADR-0001](adr-0001-documentation-stack.md), [ADR-0003](adr-0003-diagram-format.md),
[ADR-0006](adr-0006-example-testing.md)

## Context

Some ideas are easier to understand by changing a number and watching the result: how fan-out
amplifies tail latency, how key skew drives a cache's hit ratio, which replica a read reaches.
Phase 8C adds a small set of interactive visualizations for these. They must work on GitHub Pages
with no server, no account, and no third-party requests; stay usable by keyboard and screen reader;
keep teaching when JavaScript is off; and show numbers that are correct, because a wrong number in an
interactive tool is more persuasive than a wrong number in prose.

## Decision drivers

- Correctness of the numbers a reader sees, checked automatically in CI.
- No build step, package manager, or runtime dependency to maintain.
- Privacy: nothing a reader types leaves the browser.
- Accessibility and a useful page without JavaScript (and on GitHub's Markdown view).

## Options considered

### Option 1 — Vanilla JavaScript per visualization (chosen)

One script per visualization under `docs/assets/interactive/`, loaded only by its own page. The
calculations live in pure functions that the same file exports under Node, so Node's built-in test
runner checks them without a browser. No dependencies and no build. Limitation: more hand-written
DOM code than a framework would need.

### Option 2 — A charting or UI framework (for example a reactive UI library plus a chart library)

Less code per widget and richer charts, but adds a build step, a dependency tree to keep patched,
and either a CDN request or bundled third-party code with its own license review.

### Option 3 — Notebook or hosted sandbox embeds

Powerful, but needs a third-party service or a heavy in-browser runtime, sends page context to
another origin, and breaks the "works offline from a clone" goal.

## Decision

- Each visualization is a page in `docs/interactive/` plus `docs/assets/interactive/<slug>.js`
  (and optional `<slug>.css`), with shared styles in `docs/stylesheets/interactive.css` built on
  the theme's colour variables so light and dark schemes both work.
- The page carries a static fallback message, a written worked example computed from the
  visualization's defaults, the model's formulas, and an explicit list of simplifications.
- Models are pure and deterministic (seeded pseudo-random numbers where needed).
  `tests/interactive/<slug>.test.js` checks that the defaults reproduce the worked example and that
  bad input is clamped; `tests/content/test_interactive.py` runs those tests and checks every page
  for its fallback, worked example, script, and tests.
- Scripts may not use network calls, storage, cookies, generated code, or HTML injection; the same
  test file fails the build if any of those appear.
- Controls are native form elements with labels; results are announced through a polite live region;
  colour never carries meaning alone; nothing animates unless the reader asks.

## Consequences

**Positive**

- The numbers are tested like the labs' code, and the pages still teach without JavaScript.
- No dependency updates, no third-party requests, and no data leaves the reader's browser.

**Negative**

- Interaction is not tested in a real browser in CI; it is checked by hand when a visualization
  changes, and the page's review notes record that check.
- Hand-written DOM code is longer than framework code, so each visualization stays deliberately
  small.

## Follow-up actions

- [ ] Add a headless-browser smoke test if a free, dependency-light option fits the CI budget.
- [ ] Add further visualizations from the master list (queue and consumer simulation, RTO/RPO
  comparison) only where a page shows that interaction helps.
