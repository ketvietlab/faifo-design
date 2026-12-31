# Changelog

Every pull request that changes the API or behaviour of the design system adds an
entry under **Unreleased**. A release renames that heading to its version number
(see *Changelog* in the README). A version without a heading below has no
recorded entry.

Releases up to 0.1.44 were published as `@ketvietlab/design-system`. Their entries are shown
with today's identifiers, so a name below can be searched for in the current source.

## Unreleased

### A cover picture grid and a rail hidden when stacked

- `DropZone variant="picture-grid"` takes `pictureLayout="cover"`: the first picture spans the row,
  the rest are square in three columns and the add tile spans the row while there are no pictures.
- It also takes `addTile="compact"`: below 48rem the add tile's least height is
  `--faifo-control-height-lg`, with no change of columns.
- `RecordPage` takes `asideWhenStacked="hidden"`: the rail stays beside a wide record and is hidden
  once the page stacks. Both are opt-in; the defaults are unchanged.

### A stacked wide-window record page with a grid

- A `RecordPage` with `asideBreakpoint="wide-window"` and a `FaifoGrid` in its body has 12px between
  the record and the rail stacked under it. It had 32px.

### The phone menu of a record header with a way back

- Below 768px the "⋯" menu of a `RecordPage` with `back` sits on the title's line and ends where the
  command below it does. It was 12px low, over the status badges, and 8px short of the edge.

### Wider record pages, a larger type scale and paired facts

Additive and opt-in. A page that uses none of these renders the same markup and looks as it did.

- `data-type-scale="large"` on the root element (or a `data-faifo-design` scope) raises `2xs` to 12px,
  `xs` to 13px, `sm` and `base` to 14px, `md` to 15px and `lg` to 16px. Control heights stay, and a
  phone's inputs keep 16px.
- `RecordPage` takes `width="full"`: up to 120rem, a 22.5rem rail beside the record from 61.25rem of
  page width, header commands flush with it.
- `RecordPage` takes `asideBreakpoint="wide-window"`: the rail stacks in a window narrower than
  110rem (1760px).
- `DescriptionList` takes `narrowColumns={2}`: two columns under 34rem. An item takes `long` to use
  the whole row.

### Components are styled by `fd-` classes (breaking)

The stylesheets select a component by a class, `.fd-action`, where they selected `[data-ui="action"]`.
A browser finds the rules of a class directly, while a rule keyed on an attribute is tried against every
element that has the attribute, so a large page recalculates its styles faster.

- Every element a component or the runtime renders carries `fd-<hook>` beside `data-ui="<hook>"`.
- `data-ui` and every state and variant attribute are unchanged. Selectors in application code, tests and
  stylesheets still match. Specificity and cascade layers are unchanged.
- **Markup an application writes itself with a hook of this package loses its style** until it has the class:
  `<button data-ui="action">` becomes `<button class="fd-action" data-ui="action">`. The same holds for HTML
  saved or cached from 0.8 and served with the 0.9 stylesheet, a sanitizer that drops `class`, and a script
  that assigns `className` on a component's element and so removes its classes. It holds too for the
  planned-activity markup of 0.8.7 (`activity-record`, `activity-indicator`).
