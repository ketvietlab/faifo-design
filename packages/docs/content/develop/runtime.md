---
title: "Runtime and events"
description: "Attach behaviour to server-rendered markup, and the events components dispatch."
group: "Guides"
order: 5
---

Components are render-pure: they produce markup and never touch the DOM. Behaviour is attached
afterwards by a runtime that reads the same `data-ui` hooks.

## Attach to a page

```html
<script type="module" src="/assets/faifo-design/runtime/auto.js"></script>
```

`runtime/auto.js` calls `attachDesignSystemInteractions(document)` and sets
`data-faifo-interactions="attached"` on the root element, which a test can wait for.

## Attach to an island

```ts
import { attachDesignSystemInteractions } from 'faifo-design/runtime'

const dispose = attachDesignSystemInteractions(root)
// when the island unmounts
dispose()
```

The full list of runtime functions, with their signatures, is on the
[Runtime](/components/runtime/) page.

## Narrow entries

- `faifo-design/help/runtime` exports `attachHelpDrawers` for a host that has its own runtime
  and needs only the screen help.
- `faifo-design/date-picker/runtime` attaches the date pickers alone.

## Events

Components and their host communicate through DOM events that carry their data in `detail`.

| Event | Dispatched when |
| --- | --- |
| `faifo:screen-help-request` | The shell's help control asks the current screen for its guide |
| `faifo:relation-created` | A relation select created a record in place |
| `faifo:grid-ready` | An editable grid has drawn itself |
| `faifo:grid-editing` | A grid cell's editor opened (`detail.cell`) or closed (`detail.cell` is `null`) |
| `faifo:search-filter-navigate` | A search filter is about to change the collection's URL (dispatched on `document`) |
| `faifo:records-changed` | Dispatched by the host's record runtime after a change; a mounted collection refreshes its read |

`ket:navigation-start` and `ket:navigation-complete` are dispatched by the KetJS framework, not
by the design system; components that keep state across a navigation listen to them.

## Returning to a row

A collection link can carry the row a reader left, so Back returns them to it. The row anchor
helpers (`rowAnchorHref`, `rememberRowAnchor`, `takeRowAnchor`, `restoreRowAnchor`) implement
that without the application tracking scroll positions.

## The parts of a component

`fieldParts`, `invalidFields`, `comboboxParts`, `tableRowParts` and `gridParts` find a component's parts
from an event target. See [Runtime](/components/runtime/).

## Server field errors after a fetch submit

{{readme:Server field errors after a fetch submit}}
