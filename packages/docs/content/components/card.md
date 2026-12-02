---
title: "Cards and metrics"
description: "Independently actionable objects, board cards and headline numbers."
category: Layout
order: 3
sources:
  - layouts/layout
only:
  - ContentCard
  - CardGrid
  - KanbanCard
  - KanbanGrid
  - Metric
  - CardGridProps
  - ContentCardProps
  - KanbanCardProps
  - KanbanGridProps
  - MetricChange
specimens:
  - layouts/content-card
  - layouts/kanban-card
  - patterns/metric-exact-long-value
readme:
  - Exact values in adaptive metric cards
---
`ContentCard` summarizes one record that can be acted on by itself; `KanbanCard` is its compact form
for board columns. `CardGrid` and `KanbanGrid` lay collections of them out by available width.
`Metric` shows one headline number with its label and change.

## When to use

- Use a card when the object has its own identity, link and actions. A group of fields is a
  `Section`, not a card.
- Use `CardGrid` when the count per row should follow the width of the container.
- Use `Metric` for an exact figure. Long amounts wrap inside the card instead of being clipped.
