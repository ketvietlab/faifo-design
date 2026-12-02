# Faifo Design runtime ownership audit

This source audit covers Faifo Design at `0b88e50`. It informs React, Vue and
Svelte adapter design. The proposed APIs are design inputs. No implementation
or cross-framework hydration test was part of this audit.

Every source location below is relative to `packages/faifo-design/src`.
Ranges group related operations, including their event handlers and cleanup.

- **A** writes an attribute, class, inline style or DOM property such as
  `value`, `checked`, `inert` or `open`.
- **N** changes tree structure, including reparenting and replacing text nodes.
  Detached construction and updates made by an existing island renderer are
  identified explicitly.
- **S** retains state outside the DOM, including shared registries, closures,
  signals, timers and browser state such as history or drag data.
- **E** is an effect such as focus, measurement, scroll, events, submission or
  registration. Pure calculations are covered with their caller.

A renderer can overwrite A writes when it commits a controlled property. A
reference to a node or snapshot in S can become stale when a keyed element
is replaced. N writes can also leave the renderer's expected tree out of sync,
especially when they run before hydration or move a child to a different
parent. Render the same initial tree on server and client, then attach effects
after mount. Use one owner for each subtree, dispose effects on unmount, and
run focus restoration after the owning renderer commits. An imperative widget
can mount into an empty, stable container ref whose children the framework
delegates to it. Keep an explicit mount and destroy pair for that boundary.

## Shared runtime

### Multiple framework roots

`attachDesignSystemInteractions(root)` combines subtree work with global event
handlers. It passes `document` to apply-on-input and number entry (`runtime/index.js:201–208`).
Apply-on-input listens for `input`, `change` and captured `submit`
(`runtime/apply-on-input.js:128–130`). Number entry captures `focusout` and
`formdata` (`runtime/number-entry.js:156–157`). The wrapper also registers
document `change`, `keydown` and `click`, plus window `resize`
(`runtime/index.js:325–326,802,833–834`). Global search adds another document
`keydown` handler (`runtime/index.js:190`), and help adds document `click`,
`pointerdown` and `keydown` handlers (`runtime/help.js:174–178`).

Attaching the wrapper for each root can register duplicate global listeners and
let one root's handlers respond to events from another. Apply-on-input guards
its `input` and `change` handling per event, while each attachment registers a
submit handler (`runtime/apply-on-input.js:92–116,128–130`). Number entry
deduplicates by document, but cleanup from the first attachment removes the
handlers even if another root still needs them (`runtime/number-entry.js:124–162`).

For a multi-root adapter, the host should own one shared registration for
document-wide behaviours per document, with reference-counted cleanup after the
last consumer unmounts. Attach subtree behaviours to each mounted root and
route root-specific events to the owning root. This split requires selective
attachment or a runtime API change. If the first adapter reuses the current
wrapper, mount it once on the document with the host managing its lifetime.

