---
title: "Breadcrumbs"
description: "Where a screen sits in its hierarchy."
category: Navigation
order: 1
sources:
  - primitives/navigation
only:
  - Breadcrumbs
  - BreadcrumbItem
  - BreadcrumbsProps
specimens:
  - navigation/navigation-items
---
`Breadcrumbs` lists the ancestors of the current screen as links and ends with the current place.

## When to use

- Use it when a screen has a real parent the reader may return to.
- Do not use it to show progress through steps; that is a `StagePath`.
