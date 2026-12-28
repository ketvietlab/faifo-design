// biome-ignore-all lint/a11y/useFocusableInteractive: a grid keeps one tab stop; its rows, headings and other cells take no focus.
// Resources down the side, time across, one bar per span of time. The board owns the grid, the scroll, the
// rows it draws and the keyboard; what a row, a bar or a command means stays with the application.

import {
  batch,
  computed,
  effect,
  type IslandController,
  type IslandMountContext,
  signal,
} from '@faifoapp/ketjs-view'
import { each, type RenderChild as JSXChild, type RenderResult as TemplateResult } from '../../renderer.ts'
import type { TimelineBoardAppearance, TimelineBoardTone } from './legend.tsx'
import {
  barPlacement,
  blocksNear,
  heldColumns,
  inColumns,
  leavesFirst,
  reveal,
  rowAt,
  rowOffsets,
  rowBlocks,
  rowStops,
  shadedRuns,
  stopAt,
  type TimelineStop,
} from './model.ts'

export const HOOKS = [
  'timeline-board',
  'timeline-board-grid',
  'timeline-board-head',
  'timeline-board-cells',
  'timeline-board-column',
  'timeline-board-corner',
  'timeline-board-total',
  'timeline-board-row-header',
  'timeline-board-row-detail',
  'timeline-board-status',
  'timeline-board-bar',
  'timeline-board-legend',
  'timeline-board-key',
  'timeline-board-swatch',
] as const

export { TimelineBoardLegend } from './legend.tsx'
export type {
  TimelineBoardAppearance,
  TimelineBoardLegendItem,
  TimelineBoardLegendProps,
  TimelineBoardTone,
} from './legend.tsx'

export type TimelineBoardColumn = {
  id: string
  /** The leading text of the heading, such as a date. */
  name: string
  /** Smaller text above the name, such as a weekday. */
  caption?: string
  /** What assistive technology reads for the column; the caption and the name when omitted. */
  label?: string
  /** Tints the column, as for a weekend. */
  shaded?: boolean
  /** Marks today, or the current hour. */
  current?: boolean
}

export type TimelineBoardBar = {
  /** Unique within its row. */
  id: string
  /** Where the bar starts, counted in columns from the first one: 0 is its start, 1.5 the middle of the second. */
  start: number
  /** Where the bar ends, counted as `start`. A bar may start before or end after the board. */
  end: number
  /** The text of the bar, and the first part of its accessible name. */
  label: string
  /** The time the bar covers, in words. The labels of its first and last column when omitted. */
  period?: string
  /** The state of the bar, in words: its colour never says it alone. */
  status: string
  /** Drawn in the bar in place of the label. Keep it to text, icons and badges: the bar is one control. */
  content?: JSXChild
  tone?: TimelineBoardTone
  appearance?: TimelineBoardAppearance
  /** Makes the bar a link. */
  href?: string
  /** The bar offers no command, whatever `onOpen` does for the others, and `href` makes no link of it. */
  readOnly?: boolean
}

export type TimelineBoardResource = {
  kind?: 'resource'
  id: string
  name: string
  /** What assistive technology reads for the row, such as "Room 101"; the name when omitted. */
  label?: string
  /** Muted text after the name, left out on a phone. */
  detail?: string
  /** A dot before the name; its label is read and is not only a colour. */
  status?: { label: string; tone: TimelineBoardTone }
  /** The tooltip of the row header. */
  title?: string
  bars: readonly TimelineBoardBar[]
}

/** A full-width band that opens a run of rows, such as a floor. */
export type TimelineBoardGroup = { kind: 'group'; id: string; name: string; detail?: string }

export type TimelineBoardRow = TimelineBoardResource | TimelineBoardGroup

export type TimelineBoardTotal = {
  text: string
  /** Makes the total a link, drawn as something that waits for the reader. */
  href?: string
  /** The accessible name of the link. */
  label?: string
}

/** A row under the headings with one value per column. `null` draws a dash. */
export type TimelineBoardSummary = {
  id: string
  name: string
  totals: readonly (TimelineBoardTotal | null)[]
}

