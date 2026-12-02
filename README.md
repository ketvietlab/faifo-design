# Faifo Design

Faifo Design is a public, server-rendered design system for dense operational applications:
lists, records, forms, grids and the shell around them. Components render plain HTML with stable
`data-ui` hooks, one stylesheet carries the tokens and every component rule, and a small runtime
adds the interactions that HTML cannot express.

The standard `faifo-design` entry returns [ketjs-view](https://www.npmjs.com/package/@ketvietlab/ketjs-view)
templates and includes the native ketjs-view islands. For vanilla apps, `faifo-design/html`
renders static components to HTML strings and provides five standalone island mounts.
`faifo-design/react` renders the same markup components as React elements and provides five
island wrappers. Standalone islands and React wrappers manage their own state. React and
React DOM are optional peer dependencies. Vue and Svelte are currently unsupported.

```tsx
// File: src/pages/orders.tsx
import { Button, DataTable, ListPage } from 'faifo-design'
```

```css
/* File: src/styles/main.css */
@import "faifo-design/styles.css";
```

Put `data-faifo-design` on the application root and the components are styled.

## Repository

| Path                     | What it is                                                              |
| ------------------------ | ----------------------------------------------------------------------- |
| `packages/faifo-design`  | The published package: components, tokens, runtime, contract, catalogue |
| `packages/docs`          | The documentation site (Design, Develop, Components), a static ketjs-view site |
| `skills/faifo-design`    | The agent skill for building screens with the design system             |
| `test/`                  | Design-system tests, run from source                                    |
| `tools/`                 | Build, inventory, governance, release audit and commit checks           |

## Develop

Node.js 24.22.3 or later on 24.x, or 26.13.1 or later.

```bash
# Run from: repository root
npm ci
npm run build        # builds packages/faifo-design/dist
npm test             # every design-system test, from source
npm run docs:dev     # the documentation site with live reload at 127.0.0.1:3710
```

`npm run verify` runs the whole gate: formatting, lint, governance, build, type-check, tests, the
release audit and the documentation build.

## Contribute

Feature and fix pull requests target `integration`; `develop` takes only the promotion from
`integration`; `main` takes releases. The full rules, including local verification and the
design-system contracts, are in [AGENTS.md](AGENTS.md). Releases are described in
[RELEASING.md](RELEASING.md).

## License

MIT for the code; the bundled icon artwork is ISC and the fonts are SIL OFL 1.1. See
[LICENSE](LICENSE) and [the package license](packages/faifo-design/LICENSE).
