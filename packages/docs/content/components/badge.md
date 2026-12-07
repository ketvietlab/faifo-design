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
  - TagHue
  - CountBadge
  - Tone
  - Status
specimens:
  - status/badges
  - status/solid-tags
---
`Badge` states a status with a tone. `Tag` labels a category the reader may have chosen.
`CountBadge` shows a number beside a label, and `Status` is the record-level state with its
indicator.

## When to use

- A tone carries meaning (`positive`, `warning`, `danger`, `info`); never rely on colour alone, the
  label says the state.
- Use `Tag` for classification, `Badge` for state.
- A `Tag` is outlined and quiet by default. Give it `variant="solid"` when the category has to be
  spotted in a dense row, such as a customer label beside a conversation: `tone` picks the fill and
  the label is white in both colour schemes. Keep solid tags to the few that matter; a row of them
  competes with the primary action.
- A solid tag also takes `purple`, `teal` or `pink`. These hues mean nothing: use them where a
  person picks a colour to tell their own categories apart, and keep the semantic tones for a
  category that is good, risky or wrong.
- `size="small"` fits a tag into a list row.
- Announce a changing count only when the reader needs to hear it (`announce`).
