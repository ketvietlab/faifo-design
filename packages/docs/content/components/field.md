---
title: "Field"
description: "One labelled control with help and error, for any input type."
category: Data Entry
order: 1
sources:
  - primitives/field
specimens:
  - fields/field
  - fields/field-action
  - fields/field-width
  - field-states/advanced-fields
readme:
  - A short entry with its command
  - A control as wide as its value
---
`Field` renders a label, a control, help text and an error in one frame, and dispatches on `type` to
the right control. The label always stacks above the control; help and error sit below it on the
label's start edge.

## When to use

- Use `Field` when a form is described as data, as `RecordForm` does. Use the typed components
  (`TextField`, `Select`, `DatePicker`…) when composing JSX directly.
- Size a control by its value with `width`: `xs` for a few characters, `sm` for an amount or a date,
  `md` for a short choice. A name or a note fills its column.
- Pass the error from the server. The field shows it, marks the control invalid and keeps the value.
