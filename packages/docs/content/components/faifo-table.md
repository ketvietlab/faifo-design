---
title: "FaifoTable"
description: "A selectable, sortable, groupable table island."
category: Data Display
order: 6
sources:
  - interactions/faifo-table
specimens:
  - interactions/faifo-table
  - interactions/faifo-table-island
readme:
  - Collections are client islands
  - Opening a record from a collection
  - Record changes and client collections
---
`FaifoTable` is the interactive collection table: selection that survives paging, sorting, grouped
rows with their own pagers, and a bounded height with a sticky header. `faifoTable` is its ketjs-
view island and `createFaifoTableView` renders the first page on the server. Rows come from manager
functions or from native URL navigation.

In React, use `FaifoTableIsland` to [mount the standalone island](/develop/react/#mount-stateful-islands).

## When to use

- Use it for the main table of a collection screen.
- Selection posts through a named form field, so a bulk action is an ordinary form submission.
- Each row has one keyboard link; the row the reader came back to is restored by the row anchor
  helpers.

When a client view renders `FaifoTable` with `selectionState`, the row checkboxes follow its IDs
even if the view keeps the same row elements. The header checkbox reflects the visible rows:
checked when all are selected, mixed when some are selected, and unchecked when none are selected.

While the rows on screen are being replaced, pass `busy`. They dim and take no click, Enter or Space, and
`labels.loading` is announced from a live region that stands before the table:

```tsx
<FaifoTable {...table} rows={page.rows} busy={page.pending} labels={{ ...labels, loading: 'Loading orders' }} />
```

On the first read, `loading={{ rows: 8 }}` draws the table with bars in its cells. To show them only when the
answer is slow, set [`--faifo-skeleton-delay`](/components/loading-indicators/#hold-the-bars-back-for-a-moment)
around the table; its lines and headings show at once.

A page script finds the record of a clicked row with [`tableRowParts`](/components/runtime/).
