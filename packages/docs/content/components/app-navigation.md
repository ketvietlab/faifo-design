---
title: "AppNavigation"
description: "One navigation model: a sidebar on desktop, a drawer on a phone."
category: Layout
order: 5
sources:
  - layouts/app-navigation
specimens:
  - application-structure/app-navigation
  - patterns/sidebar-wrapped-navigation
readme:
  - Sidebar island slot height
---
`AppNavigation` renders the same groups and items as a persistent sidebar on wide screens and as an
accessible drawer on narrow ones. The parts (`NavigationHeader`, `NavigationGroup`,
`NavigationItem`, `NavigationTrigger`, `NavigationToggle`, `NavigationDrawer`) are exported for
shells that compose their own.

## When to use

- Pass one model for every breakpoint. Do not maintain a second menu for mobile.
- The active item is a fact of the URL; mark it on the server.
- Counts beside items are data the host provides, already filtered by what the reader may see.
