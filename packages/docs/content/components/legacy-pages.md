---
title: "FormPage, DashboardPage and BoardPage"
description: "Compatibility patterns for screens that already use them."
category: Page Patterns
order: 6
sources:
  - patterns/form-page
  - patterns/dashboard-page
  - patterns/board-page
specimens:
  - patterns/form-page
  - patterns/dashboard-page
  - patterns/board-page
wide:
  - patterns/form-page
  - patterns/dashboard-page
  - patterns/board-page
---
These three patterns are deprecated. They remain for existing screens and are not starting points
for new ones.

## When to use

- Use `RecordPage` instead of `FormPage`.
- Compose an overview with `WorkspacePage layout="flow"` instead of `DashboardPage`.
- Compose a board, a schedule or a timeline with `WorkspacePage layout="canvas"` instead of
  `BoardPage`.
