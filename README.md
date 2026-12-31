# Architecture Atlas

An open-source, visual learning platform for technology architecture, from fundamentals to
enterprise and AI systems.

**Read it here: <https://vinay9354.github.io/architecture-atlas/>**

- **278 short lessons** in 12 areas, from how a computer runs a program to multi-region systems and AI platforms. Each has
  a worked example, questions with explanations, and dated sources.
- **18 large case studies**, from a URL shortener to a multi-agent platform. Each one goes from the business problem to the
  bill and walks through a failure step by step.
- **18 simulators and 31 step-by-step visuals** that run in your browser: Raft, load balancing, autoscaling, a packet's journey,
  token generation and more. All of them also work as text and with the keyboard.
- **26 labs** for your own computer, without a cloud account, and 30 quizzes, design exercises and a glossary.

Not sure where to begin? Take one of the [learning paths](docs/paths.md).

## Working on this repository

You need Node 22.18 or later. Corepack, which comes with Node 22 and 24, supplies the right pnpm.

```bash
corepack enable
pnpm install
pnpm start                            # live preview; search needs a full build
pnpm check                            # all site checks, on the finished build (uses your Chrome)
```

| Folder | What is in it |
|---|---|
| `docs/` | Lessons, case studies, exercises, visuals and the glossary |
| `labs/` | The code of the labs, and their expected results |
| `src/viz/models/` | The logic of each visual: plain TypeScript, no React, unit tested |
| `src/viz/scenarios/` | The steps of each flow player; the step text is also its text version |
| `src/viz/` | The players and simulators that show them |
| `plugins/` | Draws Mermaid diagrams while the site is built, writes their text versions, and redirects old addresses |
| `tests/` | Unit tests, browser tests for accessibility, page size and behavior, and lab tests |

`pnpm check` opens every page and takes more than ten minutes. To check one page after a build, use a part of its
address: `pnpm test:browser pages -g consensus-with-raft`.

The labs are tested apart from the site and need Python: see [`tests/examples/`](tests/examples/README.md).

Maintainers also run `git config core.hooksPath .githooks` once per clone. It refuses commits from an address that is
not in [`.github/commit-identities.txt`](.github/commit-identities.txt).

## How the content is made

Lessons are drafted with the help of AI tools and maintained by Vinay Amara. A page is marked as
reviewed only after a person has checked it. To help, see [CONTRIBUTING.md](CONTRIBUTING.md) and
[REVIEWING.md](REVIEWING.md).

## License

Code is under the [MIT License](LICENSE). Educational content and original diagrams are under
[CC BY 4.0](LICENSE-DOCS.md). See also [third-party notices](THIRD_PARTY_NOTICES.md) and
[asset attribution](ASSET_ATTRIBUTION.md).
