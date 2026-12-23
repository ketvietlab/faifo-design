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

## Hold the bars back for a moment

A quick answer reads better without a flash of bars. Set `--faifo-skeleton-delay` on an element of your own
around the content; the bars inside it wait that long before they show. The default is `0ms`.

```css
.orders-frame {
  --faifo-skeleton-delay: 150ms;
}
```

The token reaches every bar inside: `Skeleton`, the loading rows of `FaifoTable`, the placeholder of
`FaifoGrid` and the rows `RecordPage` holds. Only the bars wait. Their room, the table's lines and headings,
and the loading status for screen readers are there from the start.

The wait starts again when the bars are put into the page again, as when a frame moves to another parent.
Set the token to `0ms` on a frame whose bars are already on screen.
