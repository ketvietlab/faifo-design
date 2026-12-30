---
title: "ActivityTimeline and AuditLog"
description: "What happened to a record, and who did it."
category: Data Display
order: 14
sources:
  - record/activity
specimens:
  - record-workspace/activity-audit
  - record-workspace/planned-activities
  - record-workspace/activity-cards
---
`ActivityTimeline` shows the events of a record in order; `AuditLog` shows field-level changes with
their author and time.

`ActivityTimeline` takes `surface="card"` to draw each entry as a tinted card with an accent edge; the
default is the plain list.

## When to use

- The application owns permission, redaction and queries. The components render every result state:
  loading, empty, partial and error.

## Planned activities

`ActivityTimeline` is what happened. Planned activities are what is still to be done, scheduled and
completed in place by an island the application owns. Faifo Design styles that markup; the
application renders it, with `data-faifo-design` on the block or an ancestor. Each element carries the
class `fd-<hook>` beside `data-ui="<hook>"`, as in `<section class="fd-activity-record"
data-ui="activity-record">`; without the class it has no style:

| `data-ui` | Element |
| --- | --- |
| `activity-record` | The block. A card. |
| `activity-head`, `activity-title` | Its heading row. |
| `activity-schedule-trigger`, `activity-schedule-close`, `activity-submit` | Wrappers around the form's buttons. |
| `activity-schedule`, `activity-field`, `activity-attachment`, `activity-schedule-actions` | The scheduling form. |
| `activity-list`, `activity-item` | The list and one activity; `data-state` is `overdue`, `today`, `planned`, `done` or `canceled`. |
| `activity-item-head`, `activity-item-title`, `activity-type-name`, `activity-state` | The activity's heading. |
| `activity-item-note`, `activity-meta`, `activity-attachments` | Its details. |
| `activity-actions`, `activity-action-trigger`, `activity-cancel` | Its commands. |
| `activity-complete`, `activity-reschedule`, `activity-action-field`, `activity-action-label` | The inline forms. |
| `activity-loading`, `activity-empty`, `activity-error` | The list's states. |
| `activity-indicator`, `activity-indicator-icon`, `activity-indicator-count` | A top-bar link with the number due; `data-overdue="true"` marks late ones. |