export type TimelineBoardConfig = {
  /** The id of the board's element. */
  id: string
  /** The accessible name of the board. */
  label: string
  columns: readonly TimelineBoardColumn[]
  /** The parts a bar may start or end on within a column: 2 for half days. 1 when omitted. */
  divisions?: number
  /** How many columns fill the width when they stay readable; the rest lie beyond the scroll. 14 when omitted. */
  columnsInView?: number
  /** The column at the start of the board when it opens. */
  initialColumn?: string
  rows: readonly TimelineBoardRow[]
  summaries?: readonly TimelineBoardSummary[]
  /** The rows are being read: the headings stay and `labels.loading` takes the place of the rows. */
  loading?: boolean
  /** The bar of a row or the empty column shown as chosen: the target of an event fits. The application owns it. */
  selected?: { row: string; bar: string } | { row: string; column: string } | null
  /** The id of the element a bar opens, such as a `Peek`. */
  controls?: string
  /** A CSS length. The height left under a page heading when omitted. */
  maxHeight?: string
  labels: {
    /** The heading of the row headers. */
    corner: string
    loading: string
    /** The state read for a column no bar holds. */
    empty: string | ((row: TimelineBoardResource, column: TimelineBoardColumn) => string)
  }
}

/** A bar, or an empty column when `bar` is null. */
export type TimelineBoardTarget = { row: string; column: string; bar: string | null }

export type TimelineBoardEvents = {
  /**
   * Enter, a click on a bar, or a double click on an empty column. On a bar with `href`, call
   * `event.preventDefault()` to stay on the page. A click that opens another tab is left to the browser.
   */
  onOpen?: (target: TimelineBoardTarget, event: Event) => void
  /** Space, or a click on an empty column. Set `selected` in answer. */
  onSelect?: (target: TimelineBoardTarget, event: Event) => void
  /** The pointer or the keyboard reached a bar: the moment to read ahead what opening it shows. */
  onApproach?: (target: TimelineBoardTarget) => void
}

export type TimelineBoardVisible = {
  /** The first and last column in view. */
  from: string | null
  to: string | null
  /** The row at the top, which may be a group. */
  row: string | null
}

export type TimelineBoardController = IslandController & {
  /** What the scroll shows. Reactive: read it in a view or an effect to follow the scroll. */
  visible: () => TimelineBoardVisible
  /** Brings a column to the start and a row to the top. While the rows load, the row is held until they are in. */
  scrollTo: (target: { column?: string; row?: string }, behavior?: ScrollBehavior) => void
  /** Moves the keyboard to a row and a column, and to `bar` where several share the column. */
  focus: (target: { row: string; column: string; bar?: string | null }) => void
}

type Position = { row: string; column: number; bar: string | null }

const columnLabel = (column: TimelineBoardColumn): string =>
  column.label ?? [column.caption, column.name].filter(Boolean).join(' ')

/** The bar chosen in a row. */
const chosenBar = (selected: TimelineBoardConfig['selected'], row: string): string | null =>
  selected && selected.row === row && 'bar' in selected ? selected.bar : null
/** The empty column chosen in a row. An event names the column of a bar too; the bar is then what is chosen. */
const chosenColumn = (selected: TimelineBoardConfig['selected'], row: string): string | null =>
  selected && selected.row === row && 'column' in selected && chosenBar(selected, row) === null
    ? selected.column
    : null

const isGroup = (row: TimelineBoardRow): row is TimelineBoardGroup => row.kind === 'group'

const modified = (event: MouseEvent): boolean =>
  event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey

/**
 * A timeline board for the island of an application. Pass a function to read signals: the board follows them.
 * Call `view()` inside the island's view and `mount()` from its mount.
 */
