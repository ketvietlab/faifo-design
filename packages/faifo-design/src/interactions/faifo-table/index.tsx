import { guardBusyRows } from '../../runtime/busy-table.js'
import { each, type RenderChild as JSXChild, type RenderResult as TemplateResult } from '../../renderer.ts'
import { Icon } from '../../primitives/icon/index.tsx'
import {
  iconArrowDown,
  iconArrowUp,
  iconChevronDown,
  iconChevronLeft,
  iconChevronRight,
} from '../../primitives/icon/symbols.generated.ts'
import { effect, signal } from './table-state.ts'
import type { IslandController, IslandProps } from '@faifoapp/ketjs-view'
import { Avatar, Badge, Code } from '../../primitives/status/index.tsx'
import type { Tone } from '../../primitives/status/index.tsx'
import { EmptyState, Notice } from '../../primitives/feedback/index.tsx'
import { FormattedDate, FormattedMoney, FormattedNumber } from '../../record/formatted-values/index.tsx'
import { selectionRange } from './selection.ts'
import { Skeleton } from '../skeleton/index.tsx'
import { BULK_CLEAR_COMMAND } from '../../patterns/list-chrome/index.tsx'

export const HOOKS = [
  'faifo-table',
  'ft-scroll',
  'ft-selection-target',
  'ft-grid',
  'ft-colgroup',
  'ft-placeholder',
  'ft-select-col',
  'ft-select-all',
  'ft-col',
  'ft-sort-button',
  'ft-sort-icon',
  'ft-row',
  'ft-cell',
  'ft-person',
  'ft-select-cell',
  'ft-row-select',
  'ft-row-link',
  'ft-group-row',
  'ft-group-cell',
  'ft-group-toggle',
  'ft-group-indent',
  'ft-group-count',
  'ft-group-pager',
  'ft-pager',
  'ft-pager-label',
  'ft-pager-button',
  'ft-select-persisted',
  'ft-caption',
  'ft-tools',
] as const

export type FaifoTableRow = Record<string, unknown>

/**
 * A cell's shape as data, not code — a column's `format` has to cross the
 * island's server/browser props boundary as JSON (see `IslandController`),
 * so unlike a plain SSR table there is no `cell: (row) => JSX` closure here.
 * `custom` is the escape hatch for anything the other 7 kinds can't express.
 */
export type FaifoTableCellFormat =
  | { kind: 'text'; field: string }
  | { kind: 'number'; field: string; minimumFractionDigits?: number; maximumFractionDigits?: number }
  | { kind: 'currency'; field: string; currency: string }
  | { kind: 'date'; field: string }
  | { kind: 'status'; field: string; tones: Record<string, { label: string; tone: Tone }> }
  | { kind: 'identifier'; field: string }
  | { kind: 'person'; field: string }
  | { kind: 'link'; field: string; hrefField: string }
  | { kind: 'custom'; field: string; renderer: string; options?: Record<string, unknown> }

export type FaifoTableColumn = {
  key: string
  label: string
  format: FaifoTableCellFormat
  align?: 'start' | 'end'
  priority?: 'primary' | 'secondary' | 'tertiary'
  width?: 'narrow' | 'medium' | 'wide'
  /** Let descriptive content wrap within a bounded text column; rows grow as needed. */
  wrap?: boolean
  sortable?: boolean
  /** Native URL-driven sorting; takes precedence over the RPC sort handler. */
  sortHref?: string
  sortLabel?: string
  sortDirection?: 'asc' | 'desc' | null
  /** Semantic presentation hint for server-rendered custom cells. */
  kind?: 'text' | 'number' | 'currency' | 'date' | 'status' | 'identifier' | 'person' | 'media'
}

export type FaifoTableSort = { field: string; direction: 'asc' | 'desc' }

/**
 * `listFunction` is the only RPC a sort or page change ever calls — over the
 * same `callApi`/`/_ket/fn/` contract `relation-select`/`search-filter`
 * already use. There is deliberately no `countFunction` here: `listInput`
 * never changes from inside FaifoTable itself, so the row count it would
 * recompute is always the one `FaifoTableConfig.total` already holds from the
 * page's own initial render — the caller counts once, server-side, the same
 * way it already builds that first page. `groupFunction` is only needed when
 * `FaifoTableConfig.groupBy` is non-empty.
 */
export type FaifoTableManager = {
  listFunction: string
  groupFunction?: string
  listInput?: Record<string, unknown>
  pageSize?: number
}

/**
 * Targets an *external* form by id — e.g. a screen's existing bulk-action
 * form. Each selected row becomes a hidden `{fieldName}.{id}` input targeting
 * that form, the same "selected.<id>" convention a host application's bulk-action
 * forms already parse — so a form built for that convention needs no change.
 */
export type FaifoTableSelection = {
  formId: string
  fieldName?: string
}

/**
 * One group level's node. Reuses the same shape design-system's SSR
 * `TableGroup` and a host's `loadListGroups` already return — `children`
 * (subgroups) or `rows` (a leaf group's rows) are absent until that node is
 * expanded and fetched, or until the caller pre-populates them statically
 * (a manager-less demo can supply an already-open tree with no RPC needed).
 */
export type FaifoTableGroup = {
  id: string
  label: string
  count: number
  children?: FaifoTableGroup[]
  rows?: FaifoTableRow[]
  /** Zero-based row offset for this leaf group's current page. */
  offset?: number
  /** URL-driven trees explicitly carry their expansion state and next URL. */
  open?: boolean
  href?: string
  pager?: { label: string; prev?: string; next?: string }
}

export type FaifoTableLabels = {
  region?: string
  selectAll: string
  selectRow: string
  sortedAscending: string
  sortedDescending: string
  previousPage: string
  nextPage: string
  loading: string
  loadError: string
  retry: string
  empty: string
  emptyHint: string
}

