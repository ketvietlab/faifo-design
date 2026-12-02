---
title: "Stack, Inline and Grid"
description: "The parents that own the gaps between siblings."
category: Layout
order: 1
sources:
  - layouts/layout
only:
  - Stack
  - Inline
  - Grid
  - LayoutGap
  - ResponsiveGap
specimens:
  - layouts/surface-section
  - layouts/stack-scroll-boundary
readme:
  - Stack and local scrolling
  - Side-by-side cards follow the room they have
---
A component owns its inside spacing; the gap between two components belongs to their parent. `Stack`
arranges children vertically, `Inline` in a wrapping row and `Grid` in fixed columns. All three take
their gaps from the spacing tokens, so the same role has the same distance on every screen.

## When to use

- Use `Stack` for the vertical rhythm of a region. `divided` draws a hairline between peer groups
  without framing any of them.
- Use `Inline` for a row of small things that may wrap: badges, actions, facts.
- Use `Grid` when the number of columns is a decision. Use `CardGrid` when it should follow the
  available width.
- Do not add margins to a child to push it away from its neighbour. Change the parent's `gap`.
