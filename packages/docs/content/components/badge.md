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
  - TagAdd
  - TagAddProps
  - CountBadge
  - Tone
  - Status
specimens:
  - status/badges
  - status/solid-tags
  - status/tag-add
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
- Close a row of tags the reader can add to with `TagAdd`, not a hand-made button. It opens a
  picker (`expanded` and `controls`), follows a link (`href`) or submits a form command
  (`command`). A plus alone is named by `label`, which is also its tooltip; give it
  `showLabel` where there is room or no tag yet. Match the tags' `size`, and use `disabled`
  while the record cannot take another tag.
- Announce a changing count only when the reader needs to hear it (`announce`).
