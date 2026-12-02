---
title: "BarChart and ColumnChart"
description: "Magnitudes as real text, without a canvas."
category: Data Display
order: 11
sources:
  - data-display/bar-chart
  - data-display/column-chart
specimens:
  - data-operations/bar-chart
  - data-operations/column-chart
readme:
  - Change against a period and series over time
---
`BarChart` ranks named things on horizontal bars against one scale. `ColumnChart` shows a magnitude
over ordered periods, so a trend reads left to right. Both are HTML: values are text a reader can
select and a screen reader can read, and a row may link to the records behind it.

## When to use

- Use `BarChart` to rank or to show a rate against a fixed maximum.
- Use `ColumnChart` for a series over time, optionally stacked with a legend and a reference level.
- They are not a charting library. A chart that needs axes, zoom or several series types belongs to
  the application.