| Effect | Behaviour and source | Tree risk and first adapter treatment |
| --- | --- | --- |
| A, E | Automatic document attach and attached marker, `runtime/auto.js:2–5`. Bootstrap and disposal, `runtime/index.js:201–218,835–867`. | Attach after hydration. Use the host-owned document lifetime described above for the existing wrapper and scoped cleanup for subtree behaviours. |
| A, S, E | Client modal inert siblings, autofocus, Escape and Tab handling, and cleanup with focus restoration, `runtime/client-modal.js:22–85`. Route modal initial focus, shell lock and Escape/Tab, `runtime/index.js:41–53,210–218,716–751,852–866`. | Render the layer from modal state. Use a ref for focus and a shared lock for overlays. |
| A, S, E | Menu and list-filter positioning against viewport/scroll bounds, popover enhancement and resize observation, `runtime/index.js:57–81,221–326,478–505`. | Measure a committed panel ref. Derive placement and visibility from the current open state. |
| A, E | Menu keyboard traversal, disclosure open/close, Escape layering, outside click and selection dismissal, `runtime/index.js:642–715,805–832`. Includes the existing non-menu disclosures named at `runtime/index.js:84–89`. | Preserve native disclosure and focus semantics. Route close requests through the controller of each disclosure. |
| A, S, E | Mobile navigation links trigger and drawer, keeps background inert, locks scroll, traps focus, closes nested menus and restores focus; resynchronizes on breakpoint changes, `runtime/index.js:328–335,357–477,524–558,805–820`. | Render visibility and ARIA from open state. Restore focus after the renderer commits. |
| N, S | Move the existing app rail into the mobile drawer and restore its desktop parent and sibling position, `runtime/index.js:336–356,471–477,844–852`. | Reparenting invalidates the renderer's child ownership, and a saved sibling can be replaced. Render one stable rail with CSS placement, or have the framework explicitly render it in the active layout and preserve its state by key. |
| A, N, S, E | Global search launcher and platform shortcut label, native dialog, focus, dismissal and submit. Moves the form into the dialog body and returns it, and moves the search layer from/to template content, `runtime/index.js:92–195`. | Both moves can detach framework-owned form fields, break validation state or duplicate content on remount. Render a stable dialog/form structure from the start and update shortcut text in the framework after mount. |
| A, E | Enter activates the field composite action. Tree and tree-grid keyboard traversal maintain roving tabindex and activate row navigation, `runtime/index.js:508–522,559–635`. | Derive tabindex from the active ID and use refs for focus. |
| A, N, E | Bulk selection updates checked/indeterminate state, row selected flags, toolbar visibility, counts and buttons, `runtime/index.js:755–802`. | Updating count text replaces a renderer-owned text child. Render count and selection from selected IDs, and publish selection changes through a callback. |
| A, S, E | Mixed checkbox initialization, change and reset, tooltip descriptions and hover/focus/Escape dismissal, image avatar fallback, and clearable input value/events/focus, `runtime/primitives.js:6–123`. | Bind field value/checked to its owner. Keep indeterminate and focus writes in ref effects, and derive tooltip visibility and ARIA from state. |
| A, S, E | Field dependencies read other controls, hide wrappers, update disabled/required states, observe form replacement and restore original state, `runtime/field-dependencies.js:5–134`. | Derive field availability from current form values. Prevent stale baseline restoration onto newer props. |
| A, N, S, E | Show/clear a field error, append message markup, restore or remove invalid/description attributes, auto-clear on input/change and focus the control, `runtime/field-error.js:17–122`. | Clearing can remove a renderer-owned error and restore stale ARIA. Render a stable error region with a framework-managed message and invalid state, and expose an error/focus callback. |
| A, S, E | Apply-on-input debounces typing, requests submission, remembers a field and selection in session storage, then follows replaced forms to restore focus, `runtime/apply-on-input.js:6–146`. | Delegate application and navigation to callbacks. Resolve the field by its stable key after the updated form commits. |
| A, S, E | Number parsing/formatting uses a locale separator cache, regroups on blur and canonicalizes values during `formdata`, `runtime/number-entry.js:7–161`. | Reuse number calculations, keep display and submitted values explicit, and give the adapter ownership of the blur update. |
| A, S, E | App navigation/directory search normalizes text and hides unmatched entries, temporarily overrides disclosure grouping/open state and restores snapshots. Sidebar search and collapse synchronize with viewport and move focus, `runtime/navigation-tools.js:4–224`. | Drive results, disclosure and collapsed state from the current query and breakpoint. |
| A, S, E | Help drawer trigger resolution, request dispatch, switching between modal and nonmodal presentation, scroll locking, nested navigation closure, dismissal, focus trap/return and diagram lifecycle, `runtime/help.js:9–187`. | Render guide selection and open state in the owner. Use refs for native dialog and focus operations. |
| A, S, E | Peek watches host-owned panel changes, tracks opener/focus, and handles dismissal and mobile sheet cleanup, `runtime/peek.js:28–127`. | Let the host change panel content through a callback. Resolve the focus target after its commit. |
| A, S, E | Build/read row-anchor URLs, update the row link and remember/consume history state, and restore row scroll and focus, `runtime/row-anchor.js:27–160`. | Let the router own history and run restoration when the row is present. |
| A, N, S, E | Mermaid async loader/theme queue, temporary body host, SVG/canvas replacement, loading/error text, SVG fitting and refresh/cleanup, `runtime/mermaid.js:6–141`. Palette resolution inserts and removes a probe in the sampled element, `runtime/mermaid-theme.js:164–199`. | Async renders can target a replaced canvas, and a probe or SVG can overlap reconciliation. Defer the enhancement in the first adapter. A later render callback can supply SVG to an explicitly owned canvas and use an isolated measurement host. |
| A, N, S, E | Calendar month/day, weekday headings and status text are rebuilt when opening, navigating months, selecting a date or changing responsive layout. Range draft, preset, hover/focus navigation and validation drive those updates, `forms/date-time/runtime.js:184–210,246–399,420–721`. | Child replacement invalidates keyed cells and can steal keyboard focus. Render months, status and dates from framework state, with a keyed day ref for focus after commit. Defer the enhanced calendar if the first adapter has only native date fields. |
| A, S, E | Native date/time enhancement synchronizes split controls and localized entry, uses detached validator clones, validates ranges and emits change/apply; observes input props, resets form state and manages enhancement lifetime, `forms/date-time/runtime.js:77–165,205–245,274–292,321–397,701–866`. Responsive presentation owns inert and scroll locks, `forms/date-time/runtime.js:32–74,281–291,512–544,668–700`. | Clones are detached. Keep committed date and draft text distinct, bind reset/submit to the form owner, and release locks on close or unmount. |

