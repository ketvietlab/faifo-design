---
title: "ActivityTimeline and AuditLog"
description: "What happened to a record, and who did it."
category: Data Display
order: 14
sources:
  - record/activity
specimens:
  - record-workspace/activity-audit
---
`ActivityTimeline` shows the events of a record in order; `AuditLog` shows field-level changes with
their author and time.

## When to use

- The application owns permission, redaction and queries. The components render every result state:
  loading, empty, partial and error.
