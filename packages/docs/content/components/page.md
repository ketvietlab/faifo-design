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
  - layouts/jsx-children-dashboard
  - record-workspace/canonical-recipes
  - record-workspace/canvas-recipes
wide:
  - layouts/jsx-children-dashboard
---
`Page` is the content column inside the shell; `PageHeader` names the screen and holds its primary
actions. `RecordCanvas` and `RecordSection` are the neutral canvas and grouped region that record
screens build on.

Supply the page body with either the `body` prop or JSX children. Both render in the same page
body slot. Keep `actions`, `meta`, and the other identity content in their named props. Code that
builds page props with an explicit `body` can keep using `PageProps`.

## When to use

- Most screens should start from a page pattern (`ListPage`, `RecordPage`, `WorkspacePage`), which
  already composes these.
- A page header has a title and actions, not a subtitle. Explanations belong in the region they
  explain: a `Surface`, a `Section` or an empty state.
