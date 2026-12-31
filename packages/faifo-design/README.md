# faifo-design

Faifo Design: public server-rendered components for dense operational applications.

Interface and display typography use Porto Faifo Sans, with automatic optical
sizing and Inter as a fallback. Code uses Porto Faifo Mono with platform monospace
fallbacks. The bundled fonts cover Vietnamese and ₫. Until a brand font has loaded, text is
drawn by a platform font fitted to its metrics, so nothing moves when it arrives. See
[font provenance](src/foundations/fonts/README.md).

The standard `faifo-design` entry returns ketjs-view templates and includes native
ketjs-view islands. The `faifo-design/html` entry renders static components to HTML
strings and exposes five standalone island mounts. The `faifo-design/react` entry
renders the same markup components as React elements and wraps the same five islands.
Standalone mounts and React wrappers are uncontrolled. All three entries share the
CSS and DOM interaction runtime.

The only runtime dependency is `@faifoapp/ketjs-view`. React and React DOM
(`^19.2.0`) are optional peers. Vue and Svelte are currently unsupported.

Faifo Design does not know about
KetSuite routes, translators, models, functions, sessions, or deployments.

```ts
// File: src/ui/orders.tsx
import {
  AppShell,
  Button,
  DataTable,
  ListChrome,
  ListPage,
  ModalSheet,
  Page,
  RecordPage,
  Section,
  Surface,
} from 'faifo-design'
```

Load `faifo-design/styles.css` and put `data-faifo-design` on the
application root. Components own their markup, `data-ui` hooks and `fd-` classes; applications
provide business data and translated labels.

### CSS API

Load `faifo-design/styles.css` for the Faifo layers and tokens, then choose
which utility rules your application needs.

| Entry point | Use |
| --- | --- |
| `faifo-design/api.css` | Load named static utilities and selected responsive and state variants, such as `gap-4` and `md:p-6`. |
| `start({ root })` from `faifo-design/api/runtime` | Generate rules from browser markup and watch class changes. Call `stop()` on teardown. |
| `extractCss(renderedHtml)` from `faifo-design/api/extract` | Generate CSS from rendered markup for a build or server response. |
| `npx faifo-design-api --watch -o public/utilities.css 'src/**/*.{html,tsx}'` | Generate CSS initially and rebuild when source files change. |

Use the runtime, extractor or CLI for arbitrary values and variants beyond the
prebuilt set. The [CSS API guide](../docs/content/develop/css-api.md) covers
syntax, Tailwind v4 coverage, cascade order and live examples in ketjs-view,
vanilla and React.

Utilities style application-owned markup. Faifo Design components use their own
styles and do not use the CSS API internally. The Faifo and Két teams use public
component options when composing screens and make styling changes in the design
system itself. Keep utility classes off Faifo component markup and private descendants.

### HTML strings

Import static components from `faifo-design/html` to render strings from plain JavaScript or
TypeScript. Use `htmlFragment` to pass trusted component output into another component's markup
slot. In the browser, load the same stylesheet and call `attachDesignSystemInteractions(document)`
from `faifo-design/runtime`. See the [plain HTML guide](../docs/content/develop/vanilla.md) and
the [catalogue exclusions](src/html-exclusions.ts). The HTML entry also offers standalone island
mounts for Lightbox, RelationSelect, SearchFilter, FaifoTable, and FaifoGrid.

### Hook ownership ratchet

A `data-ui` hook listed in `HOOKS` (from `faifo-design/contract`) is the
component's: its look is decided in the design system, never a second time in a host
stylesheet. `designSystemHookRestyles(css, HOOKS)` reports every rule outside the
design system whose subject is such a hook and that declares anything on it; custom
properties (tokens the component reads) and rules whose subject is the application's
own element (`.fd-x .mine`, `.row:has(.fd-x)`) are not counted. A hook is
recognised by its class `.fd-x` and by `[data-ui="x"]` alike.

Existing restyles are frozen in a baseline, one sorted hook list per stylesheet, and
`hookRestyleRatchet` + `formatHookRatchet` fail on both directions: a (file, hook)
pair the baseline does not list, and a baseline entry the file no longer restyles. The
baseline only shrinks. When the check fails on a new pair, change the component here
(its styles, a variant or a prop) instead of adding the pair. A host helper whose markup
carries a design-system hook (`data-ui="stack"`, `"inline"`, `"code"`, `"count-badge"`,
the spinner of a loading action) renders the public component instead of markup of
its own with the same name; two owners for one hook is what produces the restyle. A
helper gap without a matching size maps to the nearest token (the backend kit's
`compact` stack is `tight`). A change that adds the
same pair to a stylesheet and to the baseline passes that check, so on a pull request
to `develop` the `design-system-layout` workflow also runs `hookBaselineGrowth` +
`formatHookBaselineGrowth` against the merge base with the target branch (`HOOK_BASELINE_BASE_REF`),
and any entry the merge base's baseline does not list fails. Until the target branch has a
baseline, the reference is the fixed copy at the commit that introduced it
(`BOOTSTRAP_COMMIT` in both tests), never the baseline the change itself brings; a
missing reference fails instead of passing. Merge that commit with a merge commit so
it stays reachable.

A hook is selected by its class `.fd-x` and by any attribute form that matches it: `[data-ui="x"]`, the `i`
flag, `~=`, `|=`, `^=`, `$=`, `*=` and a bare `[data-ui]` (every hook). The conditions
of one compound hold at once, so `[data-ui][data-ui="app-widget"]` selects only the
application's `app-widget`. The arguments of `:is()`, `:where()` and the `of` list of
`:nth-child()`/`:nth-last-child()` count through their own subject, so
`:is([data-ui="x"] .mine)` styles `.mine`, not `x`. Rules inside `@starting-style`
count like any other.

In this workspace, `test/design-system-hook-ratchet.test.ts` scans every tracked stylesheet
under `packages/` against `test/design-system-hook-baseline.json`. Two packages are
excluded by owner decision (26-11-2026): `flow-ui` and `flow-client` keep their own
stylesheet for the open-core Flow kit. An application runs the same functions over
its own stylesheets with its own baseline.

Client compositions of `createRelationSelectView` can call `getSelectedValues()` to obtain
an isolated array of selected opaque IDs, including IDs containing commas. Use this method
for JSON commands instead of parsing the legacy native CSV value. Native form reset restores
the configured initial selection, including forms inserted after mounting the picker.
The disposable runtime removes its form listener.

### Layout rules

Code comments, the layout audit and the agent skill cite the layout rules by number,
L1–L8. They replace the former `LAYOUT.md`. The components and the audit enforce
them; the detail lives in the
[visual contract](../../skills/faifo-design/references/visual-contract.md).

| Rule | What it decides | Detail in the visual contract |
| --- | --- | --- |
| L1 | Three levels: canvas, working surface, overlay. A component knows its level from where it renders; an application passes no level prop. | Surface and border levels |
| L2 | One boundary between content and canvas. Inside a working surface or overlay, a nested `Surface`, `DataTable`, `Disclosure` or `Metric` renders flat. `ContentCard` and `KanbanCard` keep their boundary. A control's border is not a frame. | Surface and border levels |
| L3 | Separate groups with the lightest tool: space, a heading, a hairline between peer groups (`Stack({ divided: true })`), a tinted well only for reference material. A frame never separates groups. | Surface and border levels |
| L4 | Choose the container by what the thing is: `Surface` for a working region, `Section` for a group inside it, `ContentCard`, `KanbanCard` or `Metric` for one independent object. | Surface and border levels |
| L5 | Heading sizes are pinned by level through tokens; the application passes words. `Page` and `PageHeader` take no description. `ListPage` keeps an optional description for short operational guidance, not to fill space. | Typography |
| L6 | Spacing by level, deeper is tighter: `--faifo-page-padding-x`, `--faifo-surface-inset`, `--faifo-surface-head-gap`, `--faifo-gap-section`, `--faifo-gap-form-row`. Values live in `src/foundations/tokens.css`. | Spacing and controls |
| L7 | Pattern rules: a modal body is one white region; a table on the canvas is its own surface and flat inside one; a form with several groups divides them; labels sit above their controls at every width and in every container (owner, 26/11/2026). | Spacing and controls; Surface and border levels |
| L8 | Ownership: application CSS does not restyle an element the design system renders (`data-ui`, `data-pattern`) and does not use `revert-layer`. When a component renders wrongly, change the component. | CSS ownership |

`PageHeaderProps` and `PageProps` omit `description`, so the type check enforces L5
for those two. `auditLayoutCss` (`faifo-design/contract`) and
`faifo-design-layout-audit` report `owned-hook` (L8), `hand-made-frame` (L2) and
`revert-layer` (L8); see
[verification](../../skills/faifo-design/references/verification.md) for adopting
the audit area by area. The same command reads rendered `.html` pages and fragments, named on
the command line or by `enforceHtml` in the configuration, and reports `money-locale`: a money field
that would read "28.600" as 28.6 because it has no locale.

### Logo

The logo is the mark beside the wordmark "Faifo Design". The wordmark is outlined from Porto Faifo
Sans, "Faifo" in Bold and "Design" in Medium, so it does not wait for the font. In a lockup the
capitals are 40% of the height of the mark and the gap is 27% of that height.

| File in `src/brand/` (published as `dist/brand/`) | Use |
| --- | --- |
| `faifo-design-mark.png` (256 px), `faifo-design-mark-96.png` | The mark alone: favicon, avatar, narrow rail |
| `faifo-design-wordmark.svg` | The wordmark alone; it takes `currentColor` |
| `faifo-design-logo-light.png` | Lockup with dark ink, for light backgrounds |
| `faifo-design-logo-dark.png` | Lockup with light ink, for dark backgrounds |

`brand/faifo-app-icon.png` at the package root is the app icon at its full resolution (824 px,
transparent corners). It is the master the marks above are scaled from, kept for later work on
products of the same family, and is not part of the published package.

### Hook classes

