# Architecture Atlas

An open-source, visual learning platform for technology architecture, from fundamentals to
enterprise and AI systems.

This is version 2, under construction. The current site is at
<https://vinay9354.github.io/architecture-atlas/>.

## Working on this repository

You need Node 22.18 or later. Corepack, which comes with Node 22 and 24, supplies the right pnpm.

```bash
git config core.hooksPath .githooks   # commit checks, once per clone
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

The commit checks refuse commits from an address that is not in
[`.github/commit-identities.txt`](.github/commit-identities.txt). CI runs the same check.

## How the content is made

Lessons are drafted with the help of AI tools and maintained by Vinay Amara. A page is marked as
reviewed only after a person has checked it. To help, see [CONTRIBUTING.md](CONTRIBUTING.md) and
[REVIEWING.md](REVIEWING.md).

## License

Code is under the [MIT License](LICENSE). Educational content and original diagrams are under
[CC BY 4.0](LICENSE-DOCS.md). See also [third-party notices](THIRD_PARTY_NOTICES.md) and
[asset attribution](ASSET_ATTRIBUTION.md).
