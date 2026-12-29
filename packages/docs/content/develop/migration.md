---
title: "Migrating to faifo-design"
description: "Upgrade to 0.9.0, earlier releases, and every rename from the former package name."
group: "Project"
order: 9
---

Releases up to 0.1.44 were published under a former package name with `kv` and `Ket` prefixes.
The design system is now `faifo-design`, and every identifier it owns says so. Nothing about how
a component behaves changed with the rename.

## What changed

| Before | Now |
| --- | --- |
| `@ketvietlab/design-system` and every subpath | `faifo-design` and the same subpaths |
| `--kv-*` custom properties | `--faifo-*` |
| `data-kv-design-system` | `data-faifo-design` |
| `data-kv-*` attributes | `data-faifo-*` |
| `KetGrid`, `KetTable` and their types | `FaifoGrid`, `FaifoTable` |
| `createKetGrid`, `createKetTableView`, `ketGrid`, `ketTable` | `createFaifoGrid`, `createFaifoTableView`, `faifoGrid`, `faifoTable` |
| `KET_GRID_NO_CHANGES` | `FAIFO_GRID_NO_CHANGES` |
| `data-ui="kg-*"`, `data-ui="kt-*"`, `ket-grid-island` | `fg-*`, `ft-*`, `faifo-grid-island` |
| `ket:screen-help-request`, `ket:relation-created`, `ket:grid-ready`, `ket:search-filter-navigate`, `ket:records-changed` | The same names with the `faifo:` prefix |
| `application/x-ket-reorder` drag type | `application/x-faifo-reorder` |
| Cascade layers `ket.reset`, `ket.theme`, `ket.app`, `ket.user` | `faifo.reset`, `faifo.theme`, `faifo.app`, `faifo.user` |
| `ket-design-system-atlas`, `ket-design-system-layout-audit` | `faifo-design-atlas`, `faifo-design-layout-audit` |
| `assets/ket-design-system*.{css,js}` in a KetAtlas bundle | `assets/faifo-design*.{css,js}` |
| The `ket-design-system` skill | The `faifo-design` skill |

## What did not change

These are defined by another project and keep its spelling:

- the renderer's island host, `ket-island` and `data-ket-island`;
- the protocol of a KetJS host that some components speak to: the fragment attributes
  `data-ket-slot`, `data-ket-reload` and `data-ket-preserve-context`, the events
  `ket:navigation-start` and `ket:navigation-complete`, and the `_ket/fn` route.

## Upgrade from 0.8.3 to 0.9.0

**This release breaks markup you write yourself.** The stylesheets select a component by the class
`fd-<hook>` and no longer by `data-ui`. Components render both, so an application that only calls
components changes nothing.

| This loses its style | Do this |
| --- | --- |
| Your own markup with a hook of this package, such as `<button data-ui="action">` | Add the class: `<button class="fd-action" data-ui="action">` |
| HTML stored or cached from 0.8 and served with the 0.9 stylesheet, including fragments from a server still on 0.8 | Render it again with 0.9; upgrade server and stylesheet together |
| Component HTML that passes a sanitizer or a template that drops `class` | Keep `class` |
| A script that assigns `element.className` on a component's element | Use `classList.add` and `classList.remove` |

`data-ui` stays in the markup. Selectors in your scripts, tests and stylesheets keep matching, and a
rule written with `.fd-<hook>` has the specificity the attribute selector had.

### Run the codemod

Commit first, then run it over the folders that hold markup and stylesheets:

```bash
npx faifo-design-migrate-classes src styles
```

It edits only what the text alone decides:

- a `[data-ui="x"]` selector in a stylesheet becomes `.fd-x`;
- a lowercase HTML or JSX tag, also inside a string, with a literal `data-ui`, no spread or template hole, and
  no class or a literal one, gets the class beside `data-ui`.

It touches only hooks of this package, and a second run changes nothing. Type-check and read the diff.

### Find what is left

Every other place is left as it is and listed with its file, line and the class it needs: an attribute object
with a `data-ui` key, a component, a computed hook or class, a tag with a spread, a script that sets
`dataset.ui` or `data-ui`, and a selector that matches several hooks (`[data-ui^="x"]` or a bare
`[data-ui]`). Change those by hand. Then check, which writes nothing and exits 1 while something is left:

```bash
npx faifo-design-migrate-classes --check src styles
```

It reads `.js`, `.ts`, `.jsx`, `.tsx`, `.html`, `.vue`, `.svelte`, `.astro`, `.css`, `.scss` and `.less`
files, and skips `node_modules`, `dist` and `build`. Markup in other template languages, or built from
pieces of strings, is yours to find.