The stylesheets select a component by the class `fd-<hook>`, and every element a component or the
runtime renders carries it beside `data-ui="<hook>"`. Markup an application writes itself with a hook
of this package needs both. `faifo-design-migrate-classes` adds the class to markup and rewrites
`[data-ui="x"]` selectors in stylesheets to `.fd-x`; `--check` writes nothing and exits 1 while
something is left. See [Upgrade from 0.8.3](https://design.faifo.app/develop/migration/#upgrade-from-0-8-3-to-0-9-0).

```bash
npx faifo-design-migrate-classes --check src styles
```

### Changelog

Every pull request that changes the API or behaviour of this package adds an entry
under the single `## Unreleased` heading of [CHANGELOG.md](CHANGELOG.md), one `###`
subheading per change. A release renames `Unreleased` to its version number, for
example `## 0.1.45 — …`, in the same change that sets `version` in `package.json`.

### Build

`npm run build` at the repository root builds this package alone: the generated inventory,
the KetAtlas island runtime, compiled modules with their declarations, copied assets and the
bundled stylesheet. The build stages its output before replacing `dist`, so an unsuccessful
compile keeps the prior package.

The package is ES modules, one file per source module, and `package.json` lists in
`sideEffects` only the stylesheets and the modules that act when imported (`runtime/auto.js`,
`icons/legacy.js`, the KetAtlas island runtime and the CLIs). A bundler therefore drops every
module an application does not use, and with code splitting (esbuild `splitting`, Rollup or Vite
chunks) it puts the components several entries share in one chunk instead of copying them into
each entry. `test/design-system-icons.test.tsx` bundles fixtures with esbuild to keep it so.

### Empty states and long content

`EmptyState` has one frame and one size in every context: a dashed placeholder panel
(`--faifo-radius-lg`, surface fill, minimum height 15rem) holding a decorative illustration, the
title, the message and an optional next step. It is a placeholder, not a card, so it reads the same
on the canvas and inside a `Surface`; consumers do not wrap it in another frame or resize it. The
optional `visual` names why the region is empty through the illustration badge: `empty` (default,
nothing yet), `start` (first use, invite the first record), `search` (filters match nothing), `done`
(a cleared queue) and `locked` (the reader may not see the region). `icon` still replaces only the
badge glyph. A titled `DataTable` keeps its panel inset while empty and runs rows edge to edge once
there are rows. The backend kit's positional `emptyState(message, hint, { visual, actions })`
renders this component too, so older screens share the frame; its `icon` option is deprecated and
ignored. See `empty-visuals` in the catalogue.

`Thumbnail({ src, alt, size, fit })` renders square object/product media, with
token-owned rounded corners and 32/48/64px sizes (`small/default/large`). It uses
cover by default; `contain` preserves the whole image. A missing source reserves
the same geometry with an image glyph, never person initials. Supply an empty
`alt` beside text that already identifies the product; otherwise name the image.
A Thumbnail in `ContentCard.leading` keeps its own size (the slot's 2rem icon tile
does not apply to it); keep `Avatar` for people. Source URLs and image authorization
remain the consumer's concern.

A catalogue card whose picture identifies the item passes the Thumbnail as `media`
with `mediaPlacement: 'start'`. The picture is a 6rem square (5rem below 48rem) beside
all of the card's content instead of edge to edge above it (`top`, the default), and
`meta` becomes the item's key-figure row: it spans the content, sits at its end and
uses the main ink, so a price and a status line up across a row of cards. Put the
code and unit line in `summary`. Collect such cards in `CardGrid` so the column count
follows the width. See `attachments-media` in the catalogue.

A `ContentCard` with `href` is one target, like a table row with `rowHref`: its
title link covers the whole card, so pressing anywhere opens it, and the card wears
the focus outline while that link has keyboard focus. Any other link, button or
control inside the card stays pressable above the covering link. Use a pair of such
cards (`leading` icon, `title`, one-line `summary`) for ways into other screens
instead of a row of buttons; do not wrap a card in a second anchor.

`EmptyState` wraps complete titles and messages, including unbroken search terms, inside
its available width. Its grid column can shrink and text breaks where needed; consumers
do not clip the content or truncate the reader’s query. See `empty-long-content` in the catalogue.

### Stack and local scrolling

Only the page header belongs directly on canvas. Other record content, including
notices, facts and forms, belongs inside a working Surface. Keep each block's title
inside its own Surface; do not frame the entire page. Section groups are internal
and do not create a working surface.

Peer sections on one surface use `Stack({ divided: true })`. The stack owns one
1px `--faifo-panel-border` hairline and its gap on both sides. Flattening a child
Disclosure or Surface removes that child's frame, preserving the parent's divider,
including in flat presentation. See catalogue specimen `peer-section-dividers`.

A `Disclosure` line may start with `leading`, a small image or icon of the item (a
`Thumbnail` of size `small` for a product variant), before its label and `meta`.
The slot keeps its own size on the line's centre; without it the summary's markup is
unchanged.

A table's scroll region (`ft-scroll` of FaifoTable, `table-scroll` of DataTable) is the
boundary of its width: it contains its inline size (`contain: inline-size`), so the table
scrolls inside the region and never widens a parent Stack, a wrapping client island or the
page. `Stack` keeps an `auto` column and its children their default minimum, so a Stack
inside a table cell still reports its text as min-content and two-line cells never
collapse and overlap. Do not give the Stack a `minmax(0, 1fr)` track or shrink its
children, clip it, or add width overrides in consumers. See catalogue specimen
`stack-scroll-boundary`.

DataTable raises visible row controls above a row-link overlay. It leaves hidden
native controls in enhanced pickers in their own positioning context, so the
form proxy cannot create an extra line box or displace the visible trigger.

In the mobile stacked presentation, a cell containing a text input, select,
textarea or combobox uses a full-width row for its editable value. DataTable
owns the label/value row and immediate child sizing; Field owns input typography
and inside spacing. This also covers a Field composed inside Stack with a price
hint, whose intrinsic flex width otherwise reduced a purchase price input to
24px. Read-only cells and desktop table geometry retain their existing layout.

A DataTable column may name its place in the stacked row with `stack` (`title`, `aside`, `line`,
`start`, `end` or `hidden`), written on the cell as `data-stack`. A row with any role draws as a
compact card without visible column names; the names stay available to assistive technology, and an
empty or `hidden` cell takes no line. A table that names no role keeps the labelled list.

AppTopbar's location strip lets the context shrink before its navigation, search
and account controls. Context copy should use Text's `breakWord` for long names.

### Primitive harness

`PrimitiveHarness` (`faifo-design/catalogue`) is a comparison surface of every registered
primitive, for a host that serves the catalogue. Its `theme=light|dark|system`,
`density=compact|default|comfortable` and `tab=overview|activity` choices are URL-backed;
theme and density changes retain the navigation specimen's active tab.

The seven families cover action hierarchy and sizes, loading/disabled states,
semantic tones, long labels and identifiers, field validation/access states,
native choices, route navigation, feedback, and progress boundaries. Use keyboard
Tab/Shift+Tab for focus, Space for checkboxes, arrow keys for radio/select controls,
and Enter for the breadcrumb disclosure and route links. Compare at 390px, 768px
and 1440px in both themes and all three densities. A text action and an icon action
of the same size must share a height; fields must align and content must stay inside
its sample at narrow widths. The harness deliberately leaves actions as specimens;
it does not simulate saving or creating records.

`PrimitiveHarness` and `primitiveSections` are available from the `/catalogue`
entry. Its `primitive-harness`, `primitive-section`, `primitive-section-head`,
`primitive-row`, `primitive-caption`, and `primitive-sample` hooks own only the
comparison layout. Component internals use the same production CSS as consumers.
Notices keep their icon beside the copy and move actions beneath it when the
notice itself is narrow. A notice whose `message` is empty is its title alone: the
colon after the title and the empty message line are not shown, so a whole sentence can
be the title. Action icons, spinners and tag remove links do not shrink;
long tags wrap and progress percentages remain intact.
Select keeps the native picker and keyboard behaviour. Its field-owned chevron
has a token-based inset, reserves space for long values, follows disabled colour,
and moves with the control when labels stack. Vertical option groups align their
label with the first option; checkbox/radio controls have no browser margin.

### Normalized primitive contract

Design rules and the numeric Polaris reference matrix are maintained in
[Faifo Design](../../skills/faifo-design/SKILL.md).
Install the agent skill with `npx faifo-design-skill@latest`.
The component APIs and compatibility notes below describe the implementation.

| Family | Public component API | Verification |
| --- | --- | --- |
| Typography | Text: visual variant independent of semantic element, tone, weight and numeric treatment | Render + browser dimensions |
| Icon | Icon: per-icon exports, registered names and informative/decorative semantics | Render + catalogue + bundle fixture |
| Inline links | Link: native navigation, target and disabled treatment | Render |
| Actions | Button / LinkButton / IconButton: independent variant and tone, loading, pressed and width | Render + browser loading geometry |
| Action composition | ActionGroup: shared alignment and sibling spacing | Catalogue + CSS |
| Field shell | FieldFrame: label, help, error and associations | Render |
| Text inputs | TextField / Field: native value, validation, access and affixes | Render + browser |
| Search | SearchField: native search and optional clear control | Render + browser clear/focus/events |
| Numeric inputs | NumberField / MoneyField: numeric constraints, currency and precision; `locale` for numbers typed in the reader's own marks | Render + runtime + browser dimensions |
| Multiline input | TextArea: rows, resize and native validation/access | Render + catalogue |
| Selection | Select: native choices, disabled state and label association | Render + browser |
| Choices | Checkbox / RadioGroup / CheckboxGroup / Switch: checked state separate from submitted value | Render + browser mixed/reset/submission |
| Status | Badge / CountBadge / Tag / TagAdd: tone, icons, progress, solid tags, optional announcements/removal and the add-a-tag control | Render + catalogue |
| Identity | Avatar / MediaLabel: optional image, fallback and text content | Render + browser image failure |
| Feedback | Notice / Tooltip: announcements, associations and shared interaction runtime | Render + browser keyboard/Escape |
| Progress | Progress / Spinner / Skeleton / LoadingState: determinate or loading semantics | Render + catalogue |

### Icons are imported one by one

Each Porto Faifo symbol is its own export of `faifo-design/icons` (`iconPlus`,
`iconArrowDown`, …: `icon` and the name in PascalCase). `Icon` and every component `icon` prop
(`Button`, `LinkButton`, `EmptyState`, `Badge`, `MediaLabel.placeholder`, `AppSwitcher` items)
take that data, so a bundle holds only the symbols it imports; components draw their own
glyphs (Notice tones, the Select chevron, the Modal close) from single exports too.

```tsx
import { Button, Icon } from 'faifo-design'
import { iconMegaphone, iconPlus } from 'faifo-design/icons'

<Icon icon={iconMegaphone} label="Advertising" />
<Button label="Create order" icon={iconPlus} />
```

A name (`IconName`, such as `name="megaphone"` or `icon="plus"`) draws only once it is
registered: `import 'faifo-design/icons/legacy'` once in the application entry registers every
name and puts every symbol in that bundle (about 160 kB minified), while
`registerIcons({ plus: iconPlus })` registers just the names listed. An unregistered name throws
when it renders, naming the export to use. The registry lives on `globalThis`, so the HTML and
React entries and a second copy of the package share it.

The regular glyphs use 16, 20, and 24px optical sizes for `small`, `default`, and `large`.
Inline SVG inherits `currentColor` and works in both server and client rendering. A supplied
`label` gives the icon its own accessible name. Omit it when the control owns the label.
`iconMegaphone` identifies advertising, including the Ads application rail entry.

The [name mapping](../../tools/design/porto-faifo-symbols.json) pins symbols from
[Porto Faifo at fff107b](https://github.com/ketvietlab/porto-faifo/tree/fff107bff9b9e024c3f22eed01a6d89ef240c5af)
under [SIL OFL 1.1](src/foundations/fonts/PortoFaifo-OFL.txt). Regenerate geometry
with `python3 tools/design/generate-porto-faifo-symbols.py <porto-faifo-checkout>`
from the repository root after `npm ci`; it writes the per-icon exports
(`symbols.generated.ts`) and the name table over them (`porto-faifo.generated.ts`). An application that needs a glyph the pinned
manifest lacks keeps its own under that glyph's licence. Legacy sort icon names
continue to render chevrons.

### Date pickers

Enhanced asset controls can compose `Field` with `control`. Like every field, the frame
puts the label above the control at every width, with help/errors below it; a native
select keeps its decorative chevron on the control row. `layout="inline"` now only keeps
a `Switch` beside its label in a toolbar; on any other field it changes nothing (26/11/2026).
The public frame owns the label/control gap and uses the control's real native ID. Keep thumbnail geometry
in the asset recipe; the Upload catalogue demonstrates the composition.

Open `/dates` for the focused Vietnamese playground (`states=1` expands validation/access examples), or the `date-time` specimen
under `/components/form-controls`. `DatePicker` keeps its native date input as the submitted value and the fallback without JavaScript. A native date field writes the day in the browser's language whatever the page's `lang`, so the enhanced picker hides it (`type="hidden"`, same name and ISO value) and shows the `date-entry` text field instead: the day is written and typed in the order of `locale` (`en` `MM/DD/YYYY`, `vi` `dd/mm/yyyy`, `ja` `YYYY/MM/DD`; ISO is also accepted). A typed day that is not a real day, or falls outside min/max/step, blocks the form with a message on that field; labels pointing at the native field move to it, and disposing the runtime restores them. `DateRangePicker` combines one read-only range display with a calendar icon inside the same frame as DatePicker. Two hidden boundaries retain the existing names and ISO values. The runtime enforces required, min/max and step; read-only, disabled, help and field errors remain supported. Submission stays `YYYY-MM-DD`.
`DateTimePicker` and `TimePicker` retain their native local-time controls. `Field.locale` sets the calendar language (`vi`/`en`) when Field dispatches to a date or datetime picker. Compound datetime parts follow later disabled/read-only updates and dispose their observer with the field.

Load `/runtime/auto.js` alongside the stylesheet, or call
`attachDesignSystemInteractions(root)` from `/runtime` and dispose its returned
cleanup when the root is removed. The runtime also enhances fields inserted later.
Without JavaScript or the native Popover API, DatePicker retains its native input; DateRangePicker displays and submits its saved boundaries but cannot edit them.

In CSR islands, DateRangePicker synchronizes its read-only display when the saved
boundary attributes change, including Back/Forward and refreshed results. This
does not emit another filter decision. Its shared runtime releases the observer
when the picker is removed or disposed.
Single-date CSR refreshes also synchronize the saved value without emitting an input/change decision. `onInput`, `onChange` and `onBlur` are native Field callbacks, shared by DatePicker. Focused consumers can import the public `./date-picker` and `./date-picker/runtime` exports instead of the complete component/runtime entry.
Server views never read the clock or access the DOM.

```tsx
<DatePicker id="delivery" name="delivery" label="Ngày giao hàng" />
<DateRangePicker
  id="period" label="Thời gian báo cáo"
  start={{ id: 'from', name: 'from' }} startLabel="Từ ngày"
  end={{ id: 'to', name: 'to' }} endLabel="Đến ngày"
/>
```

The range calendar header select offers **Hôm nay**, **Hôm qua**, **7 ngày qua**, **Tháng này**,
**Tháng trước**, **30 ngày qua**, and **90 ngày qua**. Rolling ranges include today;
month presets cover the entire calendar month. `today="2026-09-30"` supplies a
business-timezone civil date; otherwise the browser reads local today on opening.
`presets={false}` hides quick ranges, or pass an ordered subset of `DateRangePreset`
IDs: `today`, `yesterday`, `last7`, `thisMonth`, `lastMonth`, `last30`, `last90`.
Presets outside either input's bounds or step are disabled, never silently clamped.

Click two dates to form an inclusive range; reverse selection is ordered. Both
calendars hold a draft until **Áp dụng** updates the fields and emits bubbling
`input` and `change` events. **Hủy**, Escape and outside dismissal discard that draft.
Choosing a preset commits immediately. Activating the range display opens the calendar. Invalid or incomplete required ranges show a field error and block form submission. Reset restores the original values.

Arrow keys move by day/week; Home/End move to week edges; PageUp/PageDown move by
month (Shift changes year). Enter/Space selects. Tab can leave the non-modal popup;
Escape, Cancel and Apply return focus to its opener. Range calendars show two months
on desktop. Below 768px, a vertical list renders twelve consecutive months around the
selection; scrolling preserves the draft and month navigation recenters that window. Both pickers become fullscreen modal dialogs on mobile,
with fixed commands, a scrolling month list, safe-area insets, contained focus,
and an inert, scroll-locked background. Desktop calendars remain anchored non-modal
popups. The native top-layer popup avoids ancestor clipping.
`locale="vi"` is the default (`en` and `ja` are also supported); it sets the calendar language and the
order days are written in, in the single date's field, the range display and the calendar status
(English month first, `en-US`). `weekStartsOn` accepts 0 or 1 (Monday by default). `calendarLabels`
overrides commands, status and preset labels.

The `date-picker` / `date-range` hooks own composition; `date-inputs`,
`date-control-row`, `date-entry`, `date-tools`, `date-field-control`, `date-range-preset`, `date-boundary` and `date-range-error` own the control area. The shared Field supports `labelHidden`, `selectionHidden` (select chevron only, options remain readable) and `appearance="embedded"` for accessible compound controls.
`date-calendar`, `date-calendar-head`, `date-calendar-title`, `date-calendar-body`,
`date-calendar-months`, `date-month`, `date-month-title`, `date-grid`,
`date-weekday`, `date-cell`, `date-day`, `date-calendar-footer` and
`date-calendar-status` own the popup. `data-selected`, `data-in-range`,
`aria-current="date"` and native disabled states define calendar styling; consumers
compose the public components rather than targeting their descendants.

The default single-day calendar commits its ISO value and closes when a day is
chosen, before a containing form can submit. `applyOnClose={false}` keeps the
explicit Apply/Cancel flow. Automatic filter submission requires an explicit
`method="get"` on the form; CSR command forms do not submit merely because their
omitted HTML method defaults to GET. Reassigning the same supplied date during an
unrelated render preserves the native draft.

### Popups close on an outside click and on Escape

Every popup built on `<details>` behaves like the action menu: a click outside it
closes it, and Escape closes the open one and returns focus to its summary. This
covers `Menu` (`data-ui="menu"`), the period choice of `TimeframeFilter`
(`data-ui="timeframe-menu"`) and list view settings (`data-ui="view-settings"`).
The runtime lists the non-menu popups in `DISMISSIBLE_POPUPS`; a new popup component
adds its hook there instead of wiring its own document listener.
The outside click is heard on the document, so an island that follows a link in place
calls `preventDefault()` only: the shell's fragment navigation already leaves a
prevented click alone, and `stopPropagation()` would keep an open menu or filter
popover open after the click.

### Menus stay in view and name the choice they show

A menu panel opens from its trigger's start or end (`align`, `mobileAlign`). Where that
carries it past an edge of the viewport, as from a trigger in the middle of a phone row,
the runtime slides the open panel along the row until it is 8px inside, its leading edge
on a whole pixel; a panel the viewport holds stays where its trigger put it, and closing
forgets the move. The runtime hears every menu's `toggle` on its root as the event is
captured, so a menu an island draws after the runtime attached is placed too, and an open
panel is placed again when the viewport is resized. Consumers do not move panels with CSS.

`placement="right"` opens beside a side-rail trigger, aligned to its bottom edge;
shared runtime geometry keeps the panel inside its viewport and clipping parent.

A `trigger` replaces the label inside the summary, and the label still names the menu.
Where the trigger shows the choice in effect, as a filter or a period does, the label
names both, `Cơ sở: Holiday Inn`, as `DatePresetPicker` names its own: a name without the
choice the reader sees is one they cannot say to reach it (WCAG 2.5.3).

### Code blocks

`CodeBlock({ value, label, language?, wrap? })` shows literal text a reader copies
or inspects: a JSON payload, a response body, a shell command. It renders
`<pre data-ui="code-block"><code>` as a labelled, keyboard-focusable region
(`role="region"`, `aria-label`, `tabindex="0"`), so a long payload scrolls inside its
own frame and is reachable without a pointer. The block is bounded to 24 lines;
longer text scrolls vertically, and wide lines scroll horizontally unless `wrap`
(`data-wrap="true"`) folds them, which suits a command but not indented JSON.
`language` is recorded as `data-language` for consumers that announce or copy it;
the block does not highlight syntax. Type, frame and focus ring come from tokens
(`--faifo-font-mono`, `--faifo-text-xs`, `--faifo-panel-border`, `--faifo-color-surface-subtle`).
Specimen: `code-block` under Status.

### Terminal colours

A terminal emulator (an embedded shell) draws the 16 ANSI colours
from `--faifo-terminal-ansi-0` … `--faifo-terminal-ansi-15`, in the usual order (black, red,
green, yellow, blue, magenta, cyan, white, then the bright variants). Text sits on
`--faifo-page-bg` in `--faifo-text-main`. Each colour reads at 4.5:1 or more on that background
in both themes, except the slot that is the background's own colour: black (0) on dark
and bright white (15) on light. Those two stay close to the background by design, so text
that a program writes in them is faint; that is a limit of the palette. Bright colours are
lighter on dark and darker on light. The values come from the semantic and chart families;
a consumer does not define its own palette. Test: `test/design-system-terminal-tokens.test.ts`.

### Forced colours

Under `forced-colors: active` (Windows contrast themes) the browser drops box-shadow and
background images and replaces author colours with the user's palette. The design system
draws many edges, focus rings and states with shadows and tinted fills, so
`foundations/forced-colors.css`, imported last, redraws them inside that media query with
outlines and borders in system colours:

| What | Forced colours |
| --- | --- |
| Edge of a button, link button, menu trigger, text/select/textarea field | 1px outline, `ButtonText` |
| Edge of a date field or relation picker (drawn on its box; the input inside it has none) | 1px outline, `ButtonText` |
| Edge of a modal sheet, dialog, popover, menu panel, FaifoGrid popup | 1px outline, `CanvasText` |
| Keyboard focus | 2px outline, `Highlight` |
| Keyboard focus on a control that already shows a state (pressed button, active tab or navigation item, selected or current ResourceList item, invalid field, date field or switch) | 4px double outline, `Highlight`, outside the box |
| Pressed button, active tab, active menu item, selected FaifoTable row, ResourceList selected or current item, active navigation item, selected FaifoGrid cell | inset outline, `Highlight` |
| Menu item under the pointer | 1px dashed inset outline, `Highlight` (keyboard focus keeps the 2px ring) |
| FaifoTable current row, ResourceList current item | 4px leading border, `Highlight` (on the whole row when FaifoTable stacks rows on a narrow screen) |
| Disabled (a disabled menu item greys its description, shortcut and check mark too) | `GrayText` |
| Checked menu item | check mark drawn in the item's own text colour; an unchecked item keeps an empty slot |
| Invalid field, date field box, relation picker or FaifoGrid cell | 3px double outline, `CanvasText` |
| Edited FaifoGrid cell | 1px dashed inset outline and the corner mark, `CanvasText` |
| Edited and invalid FaifoGrid cell | the invalid outline; the corner mark still shows the edit |
| Switch | `Highlight` track with a `HighlightText` thumb when on; `GrayText` when disabled; 3px double `CanvasText` outline on the track when invalid |

Checkbox and radio are native controls and follow the palette themselves; a disabled option's
label turns `GrayText`. The test compares screenshots of checked against unchecked and disabled
against enabled, because computed style cannot show the native mark. An edited or invalid
FaifoGrid cell differs from a plain cell by its outline, not by colour alone. Nothing in the sheet
applies outside the media query: light and dark rendering is unchanged. A component that adds
a shadow edge, a shadow focus ring or a fill-only state adds its forced-colours rule to that
sheet in the same change.

To look at it, open a catalogue page in Chrome or Edge, then DevTools → Rendering → *Emulate
CSS media feature forced-colors* → `active`. Test: `test/browser/forced-colors.test.tsx`
(browser lane) serves the real catalogue, emulates the media feature, reads outline, border and
colour of each control, state and focus-on-state combination, and checks on every page it visits
that normal light and dark rendering matches the catalogue with the sheet disabled.

### Collections are client islands

Use `ListChrome.commands` for a command form that needs the full collection width.
The `actions` slot remains an inline toolbar; command fields use the standard inline field layout.

Record contexts and commands preserve company, companies, branch, branches and locale from the active URL. `RelationManager.requestQuery` carries the application’s encoded RPC context for picker reads and writes; a picker never infers tenant ownership from an option. RelationSelect keeps these parameters while its search input changes. `resolveParam` names a parameter for resolving a selected id absent from primed options; the native value remains selected while its label loads. The same lookup must check ownership for both search and id reads.


`FaifoTable.maxBlockSize` accepts the collection runtime’s available viewport budget. The table owns vertical scrolling and sticky headings; omitting it preserves intrinsic page scrolling. SSR omits the budget until the disposable runtime measures the mounted collection and its footer. The catalogue includes a bounded loading table.


`ListChrome.filterMenus` composes native `Menu` choices and `DateRangePicker` with
`variant="filter"`. The slot caps its group to the available panel width, so the
controls wrap inside an opened phone disclosure. Do not put `FormGrid` here: it
is a Section form layout whose fractional tracks need a sized working region.
Measure individual controls and labels, including the opened phone disclosure;
document and table overflow checks alone do not catch collapsed filter controls.

Every full-page collection (`ListPage`/`ListScreen`) renders its filters, results and pager
as client islands over one paged read. A list grows from a week of records to ten years of
them; rendering every row on the server and re-rendering the page for each filter does not
stay fast, and the server cannot keep the reader's place while it does. A new list starts
this way; an existing server-rendered list moves to it when it is next changed.

- **Islands and store.** The list is three islands that share one store keyed by the
  collection: controls (`ListChrome`: search, filter menus, facets, sort, period), results
  (`FaifoTable` and the list states) and footer (pager). Their server view reads the query from
  the URL and renders the frame and a loading state only; the first client render is the same
  markup, so hydration adopts it. Views stay render-pure; the store owns fetching and history.
- **One paged read.** The browser asks one read function for one page of one query through
  the function transport (`POST /_ket/fn/<module>.<search function>`). Input is the
  normalised query: filters, `q`, `sort`, `page`, `pageSize` (at most 100). Output is
  `{ query, total, page, pages, rows, counts, isEmpty }`:
  - `query` is the input as the function applied it (unknown values fall back to defaults,
    the page is clamped), so the client corrects its URL rather than guessing;
  - `rows` carry ids and raw values (civil dates, minor-unit money with its currency); the
    client formats them;
  - `counts` feed the facets and filter menus in the same read; a group's counts ignore its
    own filter;
  - `isEmpty` tells "nothing recorded yet" from "nothing matches".
  The function enforces permissions and scope. The browser never loads the whole collection
  or reads per row.
  A list readable only by whoever may open its page (its rows come from a function in a
  sensitive bundle) answers through a same-origin module route instead, `POST <list path>/read`
  with `{ href }`, which checks the list's own function and answers the same shape; KetSuite's
  shared `backend.row-list*` islands read this way (KetSuite docs, `design-system.md`,
  "Shared row-list islands").
  `ListChrome` owns wrapping inside its filter group at every width: controls move intact
  to the next line when the group exceeds the available canvas.
- **URL and history.** The query lives in the URL with defaults omitted. Filters, facets,
  menus, sort headers, period links and pager links are real `href`s that the island follows
  in place; each decision is a `pushState`. Search narrows as the reader types (debounced, about
  250ms); the first keystroke pushes and refinements replace, so Back returns to the list as it
  was before the search. `popstate` reads the URL and never writes. A value the function
  corrected (a page past the end) is written back with `replaceState`. Older spellings in old
  links are still read.
- **Saved records.** A record modal over the list announces a save with a cancelable
  `faifo:records-changed`. The island reads its page again and calls `preventDefault()`, so the
  backend shell does not re-fetch the content slot behind it (see `record-modal.md`, Collection).
  The Back that closes the modal lands on the query already on screen (or already being read
  after the save) and reads nothing; Back onto a page that failed reads it again.
- **Sorting.** Prefer `FaifoTable.columns[].sortHref`/`sortLabel` and `sort` for
  URL-backed column sorting. Do not duplicate those choices in `ListChrome.sort`.
  `responsive: 'stack'` keeps sortable column headers visible above phone summaries;
  `data-has-sort` on the table and `data-sortable` on its headers expose this state.
  The collection owns allowed directions, page reset and its default business order.
- **Network.** Each read aborts the previous one and a late answer is ignored. Recent queries
  are cached (about 20): Back shows its page at once and reads it again behind it. A read
  slower than about 150ms dims the rows on screen (`data-dimmed`, `aria-busy`) instead of
  swapping them for a skeleton; the skeleton is for the first load only and has the height of
  the real table, so nothing shifts when rows arrive.
  `FaifoTable`'s server form accepts `loading: { rows, lines? }` (1–100 rows), renders
  decorative placeholders and disabled selection, and never reads row cells or links
  before data arrives. `busy` says the retained rows are being replaced: they dim using the
  table's own tokens and take no click, Enter or Space, and their links and checkboxes read as
  unavailable (`aria-disabled`). Focus stays on the row and Tab leaves it; headings, tools and
  the pager keep working, so a reader can ask for something else. The runtime
  (`attachDesignSystemInteractions`) stops the event on `window` in the capture phase, before
  the page's own row handlers; a mounted `faifoTable` guards its rows without it, and reading
  one group leaves the other rows usable. When reads overlap, only the latest one
  changes the rows and ends the wait. `labels.loading` is announced through a live region that
  stands before the table, outside its `aria-busy`;
  pass `busy={false}` rather than leaving it out while nothing is pending, so that region is on
  the page before its text changes.
  A client presenter may pass `selectionState: { ids, anchor?, onChange }` to keep
  selection across pure renders; the callback stays in the client and is never serialized.
  `BulkActions.clearLabel` resets its associated native form as well as issuing the
  `clear-selection` command. A collection clears page-local selection on each new answer.
  `ListChrome bulkPresentation="replace"` replaces the query toolbar while controlled
  selection is nonempty and restores its query controls when selection clears.
  Danger badges use `--faifo-badge-danger-text`: the existing Faifo red in light mode and
  its lighter palette step in dark mode, keeping small status text above AA contrast
  on table and record surfaces without changing global danger colors.
  Badge owns its intrinsic inline size (`inline-size: fit-content`), so short labels stay
  compact in Grid/Stack and column Flex layouts. Long labels still wrap within the available width.
- **States.** Loading (skeleton); failed (`Notice` danger with a retry); offline (`Notice`
  warning with a retry, and a new read on the `online` event); permission denied; empty on
  first use (with the create action when the reader may create) versus empty after
  filtering (clear the filters, widen the period). After a failure counts are omitted, never
  left as a placeholder.
- **Accessibility.** Focus stays on the control that changed. `PagerBar` renders a step that
  reaches the first or last page as the same element, a disabled link (`role="link"`,
  `aria-disabled="true"`, `tabindex="-1"`, no `href`), so the focus on it outlasts the island's
  render instead of falling to the page. `PagerPage` also accepts a nullable `href` and an
  optional stable `id` for first/last destinations; it keeps its anchor while disabled.
  Supply distinct IDs when labels repeat. A polite live region announces the result range ("1–25 of 2,696") and nothing else; a failure notice announces itself and
  the live region does not repeat it. A sortable header's accessible name says what the link
  does ("Arrival, sort earliest first").
- **Table.** The results island renders `FaifoTable` in its server form (`columns[].cell`,
  `sortHref`/`sortLabel`, `responsive: 'stack'`) from the store. FaifoTable's `manager` mode
  suits a fixed input without counts or URL state; it is not the collection runtime.
- **Without JavaScript** the controls still navigate as links and forms, but rows need the
  island. This is accepted: the product requires JavaScript for islands.
- **Checks** for a list island: the read function's contract (defaults, clamping, counts,
  empty), server and first client render identical for several URLs, a history harness
  (push, replace, popstate writes nothing, clamp replaces) proven by mutation, and a slow read
  that dims instead of swapping.

The shared collection runtime is not public yet; until it is, a list implements this
contract in its own store, and the runtime extracted later must keep it.

### Editable grids: FaifoGrid

Serialized columns accept `writeSets` for constant dependent values after a successful
write, including a computed inverse. For example, a product/unit selection can set
`automatic: true`, while a price or margin edit sets it to `false`. Failed inverse
writes do not change intent. Declare boolean `draftFlags: ['automatic']` to preserve
that user-owned intent after draft restoration replays column writers. Non-boolean,
undeclared and row/tier/column lock flags are excluded. Server validation remains
mandatory. The order-lines specimen demonstrates this contract.


Reading a collection is `FaifoTable`'s job. Editing many rows in place (order lines, stock
counts, price lists, any table whose numbers change live) uses `FaifoGrid`, which runs entirely
in the browser. Do not put form controls in `DataTable` or `FaifoTable` cells, and do
not edit such figures through one dialog per row; a dialog stays for one record's own action
(a reason, a confirmation, adding a found item). A dialog setting a quantity per variant holds
such a grid too, one row per variant.

