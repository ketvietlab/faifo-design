# Faifo Design agent rules

This file is the canonical guide for coding agents and contributors. `AGENT.md` points here.

## Repository scope

This repository holds Faifo Design only:

- `packages/faifo-design`: the public package `faifo-design` (components, tokens, `data-ui` contract,
  runtime, catalogue). Its only runtime dependency is `@ketvietlab/ketjs-view`. The root entry
  is the standard entry for ketjs-view templates and islands. Use `faifo-design/html` for HTML
  strings and five standalone island mounts. Use `faifo-design/react` for the same markup
  components as React elements and five island wrappers. Standalone mounts and React wrappers
  are uncontrolled. React and React DOM are optional peers. Vue and Svelte are currently unsupported.
- `packages/docs`: the documentation site, a static ketjs-view site built with `ket-view build`.
- `skills/faifo-design`: the agent skill for people building screens with the design system.
- `test/`, `tools/`: the design-system tests and the build, inventory, governance and release tools.

Applications that consume the design system live in their own repositories and adopt a published
version. Nothing here may name a customer, an internal domain or host, a secret or real data: the
repository and the package are public (MIT).

`UPSTREAM.json` records the revision this repository was split from. It is a record, not a pin.

## Names

The design system is **Faifo Design**; its package, CLI prefix, skill, token prefix and scope
attribute all say `faifo`: `faifo-design`, `faifo-design-atlas`, `faifo-design-layout-audit`,
`--faifo-*`, `data-faifo-design`, `FaifoGrid`, `FaifoTable`, `faifo:*` events and the
`faifo.reset|theme|app|api|user` cascade layers. Do not reintroduce the former names.

A name another project defines keeps that project's spelling, and only such a name does. Before
keeping a `ket` spelling, find where it is defined: the package `@ketvietlab/ketjs-view` and its
island host (`ket-island`, `data-ket-island`) come from the dependency; `data-ket-slot`,
`data-ket-reload`, `data-ket-preserve-context`, `ket-fragments`, `ket:navigation-*` and `_ket/fn`
are the protocol of a KetJS host that some components speak to.

## Language

- The repository uses English only: code, comments, documentation, commit messages, branch
  names, and the titles and descriptions of pull requests, issues and review comments.
- Specimen, demo and fixture copy is English too. Vietnamese appears only where it is the
  subject: the strings of the Vietnamese locale, and examples and tests of how Vietnamese text
  and numbers are handled.
- Conversation with a maintainer follows the language they use.
- Do not add an agent `Co-Authored-By` trailer to commits or a "Generated with" line to pull
  requests and comments.

## Branches and pull requests

Three long-lived branches, in the order a change travels:

| Branch        | Takes                                             | Gate                                   |
| ------------- | ------------------------------------------------- | -------------------------------------- |
| `integration` | every feature and fix pull request                | author's focused local checks          |
| `develop`     | only the promotion pull request from `integration`| `verify` (the whole suite)             |
| `main`        | `release/<version>` and `hotfix/<version>`        | `verify`, then the owner releases      |

- Branch from `origin/integration`. Name branches `feat/…`, `fix/…`, `docs/…` or `chore/…`; no
  agent-specific prefixes.
- A feature or fix pull request targets **`integration`**. Only a pull request whose head is
  `integration` targets `develop`.
- A release is cut as `release/<version>` from `develop` and merged into `main`. `main` is the
  code the published package and the public documentation site come from. A `hotfix/<version>`
  branches from `main`, merges into `main`, and is merged back into `integration`.
- **Never merge a pull request without the maintainer's explicit permission in the session.** After
  a merge, confirm the commit is on the target (`git merge-base --is-ancestor`). When a pull request
  merged before later commits were pushed, open a new pull request for the rest.
- The `pre-push` hook refuses a direct push to `main`, `develop` or `integration`.
- Do not work in the main checkout. Create a linked worktree beside it
  (`faifo-design-<type>-<name>`), and remove it once its pull request is opened, reviewed or merged.
  Never use a bare `git stash`.
- Publishing to npm and deploying the documentation site are the owner's decisions; an agent does
  neither on its own. The owner manually triggers the [npm publishing workflow](RELEASING.md)
  from `main`. The site is deployed by Cloudflare Workers Builds from `main`
  ([packages/docs/README.md](packages/docs/README.md#deployment)), so it follows a release merge;
  the Worker's settings and its deploy hook are the owner's.

## Local verification

Integration carries no broad CI, so the author runs the checks for what changed and writes the
commands and results in the pull request. Say what ran locally; do not call it "CI green".

```bash
# Run from: repository root
npm ci
npm run build                       # packages/faifo-design/dist, needed by the docs site
npm run check                       # inventory + type-check
npm run test:one -- test/design-system-actions.test.tsx   # the tests for what you changed
npm run format:check && npm run lint
npm run design:governance:check
```

- Tests run from source through tsx; `npm test` runs every file in a few seconds.
- A new test must be proven by mutation: it fails on the code before the change.
- Do not pipe a verification command through `tail` or `grep` and lose its exit status; write the
  log to a file and read it.
- The `pre-commit` hook runs Biome on staged files plus the inventory and governance checks. Do
  not bypass it with `--no-verify`; `npm run format` fixes formatting.
- A change to the documentation site runs `npm run docs:check`, `npm run docs:test` and
  `npm run docs:build` (the build verifies links and that every component has its page).
- `npm run verify` is the whole gate the promotion into `develop` runs.

## Design-system rules

Read [the skill](skills/faifo-design/SKILL.md) before UI work. The contracts live in
[the package README](packages/faifo-design/README.md); the short version:

- The package is the only source of tokens, typography, primitives, layouts, patterns and the
  `data-ui` contract. Do not copy or fork its CSS, add local tokens or draw your own shadows.
- Tokens have three tiers, all declared in `foundations/tokens.css`: reference `--faifo-ref-*`
  (read only by `tokens.css`) → semantic → component. Component CSS uses no `--faifo-ref-*`, no
  hex colour and no numeric `z-index`; layering comes from `--faifo-layer-*`, elevation from
  `--faifo-shadow-*`.
- A missing capability or a defect is fixed in the component, with a specimen and a test in the
  same pull request. A new public export needs an entry in `catalogue/inventory-policy.json`, a
  registration in `catalogue/registry.ts` when it is a component, and a documentation page under
  `packages/docs/content/components`.
- Every pull request that changes the API or behaviour of the package adds a `###` entry under
  the single `## Unreleased` heading of `packages/faifo-design/CHANGELOG.md`.
- Every behaviour, contract or workflow change updates its documentation in the same change.

## Documentation site

`packages/docs` renders four sections the way component libraries usually do: **Design**
(principles and foundations), **Develop** (installation, usage, theming, contributing) and
**Components** (one page per component family: when to use it, live examples with their source,
and an API reference), and **Examples** (platform scenarios with live previews and source).
The site builds platform examples from `examples/`. The component API tables and specimen sources are generated from
`packages/faifo-design/src` at build time, so they cannot drift from the code; the prose is the
Markdown under `packages/docs/content`. See [packages/docs/README.md](packages/docs/README.md).
