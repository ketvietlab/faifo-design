---
title: "ModalSheet"
description: "Record and picker content over the page."
category: Feedback
order: 5
sources:
  - patterns/modal-sheet
  - runtime/client-modal
specimens:
  - patterns/modal-sheet
  - patterns/workspace-modal
  - patterns/narrow-modal
---
`ModalSheet` presents a record, a picker or a short task over the current page, as a centred dialog
or a sheet at the end edge. It has a title, a scrolling body and a footer for actions.

## When to use

- Use it to create or edit a record without leaving the list the reader came from.
- Use `presentation="dialog"` for small forms and `sheet` for content that reads like a panel.
- A question before a destructive action is a `ConfirmDialog`.

## Notes

`attachClientModalInteractions` manages the focus lifetime of a sheet that a client island opens and
closes.

## Narrow dialogs

`size="narrow"` is 400px and `size="compact"` is 440px wide, for a dialog that asks only a few
things. Below 768px both are full screen like every other size.
