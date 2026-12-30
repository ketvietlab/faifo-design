---
title: "Tabs"
description: "Sibling views of one subject, each with its own URL."
category: Navigation
order: 3
sources:
  - primitives/navigation
only:
  - Tab
  - TabPanel
  - TabbedView
  - Tabs
  - TabItem
  - TabPanelProps
  - TabProps
  - TabbedViewProps
  - TabsProps
specimens:
  - navigation/navigation-items
  - navigation/tabs-page-scroll
---
`Tabs` switches between sibling views of the same subject. Each tab is a link, so the selected view
is part of the URL. `TabbedView` is the complete region: one stable tab bar and one `TabPanel` whose
content follows the page scroll.

A bar whose tabs do not fit scrolls sideways. With the design-system runtime attached, the bar scrolls to
the active tab when it appears and when another tab becomes active; the page does not move.

## When to use

- Use tabs for views that are peers: details, lines, history.
- Do not use tabs for a filter over one view. Periods, statuses and scopes are filters
  (`TimeframeFilter`, `FilterBar`).
- A tab panel adds no left or right padding; its content owns that.
