---
title: "Spinner and Skeleton"
description: "An unknown wait, without layout shift."
category: Feedback
order: 8
sources:
  - interactions/spinner
  - interactions/skeleton
specimens:
  - interactions/feedback-runtime
---
`Spinner` marks a short wait inside a control or a region. `Skeleton` holds the shape of content
that is being read, so the layout does not move when it arrives.

## When to use

- Use a `Skeleton` for a region whose shape is known; use a `Spinner` for a small, short wait.
- A button that is working uses its own `loading` state.