- `faifo-design-migrate-classes` rewrites stylesheet selectors and plain HTML and JSX tags, and lists every
  other place with the class it needs.
  [Upgrade from 0.8.3](https://design.faifo.app/develop/migration/#upgrade-from-0-8-3-to-0-9-0) has the steps.
- `designSystemHookRestyles`, the hook ratchet and `faifo-design-layout-audit` count a rule written with
  `.fd-<hook>` as one written with `[data-ui="<hook>"]`. A hook ratchet report now shows the selector as
  written. `hookClass` and `HOOK_CLASS_PREFIX` are new exports of `faifo-design/contract`.
## 0.8.7

### Record headers, planned activities and narrow dialogs

Additive. A page or dialog that uses none of these renders the same markup and looks as it did in 0.8.6.

- `RecordPage` takes `back`: the arrow, the title, the status badges and the actions share one wrapping
  row, and long states wrap inside the header. `BackAction` is the arrow.
- `ActionGroup` takes `overflow` (with `overflowViewport="phone"`) and `primary` for a page header. Below
  768px the primary command takes its own row and the overflow menu moves to the header's top corner.
- `ActivityTimeline` takes `surface="card"` to draw each entry as a tinted card.
- `LockReason` says what unlocks a disabled command, on its own line under a record header.
- `ModalSheet` and `Dialog` take `size="narrow"` (400px) and `size="compact"` (440px); full screen below 768px.
- Planned activities: the `activity-record` family of `data-ui` hooks, and `activity-indicator`, are styled
  for an application island. They are now part of `HOOKS`, so a host stylesheet that restyles them is
  reported by the hook ratchet.
- A planned activity stacks its note, due date, assignee and attachments under its title. Markup that
  inherited the two-column grid of the timeline entry squeezed them into a second column.
- On a phone, a long group title of a `DataTable` with `responsive="stack"` wraps beside its count, also
  where a host stylesheet keeps header cells on one line.
- The runtime scrolls a `Tabs` bar that does not fit so the active tab is in view. The page does not move,
  and a bar the person scrolled stays put until another tab becomes active.

## 0.8.6

### Lines, status fills and secondary text are stronger

Frames, field borders and tinted fills were so close to the surface under them that screens looked faint.
Their colours now stand further from it, in the light and dark themes and in the `grouped` presentation.

- Frames and dividers (`--faifo-panel-border`, `--faifo-sidebar-border`) and control borders
  (`--faifo-border-default`, `--faifo-border-strong`, `--faifo-input-border`) are darker in light and
  brighter in dark. In light, a field's border goes from 1.37:1 to 1.68:1 against its fill.
- The backgrounds of the positive, warning, danger and info tones are more saturated, and so are their
  borders in light. Warning text is darker in light; the text of a danger badge is lighter in dark.
- Table headers, hovered and selected rows, and hovered and pressed controls have a more visible fill.
- Secondary text, muted text, placeholders and column names have more contrast.
- `--faifo-surface-raised` is white in light, and the depth under a resting Button is slightly stronger.

No token is renamed or removed, and no size, spacing or font changes. Screenshot baselines need a refresh.

## 0.8.5

### DataTable rows can stack as compact cards

A column may name its place in a stacked row with `stack`: `title`, `aside`, `line`, `start`, `end`
or `hidden`. Below 48rem a `responsive: 'stack'` table that names any role draws each row as a short
card: no visible column names, no line for an empty cell, the whole row still opening its record.
Column names remain available to assistive technology. A renderer with
its own markup gets the same result by setting `data-stack` on its cells. Tables that name no role,
and all tables on wider screens, render as in 0.8.4.

## 0.8.4

### FaifoGrid choices stay beside the cell being edited

The popup of a `select` or `combobox` cell is placed as soon as it opens, including while a column's
`search` is running and after it fails; before, it showed away from the cell until results arrived.
It now also follows the cell when the page or a box around the grid scrolls, and is shortened when
neither side of the cell has room for it instead of covering the cell.

## 0.8.3

### Use KetJS View 1.2.0-rc.3

Faifo Design pins `@faifoapp/ketjs-view` to `1.2.0-rc.3`. An application that uses this package pins KetJS,
KetJS View and KetJS View Tools to the same version, so that it installs one renderer.

The renderer's code is the same as in 1.2.0-rc.2, and Faifo Design components behave as in 0.8.2.

## 0.8.2

### Use KetJS View 1.2.0-rc.2

Faifo Design pins `@faifoapp/ketjs-view` to `1.2.0-rc.2`. An application that uses this package pins KetJS,
KetJS View and KetJS View Tools to the same version, so that it installs one renderer.

The renderer's rendering, hydration, island, signal, store and JSX code is the same as in 1.1.0-rc.5, and
Faifo Design components behave as in 0.8.1. The renderer adds page routing and Mirror persistence, and
changes its experimental forms: [Upgrade from 0.8.1](https://design.faifo.app/develop/migration/#upgrade-from-0-8-1-to-0-8-2)
says what an application that uses them checks.

## 0.8.1

### Porto Faifo fonts v1.1.2

Porto Faifo Sans redraws the shapes that looked rough at heading sizes, in every weight: `2`, `s`, the
shoulders of `n` `m` `u`, the bowls of `b` `d` `p` `g`, the circumflex, the hook above and the horn of
`ơ` `ư`. The bar of `đ` is longer, so it no longer reads as `d` at text sizes. The bundled Sans and Mono
faces now report font version 1.102; the outlines of Porto Faifo Mono are unchanged. Font fallback
metrics are unchanged. At large optical sizes `đ` is wider by at most 8 of 2048 units; an application
changes nothing in its code.

## 0.8.0

[Upgrade from 0.7.1](https://design.faifo.app/develop/migration/#upgrade-from-0-7-1-to-0-8-0) lists what an
application checks or changes.

### TimelineBoard shows resources over time

`createTimelineBoardView` draws a grid of resources and time for a ketjs-view island: bars across several
columns, sticky headings and row headers, summary rows, groups, and only the rows near the scroll. The board is
one tab stop with arrow-key movement, and every stop reads its row, dates and state. The application passes the
rows and bars and answers `onOpen` and `onSelect`. `TimelineBoardLegend` names what the bars look like and is
also exported from `faifo-design/html` and `faifo-design/react`.

### SearchFilter says why it applies and can drop what waits

`SearchFilterIntegration.apply`, `mountSearchFilter`'s `onApply` and the
`faifo:search-filter-navigate` event receive the cause of the apply: `typing`, `submit` (Enter) or
`filter`. The controller of `createSearchFilterView`, the handle of `mountSearchFilter` and the `ref` of
`SearchFilterIsland` gain `pending()` and `cancel()`: `cancel` drops the typing pause and the request in
flight and shows the last answered query again, so a list no longer listens to the field's keys or
mounts the bar anew. New types: `SearchFilterApplySource`, `SearchFilterApplyContext`,
`SearchFilterController`, `SearchFilterHandle` and `SearchFilterIslandProps`.

The cause is optional in the types, so existing code compiles unchanged. With a `manager`, a cancelled or
superseded apply now aborts its request.

`pending()` and `cancel()` are required in what `createSearchFilterView`, `searchFilter` and `mountSearchFilter`
return. An object of your own typed as that result, such as a test double typed
`ReturnType<typeof mountSearchFilter>`, must add both: `pending: () => false` and `cancel: () => false`.

A filter chosen during the typing pause now sends one request with the text. It used to send a second
one when the pause ended.

### SearchFilter reads and shows numbers in the reader's language

`SearchFilterConfig` gains `numberLocale`. With `vi`, a number filter reads "28.600,5" and sends `28600.5`,
its chip shows "28.600,5", and the search field offers a number typed that way. Text that is not a number
stays in the field with `labels.customFilterNumberError` under it. `searchFilterRuleLabel` takes the same
`numberLocale` for labels a server writes. Stored rules stay plain decimals. The facet of a
number rule carries the `numberLocale` its label was written in, so a search saved in one language shows its
numbers in the language it is opened in. Without `numberLocale` nothing changes.

### ListChrome keeps several values of a hidden field

`search.hidden` and `sort.hidden` accept an array for a name (`ListHiddenFields`), so a scope of several
companies survives a form sent before the page's scripts run.

Values you pass as strings keep working. Code that reads `ListSearch['hidden']` or `ListSort['hidden']` as
`Record<string, string>` no longer compiles: type it as `ListHiddenFields` and accept an array for a name.

### Number fields take the locale of their form or page

`RecordForm` gains `numberLocale` for its number and decimal fields. `NumberField` and `MoneyField` accept
`locale="inherit"`, which takes `data-number-locale` of the form, else the nearest `lang`. Fields without a
locale keep the native number input.

`auditMoneyFields` (`faifo-design/contract`) reports money fields without a locale in rendered HTML.
`faifo-design-layout-audit` runs it over `.html` files and the new `enforceHtml` globs of its
configuration.

### Public parts of fields, comboboxes, table rows and grids

`fieldParts`, `invalidFields`, `comboboxParts`, `tableRowParts` and `gridParts` return the parts of the
component around a node, so a page script no longer looks for internal `data-ui` hooks.

### FaifoGrid reports the cell being edited

`FaifoGridApi` gains the method `editing()`: the cell whose editor is open as `{ id, key, changed }`, or
`null`. `createFaifoGrid`, `mountFaifoGrid` and `FaifoGridIsland` take
`onEditingChange`, and the grid dispatches `faifo:grid-editing`. A closing is
reported after the grid holds the edit. `editing()` is required in the type, so an object of your own typed
as `FaifoGridApi`, such as a test double, must add it. New type: `FaifoGridEditing`. Grid rows carry their ID in `data-row`.

### Rows of a busy FaifoTable take no commands

While `busy` is set, or a mounted table reads its next page, the retained rows ignore clicks, Enter and
Space, their controls carry `aria-disabled`, and `labels.loading` is announced. Focus, headings, tools and
the pager keep working. A page that already announces the wait beside a busy table should drop its own
message. While one group is read the other rows stay usable.
The announcement is a new visually hidden element, `<span role="status">`, that stands before the table as
its sibling. It is rendered when `busy` is set, `false` included, and in a table that reads its own rows
(`manager.listFunction` or `mountFaifoTable`). A selector or test that expects the table to be the first or
only child of its container must allow for it. When sorts or pages overlap, only the latest
answer changes the rows and ends the wait.

### RecordPage keeps its header height while loading

`loading: { label, slots }` holds a row for each header slot the record will fill.

`actionSize` (`default` or `large`) keeps room for one row of commands of that size, whether or not the record
has any. `titleLines={2}` keeps two lines for the title on a narrow page. Pass both while the page loads and
after. On a narrow page a record without commands keeps their row empty. `FormPage` takes both. New type:
`RecordPageActionSize`.

### Skeleton bars can wait before they show

`--faifo-skeleton-delay` (default `0ms`), set on any element around them, holds back the bars of `Skeleton`, the
loading rows of `FaifoTable`, the placeholder of `FaifoGrid` and the rows `RecordPage` holds. Only the bars
wait: their room, the table's lines and headings and the announced status are there from the start.

## 0.7.1

### Use KetJS View 1.1.0-rc.5

Faifo Design pins `@faifoapp/ketjs-view` to `1.1.0-rc.5`. Update host dependencies that pin
KetJS or KetJS View to `1.1.0-rc.5` to share one renderer installation with Faifo Design.
For Faifo Design consumers the renderer's only API change is the optional `load` field
(`eager`, the default, or `idle`) on an island definition; components behave as in 0.7.0.

## 0.7.0

### Icons are imported one by one, and names need registering

Each Porto Faifo symbol is now its own export of the new `faifo-design/icons` entry
(`iconPlus`, `iconArrowDown`, …: `icon` and the name in PascalCase). `Icon` takes it as
`icon={iconPlus}`, and every component `icon` prop (`Button`, `LinkButton`, `EmptyState`,
`Badge`, `MediaLabel.placeholder`, `AppSwitcher` items) takes the same data. A bundle now holds
only the symbols it imports: a bundle that draws three icons went from about 178 kB to 5 kB
minified, and one that renders `Button` and `Notice` from 181 kB to 12 kB. Components draw their
own glyphs from single exports, and their markup is unchanged.

**Breaking:** a name (`<Icon name="plus">`, `<Button icon="plus">`) draws only once it is
registered, and nothing registers names by default. An unregistered name throws when it
renders, and the message names the export to use. To keep code that passes names working:

- `import 'faifo-design/icons/legacy'` once in the application entry registers every name and
  puts every symbol in that bundle, as before; or
- `registerIcons({ plus: iconPlus, x: iconX })` registers only the names listed.

To move to the new form, replace `name="arrow-down"` with `icon={iconArrowDown}` and
`icon="plus"` with `icon={iconPlus}`, importing each from `faifo-design/icons`. `name` is
deprecated. New types: `IconData`, `IconPath`, `IconSource` (data or a name) and `IconLook`.

`package.json` now declares `sideEffects` (the stylesheets, `runtime/auto.js`,
`icons/legacy.js`, the KetAtlas island runtime and the CLIs), so bundlers drop unused modules
and code splitting shares Faifo Design between entries in one chunk. The HTML entry's renderers
are marked pure for the same reason. The React markup bundle shrinks from 349 kB to 217 kB.

## 0.6.0-rc.0

### Use KetJS View 1.1.0-rc.4

Faifo Design pins `@faifoapp/ketjs-view` to `1.1.0-rc.4`. Update host dependencies that pin
KetJS or KetJS View to `1.1.0-rc.4` to share one renderer installation with Faifo Design.
Static sites that use `ket-view` should update `@faifoapp/ketjs-view-tools` to the same version.
Build and deploy the server markup and browser islands together so they use the same renderer.
Use Node.js 24.24.0 or later on 24.x, or 26.15.0 or later.

In host templates, rc.4 rejects unknown character references and incomplete markup. Reactive
`value`, `checked`, and `selected` bindings now update controls after users edit them. Static
sites must explicitly link stylesheets from `public/assets/` in `head.links`. See the
[KetJS rc.4 upgrade guide](https://ketjs.dev/docs/upgrading/#changes-in-1-1-0-rc-4) for the full
set of host changes.

## 0.5.10

### Page-wide `:has()` rules no longer restyle the whole page on every change

Some layout rules put `:has()` on a large element before the element they styled, such as
`[data-faifo-design]:has(dock-region …) [data-ui="app-main"]`. Chromium then restyled every
element under that ancestor on any change its argument could match: on a 2,457-element page,
toggling `hidden` or inserting a node deep in the main column cost about 67 ms per change. It now
costs under 1 ms, with the same look.

- A fixed `DockRegion` holding a dock sets `--faifo-dock-presence: fixed` on the scope, and the
  scroll room of `app-main`, the modal layer and sheet heights, and the toast offset come from
  `@container style(--faifo-dock-presence: fixed)`. In browsers without container style queries
  (Firefox before 151, Safari before 18), `attachDesignSystemInteractions` marks each scope that
  holds a fixed dock with `data-faifo-dock-presence="fixed"` and keeps the mark current as docks
  come, go or change placement; the same rules apply on that attribute, so the dock makes room
  as it did in 0.5.9. Browsers with style queries get no mark and no observer. A page that does
  not run the runtime keeps the dock without that room in those older browsers.
- A `RecordPage` with a rail and a `FaifoGrid` in its body sets
  `--faifo-record-page-measure: wide`, read by the same style query. In browsers without style
  queries the rail stacks at the default width; pass `asideBreakpoint="wide"` to stack it at the
  wide width everywhere. Grouped pages follow the same rule.
- The app switcher, navigation branches without icons, a metric with its icon after the value, a
  full-width FaifoGrid row with a drag handle, label-less `RecordForm` grids, the narrow `Field`
  grid and a collapsed `Dock` without a footer now find their sibling with a sibling combinator
  or a `:has()` on the styled element itself.

A test now fails when a `:has()` outside the selector's subject sits on the scope or on any
element larger than a row, a cell, a toast or a navigation trigger.

### Give the main column the whole window with a root attribute

`data-faifo-shell="content"` on the root element hides an `AppShell`'s own regions: the application
rail and its phone launcher, the top bar, the sidebar and the location bar. They take no focus and
leave the accessibility tree, and main fills the single remaining grid track. Removing the attribute
shows the shell again unchanged, without a reload. While its launcher is hidden, the search shortcut
(⌘ K or Ctrl K) opens nothing and leaves the key to the page. The host sets the attribute and owns
the control that toggles it; the shell's markup and its existing CSS hooks and slots are unchanged.
The rules hang on the root's own attribute and use no `:has()`.

## 0.5.9

### Update a Lightbox gallery without reopening it

`createLightbox` controllers can call `update(items)` to replace an open gallery. The viewer
keeps the selected image by URL, its zoom and pan, and focus on a control that still exists.
If the image disappears, the viewer selects a surviving neighbor and resets the view. An empty
gallery closes the viewer and restores focus to the original trigger.

## 0.5.8

### Compose page and layout content with JSX children

`Page`, `Section`, and `Surface` accept children in the existing `body` slot. `Stack` and `Grid`
accept a single child, siblings, or mapped arrays in the existing item layout. Supply one source
of content per component. Existing `body` and `items` calls remain supported in the KetJS, HTML,
and React entries.

## 0.5.7

### Use @faifoapp/ketjs-view 1.0.0-rc.4

Faifo Design pins the same renderer as `@faifoapp/ketjs@1.0.0-rc.4`, so a host can share one
installation of ketjs-view with Faifo Design. Update renderer imports and `jsxImportSource` to
`@faifoapp/ketjs-view`. The renderer requires Node.js 24.24.0 or later on 24.x, or 26.15.0 or later.

### AppShell can omit its sidebar

Pass `sidebar={false}` to reclaim the sidebar track without losing the host's top bar, location
or desktop application rail. When `applications` is present, the shell provides a mobile app drawer
outside the inert main region and reuses the same app links. `mobileApplications` can customize
the drawer ID and its open and close labels. The viewport launcher stays visible while scrolling,
and can open and close the application list without JavaScript. Shells with a sidebar keep their
existing navigation.

## 0.5.6

### QrCode shows a QR image drawn elsewhere

`QrCode` takes `image: { src, alt }` in place of `value` and `label`, for a service that returns a QR
picture but not the text it encodes. The image sits in the same `qr-code` figure, on the same white
plate with a quiet zone, in the same sizes and with the same caption. `src` must be a
`data:image/png;base64,` or `data:image/jpeg;base64,` URL or a same-origin path; any other source,
`javascript:` and remote URLs among them, throws a `TypeError`, as does a blank `alt`. The new
`QrCodeImage` type is exported from the root and React entries.

## 0.5.5

### FaifoTable selection boxes follow the selection

The row boxes and the select-all box of a `FaifoTable` with `selection` now get their `checked`
property from the current selection on every change. The `checked` binding only wrote the
attribute, which stops driving a box once the user has ticked it, so a selection cleared while its
rows stayed (a new sort, a search, history navigation) left the boxes ticked. This holds for the
island mounts and for the render-pure `FaifoTable` with `selectionState`; the latter, after the user
touches a box, writes the applied selection back to the box properties on every later render.

### FaifoTable shows partial selection in its header

A client view rendering `FaifoTable` with `selectionState` shows a mixed select-all state whenever
only some visible rows are selected. The header updates from the initial selection and as the
visible rows or selection change.

### DropZone picture grid takes part of a batch

`<DropZone variant="picture-grid" partial />` keeps the valid files of a selection or drop in the
order chosen and leaves out each file that fails `accept`, is larger than the new `maxFileSize` or
does not fit under `maxItems`, instead of rejecting the whole batch. A file of the wrong type or
size is reported as `type` or `size` even when no place is left; only a valid file without a place
is `limit`. `onRejected(rejected)` runs
once per batch, before `onFiles`, with `{ file, reason }` for each file left out (`type`, `size` or
`limit`), or an empty array; without it the grid announces the new `skipped` label. `accept` still
reaches the native input, so the system file picker keeps its filter, and in native form mode the
input keeps only the taken files. `maxFileSize` also applies without `partial`, rejecting the batch
with the new `tooLarge` label. `sortUploadFiles` exports the same file-by-file check, with the types
`DropZoneRejectedFile`, `UploadRejection` and `UploadSelectionRules`. A full `partial` grid
still accepts a drop so it can report each file. A plain `DropZone` takes the same `partial`,
`maxFileSize`, `onRejected` and `onFiles`; with `partial` its frame handles drops itself, so a drop
of several files on a picker without `multiple` keeps the first valid one. `maxItems` counts per
batch and the new hook `upload-validation` holds the `skipped` message. The new labels `tooLarge`
and `skipped` are optional, and one set to `undefined` uses its default, so existing
`DropZonePictureLabels` objects still compile. Uploads without `partial` and `maxFileSize` behave as before.

## 0.5.4

### Depends on ketjs-view 1.0.0-rc.2

The `@ketvietlab/ketjs-view` dependency moves from 1.0.0-rc.1 to exactly 1.0.0-rc.2, so an
application on rc.2 resolves one copy of ketjs-view and `TemplateResult` is no longer split
between two. No API or behaviour of the package changes.

## 0.5.3

### FullScreenPage holds an application's own screen

`FullScreenPage({ title, body })` shows an application's own screen, such as a chat inbox, edge
to edge below the location bar. A viewport-mode `AppShell` holding it is exactly one viewport
high and its main column a flex column with a definite height, so the page takes what the top bar
and the location bar leave, whatever their height, and the document never scrolls; the regions in
`body` scroll inside. A host content slot between the main column and the page passes the height
on. Hooks `full-screen-page` and `full-screen-page-body`; `faifo-design/html` and
`faifo-design/react` export it. Shells without one are unchanged.

## 0.5.2

### TagAdd closes a row of tags

`TagAdd` is the control that adds a tag, placed after the tags it adds to: a dashed control
with the tag's height and shape and a plus. It opens a picker (`expanded`, `controls`),
follows a link (`href`) or submits a form command (`command`). Alone, the plus is named and
titled by `label`; `showLabel` shows the label beside it. `size="small"` matches a small tag,
and `disabled` renders a disabled button, never a live link. It has hover, open and disabled
styles and the shared focus ring, and `faifo-design/html` renders it as `TagAdd`.

### Fourteen more symbols for message threads

`Icon` gains `send`, `reply`, `paperclip`, `smile`, `sticker`, `check-check`, `pin`, `tag`,
`mail`, `panel-right`, `ellipsis`, `radio`, `user-round` and `sun-moon`, drawn from Porto
Faifo Symbols at the revision already bundled (16, 20 and 24 px, Regular). Porto Faifo has no
drawing of the last three yet, so they borrow the nearest symbol by meaning: `radio` draws
`radio-tower`, `user-round` draws `user` and `sun-moon` draws `contrast`. No existing name
changes.

## 0.5.1

### Tags can be solid, toned and small

`Tag` accepts `variant="solid"` with a `tone` (`neutral`, `info`, `positive`, `warning`,
`danger`): a filled tag with a white label, for a category the reader has to spot, such as a
customer label. Three more fills carry no meaning and only tell categories apart: `purple`,
`teal` and `pink` (the `TagHue` type). The fills are the new `--faifo-tag-solid-*` tokens and
keep at least 4.5:1 under the label in both colour schemes. `size="small"` fits a tag into a list row. An outline tag is
unchanged and takes no tone.

## 0.5.0

### Picture grids reorder through a Move handle

`DropZone variant="picture-grid"` accepts `onReorder(ids, item)`. Each picture then has a Move
handle beside Preview that drags with a pointer or moves with the arrow, Home and End keys,
keeps focus and announces the new position (`labels.move`, `labels.moved`). The
`DropZonePictureAction` union gains `move`, so `disabledActions` can lock it per item.
Thumbnails no longer drag as image files: dropping a picture on the Add tile used to upload a
copy of it.

### CSS API coverage and usage guide

The documentation now shows Tailwind v4 class coverage generated from the utility
engine and a tested class corpus. The guide explains the Faifo token scales,
breakpoints, cascade and stylesheet entry points, with live examples for
ketjs-view, vanilla and React.

### CSS API motion, interaction, and paint utilities

Added transitions, animations and composable transforms, plus cursor, touch,
scroll snap, table, SVG, generated content and containment utilities. Transitions
and animations respect the user's reduced-motion preference.

### CSS API state, selector and environment variants

Added structural and form states, pseudo-elements, named groups and peers,
relationship and attribute selectors, feature and media queries, direction,
and light theme scopes with their negations. Pseudo-elements support
`content-[…]`, `content-(--variable)`, and `content-none`. Hover utilities
now require hover capability. Selectors retain precedence over responsive
utilities. Named colors are prebuilt for
`focus-within:`, `checked:` and `enabled:`.

### Keep CSS API typography slots local

Numeric feature and text-shadow color utilities now compose on the element
where they are applied. Nested numeric utilities use their own features, and a
nested shadow size utility uses the theme's default color unless a color utility
is applied to that element.

### CSS API syntax for responsive layouts and custom styles

The CSS API accepts arbitrary properties and variants, slash fractions, color opacity,
font size with line height, and trailing important modifiers. Added the `2xl`
viewport breakpoint, viewport ranges and named container queries. Opacity
modifiers also work on text decoration and text shadow colors.

### CSS API layout utilities

Added grid tracks and placement, logical spacing and insets, child spacing and
dividers, sizing and aspect ratios, layout and alignment utilities, screen-reader
visibility, and a responsive container. The `2xl:` variant starts at 96rem.
The prebuilt stylesheet preserves all static classes from 0.4.0 and adds the
named base classes for the new layout utilities. New classes ship in documented
static groups or are generated on demand through the runtime or extractor.

### CSS API supports directional borders, backgrounds and effects

The utility stylesheet and generator now support physical and logical borders
and radii, outlines, composable rings and shadows, gradient stops, filters,
backdrop filters and blend modes. Named values use Faifo theme tokens. Open-ended
numbers and arbitrary values are available through the runtime and extractor.
Existing `shadow` sizes keep their semantic token values and now emit a
composed `box-shadow` so they can render alongside rings and inset shadows.
Border styles also emit a local value that directional borders can reuse.

### CSS API watch and check modes

Run `faifo-design-api --watch --output <file>` beside a dev server to regenerate
CSS when matching inputs change. Use `--check --output <file>` to fail a CI check
when the generated stylesheet is missing or stale.

### FormGrid takes four columns for short values

`FormGrid` accepts `columns={4}`. The group measures its own width: four columns from 64rem,
three from 52rem, two below that, one under 28rem and on a phone. Labels stay above their
controls. `columns` 2 and 3 are unchanged.

### CSS API typography utilities

Use Tailwind-style class names for font families, numeric features, tracking,
text wrapping and clamping, decorations, list markers and text shadows.
Named scales use Faifo semantic tokens. The stylesheet ships common named
classes, with arbitrary values and additional numeric forms available through
the runtime and extraction tools.

## 0.4.0

### RelationSelect leaves a refused submit's focus on the first invalid control

When a submit is refused, a required `relationSelect` now takes the focus only when it is the
first invalid control of its form, in form order, and then keeps it. Before, every empty required
picker opened its list and focused itself, so the last one won: with two empty pickers the second
one's list showed, a picker after an empty input took the focus from it, and an empty input after
the picker took the focus back from it. The picker no longer opens its list on an error; it
focuses its trigger, or the input of the `tags` presentation, which had no focus before. This
holds for the ketjs-view island, `mountRelationSelect` and `RelationSelectIsland`.

### Mermaid Live Editor flowchart colors

The shared Mermaid runtime uses `redux-color` in light mode and
`redux-dark-color` in dark mode. These are the Mermaid Live Editor flowchart
defaults. Opaque edge labels keep connector lines behind the label backgrounds.
The screen help specimen demonstrates the KetJS framework architecture.

### Responsive AppShell context panel

The `AppShell` right context panel is 18rem wide, down from 21.25rem. When the shell's main
region has less than 58rem available, the panel opens over the work surface. The toggle
supports translated labels and Escape closes the panel and restores focus. The flow and canvas
WorkspacePage specimens now demonstrate this behavior.

**Breaking markup change.** The `app-right-rail` hook moves from a direct child of `app-shell`
to a named section inside `app-main-layout`, after `app-main-content`. Select the panel with
`[data-ui="app-main-layout"] > [data-ui="app-right-rail"]`. For the shell's layout, target
`app-main-layout` in place of the former outer grid selected by `data-has-right-rail`.

### RelationSelect single picker names its option list

The listbox a single `relationSelect` opens now takes its name from the field's `ariaLabel`
through `aria-labelledby`, the same label that names the combobox, so it is no longer an
unnamed listbox. This holds for the ketjs-view island, `mountRelationSelect` and
`RelationSelectIsland`. Keyboard behaviour, the multiple `list` picker and the `tags`
presentation are unchanged.

### Working screen help example and built-in Mermaid themes

The documentation example opens screen help in place and loads Mermaid on demand.
Diagrams use the built-in `redux-color` (light) and `redux-dark-color` (dark) themes.
Existing `faifo-*` semantic flowchart classes continue to use Faifo colors.

## 0.3.0

### RelationSelect single picker as a select-only combobox

The trigger of a single `relationSelect` now has `role="combobox"` and takes its name from
the field's `ariaLabel` through `aria-labelledby` instead of `aria-label`, so a screen reader
announces the chosen record (or the `choose` label) together with the field name. Its
`aria-controls` points at the option list. Keyboard behaviour, the create command and the
multiple picker are unchanged. Tests that found the trigger with
`getByRole('button', { name })` find it with `getByRole('combobox', { name })`.

### RelationSelect manager without Edit

`RelationManager.editable: false` keeps **Edit** off the rows of the **More** dialog
while `saveFunction` still creates records, so a picker whose server refuses a rename
no longer offers a command that always fails. **Create** and **Select** stay, and
**Remove** stays behind the row menu when `removeFunction` is set. The option is
omitted by default, which keeps **Edit** as before.

### Dynamic CSS utilities

Generate CSS for arbitrary values and variant combinations in the browser with
`faifo-design/api/runtime`, or extract it during server rendering or builds with
`faifo-design/api/extract` and the `faifo-design-api` CLI. Prebuilt and generated
utilities share cascade layers. Matching state variants take precedence over
plain responsive utilities and follow mobile-first breakpoint order.

### Prebuilt CSS API stylesheet

Import `faifo-design/api.css` with `faifo-design/styles.css` to use token-backed utilities
without a utility compiler. Layout, spacing and sizing have responsive variants, and
color utilities have hover, focus-visible and disabled variants.

### Porto Faifo fonts v1.1.1

Porto Faifo Sans has softer strokes at weights 700–900. The bundled Sans and Mono
faces now report font version 1.101. Font fallback metrics are unchanged.

### CSS API cascade layer

The stylesheet declares `faifo.api` after `faifo.app` and before `faifo.user`. Normal
utility declarations take precedence over component rules, and application rules in
`faifo.user` take precedence over utilities.

### Border width tokens

The semantic tokens `--faifo-border-width-0`, `--faifo-border-width-1`, and
`--faifo-border-width-2` provide zero, one-pixel, and two-pixel border widths.
The CSS API uses them for `border-0`, `border-1`, and `border-2`.

## 0.2.1

### Application-managed record form validation

Pass `noValidate` to `RecordForm` to let a form session or another application validator
handle submission while preserving the fields’ required semantics.

### Stacked record rail in columns

Once a RecordPage rail stacks, the cards of the `Stack` it holds sit side by side in as many 16rem
columns as fit instead of one narrow column; a phone keeps one column and a rail that is a single
card is unchanged. This holds for the ordinary stacked rail and for a record that keeps the wide
measure (`asideBreakpoint="wide"` or a FaifoGrid in its body).

## 0.2.0

### Mobile navigation drawer scrolling

AppNavigation reveals the active link by scrolling within the drawer and returns focus without
scrolling the page. The drawer accounts for device safe-area insets and makes surrounding content
inert within the design-system scope when it opens outside AppShell.

### Local RelationSelect creation

Pass `onCreate` to the HTML mount or React island and update it while the picker
retains its state. These entry points and `createRelationSelectView` add options
returned directly or asynchronously. The picker selects the returned option if
the search and selection are unchanged and the picker is still open. In a single
picker with `labels.createNamed`, the named command replaces the generic create
button and appears for a new typed name.

### React island components

Mount Lightbox, RelationSelect, SearchFilter, FaifoTable, and FaifoGrid in React
with `faifo-design/react`. The wrappers render empty hosts on the server and
start the uncontrolled islands after hydration.

### Multipart forms in React SSR

Shared markup with a multipart form renders through the React adapter without a DOM
property warning. File inputs can keep their association with a separate form by ID.

### Standalone island mounts

Use `faifo-design/html` to mount Lightbox, RelationSelect, SearchFilter, FaifoTable,
and FaifoGrid into caller-owned elements. Each mount returns `update` and `destroy`
methods, with callbacks for application-visible changes.

### Single RelationSelect creates what was typed

A single (not `multiple`) `RelationSelect` whose `manager` has `saveFunction` and `fields`
offers `labels.createNamed` in its dropdown footer when a name is typed, and opens the small
create dialog with that name; the saved record becomes the choice. A name that already
matches a loaded record's label offers no create command, and with `searchInDropdown` the
command waits for the server search to answer for the typed text. Keys that confirm an
input method composition are left to it. The dropdown search now
moves the active option with Arrow Up and Down, takes it with Enter without submitting the
form, and returns focus to the trigger after a choice. Tag pickers, `multiple` list pickers and
pickers that create through `callbacks.onCreate` are unchanged.

### React markup entry

The `faifo-design/react` entry renders shared markup components in React 19.2 on the
server and client. React and React DOM are optional peers. Existing CSS, tokens
and the `data-ui` interaction runtime apply to the React output.

### HTML string entry

Use `faifo-design/html` to render static components to HTML strings. Compose
component output with `htmlFragment` and enable browser behavior with the
existing stylesheet and `data-ui` runtime.

### Collection shell specimen without the context rail

The `app-shell` specimen ("Collection shell") no longer fills the right rail with a "Context"
panel: the list workspace is shown with its sidebar and the page alone. `AppShell` still takes
`rightRail`, and the workspace specimens still show it.

### Metric-matched fallback fonts

Text no longer moves when a brand font arrives. The brand faces load with `font-display: swap`,
so a page that fetches them as files paints first with the next family of the stack; that family
had other advances and another ascent, and every line re-broke on arrival.

- `tokens.css` declares `Porto Faifo Sans Fallback` (regular and bold) and
  `Porto Faifo Mono Fallback`: platform fonts (`local()` only, nothing is downloaded) scaled with
  `size-adjust` to the brand face's average advance over English, Vietnamese and label text, and
  given its ascent and descent. Their `unicode-range` is the brand face's own coverage, so a
  character Porto Faifo lacks still falls through to Inter.
- `--faifo-font-sans` and `--faifo-font-mono` name the stand-in directly after the brand family.
  Inter keeps its role: it is fetched when a page shows a character Porto Faifo does not have.
- The sans stand-in draws with Arial, Liberation Sans or Arimo; the mono stand-in with Menlo.
  A platform with none of them falls through to the rest of the stack as before.
- `tools/design/font-fallback-metrics.py` regenerates the faces from the font files.

A host does nothing to adopt this; a stylesheet that overrides `--faifo-font-sans` or
`--faifo-font-mono` keeps its own stack.

### Renamed to faifo-design

The design system is now the package `faifo-design`, developed in its own repository. This is a
breaking rename for every consumer; no component behaviour changes with it.

- Package and entry points: `@ketvietlab/design-system` → `faifo-design` (`/styles.css`,
  `/tokens.css`, `/runtime`, `/runtime/auto.js`, `/contract`, `/catalogue`, `/date-picker`,
  `/help/runtime`).
- Tokens: `--kv-*` → `--faifo-*`. Attributes: `data-kv-*` → `data-faifo-*`; the scope attribute
  `data-kv-design-system` → `data-faifo-design`.
- Components: `KetGrid`, `KetTable` and every type, helper and island named after them →
  `FaifoGrid`, `FaifoTable` (`createFaifoGrid`, `createFaifoTableView`, `faifoGridOptions`,
  `FAIFO_GRID_NO_CHANGES`, …). Their hooks move from `kg-*`/`kt-*` to `fg-*`/`ft-*`, and
  `ket-grid-island` → `faifo-grid-island`.
- Events: `ket:screen-help-request`, `ket:relation-created`, `ket:grid-ready`,
  `ket:search-filter-navigate` and `ket:records-changed` → `faifo:*`. The reorder drag type is
  `application/x-faifo-reorder`; the apply-on-input focus key is
  `faifo-design.apply-on-input.focus`; keyframes and Mermaid classes use the `faifo-` prefix.
- Commands: `ket-design-system-atlas` → `faifo-design-atlas`, `ket-design-system-layout-audit` →
  `faifo-design-layout-audit`; materialized KetAtlas assets are `assets/faifo-design*.{css,js}`.
  The skill is `faifo-design`.
- Cascade layers: `ket.reset`, `ket.theme`, `ket.app`, `ket.user` → `faifo.reset`, `faifo.theme`,
  `faifo.app`, `faifo.user`. A host that declares a layer order of its own, or writes its
  overrides in `ket.user`, names the new layers.
- Unchanged, because another project defines them: the package `@ketvietlab/ketjs-view` with its
  island host (`ket-island`, `data-ket-island`), and the protocol of a KetJS host that
  components speak to (`data-ket-slot`, `data-ket-reload`, `data-ket-preserve-context`,
  `ket:navigation-*`, `_ket/fn`).

### Elevation, control states and finish

No component, prop, export, `data-ui` hook or existing token name changes; only values and CSS.

- Elevation is scheme-aware and layered. `--faifo-shadow-xs|sm|md|popover|float` keep their names
  and now pair a contact shadow with an ambient one, faint on light surfaces and heavy on dark
  ones. New tokens: `--faifo-shadow-dialog` (Modal, Dialog and ConfirmDialog now read it),
  `--faifo-shadow-control`, `--faifo-shadow-control-highlight`, `--faifo-focus-ring-danger`,
  `--faifo-selection-bg` and `--faifo-scrollbar-thumb`.
- Button: a resting button sits one hairline above its surface, a filled one has a lit top edge,
  and both go flat when pressed. Colour, fill and stroke change with the fast motion token. A
  filled `danger` or `positive` button has one colour edge to edge in every state (the pale rim
  is gone), and every tone and emphasis now answers hover and press. A `pressed` toggle draws a
  one-pixel accent ring on its tint; a `logo` choice keeps its two-pixel ring.
- Field: hover and focus change with the fast motion token. A focused field that is still
  invalid keeps its danger stroke and takes a danger halo instead of turning blue. The error
  message is medium weight. A focused checkbox `Field` shows the focus outline again.
- Switch: the track answers hover, and keyboard focus adds the focus outline to the pale halo.
- Menu: keyboard focus reads as the hovered row with its ring inside the row, a destructive
  item hovers on the danger tint, and an unavailable item no longer answers hover.
- Notice: the mark and the action are centred on the first line of copy, and an action no
  longer makes the notice taller than its text.
- App navigation: in the fixed tools header the identity and context each stay on one line and
  truncate, instead of wrapping out of the header.
- Finish: selected text and scroll thumbs follow the scheme, the text caret takes the accent,
  headings wrap balanced and paragraphs avoid a last line of one word.
- Forced colours: Button and Field redraw their stroke, pressed state and focus as outlines,
  because forced colours drop the box shadows that draw them.

### Relation select

No prop, export, label or existing `data-ui` hook changes. New hooks:
`relation-dialog-content`, `relation-dialog-subject`, `relation-row-menu` and
`relation-row-more`; new attributes `data-relation-dialog` (`browse` or `form`) on the sheet
and `data-pending` on a row.

- The picker still fills its field column. Its trigger is drawn as a field control, the caret
  turns when the list is open, the search has its icon, and options are inset rows with the
  selection mark in the readable accent colour.
- Every dialog of the picker is a `small` sheet (34rem) instead of the 56rem default. Browsing
  keeps one height while the list is searched (36rem at most); the search and **Create** sit in
  a band above the scrolling rows, and the rows stay on screen, dimmed, while a search loads.
- A row shows the record, **Select** (pressed and reading **Chosen** on the current value) and
  one "more" button holding **Edit** and **Remove**, in place of a button per command. The menu
  opens upward near the bottom of the list and follows arrow keys, Home, End and Escape.
- **Remove** asks on its own row, with **Cancel** beside a filled danger button. A second press
  while the request is in flight is ignored.
- Editing and creating replace the list with the form: the title names the record being edited,
  the first field takes focus, and **Cancel** and **Save** are in the sheet footer for every
  form, not only quick create.
- Errors use the design system Notice. A refused save or removal shows the server's reason and
  clears the pending row; only a failed load offers **Retry**.
- Escape closes the row menu, then a pending removal, then the dialog.

### Dark surfaces and disabled controls

Token values only: no component, prop, export, `data-ui` hook or token name changes. Light
surfaces keep their values; the one part that moves in light is the graphite rail noted below.

- The dark canvas, sidebar, rail and panels are a step lighter (canvas `#15181d` to `#181b20`,
  panel `#1a1e23` to `#1e2227`), and the canvas sits further from a panel. Buttons and fields
  rise with them (`--faifo-interactive-bg`, `--faifo-input-bg` and its hover and focus fills), so a
  control keeps its distance from the panel under it. Raised surfaces, table headers and hover
  fills keep their values: the danger badge sits at exactly AA on a raised surface, so that
  step cannot rise without losing it. The graphite app switcher rail reads the same canvas
  colour in either theme, so it lifts by the same step.
- A disabled control is visible in dark. `--faifo-interactive-disabled` is now a 6% white veil in
  dark instead of a fill three steps from the panel, so a disabled Button, Field, select,
  relation picker and count pill stays the same distance above the canvas, a panel or a raised
  surface. Its dark value is translucent: do not rely on it to cover what is behind it.
- Disabled text in dark is lighter (`#505862` to `#636b76`), so a value that can no longer
  change stays readable on the veil.

### Faifo Design logo

The design system has a logo: the mark and an outlined wordmark, "Faifo" in Porto Faifo Sans Bold
and "Design" in Medium. The package ships them under `dist/brand/` (see *Logo* in the README), and
the catalogue rail and its favicon use them in place of the letter placeholder. The full-resolution
app icon stays beside the sources in `brand/faifo-app-icon.png` and is not published. No component,
prop, export, `data-ui` hook or token changes.

### Faifo Design name

- Present the design system, its catalogue and agent skill as Faifo Design. The
  package name, import paths, CLI commands, skill ID, tokens and `data-ui`
  hooks stay unchanged; entries below keep the name in use when written.

### One layer scale and component colour roles

- `--faifo-layer-*` is the one stacking scale, with the same values as before (menu 40 < popover 50 < dialog 100 < dock 150 < toast 200), plus local steps `--faifo-layer-local-below|raised|overlay|edge` (-1, 1, 2, 3) for parts inside one component.
- **Deprecated:** `--faifo-z-base`, `--faifo-z-sticky`, `--faifo-z-dropdown`, `--faifo-z-popover`, `--faifo-z-modal`, `--faifo-z-dock` and `--faifo-z-toast` remain as aliases of the matching `--faifo-layer-*` token. Use `--faifo-layer-*`.
- Component CSS no longer reads `--faifo-ref-*` palette tokens or hex colours. New component roles in `tokens.css` carry the same values: `--faifo-action-logo-stage`, `--faifo-action-logo-selection`, `--faifo-qr-code-bg`, `--faifo-qr-code-ink`, `--faifo-flat-bg` and `--faifo-grouped-*` for the grouped presentation. Rendered colours and layers do not change.

### Porto Faifo symbols

- Render Porto Faifo Symbols through the existing Icon API and accessible
  naming contract.

### Porto Faifo fonts

- Use Porto Faifo Sans for the sans and display tokens and Porto Faifo Mono for
  the monospace token. Keep the existing typography roles and Inter fallback.

### Terminal colours

- Add `--faifo-terminal-ansi-0` … `--faifo-terminal-ansi-15`, the 16 ANSI colours for a terminal on `--faifo-page-bg`, in light and dark. Every colour except the background's own slot (black on dark, bright white on light) reads at 4.5:1 or more.

## 0.1.45

### Upload controls name their form

`FileUpload` and both `DropZone` variants accept `form`, the ID of the form that
owns the native input. Omitting it keeps the input associated with the enclosing form.

### Read-only picture grids

`DropZone variant="picture-grid"` accepts `readOnly` to show its pictures without the
add tile, picker or drop target. Preview and actions supplied by the host remain available.

### A read-only picture grid is named by its label

With `readOnly`, the field label names the grid through `aria-labelledby`. An editable
grid keeps its native label associated with the picker.

## 0.1.44 — Inter by default

- Stop shipping KÉT Sans. Its license does not allow redistributing the font files and its use is limited to Két Việt products; 0.1.42 and 0.1.43 bundled KÉT Sans Optical 1.0. Inter 4.1 is now the interface typeface of the public package.
- `--faifo-font-sans` still names `"KÉT Sans"` before Inter, so a Két Việt product that registers KÉT Sans in its own stylesheet keeps it.
- Declare `MIT AND ISC AND OFL-1.1` (code, Lucide icons, Inter) instead of `MIT`, and add the Inter notice to `LICENSE`.

## 0.1.32 — Product list, normalized primitives and shared visual rhythm

### Product list and agent skill

- Add opt-in `FaifoTableColumn.wrap` for readable descriptive columns in server and island tables, with token-owned minimum widths and content-driven row height.
- Normalize column labels and keep a single outside table border in flat/grouped results. Operational ListPage owns the toolbar-to-result gap and renders its result count without a second surface, on desktop and mobile.
- Use the wrapping contract in the actual KetSuite Product list; align legacy list view controls with the shared responsive control height.
- Consolidate repository design guidance into the independently packaged Faifo Design agent skill; API documentation and engineering rules remain in place.

### Normalized primitives

- Standardize Text roles, shared Lucide Icon, inline Link, independent action tone/variant and stable loading geometry.
- Consolidate Field/FieldFrame label/help/error ownership; add supported scalar props, affixes, native search clear, textarea rows/resize, money currency/precision, and checked/value separation with mixed choice state.
- Extend token-based responsive layouts, badge progress/icons, native removable tag commands, avatar image fallback, shared loading indicators, progress sizes and accessible tooltip triggers/Escape.
- Preserve Faifo colours, Lucide, 32/36px default controls, native navigation, side labels, and compatibility aliases. CountBadge announcements now require `announce`; Notice supports an explicit announcement policy.
- Expand `/primitives` and the normalization matrix in README, hook inventory, rendering contracts and browser interaction/geometry checks.

### Shared visual rhythm

- Pin typography, spacing, button and input dimensions to Polaris React 13.9.5 / tokens 9.4.2. Default actions use large (32px desktop / 36px mobile) to align with inputs; compact is 28/32px. Preserve Faifo colours, weights, Lucide and field layout.
- Apply Polaris grouping and spacing principles through Faifo roles: common page gutters, surface/table/modal insets, and heading gaps; retain Faifo colours and Lucide.
- Keep desktop table rows at 40px across density presets, with 6px cell padding; mobile retains larger rows.
- Remove grouped-presentation and page-body overrides of composed layout spacing.
- Migration: grouped pages now use the same spacing as default pages. Use public Stack gap variants for deliberate grouping; remove local spacing compensations. To roll back, revert this rhythm change as a unit, not individual module overrides.
- Catalogue: `/layering` documents the rhythm; browser checks measure both presentations.

## 0.1.30 — date pickers, primitives harness and page titles

- Enhance DatePicker and DateRangePicker with accessible draft calendars, seven Vietnamese quick ranges, civil-date arithmetic, keyboard navigation and responsive month layouts. DatePicker retains native validation/fallback; DateRangePicker uses one visible range field with a preset select inside its calendar and two ISO form values. Both calendars fill mobile screens; ranges scroll vertically through multiple months. Add the `/dates` playground.

- Add `/primitives`, a render-pure harness covering every primitive with theme, density, state and content-pressure comparisons.
- Keep notice icons beside wrapping copy and place actions below it in narrow containers. Preserve icon, spinner, tag-removal and progress-value geometry with long content.
- Align checkbox/radio controls with field edges and vertical option-group labels with their first option.
- Give Select a consistent chevron inset and room for long values while retaining its native picker, keyboard and validation semantics.

- Keep explicit Stack gap variants authoritative when legacy KetSuite controls CSS is loaded.

- Backport the integration page-title contract (f6c5f413): shared 24px title token, 17px below tablet width, remove the compact operational list exception so every page uses the same title scale.

- Keep modal titles at the xl type step and section/nested surface headings at lg so headings remain distinct from body content.

- Badge and Tag now use the full pill radius, matching CountBadge across all themes and tones.

## 0.1.14 — KetSuite application navigation

- Migrated the KetSuite administration shell to the public `AppNavigation` contract.
- Kept dense desktop navigation scrollable with a pinned account footer and exposed the same hierarchy through a left-side mobile drawer.
- Preserved menu search, nested branches, one expanded top-level group, breadcrumbs, localization, and active state on leaf destinations only.
- Added a stable navigation slot so progressive fragment responses can refresh menu content without replacing the long-lived application shell.

Released as part of the coordinated KetJS 0.1.14 package set.

## 0.1.13 — application navigation

- Added the responsive `AppNavigation` shell for dense desktop sidebars and mobile drawers.
- Added nested navigation branches with a single expanded top-level group and active state on leaf items.
- Kept application breadcrumbs visible while navigation context changes.
- Added a complete application demo and browser coverage for desktop, mobile, theme switching, and nested standalone navigation.

Released as part of the coordinated KetJS 0.1.13 package set.

## 0.1.12 — reproducible inventory release

- Excluded ignored local build products from generated inventory inputs while preserving non-ignored new source files.
- Kept source-archive generation deterministic when Git metadata is unavailable.

This patch has no public component API changes and supersedes the unpublished npm attempts for 0.1.10 and 0.1.11.

## 0.1.11 — component system Waves 0–6

- Standardized the public primary scale around Indigo `#5968DF`.
- Aligned accent, focus, navigation, and informational semantic roles with the new scale in both light and dark themes.
- Updated the component catalogue specimen and added regression coverage for every public primary swatch.

- Added a deterministic public/compatibility inventory and governance checks.
- Organized component source, CSS ownership, registry metadata, specimens, and token contracts.
- Added interaction primitives and a shared progressive-enhancement runtime.
- Added typed forms, controlled pickers, data operations, and record/workspace composition.
- Added migration and release-readiness audits; deprecated compatibility page recipes remain available.
- Added a generic KetAtlas adapter descriptor, deterministic materializer and verification lock.

Released as part of the coordinated KetJS 0.1.11 package set.
