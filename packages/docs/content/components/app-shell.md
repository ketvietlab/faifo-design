---
title: "AppShell"
description: "The frame of an application: rail, top bar, navigation and main column."
category: Layout
order: 4
sources:
  - layouts/shell
only:
  - AppShell
  - AppTopbar
  - AppBrand
  - AppSwitcher
  - AppSwitcherHelp
  - AppSwitcherItem
  - AppSwitcherProps
specimens:
  - application-structure/app-shell
  - application-structure/standalone-app-shell
wide:
  - application-structure/app-shell
  - application-structure/standalone-app-shell
---
`AppShell` places the application switcher, the top bar, the navigation and the main column, and
keeps them in place while a screen changes. `AppTopbar` carries the application identity and the
search launcher, `AppBrand` the mark, and `AppSwitcher` the persistent rail between applications.

## When to use

- Render the shell once per document and let screens replace the main column.
- The host supplies destinations and translated names; the shell performs no permission check of its
  own.
- A single application without a suite rail uses the same shell with a full-width top bar.

## Right context panel

Use `rightRail` for supplemental content. The shell reserves an 18rem column when the main region has
at least 58rem available. In a narrower main region, attach the Faifo runtime to enable the context
toggle. It opens a non-modal panel over the work surface. Escape closes the panel from within it or
from the toggle and returns focus to the toggle. Without the runtime the panel is shown below main.

Use `rightRailLabels` to translate the panel name and toggle labels. Set a document-unique
`rightRailId` to associate the toggle with its panel in the server-rendered markup. The runtime
assigns a unique ID if the host omits it.

The panel is a named region after the work surface in the reading order. If your integration
selects the panel, use `[data-ui="app-main-layout"] > [data-ui="app-right-rail"]` inside `app-main`.