## Grid and adjacent component controllers

| Effect | Behaviour and source | Tree risk and first adapter treatment |
| --- | --- | --- |
| A, N, S, E | Grid builds and mounts the widget tree, including header/footer, tools, viewport, optional form field and live region. Creates a row-height probe and destroys the subtree, `interactions/faifo-grid/runtime.ts:259–550,2132–2146,2276–2284`. | Mounting into populated SSR markup can duplicate the grid. Mount after hydration into an empty stable container ref and call destroy on unmount. |
| A, N, S, E | Grid virtual body window inserts, removes and reorders rows; paints cell text/checks and validation flags, header sort icons, footer totals, empty row, status, errors and announcements, `interactions/faifo-grid/runtime.ts:557–913,950–969`. | Two owners can disagree about row order or remove a focused row. Delegate the complete grid subtree to the controller or render all rows, spacers and messages through framework state. |
| A, N, S, E | Grid cell edit inserts and removes editor controls plus an async choice popup/list, with keyboard, focus, filtering, positioning and cancellation, `interactions/faifo-grid/runtime.ts:1218–1573`. | A commit can strand focus, remove the editor or let late results update a stale list. Keep this within the delegated subtree, or render from edit state and a cancellable options callback. |
| A, S, E | Grid model and commands own row edits, selection and sort, add/remove/reorder, fill, validation, history, clipboard, pointer resize/drag, scroll and virtual focus; emits change and serializes form data, `interactions/faifo-grid/runtime.ts:292–357,451–502,557–621,914–1208,1576–2165,2167–2284`. | Keep the model stable for the mount lifetime. Apply explicit updates through the controller and use its callbacks to synchronize host state. |
| A, N, S, E | Search filter tracks query/facets/rules/favorites, suggestions, panels, async apply and retry. Its island renders conditional UI, and legacy host apply can replace an external result body with `innerHTML`, then updates router/history or falls back to document navigation, `interactions/search-filter/index.tsx:350–607,608–875,941–1745,1795–1852`. | Direct body replacement bypasses the owning renderer. Use the existing apply integration shape with a host callback and render results and conditional UI in the adapter. |
| A, N, S, E | Relation select owns selection, query, cached/learned options, dependency readiness, abortable list/resolve requests, dropdown/dialog, editor and removal state. Island rendering changes the options, form controls and overlay tree; it also emits form events, `interactions/relation-select/index.tsx:199–279,327–535,585–1106,1380–1571`. | Don’t hydrate a second renderer over the island. Render options, hidden inputs and overlays from adapter state and use typed lookup/write callbacks. |
| A, N, S, E | Lightbox signals drive open, active image, zoom and pan. Its island renders and removes the overlay, manages input gestures and restores focus, `interactions/lightbox/index.tsx:86–380`. | A second owner can retain a stale image or orphan the focus trap. Render the conditional overlay through the adapter and attach gesture/focus handlers to current refs. |
| A, N, S, E | FaifoTable island owns fetched rows and grouped results, paging, sort, expansion and selection. Its renderer changes rows, groups and controls and bridges selection to form events, `interactions/faifo-table/index.tsx:366–598,599–932,1031–1070`. | Let the framework render keyed rows/groups from host data. A second writer could reset checks or replace a focused row. |
| A, N, S, E | Picture grid receives items from its host. File selection/drop validation, rejected input tracking, preview dialog and callback-driven replace/remove/retry handle input properties and focus. Validation and preview title replace text nodes, `forms/upload/picture-grid.tsx:89–90,130–247,304–330` and `forms/upload/picture-grid-runtime.ts:5–92`. | Render error and preview title inside existing regions from current state. Request item changes through callbacks, then resolve focus by item ID after the commit. |
| A, N, S, E | Reorder list serializes IDs into a hidden field and emits change for add/remove/move or drag/drop. The list renderer owns keyed row changes. Drag data and animation-frame focus are held outside the DOM, `interactions/reorder-list/runtime.ts:4–85` and `interactions/reorder-list/index.tsx:13–78`. | Hidden value writes can be overwritten and a frame callback may run before the framework commits. Emit ordered IDs to the owner and focus the committed row via ref. |
| A, E | Menu markup supplies details, item links/actions and optional search. Shared runtime handles geometry, keyboard and dismissal, `interactions/menu/index.tsx:22–81,175–265` and `runtime/index.js:238–326,642–715,822–832`. Timeframe markup renders links and active label/range with native disclosure, `data-operations/timeframe-filter/index.tsx:20–89` and `runtime/index.js:84–89,709–715,827–831`. | Render links and selected presentation from props; keep native disclosure or give the adapter explicit open state. |

