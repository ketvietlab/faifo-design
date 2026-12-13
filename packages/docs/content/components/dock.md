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
scroll room so the dock never covers the last row. While it holds a dock, toasts move to the top
end and a modal sheet or dialog ends above the dock.

These adjustments come from a container style query. In Firefox before 151 and Safari before 18,
which do not have one, the design-system runtime (`attachDesignSystemInteractions`) marks the scope
with `data-faifo-dock-presence="fixed"` while it holds a fixed dock, and the same adjustments apply
on that attribute. The mark follows docks as they open, close or change placement. A page that does
not run the runtime shows the dock without these adjustments in those browsers.

## When to use

- Use it for a parallel task with its own lifetime.
- It is not a dialog. A question uses `ConfirmDialog`; record content uses `ModalSheet` or `Peek`.