export type FaifoTableConfig = {
  columns: FaifoTableColumn[]
  /** Fixed columns use narrow/medium/wide weights of 1/2/3, independent of row content. */
  layout?: 'auto' | 'fixed'
  /** First page, server-rendered — ignored once `groupBy` is non-empty. */
  rows: FaifoTableRow[]
  total: number
  idField: string
  locale?: string
  /** A `{id}`-interpolated href, replacing a function-typed `rowHref` that couldn't cross the props boundary. */
  rowHrefTemplate?: string
  /** The active group-by keys, in order — the array `search-filter`'s active Group By facets already produce. Empty ⇒ a flat table. */
  groupBy?: string[]
  /** The server-rendered top level, when `groupBy` is non-empty. */
  groups?: FaifoTableGroup[]
  selection?: FaifoTableSelection
  /** Omit for URL-driven tables whose rows are supplied by the page route. */
  manager?: FaifoTableManager
  page?: number
  sort?: FaifoTableSort | null
  /** False when the containing toolbar owns pagination. */
  pager?: false | { prev?: string; next?: string }
  labels: FaifoTableLabels
}

export type FaifoTableExtensions = Record<
  string,
  (value: unknown, row: FaifoTableRow, options: Record<string, unknown> | undefined) => TemplateResult
>

/** Server-owned collection cells keep their semantic markup and exact values.
 * URL navigation and native external-form controls require no island props.
 * The same FaifoTable renderer and CSS serve both this surface and the island.
 */
export type FaifoTableServerProps<Row> = {
  columns: Array<Omit<FaifoTableColumn, 'format' | 'sortable'> & { cell: (row: Row) => JSXChild }>
  /** Keep column geometry stable across sorting, paging, grouping and loading. */
  layout?: 'auto' | 'fixed'
  rows: readonly Row[]
  id: (row: Row) => string
  /** What the row's checkbox calls it; without it, the leading column's plain value, then the id. */
  rowName?: (row: Row) => string
  rowHref?: (row: Row) => string
  rowLink?: boolean
  /**
   * An outline, as a financial statement has: the row's depth (0 at the top). The first
   * cell's content indents one step per level; every row keeps the same columns.
   */
  rowLevel?: (row: Row) => number | null
  /** A row that heads the rows below it (`group`) or adds them up (`total`) reads stronger. */
  rowEmphasis?: (row: Row) => FaifoTableRowEmphasis | null
  /** The id of the row the reader came back to from its record page (see `rowAnchorHref`). */
  currentRow?: string | null
  /**
   * The rows on screen are being replaced: they dim and take no click, Enter or Space, their controls
   * read as unavailable, and `labels.loading` is announced. Pass `false` while nothing is pending, so
   * the announcement's live region is on the page before the wait begins.
   */
  busy?: boolean
  /** Initial read: non-interactive placeholders with the table's column/selection geometry. */
  loading?: { rows: number; lines?: Readonly<Record<string, 1 | 2>> }
  caption?: string | null
  tools?: JSXChild
  responsive?: 'scroll' | 'stack'
  /** Collection-owned viewport budget. The table owns scrolling and sticky headings. */
  maxBlockSize?: string | null
  gutter?: 'compact'
  selection?: FaifoTableSelection
  groups?: readonly (Omit<FaifoTableGroup, 'rows' | 'children' | 'href'> & {
    href: string
    rows?: readonly Row[]
    children?: FaifoTableServerProps<Row>['groups']
  })[]
  /** Client composition only: keep page-local selection outside a render-pure table. */
  selectionState?: {
    ids: readonly string[]
    anchor?: string | null
    onChange: (ids: string[], anchor: string | null) => void
  }
  sort?: FaifoTableSort | null
  labels: FaifoTableLabels
}

export type FaifoTableRowEmphasis = 'group' | 'total'

type ServerRendering = {
  rowName?: (row: FaifoTableRow) => string
  maxBlockSize?: string | null
  rowHref?: (row: FaifoTableRow) => string
  rowLink?: boolean
  rowLevel?: (row: FaifoTableRow) => number | null
  rowEmphasis?: (row: FaifoTableRow) => FaifoTableRowEmphasis | null
  currentRow?: string | null
  busy?: boolean
  loading?: boolean
  selectionState?: FaifoTableServerProps<unknown>['selectionState']
  caption?: string | null
  tools?: JSXChild
  responsive?: 'scroll' | 'stack'
  gutter?: 'compact'
}

export const FaifoTable = <Row,>(props: FaifoTableServerProps<Row>): TemplateResult => {
  const wrap = (row: Row): FaifoTableRow => ({ id: props.id(row), source: row })
  const groups = (nodes: NonNullable<FaifoTableServerProps<Row>['groups']>): FaifoTableGroup[] =>
    nodes.map((node) => ({
      ...node,
      rows: node.rows?.map(wrap),
      children: node.children ? groups(node.children) : undefined,
    }))
  const extensions: FaifoTableExtensions = Object.fromEntries(
    props.columns.map((column) => [
      column.key,
      (_value: unknown, row: FaifoTableRow) =>
        props.loading ? (
          <span
            data-ui="ft-placeholder"
            class="fd-ft-placeholder"
            data-lines={String(props.loading.lines?.[column.key] ?? 1)}
          >
            <Skeleton
              label={props.labels.loading}
              lines={props.loading.lines?.[column.key] ?? 1}
              decorative
            />
          </span>
        ) : (
          <>{column.cell(row.source as Row)}</>
        ),
    ]),
  )
  return createFaifoTableView(
    {
      id: 'server-collection',
      config: {
        layout: props.layout,
        columns: props.columns.map(({ cell: _cell, ...column }) => ({
          ...column,
          sortHref: props.loading ? undefined : column.sortHref,
          sortable: false,
          format: { kind: 'custom', field: 'source', renderer: column.key },
        })),
        rows: props.loading
          ? Array.from(
              { length: Math.max(1, Math.min(100, Math.trunc(props.loading.rows) || 1)) },
              (_, index) => ({ id: `loading-${index}` }),
            )
          : props.rows.map(wrap),
        total: props.rows.length,
        idField: 'id',
        groupBy: !props.loading && props.groups?.length ? ['server'] : [],
        groups: !props.loading && props.groups ? groups(props.groups) : undefined,
        selection: props.selection,
        sort: props.sort,
        pager: false,
        labels: props.labels,
      },
    },
    extensions,
    {
      rowName: !props.loading && props.rowName ? (row) => props.rowName!(row.source as Row) : undefined,
      rowHref: !props.loading && props.rowHref ? (row) => props.rowHref!(row.source as Row) : undefined,
      rowLink: props.rowLink,
      rowLevel: !props.loading && props.rowLevel ? (row) => props.rowLevel!(row.source as Row) : undefined,
      rowEmphasis:
        !props.loading && props.rowEmphasis ? (row) => props.rowEmphasis!(row.source as Row) : undefined,
      currentRow: props.currentRow,
      busy: props.busy,
      loading: Boolean(props.loading),
      selectionState: props.selectionState,
      caption: props.caption,
      tools: props.tools,
      responsive: props.responsive,
      maxBlockSize: props.maxBlockSize,
      gutter: props.gutter,
    },
  ).view() as TemplateResult
}