export function createTimelineBoardView(
  source: TimelineBoardConfig | (() => TimelineBoardConfig),
  events: TimelineBoardEvents = {},
): TimelineBoardController {
  const config = computed(typeof source === 'function' ? source : () => source)
  const columns = computed(() => config().columns)
  const rows = computed(() => (config().loading ? [] : config().rows))
  const indexes = computed(() => new Map(rows().map((row, index) => [row.id, index])))
  // Measured once rows are drawn: a row and a band, borders included.
  const height = signal({ row: 37, group: 29 })
  const offsets = computed(() => rowOffsets(rows().map(isGroup), height()))
  // The blocks of rows drawn, enough at first for a tall screen.
  const drawn = signal<readonly [number, number]>([0, 8])

  const columnIndex = (id: string | undefined) => columns.peek().findIndex((column) => column.id === id)
  const inView = () => {
    const { columnsInView = 14 } = config.peek()
    return Math.max(1, Math.min(columnsInView, columns.peek().length))
  }
  const clampFrom = (column: number, span: number) =>
    Math.max(0, Math.min(columns.peek().length - span, column))
  const opening = clampFrom(Math.max(0, columnIndex(config.peek().initialColumn)), inView())
  const seen = signal({ from: opening, to: opening + inView() - 1, row: 0 })

  // Where the keyboard is. The row may be gone after a filter; then the first row answers.
  const position = signal<Position | null>(null)
  const active = computed(() => {
    const all = rows()
    const count = columns().length
    if (!count) return null
    const at = position()
    const known = at ? indexes().get(at.row) : undefined
    const index = known !== undefined && !isGroup(all[known]!) ? known : all.findIndex((row) => !isGroup(row))
    const row = all[index]
    if (!row || isGroup(row)) return null
    const column = Math.max(0, Math.min(count - 1, at?.column ?? opening))
    // A bar id means something only in its own row.
    const stop = stopAt(rowStops(row.bars, count), column, index === known ? at!.bar : null)
    return stop ? { index, row, column, stop } : null
  })
  type Active = NonNullable<ReturnType<typeof active>>

  const targetOf = ({ row, column, stop }: Pick<Active, 'row' | 'column' | 'stop'>): TimelineBoardTarget => ({
    row: row.id,
    column: columns.peek()[column]!.id,
    bar: stop.bar,
  })

  let board: HTMLElement | null = null
  let focused: HTMLElement | null = null
  let schedule = () => {}

  const headerWidth = (frame: HTMLElement) =>
    frame.querySelector('[data-ui="timeline-board-corner"]')?.getBoundingClientRect().width ?? 0
  const headHeight = (frame: HTMLElement) =>
    frame.querySelector('[data-ui="timeline-board-head"]')?.getBoundingClientRect().height ?? 0
  const columnWidth = (frame: HTMLElement) =>
    frame.querySelector('[data-ui="timeline-board-column"]')?.getBoundingClientRect().width || 1

  const focusActive = () =>
    board?.querySelector<HTMLElement>('[data-stop][tabindex="0"]')?.focus({ preventScroll: true })

  /** Moves the keyboard and scrolls no more than it takes to show where it went. */
  const moveTo = (next: Position) => {
    position.set(next)
    const at = active.peek()
    const frame = board
    if (!at || !frame) return
    const width = columnWidth(frame)
    const across = frame.clientWidth - headerWidth(frame)
    const down = frame.clientHeight - headHeight(frame)
    // A bar wider than the view shows the column the keyboard is on.
    const whole = (at.stop.last - at.stop.first + 1) * width <= across
    const first = whole ? at.stop.first : at.column
    const last = whole ? at.stop.last : at.column
    const y = offsets.peek()
    const left = reveal(frame.scrollLeft, across, first * width, (last + 1) * width)
    const top = reveal(frame.scrollTop, down, y[at.index]!, y[at.index + 1]!)
    if (Math.abs(left - frame.scrollLeft) > 1) frame.scrollLeft = left
    if (Math.abs(top - frame.scrollTop) > 1) frame.scrollTop = top
    focusActive()
    schedule()
  }

  const nextRow = (from: number, step: 1 | -1): number => {
    const all = rows.peek()
    for (let index = from + step; index >= 0 && index < all.length; index += step)
      if (!isGroup(all[index]!)) return index
    return from
  }
  const pageRow = (from: number, step: 1 | -1): number => {
    if (!board) return from
    const y = offsets.peek()
    const page = board.clientHeight - headHeight(board) - height.peek().row
    let index = from
    for (;;) {
      const next = nextRow(index, step)
      if (next === index || (index !== from && Math.abs(y[next]! - y[from]!) > page)) return index
      index = next
    }
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const at = active.peek()
    const stopNode = event.target instanceof Element ? event.target.closest('[data-stop]') : null
    // Links in the headings keep their own keys.
    if (!at || !stopNode || event.defaultPrevented || event.altKey || event.metaKey || event.shiftKey) return
    const all = rows.peek()
    const count = columns.peek().length
    const readOnly = at.row.bars.find((item) => item.id === at.stop.bar)?.readOnly === true
    const go = (index: number, column: number, bar: string | null = null) => {
      event.preventDefault()
      moveTo({ row: all[index]!.id, column, bar })
    }
    // Another row answers by the column: its bars may share an id with the one the keyboard leaves.
    const goRow = (index: number) => go(index, at.column, index === at.index ? at.stop.bar : null)
    if (event.ctrlKey) {
      if (event.key === 'Home') go(nextRow(-1, 1), 0)
      else if (event.key === 'End') go(nextRow(all.length, -1), count - 1)
      return
    }
    const across = (step: 1 | -1) => {
      const stops = rowStops(at.row.bars, count)
      const index = stops.findIndex((stop) => stop.bar === at.stop.bar && stop.first === at.stop.first)
      const next = stops[index + step] ?? at.stop
      go(at.index, next === at.stop ? at.column : step > 0 ? next.first : next.last, next.bar)
    }
    if (event.key === 'ArrowRight') across(1)
    else if (event.key === 'ArrowLeft') across(-1)
    else if (event.key === 'ArrowDown') goRow(nextRow(at.index, 1))
    else if (event.key === 'ArrowUp') goRow(nextRow(at.index, -1))
    else if (event.key === 'PageDown') goRow(pageRow(at.index, 1))
    else if (event.key === 'PageUp') goRow(pageRow(at.index, -1))
    else if (event.key === 'Home') go(at.index, 0)
    else if (event.key === 'End') go(at.index, count - 1)
    else if (event.key === ' ') {
      if (events.onSelect) {
        event.preventDefault()
        if (!event.repeat && !readOnly) events.onSelect(targetOf(at), event)
      } else if (stopNode.localName !== 'button') event.preventDefault()
    } else if (event.key === 'Enter' && !stopNode.matches('a, button')) {
      // A link and a button answer Enter with a click of their own.
      event.preventDefault()
      if (!event.repeat && !readOnly) events.onOpen?.(targetOf(at), event)
    }
  }

  // Firefox presses a button when Space is released, even when its keydown was answered.
  const onKeyUp = (event: KeyboardEvent) => {
    if (
      event.key === ' ' &&
      events.onSelect &&
      event.target instanceof Element &&
      event.target.matches('[data-stop]')
    )
      event.preventDefault()
  }

  /** The bar an event is on, read from the attributes the view wrote. */
  const barAt = (event: Event) => {
    const node = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-bar]') : null
    const id = node?.closest<HTMLElement>('[data-row]')?.dataset.row
    const index = id === undefined ? undefined : indexes.peek().get(id)
    const row = index === undefined ? undefined : rows.peek()[index]
    if (!node || !row || isGroup(row)) return null
    const bar = row.bars.find((item) => item.id === node.dataset.bar)
    if (!bar) return null
    const { first, last } = heldColumns(bar, columns.peek().length)
    const stop: TimelineStop = { bar: bar.id, first, last }
    return { row, bar, column: first, stop }
  }
  /** A bar the keyboard is on keeps the column the keyboard came by. */
  const keyboardAt = (hit: NonNullable<ReturnType<typeof barAt>>) => {
    const at = active.peek()
    return at?.row.id === hit.row.id && at.stop.bar === hit.bar.id ? { ...hit, column: at.column } : hit
  }
  /** The empty column under the pointer; the columns are painted, so it is worked out from the position. */
  const columnAt = (event: MouseEvent) => {
    const frame = board
    const node = event.target instanceof Element ? event.target : null
    if (!frame || !node || node.closest('[data-bar], [data-ui="timeline-board-row-header"]')) return null
    const id = node.closest<HTMLElement>('[data-row]')?.dataset.row
    const index = id === undefined ? undefined : indexes.peek().get(id)
    const row = index === undefined ? undefined : rows.peek()[index]
    if (!row || isGroup(row)) return null
    const x = event.clientX - frame.getBoundingClientRect().left - frame.clientLeft - headerWidth(frame)
    const column = Math.floor((x + frame.scrollLeft) / columnWidth(frame))
    const stop = stopAt(rowStops(row.bars, columns.peek().length), column)
    return x >= 0 && stop ? { row, column, stop } : null
  }

  const onClick = (event: MouseEvent) => {
    const hit = barAt(event)
    if (hit) {
      if (hit.bar.readOnly || modified(event)) return
      // Enter on a link or a button arrives as a click that counts no presses of a pointer.
      const target = targetOf(event.detail === 0 ? keyboardAt(hit) : hit)
      if (events.onOpen) events.onOpen(target, event)
      else if (!hit.bar.href) events.onSelect?.(target, event)
      return
    }
    if (modified(event) || !(events.onSelect || events.onOpen)) return
    const cell = columnAt(event)
    if (!cell) return
    moveTo({ row: cell.row.id, column: cell.column, bar: cell.stop.bar })
    if (cell.stop.bar === null) events.onSelect?.(targetOf(cell), event)
  }
  const onDoubleClick = (event: MouseEvent) => {
    const cell = modified(event) ? null : columnAt(event)
    if (cell && cell.stop.bar === null) events.onOpen?.(targetOf(cell), event)
  }
  let approached = ''
  const approach = (event: Event) => {
    const hit = barAt(event)
    const key = hit ? JSON.stringify([hit.row.id, hit.bar.id]) : ''
    if (hit && key !== approached)
      events.onApproach?.(targetOf(event.type === 'focusin' ? keyboardAt(hit) : hit))
    approached = key
  }
  const onFocusIn = (event: FocusEvent) => {
    focused = event.target instanceof HTMLElement ? event.target : null
    approach(event)
    const hit = barAt(event)
    const at = active.peek()
    // The bar was reached by a pointer or a screen reader rather than by moveTo.
    if (hit && (at?.row.id !== hit.row.id || at.stop.bar !== hit.bar.id))
      position.set({ row: hit.row.id, column: hit.column, bar: hit.bar.id })
  }
  const onFocusOut = (event: FocusEvent) => {
    const node = event.target
    // A bar removed under the reader also loses focus; it is remembered so the board can take focus back.
    queueMicrotask(() => {
      if (focused === node && focused?.isConnected) focused = null
    })
  }

  const barView = (row: TimelineBoardResource, bar: TimelineBoardBar, at: Active | null): TemplateResult => {
    const { divisions = 1, selected, controls } = config()
    const all = columns()
    const { from, to, clip } = barPlacement(bar, all.length, divisions)
    const { first, last } = heldColumns(bar, all.length)
    const period = bar.period ?? [...new Set([columnLabel(all[first]!), columnLabel(all[last]!)])].join(' – ')
    const name = [row.label ?? row.name, bar.label, period, bar.status].filter(Boolean).join(', ')
    const chosen = chosenBar(selected, row.id) === bar.id
    const reached = at?.row.id === row.id && at.stop.bar === bar.id
    const shared = {
      'data-ui': 'timeline-board-bar',
      class: 'fd-timeline-board-bar',
      'data-tone': bar.tone ?? 'neutral',
      'data-appearance': bar.appearance ?? 'solid',
      'data-clip': clip,
      title: [bar.label, period, bar.status].filter(Boolean).join(' · '),
    }
    const command = !bar.readOnly && Boolean(events.onOpen || events.onSelect)
    const control = {
      ...shared,
      'data-stop': 'true',
      tabindex: reached ? '0' : '-1',
      'aria-label': name,
      'aria-controls': events.onOpen ? (controls ?? null) : null,
      'aria-current': chosen ? 'true' : null,
    }
    // The browser follows a link by itself, so a bar that is only read is none.
    const href = bar.readOnly ? undefined : bar.href
    const plain = !href && !command
    const content = bar.content ?? bar.label
    return (
      <div
        role="gridcell"
        data-timeline-cell="bar"
        data-bar={bar.id}
        data-selected={chosen ? 'true' : null}
        data-stop={plain ? 'true' : null}
        tabindex={plain ? (reached ? '0' : '-1') : null}
        aria-label={plain ? name : null}
        // Indexes rise along a row, and the first column belongs to the cell after a leaving bar.
        aria-colindex={leavesFirst(bar) ? null : String(first + 2)}
        aria-colspan={last > first ? String(last - first + 1) : null}
        aria-selected={events.onSelect ? String(chosen) : null}
        style={`grid-column: ${from} / ${to}`}
      >
        {href ? (
          <a {...control} href={href}>
            {content}
          </a>
        ) : command ? (
          <button type="button" {...control}>
            {content}
          </button>
        ) : (
          <span {...shared}>{content}</span>
        )}
      </div>
    )
  }

  /** The one empty column that is a cell of its own: where the keyboard is, or the chosen one. */
  const emptyView = (row: TimelineBoardResource, column: number, reached: boolean): TemplateResult => {
    const { divisions = 1, selected, labels } = config()
    const at = columns()[column]!
    const chosen = chosenColumn(selected, row.id) === at.id
    const state = typeof labels.empty === 'function' ? labels.empty(row, at) : labels.empty
    return (
      <div
        role="gridcell"
        data-timeline-cell="empty"
        data-stop="true"
        data-selected={chosen ? 'true' : null}
        tabindex={reached ? '0' : '-1'}
        aria-label={[row.label ?? row.name, columnLabel(at), state].filter(Boolean).join(', ')}
        aria-colindex={String(column + 2)}
        aria-selected={events.onSelect ? String(chosen) : null}
        style={`grid-column: ${column * divisions + 2} / span ${divisions}`}
      />
    )
  }

  // Scrolling draws the same rows again and again; a row is built once for each configuration. The rows that
  // hold the keyboard or a chosen column are built every time.
  let built: { config: TimelineBoardConfig | null; rows: Map<string, TemplateResult> } = {
    config: null,
    rows: new Map(),
  }
  const rowOf = (index: number, headRows: number, at: Active | null): TemplateResult => {
    const value = config()
    const { id } = rows()[index]!
    const { selected } = value
    if (at?.row.id === id || chosenColumn(selected, id) !== null) return rowView(index, headRows, at)
    if (built.config !== value) built = { config: value, rows: new Map() }
    const known = built.rows.get(id) ?? rowView(index, headRows, null)
    built.rows.set(id, known)
    return known
  }

  // Rows and cells carry no `data-ui`: browsers compare every `data-ui` rule of the system with each element that
  // has one, and a scroll brings in hundreds of cells.
  const rowView = (index: number, headRows: number, at: Active | null): TemplateResult => {
    const row = rows()[index]!
    const count = columns().length
    const place = String(index + headRows + 1)
    if (isGroup(row)) {
      return (
        <div role="row" data-timeline-row="group" data-row={row.id} aria-rowindex={place}>
          <div
            data-ui="timeline-board-corner"
            class="fd-timeline-board-corner"
            role="rowheader"
            aria-colindex="1"
            aria-colspan={String(count + 1)}
          >
            <strong>{row.name}</strong>
            {row.detail ? <span>{row.detail}</span> : null}
          </div>
        </div>
      )
    }
    const { selected } = config()
    const empty = new Set<number>()
    if (at?.row.id === row.id && at.stop.bar === null) empty.add(at.column)
    const chosen = chosenColumn(selected, row.id)
    if (chosen !== null) {
      const column = columns().findIndex((item) => item.id === chosen)
      if (column >= 0 && stopAt(rowStops(row.bars, count), column)?.bar === null) empty.add(column)
    }
    return (
      <div role="row" data-timeline-row="resource" data-row={row.id} aria-rowindex={place}>
        <div
          data-ui="timeline-board-row-header"
          class="fd-timeline-board-row-header"
          role="rowheader"
          aria-colindex="1"
          title={row.title}
        >
          {row.status ? (
            <span
              data-ui="timeline-board-status"
              class="fd-timeline-board-status"
              data-tone={row.status.tone}
              role="img"
              aria-label={row.status.label}
            />
          ) : null}
          <strong>{row.name}</strong>
          {row.detail ? (
            <span data-ui="timeline-board-row-detail" class="fd-timeline-board-row-detail">
              {row.detail}
            </span>
          ) : null}
        </div>
        {each(
          row.bars.filter((bar) => inColumns(bar, count)),
          (bar) => bar.id,
          (bar) => barView(row, bar, at),
        )}
        {each(
          [...empty],
          (column) => String(column),
          (column) =>
            emptyView(row, column, at?.row.id === row.id && at.stop.bar === null && at.column === column),
        )}
      </div>
    )
  }

  const perColumn = (
    cell: (column: TimelineBoardColumn, index: number) => TemplateResult,
  ): TemplateResult => (
    <div data-ui="timeline-board-cells" class="fd-timeline-board-cells">
      {each(
        columns(),
        (column) => column.id,
        (column, index) => cell(column, index),
      )}
    </div>
  )

  const totalView = (total: TimelineBoardTotal | null | undefined): JSXChild => {
    if (!total) return config().loading ? null : <span aria-hidden="true">–</span>
    return total.href ? (
      <a href={total.href} aria-label={total.label ?? null}>
        {total.text}
      </a>
    ) : (
      total.text
    )
  }

  const view = (): TemplateResult => {
    const {
      id,
      label,
      divisions = 1,
      columnsInView = 14,
      summaries = [],
      loading,
      maxHeight,
      labels,
    } = config()
    const all = columns()
    const at = active()
    const y = offsets()
    const headRows = 1 + summaries.length
    const current = all.findIndex((column) => column.current)
    const shade = shadedRuns(all.map((column) => column.shaded === true))
    const day = 'var(--timeline-board-column)'
    // One gradient for every band: the grid's list of background layers has a fixed length, and a longer list
    // of images would take `background-repeat` from its start again.
    const edge = (column: number) => `calc(var(--timeline-board-header) + ${column} * ${day})`
    const stops = shade.flatMap(({ start, length }, index) => {
      const previous = shade[index - 1]
      return [
        `transparent ${previous ? edge(previous.start + previous.length) : '0'} ${edge(start)}`,
        `var(--timeline-board-shade) ${edge(start)} ${edge(start + length)}`,
      ]
    })
    const bands = stops.length
      ? [`--timeline-board-shade-image: linear-gradient(to right, ${stops.join(', ')}, transparent 0)`]
      : []
    const mark = (column: TimelineBoardColumn) => ({
      'data-current': column.current ? 'true' : null,
      'data-shaded': column.shaded ? 'true' : null,
    })
    return (
      <div
        data-ui="timeline-board"
        class="fd-timeline-board"
        id={id}
        role="grid"
        aria-label={label}
        aria-busy={loading ? 'true' : null}
        aria-rowcount={loading ? null : String(headRows + rows().length)}
        aria-colcount={String(all.length + 1)}
        tabindex={at ? null : '0'}
        style={[
          `--timeline-board-tracks: ${all.length * divisions}`,
          `--timeline-board-divisions: ${divisions}`,
          `--timeline-board-in-view: ${Math.max(1, Math.min(columnsInView, all.length))}`,
          ...(maxHeight ? [`--timeline-board-max-height: ${maxHeight}`] : []),
        ].join('; ')}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onClick={(event) => onClick(event as MouseEvent)}
        onDblClick={(event: Event) => onDoubleClick(event as MouseEvent)}
        onFocusIn={onFocusIn}
        onFocusOut={onFocusOut}
        onPointerOver={approach}
        onScroll={() => schedule()}
      >
        <div
          data-ui="timeline-board-grid"
          class="fd-timeline-board-grid"
          data-current={current >= 0 ? 'true' : null}
          style={[`--timeline-board-now: ${Math.max(0, current)}`, ...bands].join('; ')}
        >
          <div data-ui="timeline-board-head" class="fd-timeline-board-head" role="rowgroup">
            <div role="row" data-timeline-row="head" aria-rowindex="1">
              <div
                data-ui="timeline-board-corner"
                class="fd-timeline-board-corner"
                role="columnheader"
                aria-colindex="1"
              >
                {labels.corner}
              </div>
              {perColumn((column, index) => (
                <div
                  data-ui="timeline-board-column"
                  class="fd-timeline-board-column"
                  role="columnheader"
                  aria-colindex={String(index + 2)}
                  aria-label={column.label ?? null}
                  aria-current={column.current ? 'date' : null}
                  {...mark(column)}
                >
                  {column.caption ? <span>{column.caption}</span> : null}
                  <strong>{column.name}</strong>
                </div>
              ))}
            </div>
            {each(
              summaries,
              (summary) => summary.id,
              (summary, order) => (
                <div role="row" data-timeline-row="summary" aria-rowindex={String(order + 2)}>
                  <div
                    data-ui="timeline-board-corner"
                    class="fd-timeline-board-corner"
                    role="rowheader"
                    aria-colindex="1"
                  >
                    {summary.name}
                  </div>
                  {perColumn((column, index) => (
                    <div
                      data-ui="timeline-board-total"
                      class="fd-timeline-board-total"
                      role="gridcell"
                      aria-colindex={String(index + 2)}
                      {...mark(column)}
                    >
                      {totalView(summary.totals[index])}
                    </div>
                  ))}
                </div>
              ),
            )}
          </div>
          {loading ? (
            <div role="row" data-timeline-row="loading">
              <div
                data-ui="timeline-board-corner"
                class="fd-timeline-board-corner"
                role="rowheader"
                aria-colspan={String(all.length + 1)}
              >
                {labels.loading}
              </div>
            </div>
          ) : (
            each(
              rowBlocks(drawn(), y, at?.index ?? -1),
              (block) => String(block.start),
              (block) => (
                <div
                  data-timeline-block={block.drawn ? 'drawn' : 'empty'}
                  role={block.drawn ? 'rowgroup' : 'presentation'}
                  aria-hidden={block.drawn ? null : 'true'}
                  style={block.drawn ? '' : `height: ${block.height}px`}
                >
                  {each(
                    block.drawn
                      ? Array.from({ length: block.end - block.start }, (_, offset) => block.start + offset)
                      : [],
                    (index) => rows()[index]!.id,
                    (index) => rowOf(index, headRows, at),
                  )}
                </div>
              ),
            )
          )}
        </div>
      </div>
    )
  }

  // The column at the start of the scroll and the width it was scrolled with. Another number of columns or a
  // resize changes the width, which may be laid out a frame later: the board then returns to the same column.
  let held = { column: opening, width: 0 }
  let wanted: { row?: string } | null = null

  const jump = ({ column, row }: { column?: number; row?: string }, behavior: ScrollBehavior = 'auto') => {
    if (column !== undefined) held = { ...held, column }
    const frame = board
    const index = row === undefined ? undefined : indexes.peek().get(row)
    // A row is worth waiting for only while the rows are on their way.
    wanted = row !== undefined && (!frame || (index === undefined && config.peek().loading)) ? { row } : null
    if (!frame) return
    const target: ScrollToOptions = {}
    if (column !== undefined) {
      held.width = columnWidth(frame)
      target.left = column * held.width
    }
    if (index !== undefined) target.top = offsets.peek()[index]
    if (target.left === undefined && target.top === undefined) return
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    frame.scrollTo({ ...target, behavior: still ? 'auto' : behavior })
    schedule()
  }

  const mount = ({ root, lifetime }: IslandMountContext): void => {
    const host = root as unknown as HTMLElement
    const window = host.ownerDocument.defaultView
    if (!window) return
    let observed: Element | null = null
    const resized = typeof ResizeObserver === 'function' ? new ResizeObserver(() => schedule()) : null
    const find = () => {
      const id = config.peek().id
      return [...host.querySelectorAll<HTMLElement>('[data-ui="timeline-board"]')].find(
        (node) => node.id === id,
      )
    }
    const measure = (frame: HTMLElement) => {
      const size = (kind: string) =>
        frame.querySelector(`[data-timeline-row="${kind}"]`)?.getBoundingClientRect().height
      const now = height.peek()
      const row = size('resource') || now.row
      const group = size('group') || now.group
      if (Math.abs(row - now.row) > 0.1 || Math.abs(group - now.group) > 0.1) height.set({ row, group })
    }

    /** Reads the scroll: the columns and the row in view, and the rows to draw. */
    const sync = () => {
      const frame = find() ?? null
      const replaced = frame !== board
      board = frame
      const grid = frame?.querySelector('[data-ui="timeline-board-grid"]') ?? null
      if (resized && grid !== observed) {
        resized.disconnect()
        if (frame && grid) {
          resized.observe(grid)
          resized.observe(frame)
        }
        observed = grid
      }
      if (!frame || !columns.peek().length) return
      measure(frame)
      const width = columnWidth(frame)
      if (replaced || width !== held.width) {
        const { row } = wanted ?? {}
        jump({ column: clampFrom(held.column, 1), row })
        return
      }
      if (wanted?.row !== undefined && !config.peek().loading) {
        jump({ row: wanted.row })
        return
      }
      const count = columns.peek().length
      const span = Math.max(
        1,
        Math.min(count, Math.floor((frame.clientWidth - headerWidth(frame)) / width + 0.05)),
      )
      // Scrolled to its end, the board holds the last column whole, whatever is left of one at its start.
      const atEnd = frame.scrollLeft >= frame.scrollWidth - frame.clientWidth - 1
      const from = clampFrom(atEnd ? count : Math.round(frame.scrollLeft / width), span)
      const to = from + span - 1
      const top = rowAt(offsets.peek(), frame.scrollTop)
      const bottom = rowAt(offsets.peek(), frame.scrollTop + frame.clientHeight - headHeight(frame))
      const next = blocksNear(top, bottom)
      batch(() => {
        const [start, end] = drawn.peek()
        if (next[0] !== start || next[1] !== end) drawn.set(next)
        const was = seen.peek()
        if (was.from !== from || was.to !== to || was.row !== top) seen.set({ from, to, row: top })
      })
      held = { column: from, width }
    }

    /** Once the scroll rests, Tab enters the board where the reader is looking. */
    const settle = () => {
      const frame = board
      const at = active.peek()
      if (!frame || !at || frame.querySelector('[data-stop]:focus')) return
      const { from, to } = seen.peek()
      const y = offsets.peek()
      const top = frame.scrollTop
      const bottom = top + frame.clientHeight - headHeight(frame)
      const shown = y[at.index]! >= top - 1 && y[at.index + 1]! <= bottom + 1
      if (shown && at.stop.last >= from && at.stop.first <= to) return
      const first = rowAt(y, top)
      const index = nextRow(y[first]! < top - 1 ? first : first - 1, 1)
      const row = rows.peek()[index]
      if (row && !isGroup(row)) position.set({ row: row.id, column: from, bar: null })
    }

    let frameId = 0
    let restId = 0
    schedule = () => {
      if (!frameId)
        frameId = window.requestAnimationFrame(() => {
          frameId = 0
          sync()
        })
      window.clearTimeout(restId)
      restId = window.setTimeout(settle, 150)
    }
    const follow = effect(() => {
      config()
      rows()
      queueMicrotask(() => {
        if (lifetime.aborted) return
        // The bar the reader was on is gone: the keyboard stays on the board, at the same row and column.
        if (focused && !focused.isConnected) {
          focused = null
          const { activeElement, body } = host.ownerDocument
          if (!activeElement || activeElement === body) focusActive()
        }
        schedule()
      })
    })
    sync()
    lifetime.addEventListener(
      'abort',
      () => {
        follow()
        resized?.disconnect()
        window.cancelAnimationFrame(frameId)
        window.clearTimeout(restId)
        schedule = () => {}
        board = null
        focused = null
      },
      { once: true },
    )
  }

  return {
    view,
    mount,
    visible: () => {
      const { from, to, row } = seen()
      const all = columns()
      return { from: all[from]?.id ?? null, to: all[to]?.id ?? null, row: rows()[row]?.id ?? null }
    },
    scrollTo: ({ column, row }, behavior) => {
      const index = columnIndex(column)
      jump({ column: index < 0 ? undefined : index, row }, behavior)
    },
    focus: ({ row, column, bar = null }) => {
      const index = columnIndex(column)
      if (index >= 0 && indexes.peek().has(row)) moveTo({ row, column: index, bar })
    },
    dispose: () => {
      for (const derived of [active, offsets, indexes, rows, columns, config]) derived.dispose()
    },
  }
}
