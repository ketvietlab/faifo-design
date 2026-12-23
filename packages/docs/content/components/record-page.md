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
  - record-workspace/record-composition
wide:
  - application-structure/record-page
  - application-structure/record-page-loading
  - application-structure/record-page-loading-commands
  - application-structure/record-page-leading-rail
  - application-structure/record-page-stacked-rail
readme:
  - Facts and the rail on a record page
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
