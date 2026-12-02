---
title: "ContextButton"
description: "A two-line control that selects the workspace context."
category: General
order: 4
sources:
  - interactions/context-button
specimens:
  - interactions/context-button
---
`ContextButton` shows which workspace context is in effect (a company, a branch, a warehouse) on two
lines, with an optional count, and opens the choice of another. The selection is owned by the
server: choosing a context is a navigation or a submitted form, not client state.

## When to use

- Use it for the one context that scopes everything on the screen.
- It is not a record card and not an ordinary command. A one-line command is a `Button`; a record
  summary is a `ContentCard`.
