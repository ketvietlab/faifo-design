---
title: "Using plain HTML"
description: "Render Faifo Design components to HTML strings and enable their interactions."
group: "Start"
order: 3.5
---

Install `faifo-design` and import components from `faifo-design/html`. Each static component accepts
its usual props and returns a string that you can send from a server, write at build time, or
insert into a page. Your application can call these functions from JavaScript or TypeScript
without configuring JSX.

## Render and enhance a component

With a browser bundler that supports CSS imports, put an element with
`id="order-controls"` and `data-faifo-design` in the page. Run this module after the element
has loaded:

```js
import { Checkbox } from 'faifo-design/html'
import { attachDesignSystemInteractions } from 'faifo-design/runtime'
import 'faifo-design/styles.css'

const controls = document.querySelector('#order-controls')
controls.innerHTML = Checkbox({
  id: 'select-orders',
  name: 'all',
  label: 'Select all orders',
  checked: 'indeterminate',
})
attachDesignSystemInteractions(document)
```

The runtime initializes the checkbox in its mixed state and updates `aria-checked` after
the reader checks or unchecks it. If you render on the server, serve the stylesheet with
the page and call `attachDesignSystemInteractions(document)` in the browser when the page
is ready.

## Compose components

Pass text as a string and the renderer will escape it. To place the HTML from one component
inside another, wrap the returned string in `htmlFragment`:

```js
import { Button, Surface, htmlFragment } from 'faifo-design/html'

const markup = Surface({
  title: 'Order details',
  body: 'This order is ready to ship.',
  actions: htmlFragment(Button({ label: 'Print order' })),
})
```

Use `htmlFragment` only with HTML produced by a trusted renderer. Pass labels and other
user-supplied text directly as component props so they remain escaped.

## Supported components

The entry tracks the [component catalogue](/components/) and includes the registered static
components. This covers primitives, layouts, forms, and display components such as
`DataTable` and the server-rendered `FaifoTable`. The server-rendered table supports links
and displays the state supplied by the application. For DOM behavior, the HTML entry uses
the [data-ui runtime](/develop/runtime/). JavaScript callbacks carried by a ketjs-view
template are discarded when the template is rendered to static HTML.
The `qrSvg` and `searchFilterRuleLabel` helpers keep their original signatures and return
an SVG string and a plain text label, respectively.

The package's [HTML exclusions](https://github.com/ketvietlab/faifo-design/blob/main/packages/faifo-design/src/html-exclusions.ts)
record the reason for each omitted catalogue export. The mount functions below cover
standalone uses of stateful components.

## Mount stateful islands

Import a mount function from `faifo-design/html` and pass an empty, dedicated HTML
element. Load the same Faifo Design stylesheet as for static components. The caller
owns the host element and its attributes. Faifo Design owns its descendants and
handles island interactions directly.

```js
import { mountLightbox } from 'faifo-design/html'

const config = { items, labels }
const lightbox = mountLightbox(host, {
  id: 'order-images',
  config,
  onChange: (index) => showImageNumber(index),
})

// Changing only a callback keeps the active image and zoom.
lightbox.update({ id: 'order-images', config, onChange: announceImage })

// Before discarding the host:
lightbox.destroy()
```

Use a unique `id` for each mounted instance. `update(props)` takes the full next props
object. With the same `id` and the same `config` object, it swaps the callbacks and
preserves local state. A different `id` or `config` reference replaces the island and
initializes its state from the new configuration. Treat configuration objects as
immutable and hold their identity stable between unrelated renders.

On replacement, the new Lightbox callback receives `null`, the RelationSelect
callback receives the configured selection, and the FaifoTable callback receives
an empty selection. FaifoGrid emits `faifo:grid-ready` with the new controller.
SearchFilter calls `onApply` when a user applies changes and starts from the new
configuration on replacement. If focus was inside a Lightbox being replaced, it
moves to the first new thumbnail or the host if no thumbnails remain. Destroying
a focused Lightbox returns focus to the host.
`destroy()` removes the island's descendants and listeners and releases the host for
reuse. Subsequent calls to either method on the destroyed handle have no effect.

### Island support

| Mount | Local configuration and feedback | Excluded host behavior |
| --- | --- | --- |
| `mountLightbox` | Images and labels. `onChange(index)` reports the active image (zero-based), or `null` on close. | None. |
| `mountRelationSelect` | Local options and initial values. `onChange(values)` reports the selected IDs. Optional `onCreate(query)` returns a new option to add and select. | KetJS manager lookup, resolution and record writes. |
| `mountSearchFilter` | Local filters, grouping, custom rules and supplied favorites. Required `onApply(input, signal, context)` handles application of changes: `context?.source` is `typing`, `submit` or `filter`, and the signal aborts when an apply is superseded or cancelled or the instance is destroyed. The handle adds `pending()` and `cancel()`. | KetJS manager apply, favorite writes, fragment replacement and KetJS navigation. |
| `mountFaifoTable` | Supplied rows or preloaded groups. `onSelectionChange(ids)` reports selection when configured. For server-driven sorting and paging, use the static `FaifoTable` HTML entry with links and application-supplied rows. | KetJS manager row and group fetches. |
| `mountFaifoGrid` | Local rows and columns, including static choices. `onChange(change)` reports edits, `onEditingChange(cell)` the cell being edited, and the existing `faifo:grid-ready` event exposes the grid controller. | KetJS column search functions. |

For a single RelationSelect, set `config.labels.createNamed` to a label such as
`Create “{query}”` and supply `onCreate` alongside `config`. The callback receives
the trimmed query and returns `{ value, label, description? }` or a promise for
that option. The picker adds and selects it, then reports its ID through `onChange`.
The application owns persistence. Use `update()` with the same `id` and `config`
to add, replace, or remove the callback while preserving the picker state.

The mount functions reject KetJS manager and remote column search configuration
where those are excluded. The catalogue controller exports (`create*View`,
`createLightbox`, `createFaifoGrid`, and the lower-case island factories) keep their
original renderer-specific entry points. Atlas island boot and slot scanning depend on
KetJS navigation and remain part of Atlas. These boundaries follow the
[runtime audit](https://github.com/ketvietlab/faifo-design/blob/main/docs/runtime-vdom-audit.md).
