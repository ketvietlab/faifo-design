---
title: "DatePicker"
description: "Civil dates, ranges, local time and reporting periods."
category: Data Entry
order: 5
sources:
  - forms/date-time
  - forms/date-presets
specimens:
  - form-controls/date-time
readme:
  - Date pickers
---
`DatePicker`, `DateRangePicker`, `DateTimePicker` and `TimePicker` submit civil dates and local wall
time unchanged, and fall back to the native field without JavaScript. `DatePresetPicker` offers a
fixed set of reporting periods resolved in the caller's business timezone.

## When to use

- Use `DateRangePicker` for one visible range; its two named boundaries remain the form contract.
- Use `DatePresetPicker` on dashboards, where the period is one of a few named ranges.
- Days are written and typed in the order of the reader's language.

## Notes

`faifo-design/date-picker` and `faifo-design/date-picker/runtime` are narrow entry points for hosts
that need only the pickers.
