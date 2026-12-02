---
title: "NavList"
description: "A vertical list of destinations with an active item."
category: Navigation
order: 2
sources:
  - primitives/navigation
only:
  - NavItem
  - NavList
  - NavItemProps
specimens:
  - navigation/navigation-items
---
`NavList` renders a labelled list of `NavItem` links, one of which is current. It is the primitive
under local navigation: the sections of a settings area, the views of a module.

## When to use

- Use `AppNavigation` for the application's main navigation; use `NavList` for navigation local to a
  region.
- An item is a link. A choice that changes what one screen shows is `Tabs` or a filter.
