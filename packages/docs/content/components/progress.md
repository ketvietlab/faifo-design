---
title: "Progress"
description: "How far along one task is."
category: Feedback
order: 3
sources:
  - primitives/progress
specimens:
  - navigation/progress
---
`Progress` is a four-pixel track that communicates how far a task has come without becoming another
panel.

## When to use

- Use it for a measured amount: uploaded, received, completed.
- For stages of a record use `StagePath`; for an unknown wait use `Spinner` or `Skeleton`.
