---
title: "HelpDrawer"
description: "Guidance for the current screen."
category: Feedback
order: 9
sources:
  - patterns/help-drawer
specimens:
  - application-structure/help-drawer
wide:
  - application-structure/help-drawer
readme:
  - Screen help and ecosystem Mermaid
---
`HelpDrawer` holds one guide owned by the current screen: a modeless panel at the end edge on
desktop, a full-screen page on a phone. The shell's help trigger and the shared runtime open it and
manage focus. Use the question-mark button in the example to try it.

Mermaid diagrams in screen help use the built-in `redux-color` theme in light mode and
`redux-dark-color` in dark mode, matching the flowchart themes selected by Mermaid Live Editor.
Faifo semantic classes can still highlight decisions and outcomes.

## When to use

- Each screen supplies its own content, usually `MarkdownContent`.
- A host with its own runtime wires only the drawers through `faifo-design/help/runtime`.
