---
title: "FullScreenPage"
description: "An application's own screen, shown as the whole screen."
category: Page Patterns
order: 5
sources:
  - patterns/full-screen-page
specimens:
  - application-structure/full-screen-page
wide:
  - application-structure/full-screen-page
readme:
  - Full-screen page
---
`FullScreenPage` shows an application's own screen edge to edge below the shell's location bar, for
example a chat inbox with a conversation list, a thread and a composer.

## When to use

- Use it when the screen lays out its own regions and each region scrolls by itself, so the document
  must not scroll.
- The screen has no page header of its own; the title is its visually hidden heading.
- Use `EmbeddedPage` instead when the content is a page served by another site.
