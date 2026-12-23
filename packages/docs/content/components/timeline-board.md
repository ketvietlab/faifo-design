---
title: "TimelineBoard"
description: "Resources down the side, time across, one bar per booking, shift or job."
category: Data Display
order: 9
sources:
  - interactions/timeline-board
specimens:
  - data-operations/timeline-board
readme:
  - "Resources over time: TimelineBoard"
---
A timeline board answers who or what is taken, when and by whom: rooms and stays, machines and hires,
people and shifts. `createTimelineBoardView` returns the board for a ketjs-view island. The board owns
the grid, the scroll, the rows it draws and the keyboard; the application passes rows, bars and totals
and answers when a reader opens or selects one.

## When to use

- Use it when bars span several columns and readers compare resources side by side.
- For a small table of values per resource and period, use `DataMatrix`.
- For events in the order they happened, use `ActivityTimeline`.

[See a room plan of 320 rooms](/examples/ketjs-view/room-plan/), with filters, a pager and a `Peek`.

## Name the state of every bar

`status` is required because colour alone does not say it. A bar reads as its row, label, period and
status: “Room 101, Alex Chen, 12/08–14/08 · 2 nights, In house”. Give a row a `label` when its `name` is only
a number.

:::note[Platforms]
The board is available for ketjs-view. The HTML and React entries export `TimelineBoardLegend` only.
:::