type FaifoTableIslandProps = IslandProps & { id: string; config: FaifoTableConfig }
type ApiPayload = { ok?: boolean; value?: unknown; message?: unknown; errors?: Array<{ message?: unknown }> }

const string = (value: unknown): string => (value == null ? '' : String(value))

/**
 * Below 10,000, the exact count. At or above it, rounded down to the nearest
 * 10,000 and shown as an open-ended "≥" figure (`"110K+"`) instead of the
 * exact number — a filtered COUNT over a very large table is expensive
 * enough that callers are expected to cache it (see `partner.countPartners`
 * for the pattern), and a cached count is itself already a snapshot, so
 * presenting it as exact would overstate a precision nobody is maintaining.
 */
const formatApproxCount = (total: number): string =>
  total < 10_000 ? String(total) : `${Math.floor(total / 10_000) * 10}K+`

const callApi = async (name: string, input: unknown): Promise<unknown> => {
  const response = await fetch(`/_ket/fn/${encodeURIComponent(name)}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  })
  const payload = (await response.json()) as ApiPayload
  if (!response.ok || payload.ok === false) {
    const domainError = payload.errors?.[0]
    throw new Error(string(domainError?.message ?? payload.message ?? `HTTP ${response.status}`))
  }
  return payload.value
}

const pathKey = (path: readonly string[]): string => JSON.stringify(path)

/** Replaces the node identified by `path` (matching each level's `id`) via `updater`. */
const updateNodeAt = (
  nodes: readonly FaifoTableGroup[],
  path: readonly string[],
  updater: (node: FaifoTableGroup) => FaifoTableGroup,
): FaifoTableGroup[] => {
  const [head, ...rest] = path
  return nodes.map((node) => {
    if (node.id !== head) return node
    return rest.length
      ? { ...node, children: updateNodeAt(node.children ?? [], rest, updater) }
      : updater(node)
  })
}

const tableSelector = '[data-ui="faifo-table"]'
// Render-pure tables need property writes once a checkbox is clicked or the header is mixed.
const watchedTables = new Set<HTMLElement>()
const pendingSelectionSync = new WeakSet<Document>()
const syncWatchedTables = (document: Document): void => {
  for (const all of document.querySelectorAll('[data-ui="ft-select-all"][aria-checked="mixed"]')) {
    const table = all.closest<HTMLElement>(tableSelector)
    if (table?.hasAttribute('data-server')) watchedTables.add(table)
  }
  for (const element of watchedTables) {
    if (!element.isConnected) {
      watchedTables.delete(element)
      continue
    }
    if (element.ownerDocument !== document) continue
    for (const box of element.querySelectorAll<HTMLInputElement>('[data-ui="ft-row-select"]')) {
      if (box.closest(tableSelector) === element) box.checked = box.hasAttribute('checked')
    }
    const all = element.querySelector<HTMLInputElement>('[data-ui="ft-select-all"]')
    if (all) {
      all.checked = all.hasAttribute('checked')
      all.indeterminate = all.getAttribute('aria-checked') === 'mixed'
    }
  }
}
const syncAfterRender = (template: TemplateResult, controlled: boolean): TemplateResult => {
  if (!controlled || typeof document === 'undefined') return template
  const owner = document
  if (!pendingSelectionSync.has(owner)) {
    pendingSelectionSync.add(owner)
    queueMicrotask(() => {
      pendingSelectionSync.delete(owner)
      syncWatchedTables(owner)
    })
  }
  return template
}

export function createFaifoTableView(
  props: FaifoTableIslandProps,
  extensions?: FaifoTableExtensions,
  server?: ServerRendering,
  standalone?: { onSelectionChange: (ids: string[]) => void },
): IslandController {
  const { config } = props
  const labels = config.labels
  const manager = config.manager ?? { listFunction: '' }
  const pageSize = manager.pageSize ?? 50
  const columns = standalone
    ? config.columns.map((column) => ({ ...column, sortable: false }))
    : config.columns

  const rows = signal<FaifoTableRow[]>(config.rows ?? [])
  const total = signal(config.total ?? 0)
  const page = signal(config.page ?? 1)
  const sort = signal<FaifoTableSort | null>(config.sort ?? null)
  const groupBy = signal<string[]>(config.groupBy ?? [])
  const groups = signal<FaifoTableGroup[]>(config.groups ?? [])
  const initialOpen = (nodes: FaifoTableGroup[], path: string[] = []): string[] =>
    nodes.flatMap((node) => {
      const next = [...path, node.id]
      const open = node.open ?? (node.rows !== undefined || node.children !== undefined)
      return open ? [pathKey(next), ...initialOpen(node.children ?? [], next)] : []
    })
  const openGroups = signal<Set<string>>(new Set(initialOpen(config.groups ?? [])))
  const selectedIds = signal<Set<string>>(new Set())
  const loading = signal(false)
  // The rows on screen are being replaced. Reading one group leaves the other rows current.
  const stale = signal(false)
  const error = signal('')

  const isGrouped = (): boolean => groupBy().length > 0
  // Flat `sortField`/`sortDirection` scalars, matching the manager RPCs'
  // own input schema convention (e.g. `partner.listPartners`) rather than a
  // nested object those schemas would need extra shape to accept.
  const sortParams = (): { sortField?: string; sortDirection?: 'asc' | 'desc' } => {
    const current = sort()
    return current ? { sortField: current.field, sortDirection: current.direction } : {}
  }
  const idOf = (row: FaifoTableRow): string => string(row[config.idField])
  const selected = (): ReadonlySet<string> =>
    server?.selectionState ? new Set(server.selectionState.ids) : selectedIds()
  const setSelected = (ids: Set<string>, anchor: string | null): void => {
    if (server?.selectionState) server.selectionState.onChange([...ids], anchor)
    else {
      selectedIds.set(ids)
      standalone?.onSelectionChange([...ids])
    }
  }
  const isSelected = (row: FaifoTableRow): boolean => selected().has(idOf(row))
  // A row is announced by its leading cell (the name the reader sees), falling back to its id.
  const rowNameOf = (row: FaifoTableRow): string => {
    const named = server?.rowName?.(row)
    if (named?.trim()) return named
    const key = config.columns[0]?.key
    // A server-rendered row carries its record in `source`; name it by the same leading field.
    const source =
      row.source && typeof row.source === 'object' ? (row.source as Record<string, unknown>) : undefined
    const lead = key ? (row[key] ?? source?.[key]) : undefined
    return typeof lead === 'string' && lead.trim()
      ? lead
      : typeof lead === 'number'
        ? String(lead)
        : idOf(row)
  }

  // The row a Shift-click extends from: the last row the reader toggled.
  let selectionAnchor: string | null = server?.selectionState?.anchor ?? null

  /**
   * Toggle one row, or with `extend` every visible row from the anchor to it.
   * The whole range takes the state the clicked row moves to, so a Shift-click
   * on a checked row clears the range as readily as one on an empty row fills it.
   */
  const toggleSelect = (row: FaifoTableRow, extend = false): void => {
    const id = idOf(row)
    const next = new Set(selected())
    const select = !next.has(id)
    for (const key of selectionRange(visibleRows().map(idOf), selectionAnchor, id, extend)) {
      if (select) next.add(key)
      else next.delete(key)
    }
    selectionAnchor = id
    setSelected(next, id)
  }

  const visibleRows = (): FaifoTableRow[] => (isGrouped() ? flattenVisibleRows(groups(), []) : rows())

  const flattenVisibleRows = (nodes: readonly FaifoTableGroup[], path: readonly string[]): FaifoTableRow[] =>
    nodes.flatMap((node) => {
      if (!openGroups().has(pathKey([...path, node.id]))) return []
      return [...(node.rows ?? []), ...flattenVisibleRows(node.children ?? [], [...path, node.id])]
    })

  const visibleSelection = (visible: FaifoTableRow[], ids: ReadonlySet<string>): 'none' | 'mixed' | 'all' => {
    const count = visible.filter((row) => ids.has(idOf(row))).length
    return count === 0 ? 'none' : count === visible.length ? 'all' : 'mixed'
  }

  const toggleSelectAllVisible = (): void => {
    const visible = visibleRows().map(idOf)
    const allSelected = visible.every((id) => selected().has(id))
    const next = new Set(selected())
    for (const id of visible) {
      if (allSelected) next.delete(id)
      else next.add(id)
    }
    setSelected(next, null)
  }

  // Reads overlap when the reader sorts or pages again before an answer. Only the latest read of the rows, or
  // of one group, may show its answer or its failure and end the wait.
  let latestRead = 0
  let flatRead = 0
  const groupReads = new Map<string, number>()

  const fetchFlat = async (): Promise<void> => {
    if (!manager.listFunction) return
    const read = ++latestRead
    flatRead = read
    loading.set(true)
    stale.set(true)
    error.set('')
    try {
      // `limit`/`offset`, not `page`/`pageSize` — the same pagination shape
      // other manager RPCs (e.g. `relation-select`'s) already use.
      const input = {
        ...(manager.listInput ?? {}),
        ...sortParams(),
        limit: pageSize,
        offset: (page() - 1) * pageSize,
      }
      // No `countFunction` call here: `manager.listInput` never changes from
      // inside FaifoTable itself (sort/page are the only client-driven state),
      // so the row count a sort or page change would recompute is always the
      // same one `total` already holds from the initial config — recounting
      // on every click would just repeat the same expensive query for free.
      const listValue = await callApi(manager.listFunction, input)
      if (read !== flatRead) return
      rows.set(Array.isArray(listValue) ? (listValue as FaifoTableRow[]) : [])
    } catch {
      if (read === flatRead) error.set(labels.loadError)
    } finally {
      if (read === flatRead) {
        loading.set(false)
        stale.set(false)
      }
    }
  }

  const toggleSort = (column: FaifoTableColumn): void => {
    if (!column.sortable || isGrouped()) return
    const current = sort()
    sort.set(
      !current || current.field !== column.key
        ? { field: column.key, direction: 'asc' }
        : current.direction === 'asc'
          ? { field: column.key, direction: 'desc' }
          : null,
    )
    page.set(1)
    void fetchFlat()
  }

  const goToPage = (target: number): void => {
    if (target < 1 || isGrouped()) return
    page.set(target)
    void fetchFlat()
  }

  const nodeAt = (path: readonly string[]): FaifoTableGroup | null => {
    let level = groups()
    let node: FaifoTableGroup | null = null
    for (const id of path) {
      node = level.find((candidate) => candidate.id === id) ?? null
      if (!node) return null
      level = node.children ?? []
    }
    return node
  }

  const fetchGroupLevel = async (path: readonly string[]): Promise<void> => {
    const depth = path.length
    const keys = groupBy()
    const key = pathKey(path)
    const read = ++latestRead
    groupReads.set(key, read)
    loading.set(true)
    error.set('')
    try {
      if (depth === keys.length) {
        if (!manager.listFunction) return
        const node = nodeAt(path)
        const offset = node?.offset ?? 0
        const value = (await callApi(manager.listFunction, {
          ...(manager.listInput ?? {}),
          groupBy: keys,
          groupPath: path,
          ...sortParams(),
          limit: pageSize,
          offset,
        })) as unknown
        if (groupReads.get(key) !== read) return
        groups.set(
          updateNodeAt(groups(), path, (node) => ({
            ...node,
            rows: Array.isArray(value) ? (value as FaifoTableRow[]) : [],
            offset,
          })),
        )
      } else {
        if (!manager.groupFunction) return
        const value = (await callApi(manager.groupFunction, {
          ...(manager.listInput ?? {}),
          groupBy: keys,
          path,
        })) as Array<{ id: string; label: string; count: number }>
        if (groupReads.get(key) !== read) return
        groups.set(
          updateNodeAt(groups(), path, (node) => ({
            ...node,
            children: (value ?? []).map((child) => ({
              id: child.id,
              label: child.label,
              count: child.count,
            })),
          })),
        )
      }
    } catch {
      if (groupReads.get(key) === read) error.set(labels.loadError)
    } finally {
      if (groupReads.get(key) === read) {
        groupReads.delete(key)
        loading.set(groupReads.size > 0)
      }
    }
  }

  const toggleGroup = (path: readonly string[]): void => {
    const key = pathKey(path)
    const next = new Set(openGroups())
    if (next.has(key)) {
      next.delete(key)
      openGroups.set(next)
      return
    }
    next.add(key)
    openGroups.set(next)
    const node = nodeAt(path)
    if (node && node.children === undefined && node.rows === undefined) void fetchGroupLevel(path)
  }

  const goToGroupPage = (path: readonly string[], offset: number): void => {
    const node = nodeAt(path)
    if (!node || offset < 0 || offset >= node.count) return
    groups.set(updateNodeAt(groups(), path, (held) => ({ ...held, rows: undefined, offset })))
    void fetchGroupLevel(path)
  }

  const rowHrefFor = (row: FaifoTableRow): string =>
    config.rowHrefTemplate ? config.rowHrefTemplate.replace('{id}', encodeURIComponent(idOf(row))) : ''

  const renderCell = (row: FaifoTableRow, format: FaifoTableCellFormat): TemplateResult => {
    const value = row[format.field]
    switch (format.kind) {
      case 'text':
        return <>{string(value)}</>
      case 'number':
        return typeof value === 'number' ? (
          <FormattedNumber
            locale={config.locale}
            value={value}
            minimumFractionDigits={format.minimumFractionDigits}
            maximumFractionDigits={format.maximumFractionDigits}
          />
        ) : (
          <>—</>
        )
      case 'currency':
        return typeof value === 'number' ||
          (typeof value === 'string' && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim())) ? (
          <FormattedMoney value={value} currency={format.currency} locale={config.locale} />
        ) : (
          <>—</>
        )
      case 'date':
        return <FormattedDate value={string(value)} locale={config.locale} />
      case 'status': {
        const entry = format.tones[string(value)]
        return entry ? <Badge label={entry.label} tone={entry.tone} /> : <>{string(value)}</>
      }
      case 'identifier':
        return value ? <Code value={string(value)} /> : <>—</>
      case 'person':
        return (
          <span data-ui="ft-person" class="fd-ft-person">
            <Avatar name={string(value)} />
            <span>{string(value)}</span>
          </span>
        )
      case 'link':
        return (
          <a data-ui="ft-row-link" class="fd-ft-row-link" href={string(row[format.hrefField])}>
            {string(value)}
          </a>
        )
      case 'custom': {
        const renderer = extensions?.[format.renderer]
        return renderer ? renderer(value, row, format.options) : <>{string(value)}</>
      }
    }
  }

  const waiting = (): boolean => stale() || server?.busy === true
  const unavailable = (): 'true' | null => (waiting() ? 'true' : null)

  const isCurrent = (row: FaifoTableRow): boolean =>
    server?.currentRow != null && server.currentRow === idOf(row)

  // An outline level beyond a few steps would push the subject out of its column.
  const levelOf = (row: FaifoTableRow): number => {
    const level = Math.trunc(Number(server?.rowLevel?.(row) ?? 0))
    return Number.isFinite(level) ? Math.min(Math.max(level, 0), 4) : 0
  }
  const emphasisOf = (row: FaifoTableRow): FaifoTableRowEmphasis | null => {
    const emphasis = server?.rowEmphasis?.(row)
    return emphasis === 'group' || emphasis === 'total' ? emphasis : null
  }

  // The `checked` binding writes the attribute, which stops driving a box once the user has
  // ticked it. Write the live property (and the select-all state) from the selection so a
  // selection cleared elsewhere (sort, search, history) cannot leave a ticked box behind.
  const syncSelectionBoxes = (element: HTMLElement): void => {
    const ids = selected()
    const state = visibleSelection(visibleRows(), ids)
    const apply = (): void => {
      const all = element.querySelector<HTMLInputElement>('[data-ui="ft-select-all"]')
      if (all) {
        all.checked = state === 'all'
        all.indeterminate = state === 'mixed'
      }
      for (const box of element.querySelectorAll<HTMLInputElement>('[data-ui="ft-row-select"]')) {
        const id = box.closest('tr')?.getAttribute('data-row')
        if (id != null) box.checked = ids.has(id)
      }
    }
    apply()
    // Rows patched after this runs are covered by the next microtask.
    queueMicrotask(apply)
  }
  // The render-pure table has no mount hook. Register clicked boxes so later renders can
  // restore their live properties from the rendered selection even when the nodes stay put.
  const watchSelection = (event: Event): void => {
    if (!server?.selectionState) return
    const origin =
      event.currentTarget instanceof Element ? event.currentTarget : (event.target as Element | null)
    const element = origin?.closest?.<HTMLElement>(tableSelector)
    if (element) watchedTables.add(element)
  }

  const selectAllView = (): TemplateResult => {
    const state = visibleSelection(visibleRows(), selected())
    return (
      <th data-ui="ft-select-col" class="fd-ft-select-col" scope="col">
        <label data-ui="ft-selection-target" class="fd-ft-selection-target">
          <input
            data-ui="ft-select-all"
            class="fd-ft-select-all"
            form={server ? config.selection?.formId : undefined}
            disabled={server?.loading}
            type="checkbox"
            autocomplete="off"
            checked={state === 'all'}
            aria-checked={state === 'mixed' ? 'mixed' : undefined}
            aria-disabled={unavailable()}
            aria-label={labels.selectAll}
            onChange={(event: Event) => {
              watchSelection(event)
              toggleSelectAllVisible()
            }}
          />
        </label>
      </th>
    )
  }

  const tableRow = (row: FaifoTableRow): TemplateResult => (
    <tr
      data-ui="ft-row"
      class="fd-ft-row"
      data-row={idOf(row)}
      data-selected={isSelected(row) ? 'true' : null}
      data-current={isCurrent(row) ? 'true' : null}
      data-row-href={server?.rowHref?.(row)}
      data-level={levelOf(row) ? String(levelOf(row)) : null}
      data-emphasis={emphasisOf(row)}
      style={levelOf(row) ? `--kt-row-level: ${levelOf(row)}` : undefined}
      tabindex={server?.rowHref && server.rowLink === false ? 0 : null}
    >
      {config.selection ? (
        <td data-ui="ft-select-cell" class="fd-ft-select-cell">
          <label
            data-ui="ft-selection-target"
            class="fd-ft-selection-target"
            // Shift extends the selection; without this it also extends the text selection.
            onMouseDown={(event: MouseEvent) => {
              if (event.shiftKey) event.preventDefault()
            }}
          >
            <input
              data-ui="ft-row-select"
              class="fd-ft-row-select"
              disabled={server?.loading}
              type="checkbox"
              autocomplete="off"
              name={server ? `${config.selection.fieldName ?? 'selected'}.${idOf(row)}` : undefined}
              value={server ? '1' : undefined}
              form={server ? config.selection.formId : undefined}
              checked={isSelected(row)}
              aria-disabled={unavailable()}
              aria-label={`${labels.selectRow}: ${rowNameOf(row)}`}
              onClick={(event: Event) => {
                watchSelection(event)
                toggleSelect(row, (event as MouseEvent).shiftKey)
              }}
            />
          </label>
        </td>
      ) : null}
      {each(
        columns,
        (column) => column.key,
        (column, index) => (
          <td
            data-ui="ft-cell"
            class="fd-ft-cell"
            data-col={column.key}
            data-align={column.align ?? 'start'}
            data-kind={column.kind ?? column.format.kind}
            data-wrap={column.wrap ? 'true' : null}
            data-width={column.width ?? null}
            data-priority={column.priority ?? 'secondary'}
            data-label={server?.responsive === 'stack' ? column.label : null}
          >
            {index === 0 && (config.rowHrefTemplate || (server?.rowHref && server.rowLink !== false)) ? (
              <a
                data-ui="ft-row-link"
                class="fd-ft-row-link"
                data-primary="true"
                href={server?.rowHref?.(row) ?? rowHrefFor(row)}
                aria-current={isCurrent(row) ? 'true' : null}
                aria-disabled={unavailable()}
              >
                {renderCell(row, column.format)}
              </a>
            ) : (
              renderCell(row, column.format)
            )}
          </td>
        ),
      )}
    </tr>
  )

  const groupSpan = (): number => columns.length + (config.selection ? 1 : 0)

  const groupRowView = (node: FaifoTableGroup, path: readonly string[], depth: number): TemplateResult => {
    const open = openGroups().has(pathKey(path))
    const offset = node.offset ?? 0
    const hasPager =
      node.pager !== undefined ||
      (!standalone && node.rows !== undefined && node.count > pageSize && !node.href)
    const from = node.count === 0 ? 0 : offset + 1
    const to = Math.min(offset + (node.rows?.length ?? 0), node.count)
    return (
      <>
        <tr data-ui="ft-group-row" class="fd-ft-group-row" data-depth={String(depth)}>
          <td data-ui="ft-group-cell" class="fd-ft-group-cell" colSpan={String(groupSpan())}>
            {node.href ? (
              <a
                data-ui="ft-group-toggle"
                class="fd-ft-group-toggle"
                href={node.href}
                aria-expanded={String(open)}
                aria-disabled={unavailable()}
              >
                <span
                  data-ui="ft-group-indent"
                  class="fd-ft-group-indent"
                  style={`--kt-group-depth: ${depth}`}
                  aria-hidden="true"
                />
                <Icon icon={open ? iconChevronDown : iconChevronRight} size="small" />
                <span>{node.label}</span>
                <span data-ui="ft-group-count" class="fd-ft-group-count">
                  {String(node.count)}
                </span>
              </a>
            ) : (
              <button
                data-ui="ft-group-toggle"
                class="fd-ft-group-toggle"
                type="button"
                aria-expanded={String(open)}
                aria-disabled={unavailable()}
                onClick={() => toggleGroup(path)}
              >
                <span
                  data-ui="ft-group-indent"
                  class="fd-ft-group-indent"
                  style={`--kt-group-depth: ${depth}`}
                  aria-hidden="true"
                />
                <Icon icon={open ? iconChevronDown : iconChevronRight} size="small" />
                <span>{node.label}</span>
                <span data-ui="ft-group-count" class="fd-ft-group-count">
                  {String(node.count)}
                </span>
              </button>
            )}
          </td>
        </tr>
        {open && node.children
          ? each(
              node.children,
              (child) => child.id,
              (child) => groupRowView(child, [...path, child.id], depth + 1),
            )
          : null}
        {open && node.rows ? each(node.rows, idOf, tableRow) : null}
        {open && hasPager ? (
          <tr data-ui="ft-group-pager" class="fd-ft-group-pager">
            <td colSpan={String(groupSpan())}>
              {node.pager ? (
                navigationPager(node.pager)
              ) : (
                <div data-ui="ft-pager" class="fd-ft-pager">
                  <span
                    data-ui="ft-pager-label"
                    class="fd-ft-pager-label"
                  >{`${from}–${to} / ${formatApproxCount(node.count)}`}</span>
                  <button
                    data-ui="ft-pager-button"
                    class="fd-ft-pager-button"
                    data-direction="prev"
                    type="button"
                    disabled={offset === 0}
                    aria-label={labels.previousPage}
                    onClick={() => goToGroupPage(path, Math.max(0, offset - pageSize))}
                  >
                    <Icon icon={iconChevronLeft} size="small" />
                  </button>
                  <button
                    data-ui="ft-pager-button"
                    class="fd-ft-pager-button"
                    data-direction="next"
                    type="button"
                    disabled={offset + pageSize >= node.count}
                    aria-label={labels.nextPage}
                    onClick={() => goToGroupPage(path, offset + pageSize)}
                  >
                    <Icon icon={iconChevronRight} size="small" />
                  </button>
                </div>
              )}
            </td>
          </tr>
        ) : null}
      </>
    )
  }

  const columnHeader = (column: FaifoTableColumn): TemplateResult => {
    const active = sort()?.field === column.key
    const direction = column.sortDirection ?? (active ? (sort()?.direction ?? null) : null)
    return (
      <th
        data-ui="ft-col"
        class="fd-ft-col"
        data-col={column.key}
        data-align={column.align ?? 'start'}
        data-kind={column.kind ?? column.format.kind}
        data-priority={column.priority ?? 'secondary'}
        data-width={column.width ?? null}
        data-sortable={column.sortHref || (column.sortable && !isGrouped()) ? 'true' : null}
        aria-sort={direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : null}
        scope="col"
      >
        {column.sortHref ? (
          <a
            data-ui="ft-sort-button"
            class="fd-ft-sort-button"
            href={column.sortHref}
            aria-label={column.sortLabel}
          >
            <span>{column.label}</span>
            {direction ? (
              <span data-ui="ft-sort-icon" class="fd-ft-sort-icon" aria-hidden="true">
                <Icon icon={direction === 'asc' ? iconArrowUp : iconArrowDown} size="small" />
              </span>
            ) : null}
          </a>
        ) : column.sortable && !isGrouped() ? (
          <button
            data-ui="ft-sort-button"
            class="fd-ft-sort-button"
            type="button"
            onClick={() => toggleSort(column)}
          >
            <span>{column.label}</span>
            {direction ? (
              <span
                data-ui="ft-sort-icon"
                class="fd-ft-sort-icon"
                aria-hidden="true"
                title={direction === 'asc' ? labels.sortedAscending : labels.sortedDescending}
              >
                <Icon icon={direction === 'asc' ? iconArrowUp : iconArrowDown} size="small" />
              </span>
            ) : null}
          </button>
        ) : (
          column.label
        )}
      </th>
    )
  }

  const navigationPager = (links: { label: string; prev?: string; next?: string }): TemplateResult => (
    <div data-ui="ft-pager" class="fd-ft-pager">
      <span data-ui="ft-pager-label" class="fd-ft-pager-label">
        {links.label}
      </span>
      {links.prev ? (
        <a
          data-ui="ft-pager-button"
          class="fd-ft-pager-button"
          data-direction="prev"
          href={links.prev}
          aria-label={labels.previousPage}
        >
          <Icon icon={iconChevronLeft} size="small" />
        </a>
      ) : null}
      {links.next ? (
        <a
          data-ui="ft-pager-button"
          class="fd-ft-pager-button"
          data-direction="next"
          href={links.next}
          aria-label={labels.nextPage}
        >
          <Icon icon={iconChevronRight} size="small" />
        </a>
      ) : null}
    </div>
  )

  const pagerView = (): TemplateResult => {
    const totalPages = Math.max(1, Math.ceil(total() / pageSize))
    const from = total() === 0 ? 0 : (page() - 1) * pageSize + 1
    const to = Math.min(page() * pageSize, total())
    if (config.pager)
      return navigationPager({ ...config.pager, label: `${from}–${to} / ${formatApproxCount(total())}` })
    return (
      <div data-ui="ft-pager" class="fd-ft-pager">
        <span
          data-ui="ft-pager-label"
          class="fd-ft-pager-label"
        >{`${from}–${to} / ${formatApproxCount(total())}`}</span>
        <button
          data-ui="ft-pager-button"
          class="fd-ft-pager-button"
          data-direction="prev"
          type="button"
          disabled={page() <= 1}
          aria-label={labels.previousPage}
          onClick={() => goToPage(page() - 1)}
        >
          <Icon icon={iconChevronLeft} size="small" />
        </button>
        <button
          data-ui="ft-pager-button"
          class="fd-ft-pager-button"
          data-direction="next"
          type="button"
          disabled={page() >= totalPages}
          aria-label={labels.nextPage}
          onClick={() => goToPage(page() + 1)}
        >
          <Icon icon={iconChevronRight} size="small" />
        </button>
      </div>
    )
  }

  const persistedInputs = (): TemplateResult | null =>
    config.selection && !server ? (
      <div data-ui="ft-select-persisted" class="fd-ft-select-persisted" aria-hidden="true">
        {each(
          [...selectedIds()],
          (id) => id,
          (id) => (
            <input
              type="hidden"
              name={`${config.selection?.fieldName ?? 'selected'}.${id}`}
              value="1"
              form={config.selection?.formId}
            />
          ),
        )}
      </div>
    ) : null

  const fixedColumns = config.layout === 'fixed'
  const columnWeight = (column: FaifoTableColumn): number =>
    column.width === 'wide' ? 3 : column.width === 'narrow' ? 1 : 2
  const columnUnits = Math.max(
    1,
    columns.reduce((total, column) => total + columnWeight(column), 0),
  )
  const selectionRem = config.selection ? 2.5 : 0

  return {
    view: () =>
      syncAfterRender(
        <>
          {/* Assistive technology may hold back what changes inside a busy region, so this stays outside it. */}
          {(standalone || manager.listFunction || server?.busy !== undefined) && (
            <span data-ui="visually-hidden" class="fd-visually-hidden" role="status">
              {waiting() ? labels.loading : ''}
            </span>
          )}
          <div
            data-ui="faifo-table"
            class="fd-faifo-table"
            data-server={server ? 'true' : null}
            data-responsive={server?.responsive}
            data-has-sort={
              columns.some((column) => column.sortHref || (column.sortable && !isGrouped())) ? 'true' : null
            }
            data-gutter={server?.gutter}
            data-layout={fixedColumns ? 'fixed' : null}
            style={
              fixedColumns
                ? `--kt-column-units: ${columnUnits}; --kt-selection-width: ${selectionRem}rem`
                : undefined
            }
            data-busy={loading() || server?.busy ? 'true' : null}
            aria-busy={server?.loading || waiting() ? 'true' : null}
            data-loading={server?.loading ? 'true' : null}
          >
            {server?.tools !== undefined && (
              <div data-ui="ft-tools" class="fd-ft-tools">
                {server.tools}
              </div>
            )}
            {error() ? (
              <Notice
                tone="danger"
                title={labels.loadError}
                message={error()}
                actions={
                  <button type="button" onClick={() => void (isGrouped() ? undefined : fetchFlat())}>
                    {labels.retry}
                  </button>
                }
              />
            ) : null}
            {persistedInputs()}
            {(isGrouped() ? groups().length === 0 : rows().length === 0) ? (
              <EmptyState title={labels.empty} message={labels.emptyHint} />
            ) : (
              <div
                data-ui="ft-scroll"
                class="fd-ft-scroll"
                data-bounded={server?.maxBlockSize ? 'true' : null}
                style={server?.maxBlockSize ? `max-block-size: ${server.maxBlockSize}` : undefined}
                tabindex="0"
                role="region"
                aria-label={labels.region ?? 'Results'}
              >
                <table data-ui="ft-grid" class="fd-ft-grid">
                  {server?.caption && (
                    <caption data-ui="ft-caption" class="fd-ft-caption">
                      {server.caption}
                    </caption>
                  )}
                  {fixedColumns ? (
                    <colgroup data-ui="ft-colgroup" class="fd-ft-colgroup">
                      {config.selection ? <col data-ui="ft-select-col" class="fd-ft-select-col" /> : null}
                      {columns.map((column) => {
                        // Plain percentages: table layout treats a width that mixes a percentage with
                        // a length as auto, which shares the width equally. The browser fits these
                        // shares beside the fixed selection column.
                        const share = (columnWeight(column) / columnUnits) * 100
                        return <col data-col={column.key} style={`width: ${share}%`} />
                      })}
                    </colgroup>
                  ) : null}
                  <thead>
                    <tr>
                      {config.selection ? selectAllView() : null}
                      {each(columns, (column) => column.key, columnHeader)}
                    </tr>
                  </thead>
                  <tbody>
                    {isGrouped()
                      ? each(
                          groups(),
                          (node) => node.id,
                          (node) => groupRowView(node, [node.id], 0),
                        )
                      : each(rows(), idOf, tableRow)}
                  </tbody>
                </table>
              </div>
            )}
            {!isGrouped() && (config.pager || (!standalone && config.pager !== false)) ? pagerView() : null}
          </div>
        </>,
        Boolean(config.selection && server?.selectionState),
      ),
    mount: ({ root, lifetime }) => {
      const stop = effect(() => syncSelectionBoxes(root as unknown as HTMLElement))
      lifetime.addEventListener('abort', stop, { once: true })
      guardBusyRows(root as unknown as HTMLElement, lifetime)
      // "Clear selection" in the bulk bar is a command addressed to the form this
      // table selects into. Clearing the signal re-renders every checkbox, and a
      // bubbling change tells the page's selection runtime to recount.
      const formId = config.selection?.formId
      if (formId) {
        const element = root as unknown as HTMLElement
        element.ownerDocument.addEventListener(
          'click',
          (event: Event) => {
            const command = event.target instanceof Element ? event.target.closest('button') : null
            if (command?.name !== BULK_CLEAR_COMMAND || command.getAttribute('form') !== formId) return
            setSelected(new Set(), null)
            // The `checked` binding writes the attribute, which no longer drives a box
            // the user has toggled; clear the live property too.
            for (const box of element.querySelectorAll<HTMLInputElement>(
              '[data-ui="ft-row-select"], [data-ui="ft-select-all"]',
            ))
              box.checked = false
            queueMicrotask(() => element.dispatchEvent(new Event('change', { bubbles: true })))
          },
          { signal: lifetime },
        )
      }
    },
    dispose: () => {
      loading.set(false)
      stale.set(false)
    },
  }
}

export const faifoTable = (props: IslandProps): IslandController =>
  createFaifoTableView(props as FaifoTableIslandProps)
