---
title: "DescriptionList"
description: "The facts of a record as labelled pairs."
category: Data Display
order: 3
sources:
  - record/display
only:
  - DescriptionList
  - KeyValue
  - KeyValueProps
specimens:
  - record-workspace/record-display
  - record-workspace/record-facts-fill
  - record-workspace/record-facts-pairs
wide:
  - record-workspace/record-facts-pairs
readme:
  - Short facts in two columns
---
`DescriptionList` shows label and value pairs: in columns, or as one strip divided by hairlines
under a record title. `KeyValue` is a single pair.

## When to use

- Use it for read-only facts of a record. Editable values belong in a `RecordForm`.
- `columns="auto"` fits columns to the width of the list, so lists of the same width align.
