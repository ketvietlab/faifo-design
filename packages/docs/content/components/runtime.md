---
title: "Runtime"
description: "The browser behaviour of server-rendered components."
category: Other
order: 1
sources:
  - runtime/index
  - runtime/peek
  - runtime/row-anchor
  - runtime/parts
specimens: []
readme:
  - Finding the parts of a component
---
Components render plain HTML. The runtime binds what HTML cannot express: menus, dialogs, date
pickers, dependent fields, number entry, help drawers and navigation tools.
`attachDesignSystemInteractions` binds everything under a root: the whole page, or one island's
element.

## When to use

- Load `faifo-design/runtime/auto.js` once for a server-rendered page; it attaches to the document.
- An island that renders design-system markup calls `attachDesignSystemInteractions(root)` on its
  own element and disposes it with the island.
- `tableRowParts`, `fieldParts`, `comboboxParts` and `gridParts` find a component's parts from an event
  target; use them instead of its `data-ui` hooks.
- The row anchor helpers return a reader to the row they left when they come back from a record.
