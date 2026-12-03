---
title: "Peek"
description: "A non-modal first look at one item of a spatial view."
category: Layout
order: 8
sources:
  - patterns/peek
specimens:
  - patterns/peek
  - patterns/peek-client-close
wide:
  - patterns/peek
  - patterns/peek-client-close
readme:
  - Peek beside a spatial view
---
`Peek` summarizes one record beside a spatial view such as a tape chart, a timeline or a board. The
view stays interactive: picking another item replaces the content. `PeekLayout` docks the peek as a
rail from 64rem and as a sheet over the lower part of the view below that.

## When to use

- Use it for the first look at an item when the reader will keep moving across the view.
- Open the full record in a `RecordPage` or a `ModalSheet` when the reader starts editing.
- Keep which record is peeked in the URL so the state survives a reload and Back.

## Notes

`attachPeekInteractions` (see [Runtime](/components/runtime/)) manages focus when an application
island renders and replaces the peek.
