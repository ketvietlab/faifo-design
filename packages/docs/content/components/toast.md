---
title: "Toast"
description: "Transient confirmation in a live region."
category: Feedback
order: 7
sources:
  - interactions/toast
specimens:
  - interactions/feedback-runtime
---
`Toast` confirms something that just happened, or reports background work with its progress.
`ToastRegion` is the live region that announces them.

## When to use

- Use it for a result that needs no decision: saved, sent, copied.
- An error the reader must act on stays on the page as a `Notice` or a field error.
