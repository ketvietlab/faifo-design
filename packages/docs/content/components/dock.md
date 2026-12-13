---
title: "Dock"
description: "Non-modal panels for a task that runs beside the page."
category: Layout
order: 7
sources:
  - patterns/dock
specimens:
  - patterns/dock
readme:
  - Docks for tasks beside the page
---
A `Dock` holds a task that continues while the reader works on the page under it: a phone call, a
chat conversation. It takes no focus and does not block the page. `DockRegion` is the page's one
place for docks, at the bottom end of the viewport; it shows only while it holds one and reserves
scroll room so the dock never covers the last row. That room comes from a container style query,
so Firefox before 151 and Safari before 18 show the dock without reserving it.

## When to use

- Use it for a parallel task with its own lifetime.
- It is not a dialog. A question uses `ConfirmDialog`; record content uses `ModalSheet` or `Peek`.
