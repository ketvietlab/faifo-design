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
  - application-structure/sidebarless-app-shell
wide:
  - application-structure/app-shell
  - application-structure/standalone-app-shell
  - application-structure/sidebarless-app-shell
---
`AppShell` places the application switcher, the top bar, the navigation and the main column, and
keeps them in place while a screen changes. `AppTopbar` carries the application identity and the
search launcher, `AppBrand` the mark, and `AppSwitcher` the persistent rail between applications.

## When to use

- Render the shell once per document and let screens replace the main column.
- The host supplies destinations and translated names; the shell performs no permission check of its
  own.
- A single application without a suite rail uses the same shell with a full-width top bar.

## Shell without a sidebar

Pass `sidebar={false}` for a workspace that owns its own layout inside `main`. There is no
`aside` or reserved sidebar width. `topbar`, `location`, and `rightRail` keep their normal
placement, and supplying `applications` keeps the desktop app rail.

Below 768px, `applications` gives the sidebarless shell its own **Switch applications**
disclosure. It sits beside the top bar when supplied and above main otherwise. In viewport mode
the launcher stays at the top when the document scrolls. The shared runtime puts the same
server-rendered app rail inside its drawer, makes main and the top bar inert while it is open, and
restores them when it closes. Escape and the close button return focus to the launcher. Without
JavaScript, tap the launcher again to close the non-modal app list without navigating. App
destinations remain native links. Pass `mobileApplications` with `openLabel` and `closeLabel`
to localize the controls, and `id` to set the drawer's document-unique ID when rendering multiple
shells, such as embedded previews. Omitting `applications` leaves no mobile app launcher.

## Content only

Set `data-faifo-shell="content"` on the root element to give main the whole window, for example
while one application has the screen to itself. The application rail, its phone launcher, the top
bar, the sidebar and the location bar are not displayed, so they take no focus and leave the
accessibility tree; main fills the single remaining track. The global search shortcut (⌘ K or
Ctrl K) opens search only while its launcher is on screen, so in this mode it leaves the key to the
page.

```js
document.documentElement.setAttribute('data-faifo-shell', 'content') // main only
document.documentElement.removeAttribute('data-faifo-shell') // the whole shell again
```

Removing the attribute shows the shell again as it was, without a reload, so drafts, scroll
positions and focus inside main survive. The shell never sets the attribute itself: the host
decides, usually with a toggle button carrying `aria-pressed` in the application's own header.
Keep that control inside main, since nothing else stays on screen. Set the attribute in an inline
script before first paint when a screen opens in this mode, so the shell does not flash on load.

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
