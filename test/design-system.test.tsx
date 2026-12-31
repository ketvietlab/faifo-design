import { exampleApplications } from '../packages/faifo-design/src/catalogue/application-switcher.ts'
import assert from 'node:assert/strict'
import { existsSync, globSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createRoot, domHost, renderToString } from '@faifoapp/ketjs-view'
import { document as testDocument } from './helpers/dom.ts'
import {
  faifoTableDemoConfig,
  faifoTableGroupedDemoConfig,
} from '../packages/faifo-design/src/interactions/faifo-table/demo.ts'
import { createFaifoTableView } from '../packages/faifo-design/src/interactions/faifo-table/index.tsx'
import {
  AppShell,
  AppNavigation,
  ActionMenu,
  ActivityTimeline,
  AppliedFilters,
  Attachments,
  AuditLog,
  AvatarGroup,
  Badge,
  BarChart,
  Breadcrumbs,
  ColumnChart,
  BoardPage,
  Button,
  CardGrid,
  ConfirmDialog,
  Dialog,
  Combobox,
  ContentCard,
  DatePicker,
  DateRangePicker,
  DateTimePicker,
  DashboardPage,
  DataTable,
  DataGrid,
  DataMatrix,
  DescriptionList,
  Disclosure,
  Field,
  FileUpload,
  DropZone,
  FilterBar,
  FormPage,
  FormattedDate,
  FormattedMoney,
  FormattedNumber,
  Grid,
  TimeframeFilter,
  HOOKS,
  Icon,
  IconButton,
  LinkButton,
  InlineEdit,
  Menu,
  MoneyField,
  MultiCombobox,
  ListChrome,
  ListPage,
  ModalSheet,
  NavList,
  NavigationItem,
  KanbanCard,
  KanbanGrid,
  Page,
  PageHeader,
  PagerBar,
  Person,
  Progress,
  Popover,
  RadioGroup,
  RelationPicker,
  ResourceList,
  RecordActions,
  FormActions,
  FormGrid,
  RecordForm,
  Section,
  RecordPage,
  RecordRail,
  RecordSummary,
  Surface,
  Skeleton,
  Spinner,
  Status,
  Switch,
  TagPicker,
  Tab,
  TabPanel,
  TabbedView,
  Tabs,
  TextArea,
  TextField,
  TimePicker,
  ToastRegion,
  Tooltip,
  Tree,
  TreeGrid,
  ViewSettings,
  MediaGallery,
  WorkspacePage,
  withQueryState,
  Metric,
} from 'faifo-design'
import {
  CataloguePage,
  InventoryPage,
  PageSurfacePreview,
  componentGroups,
  componentRegistry,
  designSystemInventory,
} from 'faifo-design/catalogue'
import { iconChevronRight, iconPackage } from '../packages/faifo-design/src/icons/index.ts'

const css = globSync('packages/faifo-design/src/**/*.css')
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n')
const primitiveCss = [
  'packages/faifo-design/src/primitives/icon/styles.css',
  'packages/faifo-design/src/primitives/actions/styles.css',
  'packages/faifo-design/src/primitives/status/styles.css',
  'packages/faifo-design/src/primitives/feedback/styles.css',
  'packages/faifo-design/src/primitives/field/styles.css',
  'packages/faifo-design/src/primitives/navigation/styles.css',
  'packages/faifo-design/src/primitives/progress/styles.css',
]
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n')
const layoutCss = globSync('packages/faifo-design/src/layouts/*/*.css')
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n')
const patternCss = [
  'packages/faifo-design/src/patterns/list-page/styles.css',
  'packages/faifo-design/src/patterns/data-table/styles.css',
  'packages/faifo-design/src/patterns/list-chrome/styles.css',
  'packages/faifo-design/src/patterns/record-form/styles.css',
  'packages/faifo-design/src/patterns/modal-sheet/styles.css',
  'packages/faifo-design/src/patterns/list-page/responsive.css',
  'packages/faifo-design/src/patterns/pipeline/styles.css',
  'packages/faifo-design/src/patterns/board-page/styles.css',
  'packages/faifo-design/src/patterns/dashboard-page/styles.css',
  'packages/faifo-design/src/patterns/form-page/styles.css',
  'packages/faifo-design/src/patterns/record-page/styles.css',
  'packages/faifo-design/src/patterns/workspace-page/styles.css',
]
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n')

test('design system: every required CSS token reference resolves', () => {
  const definitions = new Set([...css.matchAll(/(--faifo-[\w-]+)\s*:/g)].map((match) => match[1]))
  const references = [...css.matchAll(/var\((--faifo-[\w-]+)\)/g)].map((match) => match[1])
  assert.deepEqual([...new Set(references.filter((name) => !definitions.has(name)))], [])
})

test('design system: loading links cannot navigate and bulk actions submit their form', () => {
  const loading = renderToString(<LinkButton label="Opening" href="/record" loading />)
  assert.match(loading, /<button[^>]*disabled[^>]*aria-busy="true"/)
  assert.doesNotMatch(loading, /href=/)
  const bulk = renderToString(
    <ListChrome
      bulk={{
        form: 'orders',
        selectedCount: 1,
        actions: [{ id: 'approve', label: 'Approve', name: 'intent', value: 'approve' }],
      }}
    />,
  )
  assert.match(bulk, /type="submit"[^>]*name="intent"[^>]*value="approve"[^>]*form="orders"/)
})

test('design system: constrained fields and invalid nested groups preserve their semantics', () => {
  const field = renderToString(
    <Field id="limit" name="limit" label="Limit" type="decimal" min={0} max={100} readOnly value={42} />,
  )
  assert.match(field, /readonly[^>]*min="0"[^>]*max="100"/)
  const group = renderToString(
    <Field
      id="address"
      name="address"
      label="Address"
      error="Check address"
      fields={[{ id: 'street', name: 'street', label: 'Street' }]}
    />,
  )
  assert.match(group, /<details[^>]*open/)
  assert.match(group, /id="address-error"[^>]*>[\s\S]*?Check address/)
  const table = renderToString(
    <DataTable
      rows={[{ id: '1' }]}
      id={(row) => row.id}
      selection={{ form: 'bulk' }}
      columns={[{ key: 'id', label: 'ID', cell: (row) => row.id }]}
    />,
  )
  assert.match(table, /data-ui="row-select"[^>]*form="bulk"/)
})

test('design system: every component hook has an explicit stylesheet rule', () => {
  const missing = HOOKS.filter((hook) => !new RegExp(`\\.fd-${hook}(?![\\w-])`).test(css))
  assert.deepEqual(missing, [])
})

