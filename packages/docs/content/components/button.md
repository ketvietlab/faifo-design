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
  - actions/back-action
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

## Page header commands

`ActionGroup` takes two more slots for the commands of a page header: `overflow` for the ⋯ menu and
`primary` for the next step. On a wide page they follow `actions` in that order. Below 768px the
primary command takes a row of its own, above the rest, and the menu moves to the header's top
corner. Give the other commands `viewport="wide"` and repeat them in the menu with
`viewport: 'phone'`; pass `overflowViewport="phone"` when the menu holds nothing else.

`BackAction` is the arrow back from a record: a link with `href`, a button without one for a page
whose owner closes it. `LockReason` says what unlocks a disabled command; point the command's
`describedBy` at its `id`. Inside a record header's actions it takes a line under the header.
