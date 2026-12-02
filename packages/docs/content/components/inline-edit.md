---
title: "InlineEdit"
description: "Edit one value in place."
category: Data Entry
order: 8
sources:
  - data-operations/inline-edit
specimens:
  - data-operations/inline-edit
---
`InlineEdit` turns a displayed value into an editor and back. The edit state is controlled, a native
form is the fallback, and a stale version or a rejected input is shown where the value is.

## When to use

- Use it for a single value a reader corrects often, such as a quantity in a row.
- Use a `RecordForm` when several values change together.