test('design system: foundations expose reference, semantic and component tokens', () => {
  const tokens = readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8')
  assert.match(tokens, /--faifo-ref-bg-main: #1b1f24/)
  assert.match(tokens, /--faifo-ref-primary: #1746ff/)
  assert.match(tokens, /--faifo-ref-primary-50: #edf2ff/)
  assert.match(tokens, /--faifo-ref-primary-100: #dde6ff/)
  assert.match(tokens, /--faifo-ref-primary-200: #c2d1ff/)
  assert.match(tokens, /--faifo-ref-primary-300: #9eb5ff/)
  assert.match(tokens, /--faifo-ref-primary-400: #668cff/)
  assert.match(tokens, /--faifo-ref-primary-500: #1746ff/)
  assert.match(tokens, /--faifo-ref-primary-600: #1238db/)
  assert.match(tokens, /--faifo-ref-primary-700: #102eb3/)
  assert.match(tokens, /--faifo-ref-primary-800: #102577/)
  assert.match(tokens, /--faifo-ref-primary-900: #111d4a/)
  assert.match(tokens, /--faifo-ref-info: #9eb5ff/)
  assert.match(tokens, /--faifo-page-bg:/)
  assert.match(tokens, /--faifo-panel-bg:/)
  assert.match(tokens, /--faifo-accent: #365fd6/)
  assert.match(tokens, /--faifo-accent-hover: #3151c6/)
  assert.match(tokens, /--faifo-accent-active: #2b46b7/)
  assert.match(tokens, /--faifo-action-primary-bg: var\(--faifo-accent\)/)
  assert.match(tokens, /--faifo-focus-border: light-dark\(var\(--faifo-accent\), #668cff\)/)
  assert.match(tokens, /--faifo-action-primary-bg:/)
  assert.match(tokens, /--faifo-input-bg:/)
  assert.match(tokens, /--faifo-table-header-height: 2\.625rem/)
  assert.match(tokens, /--faifo-radius-md: 0\.4375rem/)
  assert.match(tokens, /--faifo-radius-app-region: 0/)
  assert.match(tokens, /--faifo-font-sans:\s+"Porto Faifo Sans", "Porto Faifo Sans Fallback", "Inter", /)
  assert.match(tokens, /--faifo-font-display: var\(--faifo-font-sans\)/)
  assert.doesNotMatch(tokens, /Iowan Old Style|Palatino Linotype|ui-serif/)
})

test('design system: bar chart keeps every number as text on one scale', () => {
  const plain = renderToString(
    <BarChart
      label="Lost reasons"
      bars={[
        { id: 'price', label: 'Price', value: 9, caption: '42.9%', href: '/lost?reason=price' },
        { id: 'zero', label: 'Zero', value: 0 },
        { id: 'fit', label: 'Fit', value: 6 },
      ]}
      value={(bar) => `${bar.value} deals`}
    />,
  )
  assert.match(plain, /data-ui="bar-chart-rows" class="fd-bar-chart-rows" aria-label="Lost reasons"/)
  assert.equal([...plain.matchAll(/data-ui="bar-chart-row"/g)].length, 2)
  assert.match(
    plain,
    /href="\/lost\?reason=price"[^>]*>(?:<!--k\[?-->)*Price[\s\S]*?data-ui="bar-chart-caption" class="fd-bar-chart-caption">(?:<!--k\[?-->)*42.9%/,
  )
  // 9 against a ceiling of 10, not against itself.
  assert.match(plain, /data-series="1" style="inline-size: 90.00%"/)
  // One series, one colour: the second bar does not get a hue of its own.
  assert.match(plain, /data-series="1" style="inline-size: 60.00%"/)
  assert.match(plain, /data-ui="bar-chart-value" class="fd-bar-chart-value">(?:<!--k\[?-->)*9 deals/)

  const rate = renderToString(
    <BarChart
      label="SLA"
      max={100}
      bars={[{ id: 'met', label: 'Met', value: 94.2 }]}
      value={(bar) => `${bar.value}%`}
    />,
  )
  assert.match(rate, /inline-size: 94.20%/)

  const stacked = renderToString(
    <BarChart
      label="Revenue"
      keys={[
        { id: 'returning', label: 'Returning', series: 1 },
        { id: 'new', label: 'New', series: 2 },
      ]}
      bars={[
        {
          id: 'aug',
          label: 'August',
          value: 400,
          segments: [
            { series: 1, value: 100 },
            { series: 2, value: 300 },
          ],
        },
      ]}
      value={(bar) => String(bar.value)}
    />,
  )
  assert.match(stacked, /data-ui="bar-chart" class="fd-bar-chart" data-stacked="true"/)
  assert.match(
    stacked,
    /data-ui="bar-chart-legend-item" class="fd-bar-chart-legend-item" data-series="2"[\s\S]*?New/,
  )
  assert.match(
    stacked,
    /data-ui="bar-chart-segment" class="fd-bar-chart-segment" data-series="1" style="inline-size: 25.00%"/,
  )
  assert.match(
    stacked,
    /data-ui="bar-chart-segment" class="fd-bar-chart-segment" data-series="2" style="inline-size: 75.00%"/,
  )

  assert.match(
    renderToString(<BarChart label="None" bars={[]} value={() => ''} empty="No data" />),
    /data-ui="bar-chart-empty" class="fd-bar-chart-empty">(?:<!--k\[?-->)*No data/,
  )
})

test('design system: column chart reads each period as text on a zero-based scale', () => {
  const plain = renderToString(
    <ColumnChart
      label="Daily spend"
      points={[
        { id: 'd1', label: '11/10', value: 8 },
        { id: 'd2', label: '12/10', value: 0 },
        { id: 'd3', label: '13/10', value: 16 },
      ]}
      value={(point) => `${point.value}m ₫`}
      tick={(value) => `${value}m`}
      reference={{ value: 14, label: 'Daily budget 14m ₫' }}
      labelEvery={2}
    />,
  )
  assert.match(plain, /<figure data-ui="column-chart"/)
  assert.match(
    plain,
    /data-ui="column-chart-columns" class="fd-column-chart-columns" aria-label="Daily spend"/,
  )
  // Every period stays a column, a zero one included, so the time axis keeps its spacing.
  assert.equal([...plain.matchAll(/data-ui="column-chart-column"/g)].length, 3)
  // 16 and the 14 reference against a round ceiling of 20.
  assert.match(
    plain,
    /data-ui="column-chart-bar" class="fd-column-chart-bar" aria-hidden="true" data-series="1" style="block-size: 80.00%"/,
  )
  assert.match(
    plain,
    /data-ui="column-chart-bar" class="fd-column-chart-bar" aria-hidden="true" data-series="1" style="block-size: 40.00%"/,
  )
  assert.match(
    plain,
    /data-ui="column-chart-reference" class="fd-column-chart-reference" style="inset-block-end: 70.00%"/,
  )
  assert.match(
    plain,
    /data-ui="column-chart-reference-label" class="fd-column-chart-reference-label">(?:<!--k\[?-->)*Daily budget 14m ₫/,
  )
  assert.match(
    plain,
    /data-ui="column-chart-reading" class="fd-column-chart-reading">(?:<!--k\[?-->)*13\/10 · 16m ₫/,
  )
  assert.match(
    plain,
    /data-ui="column-chart-tick" class="fd-column-chart-tick" style="inset-block-end: 100%">(?:<!--k\[?-->)*20m/,
  )
  assert.match(plain, /data-ui="column-chart-labels" class="fd-column-chart-labels" aria-hidden="true"/)
  // Labels count back from the latest period, which is always printed.
  assert.match(plain, /data-printed="true">(?:<!--k\[?-->)*11\/10/)
  assert.match(plain, /data-printed="false">(?:<!--k\[?-->)*12\/10/)
  assert.match(plain, /data-printed="true">(?:<!--k\[?-->)*13\/10/)
  // A few periods spread across the plot at a readable width; labels share the columns' tracks.
  const chartCss = readFileSync('packages/faifo-design/src/data-display/column-chart/styles.css', 'utf8')
  assert.match(
    chartCss,
    /\.fd-column-chart-columns,\s*:where\(\[data-faifo-design\]\) \.fd-column-chart-labels \{\s*display: grid;\s*grid-auto-columns: minmax\(0, 4rem\);\s*grid-auto-flow: column;\s*justify-content: space-evenly;/,
  )

  const stacked = renderToString(
    <ColumnChart
      label="Orders"
      keys={[
        { id: 'web', label: 'Website', series: 1 },
        { id: 'chat', label: 'Chat', series: 2 },
      ]}
      points={[
        {
          id: 'w41',
          label: 'Week 41',
          value: 40,
          segments: [
            { series: 1, value: 10 },
            { series: 2, value: 30 },
          ],
        },
      ]}
      value={(point) => String(point.value)}
      max={80}
    />,
  )
  assert.match(stacked, /data-ui="column-chart" class="fd-column-chart" data-stacked="true"/)
  assert.match(
    stacked,
    /data-ui="column-chart-legend-item" class="fd-column-chart-legend-item" data-series="2"[\s\S]*?Chat/,
  )
  assert.match(
    stacked,
    /data-ui="column-chart-bar" class="fd-column-chart-bar" aria-hidden="true" style="block-size: 50.00%"/,
  )
  assert.match(
    stacked,
    /data-ui="column-chart-segment" class="fd-column-chart-segment" data-series="1" style="block-size: 25.00%"/,
  )
  assert.match(
    stacked,
    /data-ui="column-chart-segment" class="fd-column-chart-segment" data-series="2" style="block-size: 75.00%"/,
  )

  assert.match(
    renderToString(
      <ColumnChart
        label="None"
        points={[{ id: 'a', label: 'A', value: 0 }]}
        value={() => ''}
        empty="No data"
      />,
    ),
    /data-ui="column-chart-empty" class="fd-column-chart-empty">(?:<!--k\[?-->)*No data/,
  )
})

test('design system: metric change states direction in words, arrow and tone', () => {
  const html = renderToString(
    <Metric
      label="Cost per order"
      value="171,429 ₫"
      change={{ label: '+8.2% vs previous 7 days', direction: 'up', tone: 'danger' }}
      detail="Verified orders"
    />,
  )
  assert.match(
    html,
    /data-ui="metric-value" class="fd-metric-value">(?:<!--k\[?-->)*171,429 ₫(?:<!--k\[?-->)*<\/p>(?:<!--k\[?-->)*<p data-ui="metric-change" class="fd-metric-change" data-direction="up" data-tone="danger">/,
  )
  assert.match(
    html,
    /data-ui="metric-change"[^>]*>(?:<!--k\[?-->)*<svg data-ui="icon" class="fd-icon" data-size="small"[^>]*aria-hidden="true"/,
  )
  assert.match(html, /\+8.2% vs previous 7 days/)
  const flat = renderToString(
    <Metric label="Orders" value="12" change={{ label: '0% vs previous 7 days', direction: 'flat' }} />,
  )
  assert.match(
    flat,
    /data-ui="metric-change" class="fd-metric-change" data-direction="flat" data-tone="neutral"/,
  )
  assert.doesNotMatch(renderToString(<Metric label="Orders" value="12" />), /metric-change/)
})

test('design system: timeframe filter keeps every period a link beside its range', () => {
  const html = renderToString(
    <TimeframeFilter
      id="period"
      label="Kỳ báo cáo"
      options={[
        { id: 'today', label: 'Hôm nay', href: '?period=today' },
        { id: 'last_30_days', label: '30 ngày qua', href: '?period=last_30_days', active: true },
      ]}
      range="06/08 → 04/09"
      asOf="09:40"
      asOfLabel="Cập nhật"
      note="Asia/Ho_Chi_Minh"
    />,
  )
  assert.match(html, /data-ui="timeframe" class="fd-timeframe" role="group" aria-label="Kỳ báo cáo"/)
  assert.match(html, /data-ui="timeframe-value" class="fd-timeframe-value">(?:<!--k\[?-->)*30 ngày qua/)
  assert.match(html, /href="\?period=today"/)
  assert.match(html, /data-active="true" aria-current="true" href="\?period=last_30_days"/)
  assert.match(html, /data-ui="timeframe-range" class="fd-timeframe-range">(?:<!--k\[?-->)*06\/08 → 04\/09/)
  assert.match(html, /data-ui="timeframe-asof" class="fd-timeframe-asof">(?:<!--k\[?-->)*Cập nhật 09:40/)
})

test('design system: a stretched grid gives side-by-side blocks one row height', () => {
  assert.match(
    renderToString(<Grid columns={2} align="stretch" items={['A', 'B']} />),
    /data-ui="grid" class="fd-grid" data-columns="2" data-align="stretch"/,
  )
  assert.doesNotMatch(renderToString(<Grid columns={2} items={['A', 'B']} />), /data-align/)
  assert.match(layoutCss, /\.fd-grid\[data-align="stretch"\]\s*\{\s*align-items: stretch;/)
})

test('design system: a described surface keeps title and description inside one card', () => {
  const card = renderToString(<Surface title="SLA" description="206 requests" actions="Open" body="Bars" />)
  assert.equal([...card.matchAll(/data-ui="surface"/g)].length, 1)
  assert.match(
    card,
    /data-ui="surface-head"[\s\S]*data-ui="surface-heading"[\s\S]*SLA[\s\S]*data-ui="surface-description" class="fd-surface-description">(?:<!--k\[?-->)*206 requests[\s\S]*data-ui="surface-actions"[\s\S]*Bars/,
  )
  assert.doesNotMatch(renderToString(<Surface title="SLA" body="Bars" />), /surface-heading/)
})

test('design system: section headings are unframed across page patterns', () => {
  const layouts = layoutCss
  const patterns = patternCss
  const heading = layouts.match(/\.fd-section-head\s*\{([^}]+)\}/)?.[1]
  assert.ok(heading)
  assert.match(heading, /align-items: flex-start/)
  assert.doesNotMatch(heading, /border|padding/)
  assert.doesNotMatch(patterns, /\.fd-section-head/)
  assert.doesNotMatch(patterns, /\.fd-section\s*\{[^}]*(?:border|padding)/)
})

test('design system: titled forms and tables own one surface with an internal heading', () => {
  const form = renderToString(
    <Surface title="Main information" body={<RecordForm action="/save" fields={[]} submitLabel="Save" />} />,
  )
  assert.match(
    form,
    /data-ui="surface-head"[\s\S]*data-ui="surface-title"[\s\S]*Main information[\s\S]*data-ui="record-form"/,
  )
  for (const rows of [[], [{ id: 'A' }]]) {
    const table = renderToString(
      <DataTable
        title="Orders"
        actions={<LinkButton label="View all" href="/orders" />}
        rows={rows}
        id={(row) => row.id}
        columns={[{ key: 'id', label: 'ID', cell: (row) => row.id }]}
      />,
    )
    assert.equal([...table.matchAll(/data-ui="surface"/g)].length, 1)
    assert.match(table, /data-ui="surface-title"[\s\S]*Orders/)
    assert.match(table, /data-ui="surface-actions"/)
    if (rows.length) {
      assert.match(
        table,
        /data-ui="table-scroll" class="fd-table-scroll" data-pattern="data-table" data-framed="false"/,
      )
      assert.match(table, /data-ui="table" class="fd-table" aria-label="Orders"/)
    } else assert.match(table, /data-ui="empty"/)
  }
  const plain = renderToString(<DataTable rows={[{ id: 'A' }]} id={(row) => row.id} columns={[]} />)
  assert.doesNotMatch(plain, /data-ui="surface"|data-framed="false"/)
  // `label` names a table that has no visible heading, without adding a surface or caption.
  const labelled = renderToString(
    <DataTable label="Parameters" rows={[{ id: 'A' }]} id={(row) => row.id} columns={[]} />,
  )
  assert.match(labelled, /data-ui="table" class="fd-table" aria-label="Parameters"/)
  assert.doesNotMatch(labelled, /data-ui="surface"|<caption/)
  const captioned = renderToString(
    <DataTable label="Ignored" caption="Headers" rows={[{ id: 'A' }]} id={(row) => row.id} columns={[]} />,
  )
  assert.match(captioned, /<caption[^>]*>(<!--k\[-->)?Headers/)
  assert.doesNotMatch(captioned, /aria-label=/)
  // `description` is the titled surface's one line under the heading; the table stays unframed.
  const described = renderToString(
    <DataTable
      title="Authentication"
      description="Any one is accepted."
      rows={[{ id: 'A' }]}
      id={(row) => row.id}
      columns={[]}
    />,
  ).replace(/<!--k[^>]*-->/g, '')
  assert.match(
    described,
    /<p data-ui="surface-description" class="fd-surface-description">Any one is accepted\.<\/p>/,
  )
  assert.match(described, /data-padding="none"/)
  assert.match(described, /data-framed="false"/)
  assert.doesNotMatch(
    renderToString(<DataTable description="Hidden" rows={[{ id: 'A' }]} id={(row) => row.id} columns={[]} />),
    /Hidden/,
  )
})

test('design system: catalogue titled forms and tables keep headings inside their surface', () => {
  const catalogue = renderToString(<CataloguePage theme="light" mode="all" />)
  const formPage = catalogue.slice(catalogue.indexOf('id="form-page"'), catalogue.indexOf('id="record-form"'))
  const formBody = formPage.slice(
    formPage.indexOf('data-ui="form-page-body"'),
    formPage.indexOf('data-ui="form-page-aside"'),
  )
  assert.match(formBody, /data-ui="surface-title"[^>]*>[\s\S]*Main information/)
  assert.doesNotMatch(formBody, /data-ui="section-title"/)
  const recordPage = catalogue.slice(
    catalogue.indexOf('id="record-page"'),
    catalogue.indexOf('id="workspace-flow"'),
  )
  assert.match(recordPage, /data-ui="surface-title"[^>]*>[\s\S]*Main information/)
  assert.match(recordPage, /data-ui="surface-title"[^>]*>[\s\S]*Recent orders/)
  assert.doesNotMatch(recordPage, /data-ui="section-title"/)
  const listPage = catalogue.slice(
    catalogue.indexOf('id="list-page"'),
    catalogue.indexOf('id="dashboard-page"'),
  )
  assert.match(listPage, /data-ui="surface-title"[^>]*>[\s\S]*Order list/)
  assert.doesNotMatch(listPage, /data-ui="list-page-footer"/)
})

test('design system: flat workspace is opt-in and keeps sidebar styling independent', () => {
  const flat = readFileSync('packages/faifo-design/src/layouts/flat/styles.css', 'utf8')
  assert.match(flat, /\[data-faifo-design\]\[data-presentation="flat"\]/)
  assert.match(flat, /color-scheme: light/)
  assert.match(flat, /--faifo-page-bg: var\(--faifo-flat-bg\)/)
  assert.match(
    readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8'),
    /--faifo-flat-bg: var\(--faifo-ref-white\)/,
  )
  assert.match(flat, /border-radius: 0/)
  assert.doesNotMatch(flat, /\.fd-app-sidebar/)
  const entry = readFileSync('packages/faifo-design/src/styles.css', 'utf8')
  assert.match(entry, /layouts\/flat\/styles\.css/)
})

test('design system: a label sits above its control at every width and in every column', () => {
  // Faifo Design visual contract L7. test/browser/field-stacked-labels and the /layering browser check
  // measure this at 1440 and 390 px; this keeps the rule from being dropped where CI does not run a browser.
  const css = readFileSync('packages/faifo-design/src/primitives/field/styles.css', 'utf8')
  assert.match(
    css,
    /\.fd-field \{\s+display: grid;\s+grid-template-columns: minmax\(0, 1fr\);/u,
    'a field is one column',
  )
  // A label reads one pixel under the input it names, following the input size at every width.
  const tokens = readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8')
  assert.match(tokens, /--faifo-label-font-size: calc\(var\(--faifo-input-font-size\) - 1px\);/u)
  // Below tablet width the 16px input does not drag the label up: it stays at the small text size.
  const phone = tokens.slice(tokens.indexOf('@media (max-width: 47.9375rem)'))
  assert.match(phone, /--faifo-input-font-size: 1rem;[^}]*--faifo-label-font-size: var\(--faifo-text-sm\);/u)
  assert.match(css, /\.fd-field-label \{[^}]*font-size: var\(--faifo-label-font-size\);/u)
  assert.match(
    css,
    /\.fd-field:not\(\[data-kind="checkbox"\], \[data-kind="switch"\]\) > \* \{\s+grid-column: 1 \/ -1;\s+grid-row: auto;/u,
    'every part of a stacked field takes that column in source order',
  )
  // No viewport or container decides where a label goes any more, and no explicit inline layout keeps a
  // label beside its control: only a lone switch keeps the old track.
  assert.doesNotMatch(css, /56\.75rem|\[data-layout="inline"\]/u)
  assert.equal((css.match(/min\(35%, 9rem\)/gu) ?? []).length, 1)
  assert.match(
    css,
    /\[data-kind="switch"\] \{\s+grid-template-columns: minmax\(0, min\(35%, 9rem\)\) minmax\(0, 1fr\);/u,
  )
  // A two-column field grid narrower than 28rem gives every item a whole row.
  const narrow = css.slice(css.indexOf('@container (max-width: 28rem)'))
  assert.match(
    narrow,
    /\.fd-form-grid\.fd-form-grid:not\(\[data-columns="3"\]\) > \* \{\s+grid-column: 1 \/ -1;\s+\}\s+:where\(\[data-faifo-design\]\)\s+\.fd-grid\[data-columns="2"\]\s+> :is\(\s*\.fd-field,\s*\.fd-date-picker,\s*:where\(\.fd-field, \.fd-date-picker\) ~ \*,\s*:has\(~ :is\(\.fd-field, \.fd-date-picker\)\)\s*\) \{\s+grid-column: 1 \/ -1;\s+\}/u,
  )
  // Form columns no longer give a full-row field a label track.
  const recordForm = readFileSync('packages/faifo-design/src/patterns/record-form/styles.css', 'utf8')
  assert.doesNotMatch(recordForm, /9rem|35%|56\.75rem|\.fd-field-label/u)
  for (const path of [
    'packages/faifo-design/src/forms/date-time/styles.css',
    'packages/faifo-design/src/forms/combobox/styles.css',
    'packages/faifo-design/src/forms/upload/styles.css',
  ])
    assert.doesNotMatch(
      readFileSync(path, 'utf8').replace(/\.fd-kg-[^{]+\{[^}]*\}/gu, ''),
      /grid-column: 2;/u,
      `${path}: a control in a label's second column`,
    )
})

test('design system: a form with only a button keeps its width beside other forms', () => {
  // Inline-size containment sizes a form as if it were empty, so in a row of inline forms
  // (an activity's complete, reschedule and cancel) the cancel form shrank to nothing and
  // its button spilled out of the card.
  const css = readFileSync('packages/faifo-design/src/patterns/record-form/styles.css', 'utf8')
  assert.match(css, /\.fd-record-form \{[^}]*container-type: inline-size;/u)
  assert.match(
    css,
    /\.fd-record-form\[data-layout="inline"\]\[data-has-fields="false"\] \{\s+container-type: normal;\s+\}/u,
  )
})

test('design system: single checkboxes keep the box beside a full-width label', () => {
  const field = renderToString(
    <Field id="default-filter" name="default" type="checkbox" label="Đặt làm bộ lọc mặc định" span="full" />,
  )
  assert.match(field, /for="default-filter"/u)
  assert.match(field, /type="checkbox"[^>]*name="default"/u)
  const css = readFileSync('packages/faifo-design/src/primitives/field/styles.css', 'utf8')
  assert.match(css, /\[data-kind="checkbox"\] \{[^}]*grid-template-columns: 1rem minmax\(0, 1fr\);/u)
  assert.match(
    css,
    /\[data-kind="checkbox"\] > \.fd-field-label \{\s+grid-column: 2;\s+grid-row: 1;/u,
    'the label shares the box row',
  )
  // A full-row DropZone hides its label: its help sits under the zone.
  const zone = renderToString(
    <DropZone id="import-file" name="file" label="Data file" help="CSV or XLSX" span="full" />,
  )
  assert.match(zone, /data-ui="field"[^>]*data-span="full"[^>]*data-label-hidden="true"/u)
})

test('design system: mobile page titles do not reserve an empty action row', () => {
  const css = readFileSync('packages/faifo-design/src/patterns/page-shell/styles.css', 'utf8')
  const mobile = css.slice(css.indexOf('@media (max-width: 42rem)'))
  assert.match(mobile, /\[data-faifo-page-identity="title-row"\] \{\s+min-block-size: 0;/u)
})

test('design system: a fixed FaifoTable truncates one-line cells without hiding focus', () => {
  const css = readFileSync('packages/faifo-design/src/interactions/faifo-table/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  const cell = String.raw`\.fd-faifo-table\[data-layout="fixed"\] \.fd-ft-cell:not\(\[data-wrap="true"\], :has\(\.fd-menu, \.fd-popover\)\)`
  assert.match(css, new RegExp(`${cell} \\{ overflow: hidden; text-overflow: ellipsis; \\}`, 'u'))
  assert.match(
    css,
    new RegExp(
      `${cell} > :is\\(a, button\\) \\{ display: inline-block; max-inline-size: 100%; overflow: hidden; text-overflow: ellipsis;`,
      'u',
    ),
  )
  // A two-line cell (name over detail) is a Stack; the cell's ellipsis cannot reach its lines.
  assert.match(
    css,
    new RegExp(
      `${cell} > \\.fd-stack > \\* \\{ min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; \\}`,
      'u',
    ),
  )
  assert.match(
    css,
    new RegExp(
      `${cell} :is\\(a, button, input, select\\):focus-visible \\{ outline-offset: -2px; box-shadow: none; \\}`,
      'u',
    ),
  )
  assert.match(
    css,
    /\.fd-faifo-table\[data-responsive="stack"\]\[data-layout="fixed"\] :is\(\.fd-ft-cell, \.fd-ft-cell > \.fd-stack > \*\) \{ overflow: visible; \}/u,
  )
  // The row link's overlay is positioned against the row; a positioned cell would clip it.
  assert.doesNotMatch(css, /\.fd-ft-cell \{[^}]*position:/u)
})

test('design system: on a phone the page commands follow its identity and meta', () => {
  const css = readFileSync('packages/faifo-design/src/patterns/page-shell/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  const mobile = css.slice(css.indexOf('@media (max-width: 42rem)'))
  // The meta row sits outside the heading; unwrapping the heading lets it join the title
  // block instead of landing under the buttons with no gap.
  assert.match(mobile, /\[data-faifo-page-identity="header"\] \{ row-gap: var\(--faifo-space-1\); padding:/u)
  assert.match(
    mobile,
    /\[data-faifo-page-identity="header"\] :is\(\[data-faifo-page-identity="heading"\], \[data-faifo-page-identity="title-row"\]\) \{ display: contents; \}/u,
  )
  assert.match(
    mobile,
    /\[data-faifo-page-identity="header"\] \[data-faifo-page-identity="actions"\] \{ order: 1; margin-top: var\(--faifo-space-2\); \}/u,
  )
})

test('design system: grouped workspace keeps a grey canvas and borderless context contents', () => {
  const grouped = readFileSync('packages/faifo-design/src/layouts/grouped/styles.css', 'utf8')
  assert.match(grouped, /\[data-faifo-design\]\[data-presentation="grouped"\]/)
  assert.doesNotMatch(grouped, /color-scheme: light/)
  const groupedTokens = readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8')
  for (const role of ['page-bg', 'sidebar-bg', 'sidebar-border', 'nav-selected', 'panel-border'])
    assert.match(grouped, new RegExp(`--faifo-${role}: var\\(--faifo-grouped-${role}\\);`))
  assert.match(groupedTokens, /--faifo-grouped-page-bg: light-dark\(#efeff1,/)
  assert.match(groupedTokens, /--faifo-grouped-sidebar-bg: light-dark\(#f7f5f5,/)
  assert.match(groupedTokens, /--faifo-grouped-sidebar-border: light-dark\(#dddbdc,/)
  assert.match(groupedTokens, /--faifo-grouped-nav-selected: light-dark\(var\(--faifo-ref-primary-50\),/)
  assert.match(groupedTokens, /--faifo-ref-accent-100: #dde6ff/)
  assert.match(groupedTokens, /--faifo-grouped-panel-border: light-dark\(#d7d9de,/)
  assert.match(grouped, /background: var\(--faifo-page-bg\)/)
  assert.match(grouped, /--faifo-page-chrome-bg: var\(--faifo-page-bg\)/)
  // Presentation may change colour, never the shared geometry roles.
  assert.doesNotMatch(grouped, /--faifo-(?:page-padding-x|surface-inset|surface-head-gap):/)
  assert.match(grouped, /\.fd-table-scroll\[data-framed="false"\] \{\s*width: auto;\s*margin-inline: 0/)
  // The rail's contents render flat through the layering rules, like any white region's.
  assert.match(
    readFileSync('packages/faifo-design/src/layouts/layering/styles.css', 'utf8'),
    /\[data-presentation="grouped"\] \.fd-record-page-aside \.fd-metric/,
  )
  assert.match(
    grouped,
    /\.fd-record-page-aside \{[\s\S]*?margin: var\(--faifo-gap-section\) var\(--faifo-page-padding-x\) var\(--faifo-gap-section\) 0;[\s\S]*?border-radius: var\(--faifo-radius-md\)/,
  )
  assert.doesNotMatch(grouped, /\.fd-app-sidebar/)
  assert.match(readFileSync('packages/faifo-design/src/styles.css', 'utf8'), /layouts\/grouped\/styles\.css/)
})

test('design system: titled tables use the shared surface inset', () => {
  const layouts = layoutCss
  const patterns = patternCss
  assert.match(layouts, /\.fd-surface\[data-padding="none"\]\[data-has-heading="true"\] \{\s*padding: 0;/)
  assert.match(
    layouts,
    /\[data-padding="none"\]\[data-has-heading="true"\]\s*>\s*\.fd-surface-head \{\s*padding: var\(--faifo-surface-inset\);\s*margin-bottom: 0;/,
  )
  assert.match(
    patterns,
    /\.fd-table-scroll\[data-pattern="data-table"\]\[data-framed="false"\][\s\S]*?width: auto;\s*margin-inline: 0/,
  )
})

test('design system: card surfaces use the shared radius scale', () => {
  const layouts = layoutCss
  const metricRule = layouts.match(/\.fd-metric\s*\{(?<body>[^}]+)\}/)?.groups?.body ?? ''
  assert.match(metricRule, /border-radius: var\(--faifo-radius-md\)/)
  assert.doesNotMatch(metricRule, /border-radius:\s*0/)
})

test('design system: application regions are square while independent objects are rounded', () => {
  const shellCss = readFileSync('packages/faifo-design/src/layouts/shell/styles.css', 'utf8')
  for (const hook of ['app-sidebar', 'app-main', 'app-right-rail']) {
    const rule = shellCss.match(new RegExp(`\\.fd-${hook}\\s*\\{(?<body>[^}]+)\\}`))?.groups?.body
    assert.match(rule ?? '', /border-radius: var\(--faifo-radius-app-region\)/)
  }

  const shell = renderToString(
    <AppShell applications={exampleApplications} sidebar="Menu" main="Content" rightRail="Context" />,
  )
  assert.match(shell, /data-has-right-rail="true"/)
  assert.match(shell, /data-ui="app-right-rail"/)
})

test('design system: application navigation shares one semantic model across breakpoints', () => {
  const navigation = renderToString(
    <AppNavigation
      id="workspace-navigation"
      label="Workspace"
      identity="Faifo"
      context="Công ty Mùa Hạ"
      menuLabel="Open workspace menu"
      closeLabel="Close workspace menu"
      groups={[
        {
          id: 'operations',
          label: 'Operations',
          items: [
            {
              id: 'orders',
              label: 'Sales orders',
              description: 'Review and fulfil',
              href: '/orders',
              leading: 'O',
              count: 7,
              active: true,
            },
            {
              id: 'reports',
              label: 'Reports',
              leading: 'R',
              expanded: true,
              children: [{ id: 'sales-report', label: 'Sales report', href: '/reports/sales' }],
            },
          ],
        },
      ]}
      footer="Signed in"
    />,
  )
  assert.match(navigation, /data-ui="app-navigation"/)
  assert.match(navigation, /data-ui="navigation-trigger"[^>]*aria-controls="workspace-navigation-drawer"/)
  assert.match(navigation, /data-open="false"/)
  assert.match(navigation, /data-ui="navigation-drawer"[^>]*id="workspace-navigation-drawer"/)
  assert.match(
    navigation,
    /data-ui="navigation-group"[^>]*aria-labelledby="workspace-navigation-drawer-operations-label"/,
  )
  assert.match(navigation, /aria-current="page"/)
  assert.match(navigation, /Review and fulfil/)
  assert.match(navigation, /data-ui="navigation-item-count"[\s\S]*7/)
  assert.match(
    navigation,
    /data-ui="navigation-branch"[^>]*name="workspace-navigation-drawer-branches"[^>]*open="true"/,
  )
  assert.match(navigation, /data-ui="navigation-branch-trigger"/)
  assert.doesNotMatch(navigation, /data-ui="navigation-branch-indicator"/)
  assert.doesNotMatch(navigation, /data-ui="navigation-branch"[^>]*data-active=/)
  assert.match(navigation, /data-ui="navigation-children"[^>]*data-level="2"/)
  assert.match(navigation, /href="\/reports\/sales"/)
  assert.match(navigation, /aria-label="Close workspace menu"/)
  assert.match(navigation, /data-ui="navigation-footer"[\s\S]*Signed in/)
  assert.doesNotMatch(navigation, /role="dialog"/)

  const navigationCss = readFileSync('packages/faifo-design/src/layouts/app-navigation/styles.css', 'utf8')
  assert.match(navigationCss, /@media \(width < 48rem\)/)
  assert.match(navigationCss, /position: fixed/)
  assert.match(navigationCss, /var\(--faifo-layer-dialog\)/)
  const packageJson = JSON.parse(readFileSync('packages/faifo-design/package.json', 'utf8')) as {
    exports: Record<string, unknown>
  }
  assert.equal(packageJson.exports['./runtime/auto.js'], './dist/runtime/auto.js')
})

test('design system: breadcrumbs expose linked ancestors and one current location', () => {
  const breadcrumbs = renderToString(
    <Breadcrumbs
      label="Current location"
      items={[{ label: 'Workspace', href: '/' }, { label: 'Sales', href: '/sales' }, { label: 'Orders' }]}
    />,
  )
  assert.match(breadcrumbs, /data-ui="breadcrumbs"[^>]*aria-label="Current location"/)
  assert.match(breadcrumbs, /data-ui="breadcrumb"[\s\S]*href="\/"/)
  assert.match(breadcrumbs, /href="\/sales"/)
  assert.match(breadcrumbs, /aria-current="page"[^>]*>[^<]*<!--k\[-->Orders/)

  const collapsed = renderToString(
    <Breadcrumbs
      label="Current location"
      overflowLabel="Show intermediate locations"
      maxItems={3}
      items={[
        { label: 'Workspace', href: '/' },
        { label: 'Sales', href: '/sales' },
        { label: 'South', href: '/sales/south' },
        { label: 'Orders' },
      ]}
    />,
  )
  assert.match(collapsed, /data-ui="breadcrumb-overflow"/)
  assert.match(collapsed, /aria-label="Show intermediate locations"/)
  assert.match(collapsed, /data-ui="breadcrumb-overflow-list"[\s\S]*href="\/sales"/)
})

test('design system: headers and page recipes share one identity contract', () => {
  const header = renderToString(
    <PageHeader
      eyebrow="Sales"
      title="Orders"
      status={<Badge label="Live" tone="positive" />}
      actions={<Button label="Create" />}
      meta="Updated now"
    />,
  )
  assert.match(header, /data-ui="page-header"[^>]*data-faifo-page-identity="header"/)
  assert.match(header, /data-ui="page-title-row"[^>]*data-faifo-page-identity="title-row"/)
  assert.match(header, /data-ui="page-status"[^>]*data-faifo-page-identity="status"/)

  const page = renderToString(<Page context="Sales / Orders" title="Orders" body="Order rows" />)
  assert.match(page, /data-ui="page-context"[^>]*data-faifo-page-identity="context"/)
  assert.match(page, /data-ui="page-body"[^>]*>[\s\S]*Order rows/)
})

test('design system: card collections cover adaptive, content and board cards', () => {
  const cards = renderToString(
    <CardGrid
      items={[{ id: 'crm', title: 'CRM' }]}
      id={(item) => item.id}
      card={(item) => (
        <ContentCard
          eyebrow="Module"
          title={item.title}
          leading="C"
          status={<Badge label="Ready" tone="positive" />}
          body="Customer operations"
          tone="raised"
          padding="compact"
        />
      )}
    />,
  )
  assert.match(cards, /data-ui="card-grid"/)
  assert.doesNotMatch(cards, /data-minimum="default"/)
  assert.match(cards, /data-ui="content-card"[^>]*data-tone="raised"[^>]*data-padding="compact"/)
  assert.match(cards, /data-ui="card-leading"[\s\S]*data-ui="card-status"/)

  const board = renderToString(
    <KanbanGrid
      rows={[{ id: 'op-1', title: 'Opportunity' }]}
      id={(row) => row.id}
      card={(row) => <KanbanCard id={row.id} title={row.title} note="Due today" selected />}
    />,
  )
  assert.match(board, /data-ui="kanban"/)
  assert.match(board, /data-ui="kanban-card"[^>]*data-key="op-1"[^>]*data-selected="true"/)
})

test('design system: data matrix owns comparison semantics without domain content', () => {
  const matrix = renderToString(
    <DataMatrix
      label="Checkpoint evidence"
      rowLabel="Checkpoint"
      title="Routine"
      summary="1 / 2"
      columns={[
        { id: 'front', label: 'Front' },
        { id: 'side', label: 'Side' },
      ]}
      rows={[
        {
          id: 'd1',
          label: 'D+1',
          description: 'Baseline',
          status: <Badge label="Complete" tone="positive" />,
          actions: <Button label="Open" size="compact" />,
          cells: { front: 'Photo A', side: 'Photo B' },
        },
      ]}
    />,
  )
  assert.match(matrix, /data-ui="data-matrix"[^>]*aria-label="Checkpoint evidence"/)
  assert.match(matrix, /<th scope="row"[^>]*data-ui="data-matrix-row-head"/)
  assert.match(matrix, /data-ui="data-matrix-cell"[^>]*>[\s\S]*Photo A/)
})

test('design system: standalone navigation items keep nested accordion groups independent', () => {
  const navigation = renderToString(
    <NavigationItem
      id="reports"
      label="Reports"
      expanded
      children={[
        {
          id: 'finance',
          label: 'Finance',
          expanded: true,
          children: [{ id: 'profit', label: 'Profit', href: '/reports/profit', active: true }],
        },
      ]}
    />,
  )
  const names = [...navigation.matchAll(/data-ui="navigation-branch"[^>]*name="([^"]+)"/g)].map(
    (match) => match[1],
  )
  assert.deepEqual(names, ['reports-root-branches', 'reports-branches'])
  assert.equal([...navigation.matchAll(/open="true"/g)].length, 2)
  assert.match(navigation, /href="\/reports\/profit"[^>]*aria-current="page"/)
})

test('design system: application navigation stays dense enough for operational menus', () => {
  const navigationCss = readFileSync('packages/faifo-design/src/layouts/app-navigation/styles.css', 'utf8')
  const itemRule =
    navigationCss.match(/:is\(\.fd-navigation-item, \.fd-navigation-branch-trigger\)\s*\{(?<body>[^}]+)\}/)
      ?.groups?.body ?? ''
  assert.match(itemRule, /min-height: var\(--faifo-sidebar-item-height\)/)
  assert.match(itemRule, /padding: var\(--faifo-space-1\) var\(--faifo-space-2\)/)
  assert.match(itemRule, /font-size: var\(--faifo-text-md\)/)
  assert.match(navigationCss, /\.fd-navigation-children[\s\S]*border-left/)
  // Without a leading icon the children do not indent past an icon column that is not there.
  const iconlessChildren =
    navigationCss.match(
      /\.fd-navigation-branch\s*> \.fd-navigation-children:not\(\s*\.fd-navigation-branch-trigger:has\(> \.fd-navigation-item-leading\) ~ \*,\s*:has\(~ \.fd-navigation-branch-trigger > \.fd-navigation-item-leading\)\s*\) \{(?<body>[^}]+)\}/,
    )?.groups?.body ?? ''
  assert.match(iconlessChildren, /padding-left: 0/)
  assert.match(iconlessChildren, /margin-left: var\(--faifo-space-2\)/)
  const leadingRule =
    navigationCss.match(/\.fd-navigation-item-leading\s*\{(?<body>[^}]+)\}/)?.groups?.body ?? ''
  assert.match(leadingRule, /width: var\(--faifo-sidebar-icon-size\)/)
  assert.match(leadingRule, /font-size: var\(--faifo-sidebar-icon-size\)/)
  assert.match(leadingRule, /line-height: 1/)

  const mobileLayer = navigationCss.match(
    /@media \(width < 48rem\) \{(?<body>[\s\S]+?)\n {2}\}\n\n {2}@keyframes/,
  )?.groups?.body
  assert.match(mobileLayer ?? '', /grid-template-columns: min\(20rem, 86vw\) minmax\(0, 1fr\)/)
  assert.match(mobileLayer ?? '', /\.fd-navigation-drawer \{\s*grid-column: 1/)
  assert.match(mobileLayer ?? '', /\.fd-navigation-backdrop \{\s*display: block;\s*grid-column: 2/)
})

test('design system: a stacked FormPage rail keeps space above its content', () => {
  assert.match(
    css,
    /@media \(max-width: 63\.9375rem\)[\s\S]*?\.fd-form-page-aside[\s\S]*?padding-top: var\(--faifo-space-5\)/,
  )
})

test('design system: operational ListPage owns one toolbar-to-result gap and an unframed result count', () => {
  const patterns = patternCss
  const rule =
    patterns.match(/\.fd-list-page\[data-variant="operational"\]\s*\.fd-list-page-body\s*\{(?<body>[^}]+)\}/)
      ?.groups?.body ?? ''
  assert.match(rule, /padding-top: var\(--faifo-gap-section\)/)
  const toolbar =
    patterns.match(
      /\.fd-list-page\[data-variant="operational"\]\s*\.fd-list-page-toolbar\s*\{(?<body>[^}]+)\}/,
    )?.groups?.body ?? ''
  assert.match(toolbar, /padding: var\(--faifo-space-3\) var\(--faifo-page-padding-x\) 0/)
  const footer =
    patterns.match(
      /\.fd-list-page\[data-variant="operational"\]\s*\.fd-list-page-footer\s*\{(?<body>[^}]+)\}/,
    )?.groups?.body ?? ''
  assert.match(footer, /border: 0/)
  assert.match(footer, /background: transparent/)
  const mobile = readFileSync('packages/faifo-design/src/patterns/list-page/responsive.css', 'utf8')
  assert.match(mobile, /padding: var\(--faifo-space-3\) var\(--faifo-page-padding-x\) 0/)
  assert.match(mobile, /\.fd-list-page-footer\s*\{\s*padding: 0/)
})

test('design system: canonical page titles share one dense hierarchy', () => {
  const patterns = patternCss
  const kinds = ['list-page', 'record-page', 'form-page', 'dashboard-page', 'board-page']
  for (const kind of kinds) {
    const hook = `${kind}-title`
    const rule = patterns.match(new RegExp(`\\.fd-${hook}\\s*\\{(?<body>[^}]+)\\}`))?.groups?.body
    assert.match(rule ?? '', /font-size: var\(--faifo-page-title-size\)/, hook)
    assert.match(rule ?? '', /margin: 0/, hook)
    assert.match(rule ?? '', /line-height: var\(--faifo-page-title-line\)/, hook)

    const heading = patterns.match(new RegExp(`\\.fd-${kind}-heading\\s*\\{(?<body>[^}]+)\\}`))?.groups?.body
    assert.match(heading ?? '', /gap: var\(--faifo-space-1\)/, `${kind}-heading`)

    // Operational list pages may carry one muted guidance line below the title;
    // other page identities stay compact and do not expose that hook.
    if (kind === 'list-page') {
      assert.match(patterns, new RegExp(`\\.fd-${kind}-description`), `${kind}-description`)
    } else {
      assert.doesNotMatch(patterns, new RegExp(`\\.fd-${kind}-description`), `${kind}-description`)
    }
  }
})

test('design system: list command forms own a full row without changing inline actions', () => {
  const html = renderToString(
    <ListChrome
      commands={<Field id="command-date" name="date" label="Date" type="date" layout="inline" />}
    />,
  )
  assert.match(html, /data-ui="list-commands"/)
  assert.match(html, /data-layout="inline"/)
  assert.doesNotMatch(html, /data-ui="list-actions"/)
  assert.doesNotMatch(renderToString(<ListChrome />), /data-ui="list-commands"/)
})

test('design system: page titles share the desktop and compact identity scale', () => {
  const tokens = readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8')
  assert.match(tokens, /--faifo-text-xl: 1\.25rem;/)
  assert.match(tokens, /--faifo-line-xl: 1\.5rem;/)
  assert.deepEqual(
    [...css.matchAll(/--faifo-page-title-size: ([^;]+);/g)].map((match) => match[1]),
    ['var(--faifo-text-2xl)', '1rem'],
  )
  assert.match(tokens, /--faifo-page-title-line: var\(--faifo-leading-tight\);/)
  assert.doesNotMatch(patternCss, /--faifo-page-title-size:/)

  const identity = css.match(/\[data-faifo-page-identity="title"\]\s*\{(?<body>[^}]+)\}/)?.groups?.body
  assert.match(identity ?? '', /font-size: var\(--faifo-page-title-size\)/)

  // `Page` included: no pattern gives its title another size at any width.
  const titleHook =
    /\.fd-(?:page|list-page|record-page|form-page|dashboard-page|board-page)-title|\[data-faifo-page-identity="title"\]/
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!titleHook.test(selector ?? '')) continue
    for (const [declaration] of (body ?? '').matchAll(/font-size:[^;]+/g)) {
      assert.equal(declaration, 'font-size: var(--faifo-page-title-size)', selector?.trim())
    }
  }
})

test('design system: responsive control dimensions are owned by tokens', () => {
  // Components consume responsive size tokens; module-local media rules must not
  // invent button/input heights. Navigation touch targets remain separate.
  const touchRow =
    /\.fd-(?:navigation-(?:item|branch-trigger|trigger)|menu-item|ft-selection-target|[\w-]+-context|global-search)(?![\w-])/
  const control =
    /\.fd-action|\b(?:button|summary|select|input)\b|-(?:trigger|toggle|close|remove|submit|action)(?![\w-])/
  const size = /^(?:min-|max-)?(?:height|width|block-size|inline-size)$/
  for (const path of globSync('packages/faifo-design/src/**/*.css')) {
    if (path.includes('/catalogue/')) continue
    const source = readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    for (const media of source.matchAll(/@media \(max-width:[^{]+\{/g)) {
      let depth = 1
      let end = (media.index ?? 0) + media[0].length
      const start = end
      while (depth > 0 && end < source.length) {
        if (source[end] === '{') depth++
        else if (source[end] === '}') depth--
        end++
      }
      for (const [, selector = '', body = ''] of source
        .slice(start, end - 1)
        .matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        for (const declaration of body.split(';')) {
          const [property = '', value = ''] = declaration.split(':').map((part) => part.trim())
          if (!size.test(property) || touchRow.test(selector)) continue
          const where = `${path}: ${selector.replace(/\s+/g, ' ').trim()} { ${property}: ${value} }`
          assert.ok(!/--faifo-touch-target|2\.75rem/.test(value), where)
          assert.ok(!/\.fd-action/.test(selector) || !/height|block-size/.test(property), where)
          assert.ok(!control.test(selector) || !/rem|px/.test(value), where)
        }
      }
    }
  }
})

test('design system: canonical page headers share compact responsive padding', () => {
  const patterns = patternCss
  const compactPadding =
    /padding: var\(--faifo-(?:space-4|gap-section)\) var\(--faifo-page-padding-x\) var\(--faifo-space-3\)/g
  assert.equal((patterns.match(compactPadding) ?? []).length >= 4, true)
})

test('design system: compact operational pages share one header band at every width', () => {
  const shell = readFileSync('packages/faifo-design/src/patterns/page-shell/styles.css', 'utf8')
  const compact = shell.match(
    /:where\(\[data-faifo-design\]\[data-density="compact"\]\)\s+\[data-variant="operational"\]\s+> :is\(\[data-faifo-page-identity="header"\], \.fd-record-page-header\) \{\s+padding-block: var\(--faifo-space-2\);\s+\}/u,
  )
  assert.ok(compact, 'page-shell owns the compact operational header padding')
  // Declared after the mobile reflow, so the compact band holds below 42rem too.
  assert.ok(compact.index! > shell.indexOf('@media (max-width: 42rem)'))
  // One owner: no pattern re-declares the band per kind, and the list no longer
  // overrides it with a more specific operational padding.
  assert.doesNotMatch(patternCss, /\[data-density="compact"\]\)[^{]*-page-header"\]\s*\{/u)
  assert.doesNotMatch(
    patternCss,
    /\.fd-list-page\[data-variant="operational"\]\s+\.fd-list-page-header\s*\{[^}]*padding/u,
  )

  // The shared rule selects a direct child, so every operational page must render its header there.
  const pages = {
    'list-page': <ListPage variant="operational" context="Front office" title="Stays" body="Rows" />,
    'record-page': <RecordPage variant="operational" context="Front office" title="Check-out" body="Folio" />,
    'dashboard-page': (
      <WorkspacePage
        variant="operational"
        layout="flow"
        context="Front office"
        title="Front desk"
        body="Queues"
      />
    ),
    'board-page': (
      <WorkspacePage
        variant="operational"
        layout="canvas"
        context="Front office"
        title="Tape chart"
        body="Rooms"
      />
    ),
  }
  for (const [kind, page] of Object.entries(pages)) {
    assert.match(
      renderToString(page).replace(/<!--[\s\S]*?-->/gu, ''),
      new RegExp(
        `data-ui="${kind}" class="fd-${kind}"[^>]*data-variant="operational"[^>]*><div data-ui="${kind}-context" class="fd-${kind}-context"[^>]*>Front office</div><header data-ui="${kind}-header"`,
        'u',
      ),
      kind,
    )
  }
})

test('design system: a flow workspace toolbar sits on the page gutter', () => {
  const toolbar = patternCss.match(
    /\.fd-dashboard-page\[data-variant="operational"\]\s+\.fd-dashboard-page-toolbar \{\s+padding: var\(--faifo-space-3\) var\(--faifo-page-padding-x\) 0;/u,
  )
  assert.ok(toolbar, 'operational flow toolbar is inset like the list toolbar')
  assert.match(
    patternCss,
    /\[data-density="compact"\]\)\s+\.fd-dashboard-page\[data-variant="operational"\]\s+\.fd-dashboard-page-toolbar \{\s+padding-top: var\(--faifo-space-2\);/u,
  )
})

test('design system: light page surfaces use component roles without changing the palette', () => {
  const tokens = readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8')
  const patterns = patternCss
  assert.match(
    tokens,
    /--faifo-page-chrome-bg: light-dark\(var\(--faifo-page-bg\), var\(--faifo-panel-bg\)\)/,
  )
  assert.match(tokens, /--faifo-page-content-bg: var\(--faifo-page-bg\)/)
  assert.match(tokens, /--faifo-table-bg: light-dark\(var\(--faifo-panel-bg\), transparent\)/)
  for (const kind of ['list-page', 'record-page', 'form-page', 'dashboard-page', 'board-page']) {
    for (const region of ['context', 'header']) {
      const rule = patterns.match(
        new RegExp(
          `\\.fd-${kind}\\[data-variant="operational"\\]\\s*\\.fd-${kind}-${region}\\s*\\{([^}]+)\\}`,
        ),
      )?.[1]
      assert.match(rule ?? '', /background: var\(--faifo-page-chrome-bg\)/, `${kind}-${region}`)
    }
  }
  for (const kind of ['record-page', 'form-page']) {
    const rule = patterns.match(new RegExp(`\\.fd-${kind}-body\\s*\\{([^}]+)\\}`))?.[1]
    assert.match(rule ?? '', /background: var\(--faifo-page-content-bg\)/, `${kind}-body`)
  }
  assert.match(patterns, /\.fd-form-page-aside\s*\{[^}]*background: var\(--faifo-panel-bg-subtle\)/)
  assert.doesNotMatch(patterns, /\.fd-form-page-body \.fd-surface\s*\{[^}]*background: transparent/)
})

test('design system: workspace canvas stays grey between independent white surfaces', () => {
  const patterns = patternCss
  const layouts = layoutCss
  for (const hook of ['dashboard-page', 'dashboard-page-body', 'board-page']) {
    const rule = patterns.match(new RegExp(`\\.fd-${hook}\\s*\\{([^}]+)\\}`))?.[1]
    assert.match(rule ?? '', /background: var\(--faifo-page-bg\)/, hook)
    assert.doesNotMatch(rule ?? '', /background: var\(--faifo-page-content-bg\)/, hook)
  }
  for (const hook of ['surface', 'content-card', 'metric']) {
    const rule = layouts.match(new RegExp(`\\.fd-${hook}\\s*\\{([^}]+)\\}`))?.[1]
    assert.match(rule ?? '', /background: var\(--faifo-panel-bg\)/, hook)
  }
})

test('design system: stacked tables own labels and release fixed desktop row heights', () => {
  const props = {
    columns: [{ key: 'name', label: 'Display name', cell: (row: { name: string }) => row.name }],
    rows: [{ name: 'Example' }],
    id: (row: { name: string }) => row.name,
  }
  const stacked = renderToString(<DataTable {...props} responsive="stack" />)
  const scrolling = renderToString(<DataTable {...props} />)
  assert.match(stacked, /data-responsive="stack"/)
  assert.match(stacked, /data-label="Display name"/)
  assert.match(scrolling, /data-responsive="scroll"/)
  assert.doesNotMatch(scrolling, /data-label=/)
  for (const hook of ['row', 'cell']) {
    assert.match(css, new RegExp(`\\[data-responsive="stack"\\]\\s+\\.fd-${hook}\\s*\\{[^}]*height: auto`))
  }
})

test('design system: stacked table rules outrank the table rules they replace', () => {
  const tableCss = readFileSync('packages/faifo-design/src/patterns/data-table/styles.css', 'utf8')
  const pattern = '.fd-table-scroll[data-pattern="data-table"]'
  // Scoped to the stack flag alone, a rule loses to the pattern-scoped table rule for
  // the same hook: cells kept their fixed row height and drew over the next row.
  const stack = tableCss.slice(tableCss.indexOf('@media (max-width: 47.9375rem)'))
  const selectors = [...stack.matchAll(/([^{}]+)\{[^{}]*\}/g)].map(([, selector = '']) => selector)
  assert.ok(selectors.length > 10)
  for (const selector of selectors.flatMap((list) => list.split(/,(?![^(]*\))/))) {
    assert.ok(selector.includes(`${pattern.slice(0, -1)}][data-responsive="stack"]`), selector.trim())
  }
  // No other stylesheet restyles a stacked table behind the pattern's back.
  for (const path of globSync('packages/faifo-design/src/**/*.css')) {
    if (path.endsWith('data-table/styles.css') || path.includes('faifo-table')) continue
    // `:not(...)` only keeps a rule off stacked tables, so it is not a restyle.
    assert.doesNotMatch(readFileSync(path, 'utf8'), /(?<!:not\()\[data-responsive="stack"\]/, path)
  }
  // With selection the first cell is the checkbox, so the row's title is the cell after it.
  assert.match(stack, /\.fd-select-cell\s+\+\s+\.fd-cell::before \{\s*display: none;/)
})

test('design system: a list toolbar wraps on a phone instead of pushing facets off screen', () => {
  const chrome = readFileSync('packages/faifo-design/src/patterns/list-chrome/styles.css', 'utf8')
  const phone = chrome.slice(chrome.indexOf('@media (max-width: 47.9375rem)'))
  assert.match(chrome, /\[data-row="query"\] \{\s*flex-wrap: wrap;/)
  assert.match(phone, /\.fd-list-search \{\s*flex-basis: 100%;/)
  assert.match(phone, /\[data-row="filters"\] \{\s*flex: 1 1 100%;/)
  // The last line starts with the actions and ends with the pager, and wraps rather than overflowing.
  assert.match(phone, /\[data-row="meta"\] \{\s*flex: 1 1 100%;\s*flex-wrap: wrap;/)
  assert.match(phone, /\[data-row="meta"\]\s*> \.fd-pager-bar \{\s*margin-left: auto;/)
  // A pager button is as tall as the controls beside it, which grow on a phone.
  assert.match(chrome, /\.fd-pager-link,[^{]*\.fd-pager-page \{[^}]*height: var\(--faifo-control-height\);/)
  // No other stylesheet lays out the toolbar rows: a second phone layout once moved the pager above the facets.
  for (const path of globSync('packages/faifo-design/src/**/*.css')) {
    if (path.endsWith('list-chrome/styles.css')) continue
    assert.doesNotMatch(readFileSync(path, 'utf8'), /\.fd-list-chrome-row/, path)
  }
})

test('design system: a list toolbar folds its filters into one disclosure on a phone', () => {
  const facets = [{ id: 'all', label: 'All', href: '/orders', active: true }]
  // Hydration markers sit between every element; the order of the elements is what matters here.
  const folded = renderToString(
    <ListChrome
      search={{ action: '/orders', name: 'q' }}
      filterMenus={<span>menus</span>}
      facets={facets}
      filtersToggle={{ label: 'Filters', count: 2 }}
      pager={{ summary: '1-25 of 148' }}
    />,
  ).replace(/<!--k\[?-->/g, '')
  assert.match(folded, /data-ui="list-chrome"[^>]*data-filters="collapsible"/)
  assert.match(
    folded,
    /<details data-ui="list-filters" class="fd-list-filters" data-active="true"><summary data-ui="list-filters-toggle" class="fd-list-filters-toggle" role="button">Filters<span data-ui="list-filters-count" class="fd-list-filters-count">2<\/span><\/summary><div data-ui="list-chrome-row" class="fd-list-chrome-row" data-row="filters">[\s\S]*data-ui="list-facets"[\s\S]*<\/details>[\s\S]*data-ui="pager-bar"/,
  )
  const idle = renderToString(<ListChrome facets={facets} filtersToggle={{ label: 'Filters' }} />)
  assert.doesNotMatch(idle, /"list-filters" data-active|list-filters-count/)
  // Without filters there is nothing to fold, and without the option nothing changes.
  assert.doesNotMatch(
    renderToString(<ListChrome filtersToggle={{ label: 'Filters' }} />),
    /list-filters|data-filters/,
  )
  assert.doesNotMatch(renderToString(<ListChrome facets={facets} />), /list-filters|data-filters/)

  const chrome = readFileSync('packages/faifo-design/src/patterns/list-chrome/styles.css', 'utf8')
  const wide = chrome.slice(
    chrome.indexOf('@media (min-width: 48rem)'),
    chrome.indexOf('@media (max-width: 47.9375rem)'),
  )
  // Wide screens keep the filters in the row; a browser without ::details-content keeps the toggle.
  assert.match(
    wide,
    /@supports selector\(::details-content\) \{[\s\S]*\.fd-list-filters-toggle \{\s*display: none;/,
  )
  assert.match(wide, /\.fd-list-filters::details-content \{\s*content-visibility: visible;/)
  const phone = chrome.slice(chrome.indexOf('@media (max-width: 47.9375rem)'))
  assert.match(
    phone,
    /\[data-filters="collapsible"\]\s*\.fd-list-chrome-row\[data-row="tail"\] \{\s*display: contents;/,
  )
  assert.match(phone, /\[data-filters="collapsible"\]\s*\.fd-list-search \{\s*flex: 1 1 8rem;/)
  assert.match(
    phone,
    /\.fd-list-filters\s*> \[data-row="filters"\] \{\s*position: absolute;\s*z-index: var\(--faifo-layer-menu\);/,
  )
})

test('design system: a header folds a secondary action into its overflow menu on a phone', () => {
  const html = renderToString(
    <>
      <ActionMenu
        id="more"
        label="More"
        items={[
          { id: 'create', label: 'Create', href: '/new', viewport: 'phone' },
          { id: 'rule', kind: 'separator' },
          { id: 'archive', label: 'Archive', href: '/archive' },
        ]}
      />
      <Button label="Create" viewport="wide" />
    </>,
  ).replace(/<!--k\[?-->/g, '')
  assert.match(html, /<a data-ui="menu-item" class="fd-menu-item" data-viewport="phone"[^>]*href="\/new"/)
  assert.doesNotMatch(
    html.match(/<a data-ui="menu-item" class="fd-menu-item"[^>]*href="\/archive"/)?.[0] ?? '',
    /data-viewport/,
  )
  assert.match(
    html,
    /<button[^>]*data-ui="action"[^>]*data-viewport="wide"|<button[^>]*data-viewport="wide"[^>]*data-ui="action"/,
  )
  const css = (path: string) => readFileSync(`packages/faifo-design/src/${path}`, 'utf8')
  for (const [path, hook] of [
    ['primitives/actions/styles.css', 'action'],
    ['interactions/menu/styles.css', 'menu-item'],
  ]) {
    assert.match(
      css(path),
      new RegExp(
        `@media \\(max-width: 47\\.9375rem\\) \\{\\s*:where\\(\\[data-faifo-design\\]\\) \\.fd-${hook}\\[data-viewport="wide"\\][,\\s][^{]*\\{\\s*display: none;`,
      ),
      path,
    )
    assert.match(
      css(path),
      new RegExp(
        `@media \\(min-width: 48rem\\) \\{\\s*:where\\(\\[data-faifo-design\\]\\) \\.fd-${hook}\\[data-viewport="phone"\\][,\\s][^{]*\\{\\s*display: none;`,
      ),
      path,
    )
  }
  // The folded item leads the panel; on a wide screen its separator goes with it instead of opening the panel.
  assert.match(html, /href="\/new"[^>]*>(?:(?!<a ).)*<\/a><hr data-ui="menu-separator"/)
  const wide = css('interactions/menu/styles.css').slice(
    css('interactions/menu/styles.css').indexOf('@media (min-width: 48rem) {'),
  )
  assert.match(
    wide,
    /^[^}]*\[data-viewport="phone"\]:first-child\s+\+ \.fd-menu-separator,[^}]*\.fd-menu-separator:has\(\+ \.fd-menu-item\[data-viewport="phone"\]:last-child\) \{\s*display: none;/,
  )
  // Every operational page, not only a list, gives the primary action the room left beside the menu.
  const phone = css('patterns/page-shell/styles.css').slice(
    css('patterns/page-shell/styles.css').indexOf('@media (max-width: 42rem)'),
  )
  assert.match(
    phone,
    /\[data-variant="operational"\]\s*\[data-faifo-page-identity="actions"\]\s*\.fd-action\[data-variant="primary"\] \{\s*flex: 1 1 auto;/,
  )
})

test('design system: short table values do not break across lines', () => {
  const tableCss = readFileSync('packages/faifo-design/src/patterns/data-table/styles.css', 'utf8')
  const rule = tableCss.match(/\.fd-cell:is\(([^)]*)\),[^{]*\.fd-badge \{([^}]*)\}/)
  assert.ok(rule, 'one rule covers the short kinds and badges')
  for (const kind of ['status', 'date', 'identifier', 'number', 'currency', 'person']) {
    assert.match(rule[1] ?? '', new RegExp(`\\[data-kind="${kind}"\\]`), kind)
  }
  assert.match(rule[2] ?? '', /white-space: nowrap;\s*overflow-wrap: normal;/)
  // The column widths the API offers are drawn, not ignored.
  for (const width of ['narrow', 'medium', 'wide']) {
    assert.match(tableCss, new RegExp(`\\.fd-col\\[data-width="${width}"\\] \\{`), width)
  }
})

test('design system: operational tables expose sort, selection, grouping and row navigation', () => {
  type Row = { id: string; customer: string; total: string; state: string }
  const rows: Row[] = [
    { id: 'SO-1042', customer: 'Công ty Ánh Dương', total: '18.450.000 ₫', state: 'Ready' },
    { id: 'SO-1041', customer: 'Khách sạn Mùa Hạ', total: '6.800.000 ₫', state: 'Review' },
  ]
  const table = renderToString(
    <DataTable
      caption="Orders"
      rows={[] as Row[]}
      id={(row) => row.id}
      responsive="stack"
      gutter="compact"
      rowHref={(row) => `#${row.id}`}
      selection={{ selectedIds: ['SO-1042'] }}
      groups={[
        {
          id: 'ready',
          label: 'Ready to invoice',
          count: 2,
          rows,
          pager: { label: '2 shown', nextHref: '#next' },
        },
      ]}
      columns={[
        {
          key: 'id',
          label: 'Order',
          cell: (row) => row.id,
          priority: 'primary',
          sort: { href: '#sort', direction: 'descending' },
        },
        { key: 'customer', label: 'Customer', cell: (row) => row.customer },
        { key: 'total', label: 'Total', cell: (row) => row.total, align: 'end', hidden: true },
      ]}
    />,
  )
  assert.match(table, /data-ui="select-all"/)
  assert.match(table, /data-ui="row-select"[^>]*value="SO-1042"[^>]*checked/)
  assert.match(table, /data-ui="sort-link"[^>]*href="#sort"/)
  assert.match(table, /aria-sort="descending"/)
  assert.match(table, /data-ui="group-row"[^>]*data-group="ready"/)
  assert.match(table, /data-ui="group-count"[^>]*>[\s\S]*2/)
  assert.match(table, /data-ui="group-pager"[\s\S]*2 shown/)
  assert.equal([...table.matchAll(/data-ui="row-link"/g)].length, rows.length)
  assert.doesNotMatch(table, /data-ui="(?:row-actions|cell-actions|col-config)"/)
  assert.doesNotMatch(table, /data-col="table-actions"/)
  assert.doesNotMatch(table, /data-col="total"/)

  const selectRule =
    [...patternCss.matchAll(/\.fd-select-cell\s*\{(?<body>[^}]+)\}/g)]
      .map((match) => match.groups?.body ?? '')
      .find((body) => body.includes('padding:')) ?? ''
  assert.match(selectRule, /min-width: 3\.5rem/)
  assert.match(selectRule, /padding: var\(--faifo-space-1-5\) var\(--faifo-space-3\)/)
})

test('design system: grouped FaifoTable pages each leaf without dropping later rows', () => {
  const firstGroup = faifoTableGroupedDemoConfig.groups?.[0]
  assert.ok(firstGroup)
  const html = renderToString(
    createFaifoTableView({
      id: 'paged-grouped-table',
      config: {
        ...faifoTableGroupedDemoConfig,
        manager: { listFunction: 'orders.list', pageSize: 1 },
        groups: [{ ...firstGroup, count: 2, rows: firstGroup.rows?.slice(0, 1), offset: 0 }],
      },
    }).view(),
  )
  assert.match(html, /data-ui="ft-group-pager"[\s\S]*?1–1 \/ 2/)
  assert.match(html, /data-ui="ft-pager-button"[^>]*data-direction="prev"[^>]*disabled/)
  assert.match(html, /data-ui="ft-pager-button"[^>]*data-direction="next"/)
  assert.match(css, /\.fd-ft-group-pager td\s*\{[^}]*padding: var\(--faifo-space-2\)/)
})

test('design system: ListChrome assembles URL-driven collection controls', () => {
  const chrome = renderToString(
    <ListChrome
      search={{ action: '/orders', value: 'Mùa Hạ', hidden: { state: 'ready' } }}
      facets={[
        { id: 'all', label: 'All', href: '/orders', active: true, count: 148 },
        { id: 'review', label: 'Review', href: '/orders?state=review', count: 7 },
      ]}
      views={[
        { id: 'table', label: 'Table', href: '/orders?view=table', active: true },
        { id: 'kanban', label: 'Kanban', href: '/orders?view=kanban' },
      ]}
      sort={{
        action: '/orders',
        choices: [
          { value: 'date-desc', label: 'Newest first', selected: true },
          { value: 'total-desc', label: 'Largest total' },
        ],
      }}
      status="148 orders"
      actions={<Button label="Create" variant="primary" />}
      bulk={{
        selectedCount: 2,
        summary: '2 selected',
        clearHref: '/orders',
        actions: [{ id: 'export', label: 'Export', name: 'intent', value: 'export' }],
      }}
      pager={{
        summary: 'Showing 1-25 of 148',
        nextHref: '/orders?page=2',
        pages: [{ label: '1', href: '/orders', active: true }],
      }}
    />,
  )
  assert.match(chrome, /data-ui="list-chrome"/)
  assert.match(chrome, /data-ui="list-search"[^>]*role="search"/)
  assert.match(chrome, /type="hidden" name="state" value="ready"/)
  assert.match(chrome, /data-ui="list-facet"[^>]*data-active="true"/)
  assert.match(chrome, /data-ui="list-view"[^>]*data-active="true"/)
  assert.match(chrome, /data-ui="list-sort-select"/)
  assert.match(chrome, /data-ui="bulk-actions"[^>]*data-has-selection="true"/)
  assert.match(chrome, /data-ui="pager-bar"/)
  assert.match(chrome, /data-ui="pager-link"[^>]*rel="next"/)
  assert.match(
    chrome,
    /data-row="query"[\s\S]*data-ui="list-search"[\s\S]*data-row="tail"[\s\S]*data-row="filters"[\s\S]*data-ui="list-facets"[\s\S]*data-ui="pager-bar"/,
  )
  assert.doesNotMatch(renderToString(<ListChrome />), /data-row="query"[\s\S]*data-ui="list-search"/)
  const patterns = patternCss
  // Search, filters and pager share a line while they fit; otherwise a whole group wraps.
  assert.match(patterns, /\[data-row="query"\] \{\s*flex-wrap: wrap;\s*align-items: center/)
  assert.match(patterns, /\.fd-list-search \{\s*display: flex;\s*flex: 1 1 16rem/)
  assert.match(patterns, /max-width: 32rem/)
  assert.match(patterns, /\[data-row="filters"\] \{\s*flex: 0 1 auto;\s*min-width: 0/)
  assert.match(patterns, /\[data-row="tail"\] \{[^}]*flex: 1 1 auto;\s*flex-wrap: wrap;/)
  assert.match(patterns, /\[data-row="meta"\] \{\s*flex: 0 0 auto/)
  assert.match(patterns, /\.fd-pager-bar \{\s*display: flex;\s*flex-wrap: nowrap/)
  assert.match(patterns, /\.fd-bulk-actions:not\(\[data-has-selection="true"\]\) \{\s*display: none/)
})

test('design system: a ListChrome query slot leads the row and keeps views and actions level with its search bar', () => {
  const views = [
    { id: 'table', label: 'Table', href: '/orders?view=table', active: true },
    { id: 'cards', label: 'Cards', href: '/orders?view=cards' },
  ]
  const chrome = renderToString(
    <ListChrome
      query={
        <div data-ui="search-filter" class="fd-search-filter">
          Search orders
        </div>
      }
      search={{ action: '/orders' }}
      views={views}
      actions={<Button label="Edit saved filter" />}
    />,
  )
  assert.match(
    chrome,
    /data-row="query" data-query="slot"[\s\S]*?data-ui="list-query"[\s\S]*?data-ui="search-filter"[\s\S]*data-row="tail"[\s\S]*data-ui="list-view-switch"[\s\S]*data-ui="list-actions"/,
  )
  // The slot replaces the plain search form rather than adding a second search.
  assert.doesNotMatch(chrome, /data-ui="list-search"/)
  const plain = renderToString(<ListChrome search={{ action: '/orders' }} views={views} />)
  assert.match(plain, /data-ui="list-search"/)
  assert.doesNotMatch(plain, /data-query|list-query/)
  // Only the slot changes the row: it aligns to the top (the expanded search filter is two rows tall),
  // the slot takes the free width up to the search filter's own cap, and the tail keeps its width and
  // ends the row (growing too, it took half the free width and pushed the filter's tools to a second line).
  assert.match(patternCss, /\[data-row="query"\]\[data-query="slot"\] \{\s*align-items: flex-start;/)
  assert.match(
    patternCss,
    /\.fd-list-query \{\s*flex: 1 1 32rem;\s*min-inline-size: min\(100%, 20rem\);\s*max-inline-size: 48rem;/,
  )
  assert.match(
    patternCss,
    /\[data-query="slot"\]\s*> \.fd-list-chrome-row\[data-row="tail"\] \{[^}]*flex: 0 1 auto;\s*margin-inline-start: auto;/,
  )
  // On a phone the tail takes its own full line again, as without the slot.
  assert.match(
    patternCss,
    /@media \(max-width: 47\.9375rem\)[\s\S]*\[data-query="slot"\]\s*> \.fd-list-chrome-row\[data-row="tail"\] \{\s*flex: 1 1 100%;\s*margin-inline-start: 0;/,
  )
})

test('design system: a pager step that reaches the end stays the same link, disabled and out of the tab order', () => {
  // A runtime that pages in place renders the pager again. The step the reader used must stay the node it
  // was, or the focus on it falls to the page.
  const pager = (nextHref: string | null) => (
    <PagerBar
      label="Pages"
      summary="21–40 / 60"
      previousHref="/list?page=1"
      nextHref={nextHref}
      nextLabel="Next page"
    />
  )
  const container = testDocument.createElement('div')
  const root = createRoot(domHost(testDocument as never), container as never)
  const step = () => container.querySelectorAll('a[data-ui]')[1]
  const read = (names: string[]) => names.map((name) => step()?.getAttribute(name) ?? null)
  const names = ['href', 'rel', 'role', 'aria-disabled', 'tabindex', 'data-disabled', 'aria-label']
  root.render(pager('/list?page=3'))
  const used = step()
  assert.deepEqual(read(names), ['/list?page=3', 'next', null, null, null, null, 'Next page'])
  root.render(pager(null))
  assert.equal(step(), used, 'the step is the node it was')
  assert.deepEqual(read(names), [null, null, 'link', 'true', '-1', 'true', 'Next page'])
  // Paged back, it leads on again.
  root.render(pager('/list?page=3'))
  assert.equal(step(), used)
  assert.deepEqual(read(names), ['/list?page=3', 'next', null, null, null, null, 'Next page'])
  // The server renders the end alike: a disabled link with no address to follow.
  assert.equal(
    renderToString(pager(null)).match(
      /<a data-ui="pager-link" class="fd-pager-link"[^>]*aria-label="Next page"[^>]*>/,
    )?.[0],
    '<a data-ui="pager-link" class="fd-pager-link" data-disabled="true" role="link" aria-disabled="true" tabindex="-1" aria-label="Next page">',
  )
})

test('design system: FormPage does not nest a second main landmark inside AppShell', () => {
  const html = renderToString(
    <AppShell
      applications={exampleApplications}
      sidebar="Menu"
      main={<FormPage title="Supplier" body="Partner fields" aside="Record facts" />}
    />,
  )
  assert.equal([...html.matchAll(/<main\b/g)].length, 1)
  assert.match(
    html,
    /<div data-ui="form-page-body" class="fd-form-page-body">[\s\S]*Partner fields[\s\S]*<\/div>/,
  )
})

test('design system: RecordPage renders a record surface rather than the form compatibility hook', () => {
  const recordPage = renderToString(
    <RecordPage
      variant="operational"
      context="Customers / CUS-0042"
      title="Mùa Hạ Riverside"
      actions={<Button label="Edit" />}
      body="Record fields"
      aside="Record facts"
      asideLabel="Customer context"
    />,
  )
  assert.match(recordPage, /<section data-ui="record-page" class="fd-record-page"[^>]*data-pattern="record"/)
  assert.match(recordPage, /data-ui="record-page-title-row"[\s\S]*?data-ui="record-page-actions"/)
  assert.match(recordPage, /data-ui="record-page-layout"[\s\S]*?data-ui="record-page-aside"/)
  assert.doesNotMatch(recordPage, /data-ui="form-page"/)

  const preview = renderToString(
    <PageSurfacePreview
      kind="record"
      state="baseline"
      lang="vi"
      theme="light"
      tab="details"
      aside
      controls
    />,
  )
  assert.match(preview, /data-ui="record-page"/)
  assert.doesNotMatch(preview, /data-ui="form-page"/)
})

test('design system: form rows collapse while a lone switch keeps its label beside it', () => {
  const tokens = readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8')
  assert.match(tokens, /--faifo-gap-form-column: var\(--faifo-space-6\)/)
  assert.match(tokens, /--faifo-gap-form-row: var\(--faifo-space-4\)/)
  const primitives = primitiveCss
  assert.match(primitives, /grid-template-columns: minmax\(0, min\(35%, 9rem\)\) minmax\(0, 1fr\)/)
  const patterns = patternCss
  for (const source of [patterns]) {
    assert.match(source, /@media \(max-width: 47\.9375rem\)/)
    assert.match(source, /grid-template-columns: minmax\(0, 1fr\)/)
  }
  // A full-row field no longer aligns a label track with the half-row fields: every label stacks.
  assert.doesNotMatch(patterns, /min\(9rem, calc\(\(100% - var\(--faifo-gap-form-column\)\) \* 0\.175\)\)/)
  assert.doesNotMatch(patterns, /minmax\(5\.25rem, 6\.25rem\)/)
})

test('design system: controls preserve their native semantics and accessible state', () => {
  const button = renderToString(<Button label="Saving" variant="primary" loading />)
  assert.match(button, /^<button/)
  assert.match(button, /aria-busy="true"/)
  assert.match(button, /disabled/)
  assert.match(button, /data-ui="action-spinner"/)

  const field = renderToString(
    <Field
      id="slug"
      name="slug"
      label="Slug"
      value="Not valid"
      help="Lowercase only"
      error="Use lowercase letters"
    />,
  )
  assert.match(field, /for="slug"/)
  assert.match(field, /aria-invalid="true"/)
  assert.match(field, /aria-describedby="slug-help slug-error"/)

  const disclosure = renderToString(
    <Disclosure summary="Permission provenance" body="Managed template sales.viewer" open />,
  )
  assert.match(disclosure, /^<details/)
  assert.match(disclosure, / open/)
  assert.match(
    disclosure,
    /<summary data-ui="disclosure-summary" class="fd-disclosure-summary">[\s\S]*?Permission provenance[\s\S]*?<\/summary>/,
  )
  assert.doesNotMatch(disclosure, /disclosure-(?:label|meta)/, 'a plain summary keeps its markup')
  // Meta says what the closed line is about, beside its label and before the toggle.
  const withMeta = renderToString(
    <Disclosure summary="Sales" meta={<Badge label="View only" />} body="Orders" />,
  )
  assert.match(
    withMeta,
    /<summary data-ui="disclosure-summary" class="fd-disclosure-summary">[\s\S]*?<span data-ui="disclosure-label" class="fd-disclosure-label">[\s\S]*?Sales[\s\S]*?<span data-ui="disclosure-meta" class="fd-disclosure-meta">[\s\S]*?View only[\s\S]*?<\/summary>/,
  )
  const css = readFileSync('packages/faifo-design/src/layouts/layout/styles.css', 'utf8')
  assert.match(css, /\.fd-disclosure-label \{[^}]*flex: 1 1 auto;[^}]*min-width: 0;/)
  assert.match(css, /\.fd-disclosure-meta \{[^}]*display: inline-flex;/)
})

test('design system: fields cover operational form controls and nested groups', () => {
  const decimal = renderToString(
    <Field id="amount" name="amount" label="Amount" type="decimal" value="12.5" required />,
  )
  assert.match(decimal, /type="number"/)
  assert.match(decimal, /step="any"/)
  assert.match(decimal, /data-ui="field-required"/)

  const checkboxGroup = renderToString(
    <Field
      id="channels"
      name="channels"
      label="Channels"
      type="checkbox-group"
      options={[
        { value: 'email', label: 'Email', checked: true },
        { value: 'sms', label: 'SMS' },
      ]}
    />,
  )
  assert.match(checkboxGroup, /role="group" aria-labelledby="channels-label"/)
  // Horizontal flow is the default and adds no attribute, so existing forms render unchanged.
  assert.doesNotMatch(checkboxGroup, /data-orientation=/)

  const verticalGroup = renderToString(
    <Field
      id="branches"
      name="branches"
      label="Branches"
      type="checkbox-group"
      optionsOrientation="vertical"
      options={[
        { value: 'thao-dien', label: 'Thao Dien', checked: true },
        { value: 'cau-giay', label: 'Cau Giay' },
      ]}
    />,
  )
  assert.match(
    verticalGroup,
    /<div data-ui="field-options" class="fd-field-options" data-orientation="vertical" role="group"/,
  )
  const verticalRadio = renderToString(
    <Field
      id="shift"
      name="shift"
      label="Shift"
      type="radio"
      value="morning"
      optionsOrientation="vertical"
      options={[
        { value: 'morning', label: 'Morning' },
        { value: 'evening', label: 'Evening' },
      ]}
    />,
  )
  assert.match(
    verticalRadio,
    /<div data-ui="field-options" class="fd-field-options" data-orientation="vertical" role="radiogroup"/,
  )
  assert.match(
    primitiveCss,
    /\.fd-field-options\[data-orientation="vertical"\] \{[^}]*flex-direction: column;/,
  )
  assert.match(checkboxGroup, /data-ui="field-option-input"[^>]*type="checkbox"/)

  const grouped = renderToString(
    <Field
      id="schedule"
      name="schedule"
      label="Schedule"
      open
      fields={[
        { id: 'starts-at', name: 'startsAt', label: 'Starts at', type: 'datetime-local' },
        { id: 'accent', name: 'accent', label: 'Accent', type: 'color', value: '#1746ff' },
      ]}
    />,
  )
  assert.match(grouped, /data-ui="field"[^>]*data-kind="group"/)
  assert.match(grouped, /data-ui="disclosure"/)
  assert.match(grouped, /type="datetime-local"/)
  assert.match(grouped, /type="color"/)

  const custom = renderToString(
    <Field
      id="partner"
      name="partner"
      label="Partner"
      control={
        <faifo-relation-picker
          data-ui="field-control"
          class="fd-field-control"
          name="partner"
          value="CUS-0042"
        />
      }
    />,
  )
  assert.match(custom, /<faifo-relation-picker/)
  assert.match(custom, /for="partner"/)
})

test('design system: modal sheets expose route metadata and become fullscreen on mobile', () => {
  const modal = renderToString(
    <ModalSheet
      id="edit-order"
      title="Edit order"
      description="Review fields before saving."
      closeHref="/orders"
      closeLabel="Close"
      presentation="dialog"
      size="large"
      unsavedPrompt="Discard changes?"
      body="Order fields"
      actions={<Button label="Save" variant="primary" />}
    />,
  )
  assert.match(modal, /data-ui="modal-layer"[^>]*data-route-modal="true"/)
  assert.match(modal, /data-presentation="dialog"/)
  assert.match(modal, /data-unsaved-prompt="Discard changes\?"/)
  assert.match(modal, /data-ui="modal-sheet"[^>]*data-size="large"/)
  assert.match(modal, /role="dialog"/)
  assert.match(modal, /aria-modal="true"/)
  assert.match(modal, /aria-labelledby="edit-order-title"/)
  assert.match(modal, /aria-describedby="edit-order-description"/)
  assert.match(modal, /tabindex="-1"/)
  assert.match(modal, /data-ui="modal-description"/)
  assert.match(modal, /data-ui="modal-actions"[\s\S]*Save/)

  assert.match(
    css,
    /@media \(max-width: 47\.9375rem\)[\s\S]*?\.fd-modal-sheet\[data-size\][\s\S]*?height: 100dvh/,
  )
  assert.match(
    css,
    /@media \(max-width: 47\.9375rem\)[\s\S]*?\.fd-modal-sheet\[data-size\][\s\S]*?border-radius: 0/,
  )

  const phoneConfirm =
    css.match(
      /@media \(max-width: 47\.9375rem\)[\s\S]*?\[data-kind="confirm"\][\s\S]*?\.fd-modal-sheet\[data-size\]\s*\{(?<body>[^}]+)\}/,
    )?.groups?.body ?? ''
  assert.match(phoneConfirm, /height:\s*auto/, 'phone confirmations remain a small centred card')
  assert.match(phoneConfirm, /border-radius:\s*var\(--faifo-radius-lg\)/)
  assert.match(phoneConfirm, /max-height:\s*calc\(100dvh - var\(--faifo-space-8\)\)/)
  assert.match(css, /\.fd-confirm-dialog-message \+ \* \{\s*margin-top: var\(--faifo-space-4\)/)

  const largeDialog =
    css.match(
      /\.fd-modal-layer\[data-presentation="dialog"\]\s+\.fd-modal-sheet\[data-size="large"\]\s*\{(?<body>[^}]+)\}/,
    )?.groups?.body ?? ''
  assert.match(largeDialog, /width: min\(75rem, 100%\)/)
  assert.match(largeDialog, /height: auto/)
  assert.doesNotMatch(largeDialog, /height: min\(62\.5rem/)

  // Content height is the default and adds no attribute, so existing modals render unchanged.
  assert.doesNotMatch(modal, /data-height=/)
  const fixed = renderToString(
    <ModalSheet
      id="edit-partner"
      title="Edit partner"
      closeLabel="Close"
      presentation="dialog"
      height="fixed"
      body="Partner tabs"
    />,
  )
  assert.match(fixed, /data-ui="modal-sheet"[^>]*data-height="fixed"/)
  // No fixedHeight given: no inline override, so the CSS default (below) applies.
  assert.doesNotMatch(fixed, /style="[^"]+"/)
  const fixedDialog =
    css.match(
      /\.fd-modal-layer\[data-presentation="dialog"\]\s+\.fd-modal-sheet\[data-height="fixed"\]\s*\{(?<body>[^}]+)\}/,
    )?.groups?.body ?? ''
  assert.match(
    fixedDialog,
    /height: var\(--faifo-modal-fixed-height, calc\(100dvh - var\(--faifo-space-12\)\)\)/,
  )

  // A module whose own content is shorter than the viewport caps the fixed height instead.
  // The custom property caps desktop only; the mobile full-screen rule still owns height.
  const capped = renderToString(
    <ModalSheet
      id="edit-template"
      title="Edit template"
      closeLabel="Close"
      presentation="dialog"
      height="fixed"
      fixedHeight="min(48rem, calc(100dvh - var(--faifo-space-12)))"
      body="Template tabs"
    />,
  )
  assert.match(
    capped,
    /style="--faifo-modal-fixed-height: min\(48rem, calc\(100dvh - var\(--faifo-space-12\)\)\)"/,
  )
  // Ignored outside `height: 'fixed'` — a content-sized dialog has nothing to cap.
  const contentSized = renderToString(
    <ModalSheet
      id="edit-note"
      title="Edit note"
      closeLabel="Close"
      presentation="dialog"
      fixedHeight="40rem"
      body="Note fields"
    />,
  )
  assert.doesNotMatch(contentSized, /style="[^"]+"/)
})

test('design system: action labels leave room for Vietnamese diacritics while truncating', () => {
  const primitives = primitiveCss
  const rule = primitives.match(/\.fd-action-label\s*\{(?<body>[^}]+)\}/)?.groups?.body ?? ''
  assert.match(rule, /min-width: 0/)
  assert.match(rule, /overflow: hidden/)
  assert.match(rule, /line-height: inherit;/)
  assert.match(rule, /text-overflow: ellipsis/)
})

test('design system: generic patterns need no translator or application domain', () => {
  const listPage = renderToString(
    <ListPage
      eyebrow="Catalogue"
      title="Products"
      actions={<Button label="Create" variant="primary" />}
      controls="Search and filters"
      status="24 products"
      body="Product rows"
      footer="End of results"
    />,
  )
  assert.match(listPage, /<section data-ui="list-page" class="fd-list-page"[^>]*data-pattern="list"[^>]*>/)
  assert.match(listPage, /<section[^>]*data-ket-preserve-context=""/)
  assert.match(listPage, /data-ui="list-page-eyebrow"[^>]*>[\s\S]*?Catalogue/)
  assert.match(listPage, /data-ui="list-page-title"[^>]*>[\s\S]*?Products/)
  assert.match(listPage, /data-ui="list-page-title-row"[\s\S]*?data-ui="list-page-actions"/)
  assert.match(listPage, /data-ui="list-page-toolbar"/)
  assert.match(listPage, /data-ui="list-page-controls"[^>]*>[\s\S]*?Search and filters/)
  assert.match(listPage, /data-ui="list-page-status"[^>]*>[\s\S]*?24 products/)

  const operationalList = renderToString(
    <ListPage
      variant="operational"
      context="Sales / Sales orders"
      title="Sales orders"
      headerActions={<Button label="Create order" variant="primary" />}
      actions={<Button label="Export orders" variant="secondary" />}
      controls="Search orders"
      body="Order rows"
      status="148 orders"
    />,
  )
  assert.match(operationalList, /data-ui="list-page"[^>]*data-variant="operational"/)
  assert.match(
    operationalList,
    /data-ui="list-page-context"[^>]*>[\s\S]*?Sales \/ Sales orders[\s\S]*?data-ui="list-page-header"/,
  )
  assert.match(
    operationalList,
    /data-ui="list-page-body"[^>]*>[\s\S]*?Order rows[\s\S]*?data-ui="list-page-footer"[^>]*>[\s\S]*?148 orders/,
  )
  assert.match(operationalList, /data-ui="list-page-toolbar"[\s\S]*?Search orders/)
  const header = operationalList.slice(
    operationalList.indexOf('data-ui="list-page-header"'),
    operationalList.indexOf('</header>'),
  )
  assert.match(header, /data-ui="list-page-actions"[\s\S]*?Create order/)
  assert.doesNotMatch(header, /Export orders/)
  assert.ok(operationalList.indexOf('Search orders') < operationalList.indexOf('Export orders'))
  assert.ok(operationalList.indexOf('Export orders') < operationalList.indexOf('Order rows'))
  assert.doesNotMatch(operationalList, /data-ui="list-page-status"/)

  const dashboardPage = renderToString(
    <DashboardPage
      variant="operational"
      context="Sales / Overview"
      eyebrow="Commercial workspace"
      title="Sales overview"
      actions={<Button label="Create quotation" variant="primary" />}
      body="Sales metrics"
    />,
  )
  assert.match(dashboardPage, /data-ui="dashboard-page"[^>]*data-variant="operational"/)
  assert.match(
    dashboardPage,
    /data-ui="dashboard-page-context"[^>]*>[\s\S]*?Sales \/ Overview[\s\S]*?data-ui="dashboard-page-header"/,
  )
  assert.match(dashboardPage, /data-ui="dashboard-page-title-row"[\s\S]*?data-ui="dashboard-page-actions"/)
  assert.match(dashboardPage, /data-ui="dashboard-page-body"[^>]*>[\s\S]*?Sales metrics/)

  const boardPage = renderToString(
    <BoardPage
      variant="operational"
      context="CRM / Pipeline"
      eyebrow="Pipeline"
      title="Sales opportunities"
      actions={<Button label="Create opportunity" variant="primary" />}
      controls="Team and owner filters"
      body="Opportunity columns"
    />,
  )
  assert.match(boardPage, /data-ui="board-page"[^>]*data-variant="operational"/)
  assert.match(
    boardPage,
    /data-ui="board-page-context"[^>]*>[\s\S]*?CRM \/ Pipeline[\s\S]*?data-ui="board-page-header"/,
  )
  assert.match(boardPage, /data-ui="board-page-title-row"[\s\S]*?data-ui="board-page-actions"/)
  assert.match(boardPage, /data-ui="board-page-toolbar"[\s\S]*?Team and owner filters/)
  assert.match(boardPage, /data-ui="board-page-body"[^>]*>[\s\S]*?Opportunity columns/)

  const formPage = renderToString(
    <FormPage
      title="ACME Distribution"
      status={<Badge label="Active" tone="positive" />}
      actions={<Button label="Save" variant="primary" />}
      body="Partner fields"
      aside="Record facts"
      asideLabel="Partner context"
    />,
  )
  assert.match(formPage, /<section data-ui="form-page" class="fd-form-page"[^>]*data-has-aside="true"[^>]*>/)
  assert.match(formPage, /data-ui="form-page-title-row"[\s\S]*?data-ui="form-page-actions"/)
  assert.match(formPage, /data-ui="form-page-layout"[\s\S]*?data-ui="form-page-aside"/)
  assert.match(formPage, /aria-label="Partner context"/)
  assert.doesNotMatch(formPage, /data-ui="(?:form-page-back|breadcrumbs)"/)

  const operationalForm = renderToString(
    <FormPage
      variant="operational"
      context="Purchasing / Vendor bill / BILL-0042"
      title="BILL-0042"
      actions={<Button label="Save" variant="primary" />}
      body="Vendor bill fields"
    />,
  )
  assert.match(operationalForm, /data-ui="form-page"[^>]*data-variant="operational"/)
  assert.match(
    operationalForm,
    /data-ui="form-page-context"[^>]*>[\s\S]*?Purchasing \/ Vendor bill \/ BILL-0042[\s\S]*?data-ui="form-page-header"/,
  )

  const formPageFragment = renderToString(
    <FormPage
      title="Updated product"
      body="Updated fields"
      slots={{
        header: 'product.record-header',
        body: 'product.record-body',
        fragmentTitle: 'Updated product',
      }}
    />,
  )
  assert.match(formPageFragment, /<ket-fragments data-title="Updated product">/)
  assert.deepEqual(
    [...formPageFragment.matchAll(/<template data-ket-slot="([^"]+)"/g)].map((match) => match[1]),
    ['product.record-header', 'product.record-body'],
  )
  assert.doesNotMatch(formPageFragment, /data-ui="form-page-(?:controller|aside)"/)

  const table = renderToString(
    <DataTable
      rows={[{ id: 'one', state: 'Ready' }]}
      id={(row) => row.id}
      columns={[
        { key: 'id', label: 'ID', cell: (row) => row.id },
        { key: 'state', label: 'State', cell: (row) => <Badge label={row.state} tone="positive" /> },
      ]}
    />,
  )
  assert.match(table, /<table data-ui="table" class="fd-table">/)
  assert.match(table, /data-row="one"/)

  const selected = renderToString(
    <DataTable
      rows={[{ id: 'one' }]}
      id={(row) => row.id}
      selected={() => true}
      columns={[{ key: 'id', label: 'ID', cell: (row) => row.id }]}
    />,
  )
  assert.match(selected, /data-selected="true"/)

  const form = renderToString(
    <RecordForm
      action="/records"
      fields={[{ id: 'name', name: 'name', label: 'Name' }]}
      submitLabel="Save"
    />,
  )
  assert.match(form, /method="post"/)
  assert.match(form, /data-ui="field"/)
  assert.match(form, />Save</)
})

test('design system: navigation and progress expose semantic state', () => {
  const nav = renderToString(
    <NavList label="Main" items={[{ label: 'Orders', href: '/orders', active: true, count: 7 }]} />,
  )
  assert.match(nav, /aria-current="page"/)
  assert.match(nav, /data-ui="nav-item-count"[^>]*>[\s\S]*7/)

  const tabs = renderToString(
    <Tabs
      label="Views"
      items={[{ id: 'all', label: 'All', href: '/all', active: true }]}
      extension={
        <a data-ui="tab" class="fd-tab" href="/custom">
          Custom
        </a>
      }
    />,
  )
  assert.match(tabs, /data-ui="tabs"/)
  assert.match(tabs, /href="\/all"[\s\S]*href="\/custom"/)
  assert.match(tabs, /aria-current="page"/)

  const tab = renderToString(
    <Tab
      id="details"
      label="Details"
      href="/details"
      active
      elementId="record-tabs-details-tab"
      controls="record-panel"
    />,
  )
  assert.match(tab, /id="record-tabs-details-tab"/)
  assert.match(tab, /aria-controls="record-panel"/)

  const panel = renderToString(
    <TabPanel id="record-panel" labelledBy="record-tabs-details-tab" body="Record details" />,
  )
  assert.match(panel, /data-ui="tab-panel"/)
  assert.match(panel, /aria-labelledby="record-tabs-details-tab"/)
  assert.match(panel, /tabindex="-1"/)

  const tabbed = renderToString(
    <TabbedView
      id="record"
      label="Record"
      items={[{ id: 'details', label: 'Details', href: '/details', active: true }]}
      body="Record details"
    />,
  )
  assert.match(tabbed, /data-ui="tabbed-view"/)
  assert.doesNotMatch(tabbed, /data-scroll=/, 'default modal markup stays compatible')
  assert.match(tabbed, /aria-controls="record-panel"/)
  assert.match(tabbed, /aria-labelledby="record-tabs-details-tab"/)
  assert.doesNotMatch(tabbed, /role="tablist"|role="tab"/)

  const navigationCss = readFileSync('packages/faifo-design/src/primitives/navigation/styles.css', 'utf8')
  const panelRule = navigationCss.match(/\.fd-tab-panel \{(?<body>[^}]+)\}/u)?.groups?.body ?? ''
  assert.match(panelRule, /overflow: auto/u)
  assert.match(panelRule, /overscroll-behavior: contain/u)
  assert.match(panelRule, /padding-inline: 0/u)
  const modalCss = readFileSync('packages/faifo-design/src/patterns/modal-sheet/styles.css', 'utf8')
  assert.match(modalCss, /\.fd-modal-body:has\(> \.fd-tabbed-view\)/u)

  const pageTabs = renderToString(
    <TabbedView
      id="settings"
      label="Settings"
      scroll="page"
      items={[{ id: 'details', label: 'Details', href: '/details', active: true }]}
      body="Long page content"
    />,
  )
  assert.match(pageTabs, /data-ui="tabbed-view" class="fd-tabbed-view" data-scroll="page"/)
  assert.match(pageTabs, /data-ui="tab-panel" class="fd-tab-panel" data-scroll="page"/)
  assert.match(pageTabs, /aria-labelledby="settings-tabs-details-tab"/)
  const pagePanelRule =
    navigationCss.match(/\.fd-tab-panel\[data-scroll="page"\] \{(?<body>[^}]+)\}/u)?.groups?.body ?? ''
  assert.match(pagePanelRule, /overflow: visible/u)
  assert.match(pagePanelRule, /overscroll-behavior: auto/u)
  const pageViewRule =
    navigationCss.match(/\.fd-tabbed-view\[data-scroll="page"\] \{(?<body>[^}]+)\}/u)?.groups?.body ?? ''
  assert.match(pageViewRule, /height: auto/u)
  assert.match(pageViewRule, /overflow: visible/u)

  const progress = renderToString(<Progress label="Complete" value={118} tone="positive" />)
  assert.match(progress, /role="progressbar"/)
  assert.match(progress, /aria-valuenow="100"/)
  assert.match(progress, /width: 100%/)

  const iconAction = renderToString(<IconButton name="theme" label="Toggle theme" icon="moon" pressed />)
  assert.match(iconAction, /^<button/)
  assert.match(iconAction, /data-ui="action" class="fd-action" data-icon-only="true"/)
  assert.match(iconAction, /type="button" name="theme"/)
  assert.match(iconAction, /aria-label="Toggle theme" aria-pressed="true"/)
  assert.doesNotMatch(iconAction, /data-ui="action-label"/)
  assert.doesNotMatch(iconAction, /aria-expanded|aria-controls/)

  const disclosureAction = renderToString(
    <Button label="Edit variant" expanded={false} controls="variant-1-details" />,
  )
  assert.match(disclosureAction, /aria-expanded="false" aria-controls="variant-1-details"/)
  const plainAction = renderToString(<Button label="Save" />)
  assert.doesNotMatch(plainAction, /aria-expanded|aria-controls/)
})

test('design system: a grouped menu names each set of commands and separates the sets itself', () => {
  const grouped = renderToString(
    <ActionMenu
      id="stay"
      label="More actions"
      open
      items={[
        {
          id: 'guest',
          kind: 'group',
          label: 'Guest',
          items: [{ id: 'move', label: 'Move room', value: 'move' }],
        },
        {
          id: 'cashier',
          kind: 'group',
          label: 'Cashier',
          items: [
            { id: 'pay', label: 'Take payment', value: 'pay' },
            { id: 'folio', label: 'Open folio', href: '/folios/1' },
          ],
        },
        { id: 'break', kind: 'separator' },
        {
          id: 'room',
          kind: 'group',
          label: 'Room',
          items: [{ id: 'oos', label: 'Out of service', disabled: true }],
        },
      ]}
    />,
  ).replace(/<!--[\s\S]*?-->/gu, '')
  const groups = [
    ...grouped.matchAll(
      /<div data-ui="menu-group" class="fd-menu-group" role="group" aria-labelledby="([^"]+)">/gu,
    ),
  ]
  assert.deepEqual(
    groups.map((match) => match[1]),
    ['stay-guest-label', 'stay-cashier-label', 'stay-room-label'],
  )
  for (const [id, label] of [
    ['stay-guest-label', 'Guest'],
    ['stay-cashier-label', 'Cashier'],
    ['stay-room-label', 'Room'],
  ])
    assert.match(
      grouped,
      new RegExp(
        `<span data-ui="menu-label" class="fd-menu-label" id="${id}" role="presentation">${label}</span>`,
      ),
    )
  // Items keep their roles inside the group, so the runtime and the panel style still reach them.
  assert.match(
    grouped,
    /aria-labelledby="stay-cashier-label">[\s\S]*?role="menuitem" type="submit" name="intent" value="pay"[\s\S]*?role="menuitem" href="\/folios\/1"[\s\S]*?<\/div>/,
  )
  assert.match(grouped, /aria-labelledby="stay-room-label">[\s\S]*?role="menuitem" aria-disabled="true"/)
  // One separator before every later group: none before the first, none doubled after an explicit one.
  const panel = grouped.slice(grouped.indexOf('data-ui="menu-panel"'))
  assert.equal(panel.match(/<hr data-ui="menu-separator"/gu)?.length, 2)
  assert.doesNotMatch(panel, /role="menu"[^>]*><hr/, 'the first group opens the panel')
  assert.match(
    panel,
    /<\/div><hr data-ui="menu-separator" class="fd-menu-separator"\/?><div data-ui="menu-group" class="fd-menu-group"[^>]*stay-cashier-label/,
  )
  assert.match(
    panel,
    /<\/div><hr data-ui="menu-separator" class="fd-menu-separator"\/?><div data-ui="menu-group" class="fd-menu-group"[^>]*stay-room-label/,
  )
  assert.match(
    css,
    /\.fd-menu-group\s*\{\s*display: grid;\s*min-width: 0;\s*\}/,
    'a group stacks like the panel and adds no inset',
  )
})

test('design system: interaction essentials preserve native and accessible fallbacks', () => {
  const menu = renderToString(
    <Menu
      id="record-actions"
      label="Record actions"
      open
      items={[
        { id: 'label', kind: 'label', label: 'Record' },
        { id: 'open', label: 'Open', href: '/records/1' },
        { id: 'watch', label: 'Watch', checked: true, shortcut: 'W' },
        { id: 'separator', kind: 'separator' },
        { id: 'archive', label: 'Archive', value: 'archive', form: 'record', destructive: true },
        { id: 'locked', label: 'Locked', disabled: true },
      ]}
    />,
  )
  assert.match(menu, /^<details[^>]*data-ui="menu"[^>]*open/)
  assert.match(menu, /role="menu" aria-label="Record actions"/)
  assert.match(menu, /role="menuitem" href="\/records\/1"/)
  assert.match(menu, /data-ui="menu-label"[^>]*role="presentation"/)
  assert.match(menu, /role="menuitemcheckbox"[^>]*aria-checked="true"/)
  assert.match(menu, /data-ui="menu-item-shortcut"[^>]*>[\s\S]*W/)
  assert.match(menu, /<hr data-ui="menu-separator"/)
  assert.match(menu, /type="submit" name="intent" value="archive" form="record"/)
  assert.match(menu, /role="menuitem" aria-disabled="true"/)
  assert.match(renderToString(<ActionMenu id="more" label="More" items={[]} />), /data-align="end"/)
  assert.match(menu, /data-ui="menu"[^>]*data-placement="bottom"/, 'opens downward by default')
  const upward = renderToString(<Menu id="footer-more" label="More" items={[]} placement="top" />)
  assert.match(upward, /data-ui="menu"[^>]*data-placement="top"/)
  assert.match(
    css,
    /\.fd-menu\[data-placement="top"\] \.fd-menu-panel\s*\{\s*top: auto;\s*bottom: calc\(100% \+ var\(--faifo-space-1\)\);/,
  )

  // A filter that picks people: an icon trigger at the facets' height, a count of
  // what is picked, and a search that keeps the rest of the query.
  const people = renderToString(
    <ListChrome
      filterMenus={
        <Menu
          id="assignee"
          label="Filter by assignee"
          size="compact"
          count={2}
          trigger={<span>@</span>}
          search={{
            action: '/followups',
            name: 'assigneeQ',
            value: 'ng',
            label: 'Search people',
            hidden: { bucket: 'due', assignee: 'u1,u2' },
          }}
          items={[{ id: 'u1', label: 'Ngọc Linh', href: '?assignee=u2', checked: true }]}
        />
      }
      facets={[{ id: 'required', label: 'Required', href: '?required=1' }]}
    />,
  ).replaceAll(/<!--k[[\]]?-->/gu, '')
  assert.match(
    people,
    /data-row="filters"><div data-ui="list-filter-menus" class="fd-list-filter-menus"><details[^>]*data-size="compact"[^>]*data-active="true"/,
  )
  assert.match(people, /list-filter-menus[\s\S]*data-ui="list-facets"/, 'menus lead the facets')
  assert.match(people, /<summary[^>]*aria-label="Filter by assignee" title="Filter by assignee"/)
  assert.match(people, /data-ui="menu-trigger-count" class="fd-menu-trigger-count">2</)
  assert.match(
    people,
    /<form data-ui="menu-search" class="fd-menu-search" role="search" method="get" action="\/followups">/,
  )
  assert.match(people, /type="hidden" name="bucket" value="due"/)
  assert.match(people, /type="hidden" name="assignee" value="u1,u2"/)
  assert.match(
    people,
    /data-ui="menu-search-input" class="fd-menu-search-input" type="search" name="assigneeQ" value="ng"/,
  )
  const quiet = renderToString(<Menu id="plain" label="Plain" items={[]} count={0} />)
  assert.doesNotMatch(quiet, /menu-trigger-count|data-active|data-size|aria-label="Plain" title/)

  const closed = renderToString(
    <Popover
      id="owner"
      label="Owner"
      trigger="Owner"
      body="Ngọc Linh"
      open={false}
      openHref="?owner=open"
      closeHref="?owner="
      closeLabel="Close"
    />,
  )
  assert.match(closed, /data-ui="popover-trigger"[^>]*href="\?owner=open"/)
  assert.match(closed, /data-ui="popover-trigger"[^>]*aria-expanded="false"/)
  assert.doesNotMatch(closed, /role="dialog"/)
  const open = renderToString(
    <Popover
      id="owner"
      label="Owner"
      trigger="Owner"
      body="Ngọc Linh"
      open
      openHref="?owner=open"
      closeHref="?owner="
      closeLabel="Close"
      placement="top-end"
    />,
  )
  assert.match(open, /data-placement="top-end"/)
  assert.match(open, /role="dialog" aria-label="Owner" tabindex="-1"/)
  const tooltip = renderToString(<Tooltip id="tip" text="Synchronized" trigger="Status" placement="right" />)
  assert.match(tooltip, /data-placement="right"/)
  assert.match(tooltip, /role="tooltip"/)

  const confirm = renderToString(
    <ConfirmDialog
      id="archive"
      title="Archive?"
      message="This remains in history."
      closeHref="/record"
      closeLabel="Cancel"
      confirmLabel="Archive"
      confirmForm="archive-form"
      confirmDisabled
      details={<span>I understand</span>}
    />,
  )
  assert.match(confirm, /role="dialog"[^>]*aria-modal="true"/)
  assert.match(confirm, /^<div data-ui="dialog" class="fd-dialog" data-kind="confirm">/)
  assert.match(confirm, /data-presentation="dialog"/)
  assert.match(confirm, /data-ui="modal-sheet"[^>]*data-size="small"/, 'a confirmation is small by default')
  assert.match(
    confirm,
    /data-ui="confirm-dialog-message"[^>]*>(?:<!--[^>]*-->)*This remains[\s\S]*I understand/,
  )
  assert.match(confirm, /<button[^>]*value="confirm"[^>]*disabled/)
  const plain = renderToString(
    <Dialog
      id="assign"
      title="Assign"
      body={<p>Queue</p>}
      closeHref="/record"
      closeLabel="Close"
      size="small"
    />,
  )
  assert.match(plain, /^<div data-ui="dialog" class="fd-dialog">/)
  assert.match(plain, /data-ui="modal-sheet"[^>]*data-size="small"/)
  assert.match(confirm, /type="submit"[^>]*value="confirm"[^>]*form="archive-form"/)

  const feedback = renderToString(
    <ToastRegion
      label="Notifications"
      toasts={[{ id: 'failed', title: 'Save failed', message: 'Retry later.', tone: 'danger' }]}
    />,
  )
  assert.match(feedback, /aria-live="polite"/)
  assert.match(feedback, /data-ui="toast"[^>]*role="alert"/)
  assert.doesNotMatch(feedback, /data-ui="toast-progress"/)
  // Background work: the bar updates silently; title and message carry the announcement.
  const running = renderToString(
    <ToastRegion
      label="Background work"
      toasts={[
        {
          id: 'import',
          title: 'Importing products',
          message: 'products.csv',
          tone: 'info',
          progress: { value: 140, label: '180 of 450 rows' },
        },
      ]}
    />,
  )
  assert.match(running, /data-ui="toast"[^>]*role="status"/)
  assert.match(
    running,
    /data-ui="toast-progress" class="fd-toast-progress" aria-live="off">[\s\S]*role="progressbar" aria-label="180 of 450 rows"[^>]*aria-valuenow="100"/,
  )
  // Two actions take their own row under the copy instead of squeezing it.
  assert.match(
    css,
    /\.fd-toast:has\(> \.fd-toast-actions :is\(a, button\) ~ :is\(a, button\)\)\s*> :is\(\.fd-toast-copy, \.fd-toast-actions\) \{\s*grid-column: 1 \/ -1;/,
  )
  // A modal dialog makes the page inert; the page's toasts then sit under the dialog layer.
  assert.match(
    css,
    /:where\(\[inert\]\) \.fd-toast-region,\s*:where\(\[data-faifo-design\]\) \.fd-toast-region:where\(\[inert\]\) \{\s*z-index: calc\(var\(--faifo-layer-dialog\) - 1\);/,
  )
  assert.match(renderToString(<Spinner label="Saving" />), /role="status"/)
  assert.match(
    renderToString(<Skeleton label="Loading record" />),
    /role="status" aria-label="Loading record"/,
  )
})

test('design system: typed form controls preserve native values and controlled picker state', () => {
  const text = renderToString(
    <TextField
      id="customer"
      name="customer"
      label="Customer"
      value="what the user typed"
      issues={[{ path: 'customer', message: 'Choose a customer.' }]}
      required
    />,
  )
  assert.match(text, /value="what the user typed"/)
  assert.match(text, /aria-invalid="true"/)
  assert.match(text, /Choose a customer\./)
  assert.match(
    renderToString(<TextArea id="note" name="note" label="Note" value="preserved" />),
    />preserved<\/textarea>/,
  )
  assert.match(
    renderToString(<MoneyField id="total" name="total" label="Total" value="12.30" />),
    /step="0.01"/,
  )
  assert.match(
    renderToString(<Switch id="notify" name="notify" label="Notify" checked />),
    /role="switch"[^>]*checked[^>]*aria-checked="true"/,
  )
  assert.match(
    renderToString(
      <RadioGroup
        id="speed"
        name="speed"
        label="Speed"
        value="fast"
        options={[{ value: 'fast', label: 'Fast' }]}
      />,
    ),
    /role="radiogroup"/,
  )

  const options = [{ value: 'linh', label: 'Ngọc Linh' }]
  const comboProps = {
    id: 'owner',
    name: 'owner',
    label: 'Owner',
    query: 'Ngọc',
    options,
    open: true,
    openHref: '?owner=open',
    closeHref: '?owner=',
  } as const
  const combo = renderToString(<Combobox {...comboProps} value="linh" />)
  assert.match(combo, /type="hidden" name="owner" value="linh"/)
  assert.match(combo, /name="ownerQuery" value="Ngọc"[^>]*role="combobox"/)
  assert.match(combo, /role="combobox"[^>]*aria-expanded="true"/)
  assert.match(combo, /role="listbox"/)
  assert.match(combo, /role="option" aria-selected="true"/)
  // The toggle is named in the page's language; English is only the default.
  assert.match(
    combo,
    /data-ui="combobox-toggle" class="fd-combobox-toggle" href="\?owner=" aria-label="Close options"/,
  )
  const toggle = (open: boolean) =>
    renderToString(
      <Combobox {...comboProps} open={open} openLabel="Mở danh sách" closeLabel="Đóng danh sách" />,
    )
  assert.match(
    toggle(false),
    /data-ui="combobox-toggle" class="fd-combobox-toggle" href="\?owner=open" aria-label="Mở danh sách"/,
  )
  assert.match(
    toggle(true),
    /data-ui="combobox-toggle" class="fd-combobox-toggle" href="\?owner=" aria-label="Đóng danh sách"/,
  )
  const multi = renderToString(
    <MultiCombobox {...comboProps} values={['linh']} removeHref={() => '?remove=linh'} />,
  )
  assert.match(multi, /type="hidden" name="owner" value="linh"/)
  assert.match(multi, /name="ownerQuery" value="Ngọc"[^>]*role="combobox"/)
  assert.match(multi, /Remove Ngọc Linh/)
  assert.match(
    renderToString(<TagPicker {...comboProps} values={['linh']} removeHref={() => '?remove=linh'} />),
    /data-ui="tag-picker"/,
  )

  assert.match(
    renderToString(<DatePicker id="day" name="day" label="Day" value="2026-09-08" />),
    /value="2026-09-08"/,
  )
  assert.match(
    renderToString(
      <DateRangePicker
        id="range"
        label="Range"
        start={{ id: 'from', name: 'from', value: '2026-09-01' }}
        end={{ id: 'to', name: 'to', value: '2026-09-30' }}
        startLabel="From"
        endLabel="To"
      />,
    ),
    /value="2026-09-01"[\s\S]*value="2026-09-30"/,
  )
  assert.match(
    renderToString(<DateTimePicker id="at" name="at" label="At" value="2026-09-08T14:30" />),
    /type="datetime-local"[^>]*value="2026-09-08T14:30"/,
  )
  assert.match(renderToString(<TimePicker id="time" name="time" label="Time" value="14:30" />), /type="time"/)
  assert.match(
    renderToString(<FileUpload id="file" name="file" label="File" accept="application/pdf" />),
    /type="file"[^>]*accept="application\/pdf"/,
  )
  assert.match(
    renderToString(
      <RelationPicker
        {...comboProps}
        value="linh"
        results={[{ id: 'linh', name: 'Ngọc Linh' }]}
        getValue={(person) => person.id}
        getLabel={(person) => person.name}
      />,
    ),
    /data-ui="relation-picker"[\s\S]*type="hidden" name="owner" value="linh"[\s\S]*Ngọc Linh/,
  )
})

test('design system: data operations preserve URL state and bounded rendering', () => {
  assert.equal(
    withQueryState('/orders?q=An&page=3&view=mine', { page: null, sort: 'updated' }),
    '/orders?q=An&view=mine&sort=updated',
  )
  const filters = renderToString(
    <AppliedFilters
      filters={[{ id: 'state', label: 'State', value: 'Open', removeHref: '/orders?q=An' }]}
      clearHref="/orders"
    />,
  )
  assert.match(filters, /aria-label="Remove State: Open"/)
  assert.match(
    renderToString(<FilterBar filters={[<a href="?state=open">Open</a>]} />),
    /aria-label="Filters"/,
  )

  const rows = Array.from({ length: 6 }, (_, index) => ({ id: String(index), name: `Row ${index}` }))
  const grid = renderToString(
    <DataGrid
      label="Rows"
      rows={rows}
      id={(row) => row.id}
      maxRows={3}
      columns={[{ key: 'name', label: 'Name', cell: (row) => row.name, pinned: 'start' }]}
    />,
  )
  assert.match(grid, /Showing 3 of 6 rows/)
  assert.equal([...grid.matchAll(/data-ui="data-grid-cell"/g)].length, 3)
  assert.match(grid, /data-pinned="start"/)
  const largeGrid = renderToString(
    <DataGrid
      label="Large rows"
      rows={Array.from({ length: 5_001 }, (_, index) => ({ id: String(index) }))}
      id={(row) => row.id}
      columns={[{ key: 'id', label: 'ID', cell: (row) => row.id }]}
    />,
  )
  assert.match(largeGrid, /Showing 500 of 5001 rows/)
  assert.equal([...largeGrid.matchAll(/data-ui="data-grid-cell"/g)].length, 500)

  const list = renderToString(
    <ResourceList
      label="Rows"
      rows={rows.slice(0, 2)}
      id={(row) => row.id}
      href={(row) => `/rows/${row.id}`}
      primary={(row) => row.name}
      selectedIds={['0']}
    />,
  )
  assert.equal([...list.matchAll(/data-ui="resource-list-link"/g)].length, 2)
  assert.match(list, /data-selected="true"/)
  const tree = renderToString(
    <Tree
      label="Pages"
      nodes={[
        {
          id: 'one',
          label: 'One',
          expanded: true,
          children: [{ id: 'child', label: 'Child', href: '/child', active: true }],
        },
      ]}
    />,
  )
  assert.match(tree, /role="tree"[\s\S]*role="treeitem"/)
  assert.equal([...tree.matchAll(/tabindex="0"/g)].length, 1)
  assert.match(tree, /href="\/child" role="treeitem" tabindex="0"/)
  const treeGrid = renderToString(
    <TreeGrid
      label="Accounts"
      rows={[
        { row: { id: '100' }, level: 1, hasChildren: true },
        { row: { id: '110' }, level: 2 },
      ]}
      id={(row) => row.id}
      primary={(row) => row.id}
      columns={[]}
    />,
  )
  assert.match(treeGrid, /role="treegrid"/)
  assert.equal([...treeGrid.matchAll(/tabindex="0"/g)].length, 1)
  assert.match(treeGrid, /data-ui="tree-grid-row"[^>]*tabindex="0"/)
  assert.match(
    renderToString(
      <ViewSettings
        id="orders"
        action="/views"
        version="9"
        settings={[{ id: 'name', label: 'Name', visible: true }]}
      />,
    ),
    /name="version" value="9"/,
  )
  const edit = renderToString(
    <InlineEdit
      id="name"
      label="Name"
      value="Old"
      editing
      editHref="?edit=name"
      cancelHref="?edit="
      action="/save"
      name="name"
      inputValue="what the user typed"
      version="4"
      error="Stale version"
    />,
  )
  assert.match(edit, /value="what the user typed"/)
  assert.match(edit, /name="version" value="4"/)
  assert.match(edit, /aria-invalid="true"/)
})

test('design system: auto description columns fill the row with at most four 12rem tracks', () => {
  const items = [{ id: 'arrival', label: 'Arrival', value: '4 Sep' }]
  assert.match(renderToString(<DescriptionList columns="auto" items={items} />), /data-columns="auto"/u)
  assert.match(renderToString(<DescriptionList items={items} />), /data-columns="2"/u)

  const css = readFileSync('packages/faifo-design/src/record/display/styles.css', 'utf8')
    .replace(/\s+/gu, ' ')
    .replace(/\( /gu, '(')
    .replace(/ \)/gu, ')')
  const rule = css.match(
    /:where\(\[data-faifo-design\]\) \.fd-description-list\[data-columns="auto"\] \{([^}]*)\}/u,
  )
  assert.ok(rule, 'the auto description list has its own track rule')
  // auto-fill keeps empty tracks, so two lists of one width share their columns.
  assert.match(
    rule[1],
    /grid-template-columns: repeat\(auto-fill, minmax\(min\(100%, max\(12rem, calc\(\(100% - 3 \* var\(--faifo-space-5\)\) \/ 4\)\)\), 1fr\)\);/u,
  )
})

test('design system: record composition covers facts, activity, redaction and media states', () => {
  const facts = renderToString(
    <DescriptionList
      items={[
        { id: 'date', label: 'Date', value: <FormattedDate value="2026-09-08" locale="en-GB" /> },
        { id: 'count', label: 'Count', value: <FormattedNumber value={1200} locale="en-US" /> },
        { id: 'total', label: 'Total', value: <FormattedMoney value={1200} currency="VND" /> },
      ]}
    />,
  )
  assert.match(facts, /datetime="2026-09-08"/)
  const invalidDate = renderToString(
    <FormattedDate value="2026-02-31" locale="en-GB" emptyLabel="Invalid date" />,
  )
  assert.match(invalidDate, />[\s\S]*Invalid date[\s\S]*<\/time>/)
  assert.doesNotMatch(invalidDate, /datetime=/)
  assert.match(facts, /value="1200"/)
  assert.match(facts, /data-currency="VND"/)
  assert.match(renderToString(<Person name="Ngọc Linh" detail="Owner" />), /data-ui="person"/)
  assert.match(
    renderToString(
      <AvatarGroup
        label="People"
        people={[
          { id: '1', name: 'A' },
          { id: '2', name: 'B' },
        ]}
        max={1}
      />,
    ),
    /title="1 more people"/,
  )
  assert.match(renderToString(<Status label="Ready" tone="positive" />), /data-ui="status"/)

  const summary = renderToString(
    <RecordSummary
      title="SO-1042"
      person={{ name: 'Ngọc Linh' }}
      status={{ label: 'Ready', tone: 'positive' }}
    />,
  )
  assert.match(summary, /data-ui="record-summary"/)
  assert.match(
    renderToString(<RecordActions actions={[<Button label="Save" />]} />),
    /aria-label="Record actions"/,
  )
  assert.match(
    renderToString(<RecordRail sections={[{ id: 'one', title: 'Owner', body: 'Ngọc Linh' }]} />),
    /data-ui="record-rail"/,
  )

  const item = {
    id: 'a1',
    actor: 'System',
    action: 'changed a protected value',
    datetime: '2026-09-08T12:00:00+07:00',
    timeLabel: '12:00',
    redacted: true,
  }
  assert.match(renderToString(<ActivityTimeline label="Activity" items={[item]} />), /Details redacted/)
  assert.match(renderToString(<AuditLog label="Audit" items={[item]} />), /Change redacted/)
  assert.match(
    renderToString(<Attachments label="Files" items={[{ id: 'secret', name: 'Secret', redacted: true }]} />),
    /data-ui="attachment"[\s\S]*Secret/,
  )
  assert.match(
    renderToString(<MediaGallery label="Media" items={[{ id: 'secret', alt: '', redacted: true }]} />),
    /role="img" aria-label="Media redacted"/,
  )
})

test('design system: catalogue renders every registered specimen', () => {
  const catalogue = renderToString(<CataloguePage theme="dark" density="compact" mode="all" />).replace(
    /<!--k[^>]*-->/g,
    '',
  )
  const designSystemVersion = JSON.parse(readFileSync('packages/faifo-design/package.json', 'utf8'))
    .version as string
  assert.match(catalogue, /data-faifo-design/)
  assert.match(catalogue, /data-theme="dark"/)
  assert.match(catalogue, /data-density="compact"/)
  const brand = catalogue.match(
    /<a data-ui="catalogue-brand" class="fd-catalogue-brand"[^>]*>(.*?)<\/a>/s,
  )?.[1]
  // The link is named in text; the mark and the outlined wordmark inside it are decoration.
  assert.match(
    catalogue,
    /<a data-ui="catalogue-brand" class="fd-catalogue-brand"[^>]* aria-label="Faifo Design"/,
  )
  assert.match(brand ?? '', /<img src="\/design-system\/brand\/faifo-design-mark-96\.png" alt=""/)
  assert.match(
    brand ?? '',
    /<strong><svg viewBox="[-\d. ]+" aria-hidden="true"[^>]*><path fill="currentColor" d="M[^"]+"/,
  )
  for (const asset of ['mark.png', 'mark-96.png', 'wordmark.svg', 'logo-light.png', 'logo-dark.png'])
    assert.ok(existsSync(`packages/faifo-design/src/brand/faifo-design-${asset}`), asset)
  // The full-resolution app icon is the master of the marks; it stays out of the published package.
  assert.ok(existsSync('packages/faifo-design/brand/faifo-app-icon.png'))
  assert.equal(
    catalogue.match(/<p data-ui="catalogue-kicker" class="fd-catalogue-kicker">([^<]*)<\/p>/)?.[1],
    `Version ${designSystemVersion}`,
  )
  assert.match(catalogue, /public components/)
  assert.match(catalogue, /id="data-table"/)
  assert.match(catalogue, /id="list-chrome"/)
  assert.match(catalogue, /id="list-page"/)
  assert.match(catalogue, /id="board-page"/)
  assert.match(catalogue, /id="form-page"/)
  assert.match(catalogue, /id="record-form"/)
  assert.match(catalogue, /id="modal-sheet"/)
  assert.match(catalogue, /id="app-shell"/)
  assert.match(catalogue, /id="record-page"/)
  assert.match(catalogue, /id="workspace-flow"/)
  assert.match(catalogue, /id="workspace-canvas"/)
  assert.match(catalogue, /id="navigation-items"/)
  assert.match(catalogue, /data-ui="list-page"/)
  assert.match(catalogue, /data-ui="record-page"/)
  assert.match(catalogue, /data-ui="dashboard-page"/)
  assert.match(catalogue, /data-ui="board-page"/)
  assert.match(catalogue, /data-ui="catalogue-governance"/)
})

test('design system: governance connects public components to owners and specimens', () => {
  const names = componentRegistry.map((component) => component.name)
  assert.equal(names.length, 168)
  assert.equal(new Set(names).size, names.length)
  const examples = new Set(componentGroups.flatMap((group) => group.examples.map((example) => example.id)))
  assert.deepEqual(
    componentRegistry.filter((component) => !examples.has(component.specimenId)),
    [],
  )
  assert.deepEqual(
    componentGroups.filter((group) => !group.owner || !group.maturity || !group.states.length),
    [],
  )
})

test('design system: density, layer, focus, motion and container tokens are contractual', () => {
  const tokens = readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8')
  const reset = readFileSync('packages/faifo-design/src/foundations/reset.css', 'utf8')
  const entry = readFileSync('packages/faifo-design/src/styles.css', 'utf8')
  assert.match(entry, /@layer faifo\.reset, faifo\.theme, faifo\.app, faifo\.api, faifo\.user;/)
  for (const token of [
    '--faifo-density-control-height',
    '--faifo-density-row-height',
    '--faifo-density-content-gap',
    '--faifo-layer-dock',
    '--faifo-layer-menu',
    '--faifo-layer-popover',
    '--faifo-layer-dialog',
    '--faifo-layer-toast',
    '--faifo-container-field-narrow',
    '--faifo-container-rail-collapse',
    '--faifo-container-page-wide',
  ])
    assert.match(tokens, new RegExp(`${token}:`, 'u'))
  assert.match(tokens, /prefers-reduced-motion: reduce/)
  assert.match(reset, /:focus-visible/)
  assert.match(reset, /outline: 2px solid var\(--faifo-color-focus\)/)
})

test('design system: inventory classifies every public export', () => {
  assert.equal(designSystemInventory.summary.publicExports, 456)
  assert.equal(designSystemInventory.summary.runtimeExports, 197)
  assert.equal(designSystemInventory.summary.plannedComponents, 0)
  // A consumer inventories its own compatibility layer; this repository holds only the public package.
  assert.equal(designSystemInventory.summary.compatibilityModules, 0)
  assert.equal(designSystemInventory.rows.length, designSystemInventory.summary.publicExports)
  assert.deepEqual(
    designSystemInventory.rows.filter((row) => !row.owner || !row.decision || !row.gapTask),
    [],
  )
  assert.equal(
    new Set(designSystemInventory.rows.map((row) => `${row.scope}:${row.kind}:${row.name}`)).size,
    designSystemInventory.rows.length,
  )
})

test('design system: inventory is an SSR review surface with URL-owned filters', () => {
  const inventory = renderToString(
    <InventoryPage scope="public" kind="runtime" decision="keep" query="Page" />,
  )
  assert.match(inventory, /data-ui="inventory-page"/)
  assert.match(inventory, /Design-system inventory/)
  assert.match(inventory, /action="\/inventory" method="get"/)
  assert.match(inventory, /name="q" value="Page"/)
  assert.match(inventory, /data-decision="keep"/)
  assert.match(inventory.replace(/<!--k\[?-->/gu, ''), /6 entries in this view/)
  assert.match(inventory, /CSS and JavaScript delivery/)
  assert.doesNotMatch(inventory, /<script/)
  assert.doesNotMatch(inventory, /FormPage<\/code>/)
})

test('design system: the published stylesheet is one generated bundle without imports', () => {
  const publishedStyles = readFileSync('packages/faifo-design/dist/styles.css', 'utf8')
  assert.match(publishedStyles, /Generated from faifo-design\/src\/styles\.css/)
  assert.doesNotMatch(publishedStyles, /@import\s/)
})

test('design system: the pager range keeps its reserved width against the shared summary rule', () => {
  const css = readFileSync('packages/faifo-design/src/patterns/list-chrome/styles.css', 'utf8')
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)].map((m) => ({
    selector: (m[1] as string).replace(/\s+/gu, ' ').trim(),
    body: m[2] as string,
  }))
  const pager = rules.filter((rule) =>
    rule.selector.split(',').some((part) => part.trim().endsWith('.fd-pager-summary')),
  )
  const reserving = pager.filter((rule) => /min-width:\s*14ch/u.test(rule.body))
  assert.equal(reserving.length, 1, 'one rule reserves the range width')
  assert.match(reserving[0]!.selector, /\.fd-list-chrome\[data-pattern="list-chrome"\] \.fd-pager-summary$/u)
  for (const rule of pager)
    assert.doesNotMatch(
      rule.body,
      /min-width:\s*0\b/u,
      `no pager-summary rule collapses the width: ${rule.selector}`,
    )
})

test('design system: root navigation sections read one weight step above their children', () => {
  const css = readFileSync('packages/faifo-design/src/layouts/app-navigation/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  assert.match(
    css,
    /:is\(\.fd-navigation-item, \.fd-navigation-branch-trigger\):not\(\.fd-navigation-children \*\) \{ color: var\(--faifo-text-main\); font-weight: var\(--faifo-weight-medium\); \}/u,
  )
})

test('design system: table selection checkboxes sit at 14px', () => {
  const css = readFileSync('packages/faifo-design/src/patterns/data-table/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  const rule =
    css.match(
      /\.fd-select-all, :where\(\[data-faifo-design\]\) \.fd-table-scroll\[data-pattern="data-table"\] \.fd-row-select \{[^}]*\}/u,
    )?.[0] ?? ''
  assert.match(rule, /width: 0\.875rem;/u)
  assert.match(rule, /height: 0\.875rem;/u)
})

test('design system: data table status, date and title cells stay readable', () => {
  const css = readFileSync('packages/faifo-design/src/patterns/data-table/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  const rule =
    css.match(
      /\.fd-cell:is\([^)]*\[data-kind="status"\][^)]*\[data-kind="date"\][^)]*\),[^{]*\{[^}]*\}/u,
    )?.[0] ?? ''
  assert.match(rule, /\.fd-cell \.fd-badge \{ white-space: nowrap; overflow-wrap: normal; \}/u)
  assert.match(
    css,
    /\[data-pattern="data-table"\]:not\(\[data-responsive="stack"\]\) \.fd-cell\[data-priority="primary"\] \{ min-width: 12rem; \}/u,
  )
})

test('design system: pages share the responsive layout gutter on every side of a record body', () => {
  const tokens = readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8')
  const root = tokens.match(/:root \{[^}]*\}/u)?.[0] ?? ''
  assert.match(root, /--faifo-page-padding-x: var\(--faifo-layout-gap\);/u)
  const mobile = tokens.slice(tokens.indexOf('@media (max-width: 47.9375rem)'))
  assert.match(mobile, /--faifo-layout-gap: 0\.5rem;/u)
  assert.match(mobile, /--faifo-surface-inset: var\(--faifo-space-3\);/u)
  for (const pattern of ['record-page', 'form-page']) {
    const css = readFileSync(`packages/faifo-design/src/patterns/${pattern}/styles.css`, 'utf8')
    const body = css.match(new RegExp(`\\.fd-${pattern}-body \\{[^}]*\\}`, 'u'))?.[0] ?? ''
    assert.match(body, /padding: var\(--faifo-gap-section\) var\(--faifo-page-padding-x\);/u, pattern)
  }
})

test('design system: a record rail sits beside the wide record column and stacks on the page width', () => {
  const css = readFileSync('packages/faifo-design/src/patterns/record-page/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  const rule = (selector: string) => css.match(new RegExp(`${selector} \\{[^}]*\\}`, 'u'))?.[0] ?? ''
  assert.match(rule('\\.fd-record-page'), /container: record-page \/ inline-size;/u)
  assert.match(
    rule('\\.fd-record-page-layout'),
    /grid-template-columns: minmax\( ?0, calc\(var\(--faifo-record-page-column, 68\.75rem\) \+ var\(--faifo-page-padding-x\) \* 2\) ?\) var\( ?--faifo-right-rail-width ?\);/u,
  )
  // The page's own width decides, so a navigation sidebar beside it counts.
  const stack = css.slice(css.indexOf('@container record-page (width < 61.25rem)'))
  assert.match(
    stack,
    /^@container record-page \(width < 61\.25rem\) or \( ?\(width <= 61\.25rem\) and \(not style\(--faifo-record-page-full: true\) ?\) ?\) \{ :where\(\[data-faifo-design\]\) \.fd-record-page-layout \{ grid-template-columns: minmax\(0, 1fr\);/u,
  )
  assert.doesNotMatch(css, /@media \(max-width: 63\.9375rem\)/u)
  const grouped = readFileSync('packages/faifo-design/src/layouts/grouped/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  assert.match(
    grouped,
    /@container record-page \(width < 61\.25rem\) or \( ?\(width <= 61\.25rem\) and \(not style\(--faifo-record-page-full: true\) ?\) ?\) \{ \[data-faifo-design\]\[data-presentation="grouped"\] \.fd-record-page-aside/u,
  )
})

test('design system: a leading rail comes before the record in the document and on a stacked page', () => {
  const page = (asideWhenStacked?: 'after' | 'before') =>
    renderToString(
      <RecordPage title="Order" body="Record fields" aside="Blockers" asideWhenStacked={asideWhenStacked} />,
    ).replace(/<!--k\[?-->/gu, '')
  const leading = page('before')
  assert.match(
    leading,
    /<section data-ui="record-page" class="fd-record-page"[^>]*data-aside-stacked="before"/u,
  )
  // Focus and reading order follow the document, so the rail must precede the body there.
  assert.match(
    leading,
    /data-ui="record-page-layout" class="fd-record-page-layout"><aside data-ui="record-page-aside"[\s\S]*?data-ui="record-page-body"/u,
  )
  for (const trailing of [page(), page('after')]) {
    assert.doesNotMatch(trailing, /data-aside-stacked/u)
    assert.match(trailing, /data-ui="record-page-body"[\s\S]*?data-ui="record-page-aside"/u)
  }
  assert.doesNotMatch(
    renderToString(<RecordPage title="Order" body="Record fields" asideWhenStacked="before" />),
    /data-aside-stacked|record-page-aside/u,
  )

  const css = readFileSync('packages/faifo-design/src/patterns/record-page/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  const leadingRule = (hook: string) =>
    `:where\\(\\[data-faifo-design\\]\\) \\.fd-record-page\\[data-aside-stacked="before"\\] \\.fd-${hook}`
  // A wide page still draws the rail in the rail column.
  const wide = css.slice(0, css.indexOf('@container record-page (width < 61.25rem)'))
  assert.match(
    wide,
    new RegExp(`${leadingRule('record-page-body')} \\{ grid-row: 1; grid-column: 1; \\}`, 'u'),
  )
  assert.match(
    wide,
    new RegExp(`${leadingRule('record-page-aside')} \\{ grid-row: 1; grid-column: 2; \\}`, 'u'),
  )
  // Stacked, it follows the document order and is closed by one hairline below it.
  const stacked = css.slice(css.indexOf('@container record-page (width < 61.25rem)'))
  assert.match(stacked, new RegExp(`${leadingRule('record-page-layout')} \\{ row-gap: 0; \\}`, 'u'))
  assert.match(
    stacked,
    new RegExp(
      `${leadingRule('record-page-aside')} \\{ padding-bottom: var\\(--faifo-space-5\\); border-top: 0; border-bottom: 1px solid var\\(--faifo-panel-divider\\); \\}`,
      'u',
    ),
  )
  assert.match(stacked, /grid-row: auto; grid-column: auto;/u)
  const grouped = readFileSync('packages/faifo-design/src/layouts/grouped/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  assert.match(
    grouped,
    /\[data-faifo-design\]\[data-presentation="grouped"\] \.fd-record-page\[data-aside-stacked="before"\] \.fd-record-page-aside \{ margin: var\(--faifo-gap-section\) var\(--faifo-page-padding-x\) 0;/u,
  )
})

test('design system: a record holding a FaifoGrid keeps the wide measure and stacks its rail instead', () => {
  const read = (path: string) => readFileSync(path, 'utf8').replace(/\s+/gu, ' ')
  const css = read('packages/faifo-design/src/patterns/record-page/styles.css')
  const tokens = read('packages/faifo-design/src/foundations/tokens.css')
  // 91.5rem is the wide measure (68.75rem), the record's two 0.75rem insets and the 21.25rem rail.
  assert.match(tokens, /--faifo-right-rail-width: 21\.25rem;/u)
  assert.match(tokens, /--faifo-layout-gap: 0\.75rem;/u)
  assert.match(tokens, /--faifo-page-padding-x: var\(--faifo-layout-gap\);/u)
  // A page that asks for the wide measure (`asideBreakpoint="wide"`), or a grid in the record. The grid
  // sets `--faifo-record-page-measure` on the page itself (`:has()` in the subject) and a style query
  // reads it, so no ancestor `:has()` makes a change in the record restyle all of it.
  assert.match(
    css,
    /:where\(\[data-faifo-design\]\) \.fd-record-page\[data-has-aside="true"\]:not\(\[data-width="full"\]\):has\( ?\.fd-record-page-body \.fd-faifo-grid-island ?\) \{ --faifo-record-page-measure: wide; \}/u,
  )
  const paths = [
    {
      page: '\\.fd-record-page\\[data-has-aside="true"\\]\\[data-aside-breakpoint="wide"\\]\\[data-aside-breakpoint="wide"\\]',
      condition: '',
    },
    {
      page: '\\.fd-record-page\\[data-has-aside="true"\\]\\[data-has-aside="true"\\]\\[data-has-aside="true"\\]',
      condition: ' and style\\(--faifo-record-page-measure: wide\\)',
    },
  ]
  for (const { page, condition } of paths) {
    const query =
      css.match(
        new RegExp(
          `@container record-page \\(max-width: 91\\.5rem\\)${condition} \\{(?<body>.*?\\}) \\}`,
          'u',
        ),
      )?.groups?.body ?? ''
    // Only such a page with a rail: other records narrow to 40rem as before.
    assert.match(
      query,
      new RegExp(
        `^ :where\\(\\[data-faifo-design\\]\\) ${page} \\.fd-record-page-layout \\{ grid-template-columns: minmax\\( ?0, calc\\(var\\(--faifo-record-page-column, 68\\.75rem\\) \\+ var\\(--faifo-page-padding-x\\) \\* 2\\) ?\\); row-gap: var\\(--faifo-space-5\\); \\}`,
        'u',
      ),
    )
    assert.match(
      query,
      new RegExp(
        `${page} \\.fd-record-page-aside \\{ position: static; max-height: none; padding-top: var\\(--faifo-space-5\\); overflow: visible; border-top: 1px solid var\\(--faifo-panel-divider\\); border-left: 0; \\}`,
        'u',
      ),
    )
    // A leading rail still leads, closed by its hairline below.
    assert.match(
      query,
      new RegExp(
        `${page}\\[data-aside-stacked="before"\\] \\.fd-record-page-layout \\{ row-gap: 0; \\}`,
        'u',
      ),
    )
    assert.match(
      query,
      new RegExp(
        `${page}\\[data-aside-stacked="before"\\] \\.fd-record-page-aside \\{ padding-bottom: var\\(--faifo-space-5\\); border-top: 0; border-bottom: 1px solid var\\(--faifo-panel-divider\\); \\}`,
        'u',
      ),
    )
    // On a grouped canvas the stacked rail stays a card: its rule outranks the card's, so the card restates it.
    const grouped = read('packages/faifo-design/src/layouts/grouped/styles.css')
    assert.match(
      grouped,
      new RegExp(
        `@container record-page \\(max-width: 91\\.5rem\\)${condition} \\{ \\[data-faifo-design\\]\\[data-presentation="grouped"\\] ${page} \\.fd-record-page-aside \\{ margin: 0 var\\(--faifo-page-padding-x\\) var\\(--faifo-gap-section\\); padding: var\\(--faifo-surface-inset\\); border: 1px solid var\\(--faifo-panel-border\\); \\}`,
        'u',
      ),
    )
    assert.match(
      grouped,
      new RegExp(
        `${page}\\[data-aside-stacked="before"\\] \\.fd-record-page-aside \\{ margin: var\\(--faifo-gap-section\\) var\\(--faifo-page-padding-x\\) 0; padding: var\\(--faifo-surface-inset\\); border: 1px solid var\\(--faifo-panel-border\\); \\}`,
        'u',
      ),
    )
  }
})

test('design system: a stacked record rail lays the cards of its Stack in 16rem columns', () => {
  const css = readFileSync('packages/faifo-design/src/patterns/record-page/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  // One column on a phone (min(100%, 16rem)); as many 16rem columns as fit on a wider stacked page.
  const columns =
    '\\{ grid-template-columns: repeat\\(auto-fit, minmax\\(min\\(100%, 16rem\\), 1fr\\)\\); align-items: start; column-gap: var\\(--faifo-space-8\\); \\}'
  const stack = '\\.fd-record-page-aside > \\.fd-stack\\[data-pattern="stack"\\]'
  const body = (query: string) =>
    css.match(new RegExp(`@container record-page ${query} \\{(?<body>.*?\\}) \\}`, 'u'))?.groups?.body ?? ''
  // The ordinary stacked rail.
  assert.match(
    body(
      '\\(width < 61\\.25rem\\) or \\( ?\\(width <= 61\\.25rem\\) and \\(not style\\(--faifo-record-page-full: true\\) ?\\) ?\\)',
    ),
    new RegExp(`:where\\(\\[data-faifo-design\\]\\) ${stack} ${columns}`, 'u'),
  )
  // A record that keeps the wide measure stacks its rail earlier, with the same columns, whether the
  // page asks for it or holds a FaifoGrid.
  const wide =
    '\\.fd-record-page\\[data-has-aside="true"\\]\\[data-aside-breakpoint="wide"\\]\\[data-aside-breakpoint="wide"\\]'
  assert.match(body('\\(max-width: 91\\.5rem\\)'), new RegExp(`${wide} ${stack} ${columns}`, 'u'))
  const grid = css.match(
    /@container record-page \(max-width: 91\.5rem\) and style\(--faifo-record-page-measure: wide\) \{(?<body>.*?\}) \}/u,
  )?.groups?.body
  const page =
    '\\.fd-record-page\\[data-has-aside="true"\\]\\[data-has-aside="true"\\]\\[data-has-aside="true"\\]'
  assert.match(grid ?? '', new RegExp(`${page} ${stack} ${columns}`, 'u'))
  // A rail beside the record keeps its single column: the rule lives only in the stacked queries.
  const outside = css.replace(
    /(@container record-page \(max-width: [\d.]+rem\)( and style\([^)]*\))?|@container record-page \(width < 61\.25rem\)[^{]*|@media \(width < 110rem\)) \{.*?\} \}/gu,
    '',
  )
  assert.doesNotMatch(outside, /\.fd-record-page-aside > \.fd-stack/u)
})

test('design system: record commands follow the record identity on the page width, not the viewport', () => {
  const css = readFileSync('packages/faifo-design/src/patterns/record-page/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  // At 768px the sidebar leaves the page about 35rem, and a record code beside the
  // commands broke mid-code over three lines. The page's own width decides instead.
  const narrow =
    css.match(/@container record-page \(max-width: 47\.9375rem\) \{(?<body>.*?\}) \}/u)?.groups?.body ?? ''
  // The same elements carry the page identity rules, which load later; the header scope
  // keeps the stack from losing to them. Title, status, meta and path stay one block and
  // the commands come last, so a status never reads as a caption of the buttons.
  assert.match(
    narrow,
    /\.fd-record-page-header :is\(\.fd-record-page-heading, \.fd-record-page-title-row\) \{ display: contents; \}/u,
  )
  assert.match(
    narrow,
    /\.fd-record-page-header \.fd-record-page-actions \{ order: 1; justify-content: flex-start; margin-top: var\(--faifo-space-1\); \}/u,
  )
  // The phone media block no longer restates the stack; it only widens the command group.
  const phone = css.slice(css.indexOf('@media (max-width: 42rem)'))
  assert.ok(phone.length < css.length)
  assert.doesNotMatch(phone, /record-page-title-row/u)
})

test('design system: Faifo Blue text uses the readable role instead of the primary fill', () => {
  assert.doesNotMatch(css, /^\s+color: var\(--faifo-(?:color-accent|accent)\);/m)
  const actions = readFileSync('packages/faifo-design/src/primitives/actions/styles.css', 'utf8')
  const logo = actions.split('.fd-action[data-logo="true"] {')[1]?.split('}')[0] ?? ''
  assert.match(logo, /--faifo-accent-text: var\(--faifo-action-logo-selection\)/)
  assert.match(logo, /background: var\(--faifo-action-logo-stage\)/)
  const tokens = readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8')
  assert.match(tokens, /--faifo-action-logo-selection: var\(--faifo-ref-primary-600\)/)
  assert.match(tokens, /--faifo-action-logo-stage: var\(--faifo-ref-white\)/)
})

test('design system: Faifo Blue preserves text and focus contrast in both themes', () => {
  const css = readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8')
  const color = (token: string, theme: 'light' | 'dark'): string => {
    const raw = css.match(new RegExp(`${token}: ([^;]+);`))?.[1]
    assert.ok(raw, `Missing colour token ${token}`)
    const resolved = raw.replace(/var\((--[\w-]+)\)/g, (_, name: string) => color(name, theme))
    const schemes = resolved.match(/^light-dark\((#[\da-f]+), (#[\da-f]+)\)$/)
    const value = schemes ? schemes[theme === 'light' ? 1 : 2]! : resolved
    assert.match(value, /^#[\da-f]{6}$/, `${token} must resolve to a measurable opaque colour`)
    return value
  }
  const luminance = (hex: string) => {
    const rgb = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255)
    const linear = rgb.map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
    return linear[0]! * 0.2126 + linear[1]! * 0.7152 + linear[2]! * 0.0722
  }
  for (const theme of ['light', 'dark'] as const) {
    const contrast = (foreground: string, background: string, minimum = 4.5) => {
      const a = luminance(color(foreground, theme))
      const b = luminance(color(background, theme))
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      assert.ok(ratio >= minimum, `${theme}: ${foreground} on ${background} is ${ratio.toFixed(2)}:1`)
    }
    for (const state of ['bg', 'hover', 'active']) {
      contrast('--faifo-action-primary-ink', `--faifo-action-primary-${state}`)
    }
    for (const surface of [
      '--faifo-panel-bg',
      '--faifo-surface-raised',
      '--faifo-table-row-selected',
      '--faifo-accent-subtle',
    ]) {
      contrast('--faifo-accent-text', surface)
      contrast('--faifo-info', surface)
      contrast('--faifo-focus-border', surface, 3)
    }
    contrast('--faifo-nav-selected-text', '--faifo-nav-selected')
    contrast('--faifo-nav-selected-text', '--faifo-nav-selected-hover')
    contrast('--faifo-app-topbar-text', '--faifo-app-topbar-bg')
    contrast('--faifo-app-topbar-muted', '--faifo-app-topbar-search-bg')
    contrast('--faifo-app-topbar-focus', '--faifo-app-topbar-search-bg', 3)
  }
})

test('design system: badges and tags share the pill radius', () => {
  const status = readFileSync('packages/faifo-design/src/primitives/status/styles.css', 'utf8')
  for (const hook of ['badge', 'tag', 'count-badge']) {
    const rule = status.split(`.fd-${hook}`)[1]?.split('}')[0] ?? ''
    assert.match(rule, /border-radius: var\(--faifo-radius-full\)/)
  }
})

test('design system: badges keep intrinsic width in stretching layouts and wrap within their container', () => {
  const status = readFileSync('packages/faifo-design/src/primitives/status/styles.css', 'utf8')
  const rule = status.split('.fd-badge[data-pattern="badge"] {')[1]?.split('}')[0] ?? ''
  assert.match(rule, /inline-size: fit-content;/, 'Grid and column Flex must not stretch short labels')
  assert.match(rule, /max-width: 100%;/, 'long labels stay within the containing cell')
  assert.match(rule, /white-space: normal;/)
  assert.match(rule, /overflow-wrap: anywhere;/)
})

test('design system: modal and section headings retain distinct type levels', () => {
  const section = layoutCss.split('.fd-section-title')[1]?.split('}')[0] ?? ''
  const nested =
    readFileSync('packages/faifo-design/src/layouts/layering/styles.css', 'utf8')
      .split('.fd-surface-title {')[1]
      ?.split('}')[0] ?? ''
  const modal =
    readFileSync('packages/faifo-design/src/patterns/modal-sheet/styles.css', 'utf8')
      .split('.fd-modal-title {')[1]
      ?.split('}')[0] ?? ''
  // A group heading is 14/20/600 on the canvas as in a modal; a group nested in a group is an
  // item heading one step down, on the canvas too.
  assert.match(section, /font-size: var\(--faifo-text-md\);\s*line-height: var\(--faifo-line-md\)/)
  const item = layoutCss.split('.fd-section .fd-section .fd-section-title {')[1]?.split('}')[0] ?? ''
  assert.match(item, /font-size: var\(--faifo-text-sm\);\s*line-height: var\(--faifo-line-sm\)/)
  assert.match(nested, /font-size: var\(--faifo-text-sm\)/)
  assert.match(modal, /font-size: var\(--faifo-text-xl\)/)
})

test('design system: a modal group heading is one step above its body and an item heading', () => {
  const layering = readFileSync('packages/faifo-design/src/layouts/layering/styles.css', 'utf8')
  const start = layering.indexOf('A modal flattens its groups')
  assert.ok(start > 0, 'the modal heading tier is documented in the layering rules')
  const rules = layering.slice(start).split('}')
  const group = rules[0] ?? ''
  const item = rules[1] ?? ''
  assert.match(group, /\.fd-modal-sheet, \.fd-dialog\) \.fd-section-title/)
  assert.match(group, /\.fd-surface\s+\.fd-surface-title/)
  assert.match(group, /font-size: var\(--faifo-text-md\)/)
  assert.match(group, /line-height: var\(--faifo-line-md\)/)
  assert.match(item, /:is\(\.fd-section, \.fd-surface\)\s+:is\(\.fd-section, \.fd-surface\)/)
  assert.match(item, /font-size: var\(--faifo-text-sm\)/)
})

test('design system: Stack gap variants own their gap above legacy backend styles', () => {
  for (const variant of ['compact', 'loose']) {
    const selector = `.fd-stack[data-pattern="stack"][data-gap="${variant}"]`
    const rule = css.slice(css.indexOf(selector)).split('}')[0] ?? ''
    assert.match(rule, /gap: var\(--faifo-stack-gap\);/)
  }
})

test('design system: grouped page bodies preserve explicit Stack spacing', () => {
  const grouped = readFileSync('packages/faifo-design/src/layouts/grouped/styles.css', 'utf8')
  assert.doesNotMatch(grouped, /\.fd-(?:stack|grid)/)
  for (const kind of ['record', 'form', 'dashboard', 'board']) {
    const styles = readFileSync(`packages/faifo-design/src/patterns/${kind}-page/styles.css`, 'utf8')
    const css = styles.replace(/\/\*.*?\*\//gsu, '').replace(/\s+/gu, ' ')
    const rules = [...css.matchAll(/([^{}]*>\s*\.fd-stack[^{}]*)\{([^}]*)\}/gu)]
    // Only the stacked record rails lay their Stack in columns (the ordinary one, and the wide-measure
    // one asked for by the attribute or by a FaifoGrid), each rule naming exactly one of them; no page
    // changes the Stack's own gap.
    const rails = [
      ':where([data-faifo-design]) .fd-record-page-aside > .fd-stack[data-pattern="stack"]',
      ':where([data-faifo-design]) .fd-record-page[data-has-aside="true"][data-aside-breakpoint="wide"][data-aside-breakpoint="wide"] .fd-record-page-aside > .fd-stack[data-pattern="stack"]',
      ':where([data-faifo-design]) .fd-record-page[data-has-aside="true"][data-has-aside="true"][data-has-aside="true"] .fd-record-page-aside > .fd-stack[data-pattern="stack"]',
      ':where([data-faifo-design]) .fd-record-page[data-has-aside="true"][data-aside-breakpoint="wide-window"][data-aside-breakpoint="wide-window"] .fd-record-page-aside > .fd-stack[data-pattern="stack"]',
    ]
    for (const [, selector = '', body = ''] of rules) {
      assert.equal(kind, 'record', selector)
      assert.ok(rails.includes(selector.trim()), selector)
      assert.doesNotMatch(body, /(?:^|[\s;])(?:grid-)?(?:row-)?gap\s*:/u)
    }
    if (kind === 'record') assert.equal(rules.length, rails.length)
  }
})

test('design system: bulk action visibility belongs to the component outside ListChrome too', () => {
  const styles = readFileSync('packages/faifo-design/src/patterns/list-chrome/styles.css', 'utf8')
  assert.match(
    styles,
    /:where\(\[data-faifo-design\]\) \.fd-bulk-actions:not\(\[data-has-selection="true"\]\) \{\s*display: none/,
  )
})

test('design system: empty Kanban lanes retain an accessible drop target', () => {
  const empty = renderToString(
    <KanbanGrid
      rows={[]}
      id={() => ''}
      card={() => <></>}
      dropTarget="won"
      dropLabel="Move to won"
      emptyLabel="No records yet"
    />,
  )
  assert.match(empty, /data-drop-target="won"[^>]*role="group"[^>]*aria-label="Move to won"/)
  assert.match(empty, /data-ui="kanban-empty" class="fd-kanban-empty">[\s\S]*No records yet/)
  assert.match(
    layoutCss,
    /\.fd-kanban\[data-drop-target\]\s*\{[^}]*min-block-size: 12rem;[^}]*align-content: start;/,
  )
  const populated = renderToString(
    <KanbanGrid
      rows={['a']}
      id={(id) => id}
      dropTarget="working"
      dropLabel="Move to working"
      card={(id) => <KanbanCard id={id} title="Work" draggable href="#record" />}
    />,
  )
  assert.match(populated, /data-drop-target="working"/)
  assert.match(populated, /data-ui="kanban-card"[^>]*draggable="true"/)
  assert.doesNotMatch(populated, /data-ui="kanban-empty"/)
  const readOnly = renderToString(<KanbanCard id="readonly" title="Read only" href="#record" />)
  assert.doesNotMatch(readOnly, /draggable="true"/)
  assert.doesNotMatch(readOnly, /draggable="false"/)
})

test('design system: an interactive KanbanCard is pressed anywhere and dragged as itself', () => {
  const card = renderToString(<KanbanCard id="a" title="Work" draggable href="#record" note="Due today" />)
  // The title link covers the card; it is not itself a drag source.
  assert.match(
    card,
    /data-ui="kanban-title" class="fd-kanban-title">(<!--k\[-->)?<a href="#record" draggable="false">/,
  )
  assert.match(layoutCss, /\.fd-kanban-card\[data-interactive="true"\]\s*\{\s*position: relative;\s*\}/)
  assert.match(
    layoutCss,
    /\.fd-kanban-title a::after\s*\{[^}]*position: absolute;[^}]*inset: 0;[^}]*content: "";/,
  )
  // Other controls in the card stay pressable above the covering link.
  assert.match(
    layoutCss,
    /\.fd-kanban-card\s*:is\(a, button, summary, input, select, textarea\):not\(\.fd-kanban-title a\)\s*\{\s*position: relative;\s*z-index: var\(--faifo-layer-local-raised\);/,
  )
  assert.match(layoutCss, /\.fd-kanban-card:has\(\.fd-kanban-title a:focus-visible\)\s*\{\s*outline:/)
})

test('design system: a ContentCard with a link is pressed anywhere, its other controls stay pressable', () => {
  const card = renderToString(<ContentCard title="Listings" href="#listings" summary="Match each shop" />)
  assert.match(card, /data-ui="content-card"[^>]*data-interactive="true"/)
  assert.match(card, /data-ui="card-title"[^>]*>(<!--k\[-->)?<a href="#listings">/)
  assert.match(renderToString(<ContentCard title="Static" />), /data-interactive="false"/)
  assert.match(layoutCss, /\.fd-content-card\[data-interactive="true"\]\s*\{\s*position: relative;\s*\}/)
  assert.match(
    layoutCss,
    /\.fd-content-card\[data-interactive="true"\]\s*\.fd-card-title\s*a::after\s*\{[^}]*position: absolute;[^}]*inset: 0;[^}]*content: "";/,
  )
  assert.match(
    layoutCss,
    /\.fd-content-card\[data-interactive="true"\]\s*:is\(a, button, summary, input, select, textarea, label\):not\(\.fd-card-title a\)\s*\{\s*position: relative;\s*z-index: var\(--faifo-layer-local-raised\);/,
  )
  assert.match(
    layoutCss,
    /\.fd-content-card\[data-interactive="true"\]:has\(\.fd-card-title a:focus-visible\)\s*\{\s*outline:/,
  )
})

test('design system: RecordForm can block submission while retaining editable fields and feedback', () => {
  const body = renderToString(
    <RecordForm
      action="/invoice"
      submitLabel="Issue"
      submitDisabled
      errors={['Configure charge rules first']}
      fields={[{ id: 'recipient', name: 'recipient', label: 'Recipient', value: 'Guest' }]}
    />,
  )
  assert.match(body, /type="submit"[^>]*disabled/u)
  assert.match(body, /Configure charge rules first/u)
  const input = body.match(/<input[^>]*id="recipient"[^>]*>/u)?.[0]
  assert.ok(input)
  assert.doesNotMatch(input, /disabled/u)
})

test('design system: three-column RecordForm preserves native field and submit semantics', () => {
  const props = {
    action: '/purchase/lines',
    submitLabel: 'Add line',
    fields: ['product', 'quantity', 'price'].map((name) => ({
      id: `purchase-${name}`,
      name,
      label: name,
      required: true,
    })),
  }
  const body = renderToString(<RecordForm {...props} columns={3} />)
  assert.match(body, /<form[^>]*action="\/purchase\/lines"[^>]*method="post"/u)
  assert.match(body, /data-ui="form-grid" class="fd-form-grid" data-columns="3"/u)
  for (const name of ['product', 'quantity', 'price']) {
    assert.match(body, new RegExp(`for="purchase-${name}"`, 'u'))
    assert.match(body, new RegExp(`name="${name}"`, 'u'))
  }
  assert.match(body, /type="submit"/u)
  assert.doesNotMatch(renderToString(<RecordForm {...props} />), /data-columns="3"/u)
  const css = readFileSync('packages/faifo-design/src/patterns/record-form/styles.css', 'utf8')
  assert.match(css, /@container record-form \(min-width: 56rem\)/u)
  assert.match(css, /\.fd-form-grid\[data-columns="3"\] \{[^}]*repeat\(3, minmax\(0, 1fr\)\)/u)
})

test('design system: a caller-owned form closes with the record form action row, and a step back skips required checks', () => {
  const row = renderToString(
    <FormActions
      label="Steps"
      actions={[
        <Button label="Continue" variant="primary" type="submit" name="step" value="2" />,
        <Button label="Back" type="submit" name="step" value="0" formNoValidate />,
      ]}
    />,
  ).replace(/<!--k\[?-->/gu, '')
  assert.match(
    row,
    /^<div data-ui="form-actions" class="fd-form-actions"><div data-ui="action-group" class="fd-action-group" role="group" aria-label="Steps">/u,
  )
  // The primary command comes first: Enter submits a native form's first submit button.
  assert.ok(row.indexOf('Continue') < row.indexOf('Back'))
  assert.match(row, /<button[^>]*value="0"[^>]*formnovalidate/u)
  assert.doesNotMatch(row.slice(0, row.indexOf('Continue')).split('<button').at(-1) ?? '', /formnovalidate/u)
  assert.doesNotMatch(renderToString(<Button label="Save" type="submit" />), /formnovalidate/u)
  // RecordForm draws its own row through the same component.
  const form = renderToString(
    <RecordForm action="/save" fields={[]} submitLabel="Save" cancelHref="/" />,
  ).replace(/<!--k\[?-->/gu, '')
  assert.match(
    form,
    /<div data-ui="form-actions" class="fd-form-actions"><div data-ui="action-group" class="fd-action-group" role="group">/u,
  )
})

test('design system: a section of a larger form lays three fields per row on its own width', () => {
  const body = renderToString(
    <FormGrid
      columns={3}
      items={[
        <Field id="guest-name" name="name" label="Full name" required />,
        null,
        <Field id="guest-birth" name="birth" label="Date of birth" type="date" />,
        <Field id="guest-note" name="note" label="Note" type="textarea" span="full" />,
      ]}
    />,
  ).replace(/<!--k\[?-->/gu, '')
  assert.match(
    body,
    /^<div data-ui="form-fields" class="fd-form-fields"><div data-ui="form-grid" class="fd-form-grid" data-columns="3">/u,
  )
  assert.equal(body.match(/data-ui="field"/gu)?.length, 3)
  assert.doesNotMatch(body, /<form/u)
  assert.doesNotMatch(renderToString(<FormGrid items={[]} />), /data-columns/u)
  const css = readFileSync('packages/faifo-design/src/patterns/record-form/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  assert.match(css, /\.fd-form-fields \{[^}]*container: form-fields \/ inline-size;/u)
  // A default-size dialog's body (56rem less its inset) takes three columns; a phone keeps one.
  assert.match(
    css,
    /@media \(min-width: 48rem\) \{ @container form-fields \(min-width: 52rem\) \{ :where\(\[data-faifo-design\]\) \.fd-form-fields > \.fd-form-grid\[data-columns="3"\] \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/u,
  )
  // A full-row field of a three-column grid stacks its label like every other field: no label track.
  assert.doesNotMatch(css, /\[data-span="full"\][^{]*\{ grid-template-columns: minmax\(0, min\(9rem/u)
  // A record form still lays three peer fields per row on a wide working region.
  assert.match(
    css,
    /@container record-form \(min-width: 56rem\) \{ :where\(\[data-faifo-design\]\) \.fd-form-grid\[data-columns="3"\] \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/u,
  )
})

test('design system: a section of a larger form takes four columns only from a 64rem group', () => {
  const items = [
    <Field id="code-a" name="a" label="Code" width="xs" />,
    <Field id="code-b" name="b" label="Barcode" width="xs" help="Digits only" />,
    <Field id="code-c" name="c" label="Price" width="xs" />,
  ]
  const body = renderToString(<FormGrid columns={4} items={items} />).replace(/<!--k\[?-->/gu, '')
  assert.match(
    body,
    /^<div data-ui="form-fields" class="fd-form-fields"><div data-ui="form-grid" class="fd-form-grid" data-columns="4">/u,
  )
  assert.equal(body.match(/data-ui="field"/gu)?.length, 3)
  // The 2 and 3 column markup is unchanged.
  assert.doesNotMatch(renderToString(<FormGrid columns={2} items={items} />), /data-columns/u)
  assert.match(renderToString(<FormGrid columns={3} items={items} />), /data-columns="3"/u)
  const css = readFileSync('packages/faifo-design/src/patterns/record-form/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  const four = '\\.fd-form-fields > \\.fd-form-grid\\[data-columns="4"\\]'
  // Thresholds: 52rem -> three columns, 64rem -> four; both only on desktop.
  assert.match(
    css,
    new RegExp(
      `@media \\(min-width: 48rem\\) \\{ @container form-fields \\(min-width: 52rem\\) \\{ :where\\(\\[data-faifo-design\\]\\) ${four} \\{ grid-template-columns: repeat\\(3, minmax\\(0, 1fr\\)\\);`,
      'u',
    ),
  )
  assert.match(
    css,
    new RegExp(
      `@media \\(min-width: 48rem\\) \\{ @container form-fields \\(min-width: 52rem\\) \\{[^@]*\\} \\} @container form-fields \\(min-width: 64rem\\) \\{ :where\\(\\[data-faifo-design\\]\\) ${four} \\{ grid-template-columns: repeat\\(4, minmax\\(0, 1fr\\)\\);`,
      'u',
    ),
  )
  // The three-column rule stays scoped to data-columns="3", and a 4-column group narrower than 28rem
  // stacks through the shared two-column rule (it is not the three-column exception).
  assert.equal((css.match(/repeat\(4, /gu) ?? []).length, 1)
  assert.match(css, /\[data-columns="3"\] \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/u)
  const field = readFileSync('packages/faifo-design/src/primitives/field/styles.css', 'utf8')
  // The narrow rule excludes only data-columns="3": a 4-column group is not an exception.
  assert.match(
    field.replace(/\s+/gu, ' '),
    /@container \(max-width: 28rem\) \{[^@]*\.fd-form-grid\.fd-form-grid:not\(\[data-columns="3"\]\) > \* \{ grid-column: 1 \/ -1; \}/u,
  )
})

test('design system: a section with an id is named by its title', () => {
  const named = renderToString(<Section id="guest-2" title="Second guest" body="Fields" />).replace(
    /<!--k\[?-->/gu,
    '',
  )
  assert.match(
    named,
    /<section data-ui="section" class="fd-section" id="guest-2" aria-labelledby="guest-2-title">/u,
  )
  assert.match(named, /<h2 data-ui="section-title" class="fd-section-title" id="guest-2-title">/u)
  const plain = renderToString(<Section title="Details" body="Fields" />).replace(/<!--k\[?-->/gu, '')
  assert.match(plain, /<section data-ui="section" class="fd-section"><header/u)
  assert.doesNotMatch(plain, /aria-labelledby|id="/u)
})

test('design system: SearchFilter bounds the whole group and lets narrow content wrap', () => {
  const css = readFileSync('packages/faifo-design/src/interactions/search-filter/styles.css', 'utf8')
  const root = css.match(/\.fd-search-filter \{[^}]*\}/u)?.[0] ?? ''
  assert.match(root, /inline-size: 100%;/u)
  assert.match(root, /max-inline-size: 48rem;/u)
  assert.match(root, /min-inline-size: 0;/u)
  assert.match(css, /\.fd-search-filter-facets \{[^}]*flex-wrap: wrap;/u)
  assert.match(css, /\.fd-search-filter-facet \{[^}]*max-inline-size: 100%;/u)
})

test('design system: image DropZone keeps one focusable native target over its preview', () => {
  const html = String(
    renderToString(
      DropZone({
        id: 'photo',
        name: 'photo',
        label: 'Upload image',
        preview: { src: '/photo.png', alt: 'Product' },
        accept: 'image/*',
        status: 'Drop image here',
        error: 'Too large',
        disabled: true,
        dragging: true,
      }),
    ),
  )
  assert.match(html, /data-kind="drop-zone"[^>]*data-label-hidden="true"/)
  assert.match(
    html,
    /data-ui="drop-zone" class="fd-drop-zone" data-preview="true" data-drag="true" data-disabled="true"/,
  )
  assert.match(html, /data-ui="upload-preview" class="fd-upload-preview" src="\/photo.png" alt="Product"/)
  assert.match(html, /type="file" name="photo" accept="image\/\*" disabled/)
  assert.match(html, /aria-invalid="true" aria-describedby="photo-error photo-status"/)
  assert.doesNotMatch(html, /type="file"[^>]*(?:hidden|tabindex="-1")/)
  const uploadCss = readFileSync('packages/faifo-design/src/forms/upload/styles.css', 'utf8')
  assert.match(
    uploadCss,
    /input\[type="file"\] \{[^}]*position: absolute;[^}]*inset: 0;[^}]*inline-size: 100%;[^}]*block-size: 100%;[^}]*opacity: 0;/,
  )
  assert.match(uploadCss, /:has\(input:focus-visible\)/)
  assert.match(uploadCss, /\[data-preview="true"\] \{[^}]*aspect-ratio: 1;/)
  const native = String(renderToString(FileUpload({ id: 'file', name: 'file', label: 'File' })))
  assert.match(native, /data-ui="file-upload"/)
  assert.doesNotMatch(native, /upload-preview|upload-caption/)
})

test('design system: navigation groups can expand all branches independently', () => {
  const items = [
    {
      id: 'sales',
      label: 'Sales',
      expanded: true,
      children: [
        {
          id: 'reports',
          label: 'Reports',
          expanded: true,
          children: [{ id: 'report', label: 'Report', href: '/report' }],
        },
      ],
    },
    {
      id: 'stock',
      label: 'Stock',
      expanded: true,
      children: [{ id: 'inventory', label: 'Inventory', href: '/stock', active: true }],
    },
  ]
  const navigation = renderToString(
    <AppNavigation id="all" label="Menu" groups={[{ id: 'work', exclusive: false, items }]} />,
  )
  const branches = [
    ...navigation.matchAll(/<details data-ui="navigation-branch" class="fd-navigation-branch"[^>]*>/g),
  ].map((match) => match[0])
  assert.equal(branches.length, 3)
  assert.ok(branches.every((tag) => tag.includes('open="true"') && !tag.includes('name=')))
  assert.match(navigation, /href="\/stock"[^>]*aria-current="page"/)
  const defaultNavigation = renderToString(
    <AppNavigation id="single" label="Menu" groups={[{ id: 'work', items }]} />,
  )
  assert.match(defaultNavigation, /name="single-drawer-branches"/)
})

test('design system: a caret navigation group marks branches without an icon and turns it when open', () => {
  const items = (expanded: boolean) => [
    {
      id: 'orders',
      label: 'Orders',
      expanded,
      children: [{ id: 'list', label: 'List', href: '/orders' }],
    },
    {
      id: 'stock',
      label: 'Stock',
      leading: <Icon icon={iconPackage} size="small" />,
      children: [{ id: 'inventory', label: 'Inventory', href: '/stock' }],
    },
  ]
  const render = (view: Parameters<typeof renderToString>[0]) =>
    renderToString(view).replace(/<!--k[^>]*-->/g, '')
  const expectedIcon = render(<Icon icon={iconChevronRight} size="small" />)
  for (const expanded of [false, true]) {
    const caret = render(
      <AppNavigation
        id="caret"
        label="Menu"
        groups={[{ id: 'work', caret: true, items: items(expanded) }]}
      />,
    )
    const carets = [...caret.matchAll(/data-caret="true"/g)]
    assert.equal(carets.length, 1, 'only the branch without its own icon gets a caret, never a leaf link')
    const branch = caret.match(
      /(<details data-ui="navigation-branch" class="fd-navigation-branch"[^>]*>)<summary data-ui="navigation-branch-trigger" class="fd-navigation-branch-trigger"><span data-ui="navigation-item-leading" class="fd-navigation-item-leading" data-caret="true" aria-hidden="true">(<svg data-ui="icon" class="fd-icon"[^>]*>.*?<\/svg>)<\/span>/s,
    )
    assert.ok(branch, 'the native branch trigger contains a decorative SVG caret')
    assert.equal(/\sopen(?:=|\s|>)/.test(branch[1]), expanded)
    assert.equal(branch[2], expectedIcon)
    assert.match(branch[2], /focusable="false"/)
    assert.match(branch[2], /aria-hidden="true"/)
    assert.doesNotMatch(
      caret,
      /<a data-ui="navigation-item" class="fd-navigation-item"[^>]*><span data-ui="navigation-item-leading" class="fd-navigation-item-leading" data-caret/,
    )
  }
  const plain = render(
    <AppNavigation id="plain" label="Menu" groups={[{ id: 'work', items: items(false) }]} />,
  )
  assert.doesNotMatch(plain, /data-caret/)
  const css = readFileSync('packages/faifo-design/src/layouts/app-navigation/styles.css', 'utf8').replace(
    /\s+/g,
    ' ',
  )
  assert.match(
    css,
    /\.fd-navigation-branch\[open\] > \.fd-navigation-branch-trigger > \.fd-navigation-item-leading\[data-caret="true"\] \.fd-icon \{ rotate: 90deg;/,
  )
  assert.match(css, /transition: rotate var\(--faifo-motion-fast\)/)
  assert.match(
    readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8'),
    /--faifo-reading-width: 75rem;/,
  )
})

test('design system: modal bands stay toolbar-dense and a checkbox hangs from its first label line', () => {
  const modal = readFileSync('packages/faifo-design/src/patterns/modal-sheet/styles.css', 'utf8')
  const rule = (source: string, selector: string) => {
    const start = source.indexOf(`${selector} {`)
    assert.notEqual(start, -1, selector)
    return source.slice(start, source.indexOf('}', start))
  }
  const head = rule(modal, ':where([data-faifo-design]) .fd-modal-head')
  assert.match(
    head,
    /padding: var\(--faifo-space-3\) var\(--faifo-space-3\) var\(--faifo-space-3\) var\(--faifo-surface-inset\)/,
  )
  assert.match(
    rule(modal, ':where([data-faifo-design]) .fd-modal-actions'),
    /padding: var\(--faifo-space-3\) var\(--faifo-surface-inset\)/,
  )
  const close = rule(modal, ':where([data-faifo-design]) .fd-modal-close')
  assert.match(close, /height: var\(--faifo-control-height-sm\)/)
  assert.match(
    close,
    /margin-block: calc\(\(var\(--faifo-line-xl\) - var\(--faifo-control-height-sm\)\) \/ 2\)/,
    'the close target must not grow the head',
  )

  const field = readFileSync('packages/faifo-design/src/primitives/field/styles.css', 'utf8')
  const checkbox = rule(field, ':where([data-faifo-design]) .fd-field[data-kind="checkbox"]')
  assert.match(checkbox, /align-items: start/)
  assert.match(checkbox, /align-content: center/, 'a one-line checkbox stays level with the inputs beside it')
  const box = 'margin: calc((var(--faifo-line-sm) - 1rem) / 2) 0 0'
  assert.ok(rule(field, ':where([data-faifo-design]) input[type="checkbox"].fd-field-control').includes(box))
  assert.match(rule(field, ':where([data-faifo-design]) .fd-field-option'), /align-items: flex-start/)
  assert.ok(rule(field, ':where([data-faifo-design]) .fd-field-option-input').includes(box))
})

test('design system: component text aligns to the reading direction, not a physical side', () => {
  // `left`/`right` held FaifoTable headers and numbers on the wrong edge under dir="rtl";
  // `start`/`end` render the same in a left-to-right page.
  const sheets = globSync('packages/faifo-design/src/**/*.css').filter(
    (path) => !path.includes('/catalogue/'),
  )
  assert.ok(sheets.length > 40)
  for (const path of sheets) {
    assert.doesNotMatch(readFileSync(path, 'utf8'), /text-align: (?:left|right)\b/u, path)
  }
  const table = readFileSync('packages/faifo-design/src/interactions/faifo-table/styles.css', 'utf8')
  assert.match(table, /\.fd-ft-col\[data-align="end"\] \{\s*text-align: end;/u)
  assert.match(table, /\.fd-ft-cell\[data-align="end"\] \{\s*text-align: end;/u)
})

test('design system: first and last page destinations keep their anchors when disabled', () => {
  const pager = (first: string | null, last: string | null) => (
    <PagerBar
      pages={[
        { id: 'first', label: 'First page', href: first },
        { id: 'last', label: 'Last page', href: last },
      ]}
    />
  )
  const container = testDocument.createElement('div')
  const root = createRoot(domHost(testDocument as never), container as never)
  root.render(pager('/list?page=1', '/list?page=9'))
  const first = container
    .querySelectorAll('a[data-ui]')
    .filter((node) => node.getAttribute('data-ui') === 'pager-page')[0]
  const last = container
    .querySelectorAll('a[data-ui]')
    .filter((node) => node.getAttribute('data-ui') === 'pager-page')[1]
  root.render(pager(null, '/list?page=8'))
  assert.equal(
    container
      .querySelectorAll('a[data-ui]')
      .filter((node) => node.getAttribute('data-ui') === 'pager-page')[0],
    first,
  )
  assert.equal(
    container
      .querySelectorAll('a[data-ui]')
      .filter((node) => node.getAttribute('data-ui') === 'pager-page')[1],
    last,
  )
  assert.equal(first?.getAttribute('href'), null)
  assert.equal(first?.getAttribute('role'), 'link')
  assert.equal(first?.getAttribute('aria-disabled'), 'true')
  assert.equal(first?.getAttribute('tabindex'), '-1')
  root.render(pager('/list?page=1', null))
  assert.equal(
    container
      .querySelectorAll('a[data-ui]')
      .filter((node) => node.getAttribute('data-ui') === 'pager-page')[0],
    first,
  )
  assert.equal(
    container
      .querySelectorAll('a[data-ui]')
      .filter((node) => node.getAttribute('data-ui') === 'pager-page')[1],
    last,
  )
  assert.equal(last?.getAttribute('href'), null)
  assert.equal(last?.getAttribute('aria-disabled'), 'true')
})

test('design system: a bounded table keeps scrolling and headings in the table owner', () => {
  const markup = renderToString(
    createFaifoTableView(
      { id: 'bounded', config: faifoTableDemoConfig },
      {},
      { maxBlockSize: '320px' },
    ).view(),
  )
  assert.match(markup, /data-bounded="true"/)
  assert.match(markup, /max-block-size: 320px/)
  const plain = renderToString(createFaifoTableView({ id: 'plain', config: faifoTableDemoConfig }).view())
  assert.doesNotMatch(plain, /data-bounded="true"/)
  const css = readFileSync('packages/faifo-design/src/interactions/faifo-table/styles.css', 'utf8')
  assert.match(css, /\[data-bounded="true"\][^{]*\{[^}]*overflow-y: auto/s)
  assert.match(css, /\[data-bounded="true"\][^{]*\.fd-ft-col[^{]*\{[^}]*position: sticky/s)
})

test('design system: RecordPage hides the rail when stacked only when asked', async () => {
  const hidden = await renderToString(
    <RecordPage title="Order" body="Record fields" aside="Summary" asideWhenStacked="hidden" />,
  )
  assert.match(hidden, /data-aside-stacked="hidden"/u)
  assert.match(hidden, /data-ui="record-page-body"[\s\S]*?data-ui="record-page-aside"/u)
  assert.doesNotMatch(
    await renderToString(<RecordPage title="Order" body="Record fields" aside="Summary" />),
    /data-aside-stacked/u,
  )

  const css = readFileSync('packages/faifo-design/src/patterns/record-page/styles.css', 'utf8').replace(
    /\s+/gu,
    ' ',
  )
  const rules = [
    ...css.matchAll(
      /\.fd-record-page((?:\[data-aside-breakpoint="[\w-]+"\])?)\[data-aside-stacked="hidden"\] \.fd-record-page-aside \{ display: none; \}/gu,
    ),
  ]
  // The default stacking width, the grid's measure and both asideBreakpoint values.
  assert.deepEqual(rules.map((rule) => rule[1]).sort(), [
    '',
    '',
    '[data-aside-breakpoint="wide"]',
    '[data-aside-breakpoint="wide-window"]',
  ])
  assert.ok(rules[0]!.index > css.indexOf('@container record-page (width < 61.25rem)'))
})
