---
title: "DataTable"
description: "A server-rendered table whose columns are data."
category: Data Display
order: 5
sources:
  - patterns/data-table
specimens:
  - patterns/data-table
  - patterns/data-table-stacked-card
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

## Compact cards on a phone

By default a stacked row lists every cell with its column name. For a list that is read rather than
edited, give columns a `stack` role together with `responsive: 'stack'`, and each row becomes a short
card below 48rem. Wider screens show the usual table.

The title of a row group wraps in a stacked list and its count stays beside it.

| `stack`    | Place in the card                                    |
| ---------- | ---------------------------------------------------- |
| `title`    | First line, start side                               |
| `aside`    | First line, end side, such as a status badge         |
| `line`     | A full-width line; the second and later ones are muted |
| `start`    | Last line, start side                                |
| `end`      | Last line, end side, such as an amount               |
| `hidden`   | Not shown and not announced on a phone               |

- A shown column without a role is a full-width line. An empty cell takes no line.
- `aside` and `end` take at most half of the card and wrap beyond that.
- Column names are not drawn. They stay before each value for assistive technology.
- With `rowHref`, the whole card opens the record; make the first column the `title`.
- Keep fields out of cards: a field that hides its label relies on the visible column name.
- A renderer that writes its own table markup sets `data-stack` on each cell (`class="fd-cell"`,
  `data-ui="cell"`) that has a role, alongside `data-label`.
