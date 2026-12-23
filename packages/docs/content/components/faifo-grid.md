---
title: "FaifoGrid"
description: "An editable grid for entering many lines."
category: Data Entry
order: 10
sources:
  - interactions/faifo-grid
specimens:
  - data-operations/faifo-grid
  - data-operations/faifo-grid-placeholder
readme:
  - "Editable grids: FaifoGrid"
---
`FaifoGrid` is an editable grid drawn in the browser: arrow keys move, Enter, F2 or typing edits,
Tab goes to the next editable cell, and a block can be pasted from a spreadsheet. The server renders
only `FaifoGridPlaceholder`; the `faifoGrid` island draws the grid, and `createFaifoGrid` builds one
in a container an application owns.

In React, use `FaifoGridIsland` to [mount the standalone island](/develop/react/#mount-stateful-islands).

## When to use

- Use it for the lines of a document: an order, a bill, a count.
- The grid posts its changes through one named field, so the form around it still saves once.
- For read-only rows use `DataTable` or `FaifoTable`.

## An edit in progress

Text in an open cell is not in `changes()` or `dirty()` until the reader leaves the cell. Ask before
replacing what is on screen:

```ts
const grid = createFaifoGrid(host, {
  ...options,
  onEditingChange: (cell) => refresh.pause(cell !== null),
})

const canLeave = () => !grid.dirty() && !grid.editing()?.changed
```