- **Two entries.** `createFaifoGrid(container, options)` builds the grid from client code and
  returns its API (`changes()`, `posted()`, `validate()`, `setRows()`, `applyTransaction()`,
  `setErrors()`, `markSaved()`, `undo()`, `destroy()` and the rest of `FaifoGridApi`). `faifoGrid` is
  the same grid as a ketjs-view island: the server renders only `FaifoGridPlaceholder`, the island
  takes JSON config (columns, rows, `newRow`, `kindField`/`fullWidthKey` for section and note
  rows, `lockedField`, `keptField` for a row that stays editable but may not be removed, `compute`, `search.listFunction`) and dispatches `faifo:grid-ready` with
  `detail.grid` so page code can feed it and save.
- **In a server-rendered form.** A KetSuite route puts the grid in a form field as its `control`
  through `editGridControl(ctx, url, req, id, config)` (`ketsuite/backend`, joint `backend:edit.grid`),
  with `config.name` set to the field name: the grid keeps a hidden field of that name holding its
  posted changes and blocks the submit while a changed cell is wrong. The route reads the rows of a
  grid that started empty with `postedGridRows(form[name])` (added rows in order, without the ones
  removed again; null for anything else) and passes `carry: form[name]` back when it refuses the
  form, so the reader's rows survive. Do not ask for pasted JSON in a textarea instead.
  `faifoGridLocale(lang)` (`ketsuite/ui`) supplies the grid's Vietnamese or English labels. A grid
  in a two-column form takes the full row (`span: 'full'`).
  Size the columns to fit the field column at desktop width; on a phone the grid scrolls sideways
  inside its own frame, and its empty message stays centred on the visible part.
- **Row totals.** A numeric island column may declare `sumEquals: { fields, total, message }`.
  It validates that the sum of the named row fields equals the total field (quantity tolerance 0.000001),
  displaying the localized message at the edited cell. Attach it to each participating editable
  column; the domain must validate the same rule on save.
- **Computed values and inverse input.** A product `compute` can subtract another
  product through `less`, show `(product - less) / product * 100` through
  `as: 'percent'`, and solve into exactly one multiplicand using
  `solve: {field, digits}`. `percentOff` applies before subtraction. Inverse input
  uses decimal rational arithmetic and rounds once, half away from zero. Invalid
  or non-unique targets, zero divisors, missing costs and unsafe minor-unit results
  keep the row unchanged. Text target columns retain decimal strings; derived
  values are never persisted as their own fields. Existing simple products and
  differences keep their behavior.
- **Remote option facts.** `search.setsFrom` maps result fields to row fields on
  selection. Facts are cached per `listInputFields` context and option ID, bounded
  to 1000 entries, and do not cross product/quantity contexts. Declare `resets` for
  dependent facts; a refused draft cannot recreate a trusted remote response.
  Server permissions own what the endpoint returns. Consumers must omit display
  facts from business writes and revalidate every persisted field server-side.
- **Kinds of new row.** `newRows: [{label, row}]` (client: `{label, create}`) gives one add
  button per kind, such as a line, a section and a note; it replaces `newRow`. A section or note
  row shows, edits and checks only its `fullWidthKey` cell, so a section is never "missing" a
  product or quantity. `fullWidthTag: {field, label}` shows `label` after the text of a section or
  note whose `field` is set (an optional section reads "Kit · Optional"); the tag is generated
  content of the cell's value (`data-tag` on `fg-cell-value`), so editing the text leaves it in place, and the cell's
  `aria-description` so assistive technology reads it too.
