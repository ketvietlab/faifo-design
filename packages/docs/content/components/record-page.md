---
title: "RecordPage"
description: "One durable subject on a full page."
category: Page Patterns
order: 2
sources:
  - patterns/record-page
  - record/composition
specimens:
  - application-structure/record-page
  - application-structure/record-page-loading
  - application-structure/record-page-loading-commands
  - application-structure/record-page-leading-rail
  - application-structure/record-page-stacked-rail
  - application-structure/record-page-hidden-rail
  - record-workspace/record-composition
  - application-structure/record-page-back
  - application-structure/record-page-full
  - application-structure/record-page-document
wide:
  - application-structure/record-page-back
  - application-structure/record-page-full
  - application-structure/record-page-document
  - application-structure/record-page
  - application-structure/record-page-loading
  - application-structure/record-page-loading-commands
  - application-structure/record-page-leading-rail
  - application-structure/record-page-stacked-rail
  - application-structure/record-page-hidden-rail
readme:
  - Facts and the rail on a record page
  - A wider record page
  - A record page that waits for its record
---
`RecordPage` is the full page of one record: create, edit, inspect or advance its workflow.
`RecordSummary` is its identity header, `RecordActions` its actions and `RecordRail` the neutral
aside of facts beside the record.

## When to use

- Use it for a record the reader works on for a while or returns to by URL.
- The rail sits beside a wide record column and stacks by the page's own width, so a navigation
  sidebar beside it counts.
- Pass sections to the rail directly; do not wrap them in another stack or card.
- A rail of several cards is one `Stack` of `Surface`s: once the rail stacks, the cards sit side by
  side in 16rem columns, and a phone keeps one column.
- Pass `asideWhenStacked="hidden"` only when you know the rail has nothing a narrow page still needs,
  for example when its one card moved into the body. The component does not inspect the rail's content.

## A way back

Pass `back={<BackAction label="Back to list" href="/orders" />}` and the arrow, the title, the status
badges and the actions share one wrapping row. Below 768px the arrow stands in a column of its own
and the actions take the whole width. Long states wrap inside the header. See
[Button](/components/button) for the header commands and the lock reason. A page without `back` is unchanged.
