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