- **Rules from row data.** Island columns take JSON-safe rules, so the server's own data
  drives them: `lockedBy: 'field'` makes the column read-only on rows where that field is set
  (a product already delivered), `requires: 'field'` keeps it read-only until that field is set (a
  line's unit waits for its product, and closes again when the product is cleared), `minField: 'field'` refuses a value under that field
  (`belowMin`, "At least {min}"), `maxField: 'field'` one over it (`aboveMax`, "At most {max}",
  such as a quantity above what is still due), and `sets: {optionValue: {field: value}}` lets a
  choice fill other cells of its row (a product's description, unit, price and tax). A select
  column's `optionsBy: {field, values: {fieldValue: [optionValue]}}` offers each row only the
  options its `field` allows (a product's own unit and packagings); a row whose value `values`
  does not name gets every option, typed or pasted values outside the row's options are refused
  (`invalidOption`), and every value still shows its label. Client columns take
  `optionsFor(row)`. They guide the reader; the server still checks the same rules.
- **Compact remote labels.** `search.labelField` may name a short code while
  `descriptionField` retains the full name in the picker. `labelFallbackField` supplies
  the cell label when that code is missing; it does not change the option ID.
- **Dependent fields and remote options.** `resets: [fields]` clears dependent cells only when the parent changes, before `sets` fills defaults; a dependent cell protected by its `lockedBy` field is retained. A row with an explicit `optionsBy` entry searches only those local options, even when the column also declares remote search. `search.listInputFields: {input: rowField}` reads required RPC inputs from the current row at search time; missing parents return no options and send no request. The request uses the grid’s abort signal. Server eligibility and permission checks remain authoritative.
- **Steps from row data.** The island config's `tiers: {key, by, lockedBy?, steps}` writes fields
  in steps of another field, as a pricelist prices a product by quantity: `steps[row[key]]` is a
  list of `{from, row}`, and the step with the largest `from` at most `row[by]` writes its `row`.
  It applies after `sets` whenever the `key` or the `by` cell is edited, so a price typed by hand
  stays until the product or the quantity changes; a row whose `lockedBy` field is set (already
  delivered or invoiced) keeps its fields. With `with: 'field'` (the unit a line is sold in) the
  steps of `steps["<key>|<with>"]` come first, then those of the key alone, and editing that cell
  steps the row too, so choosing a packaging writes its own price. The server works the steps out
  from its own rules. `stepsField` names a row-owned array of `{from, row}` supplied by
  a remote picker; when present, even an empty array replaces static steps. Steps must
  have finite numeric thresholds and object values. `lockedBy` also accepts an array
  of fields: any held lock prevents repricing, separating manual intent from fulfilment
  history. Lock fields cannot be restored through `draftFlags`. Server writers recalculate
  authoritative prices and never trust posted step arrays. The Order lines specimen's
  glass-cup row demonstrates the row-owned threshold at quantity48.
- **Computed columns.** An island column's `compute` is `{multiply: [fields], percentOff?}`
  (a line amount) or `{difference: [a, b]}`, `a − b`, empty while either is missing (a count
  against the quantity on hand). With `less: [fields]` the product of those fields comes off the
  amount (a line's margin: quantity × price less discount, less quantity × cost), and with
  `as: 'percent'` the result is that margin's share of the amount, empty when the amount is 0.
  Computed cells follow edits live and are read-only, unless `solve: {field, digits?}` names one
  of `multiply`: the column is then editable where its `editable`/`lockedBy` allow, and a value
  typed sets that field, rounded to `digits` places (default 6), to what makes the row compute
  to it (a margin typed sets the unit price that earns it). A value no row computes to (100 % on
  a cost, a row selling none, a price below zero, a cleared cell) leaves the row as it was. The
  edit is the solved field's: it is what the grid marks unsaved and posts. A client column gets
  the same with `value` and `set` together.
- **Keyboard and clipboard.** Arrows move, Shift extends, Ctrl/⌘+arrow jumps to the edge,
  Home/End and PageUp/PageDown work as in spreadsheets. Enter, F2 or typing edits (an IME composes
  in the editor); Tab moves to the next editable cell. Ctrl/⌘+C, X and V exchange ranges with
  spreadsheets as tab-separated text, Ctrl/⌘+D fills down, Delete clears, Space toggles a
  checkbox, Alt+↑/↓ or the handle reorders, and Ctrl/⌘+Z and Shift+Ctrl/⌘+Z undo and redo by
  operation.
- **An edit in progress.** `editing()` returns the cell whose editor is open as
  `{id, key, changed}`, or `null`; `changed` says its text differs from the value it opened with.
  That text is in neither `changes()` nor `dirty()` until the reader leaves the cell, so a page
  that is about to replace rows or close a dialog asks both. `onEditingChange(cell)` reports each
  opening and, with `null`, each closing. A closing is reported once the grid holds the result, so
  `rows()`, `changes()` and `dirty()` include the edit. It is also an option of `mountFaifoGrid` and
  `FaifoGridIsland`. For a grid drawn by the KetJS island the same news is the bubbling
  `faifo:grid-editing` event, `detail.cell`.
- **Values.** Text, number, money, percent, date, select, combobox and checkbox columns read what
  people type in either decimal convention (`1.250,5`, `1,250.5`; money also `25k`, `1,2tr`),
  show values in the grid's locale, and keep a rejected entry open with its message.
- **Cell fills.** Fills go by cell. A cell the reader may edit is light green
  (`--faifo-success-bg`); a cell whose value is not saved yet is light yellow (`--faifo-warning-bg`);
  read-only, computed and locked cells keep the plain fill. A row is filled as a whole, its drag
  handle too, only when every cell is: green when all its cells are editable (a section or note
  row), yellow when the row is new or was moved. The yellow clears when the host saves
  (`markSaved()`, or `setRows()` with the saved rows) and when an edit or undo brings the value
  back. State tints (selection, invalid, conflict) and the active outline draw over the fill.
  Consumers do not restyle cells or rows.
- **Saving.** The host saves. A grid with `name` (and `form` when outside it) keeps a hidden
  text input holding `posted()` as JSON (`{added, updated, removed, order}`, only changed fields
  of updated rows; `order` lists every row id, new rows by their grid id, when rows moved or a row
  was added before the end) for the record form, or page code posts `changes()` itself. The
  input's default value is the clean JSON, exported as `FAIFO_GRID_NO_CHANGES`, so record drafts and
  "unsaved changes" checks see grid edits like any field: a record draft seeding `carry` falls back to
  `FAIFO_GRID_NO_CHANGES`, never `''`. A read-only grid with no form to post to omits `name`/`form`/`carry`;
  a named field in it would read as an open control. Pressing anywhere outside the grid commits an open editor, and so does
  submitting that form; if any cell is invalid the grid stops the submit, focuses the first such
  cell and announces `fixBeforeSaving`. Both listen on `window` in the capture phase, so they run
  before a host's own submit handlers read the form. `noValidate` on the form or
  `formNoValidate` on the submitter skips the check. After a successful save call `markSaved()`
  (or reload the rows); field errors from the server go to `setErrors()`.
- **Paged rows.** A grid shows one page of a larger set when the host pages it. Pass the
  previous value of its input as `carry` (island: the JSON string; client: `FaifoGridPosted`):
  `updated` entries for rows on this page come back as unsaved edits, the others ride along in
  `posted()` and the status reads `otherPages` ("{count} changed on other pages"), so one save
  covers every page. `posted()` includes optional `optionLabels` for learned remote labels while dirty; carry this display-only metadata through a refused form and discard it before the business write. Labels never authorize a value. Added/removed rows and row order are also restored when the corresponding capabilities allow them; added row IDs stay stable. Only editable cells are restored. Draft restoration replays column writers in declaration order: put parent columns before dependent cells. This recomputes `sets`/`resets` and hidden lock metadata before restoring the dependent value; posted hidden metadata cannot unlock a cell. The same rule applies to new rows. `setReadOnly(true)` freezes edits and undo while the host saves, without dropping the draft. `setRows()`, `markSaved()` and reverting
  drop the carried edits.
- **Live data.** `applyTransaction({add, update, remove})` merges rows changed elsewhere.
  Untouched cells take the new value and flash; a cell the reader changed keeps their value and
  offers "Keep mine" or "Use new value".
- **Scale.** Rows have one height and only those in view are drawn, so a grid holds thousands of
  rows; columns may be pinned to either edge and footers sum a column.

Specimen: catalogue `data-operations#faifo-grid`. Tests: `test/design-system-faifo-grid.test.ts`.

### Resources over time: TimelineBoard

`createTimelineBoardView(config, events)` draws resources down the side, time across and one bar per span.
Pass a function as `config` to read signals. Call `view()` in the island's view, `mount()` from its mount and
`dispose()` when it goes.

```tsx
const board = createTimelineBoardView(
  () => ({
    id: 'room-plan',
    label: 'Room plan, August',
    columns: nights.map((night) => ({ id: night.key, caption: night.weekday, name: night.date })),
    divisions: 2, // a stay starts and ends at midday
    columnsInView: days(),
    rows: rows(),
    loading: rooms() === null,
    selected: peeked(), // { row, bar }
    controls: 'reservation-peek',
    labels: { corner: 'Room', loading: 'Loading rooms…', empty: 'Free' },
  }),
  { onOpen: ({ row, bar }, event) => { event.preventDefault(); if (bar) peeked.set({ row, bar }) } },
)
```

- **Position.** `start` and `end` count columns from the first: 0 is its start, 1.5 the middle of the second.
  Bars snap to `1 / divisions` of a column. A bar that starts before or ends after the board is cut at its edge.
- **A shared column** belongs to the bar that holds its end, so a stay leaving in the morning does not claim the
  day another arrives. The keyboard, `aria-colindex` and `aria-colspan` follow this rule. A bar from before the
  board that ends within its first column does not hold that column: Home goes to the bar arriving there or to
  the free column, and Left from it reaches the leaving bar.
- **Rows** are resources or groups. The board keeps them in the order given and draws only those near the scroll,
  in blocks of five with two more blocks on each side, plus the block the keyboard is in. Rows of one kind hold
  one height.
- **Scroll.** Headings, summaries and row headers stay in view. `visible()` is reactive and names the first and
  last column in view and the top row. `scrollTo({ column, row }, behavior)` moves there; while `loading`, a row is
  held until the rows are in. Another `columnsInView` or a resize keeps the first column in view.
- **Keyboard.** The board is one tab stop. Left and Right move between bars and free columns; Up and Down keep the
  column; Page Up and Page Down move by the rows in view; Home and End go to the first and last column, with Ctrl
  to the first and last row. Enter calls `onOpen`, or follows the `href` of a bar; Space calls `onSelect`.
  Both name the column the keyboard is on, also within a long bar. A `readOnly` bar answers neither and is
  never a link, even with an `href`.
- **Pointer.** A click opens a bar, a click on a free column selects it and a double click opens it. A click for
  another tab on a linked bar stays with the browser. `onApproach` says when a bar is reached, to read ahead.
- **Selection** belongs to the application: set `selected` in answer to an event, to `{ row, bar }` or
  `{ row, column }`. The target of the event fits as it is. A bar id needs to be unique only within its row.
- **Names.** Each stop reads its row, its label, its period and its state. `labels.empty` may be a function of the
  row and the column. A bar's `content` replaces what is drawn, not what is read.
- **Height.** The board takes the height left under a page heading; `maxHeight` sets another.

`TimelineBoardLegend` names the looks (`tone` and `appearance`) and is also in the HTML and React entries.

### Opening a record from a collection

A row of a `DataTable`/`FaifoTable` (or `ResourceList`, `DataGrid`) and a `KanbanCard` open
their record in the presentation that fits the record, not in one fixed overlay. Choose it
once per record kind, and use the same choice for its rows, its cards and its create action.
A `KanbanCard` with `href` opens anywhere on the card, not only on its title: the title link
covers the card, any other control in the card (`actions`, a link in `meta`) stays pressable
above it, and a `draggable` card is still dragged as itself. Do not wrap a card in a link or
add a click listener to make it openable.


- **Record page** (`RecordPage`, or `WorkspacePage` for spatial work) when the record is a
  workspace of its own: several tabs or sections, money or line items, an activity log, work
  that outlasts a glance at the list, a URL people share, print or open from more than one
  place (a reservation, a stay, a folio, an order, a product template, a user).
- **Record modal** (`ModalSheet` over the collection) when the record is short and read or
  edited in the flow of a queue, and the reader goes straight back to the next row
  (a catalogue entry, a configuration item, a triage task).
- **Peek** (`Peek` in a `PeekLayout`, see below) only as a first step from a dense spatial
  view such as a tape chart, a timeline or a board: a summary, the two or three commands people
  take there, and the way to the record's page. A peek never replaces the page for editing
  the whole record.
- **Master-detail workspace** (`WorkspacePage` with `master`) when people work through a
  queue one item at a time and go straight to the next: bank lines to match, invoices to map.
  `master` holds the queue, usually a `ResourceList` whose `currentId` marks the open item
  (`aria-current`, the selected fill and a leading bar); `body` works on that item, and
  `masterLabel` names the queue region. The two sit side by side while the detail keeps at
  least 60% of the width and the 38rem a table needs, and wrap, master first, when it would
  not: the split follows the room the app navigation (and a docked Peek) leaves, not a
  viewport breakpoint. The master frames and scrolls itself; the page body's gap separates
  the two once. Each item keeps its own URL (`?id=` or a record
  route), so a link to one item still opens it inside the queue.

Whichever presentation is chosen:

- The collection keeps its state. Its filters, sort, page and search live in the URL; a
  record page's way back is a header action carrying the reader's `returnTo`, and a modal or
  peek closes onto the same scroll position, selection and board column.
- A way back also keeps the reader's place: it names the row it left from. The row link's
  `returnTo` is the collection URL with `#row=<id>` (`rowAnchorHref`); on a plain click the
  collection calls `rememberRowAnchor(link)`, which writes the same fragment and the row's
  screen position into the current history entry. On arrival it calls `takeRowAnchor()`
  (scroll restoration waits while the rows load), renders with `FaifoTable`'s `currentRow`, and
  once the rows are on screen `restoreRowAnchor(root, anchor)` puts the row back where it stood
  through Back or the page's way back. `rememberRowAnchor` adds measured `top` and table
  `left` coordinates to a native record link's `returnTo` fragment; this needs no storage.
  An unmeasured shared link centres the row. Restoration focuses its link without
  scrolling again, unless focus is already inside that row (a modal returns focus to
  its opening action). It returns `false` when the row is no longer shown — the
  collection then says so instead of guessing. A new query clears the fragment.
- The record is a client-side island on the shared record runtime. It owns loading, focus,
  tabs, unsaved-change prompts and completion feedback; the server renders the closed modal
  host or the page in its loading state, so the server and first client render stay identical.
- Size follows content in a modal: a short record uses the default size, and only long
  content uses the large size with an internal scroll region.
- A record with more than one tab passes `height: 'fixed'` to `ModalSheet`: the dialog
  holds the viewport cap (`data-height="fixed"`) so switching between tabs of different
  heights never resizes it. `TabbedView` keeps the tab bar visible and only `TabPanel`
  scrolls. The panel deliberately owns no left or right padding; the containing modal
  supplies the horizontal inset. A
  single-view record and its nested dialogs keep `height: 'content'` (the default).
- Full-page tabbed content uses `TabbedView({ scroll: 'page', ... })`. Its panel
  grows with its content and wheel/touch scrolling reaches the containing page,
  including when the pointer is over the panel. The default `scroll: 'panel'`
  remains for bounded record modals; only that panel scrolls. A standalone
  `TabPanel` accepts the same option. Do not add consumer overflow overrides.
- A child action of the record (reassign, postpone, move a room, take a payment) opens as a
  nested dialog over the record, page or modal, not as another page.
- Do not open a workspace record in a modal to keep the list visible, and do not send a short
  catalogue entry to a page of its own.

### Settings directory

The rail's gear opens one settings page that gathers every module's configuration. Pass
`AppSwitcher.settings` as `{ id, label, href, current? }` to make the gear a link to that page
(`current` lights it on the page and on the configuration screens it leads to); the older
`{ id, label, items }` keeps the click-only menu for hosts that have no page yet.

The page is a `WorkspacePage` whose body is `SettingsDirectory`: sections, each a card holding
modules; a module shows its own menu mark (the host passes the icon markup its menu uses), its
name, an optional one-line description and links to its configuration screens. The host passes
only modules and links the viewer may open; a module without links and a section without
modules are not drawn. Up to three modules share a row, fewer as the card narrows. Link rows use
`--faifo-control-height-large`, so they become touch targets on a phone without a local media rule.

`search` adds a search field. The shared runtime filters on input, accent- and case-insensitively
(`đ` matches `d`): a link that matches stays, a module whose name matches keeps all its links,
sections with nothing left hide, and the empty state appears only for a search that matches
nothing. Escape clears the field. Nothing is fetched: search narrows what the server already
permitted. Specimen `settings-directory`; tests `design-system-settings-directory.test.tsx`.

Configuration screens do not stay in a module's sidebar menu once they are reachable here.

KetSuite serves this page at `/admin/settings` and builds it from the permitted menu: each module
hangs a heading under the `admin` root (`admin.crm`, `admin.customerCare`, `admin.access`,
`admin.config`) with its own `icon`, and one entry per configuration screen beneath it. A screen
with tabs or groups lists each one by query (`?tab=process`); its first entry keeps the bare
path so the menu's prefix match still lights the gear there. `admin.access` and `admin.config`
form the organisation section, every other heading the business section. The runtime that
filters the page ships inside the committed client bundles, so rebuild them (`npm run build` in
`apps/ketsuite`) whenever this runtime changes.

Faifo Blue (`#1746ff`) remains the brand reference colour. The accent role, `--faifo-accent`, is
the quieter `#365fd6` in both themes, and primary actions use it through
`--faifo-action-primary-bg`, with `#3151c6` on hover and `#2b46b7` when pressed. White labels
retain at least 5.58:1 contrast across these states. Light-mode focus borders
(`--faifo-focus-border`) follow the accent too; dark mode keeps `#668cff` for 3:1 against panels.
Accent-coloured text (links, a module's mark) uses `--faifo-accent-text`, not `--faifo-accent`:
`#1238db` in light mode and the lighter `#9eb5ff` in dark mode (about 8:1 on a panel).
`Link` uses this role too. Selection, focus, topbar and the first chart series share the
blue family; success, warning and danger keep their semantic colours. Supporting reference
swatches `--faifo-ref-azure`, `--faifo-ref-cyan` and `--faifo-ref-deep` belong to identity and
illustration, not white-labelled small controls. Components use semantic/component roles.

Lines have two strengths. `--faifo-panel-border` frames and divides; `--faifo-border-default` and
`--faifo-input-border` are stronger, because they show where a control is.
`test/design-system-layer-colour-tokens.test.ts` holds a least contrast for each line against its
surface, and 4.5:1 for secondary text, muted text, placeholders, table headers and tone text on
their fills, in both themes and in the `grouped` presentation.

### Token tiers and the layer scale

Tokens come in three tiers, all declared in `src/foundations/tokens.css`:

1. **Reference** (`--faifo-ref-*`): the raw palette, such as `--faifo-ref-white` or
   `--faifo-ref-surface-1`. Only `tokens.css` reads these.
2. **Semantic** (`--faifo-page-bg`, `--faifo-accent-text`, `--faifo-panel-border`, …): what a colour is
   for, in light and dark through `light-dark()`.
3. **Component** (`--faifo-action-logo-stage`, `--faifo-qr-code-ink`, `--faifo-grouped-*`,
   `--faifo-flat-bg`, …): a role that belongs to one component or presentation, still declared in
   `tokens.css`. A presentation such as `grouped` rebinds semantic roles to its component tokens.

Component CSS reads only semantic and component tokens: no `--faifo-ref-*`, no hex colour, no
numeric `z-index`. The exceptions sit outside CSS and are deliberate: `QrCode` writes a white
quiet-zone rect into its server-rendered SVG (`fill="#fff"`) so a copied or printed code still
scans, and the `Lightbox` specimen pictures (`demo.ts`) are sample images, not interface colour.
`test/design-system-layer-colour-tokens.test.ts` fails when component CSS reintroduces
any of them.

Stacking uses one scale, `--faifo-layer-*`:

| Token | Value | Holds |
| --- | --- | --- |
| `--faifo-layer-base` | 0 | the page itself |
| `--faifo-layer-sticky` | 10 | sticky page chrome |
| `--faifo-layer-menu` | 40 | menus and filter panels |
| `--faifo-layer-popover` | 50 | popovers, tooltips, pickers |
| `--faifo-layer-dialog` | 100 | modal dialogs and drawers |
| `--faifo-layer-dock` | 150 | docks (a call runs across dialogs) |
| `--faifo-layer-toast` | 200 | toasts |

Inside one component's own stacking context (a grid's pinned cells, an editor over its cell)
use the local steps `--faifo-layer-local-below` (-1), `--faifo-layer-local-raised` (1),
`--faifo-layer-local-overlay` (2) and `--faifo-layer-local-edge` (3); they never compete with the
page-level layers. A layer just above or below another is `calc()` on the token
(`calc(var(--faifo-layer-dialog) - 1)`). The first names `--faifo-z-base`, `--faifo-z-sticky`,
`--faifo-z-dropdown`, `--faifo-z-popover`, `--faifo-z-modal`, `--faifo-z-dock` and `--faifo-z-toast` remain as
**deprecated** aliases of the matching `--faifo-layer-*` token for existing consumers.

Elevation is one scale of layered, scheme-aware shadows. Every step pairs a tight contact
shadow with a wide ambient one and picks its colour per scheme with `light-dark()`:

| Token | Used by |
| --- | --- |
| `--faifo-shadow-control` | the hairline under a resting Button |
| `--faifo-shadow-xs`, `--faifo-shadow-sm` | small raised parts, such as a switch thumb |
| `--faifo-shadow-md` | a `raised` Surface or ContentCard |
| `--faifo-shadow-popover`, `--faifo-shadow-float` | menus, popovers, pickers, toasts, docks |
| `--faifo-shadow-dialog` | Modal, Dialog and ConfirmDialog above the scrim |

A working surface has no shadow unless it opts into `raised`. A Button is the only resting control with depth; a
Field stays flat, so what is pressed and what is typed into read differently. Control strokes
and focus halos are inset or spread box shadows, so state never moves geometry; under
`forced-colors: active` Button and Field redraw them as outlines. A focused invalid Field
keeps its danger stroke and reads `--faifo-focus-ring-danger` for its halo.

In dark, surfaces rise in steps: canvas, sidebar and rail, panel, then controls and raised
surfaces, each lighter than the one under it. A disabled control is the exception:
`--faifo-interactive-disabled` is a translucent white veil there (an opaque grey in light), so it
stays visible on any of those surfaces. Use it as a fill over a surface, never to cover content.

### Embedded page

`EmbeddedPage({ src, title })` shows a page served by another site as the whole screen, edge to
edge below the shell's top bar: for example the introduction of an app the company has not bought.
It renders a section with a visually hidden level-one heading (`title`) and one iframe named by the
same title. The main column holding it becomes a viewport-high flex column and the page grows into
what the location bar leaves (that bar is taller on touch screens than `--faifo-app-topbar-height`), so
the suite's document does not scroll and the frame scrolls inside. The page is the main column's child
or grandchild; the backend content slot passes the height on and drops its padding when it holds an
embedded page directly, and the screen passes `topbar: false`, since the embedded page carries its own
heading. The frame is
sandboxed (`allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox`,
never top navigation) and sends `strict-origin-when-cross-origin` referrers. The host chooses and
validates the URL: another origin, over https. The embedded site must allow framing by the suite's
origin (`frame-ancestors`); a refused frame shows the browser's own error. Specimen `embedded-page`.

### Full-screen page

`FullScreenPage({ title, body })` shows an application's own screen as the whole screen, edge to edge
below the shell's location bar: for example a chat inbox with a conversation list, a thread and a
composer. It renders a section with a visually hidden level-one heading (`title`) and a
`full-screen-page-body` flex column holding `body`. A viewport-mode `AppShell` holding it becomes
exactly `100dvh` high, so its last grid row gives the main column a definite height: what the top bar
and the location bar leave, whatever their height (the location bar is taller on touch screens than
`--faifo-app-topbar-height`). The main column is a flex column that hides overflow, and the page takes
the rest with `flex: 1` and `min-block-size: 0`, so the document never scrolls; the regions inside
`body` scroll themselves. The page is the main column's child or grandchild: a host content slot
between them gets the flex sizing from the design system, and the host drops that slot's own padding
for it, as it does for an embedded page. A shell with a right rail is not supported. Specimen
`full-screen-page`.

### Content-only shell

A host can give an `AppShell`'s main column the whole window, for example while one application
has the screen to itself, by setting `data-faifo-shell="content"` on the root element
(`document.documentElement`). The shell's own regions are then not displayed: the application rail
(`app-switcher`) and its phone launcher (`app-navigation`), the top bar (`app-shell-topbar`), the
sidebar (`app-sidebar`) and the location bar (`app-location-bar`, in the main column directly or
inside a host slot). Not displayed means they take no focus and leave the accessibility tree. The
grid keeps a single track that the main column fills, and a beside-main right rail starts at the top
of the window again. A full-screen page inside still takes exactly one viewport.

Removing the attribute, or giving it another value, shows the shell again as it was, without a reload
or a change to its markup, so drafts, scroll positions and focus inside main survive the switch.
The shell renders no such attribute itself: the host owns the decision and the control that makes it,
usually a toggle button in the application's own header with `aria-pressed`. Put that control inside
main, because nothing outside main remains to hold it. The rules hang on the root's own attribute and
use no `:has()`, so toggling restyles the shell once and nothing is matched against it afterwards.
Set the attribute before first paint (an inline script in the document) when a screen opens in
this mode, so the shell does not flash on load.

### Peek beside a spatial view

`Peek` is a non-modal summary of one record docked beside the view it came from, inside a
`PeekLayout`. It is not a dialog and not a drawer: there is no backdrop, the view stays
interactive, and picking another item replaces the peek's content. Use it only where the reader
scans many items in place (a tape chart, a timeline, a board) and needs a first look before
choosing what to do; a list opens its records as a page or a modal instead.

```tsx
<PeekLayout
  peekId="reservation-peek"
  main={<RoomPlan />}          // invokers: aria-controls="reservation-peek", aria-current on the shown item
  peek={
    <Peek
      id="reservation-peek"
      eyebrow="R-1042"
      title="Alex Morgan"
      status={<Badge label="Due in" tone="warning" />}
      body={<DescriptionList label="Stay" columns={2} items={stay} />}
      actions={<ActionGroup label="Quick actions" actions={commands} />}
      record={{ label: 'Open reservation', href: reservationHref }}
      closeLabel="Close"
      closeHref="?view=all"                       // the peek lives in the URL
      previous={{ label: 'Previous arrival', href: '?view=all&peek=R-1041' }}
      next={{ label: 'Next arrival', href: null }} // end of the run: disabled, not a dead link
    />
  }
/>
```

- **Anatomy.** The head holds the eyebrow (code or kind), the title (`h2`, wraps rather than
  hiding the part that tells two records apart), the status badges and the tools: previous,
  next, the record (expand icon) and close. The tools keep the action target size; their
  glyphs use the small icon size so the title leads. The body is a summary only: description
  lists and short notes, never editable fields. The foot holds the commands for the record's
  state, on one row; it is omitted when there are none and while loading.
- **Commands** are two or three, at most one primary, and open the flow or nested dialog that
  does the work. The peek itself never saves.
- **The record** is always reachable, also while the summary loads or fails: the expand tool
  opens the record's page (or its modal), carrying the reader's way back.
- **URL.** The peeked record is a query parameter (by convention `peek=<id>`). Opening pushes
  a history entry, moving to another item (an invoker or the pager) replaces it, closing pushes;
  Back and Forward restore the peek without writing. Close is then a link to the URL without
  `peek`; without a URL it is a button.
- **Loading** shows the frame with the title the reader picked and a `Skeleton`, so the rail
  keeps its place; status and commands wait for the record. An error is a `Notice` with a retry
  in the body; a record that no longer exists is an answer (an informational notice), not an
  error. Cache recent summaries and read ahead on hover/focus of an invoker so opening is
  usually complete.
- **Layout.** From 64rem the peek is a rail of `--faifo-right-rail-width` beside the view, one
  `--faifo-layout-gap` away, sticky in the viewport. Below 64rem (a tablet beside the shell's
  sidebar, or a phone) it is a sheet over the lower part of the view, capped at
  `--faifo-peek-sheet-max-height` (60dvh), and the view keeps that much scroll room under its last
  row. `mode="embedded"` lays it out in place, for documentation and catalogue specimens.
- **Focus and keys** (`attachPeekInteractions(layout)`, attach once per layout from the island
  that renders the peek): opening from an invoker moves focus to the panel; a page that loads
  with the peek open, or a peek restored by history, leaves focus alone. Another invoker
  replaces the content without moving focus; the heading is a polite live region, so the new
  record is announced. Escape closes through the close control unless a dialog or popup above
  owns it. When the reader closes the peek, focus returns to the item it showed (after paging,
  not the first invoker); when the application closes it, only if focus would otherwise be lost.
  Where the peek is a sheet, the invoker is scrolled out from under it.
- **Invokers** carry `aria-controls` naming `peekId`, and the shown item `aria-current="true"`.
  `PeekLayout` puts that id on the peek's place, which stays in the DOM while no peek is open,
  so the reference resolves in every state; the `Peek` inside takes the same `id` as the stem
  of its title and close ids and carries no id of its own.

### Docks for tasks beside the page

`Dock` is a non-modal panel for a task that runs while the reader keeps working on the page: a
phone call, and later a chat conversation. `DockRegion` is the page's one place for docks, at the
bottom end of the viewport. Several channels share the region; each owns its own `Dock`. The
newest dock is last, at the end edge, and older ones line up before it.

```tsx
<DockRegion
  docks={[
    <Dock
      id="call-dock"
      eyebrow="On a call · Line 0901 234 501"   // what the panel is doing: announced on change
      title="Alex Morgan"
      status={[<Text>04:12</Text>, <Badge label="Recording" tone="danger" />]} // not announced
      toggle={{ collapseLabel: 'Collapse call', expandLabel: 'Expand call' }}
      collapsed={collapsed}                    // the owner flips it when `call-dock-toggle` is pressed
      body={<CallNotes />}
      actions={<ActionGroup actions={[mute, hold, endCall]} />}
    />,
  ]}
/>
```

- **Not a dialog.** A dock has no backdrop, takes no focus and does not make the page inert. It is
  a labelled region (`section` named by its title). The heading (eyebrow and title) is a polite
  live region, so a state change such as an answered call is announced. The status beside it,
  such as a timer, is outside that region and is not announced.
- **Collapse.** With a `body` and `toggle`, the head gets a collapse control,
  `<id>-toggle`, which names the body with `aria-controls`. A collapsed dock keeps its head and
  actions, so a call can still be ended. Without a body there is nothing to collapse.
- **Attention.** `tone="attention"` puts a second ring around a dock that waits for the reader,
  such as a ringing call. The eyebrow says why, so colour is not the only cue.
- **Layers and the page.** A call runs across dialogs: the region sits on `--faifo-layer-dock`, over
  the page, its menus and its dialogs, and under toasts. A client dialog does not make the region
  inert, and every dialog keeps `--faifo-dock-reserve` free at the bottom so its own actions stay
  clear of a collapsed dock. While the region holds a dock, `app-main` keeps the same scroll room
  under its last row. Toasts move to the top end, under the topbar, whatever the size or number of
  docks. The region shows only while it holds a dock, so an island can keep an empty region in the
  page. A dialog's focus loop stays inside the dialog: a keyboard user reaches the dock once it
  closes. These adjustments use a container style query; in Firefox before 151 and Safari before 18,
  `attachDesignSystemInteractions` sets `data-faifo-dock-presence="fixed"` on the scope instead,
  so a page there needs the runtime for the dock to make room.
- **Phone.** Below 48rem the region spans the bottom edge as a sheet, capped at 70% of the
  viewport, with docks one above the other. The owner keeps one of them expanded at a time.
- **Owner.** Calls, timers, media and network belong to the product's island. The dock only
  renders state. Render one `DockRegion` per page, inside the design system scope. A product that
  must keep a call through navigation keeps the region outside the content it replaces, using
  fragment navigation.

### Option groups

`checkbox-group` and `radio` fields (`CheckboxGroup`, `RadioGroup`, or `RecordForm`
fields with those types) keep one label above the options at every width, as every
field does, each option's text after its control. `optionsOrientation` sets how the options flow:

- `horizontal` (default): options wrap on one line. Use for a few short choices.
- `vertical`: one option per line, rendered as `data-orientation="vertical"` on
  `field-options`. Use when the choices should scan as a list, such as companies,
  branches or job roles.

Do not restyle `field-options` in an application to stack options; pass
`optionsOrientation: 'vertical'` instead.

### A short entry with its command

A single-line entry that is acted on by itself, such as adding a tag or applying a
code, passes the command as `action` (usually a `Button`). The field renders
`field-row` in its control column: the entry keeps a compact width (at most 20rem)
and the command follows it at the action gap, so it never drifts to the far edge of a
wide form. The label, help and error stay the field's own. The shared runtime makes
Enter in the entry run that command instead of the form's first submit button, and
skips it while an input method is composing. Without the runtime a submit `Button`
still submits the form, so the host must accept the entry on that submission too.

```tsx
<Field id="new-tag" name="newTag" label="New tag" maxLength={40}
  action={<Button label="Add" type="submit" variant="secondary" />} />
```

Use it for text entries only; a select or a choice group has no command beside it.

### A control as wide as its value

A control fills its column by default, which suits a name, an address or a note. A
value of a few characters in a wide form reads lost in an empty box, so the field
states how long its value is with `width`; the control keeps to the start of its
column at that width and never grows past the column. Label, help and error keep
their own tracks, so a short control still lines up with the fields above it.
`Field`, `TextField`, `NumberField`, `MoneyField`, `DatePicker` and `Combobox`
accept it.

| `width` | Control | For |
| --- | --- | --- |
| `xs` | 7rem | a rate, a percentage, a count of days or months |
| `sm` | 11rem | an amount, a quantity, a date, a reference, a barcode, a phone number |
| `md` | 18rem | a short choice: a unit, a group, a warehouse, a tax |
| none | the column | a name, a long choice (an account), an address, a description |

```tsx
<MoneyField id="price" name="price" label="Sales price" currency="VND" width="sm" />
<Field id="shelf-life" name="shelfLife" label="Shelf life" type="number" width="xs" />
```

Choose it from the value's length, not from the space left on the row. Specimen:
`field-width`.

In an `Inline` row (a toolbar's search, a quantity between a minus and a plus button) there is
no column to fill, so a sized field starts at its width and shrinks only when the row runs out of
room, never below 4rem. Without `width` a field in a row takes what its control measures. A row
whose fields all hide their label (`labelHidden`) is not a container for the label rule, so a row
sized by its content, such as a quantity stepper at the end of a card, keeps its width.

### Fields in the sections of a longer form

A form split into named sections (a check-in declaring each guest, a profile with
an address block) lays each section's fields with `FormGrid`, not a `Stack` of
fields or a generic `Grid`:

```tsx
<Section id="check-in-guest-2" title="Second guest" body={
  <FormGrid columns={3} items={[nameField, birthField, genderField, documentField, numberField, nationalityField]} />
} />
```

- `FormGrid` renders `form-fields` around the form grid and measures its own
  width. With `columns={3}` it lays three fields per row once that width is at
  least 52rem on desktop, which a default-size dialog's body reaches; narrower
  containers keep the two-column grid and a phone stacks them. A `default`
  dialog is wide enough: do not enlarge the dialog to get three columns.
- `columns={4}` is for a run of short values (codes, barcodes, prices, weights).
  It takes four columns once the group is at least 64rem wide on desktop, three
  from 52rem, two below that, and one column under 28rem or on a phone. Labels
  stay above their controls and help and errors keep their cell. `columns` 2 and
  3 behave as before.
- The grid owns the 16px row and 24px column gaps (`--faifo-gap-form-row`,
  `--faifo-gap-form-column`); each field keeps its label, help and error. A
  `span="full"` field such as a note keeps one cell's label width, so its label
  lines up with the first column. A field whose label is hidden (a `DropZone`
  names itself inside the zone) has no label track: its zone, help and error
  take the whole row.
- A cell is about a third of the dialog: keep labels, option labels and field
  messages short enough for it. Put an explanation once in the section's
  muted text or the form notice, not as help under every cell.
- Give each repeated section an `id`. `Section` then renders
  `aria-labelledby` from its title, so a screen reader distinguishes the
  second guest's "Full name" from the first's.
- `FormGrid` does not render a `<form>`; the enclosing form owns submission.
  `RecordForm.columns={3}` remains the choice for a single form without
  sections.
- Close such a form with `FormActions`, the record form's own action row
  (divider, end alignment, `ActionGroup`), rather than a `Stack` or `Inline`
  of buttons. Put the primary command first: Enter submits a native form's
  first submit button. A step back in a multi-step form is a submit `Button`
  with `formNoValidate`, so a required field the current step has not filled
  does not stop it; the server still validates whatever is submitted.
- On a page, such a form sits inside a titled `Surface` (one per step of a
  multi-step form), never on the page canvas; the record's place among the
  steps is a `StagePath` in `RecordPage.path`.

### Picture-grid uploads

Use `<DropZone variant="picture-grid" id="gallery" name="photos" label="Gallery" multiple />`
to show an image field as a responsive list of cards with a native picker. The default
`accept` is `image/*`. Pass `span="full"` when the field should take a whole form row.
Pass `pictureLayout="cover"` for a gallery in a narrow column (a record rail, a phone): the first
picture spans the row, the rest are square in three columns, and the add tile spans the row while
there are no pictures. Upload, order and keyboard behaviour are those of the default layout.
Pass `addTile="compact"`, with either layout, to lower the add tile's least height to
`--faifo-control-height-lg` below 48rem.
`FileUpload` and both `DropZone` variants accept `form`, the ID of the form that owns the
native input. Use it to submit the file with a separate form. Omit it to use the enclosing form.

- Supply `items` as a controlled array of `DropZonePictureItem`. `id` must be unique and
  stay stable through upload, retry and replacement. `name` is the visible filename and
  names each action. Use `thumbnailSrc` for the card and `previewSrc` for the full image.
  An available URL can fill either slot. For local files, the host supplies and releases
  any object URLs. An item without an image URL shows the image symbol.
- `onFiles(files)` receives an accepted batch from the picker or drop. The picker clears
  so the same file can be chosen again. Without `onFiles`, the input retains its
  `FileList` for native multipart submission. Accepted batches emit bubbling `input`
  and `change` events in native form mode. Server rendering includes the input,
  thumbnails and status. Mount the view through KetJS for drag handling, validation
  and callback actions.
- `maxItems` counts saved, pending and failed items. A batch that exceeds the remaining
  capacity or fails `accept` validation is rejected together and announced. Omit `multiple`
  to accept at most one file per selection. At capacity the picker remains focusable for
  its limit notice. `required` applies to the native input while `items` is empty. A host
  using `onFiles` validates upload completion and saved state in its own save flow.
- `maxFileSize` sets the largest file in bytes; a larger file fails validation like a wrong type.
- Set `partial` to take the valid files of a batch instead of rejecting it together. The grid
  keeps the valid files in the order chosen and leaves out each file that fails `accept`, is
  larger than `maxFileSize` or does not fit the remaining capacity, for the picker and drops
  alike. `accept` still reaches the native input, so the system file picker keeps its filter.
  `onRejected(rejected)` runs once per batch, before `onFiles`, with `{ file, reason }` for each
  file left out (`reason` is `type`, `size` or `limit`) and an empty array when every file was
  taken, so the host can show and clear a `Notice` that names each file. Each file is checked
  in turn: a file `accept` does not list is `type` and a larger one is `size`, even when no place
  is left; only a valid file that finds no place is `limit`. Without `onRejected` the grid
  announces the `skipped` label. The native input never keeps a file left out: in native form
  mode it holds only the taken files. A full `partial` grid still takes a drop, so it can report
  every dropped file. `tooLarge` and `skipped` are optional labels; a label left out or set to
  `undefined` uses its English default.
- A plain `DropZone` takes the same `partial`, `maxFileSize`, `onRejected` and `onFiles`. A
  selection arrives through its native input. With `partial` the frame takes drops itself, since a
  browser refuses several files dropped on a picker without `multiple` before the input sees them;
  so without `multiple` it keeps the first valid file of a drop and reports the rest. `maxItems`
  counts the files of one selection or drop, and without `onRejected` the `skipped` label shows
  in an `upload-validation` line inside the frame. Without `partial` a plain `DropZone` attaches no
  handlers and leaves every file to the application as before.
  `sortUploadFiles(files, { accept, remaining, multiple, maxFileSize })` is the same
  file-by-file check for a host that handles a `FileUpload` itself.
- Set `readOnly` to show the pictures without the Add tile, native picker or file drops.
  Preview and any item actions supplied by the host remain available. The field label is
  rendered as a span with ID `<id>-label`, which names the group through `aria-labelledby`.
  An editable grid keeps the native label association with its picker.
- `onPreview(item, trigger)` can open a host viewer. The default opens a named image
  dialog and returns focus when it closes. `onReplace(item)` requests the host's replacement
  flow, `onRemove(item)` requests removal, and `onRetry(item)` appears on failed items.
  Activating a focused Retry button moves focus to its card as the action restarts.
  The host publishes new `items` after handling the action. If `onRemove` or `onRetry`
  removes the card asynchronously, return a promise that resolves after the list update
  so focus can move to a neighboring action or the Add picker. `onReorder(ids, item)` draws
  a Move handle beside Preview once there are two items. Dragging the handle (mouse, pen or
  touch) or pressing its arrow, Home and End keys passes every item id in the new order and
  the moved item; Escape or a release away from another picture moves nothing. Return a
  promise that resolves after the new `items` are published so the handle keeps focus and the
  move is announced (`labels.moved`, with `{name}`, `{position}` and `{count}`). Thumbnails
  are never dragged as files, so a picture cannot be dropped back on the Add tile as a copy.
  `disabled` disables the
  whole field. `disabledActions` disables selected actions for one item, for example
  while a request is pending.
- An uploading item uses a `progress` value from `0` to `100` when available. Leave it
  undefined for an indeterminate indicator. Set `status` to `done` for explicit completion,
  or `error` with an optional `error` message. Omit the status for a saved thumbnail
  without a status label. Pass localized `labels` and the host's localized error text.
  Item action labels and `uploading` support the `{name}` placeholder.

The catalogue's **File upload and drop zone** specimen includes editable, empty and disabled
galleries. Its file and retry interactions use local demonstration state.

### Facts and the rail on a record page

A long record page reads its facts in `DescriptionList`s inside `Section`s and keeps
what blocks the record (unpaid balance, missing guarantee, unassigned room) in the
`aside` rail:

```tsx
<RecordPage
  title="Order SO-1042"
  aside={<Surface title="Needs attention" body={blockers} />}
  asideLabel="Needs attention"
  asideWhenStacked="before"
  body={<Section title="Delivery" body={<DescriptionList columns="auto" items={delivery} />} />}
/>
```

- `DescriptionList.columns="auto"` fits as many 12rem columns as the list's own
  width holds, at most four: three beside the rail on a 1440px screen, four on a
  wider one, two on a tablet, one on a phone. The empty tracks of a short list stay,
  so every list of the same width on the page shares its columns. Use it for the
  facts of a page and of a large record modal, whose groups stack at the dialog's
  full width (two fixed columns leave half of that row empty); a small or default
  dialog and a card keep a fixed `columns` count.
- `RecordPage.asideWhenStacked="before"` puts the rail first once the page stacks
  into one column, between the header and the record, in the document as well as
  on screen, so its commands come before the record's in keyboard order. A wide page
  still draws it in the rail column. The default `after` keeps the rail below the
  record; use `before` only for a rail of things to act on, not for reference
  facts.
- `RecordPage.asideWhenStacked="hidden"` keeps the rail beside a wide record and hides it at every
  breakpoint where the page stacks. The caller decides that nothing is left to show there; the
  component does not inspect the rail.
- A stacked rail has the page's width, so the cards of the `Stack` it holds sit side
  by side in as many 16rem columns as fit rather than in one narrow column beside an
  empty row; a phone keeps one column. Nothing to set: give the rail one `Stack` of
  cards (`Surface`s). A rail that is a single card is unchanged.
- A record whose body holds a `FaifoGrid` (a document's lines, such as a sales order's)
  keeps the wide measure instead of narrowing to 40rem beside the rail: the rail
  stacks once the page is narrower than 91.5rem (the 68.75rem measure, the record's
  insets and the rail), so on a 1440px screen with the navigation open every line
  column shows without scrolling. The stacked page keeps the measure and the rail
  follows (or, with `before`, leads) the record in that column. Nothing to set: the
  page reads it from the grid's `faifo-grid-island` host. Size the grid's columns to
  fit that measure (68.75rem less the surface's inset) with its handle.
- `RecordPage.asideBreakpoint="wide"` asks for the same measure without a grid, or
  before the grid has rendered; native record definitions forward it as
  `pageAsideBreakpoint` (a sales order sets it, with `pageAsideWhenStacked="after"`).
- A rail entry that points at the card where it is fixed (a missing fact held per
  variant) links to that card's `Surface.id` as `#id`; every entry of one list is
  then the same compact tertiary `LinkButton`, so the list keeps one edge.

### A wider record page

`RecordPage width="full"` uses the width there is, up to 120rem, with a 22.5rem rail:

- The rail stands beside the record from 61.25rem of page width, measured on the page itself, so a
  navigation sidebar counts. Narrower, it follows the record (or leads it, with
  `asideWhenStacked="before"`).
- Past 120rem the header keeps its commands inside the same measure, so they end where the rail does.
- A page without an `aside` has one column; no rail space is reserved.
- A `FaifoGrid` in the body does not move the breakpoint on a full-width page.

A document whose lines need more room chooses its own breakpoint. `asideBreakpoint="wide-window"`
stacks the rail in a window narrower than 110rem (1760px); `"wide"` stacks it through 91.5rem of
page width.

```tsx
<RecordPage width="full" title="Order SO-1042" body={lines} aside={totals} asideBreakpoint="wide-window" />
```

### Short facts in two columns

A `DescriptionList` narrower than 34rem stacks its facts in one column. `narrowColumns={2}` keeps two
there, and an item marked `long` (an address, a note) takes the whole row at any width:

```tsx
<DescriptionList
  columns="auto"
  narrowColumns={2}
  items={[
    { id: 'code', label: 'Code', value: 'C-1043' },
    { id: 'phone', label: 'Phone', value: '0900 000 000' },
    { id: 'address', label: 'Address', value: address, long: true },
  ]}
/>
```

The 34rem is the width of the nearest container, such as a record page or the application's main
area. A list of one column (`columns={1}`) and a `strip` are unchanged.

### A larger type scale

An application whose readers need larger text turns it on once, on the root element:

```html
<html data-type-scale="large">
```

| Token | Default | Large |
| --- | --- | --- |
| `--faifo-text-2xs` | 11px | 12px |
| `--faifo-text-xs` | 12px | 13px |
| `--faifo-text-sm`, `--faifo-text-base` | 13px | 14px |
| `--faifo-text-md` | 14px | 15px |
| `--faifo-text-lg` | 14px | 16px |

- Control heights and spacing do not change.
- From 768px, fields and their labels follow the scale. Below it an input keeps 16px.
- Dialogs, menus and popovers inherit it, the ones drawn in the top layer included.
- Surface titles use `--faifo-text-md`, those of a grouped record rail included.
- A `data-faifo-design` element can carry the attribute for its own area. A dialog or menu that a host
  renders outside that area does not get it, which is why the root element is the usual place.
- A page sets no sizes of its own.

### A record page that waits for its record

`RecordPage` drops the header rows it has no content for. A page that shows its frame first and fills it
after a read would then move its body down when the status, commands or stage path arrive. `loading`
names the rows the loaded page will have:

```tsx
<RecordPage
  title={order?.code ?? ''}
  loading={order ? null : { label: 'Loading order', slots: ['status', 'actions', 'path'] }}
  status={order && <Badge label={order.state} />}
  actions={order && <OrderActions order={order} />}
  path={order && <StagePath {...order.path} />}
  body={order ? <OrderBody order={order} /> : <Skeleton label="Loading order details" lines={6} />}
/>
```

Each named slot without content yet holds a row as tall as one line of what fills it, and an empty
`title` holds the title's line while `label` names the page for assistive technology. Content the page
already has is shown at once. The page is `aria-busy` meanwhile. Rows that wrap (a long title, many
commands on a phone) are taller than the row held for them.

Two options cover what the page cannot know yet. Pass them on the loaded page as well, so the room stays:

- `actionSize` (`default` or `large`, the sizes of a `Button`) keeps room for one row of commands, whether or
  not the record has any. On a narrow page, where commands take a row of their own, a record without commands
  keeps that row empty. Leave the option out when the page knows from the start that there are none. Name
  `actions` in `slots` too when commands are sure to come, to show a bar in the room.
- `titleLines={2}` keeps two lines for the title where the page is narrow, so a name of one line has the same
  room as one that wraps. A name of three lines still grows.

```tsx
<RecordPage
  title={task?.name ?? 'Work order'}
  titleLines={2}
  actionSize="large"
  loading={task ? null : { label: 'Loading work order', slots: ['status'] }}
  status={task && <Badge label={task.state} />}
  actions={task?.commands}
  body={task ? <TaskBody task={task} /> : <Skeleton label="Loading work order details" lines={6} />}
/>
```

`FormPage` takes the same options. To show no bars for a quick answer, set
[`--faifo-skeleton-delay`](https://design.faifo.app/components/loading-indicators/#hold-the-bars-back-for-a-moment).

### Relation pickers

When used inside `Field`, pass its ID as `config.triggerId`, its validation state as `invalid` and help/error IDs as `describedBy`. These apply to the visible keyboard trigger, so the label and refused-submit focus target remain accessible.

`manager.listInputFields` binds required RPC input names to native field names in the same form (for example `{ warehouseId: 'warehouse' }`). The picker stays disabled until all parents are set. A parent change aborts outstanding reads, clears the dependent selection and results, and preserves unrelated form fields. Inputs are read again for each query; server authorization and validation remain mandatory. No callbacks are serialized.

`RelationSelect` (`createRelationSelectView`/`relationSelect`) is a live client
island, unlike the rest of the package's progressively enhanced controls: it owns
its own state and calls `/_ket/fn/<name>` itself through `RelationSelectConfig.manager`
(`listFunction`, optional `saveFunction`/`removeFunction`). A consuming app mounts
it through its own island runtime (`defineIsland` in `@faifoapp/ketjs-view`) and
supplies a JSON-serializable config; nothing about it depends on server-rendered
markup, so it may be cold-mounted anywhere the host places a matching island
element — including inside a view that is itself already client-rendered, such as
a modal a JavaScript runtime opened — not only hydrated from the page's initial HTML.

For a large catalogue, set `manager.searchInDropdown: true` to search the server
while typing in the inline dropdown (180ms debounce). Results use the manager's
label and description fields, with loading, error/retry and empty states. New
queries abort the previous read and late responses are ignored. Selected values
remain available to the native form. Omit this option for a local picker; the
manager's **More** dialog remains available in both modes.

Every read sends the typed query and a row limit beside the manager's `listInput`
and bound fields, as `search` and `limit` unless `searchParam`/`limitParam` rename
them. The list function declares both as optional inputs: KetJS refuses an input a
function does not declare (`E_INVALID_INPUT`), which leaves the picker on its error
state. Match without accents or case where the database collation does not fold
Vietnamese letters (`company.listBranches` is one such function).

A record a manager picker creates in its **More** dialog, renames there, or picks from
server results joins its options for the rest of the page, keyed by `listFunction`. A
record form re-mounts its islands from props written before that record existed; the
picker still shows the choice's label, its native select still holds the value it
posts, and every picker of that list offers the new record, without a reload.

After a single selection, focus returns to the visible trigger. If native form
reconciliation replaces its island during the change event, resolve the replacement
trigger only within the same connected field. Never take focus from another field
or from a newly navigated page.

A picker seeded with `options` and no `manager` is a local autocomplete: its
dropdown lists every match of the typed text (label and description, ignoring case
and accents, so `bong` finds "Bông"), not the first seven, and it shows no **More** footer, because without a manager there is
nothing to browse. Opening the trigger moves focus to the search field, so typing
filters straight away. A record form mounts every relation field (customer,
salesperson, warehouse, SKU) as this picker island rather than a plain `<select>`,
including the add row of an inline line editor.

A disabled picker (`config.disabled` or `callbacks.disabled`) disables its trigger
and draws it as a disabled field control does: the same stroke, fill, ink and
`not-allowed` cursor. A value locked by the record's state (a recorded asset's
source document, say) must not look like an open choice beside a disabled select.

Its option rows (`relation-option`, `relation-dialog-row`) show the current
selection as a trailing mark on the label's own line, never on a line of its own
below a description. The dialog's "more" action is a full-width row like the
options above it, not a chip-sized button; a consumer overriding the footer should
widen it to match, not narrow it to its label's content.

The picker itself fills its field column; only its dialogs are narrow. Browsing,
editing and quick create all open a `small` sheet (34rem). The browse list keeps one
height while it is searched (`--faifo-modal-fixed-height`, 36rem at most), with the
search and **Create** in a band that stays put above the scrolling rows; the form is
as tall as its fields and keeps **Cancel** and **Save** in the sheet footer. A row
is the record, its **Select** action and, when the manager can save or remove, one
"more" button that holds **Edit** and **Remove**: a row never grows a button per
command. **Remove** asks on the row itself (**Cancel** beside the confirming button)
instead of acting at once, and a refused save or removal is reported in a notice
with the server's reason, while a failed load offers **Retry**. Escape steps back one
layer at a time: the row menu, then a pending removal, then the dialog.

A manager whose save function only creates (the server refuses a rename) sets
`editable: false`. Its rows then offer no **Edit**, while **Create** in the dialog,
the typed-name create command and **Select** stay; with no `removeFunction` either,
a row shows no "more" button. Leaving `editable` out keeps **Edit** for every
manager with a `saveFunction`, as before.

#### Single picker search and create

The search in a single picker's dropdown drives the list from the keyboard. Arrow
Up and Down move the active option (`aria-activedescendant`, drawn as `data-active`),
Enter takes it and never submits the form around the picker, and Escape closes the
dropdown and returns focus to the trigger. A choice made in the dropdown or the
dialog also hands focus back to the trigger.

With a `manager` that has `saveFunction` and `fields`, a typed name adds
`labels.createNamed` (`{query}` is what was typed) to the footer, after the
matches; the arrows reach it last, and Enter takes it at once when nothing
matches. A name that already is a match's label (ignoring case, accents and
surrounding spaces) offers no create command, so the arrows cannot reach a
duplicate; every loaded match counts, not only the seven the dropdown shows. With
`searchInDropdown`, the command waits until the server search has answered for the
typed text: while it is pending, or after it failed, Enter creates nothing. Arrow
and Enter presses that confirm an input method composition (`isComposing`) are
left to the input method. It opens the same small create dialog as the tags presentation, its label
field filled with the typed name, and the record the save function returns becomes
the choice. A picker without a save function, or one whose host creates through
`callbacks.onCreate`, keeps its footer as it was. A `multiple` picker in the default
list presentation keeps its dropdown unchanged: no create command and no arrow or
Enter handling in its search.

#### Tags presentation

A multiple picker set to `presentation: 'tags'` is a combobox. Its chips sit
inside the control box before a text input (`relation-input`, `role="combobox"`,
the Field's ID via `triggerId`) that searches as it is typed. Chosen records leave
the list. The control box draws the field stroke, focus ring, invalid and disabled
states; the input draws none of its own. Arrow keys move the active option
(`aria-activedescendant`), Enter picks it and never submits the form, Backspace in
an empty input takes the last chip off, the trailing clear button takes them all,
and Escape closes the list. A choice closes the list and keeps focus in the input,
including when the host answers the change by mounting the picker anew. The
native select still posts the choices joined by a comma.

With a `manager` that has `saveFunction` and `fields`, the footer offers
`labels.createNamed` (`{query}` is what was typed) and Enter with no match does the
same: the manager dialog opens small, on the editor alone, its label field filled
with the typed name, its actions in the dialog footer (`labels.createTitle` names
it). Without a manager, `callbacks.onCreate` receives the name. The editor's fields
are the design system's own `Field`. A save function that answers with the record
it made (`{ [idField]: ... }`) gives the picker that id; otherwise the client id
stands. A record created in the dialog bubbles `faifo:relation-created`
(`detail: { name, option }`) from the picker before the choice reaches the form,
so a host can read its own data again: the KetSuite record runtime re-reads the
record quietly, keeping drafts, tab and view state. Created and learned records
are keyed by `listFunction` and `listInput`, so the values of one attribute never
join another's picker.

Inside a `Field` with an `action` (a remove button, say), a tag picker takes the
row's full width instead of the compact width a short entry keeps.

Its inline dropdown is not a `<details>`, so the shared outside-click delegator
does not own it. With native Popover support the island places its inline menu
in the browser top layer, preserving its DOM parent, native form and theme while
escaping Surface or modal clipping. The component owns a 4px anchor gap and 8px
viewport inset (`--faifo-space-1`/`--faifo-space-2`), start alignment including RTL,
above/below placement and bounded scrolling. Resize, ancestor scroll and visual
viewport changes reposition it; disposal removes listeners and closes the popup.
Without Popover support it retains its existing inline dropdown. Config, labels,
callbacks and form values are unchanged. Escape returns focus to the trigger;
moving focus outside or clicking outside closes the menu.
The shared outside-click delegator
(above) does not see it; the component closes it on an outside click itself,
same contract, different mechanism. Choosing a value also fires a real `change`
on the hidden native select (bubbling, a microtask after the choice settles) so
a host page's own `change`-driven wiring keeps working — a second field whose
options depend on this one's choice can key off it exactly as it would a plain
`<select>`. Rendering the picker itself through `each`, keyed on whatever the
dependency is, is what a host needs to swap it for a fresh instance when that
key changes: the component holds no `update()`, so a config change alone (a new
`manager.listInput`, a new options list) never reaches an already-mounted one.

The app structure is demonstrated with `AppNavigation` and four practical layouts inside `AppShell`:
collection (`ListPage`), record (`RecordPage`), flow workspace (`WorkspacePage`
with `layout="flow"`), and canvas workspace (`WorkspacePage` with
`layout="canvas"`). Compatibility adapters remain available for migrated
screens, but new catalogue examples should show one of those practical surfaces
inside the shell.

`AppNavigation` is the canonical dashboard menu. Supply one grouped item model and
place it in `AppShell.sidebar`; it is a persistent sidebar at 768px and above and a
mobile drawer below that breakpoint. The markup remains usable without JavaScript.
Items may contain recursive `children`; a parent expands its submenu directly below
the parent row, and an active descendant opens the complete path on first render.
Only leaf links expose the active state. By default, top-level branches form one
accordion and its open branch stays open until another branch is chosen. A group with
`exclusive: false` has independently collapsible branches, including keyboard activation.
Use `expanded` when a branch should start open without an active descendant.
An external `NavigationToggle.controls` must name the rendered drawer ID, which is
the navigation ID followed by `-drawer`; the shared runtime owns Escape and focus return.
Sizing, text roles and responsive rules live in the
[Faifo Design navigation contract](../../skills/faifo-design/references/visual-contract.md#application-navigation).
Labels and descriptions wrap; rows grow for long translations. Optional leading
content and counts reserve space only when supplied. Consumers do not override
navigation geometry or icon size.
KetSuite's `sidebarMain` and `sidebarNavigationContent` accept `counts`, a map of
authorized personal open-work totals keyed by menu node ID. Only positive safe integers
render through `NavigationItemData.count`; zero, missing and invalid values hide the badge.
Compute totals within the viewer's company and permissions before passing them to the shell.
List filters do not change these personal totals. Assignment and completion refresh the totals.
For branches with a leading icon, the 1px child guide is centred on the icon slot;
its offset is included in the child inset so parent and child labels stay aligned.
A reference-style menu, where branches are sections of one document rather than app
areas, sets `caret: true` on its `NavigationGroupData`: each branch without its own
`leading` content shows a chevron in the leading column (`data-caret="true"`), which
turns to point at the children while the branch is open. Give the group's leaf items a
`leading` icon so their labels align with the caret branches.
The optional interaction adapter adds mobile dialog semantics, Escape/backdrop/link
closing, focus trapping and restoration, background inertness, and scroll locking.

```tsx
// File: src/ui/workspace.tsx
<AppShell
  sidebar={
    <AppNavigation
      id="main-navigation"
      label="Main navigation"
      identity="KétSuite"
      context="Operations workspace"
      groups={[
        {
          id: 'sales',
          label: 'Sales',
          items: [
            { id: 'orders', label: 'Orders', href: '/orders', active: true, count: 7 },
            { id: 'customers', label: 'Customers', href: '/customers' },
            {
              id: 'reports',
              label: 'Reports',
              children: [
                { id: 'sales-report', label: 'Sales report', href: '/reports/sales' },
                { id: 'stock-report', label: 'Inventory report', href: '/reports/inventory' },
              ],
            },
          ],
        },
      ]}
    />
  }
  main={<ListPage title="Orders" body={orders} />}
/>
```

The catalogue is isolated behind `faifo-design/catalogue`, so the
production entry point does not load its specimen data or catalogue chrome.
Its registry connects every public component to an owner, maturity, supported
states and a rendered specimen. Component implementation and selector-bearing CSS
live below per-component-family directories; consumers still import only from the
package root.

The documentation site in `packages/docs` renders every specimen with its source and an API
reference generated from this package (`npm run docs:dev` at the repository root). A host can
also serve the package's own pages from `faifo-design/catalogue`: `CataloguePage` for the
specimens and `InventoryPage` for the governance registry, which lists public exports with
ownership, maturity, evidence posture and promotion decisions. Its filters are URL-owned and
work without client JavaScript.

The registry reads `src/catalogue/inventory.generated.{ts,json}`, which `npm run build` and
`npm run check` derive from source. They are ignored by Git, so branches never conflict on them. Check
that every export has a policy entry, and the governance contract, with:

```bash
# Run from: repository root
npm run design:inventory:check
npm run design:governance:check
```


Pass `applications` to render an `AppSwitcher` before the primary sidebar.
Single-application hosts can omit `applications`. The `topbar` slot then spans the
shell, with the primary sidebar and main below it. In viewport mode the desktop
sidebar sticks below the header and uses the remaining viewport height. A standalone
shell with only `location` uses it as the full-width header. With both slots, `location`
renders inside main. `rightRail` reserves an 18rem column when the main region has at
least 58rem of inline space. Below 58rem, the Faifo runtime enables a toggle that opens the
panel over the work surface. Escape closes it and returns focus to the toggle. Without
the runtime the panel stacks below the work surface. Localize the panel and toggle with
`rightRailLabels` and pass a document-unique `rightRailId` for an explicit association on
the server. The runtime assigns an ID if omitted. On mobile, the default `AppNavigation` trigger sits
between the header and main. For an external trigger, connect `NavigationToggle`
to the drawer ID and set `externalTrigger` on `AppNavigation`.
The drawer uses its full width for navigation, and the sidebar's desktop Collapse
control is hidden because the app switcher normally supplies its reopen control.
See the catalogue's Single-app shell specimen.

Pass `sidebar={false}` when the workspace owns its navigation or needs the entire main column.
The shell renders no sidebar element or desktop sidebar track, with or without `applications`.
The host's `topbar`, `location` and `rightRail` keep their regular placement. With `applications`,
the shell provides a native mobile app disclosure outside main, independent of `AppNavigation`
in a sidebar. In viewport mode, its launcher stays at the top as the document scrolls. The shared
runtime moves the same server-rendered app links into the drawer and owns focus, Escape and
background inertness. Without JavaScript, the launcher opens and closes a non-modal list of the
same native links. Use `mobileApplications: { id?, openLabel?, closeLabel? }`
for a document-unique drawer ID and localized controls. See the Shell without a sidebar specimen.

With an app switcher, hosts provide the translated navigation
label, optional screen-help label, optional `settings: { id, label, items }` or `settings: { id, label, href, current? }` (see Settings directory), active app ID, and `{ id, label, icon, href?, sameTab?, unavailableLabel? }` items. Omit a destination for a coming-soon or unavailable app: the icon stays focusable for its name/status, with `aria-disabled` and no link action. The public
component owns the 48px graphite rail, 18px Porto Faifo icons, hover/focus names, active
indicator and native same-tab links. Set `sameTab: true` if the destination needs to load a new
document to replace the shell. The flag adds `data-ket-reload` to opt out of fragment navigation.
The `newTabLabel` prop is deprecated. Desktop
items are 36px; mobile items have a 44px touch target. On mobile the rail is hidden
until the application menu opens; the shared runtime moves the same SSR node into
the drawer, keeping it within the dialog's Tab loop, and restores it for desktop
or cleanup. No rail markup belongs in navigation fragments.

Suite apps pass `applications.brand` for the symbol at the top of the rail and
`applications.navigation: { controls, label, tools }` for its sidebar opener.
`AppBrand.variant="mark"` crops the symbol from the start of a three-to-one lockup;
it does not widen the rail. The graphite rail uses the dark brand asset in either theme.
`AppNavigation.tools` supplies translated search label/placeholder, empty state and
collapse label. Its 44px header names the current app (Sales/Kinh doanh, Website),
has no divider, and stays outside the scrolling menu. Search opens on click, filters
the existing permitted menu including ancestor labels, ignores accents/case, opens
matching branches and restores their prior state when cleared. Escape closes search
before a mobile drawer. Global search remains a separate record/menu launcher.
Desktop collapse hides only the main sidebar and gives its width back to content;
the rail retains a focusable opener. Its state and search draft survive fragment
navigation. Mobile keeps the normal modal drawer and 44px controls; collapse is hidden.
The disposable shared runtime owns filtering, mutation observation, inert and focus;
consumers supply data/labels instead of rebuilding controls or CSS.
The footer renders a question-mark button only when `helpLabel` is supplied. Activating
it emits the bubbling, cancelable `faifo:screen-help-request` event with
`detail.trigger`. This is a screen-owned guide hook only; the shell does not yet
supply guide content. A screen can render one `HelpDrawer` inside its changing content slot;
the shared runtime resolves the current drawer when opened, including after navigation or record updates replace that slot.
the shared runtime connects the persistent shell button to that guide. Below it, the settings gear uses
the shared `Menu` with `placement="right"`, aligned to the trigger bottom and
clamped inside the viewport/drawer. It opens on click/touch or keyboard, never
on hover. Escape dismisses the menu before the mobile navigation drawer; outside
click and selection dismiss it too. Hosts supply translated settings entries.

KetSuite's production `suiteApplications` projects the deployment's permission-filtered menu into Kinh doanh/Sales and Website destinations, plus disabled Accounting, Flow and Chat entries. Phone takes its destination from a `phone` menu root when a module supplies one (otherwise it stays coming soon) and opens with `sameTab`: its screens live in this same shell. A screen of such an app asks `adminPage`/`frameOf` for `app: 'phone'`, which sets `Frame.app`; the shell then lights that rail item, names the sidebar after it and fills the sidebar with that menu root alone, while the Sales menu (`suiteMainMenu`) leaves the root out. Backend frames and Website Studio share the same registry. Accounting and the duplicate Website destination leave the main menu; Website stays in the rail. Administration moves to the rail's click-only settings menu, retaining permitted links. Help is omitted until screen guides are ready. The browser-safe adapter is also exported from `@ketvietlab/ketsuite/ui/application-switcher`.

The catalogue's `placeholderApplications` supplies Sales, Stay, Website, Flow and
Accounting examples; hash destinations are placeholders, not a deployment URL
policy. Backend hosts can replace them through `Frame.applications`. `/demo2`
uses `?app=` destinations with a document reload to show the selected app's shell.

Commerce Atlas uses the backend frame-slot contract. Its `AppShell.location`
contains `AppTopbar` inside `backend.global-topbar`, so record/source navigation
refreshes the current collection search action and identity along with content.
Keep the shell and sidebar owners in place; do not patch the topbar's private
links from the product runtime. This differs from `/demo2`'s content-only slots
and client-owned navigation state below.

`/demo2` keeps the same workflow with 18 application modules and the current
KetSuite shell: a symbol `AppBrand` on the graphite rail, current-app navigation header, organisation context and
global search/theme/account tools in `AppShell.location`, and no page breadcrumbs.
Global search finds navigation destinations and sample orders; its native GET
fallback preserves the selected appearance. Sidebar links, filters and nested
selection remain URL-owned. `/demo` retains its original composition.
The first request server-renders the complete shell. KetJS navigation requests use
`navigablePage` and return only `demo.content`, `demo.overlay` and a hidden
`demo.navigation-state` slot; the topbar and sidebar are never fragment targets.
The client updates active navigation attributes and opens the active branch in
place, with disposable page interactions and relation-island hydration after each
swap. Native links and GET forms remain the fallback when JavaScript is unavailable.


The demo supports grouped and flat presentations. Visual hierarchy, spacing and
surface rules are defined only by the skill; API behavior is documented below.

The public entry exports actions, status and feedback objects, fields, navigation,
`Tab`, `Tabs`, `TabPanel` and `TabbedView`, progress, layout primitives, the responsive application navigation, the
three-region app shell, page/record layouts,
`ListChrome` with `BulkActions` and `PagerBar`, the canonical list and record page
compositions, data tables, forms, and modal sheets. Use `ListPage` for operational
collections: applications provide translated identity, URL-driven controls and
result content while the pattern keeps header, controls, status, body and footer in
one stable order. `DataTable` covers the common collection contract: responsive
stacking, row selection, sorting, grouping, visible columns and row links. Do not
place record action buttons inside table rows; link the row to the record instead.
A document's own lines (the lines of an order inside its record) are no exception:
they are edited in a `FaifoGrid` (see **Editable grids: FaifoGrid**), never through form
controls in table cells, an add form in the table's last row or a dialog per line.
Where those lines are only read, such as on a page beside the record, the table stays
read-only and links to the record that holds the grid. Give short
values a `kind` (`number`, `currency`, `identifier`, ...) so a tight table never
breaks an amount or a unit between its characters.
A table needs exactly one name: `title` frames it in a titled Surface, `caption`
shows a caption above the rows, and `label` names it for assistive technology only,
for a table whose Section or Surface heading already says what it is. Do not repeat
that heading as a caption.
A titled table may add `description`, one line under the title that its Surface
renders (for example how the rows relate); the table itself stays unframed. Without
`title` the description is not shown.
Use `RecordPage` for durable subjects, and the compatibility `FormPage` only for
existing create/edit screens that have not migrated. Form fields support native
controls, custom controls, checkbox/radio groups and nested field groups. Route-owned
`ModalSheet` instances carry close/backdrop metadata and become fullscreen at the
mobile breakpoint. `ConfirmDialog` keeps a centred card with a 16px phone gutter and
a scrollable body when needed. When one opens, the runtime focuses its first `aria-invalid="true"`
control (a step returned from a rejected submit), else its first control, else the dialog.
`RecordPage` moves its commands below the record's identity when the page itself is narrower
than 48rem, measured on the page container so a sidebar beside it counts: title, status, meta
and path read as one block, then the commands follow 12px away (header gap plus the commands'
own separation). The shared page band (`WorkspacePage` and its `DashboardPage`/`BoardPage` forms, `ListPage`
and the shell page header) does the same on a phone (below 42rem): its heading unwraps so the meta row joins the title
block, the band owns a 4px identity gap and the commands come last with 8px of their own, as on
`ListPage`; the compatibility `FormPage` follows the RecordPage order on a phone. A status or
description therefore never reads as a caption of the buttons. Phone rules use
`max-width: 47.9375rem` (or `width < 48rem`); `max-width: 48rem` also matches the 768px
desktop layout and is not used. The catalogue includes common component states; the page preview
also covers loading, empty, error, validation and read-only states in English and Vietnamese.

`FaifoTableColumn.wrap` opts a descriptive column into wrapping within the shared
text-width token; rows grow with content. It works in server and island tables.
Identifiers and numeric columns keep the default single-line behavior.
With `layout: 'fixed'` a single-line cell that runs out of room ends in an ellipsis rather
than painting over the next column; the full text stays in the DOM. A cell that stacks lines
in a `Stack` (a name over its detail) ends each line in its own ellipsis. A link or button placed
directly in the cell is bounded and truncated itself and draws its focus ring inset, so the
clip never hides focus. Cells holding a `Menu` or popover stay unclipped, the row link's
overlay belongs to the row, and stacked rows wrap instead. Give long subjects `wrap: true`.

An outline (the indicators of a financial statement or a tax return) stays one `FaifoTable` with
the same columns on every row. The server form's `rowLevel(row)` gives a row's depth: the row
gets `data-level` and `--kt-row-level`, and its subject cell (the first cell, or the one after
the selection cell) indents one `--faifo-space-4` step per level, capped at 4. `rowEmphasis(row)`
returns `'group'` for a row heading the rows below it or `'total'` for a row adding them up:
both read semibold and a total gets a `--faifo-border-strong` rule above it; any other value is
dropped. A level of 0 or null and no emphasis render the row as before. Stacked rows on a phone
drop the indent and the rule and keep the weight. Product code does not indent with spaces or
padding of its own; see `test/design-system-faifo-table-outline.test.tsx`.

`rowHref` provides one keyboard link per row, including the full row pointer target.
The link wraps the first column's cell and takes its text as its name, so the first column
names the row's subject (a title, a person), never a sequence number or a due date.
A row checkbox is named "{selectRow}: {row}". An island table takes the row from the first
column's plain value; a server table renders its cells, so it passes `rowName(row)` (the
same subject the first column shows). Without either, the checkbox falls back to the row id.
`currentRow` names the row the reader came back to from its record page: the row gets
`data-current="true"` and its link `aria-current="true"`, drawn as a 2px accent bar on the
row's start edge (its first cell; the whole stacked row on a phone), so it reads apart from
selection and hover and keeps the row's fill.
A stacked row (`responsive: 'stack'`, below 48rem) leaves `priority: 'tertiary'` columns to
its record, so a phone row stays a short summary; the cell carrying the row link is always
kept. A stacked cell holding a field or a `Progress` bar gives it the whole row under the
column label: neither has a width of its own, so beside the label it shrank to its padding
or to the percent next to it. Header and cell alignment use `start`/`end`, so `align: 'end'` numbers and the
current-row bar follow `dir="rtl"`; component stylesheets never set `text-align: left|right`.
A stacked row has no header row, and its title cell shows no column name. A `Field` in
that cell whose label is hidden because the column header names it (`labelHidden`, as in
a document's entry row) shows its own label above the control there, in the muted small
type of the other cells' names. A column of the row's own commands takes `kind: 'actions'`:
stacked, it shows them at the row's end without the column name.
Linked cells are display-only. Associate `selection.form` and `bulk.form` with the
same native form to submit selected IDs and the bulk command. Selection syncing
and select-all remain application runtime responsibilities.

At every width and in every container a form puts each label above its control,
with help and errors below the control on the label's start edge (owner 26/11/2026;
the label-beside layout from tablet width up, #1040, is gone). A label reads 1px
smaller than the input it names on desktop (`--faifo-label-font-size`: 12px beside a 13px
input); below tablet width, where the input grows to 16px, the label stays 13px. Fields in a two-column
`Grid` or a default `FormGrid` get half of the row each; only a grid narrower than 28rem
gives each field a whole row, and below tablet width `FormGrid` is one column.
`FormGrid` `columns={3}` keeps its own breakpoints. A lone checkbox keeps its label
beside the box and a `Switch` keeps its label beside it from tablet width up. A field
with `labelHidden`, a field `action` (entry and command on one row below the label)
and `width` are unchanged. Native inputs support `readOnly`,
`min` and `max`; choices can be disabled individually, and invalid nested groups
open automatically. Give repeated search/sort controls unique IDs. Loading links
are disabled, and empty query rows do not occupy space.

A number a person types in their own language takes `locale` on `NumberField` or
`MoneyField`. The browser's number input reads "." as a decimal point whatever the language
and shows no grouping, so "28.600" typed by a Vietnamese reader became 28.6. With
`locale="vi"` the field is a text input with `inputmode="decimal"` and
`data-number-locale="vi"`; it shows `value` grouped as the language writes it
("1.800.000", "1.234,5"), regroups when the reader leaves it, and
`attachDesignSystemInteractions` puts the plain decimal ("28600") in the form data
when the form is read, including `new FormData(form)` in a client runtime.
`parseLocaleNumber(text, locale)` returns that plain decimal, `""` for empty text or `null`
for text that is not a number: grouping marks count only in groups of three, and a single
mark that cannot be grouping ("12.5" in Vietnamese) is read as the other habit's decimal
point. `formatLocaleNumber` writes a plain decimal for a language and shows anything else
as typed; `numberControlValue(control)` reads a control as its plain decimal. A server that
also accepts a submit without JavaScript parses the field with `parseLocaleNumber`.
Without `locale` both fields keep the native number input.

### Number fields that take the locale of their form or page

A form in one language names it once. `RecordForm numberLocale="vi"` gives the locale to every
number and decimal field that names none. A `NumberField` or `MoneyField` elsewhere in a form takes
`locale="inherit"`:

```tsx
<form method="post" action="/orders" data-number-locale="vi">
  <MoneyField id="price" name="price" label="Price" value="1800000" currency="₫" locale="inherit" />
</form>
```

The runtime reads `data-number-locale` on the control's form, then the nearest `lang`, which on most
pages is the one on `<html>`. The server renders the plain decimal ("1800000"), so a form sent before
scripts run posts the same data; the runtime then shows "1.800.000", also in a field added later or
after a form reset. A page script writes such a field as a plain decimal without an `input` event, since
the text of an `input` event is read as the reader's own typing. `numberControlValue(control)` reads
both.

`auditMoneyFields(html)` from `faifo-design/contract` reports the money fields of rendered HTML that have
no locale, and on a whole page those that inherit one nobody names. `faifo-design-layout-audit` runs it
over `.html` files.

Route-modal and mobile-navigation focus trapping, background inertness, Escape,
focus restoration, scroll locking, and anchored positioning are provided by the
optional `attachDesignSystemInteractions` adapter. Route state, unsaved-change
decisions and submit outcomes remain application
responsibilities. Menu, popover, tooltip, dialog, toast, spinner and skeleton renderers
retain native links/forms and useful no-script behavior. See the backend development
guide for the full composition and integration contract.

A toast also reports work that runs in the background (an import) while it runs:
`Toast.progress: { value, label }` draws a small `Progress` across the toast, below its
copy and actions. The bar and its label (`180 of 450 rows`) sit in `aria-live="off"`, so
polling updates are not read out; put what a reader must hear in `title` and `message`
(started, finished, failed) and keep counters out of them. One `ToastRegion` per page owns
the bottom corner; the application polls and keeps the region mounted while empty so the
first toast is announced. While a modal dialog is open the runtime makes the page under it
`inert`, and a region inside that inert page drops under the dialog layer: a lasting toast
never covers the dialog's actions, and it returns to the top when the dialog closes.
One action (View) sits beside the copy; two or more (View, Dismiss) take their own row
under it, so the title and message keep the toast's width.
Specimen: `feedback-runtime`.

The shared adapter handles keyboard navigation only inside its attached root and
respects keys already handled by an inner layer. Disposing an ordinary island
does not move focus or release another overlay's inert lock. Modal Tab loops include
native menu summaries and skip negative tab stops, disabled controls, inert/hidden
content and the body of closed disclosures, even when the browser retains their
layout rectangles.

Typed form exports cover scalar and selection fields, controlled combobox/tag pickers,
civil date and local-time values, native file inputs, and a generic relation renderer.
Applications retain validation, query, permission, timezone, upload, and persistence
ownership; renderers preserve submitted text and expose native fallbacks.
`Combobox` names its toggle with `openLabel`/`closeLabel` and its list's loading and empty
states with `loadingLabel`/`noResultsLabel`; the defaults are English, so a page in another
language passes all four.
A server-rendered host that must react to a pick in place (for example a LiveView bridge)
may render the options as `<button data-ui="combobox-option">` instead of links; the stylesheet
gives those buttons the link option layout, so the host adds no CSS of its own.

Data-operation exports compose URL-owned search/filter/sort/view state, one-link
resource rows, bounded grids, hierarchy, and inline native forms. The package renders
state and carries version tokens; application adapters own persistence, conflicts,
permissions, cross-page selection, and dataset queries.

Record composition exports cover facts, people, formatted values, one identity summary,
one neutral rail, activity/audit, attachments, and media. Applications pass authorized,
redacted results and retain storage and mutation ownership. Catalogue recipes vary slots
within `ListPage`, `RecordPage`, and `WorkspacePage`; they do not add a fourth page pattern.
`RecordRail` owns the separation of its sections: one `--faifo-layout-gap` and a divider
between them, as a divided `Stack`. Pass sections to it rather than wrapping them in a
`Stack` or adding margins.

`StagePath` shows where one record stands in its process, like Salesforce's Path or
an ERP's status bar: each step is `complete`, `current` or `upcoming`, and a closing step
that is current takes the outcome's `tone` (`positive` won, `danger` lost). It carries no
counts or percentages; `Pipeline` is for how many records sit in each stage. The current
step has `aria-current="step"`, a passed step reads `completeLabel` after its name as
well as showing a check, and the step's `href` (for example, a move dialog) is a link on
every step except the current one. Names wrap rather than truncate; once the path is
narrower than 48rem, every step but the current one folds to its check or number. Pass it
as `RecordPage` `path`: the header's last row, so the header owns its spacing. `controller`
stays for a working editor below the header.

Before release, run `npm run design:release:check` from the repository root. It
requires zero planned components, a specimen and test evidence for every registered
component, and a changelog entry for the version. Publishing remains the owner's
decision, from `main`.

Button/input dimensions are pinned to Polaris React 13.9.5: default buttons map to large (32px desktop / 36px mobile), matching inputs. Compact is 28/32px. Density does not resize controls. See [the dimension matrix](../../skills/faifo-design/references/visual-contract.md) and run `npm run test:design-system:browser` to enforce measured geometry.

## Expanded SearchFilter

`SearchFilterConfig.presentation?: 'compact' | 'expanded'` is an additive presentation contract. Omit it to preserve the existing compact desktop popups and combined mobile sheet. With `presentation: 'expanded'`, labelled preset values remain visible in a second toolbar row. Search, grouping and saved searches lead the first row; the custom-rule editor mounts only when its add-condition control is opened. Grouping and saved searches have independently anchored disclosures at every viewport. Only custom rules and field searches render chips; preset/group/favorite state stays in its own control. `SearchFilterLabels.allValues?` and `noGrouping?` translate unselected values; `customFilterToggle?` optionally names the editor launcher separately from the existing add action. The grouping trigger shows the applied fields in order. `SearchFilterOption.groupLabel?` names an expanded preset group; existing IDs, OR-within-group semantics, facets, managers and navigation callbacks are unchanged. Clearing filters still preserves grouping.

An expanded filter section's panel is as wide as its longest value, at least its trigger and 12rem and at most 26rem, so a one-value section does not open a wide empty popup. Grouping and saved-search panels keep the 26rem their forms need.

`SearchFilterConfig.applyOnInput?: boolean` makes the typed text apply after a 250 ms pause, and at once on Enter, through the same `apply` payload (`query`). The text stays in the field, no generic query chip or suggestion list is created, and a pending pause apply is cancelled by Enter or disposal. Presets and grouping already apply as they are chosen, so a collection using this option has no separate apply step. Omitting it keeps the suggestion-then-chip behaviour.

`RecordFormProps.applyOnInput?: boolean` gives a GET filter form the same behaviour outside SearchFilter. The form carries `data-apply="input"`; the runtime (`attachDesignSystemInteractions`) submits it with `requestSubmit()` when a select, checkbox or radio changes, and 400 ms after the last keystroke in a text, search or number field. The blur `change` of a typed field is not a second submit, and an Enter submit cancels the pending pause. The visible submit button is replaced by a hidden default button, so Enter applies without JavaScript too; `form-actions` renders only when `cancelHref` is set. The typed field keeps focus across the submit, caret at the end: after a reload the runtime restores it from a `sessionStorage` entry (kept for 10 s, read once); when an island redraws the form in place, focus moves to the redrawn field with the same id, unless the reader has already left the field.

A POST `RecordForm` may opt in too when it holds one on/off choice that saves by itself, such as a setting card's switch: give the field `type: 'switch'` (the control `Switch` draws, `role="switch"`, posting `value`, default `1`, only while on) and put what identifies the setting in `hidden`. Changing the switch submits the form at once; the route answers with a redirect back to the page. Keep anything else the reader must fill in out of that form, in a dialog with its own save.

`FilterBar({ action })` is the same kind of form for a few choices that read as one phrase in a page's `controls`, such as a report's period, measure and grouping (`Select` with `labelHidden`, so the options name themselves: "Year 2026", "By month"). With `action` the bar renders `<form data-ui="filter-bar" method="get" data-apply="input">`, carries `hidden` query values such as the company scope, and ends with a hidden default button named by `submitLabel`; the runtime applies a changed choice at once. Use it instead of stacked `Tabs` rows when a report has more than one choice. Without `action` the bar is a `<section>` that only groups controls.

The `search-filter-expanded` catalogue specimen exercises the opt-in layout. Consumers should select the presentation through this public configuration rather than restyling private descendants. Density (`size`) remains independent of presentation.

A collection with an existing data controller may compose `createSearchFilterView(props, { apply(input, signal) })`. This optional integration receives the same query, facet, filter, ordered grouping and favorite payload as the RPC manager; it leaves data reads, history and pagination with the collection. The one-argument factory and serialized `searchFilter` island keep their manager behavior. Compose the controller's `view`, mount it at its own root and dispose it with the owner. Its standard `update({ id, config })` synchronizes query/facets/rules/favorites after Back or an external read while retaining unsubmitted text when the applied query did not change. Labels, presentation, capabilities and field/group vocabulary are fixed for that instance; remount when that structural configuration changes. Expanded selection returns keyboard focus to its own menu trigger.

A collection's data-backed choices (its vendors, its locations, its saved favorites) may arrive with its read's answer rather than with the page the server rendered. `controller.update(nextProps)` with new `config.filters` redraws the filter menus in place: a group that arrives later gets its own menu, the typed query, chips and open state stay. The book passes those choices on every answer; it does not rebuild the view to add them. Test: `search filter: choices that arrive with a later answer get their own menu`.

A list that also switches views (table/cards) or links to its saved filter puts the search filter in `ListChrome.query` rather than stacking a second toolbar row under it. The slot leads the query row at the search filter's own width (up to 48rem); `views`, `sort` and `actions` end that row level with the search bar (`data-query="slot"`, top-aligned because the expanded filter is two rows tall) and move under it as one group where the row runs out. `query` replaces the plain `search` form; lists without it are unchanged. Specimen: `search-filter-list-chrome`.

### Why a search applies, and dropping one

A list that keeps its query in the URL treats typing and a choice differently: typing replaces the
history entry its first pause added, Enter and a filter add one. `SearchFilterIntegration.apply`
receives the cause as its third argument, `{ source }`. The bar always passes it; the type marks it
optional, so code written before it existed still compiles:

| `source` | The reader |
| --- | --- |
| `typing` | paused after typing (`applyOnInput`) |
| `submit` | pressed Enter, or chose the plain search suggestion |
| `filter` | chose, moved or removed a filter, rule, grouping or saved search |

A filter chosen during the typing pause sends the text with it, once. A retry repeats the cause of the
request that failed. The `faifo:search-filter-navigate` event carries the same `source`.

`createSearchFilterView` returns the island controller with two more methods. `pending()` says whether
typed text waits for its pause or a request for its answer. `cancel()` drops both, aborts the
request's signal (with a `manager`, the call to its `applyFunction`) and shows the last answered query,
chips and rules again, without mounting the bar anew.
A list calls it when the reader moves on by a link or through history:

```ts
// The list owns `href` and `go`; the bar only asks.
const bar = createSearchFilterView(
  { id: 'orders-filter', config },
  {
    apply: async (input, signal, context) => {
      const next = await addressOf(input, signal)
      if (!signal.aborted) go(next, context?.source === 'typing' ? 'replace' : 'push')
    },
  },
)
window.addEventListener('popstate', () => bar.cancel(), { signal: lifetime })
```

`mountSearchFilter` returns the same two methods on its handle, and `SearchFilterIsland` gives them to
its `ref`.

### Numbers in the language of the reader

`SearchFilterConfig.numberLocale` names the language numbers are typed and shown in. With
`numberLocale: 'vi'` the value of a `number` field is a text input with a decimal keyboard. It reads
"850.000" and "28.600,5" with `parseLocaleNumber`, and the rule carries the plain decimal: `850000`,
`28600.5`, and `850000,900000` for a range. The search field offers a number typed the same way.

Stored rules, links and saved searches keep plain decimals, so `850.5` stays eight hundred and fifty and a
half. Its chip reads "850,5"; the ends of a range are separated by a semicolon. A chip label that the
screen worded itself is shown unchanged.

The bar adds `numberLocale` to the facet of a number rule it labels. Store and return it with the facet:
when the saved search is opened in another language, the chip is worded again in that language. A facet
stored without it is still regrouped when its words are the same. Leave it out of a label you word
yourself.

A server that writes the labels passes the same locale, for number
fields only:

```ts
searchFilterRuleLabel({ fieldLabel: 'Total', operator: 'gte', value: '28600.5', numberLocale: 'vi' })
// "Total is greater than or equal to: 28.600,5"
```

Text that is not a number cannot be added. It stays in the field, and
`labels.customFilterNumberError` ("Enter a number" by default) appears under it when the reader leaves
the field. A number field with `choices` is picked, not typed, and is unchanged. Without
`numberLocale` number fields keep the native number input. The locale is fixed for the mounted bar, as
its labels are.

### Several values under one name in a list form

`ListChrome`'s `search.hidden` and `sort.hidden` take one value or an array for each name, as
`RecordForm.hidden` does. A form sent before the page's scripts run then keeps the whole scope:
`hidden: { company: ['north', 'south'] }` posts `company=north&company=south`. An empty array posts nothing.

### CSR accounting consumers

`AppTopbar.search.mode="link"` leads directly to a search workspace and emits no
native dialog/template/noscript subtree; `dialog` remains the default. `ListPage`
accepts `busy` and `dimmed`: an island owns delay, stale reads and disposal; the
pattern owns `aria-busy` and `--faifo-opacity-pending`. `Peek.closeControl` accepts a
public client trigger while keeping the summary non-modal. `ConfirmDialog` accepts
`mode="client"`; its cancel command is handled by the client modal owner.

Client-read record pages own `tab`, `dialog` and `dialogId` in browser history and
retain their list trail. Record commands retain an idempotency intent across an
uncertain response; changed input receives another intent, and success clears it.
`recordChanged` exposes captured parent edits to a child decision; a posting
confirmation must require saving those edits first. Each read of the record
(the re-read after a command, a refresh, a cached first frame) drops the
baselines of fields no capture holds, in the same batch as the new data, so
`draft()` seeds them from the record as read now; a value just saved therefore
never counts as an edit. Runtime effects remain in the
island. Static SSR shell props never carry business data, rights or field options.
Peer Sections inside one Surface or modal use `Stack({ divided: true })`; its
existing token hairline is mandatory, including in CSR presenters.

### Exact values in adaptive metric cards

Use `CardGrid` with `minimum="wide"` for long currency metrics. Metric owns a bounded text column and wraps long labels and exact values; consumers do not truncate financial totals or override metric descendants. Specimen: `metric-exact-long-value`; focused producer checks and mutations: `design/account/producer-contracts.test.mjs` and `tools/design/verify-account-producer-mutations.mjs`.

A metric that opens what it counts (a queue, a filtered collection) passes `href`: the whole card is that link, focusable and named by its label and value. Do not add a separate "View list" button under the number. Inside a titled `Surface` a group of metrics is plain figures without `href`, so one card never holds several competing links.

### Side-by-side cards follow the room they have

`Grid` collapses to one column only below the 48rem viewport, so beside an open sidebar at 768px a
`columns={2}` grid gives each card about 14rem: a `BarChart` track shrinks to nothing and a list wraps
every line. Pass `minimum` (`compact` 12rem, `default` 17rem, `wide` 23rem, the `CardGrid` widths):
the grid keeps at most `columns` but drops one whenever a column would be narrower than the minimum,
measured on the grid itself rather than the viewport. Without `minimum` the fixed columns are unchanged.
Dashboard pairs (a work queue beside closing checks, two aging charts) use `columns={2} minimum="wide"`.
Specimen: `Columns by room` in the layout rhythm primitives.

A `BarChart` shares one label and one value column across its rows from 48rem, so every track starts
and ends on one line however wide each printed value is.

### Change against a period and series over time

`Metric.change` (`{ label, direction: 'up' | 'down' | 'flat', tone? }`) compares the figure with an earlier
period. The label carries the signed amount and the period in words ("+12.4% vs previous 7 days"); a
`trending-up`/`trending-down`/`minus` arrow repeats the direction and `tone` says whether that
direction is good, so a cost that rose is `danger` with an upward arrow. The figure keeps the page's ink.

`ColumnChart` shows one magnitude over ordered periods (spend per day, orders per week). Each column is a
list item whose reading (`label · value(point)`) is real text; pointer hover shows it above the plot and the
bars, ticks and gridlines are decorative. Points carry optional `segments` with `keys`, exactly as a stacked
`BarChart`. `reference` draws one dashed level (a daily budget, a target) with a printed label and raises
the default top to include it. `labelEvery` prints every n-th period label, counted back from the latest
one; `tick` supplies short axis text. The scale starts at zero; negative values draw as zero. The plot is
11rem high with a 3.5rem axis gutter, and columns tighten their gap below a 32rem chart width. A column is
at most 4rem wide, so a few periods (one month, a quarter) spread evenly across the plot instead of one bar
filling it. Specimen: `column-chart`.

`QrCode` draws a QR code a phone can scan: a bank-transfer request on an invoice, a link, a pairing
code. The package encodes it itself (QR Model 2, byte mode over UTF-8, versions 1 to 40, levels
`L`/`M`/`Q`/`H`, default `M`) and renders one server-side `<svg role="img">` named by `label`, so it
prints, scales and needs no script or dependency. The symbol is always black on a white plate with its
four-module quiet zone, in both themes and in print, because scanners need that contrast; do not tint it.
Whatever a person needs to read without scanning (the account, the amount, the reference) goes in
`caption`, never only in the code. `size` is `small` (7.5rem), `default` (10rem) or `large` (13rem) and
never exceeds its container. Text too long for version 40 throws a `RangeError`, so callers bound what
they encode. The consumer builds the payload (for example an EMVCo merchant-presented string); the
component does not interpret it. Specimen: `qr-code`; test: `test/design-system-qr-code.test.tsx` reads
symbols back from the standard's tables. `qrSvg(value, { label })` returns the same symbol as a standalone SVG file, its
white plate and black modules drawn in and `label` as its `<title>`, for an `<img>`, a download or a
document without the stylesheet; show it inside the same `qr-code` figure so the caption rule holds.
When only a drawn image exists, such as the picture a messaging service returns for a login or a
contact without the text it encodes, pass `image: { src, alt }` instead of `value` and `label`. It
renders an `<img data-source="image">` on the same white plate, in the same figure, size and caption,
and the plate adds a quiet zone of four version-3 modules in case the image has none. `src` must be a
`data:image/png;base64,` or `data:image/jpeg;base64,` URL or a same-origin path that starts with one
`/`; anything else (`javascript:`, SVG or HTML data URLs, `//host`, remote URLs) throws a `TypeError`,
as does a blank `alt`. `alt` says what scanning does, as `label` does for a drawn symbol.

`SignatureBlock` is where one person signs a printed document (a delivery or receipt voucher, a
handover): `label` (who signs), an optional `hint` (how to sign, such as "(Signature, full name)"), then
4rem of room to sign by hand, then `name` when the books know who it is, or a dotted line 10rem wide to
write it on. The room to sign is the component's geometry, the same on screen and on paper, and a block
is not split across printed pages; do not pad it with empty elements or line breaks. Set several side by
side in a `Grid` (`columns={4}`, `mobileColumns={2}`), which owns the gap between them. Specimen:
`signature-block`; test: `test/design-system-signature-block.test.tsx`.

A printed document spans as many sheets as it needs. On paper a `Grid` keeps its columns (it narrows only
on a phone screen), a `Surface` leaves its border, fill and inset to the sheet, and a `DataTable` wraps
long text within the printable width, never cuts a row and repeats its header row on each page. `Stack`
takes `print`: `keep` moves the whole stack to the next page rather than splitting it while it fits on one
(one line of the document with its figures; the last line with the closing and its signatures), and
`omit` leaves out what only serves the screen (a way back, a printing hint). Test:
`test/design-system-print-layout.test.tsx`; the A4 page breaks themselves are checked from a PDF by
`e2e/commerce_supply/count-minutes-a4.spec.ts`.

### Sidebar island slot height

AppShell gives its sidebar's only child the available block size, including a disposable island wrapper. Navigation keeps its viewport geometry and internal scrolling; consumers do not patch sidebar descendants. Producer CSS check/mutation and Account browser geometry cover this contract. Account's breadcrumb-free canvas is an explicit user choice and still exposes a separate list-return link.

Record runtime exposes `draftScope` (`record` / `dialog`) to namespace input IDs by owning layer. Route dialog metadata is present on both layers and must not determine control IDs. A refused submit focuses the first invalid control after rendering the retained draft.

`Button` and `LinkButton` accept optional `truncateLabel` for single-line record
values inside constrained layouts. The Action owns the shrink boundary and a
full-label tooltip; its public Text owns the ellipsis. Keep the nested Text when
updating the label at runtime, and update the tooltip to the complete value.
Default actions continue to wrap. See the long-label catalogue specimen and
`test/design-system-action-truncate.test.tsx`.

`Button.logo={{src}}` opts into a named brand choice. It replaces the visible
label with an 80×24 contained image on a 112×48 minimum stage, keeps `label` as
the accessible name/tooltip, and shows a check icon when `pressed`. Consumers
own selection and ordering; the public component owns geometry, frame, focus
and original brand colours on white in both themes. Ordinary controls are unchanged.
See `test/design-system-logo-button.test.ts` and the Button specimen.

`ModalSheet.size="workspace"` fills the available viewport width inside the
desktop overlay margin. It preserves the existing fullscreen phone behavior,
native close route, focus return and `height="fixed"` bands. Layer clipping
prevents focus/fragment navigation from scrolling the title or footer away;
the body retains its scroll. See `test/design-system-workspace-modal.test.ts`.

`Menu` label entries expose a stable `${menuId}-${entryId}-label` ID and optional
`hidden` state. A filtered menu can toggle its empty message inside the owned
panel without moving unrelated page content into the popup. The consumer owns
search results and live announcements; the Menu owns the label's spacing and
typography. See `test/design-system-menu-label.test.tsx`.

Menu choices and headings wrap long words within the panel. The shared runtime
measures the trigger and enclosing scroll regions, keeps the popup inside their
visible bounds, and opens above when more room is available. Resize updates the
measurement; closing/disposal clears it. The native disclosure remains available
without JavaScript. See `test/design-system-menu-fit.test.ts`.

`Menu` takes `triggerAppearance="plain"` when its `trigger` content draws the
face itself, such as an avatar or a tile matching the plain tiles beside it.
The trigger keeps its name, disclosure semantics, focus ring and panel but
drops the button frame, padding and fill, also at `size="compact"`. Style the
trigger content, never `[data-ui="menu-trigger"]`. See
`test/design-system-menu-trigger.test.tsx`.

Keyboard navigation skips hidden and disabled Menu choices after filtering.
A disabled trigger blocks activation and navigation keys while preserving Tab
and Escape. See `test/design-system-menu-keyboard.test.ts`.


### Screen help and ecosystem Mermaid

`Field({ type: 'date' | 'datetime-local', locale: 'vi' | 'en' })` forwards the
host locale to the public picker, including fields passed through RecordModalForm.
Omitting locale retains the existing Vietnamese picker default; native ISO values
and input names remain unchanged. See the English host Field in DatePickerExamples.

When a trigger belongs to a ModalSheet, RecordPage or Peek, help resolves the
guide inside that nearest content owner. A background screen's previously bound
guide must not override the record guide. Shell triggers retain their screen
guide; content-slot navigation resolves replacement guides at request time.

`AppSwitcherHelp({ label })` exports the rail's Help trigger for standalone app
navigation. Pair it with a screen-owned `HelpDrawer`; the existing runtime owns
`faifo:screen-help-request`, association, Escape and focus return. It reuses the
same hook and geometry as `AppSwitcher.helpLabel`, without adding a second rail.
Standalone apps that already own their other interactions can attach the same
Help producer with `attachHelpDrawers(root)` from
`faifo-design/help/runtime`. It includes the trigger bridge,
Escape/focus and disposal; do not also attach the full runtime to the same root.
Hosts with an existing navigation implementation may pass `beforeOpen(trigger)`
as the second argument. Close the host's compact navigation there and return its
visible toggle for focus restoration. The DS runtime continues to own the dialog,
scroll lock, Escape and modal focus boundary. Keep the trigger and drawer inside
the host's `data-faifo-design` style scope.

In the Suite shell a List or Workspace page puts no Help trigger in its header: the rail's
`AppSwitcher.helpLabel` is that screen's trigger, passed only when the screen has a guide, and the
header keeps the screen's own commands (none when it has none, rather than an empty `ActionGroup`).
Each screen names its own guide, while fragment navigation keeps the rail: a host that swaps the
content passes `AppSwitcher.helpSlot` (a `data-ket-slot` name) and sends the rail's Help again, as
`AppSwitcherHelp`, in that slot with every navigation, so `?` names the screen now shown, Back included.
RecordPage, ModalSheet and Peek may carry their own trigger, whose guide resolves inside them.
One without a guide of its own opens the screen guide that the content slot renders beside it, so
a page-level `?` still works on a phone, where the rail's `?` is out of reach.

For shell ownership, persistent navigation and host integration, read the
[shell integration guide for agents](../../skills/faifo-design/references/shell.md).

Agents working on any screen must check its guide. If it is missing, author and
integrate a real Vietnamese/English Markdown guide in the same task and PR; update
existing guides when workflows change. A touched screen is not complete while its
guide is missing. Explain implemented tasks, states and relevant recovery; use
Mermaid when it clarifies a workflow, with the ecosystem theme below.
Render the screen-owned drawer in the changing content slot and enable the
shell's `AppSwitcher.helpLabel` only when that screen's guide works. The shared
`faifo:screen-help-request` hook binds it; do not build a separate drawer or listener.
Verify open/close, Escape,
focus return, Markdown/diagrams and guide replacement on navigation in the current
deployment at desktop/mobile widths. This rule does not require migrating untouched
screens as part of an unrelated task.

`HelpDrawer` is the standard screen guide: 512px (`--faifo-help-width: 32rem`) at the
right edge on desktop, modeless so the current screen remains interactive. Below
768px it uses a native modal dialog at full viewport width/height; navigation
closes first, body scrolling locks, native dialog focus containment applies and
closing returns focus to the navigation toggle. Desktop closing returns focus to
`?`. Escape, the close control and pressing `?` again dismiss it, and so does a
primary press anywhere outside the guide on desktop; that light dismissal leaves
focus where the pointer put it. A text selection dragged out of the guide and
keyboard activation elsewhere do not dismiss it. The header stays
fixed while only the body scrolls. Fragment navigation disposes the old guide and
binds the new screen content; the SSR shell is not replaced.

Hosts supply the translated `id`, `label`, screen `title`, `closeLabel` and `body`.
A page-owned public Button/IconButton can also launch the same guide with
`name="screen-help"`, the guide ID as `value` and `controls`, and `expanded={false}`.
The disposable runtime binds it alongside the application-rail trigger; native
Help owns Escape without dismissing an underlying route modal.
Use `MarkdownContent` for the body, with `source`, a host-supplied GFM lexer
(`marked.lexer` is compatible), localized diagram/source/loading/error/table labels
and `headingOffset={1}` for the drawer's heading hierarchy. The component renders
headings, paragraphs, emphasis, lists, tasks, links, images, quotes, tables and code
on the server. Raw HTML is text, executable/protocol-relative URLs are rejected,
and Mermaid fences retain readable source without JavaScript. Tables and wide
SVG diagrams scroll within their own regions instead of widening the drawer.
Mermaid renders off-screen; once a diagram is shown the runtime fits its view box
to the drawing in place (8px inset), so a box measured off-screen never shifts or
clips it. A narrow drawer reads a top-down flow (`flowchart TD`) without scrolling.

The shared runtime uses Mermaid's built-in `redux-color` theme in light mode and
`redux-dark-color` in dark mode, with Mermaid's colors, typography and diagram
spacing. Opaque edge-label backgrounds cover the connector lines behind their text.
`createMermaidTheme` and `readMermaidPalette` are exported from
`faifo-design/runtime`. Faifo styles apply to nodes explicitly marked
`faifo-accent`, `faifo-positive`, `faifo-warning`, `faifo-danger` or
`faifo-decision`. Those classes resolve Faifo tokens to match the host theme.

Use `Q("Question?"):::faifo-decision` for compact decisions: an amber, dashed,
rounded box plus explicitly named branches. Use `S(["Start"])` for start/end
stadiums, `faifo-positive` for a successful outcome, `faifo-warning` for attention or
waiting, and `faifo-danger` for a blocked/stopped outcome. Wording and dashed decision
borders carry meaning alongside colour. Existing diamond syntax remains supported;
the theme does not infer business meaning or rewrite diagram source.

```mermaid
flowchart TD
 A(["Start"]) --> B["Check order"]
 B --> C("Stock available?"):::faifo-decision
 C -->|Yes| D["Reserve inventory"]
 C -->|No| E["Contact customer"]:::faifo-warning
 D --> F(["Complete"]):::faifo-positive
 E --> G(["Stopped"]):::faifo-danger
```

Keep a reading diagram within its article column at normal scale where practical:
prefer top-to-bottom for long chains, keep recovery branches beside their decision,
and split approval from subsequent monitoring when one graph sprawls. Shorten node
labels only when adjacent prose preserves the detail. Do not remove conditions,
invent process edges for layout, or shrink the type to make a diagram fit.
See [Mermaid flowchart syntax](https://mermaid.js.org/syntax/flowchart.html) for shapes
and branches; use the DS classes rather than content-level CSS or `classDef`.

Apps pin and bundle their renderer, then configure the loader before attaching
the shared runtime. The DS keeps its only dependency on `ketjs-view`; neither the
Markdown lexer nor Mermaid is a DS dependency. The catalogue pins marked 18.1.0
and Mermaid 12.1.0 and bundles diagram chunks locally, with no CDN requirement.

```ts
// File: apps/example/client.ts
import { configureMermaidLoader, attachDesignSystemInteractions } from 'faifo-design/runtime'
configureMermaidLoader(async () => (await import('mermaid')).default)
const dispose = attachDesignSystemInteractions(document)
// Call dispose before replacing this root's fragments.
```

Both are also public exports of `faifo-design`; packages held to the
public entry, such as KetSuite (`zero-dep-audit`), import them from there.

After inserting a diagram, the runtime shows its canvas and fits the SVG view box
to the visible drawing with an 8px inset before setting its natural width. Stale
width/height attributes are removed so the fitted view box owns the aspect ratio
and text stays at its native size. This
prevents off-screen Mermaid measurements from clipping a screen-help diagram.

Rendering is lazy for closed drawers, serialized because Mermaid configuration
is global, and guarded against disposal while a render is pending. Theme changes
rerender the active SVGs. Strict Mermaid rendering disables HTML labels and click
callbacks. Diagram frontmatter/config/style overrides are rejected so content
cannot replace the ecosystem theme; use the semantic classes instead. Invalid
syntax or unavailable renderers display a translated status and source fallback.
No Markdown content is inserted as trusted HTML.

The [HelpDrawer documentation](https://design.faifo.app/components/help-drawer/)
includes a live trigger, a rendered diagram and its source.

### RelationSelect field validation

`RelationSelectConfig` optionally accepts `triggerId`, `invalid` and `describedBy`. Compose these with a public Field: use its ID as `triggerId`, set `invalid` when the server returns a field error, and associate `describedBy` with the Field error ID. The visible trigger owns `aria-invalid` and keyboard error focus; the off-tab native select retains submission and required validation. Existing configurations may omit all three properties.

A refused submit follows the browser's rule of one focus: only the first invalid control of the form, in form order, takes the focus. A required picker that is that control focuses its trigger (the input of the `tags` presentation); a picker after another invalid control, a plain input or another picker, leaves the focus there. A picker that is first also keeps the browser from moving the focus on to an invalid control after it. The picker does not open its list for an error, the way a native `select` does not: the person opens it when they are ready to choose.

### Server field errors after a fetch submit

A form that posts with `fetch` learns about a field error only after the page has rendered,
so it cannot pass `error` to `Field`. Do not call `setCustomValidity`/`reportValidity` for
it: the browser bubble covers the help text, disappears on the next click and leaves nothing
for a screen reader to find again. Call `showFieldError(control, message)` from
`faifo-design` with the control the server named (for a checkbox or radio
group, any of its inputs). It adds the same `field-error` markup `Field` renders with
`error`, after the help, sets `data-invalid` on the Field and `aria-invalid` plus the error
ID in `aria-describedby` on the control (on the group and every choice for an option group),
and focuses the control; pass `{ focus: false }` when another error already took focus.
A second call replaces the message. The next `input` or `change` inside that Field removes
it and restores the attributes it found; the returned function and
`clearFieldError(control)` remove it earlier, including an error the Field was rendered with.
A check that answers while the person is still typing (an email someone already uses) passes
`{ focus: false, announce: true }`: focus stays in the field, and the message is an alert that
is read out when it appears.
A control outside a `Field` is a no-op, so say that message elsewhere (a toast or a Notice).

### Finding the parts of a component

A page script often starts from an event target: which record was clicked, which field was refused, is an
editor open. These functions of `faifo-design` answer that, so a page does not search for `data-ui`
hooks, which may change with a component. Each takes any node (or `null`) and returns `null` outside its
component.

| Function | Result |
| --- | --- |
| `fieldParts(node)` | `field`, `control`, `error`, `message`, `invalid` |
| `invalidFields(root?)` | the same for every field that shows an error, in reading order |
| `comboboxParts(node)` | `kind`, `element`, `input`, `open`, `listbox`, `options`, `option`, `value`, for `Combobox` and `RelationSelect` |
| `tableRowParts(node)` | `table`, `row`, `id`, `href`, `link`, `checkbox`, `current`, `busy` |
| `gridParts(node)` | `grid`, `cell`, `rowId`, `column`, `editor`, `value` |

```ts
import { gridParts, invalidFields, tableRowParts } from 'faifo-design'

// Open the record of the row that was clicked, unless a control in the row was meant.
results.addEventListener('click', (event) => {
  const row = tableRowParts(event.target)
  if (row?.href && !(event.target as Element).closest('a, button, input, label')) openRecord(row.id, row.href)
})

// After a refused save, focus the first field that shows an error.
invalidFields(form)[0]?.control?.focus()

// Escape belongs to an open cell editor before it belongs to the dialog.
const closesDialog = (event: KeyboardEvent) => event.key === 'Escape' && !gridParts(event.target)?.editor
```

### Record changes and client collections

The shared KetSuite record runtime emits cancelable `faifo:records-changed`. A mounted paged collection claims the event in capture phase and refreshes its read, preserving list query and focus. The backend shell remains the fallback for server-rendered collections. Closing a record through its own history entry does not navigate the collection. See the host's record runtime contract.

`RecordForm.groups` renders peer groups inside one native form and one save. Each group supplies a stable `id`, translated `title`, optional `description` and public `FieldProps[]`. `fields` remain the leading ungrouped fields (use an empty array for a fully grouped form). The form owns divided `Stack`/`Section` and `FormGrid` composition. The caller owns the working `Surface`, so groups add no nested frame or inset. Specimen: `record-form-groups`.

`RecordForm.submitDisabled` disables only its visible submit button. Fields remain editable and validation feedback remains available, so a domain prerequisite does not turn the draft into a disabled form. The server must still validate that prerequisite. Specimen: `record-form-submit-blocked`.

Record consumers preserve domain refusal `messageKey` alongside field/code. The Suite runtime translates the message key before the code, retaining a generic fallback when neither is known; field identity and focus remain unchanged. See the Suite record-modal documentation.

### Full-page native drafts

`RecordForm.unsavedPrompt` opts a full-page native form into the KetSuite host draft guard; `initialDraft` marks values retained after a refused submission. The host compares submitted controls (including relation/date hidden values) to the mounted baseline. Modified forms use the public centred in-app `ConfirmDialog` before links, other forms and history traversal; reload/close uses the browser unload prompt. Submitting the guarded form proceeds normally. A declined history traversal restores the draft URL as a history entry and keeps the mounted fields. Modal forms keep their existing modal owner. This requires the KetSuite backend runtime. The KetSuite compatibility `ui.RecordForm` adapter forwards the same `unsavedPrompt` and `initialDraft` hooks; it does not introduce a separate draft store.
