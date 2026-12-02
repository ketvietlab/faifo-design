---
title: "Page and PageHeader"
description: "The content column of a screen and its identity."
category: Layout
order: 6
sources:
  - layouts/shell
only:
  - Page
  - PageHeader
  - RecordCanvas
  - RecordSection
  - PageHeaderProps
  - PageProps
specimens:
  - record-workspace/canonical-recipes
  - record-workspace/canvas-recipes
---
`Page` is the content column inside the shell; `PageHeader` names the screen and holds its primary
actions. `RecordCanvas` and `RecordSection` are the neutral canvas and grouped region that record
screens build on.

## When to use

- Most screens should start from a page pattern (`ListPage`, `RecordPage`, `WorkspacePage`), which
  already composes these.
- A page header has a title and actions, not a subtitle. Explanations belong in the region they
  explain: a `Surface`, a `Section` or an empty state.
