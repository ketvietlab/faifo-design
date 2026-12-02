---
title: "ReorderList"
description: "Order rows by dragging or with move controls."
category: Data Entry
order: 9
sources:
  - interactions/reorder-list
specimens:
  - fields/reorder-list
---
`ReorderList` lets a reader order editable rows. Its content stays the caller's; the control emits
the ordered ids through one native field, and move controls accompany the drag handles for keyboard
use.

## When to use

- Use it when order is data: priorities, steps, the sequence of sections.