A place counts as done when it names its class: in the tag's `class`, in the object's `class` after any
spread, or in `classList.add` on the line after the script sets the hook. For a place that needs no class,
such as a type that only describes `data-ui`, or one whose class is added elsewhere, say why on the line
above it:

```ts
// faifo-migrate-ignore: a type, no element
type BadgeHook = { 'data-ui': 'badge' }
```

**The codemod cannot catch code that compares rendered HTML as a string.** A regular expression, a
`replace` or a snapshot that expects `<div data-ui="inline"` stops matching, because the tag now begins
with its class. Such code fails silently, so look for it: search for `data-ui` and `dataset.ui`, and
match the attribute wherever it sits in the tag. In the browser, this lists the elements that have a hook
and no class, your own hooks included:

```js
[...document.querySelectorAll('[data-ui]')].filter((e) => !e.classList.contains(`fd-${e.dataset.ui}`))
```

## Upgrade from 0.8.5 to 0.8.6

0.8.6 makes lines, control borders, table bands, status fills and secondary text stronger in both themes.
Token names and sizes stay, so a screen that reads tokens follows without a change. Look again at a hex
colour copied from an earlier version to match a Faifo Design line or fill, and replace it with the token.
Refresh screenshot baselines.

## Upgrade from 0.8.2 to 0.8.3

0.8.3 moves the renderer from 1.2.0-rc.2 to 1.2.0-rc.3. The renderer's code is the same in both, and Faifo
Design's own API, markup and styles do not change. [Upgrade the renderer](#upgrade-the-renderer-to-1-2-0-rc-3)
in the same change, so that the application installs one renderer.

## Upgrade from 0.8.1 to 0.8.2