## KetJS host protocol

These nine files match the host-protocol scan below. This includes Atlas tooling
and render-time protocol markup as well as runtime fetches. The KetJS island
element and hydration marker belong to a separate renderer contract.

| Source | Host contract | Non-KetJS adapter |
| --- | --- | --- |
| `atlas/island-hydration.ts:6–9,52–58` | Comments identify the KetJS view URL. Atlas listens for navigation start/complete and disposes or boots islands inside demo slots. | Exclude Atlas boot and slot scanning from the adapter. Use mount/unmount and the framework router's lifecycle. |
| `interactions/faifo-grid/index.tsx:108,206` | Fetch combobox options via named `/_ket/fn/` POST. | Inject `loadOptions({ row, column, query }, signal)`; use static choices when the host supplies them. |
| `interactions/faifo-table/index.tsx:85,335,471–569` | Call named list and group functions through `/_ket/fn/`. | Inject `loadRows(request, signal)` and `loadGroup(request, signal)`. Accept direct rows and totals for locally supplied data. |
| `interactions/relation-select/index.tsx:2,173,327–535,1380–1437` | Named functions back lookup, selection hydration and manager writes. | Inject `loadOptions` and `resolveValues`, with optional `saveRelation` and `removeRelation`. Omit manager UI when write handlers are unavailable. |
| `interactions/search-filter/index.tsx:299–325,539–600,814–869,1811–1824` | Named functions apply filters and manage favorites. KetJS navigation supersedes an active apply. | Inject `apply(payload, signal)` and optional favorite CRUD/default callbacks. Use the host router to cancel superseded work and render results from data. Exclude legacy HTML replacement. |
| `layouts/app-navigation/index.tsx:295` | Navigation groups can be a `data-ket-slot` target. | Provide a render slot for groups. The host router owns route changes and active links. |
| `layouts/shell/index.tsx:61,139,150` | `data-ket-reload` requests document navigation. Help content can be a slot target. | Let the host choose the link policy via a link adapter. Render help through a normal child slot. |
| `patterns/list-page/index.tsx:95` | `data-ket-preserve-context` requests preservation of list context. | Let the router save and restore context by route and row ID, using explicit callbacks for focus/scroll. |
| `patterns/record-page/index.tsx:73–101` | Partial response emits `ket-fragments` and named templates. The full page supplies corresponding slot targets. | Exclude fragment packaging and DOM patching. Render header/body through framework slots and use the router to choose view and title. |

## Proposed framework API

The names below describe a controlled API surface. Framework bindings can
express a callback as a component event or as their native value binding.
Uncontrolled equivalents can take a default value. Keep transient state such as
pointer gestures and request versions scoped to the mounted controller.

