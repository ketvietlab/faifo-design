---
title: "Badge, Tag and Status"
description: "Short labels that carry a state or a category."
category: Data Display
order: 2
sources:
  - primitives/status
  - record/display
only:
  - Badge
  - BadgeProps
  - Tag
  - TagProps
  - CountBadge
  - Tone
  - Status
specimens:
  - status/badges
---
`Badge` states a status with a tone. `Tag` labels a category the reader may have chosen.
`CountBadge` shows a number beside a label, and `Status` is the record-level state with its
indicator.

## When to use

- A tone carries meaning (`positive`, `warning`, `danger`, `info`); never rely on colour alone, the
  label says the state.
- Use `Tag` for classification, `Badge` for state.
- Announce a changing count only when the reader needs to hear it (`announce`).