0.8.2 moves the renderer from 1.1.0-rc.5 to 1.2.0-rc.2. Faifo Design's own API, markup and styles do not
change. [Upgrade the renderer](#upgrade-the-renderer-to-1-2-0-rc-2), then check these places if the
application uses the renderer's experimental forms. Faifo Design does not use them.

| If the application | Then |
| --- | --- |
| Handles every `status` of a ketjs-view form session or `FormAttempt` | Handle `refused`: the endpoint answered that the submission did not run. `formActionTransport` returns it where 1.1.0-rc.5 left the outcome `unknown` |
| Types its own `FormTransport` result, or wraps `formActionTransport` | Accept `FormRefusal` beside `FormOutcome` |
| Relies on `attachForm` to set `aria-invalid` or `aria-describedby` | Check the pages again: controls that `control` names outside the form now get them too |

## Upgrade from 0.7.1 to 0.8.0

0.8.0 adds API and keeps the renderer at 1.1.0-rc.5. Nothing is renamed or removed. Check these places:

| If the application | Then |
| --- | --- |
| Has its own object typed as `FaifoGridApi`, such as a test double | Add `editing: () => null`. The method is required in the type |
| Has its own object typed as the result of `mountSearchFilter`, `createSearchFilterView` or `searchFilter`, such as a test double typed `ReturnType<typeof mountSearchFilter>` | Add `pending: () => false` and `cancel: () => false`. Both methods are required in the type |
| Reads `ListSearch['hidden']` or `ListSort['hidden']` as `Record<string, string>` | Type it as `ListHiddenFields` and accept an array for a name. Passing strings needs no change |
| Finds a `FaifoTable` as the first or only child of its container, in a selector, a test or a snapshot | Look for `data-ui="faifo-table"` instead. A table with `busy`, `false` included, or one that reads its own rows has a visually hidden `<span role="status">` before it |
| Announces the wait beside a busy `FaifoTable` | Remove that message; the table announces `labels.loading` |
| Leaves `busy` out until a wait begins | Pass `busy={false}` while nothing is pending, so the status element is on the page before its text changes |
| Reads rows through a `manager` given to `SearchFilter` | Expect an aborted request when an apply is cancelled or a newer one replaces it |

### Show filter numbers in the reader's language

`SearchFilter` reads and shows numbers in one language when its configuration names it. This is opt-in:
without `numberLocale` the bar behaves as in 0.7.1.

1. Pass `numberLocale` in `SearchFilterConfig`, such as `vi`, with the language of the bar's labels.
2. Pass the same `numberLocale` to `searchFilterRuleLabel` where the server words a number rule.
3. Store the facet's `numberLocale` with the saved search, and return it when the search is opened. A store
   that keeps only `id`, `type` and `label` drops it.

```ts
import type { SearchFacet, SearchFilterConfig, SearchFilterCustomRule } from 'faifo-design'

// Saved in Vietnamese. The rule keeps the plain decimal; only the label has a language.
const facet: SearchFacet = {
  id: 'total',
  type: 'filter',
  label: 'Tổng tiền bằng: 28.600,5',
  numberLocale: 'vi',
}
// The rule has the id of its facet. The state the bar sends has no rule label, so take the facet's.
const rule: SearchFilterCustomRule = {
  id: facet.id,
  field: 'total',
  operator: 'equals',
  value: '28600.5',
  label: facet.label,
}

// Opened in English: spread this into the rest of the bar's configuration.
const restored: Pick<SearchFilterConfig, 'numberLocale' | 'customFilterFields' | 'facets' | 'customFilters'> = {
  numberLocale: 'en',
  customFilterFields: [{ value: 'total', label: 'Total', type: 'number' }],
  facets: [facet],
  customFilters: [rule],
}
```

Opened in English, this chip and its remove button read "Total is: 28,600.5", and the rule is still
`28600.5`. Without the stored field, the bar can only reword a label whose words are already in the reader's
language, so the chip above would stay in Vietnamese. Searches saved before the upgrade have no such field and
need no data migration. Leave the field out of a label the application words itself.

### Replace CSS that adjusts a loading page

An application that styles the design system's elements while a page loads can use these instead. All are
opt-in: without them a page looks and behaves as before.

| If the application's CSS | Then |
| --- | --- |
| Delays `skeleton` or `ft-placeholder` with an animation | Set `--faifo-skeleton-delay`, such as `150ms`, on its own element around them. [Only the bars wait](/components/loading-indicators/#hold-the-bars-back-for-a-moment) |
| Gives `record-page-title-row` a least height while the record is read | Pass `actionSize` to `RecordPage`, on the loading page and on the loaded one: `default` for the height of a `Button`, `large` for a large one. A phone then keeps a row for commands even when none come |
| Gives `record-page-title` room for two lines on a phone | Pass `titleLines={2}` to `RecordPage`, on the loading page and on the loaded one |

[RecordPage](/components/record-page/) shows both options.

### What else is new

- `createTimelineBoardView` draws [resources over time](/components/timeline-board/).
- `SearchFilter` reports why it applies, and `cancel()` drops what waits.
- `RecordForm numberLocale` and `locale="inherit"` give number and money fields one locale.
- `editing()`, `onEditingChange` and `faifo:grid-editing` tell a page that a
  [grid cell is being edited](/components/faifo-grid/#an-edit-in-progress).

The [changelog](https://github.com/ketvietlab/faifo-design/blob/main/packages/faifo-design/CHANGELOG.md)
has every entry.

## Upgrade the renderer to 1.2.0-rc.3

Pin `@faifoapp/ketjs-view` to `1.2.0-rc.3` in the host's `package.json`. Use
`@faifoapp/ketjs-view` in source imports and as the `jsxImportSource` in `tsconfig.json`.
If the host uses KetJS, use `@faifoapp/ketjs@1.2.0-rc.3` to share the same renderer installation.
Static sites that use `ket-view` should use `@faifoapp/ketjs-view-tools@1.2.0-rc.3`.

## Upgrade the renderer to 1.2.0-rc.2

Pin `@faifoapp/ketjs-view` to `1.2.0-rc.2` in the host's `package.json`. Use
`@faifoapp/ketjs-view` in source imports and as the `jsxImportSource` in `tsconfig.json`.
If the host uses KetJS, use `@faifoapp/ketjs@1.2.0-rc.2` to share the same renderer installation.
Static sites that use `ket-view` should use `@faifoapp/ketjs-view-tools@1.2.0-rc.2`.

## Apply the rename

The renames are mechanical. Apply them in this order, so a longer name is replaced before a
shorter one it contains, to source, stylesheets, tests and stored KetAtlas bundles:

1. Package and commands: the import paths, then the two command names and the asset paths.
2. Attributes: `data-kv-design-system` first, then the remaining `data-kv-`.
3. Tokens: `--kv-` to `--faifo-`.
4. Components: `KET_GRID_`, `KetGrid`, `ketGrid`, `KetTable`, `ketTable`, `ket-grid`,
   `ket-table`, then the hook prefixes `kg-` and `kt-` where they stand at the start of a
   `data-ui` value.
5. Events and the drag type.
6. Cascade layers: `@layer ket.` to `@layer faifo.` in the rules that override the design system.
   A host with layers of its own keeps them, and states where they stand:
   `@layer faifo.reset, faifo.theme, faifo.app, faifo.api, app.screens, faifo.user;`.

Then re-materialize KetAtlas bundles (`faifo-design-atlas materialize`), rebuild, and run your
tests: a selector or a token that was missed fails loudly rather than silently.

:::warning[Stored values]
A reader's browser may hold the former apply-on-input focus key. It is transient focus state
and needs no migration; it is simply not read again.
:::
