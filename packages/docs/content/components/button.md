---
title: "Button"
description: "Commands, navigation actions and the group that orders them."
category: General
order: 1
sources:
  - primitives/actions
specimens:
  - actions/button
  - actions/action-sizes
---
A `Button` runs a command; a `LinkButton` is a navigation that looks like a command; a `Link` is
inline navigation in text. `IconButton` is a named action shown as a symbol, and `ActionGroup`
orders several actions so a screen has one primary action and the rest stay quiet.

## When to use

- Use `Button` for something that changes data or state: save, confirm, add a line.
- Use `LinkButton` when the action is a destination with its own URL, so the reader can open it in a
  new tab.
- Use `Link` inside sentences and table cells. Do not style a link as a button to make it louder.
- Give a view one `variant="primary"` action. `tone="danger"` marks a destructive command; it does
  not replace the confirmation.
- Default actions match the height of inputs so a button lines up with the field beside it.
  `size="compact"` is an explicit choice for dense toolbars.
