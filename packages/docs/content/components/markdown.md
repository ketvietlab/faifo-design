---
title: "MarkdownContent"
description: "Server-rendered Markdown with safe links and diagrams."
category: Data Display
order: 16
sources:
  - content/markdown
  - runtime/mermaid
specimens:
  - application-structure/help-drawer
wide:
  - application-structure/help-drawer
---
`MarkdownContent` renders Markdown on the server with HTML escaped and unsafe links made inert.
`MermaidDiagram` keeps the source visible until the host renders it. The runtime
uses Mermaid’s built-in `redux-color` in light mode and `redux-dark-color` in dark
mode. Faifo semantic classes such as `faifo-positive` apply to explicitly marked
flowchart nodes.

## When to use

- Use it for guidance and notes written by people, such as screen help.
- The host bundles and pins Mermaid and registers it with `configureMermaidLoader`; presentation
  stays with the design system.
