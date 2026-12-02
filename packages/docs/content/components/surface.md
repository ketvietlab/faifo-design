---
title: "Surface, Section and Disclosure"
description: "Working regions on the canvas and the groups inside them."
category: Layout
order: 2
sources:
  - layouts/layout
only:
  - Surface
  - Section
  - Disclosure
specimens:
  - layouts/surface-section
  - layouts/disclosure
  - patterns/peer-section-dividers
---
`Surface` is a working region on the page canvas: one panel with one border level. `Section` is a
titled group inside it. `Disclosure` keeps secondary detail behind one line that still says
something at a glance.

## When to use

- Use one `Surface` per working region. Do not nest a framed panel inside another to add emphasis.
- Use `Section` to title a group inside a surface or a page; it does not draw a second frame.
- Use `Disclosure` for detail most readers skip. Put what the closed line should say in `meta`.