| Component and source | Controlled props and callbacks | Ref and lifecycle |
| --- | --- | --- |
| Search filter, `interactions/search-filter/index.tsx:235–263,291–301,350–407,475–542` | `value` with query, facets, custom rules, grouping and favorite; `onChange(value)`, `onApply(payload, signal)`; filter/group/favorite definitions and optional favorite actions. Expose pending/error and retry as appropriate. | Input ref for focus; trigger and panel refs for placement. Cancel apply on superseding navigation or unmount. |
| Relation select, `interactions/relation-select/index.tsx:110–151,213–279` | Single or multiple selected IDs/options with `onChange`; `options`, dependencies, disabled/readOnly, query/open change events and cancellable lookup/resolve. Optional create, edit and remove handlers. | Input/trigger refs for focus, panel ref for placement, editor ref for focus return. Abort stale searches and hydration requests and scope learned options to their data source. |
| Lightbox, `interactions/lightbox/index.tsx:31–61,78–100,315–380` | `items`, `open/onOpenChange`, active item ID or index with `onActiveChange`; optional zoom/pan control and open/dismiss reason. | Opener/dialog/image refs for focus, sizing and gestures. Dispose key and gesture listeners on close/unmount. |
| FaifoTable, `interactions/faifo-table/index.tsx:93–172,366–429,471–569` | `rows`, `total`, columns and row key, page/sort/group state with corresponding change callbacks, expanded groups and selected IDs with change callbacks. Expose load hooks, pending/error and row activation. | Scroll container and keyed row refs for scroll/row-anchor restoration and range selection. Ignore stale load results and dispose on unmount. |
| Picture grid, `forms/upload/picture-grid.tsx:20–32,66–78,130–247` | `items` with status/progress and stable IDs; file restrictions and `onFiles`, `onPreview`, `onReplace`, `onRemove`, `onRetry`; optional controlled preview item and validation message. | Picker, dialog and item action refs. Keep the native file input uncontrolled; restore focus after item changes commit. |
| Reorder list, `interactions/reorder-list/index.tsx:13–78` and `interactions/reorder-list/runtime.ts:4–85` | `value` ordered IDs and `onChange(nextIds, { reason, id })`; disabled, keyed row renderer and optional ID factory. Derive serialized form value from the same list. | Root and keyed row refs; focus a committed row or the add button after add/remove/move. |
| FaifoGrid, `interactions/faifo-grid/runtime.ts:164–230,2167–2284` | Initial rows, columns, ID, readOnly/busy, errors and optional async column options; `onChange` delivers drafts/changes and `onActiveCellChange` tracks focus. A later controlled rows API should distinguish authoritative replacement from patching or acknowledging a save. | Stable empty container ref with destroy. Controller ref exposes `focusCell`, `validate`, `posted`, undo/redo and explicit `setRows`, `applyTransaction`, `markSaved` or revert. Reapplying `setRows` on each render would discard drafts/history. |
| Menu, `interactions/menu/index.tsx:22–81,175–265` | Items/groups, disabled, placement and `open/onOpenChange` with dismissal reason; `onSelect(item)` for actions, href for links. Optional search value/change/submit. | Trigger and panel refs for focus and measurement; active item ref for keyboard navigation. |
| Timeframe filter, `data-operations/timeframe-filter/index.tsx:20–89` | Options with hrefs, `value` as active timeframe ID and optional `onChange(id)` for router-controlled transitions; `range`, `asOf`, label and note. Optional disclosure `open/onOpenChange`. | Trigger and active link refs if the binding restores focus. Use native link activation when the host supplies hrefs only. |

## Reproduce the counts

Run from the repository root. The audited shared entry-point set has **16
files**. The two behaviour tables have **32 rows**, counting grouped behaviours
once per row, and the protocol scan finds **9 files**. These are distinct units.
The mutation search is a starting point for source review. Read through the
matches and their callees to account for property assignments, renderer calls,
conditional markup, and browser effects that a text scan cannot prove.

```sh
src=packages/faifo-design/src
printf '%s\n' "$src"/runtime/*.js "$src"/forms/date-time/runtime.js \
  "$src"/interactions/faifo-grid/runtime.ts | wc -l
rg -c '^\| [ANSE](, [ANSE])* \|' docs/runtime-vdom-audit.md
rg -l 'data-ket-|ket-fragments|ket:navigation-|_ket/' \
  -g '*.{js,ts,tsx}' "$src" | sort | nl -ba
rg -n '\b(append|prepend|before|after|insertBefore|replaceChildren|replaceWith|remove|cloneNode|createTHead|createTBody|insertRow|insertCell)\(|(innerHTML|textContent)\s*=' \
  "$src"/runtime/*.js "$src"/forms/date-time/runtime.js \
  "$src"/interactions/faifo-grid/runtime.ts
```
