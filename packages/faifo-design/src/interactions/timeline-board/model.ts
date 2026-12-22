// The arithmetic of a timeline board: where a bar sits, which column it answers for, what the keyboard
// reaches next and which rows are near the scroll. Nothing here touches the DOM.

export type TimelineSpan = { id: string; start: number; end: number }

/**
 * One place the keyboard can stop on in a row: a bar, or a column no bar holds. A `leaving` bar is drawn in the
 * first column without holding it, so another stop answers for that column.
 */
export type TimelineStop = { bar: string | null; first: number; last: number; leaving?: true }

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value))

/** Whether any of the bar lies within the columns drawn. */
export const inColumns = (span: TimelineSpan, columns: number): boolean =>
  span.end > 0 && span.start < columns && span.end > span.start

/**
 * The columns a bar answers for. A column belongs to the bar that holds its end, so a stay leaving in the
 * morning does not claim the day another one arrives; a bar shorter than a column belongs to the column it
 * starts in.
 */
export const heldColumns = (span: TimelineSpan, columns: number): { first: number; last: number } => {
  const first = clamp(Math.floor(span.start), 0, columns - 1)
  return { first, last: clamp(Math.floor(span.end) - 1, first, columns - 1) }
}

/** Whether a bar from before the board ends within its first column, whose end it does not hold. */
export const leavesFirst = (span: TimelineSpan): boolean => span.start < 0 && span.end < 1

/** The grid lines of a bar, the row header being the first track, and the sides the board cuts off. */
export const barPlacement = (
  span: TimelineSpan,
  columns: number,
  divisions: number,
): { from: number; to: number; clip: 'start' | 'end' | 'both' | null } => {
  const before = span.start < 0
  const after = span.end > columns
  const from = clamp(Math.round(span.start * divisions), 0, columns * divisions - 1)
  const to = clamp(Math.round(span.end * divisions), from + 1, columns * divisions)
  return {
    from: from + 2,
    to: to + 2,
    clip: before && after ? 'both' : before ? 'start' : after ? 'end' : null,
  }
}

/** Every stop of a row in reading order. */
export const rowStops = (bars: readonly TimelineSpan[], columns: number): TimelineStop[] => {
  const held = new Set<number>()
  const stops: TimelineStop[] = []
  const order = new Map<TimelineStop, number>()
  for (const bar of bars) {
    if (!inColumns(bar, columns)) continue
    const { first, last } = heldColumns(bar, columns)
    const leaving = leavesFirst(bar)
    if (!leaving) for (let column = first; column <= last; column++) held.add(column)
    const stop: TimelineStop = { bar: bar.id, first, last, ...(leaving ? { leaving } : {}) }
    order.set(stop, bar.start)
    stops.push(stop)
  }
  for (let column = 0; column < columns; column++)
    if (!held.has(column)) stops.push({ bar: null, first: column, last: column })
  return stops.sort((a, b) => a.first - b.first || (order.get(a) ?? 0) - (order.get(b) ?? 0))
}

/** The stop that answers for a column: the named bar while it is there, else the first one that holds it. */
export const stopAt = (
  stops: readonly TimelineStop[],
  column: number,
  bar: string | null = null,
): TimelineStop | undefined => {
  const here = stops.filter((stop) => stop.first <= column && column <= stop.last)
  return (
    (bar === null ? undefined : here.find((stop) => stop.bar === bar)) ?? here.find((stop) => !stop.leaving)
  )
}

/** The y of every row, and the height of them all as the last entry. */
export const rowOffsets = (
  groups: readonly boolean[],
  height: { row: number; group: number },
): readonly number[] => {
  const offsets = [0]
  let y = 0
  for (const group of groups) {
    y += group ? height.group : height.row
    offsets.push(y)
  }
  return offsets
}

/** The row at a scroll position. */
export const rowAt = (offsets: readonly number[], y: number): number => {
  let low = 0
  let high = Math.max(0, offsets.length - 2)
  while (low < high) {
    const middle = (low + high + 1) >> 1
    if (offsets[middle]! <= y) low = middle
    else high = middle - 1
  }
  return low
}

/**
 * Rows are drawn in blocks that never move. When a row comes or goes the browser may style its siblings again;
 * in a block those are a few rows, not every row on the board.
 */
export const ROW_BLOCK = 5
/** Blocks drawn beyond those in view, on each side. */
const BLOCK_MARGIN = 2

export type TimelineBlock = {
  start: number
  end: number
  /** The height of its rows, held while they are not drawn. */
  height: number
  drawn: boolean
}

/** The blocks to draw around the rows in view: [from, to). */
export const blocksNear = (top: number, bottom: number): [number, number] => [
  Math.max(0, Math.floor(top / ROW_BLOCK) - BLOCK_MARGIN),
  Math.floor(bottom / ROW_BLOCK) + 1 + BLOCK_MARGIN,
]

/** Every block of the board. The one with the row `keep` stays drawn wherever the scroll is. */
export const rowBlocks = (
  [from, to]: readonly [number, number],
  offsets: readonly number[],
  keep: number,
): TimelineBlock[] => {
  const count = offsets.length - 1
  return Array.from({ length: Math.ceil(count / ROW_BLOCK) }, (_, block) => {
    const start = block * ROW_BLOCK
    const end = Math.min(count, start + ROW_BLOCK)
    return {
      start,
      end,
      height: offsets[end]! - offsets[start]!,
      drawn: (block >= from && block < to) || (keep >= start && keep < end),
    }
  })
}

/** The scroll position that brings [start, end) into a view of `size` at `scroll`, moving no more than needed. */
export const reveal = (scroll: number, size: number, start: number, end: number): number =>
  start < scroll || end - start > size ? start : end > scroll + size ? end - size : scroll

/** Neighbouring shaded columns as runs, so a weekend is painted as one band. */
export const shadedRuns = (shaded: readonly boolean[]): { start: number; length: number }[] => {
  const runs: { start: number; length: number }[] = []
  shaded.forEach((on, index) => {
    if (!on) return
    const last = runs.at(-1)
    if (last && last.start + last.length === index) last.length++
    else runs.push({ start: index, length: 1 })
  })
  return runs
}
