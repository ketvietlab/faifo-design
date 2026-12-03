---
title: "DataTable"
description: "A server-rendered table whose columns are data."
category: Data Display
order: 5
sources:
  - patterns/data-table
specimens:
  - patterns/data-table
  - patterns/list-pending-read
wide:
  - patterns/list-pending-read
---
`DataTable` renders rows from a list of column definitions. The table stays semantic, is contained
horizontally, and stacks into labelled rows on a narrow width. It shows its own empty and loading
states.

## When to use

- Use it for a read-only collection rendered on the server.
- For selection, bulk actions, grouping and paging managed in the browser, use `FaifoTable`.
- For entering lines, use `FaifoGrid`.
