---
title: "Dialog"
description: "Modal questions and confirmations."
category: Feedback
order: 4
sources:
  - interactions/dialog
specimens:
  - interactions/dialog
---
`Dialog` is a named modal with native close and submit paths. `ConfirmDialog` asks before an action
that is hard to undo and is always a small centred dialog, on a phone too.

## When to use

- Use `ConfirmDialog` before delete, archive, remove, discard or reset.
- A confirmation never becomes a side sheet or a full-screen page. Record and picker content uses
  `ModalSheet`.
- Name the action on the confirm button; do not label it OK.
