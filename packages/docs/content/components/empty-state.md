---
title: "EmptyState"
description: "One frame for an empty or loading region."
category: Feedback
order: 2
sources:
  - primitives/feedback
only:
  - EmptyState
  - LoadingState
  - EmptyVisual
specimens:
  - feedback/empty-loading
  - feedback/empty-visuals
  - feedback/empty-long-content
readme:
  - Empty states and long content
---
`EmptyState` is the same frame and size wherever a region is empty: an illustration, a title, a
message and an optional next step. Its badge names why the region is empty: nothing yet, first use,
no match, cleared, or not allowed. `LoadingState` holds the region while its content is read.

## When to use

- Say why the region is empty and what the reader can do about it.
- Use `visual="search"` after filters that match nothing, `start` to invite the first record, `done`
  for a cleared queue and `locked` for a region the reader may not see.
- Tables and lists show their own empty state; do not wrap them in another.
