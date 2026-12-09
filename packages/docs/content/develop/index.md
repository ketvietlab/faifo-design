---
title: "Introduction"
description: "What the faifo-design package contains and how its parts fit together."
group: "Start"
order: 1
---

`faifo-design` is one npm package with three parts that are meant to be used together:

1. **Components** that render plain HTML with stable `data-ui` hooks.
2. **One stylesheet** that carries the tokens, the fonts and the rules of every component.
3. **A small runtime** that binds the interactions HTML cannot express: menus, dialogs, date
   pickers, dependent fields, number entry.

The package depends only on `@ketvietlab/ketjs-view`. It knows nothing about routes,
translators, models, sessions or deployments: an application supplies data and translated
labels, and the components own markup, spacing and behaviour.

## Renderer support

| Use case | Components | Islands | Limits |
| --- | --- | --- | --- |
| ketjs-view (standard) | The full component catalogue as ketjs-view templates | Native ketjs-view islands | KetJS-specific integrations require a KetJS host. |
| [Vanilla HTML](/develop/vanilla/) | Registered static components as HTML strings, such as `Button`, `DataTable` and the server-rendered `FaifoTable` | Standalone mounts for Lightbox, RelationSelect, SearchFilter, FaifoTable and FaifoGrid | Some catalogue exports are excluded. KetJS manager features and navigation stay with the KetJS host. |
| [React](/develop/react/) | The same markup components as the HTML entry, rendered as React elements | React wrappers for the same five islands | The same standalone limitations apply. React and React DOM `^19.2.0` are optional peer dependencies. |

For the App Router and Pages Router setup, see [Using Next.js](/develop/nextjs/).

Standalone mounts and React island wrappers are uncontrolled. They take initial
configuration, keep their own local state and report changes through callbacks.
Vue and Svelte are currently unsupported.

## Entry points

| Import | What it gives you |
| --- | --- |
| `faifo-design` | Every component, type and helper |
| `faifo-design/html` | Static components that return HTML strings and five island mount functions |
| `faifo-design/react` | React markup components and five island wrappers |
| `faifo-design/styles.css` | The whole stylesheet, with fonts embedded |
| `faifo-design/tokens.css` | The tokens alone |
| `faifo-design/runtime` | `attachDesignSystemInteractions` and the other runtime functions |
| `faifo-design/runtime/auto.js` | A script that attaches the runtime to the document |
| `faifo-design/contract` | `HOOKS`, `OWNERS`, the hook ratchet and the layout audit |
| `faifo-design/catalogue` | The specimens, the registry and the inventory the docs are built from |
| `faifo-design/date-picker`, `faifo-design/date-picker/runtime` | The date pickers alone |
| `faifo-design/help/runtime` | The help drawer behaviour alone, for a host with its own runtime |
| `faifo-design/atlas/profile.json` | The KetAtlas adapter descriptor |

Anything else under `faifo-design/…` is private. The governance check refuses a deep import that
is not in this table.

## How a screen is built

Start from the highest-level pattern that fits and go down only as far as needed:

1. A **page pattern** (`ListPage`, `RecordPage`, `WorkspacePage`) decides the order and rhythm of
   the screen.
2. Its **slots** take components: a `DataTable`, a `RecordForm`, a `RecordRail`.
3. **Primitives** (`Button`, `Field`, `Badge`, `Stack`) fill what remains.

The [Components overview](/components/) lists them by purpose, and each page has an API
reference generated from the source of version {{version}}.

## Requirements

- Node.js 24.22.3 or later on 24.x, or 26.13.1 or later.
- `@ketvietlab/ketjs-view` 1.0.0-rc.2.
- Browsers that support `light-dark()`, cascade layers, `:has()` and container queries.
