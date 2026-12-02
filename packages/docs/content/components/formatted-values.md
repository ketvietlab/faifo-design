---
title: "Formatted values"
description: "Dates, numbers and money in the reader's locale."
category: Data Display
order: 4
sources:
  - record/formatted-values
specimens:
  - record-workspace/record-display
---
`FormattedDate`, `FormattedNumber` and `FormattedMoney` render a value in the reader's locale with
the right semantics, so the same amount looks the same in a table, a card and a record.

## When to use

- Use them wherever a value is displayed rather than formatting strings by hand.
- Numbers in tables are tabular and right-aligned by the column, not by the formatter.
