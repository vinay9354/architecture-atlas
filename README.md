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
pnpm check                            # everything CI runs, on the finished build (uses your Chrome)
```

| Folder | What is in it |
|---|---|
| `docs/` | Lessons |
| `src/viz/models/` | Simulation logic: plain TypeScript, no React, unit tested |
| `src/viz/scenarios/` | The steps of each flow player; the step text is also its text version |
| `src/viz/` | The players and simulators that show them |
| `plugins/` | Draws Mermaid diagrams to SVG while the site is built |
| `tests/` | Unit tests, and browser tests for accessibility, page size and behavior |

The commit checks refuse commits from an address that is not in
[`.github/commit-identities.txt`](.github/commit-identities.txt). CI runs the same check.

## How the content is made

Lessons are drafted with the help of AI tools and maintained by Vinay Amara. A page is marked as
reviewed only after a person has checked it.

## License

Code is under the [MIT License](LICENSE). Educational content and original diagrams are under
[CC BY 4.0](LICENSE-DOCS.md). See also [third-party notices](THIRD_PARTY_NOTICES.md) and
[asset attribution](ASSET_ATTRIBUTION.md).
