---
title: "DataGrid"
description: "A bounded grid with explicit column order, visibility and pinning."
category: Data Display
order: 7
sources:
  - data-display/data-grid
specimens:
  - data-operations/data-grid
---
`DataGrid` shows wide tabular data with pinned columns and a set of visible columns chosen by the
reader. Row rendering is capped, so a large result stays responsive before virtualization is needed.

## When to use

- Use it for analytical tables with many columns.
- Use `DataTable` for ordinary collections and `FaifoGrid` for editing.
