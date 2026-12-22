import assert from 'node:assert/strict'
import { type TestContext, test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { domHost, mount, renderToString, signal } from '@faifoapp/ketjs-view'
import {
  createTimelineBoardView,
  type TimelineBoardConfig,
  type TimelineBoardEvents,
  TimelineBoardLegend,
  type TimelineBoardResource,
  type TimelineBoardTarget,
} from 'faifo-design'
import {
  barPlacement,
  blocksNear,
  heldColumns,
  rowBlocks,
  rowOffsets,
  rowStops,
  shadedRuns,
  stopAt,
} from '../packages/faifo-design/src/interactions/timeline-board/model.ts'
import { openPage } from './helpers/browser.ts'

// The board is a plan of rooms and nights: a stay runs from the afternoon it arrives to the morning it leaves.
const stay = (id: string, start: number, end: number) => ({ id, start, end })

test('timeline board: a bar is placed on half columns and cut at the edges of the board', () => {
  assert.deepEqual(barPlacement(stay('a', 0.5, 2.5), 7, 2), { from: 3, to: 7, clip: null })
  assert.deepEqual(barPlacement(stay('a', -1.5, 1.5), 7, 2), { from: 2, to: 5, clip: 'start' })
  assert.deepEqual(barPlacement(stay('a', 5.5, 9.5), 7, 2), { from: 13, to: 16, clip: 'end' })
  assert.deepEqual(barPlacement(stay('a', -1, 9), 7, 1), { from: 2, to: 9, clip: 'both' })
})

test('timeline board: a day two stays share belongs to the one arriving', () => {
  assert.deepEqual(heldColumns(stay('a', 0.5, 2.5), 7), { first: 0, last: 1 })
  assert.deepEqual(heldColumns(stay('b', 2.5, 3.5), 7), { first: 2, last: 2 })
  assert.deepEqual(heldColumns(stay('short', 4.25, 4.5), 7), { first: 4, last: 4 })
  const stops = rowStops([stay('b', 2.5, 3.5), stay('a', 0.5, 2.5)], 5)
  assert.deepEqual(
    stops.map((stop) => [stop.bar, stop.first, stop.last]),
    [
      ['a', 0, 1],
      ['b', 2, 2],
      [null, 3, 3],
      [null, 4, 4],
    ],
  )
  assert.equal(stopAt(stops, 1)?.bar, 'a')
  assert.equal(stopAt(stops, 2)?.bar, 'b')
})

test('timeline board: the rows left out keep the scroll length', () => {
  const offsets = rowOffsets(
    Array.from({ length: 303 }, (_, index) => index % 21 === 0),
    { row: 37, group: 29 },
  )
  for (const keep of [-1, 3, 130, 302]) {
    const blocks = rowBlocks(blocksNear(120, 135), offsets, keep)
    // The blocks and their edges are the same wherever the scroll is; only what they hold changes.
    assert.deepEqual(
      blocks.map((block) => block.start),
      Array.from({ length: 61 }, (_, index) => index * 5),
    )
    assert.equal(
      blocks.reduce((sum, block) => sum + block.height, 0),
      offsets.at(-1),
    )
    const drawn = blocks.flatMap((block) =>
      block.drawn ? Array.from({ length: block.end - block.start }, (_, index) => block.start + index) : [],
    )
    assert.ok(drawn.length <= 45, `${drawn.length} rows drawn`)
    for (let row = 110; row <= 145; row++) assert.ok(drawn.includes(row))
    if (keep >= 0) assert.ok(drawn.includes(keep))
  }
  assert.deepEqual(shadedRuns([true, false, true, true]), [
    { start: 0, length: 1 },
    { start: 2, length: 2 },
  ])
})

const columns = Array.from({ length: 28 }, (_, index) => ({
  id: `d${index}`,
  caption: 'Mon',
  name: `${index + 1}/06`,
  current: index === 2,
}))
const room = (floor: number, index: number, bars: TimelineBoardResource['bars'] = []) => ({
  id: `r${floor}-${index}`,
  name: `${floor}${String(index).padStart(2, '0')}`,
  label: `Room ${floor}${String(index).padStart(2, '0')}`,
  status: { label: 'Ready', tone: 'positive' as const },
  bars,
})
const alex = { id: 'alex', start: 0.5, end: 3.5, label: 'Alex Chen', status: 'In house', href: '?peek=alex' }
const priya = { id: 'priya', start: 3.5, end: 4.5, label: 'Priya Nair', status: 'Confirmed' }
const rows: TimelineBoardConfig['rows'] = Array.from({ length: 10 }, (_, floor) => [
  { kind: 'group' as const, id: `f${floor}`, name: `Floor ${floor}` },
  ...Array.from({ length: 30 }, (_, index) =>
    room(floor, index, floor === 0 && index === 0 ? [alex, priya] : []),
  ),
]).flat()
const base: TimelineBoardConfig = {
  id: 'plan',
  label: 'Room plan',
  columns,
  divisions: 2,
  columnsInView: 7,
  rows,
  labels: { corner: 'Room', loading: 'Loading rooms', empty: 'Free' },
}

// jsdom lays nothing out, so the sizes the board reads are given: a 100px heading column and head, 50px
// columns and a frame of 460 × 470px.
const sizes: Record<string, { width?: number; height?: number }> = {
  'timeline-board-corner': { width: 100 },
  'timeline-board-head': { height: 100 },
  'timeline-board-column': { width: 50 },
}
const open = (t: TestContext, given: Partial<TimelineBoardConfig> = {}, events: TimelineBoardEvents = {}) => {
  const page = openPage()
  const proto = page.window.HTMLElement.prototype
  proto.getBoundingClientRect = function (this: HTMLElement) {
    const kind = this.dataset.timelineRow
    const { width = 0, height = kind === 'resource' ? 37 : kind === 'group' ? 29 : 0 } =
      sizes[this.dataset.ui ?? ''] ?? {}
    return { left: 0, top: 0, width, height } as DOMRect
  }
  for (const [name, value] of [
    ['clientWidth', 460],
    ['clientHeight', 470],
    ['scrollWidth', 1500],
  ] as const)
    Object.defineProperty(proto, name, { configurable: true, get: () => value })
  proto.scrollTo = function (this: HTMLElement, to?: ScrollToOptions | number) {
    if (typeof to !== 'object') return
    if (to.left !== undefined) this.scrollLeft = to.left
    if (to.top !== undefined) this.scrollTop = to.top
  } as typeof proto.scrollTo
  const config = signal<TimelineBoardConfig>({ ...base, ...given })
  const board = createTimelineBoardView(config, events)
  const host = page.document.createElement('div')
  page.document.body.append(host)
  const lifetime = new AbortController()
  const shown = mount(domHost(page.document), host as never, board.view)
  board.mount?.({ root: host as never, lifetime: lifetime.signal })
  t.after(async () => {
    lifetime.abort()
    shown.dispose()
    board.dispose?.()
    await wait(5)
    page.restore()
  })
  const frame = () => host.querySelector<HTMLElement>('[data-ui="timeline-board"]')!
  const said = () => page.document.activeElement?.getAttribute('aria-label') ?? null
  const press = (key: string, init: KeyboardEventInit = {}) =>
    page.document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
    )
  return { page, config, board, host, frame, said, press }
}
const drawnRows = (frame: HTMLElement) =>
  [...frame.querySelectorAll<HTMLElement>('[data-row]')].map((row) => row.dataset.row)

test('timeline board: only the rows near the scroll are drawn', async (t) => {
  const { frame, board } = open(t)
  assert.equal(drawnRows(frame()).length, 40)
  const blocks = [...frame().querySelectorAll('[data-timeline-block]')]
  assert.equal(blocks.length, 62)
  frame().scrollTop = 5000
  frame().dispatchEvent(new Event('scroll'))
  await wait(40)
  const drawn = drawnRows(frame())
  // The rows in view, two blocks of five on each side, and the block the keyboard is in.
  assert.ok(drawn.length <= 40, `${drawn.length} rows drawn`)
  assert.ok(drawn.includes(board.visible().row!))
  // Rows come and go inside blocks that stay, so the browser never styles the whole board again.
  const kept = [...frame().querySelectorAll('[data-timeline-block]')]
  assert.ok(kept.length === blocks.length && kept.every((block, index) => block === blocks[index]))
  assert.equal(frame().querySelectorAll('[role="rowgroup"][data-timeline-block="empty"]').length, 0)
  assert.equal(frame().getAttribute('aria-rowcount'), '311')
  const last = frame().querySelector(`[data-row="${board.visible().row}"]`)!
  assert.equal(
    Number(last.getAttribute('aria-rowindex')),
    rows.findIndex((r) => r.id === board.visible().row) + 2,
  )
})

test('timeline board: the arrows walk bars and free columns, and each says row, date and state', (t) => {
  const { frame, said, press, board } = open(t)
  board.focus({ row: 'r0-0', column: 'd0' })
  assert.equal(said(), 'Room 000, Alex Chen, Mon 1/06 – Mon 3/06, In house')
  press('ArrowRight')
  assert.equal(said(), 'Room 000, Priya Nair, Mon 4/06, Confirmed')
  press('ArrowRight')
  assert.equal(said(), 'Room 000, Mon 5/06, Free')
  press('ArrowDown')
  assert.equal(said(), 'Room 001, Mon 5/06, Free')
  press('ArrowUp')
  press('ArrowLeft')
  press('ArrowLeft')
  assert.equal(said(), 'Room 000, Alex Chen, Mon 1/06 – Mon 3/06, In house')
  // The column the keyboard came by is kept, not the start of the bar.
  press('ArrowDown')
  assert.equal(said(), 'Room 001, Mon 3/06, Free')
  press('End')
  assert.equal(said(), 'Room 001, Mon 28/06, Free')
  assert.equal(frame().querySelectorAll('[data-stop][tabindex="0"]').length, 1)
})

test('timeline board: the keyboard reaches rows that were not drawn and passes over groups', (t) => {
  const { said, press, board, frame } = open(t)
  board.focus({ row: 'r0-29', column: 'd6' })
  press('ArrowDown')
  assert.equal(said(), 'Room 100, Mon 7/06, Free')
  press('End', { ctrlKey: true })
  assert.equal(said(), 'Room 929, Mon 28/06, Free')
  assert.ok(frame().scrollTop > 10_000)
  press('PageUp')
  assert.equal(said(), 'Room 920, Mon 28/06, Free')
  press('Home', { ctrlKey: true })
  assert.match(said()!, /^Room 000, Alex Chen/)
  assert.equal(frame().scrollTop <= 29, true)
})

test('timeline board: the reader keeps their place while the rows around it scroll away', async (t) => {
  const { board, frame, said } = open(t)
  board.focus({ row: 'r0-0', column: 'd0' })
  frame().scrollTop = 8000
  frame().dispatchEvent(new Event('scroll'))
  await wait(250)
  assert.match(said()!, /^Room 000, Alex Chen/)
})

test('timeline board: Tab enters where the reader scrolled to', async (t) => {
  const { frame } = open(t)
  frame().scrollTop = 5000
  frame().dispatchEvent(new Event('scroll'))
  await wait(250)
  const row = frame().querySelector('[data-stop][tabindex="0"]')?.closest<HTMLElement>('[data-row]')
  const y = rowOffsets(
    rows.map((item) => item.kind === 'group'),
    { row: 37, group: 29 },
  )[rows.findIndex((item) => item.id === row?.dataset.row)]!
  assert.ok(y >= 5000 && y < 5370, `the first stop is at ${y}`)
})

test('timeline board: opening and selecting go to the application', (t) => {
  const heard: [string, TimelineBoardTarget][] = []
  const { board, press, host, config } = open(
    t,
    { selected: null },
    {
      onOpen: (target, event) => {
        event.preventDefault()
        heard.push(['open', target])
      },
      onSelect: (target) => heard.push(['select', target]),
    },
  )
  board.focus({ row: 'r0-0', column: 'd4' })
  press('Enter')
  press(' ')
  // Firefox would press a button when Space is released.
  const released = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true })
  document.activeElement!.dispatchEvent(released)
  assert.ok(released.defaultPrevented)
  press('ArrowLeft')
  press(' ')
  host.querySelector<HTMLElement>('a[data-ui="timeline-board-bar"]')!.click()
  assert.deepEqual(heard, [
    ['open', { row: 'r0-0', column: 'd4', bar: null }],
    ['select', { row: 'r0-0', column: 'd4', bar: null }],
    ['select', { row: 'r0-0', column: 'd3', bar: 'priya' }],
    ['open', { row: 'r0-0', column: 'd0', bar: 'alex' }],
  ])
  config.set({ ...config.peek(), selected: { row: 'r0-0', bar: 'alex' } })
  const slot = host.querySelector('[data-bar="alex"]')!
  assert.equal(slot.getAttribute('aria-selected'), 'true')
  assert.equal(slot.firstElementChild!.getAttribute('aria-current'), 'true')
  config.set({ ...config.peek(), selected: { row: 'r0-3', column: 'd9' } })
  assert.equal(slot.getAttribute('aria-selected'), 'false')
  assert.equal(
    host.querySelector('[data-row="r0-3"] [aria-selected="true"]')?.getAttribute('aria-label'),
    'Room 003, Mon 10/06, Free',
  )
})

test('timeline board: a stay leaving on the first day leaves that day to the one arriving', (t) => {
  const early = { id: 'early', start: -2.5, end: 0.5, label: 'Sam Okafor', status: 'Departing' }
  const leaving = [
    { ...room(0, 0), bars: [early, alex] },
    { ...room(0, 1), bars: [early] },
  ]
  const { board, host, said, press, config } = open(t, { rows: leaving }, { onSelect: () => {} })
  // A leaving bar holds no column, so it takes no index from the cell that does.
  const cell = (row: string, bar: string) => host.querySelector(`[data-row="${row}"] [data-bar="${bar}"]`)!
  assert.equal(cell('r0-0', 'early').getAttribute('aria-colindex'), null)
  assert.equal(cell('r0-0', 'alex').getAttribute('aria-colindex'), '2')
  board.focus({ row: 'r0-0', column: 'd5' })
  press('Home')
  assert.match(said()!, /^Room 000, Alex Chen/)
  press('ArrowLeft')
  assert.equal(said(), 'Room 000, Sam Okafor, Mon 1/06, Departing')
  press('ArrowLeft')
  assert.match(said()!, /Sam Okafor/)
  press('ArrowRight')
  assert.match(said()!, /Alex Chen/)
  // Nobody arrives in the next room: its first day is free.
  press('ArrowDown')
  assert.equal(said(), 'Room 001, Mon 1/06, Free')
  press('ArrowLeft')
  assert.match(said()!, /^Room 001, Sam Okafor/)
  // The target of an event names a column too; only the bar is chosen.
  config.set({ ...config.peek(), selected: { row: 'r0-1', column: 'd0', bar: 'early' } })
  const chosen = [...host.querySelectorAll('[aria-selected="true"]')]
  assert.deepEqual(chosen, [cell('r0-1', 'early')])
})

test('timeline board: a chosen bar is chosen in its own row only', (t) => {
  const shared = [
    { ...room(0, 0), bars: [alex] },
    { ...room(0, 1), bars: [alex] },
  ]
  const { host } = open(t, { rows: shared, selected: { row: 'r0-1', bar: 'alex' } }, { onSelect: () => {} })
  const chosen = [...host.querySelectorAll('[aria-selected="true"]')]
  assert.deepEqual(
    chosen.map((cell) => cell.closest<HTMLElement>('[data-row]')!.dataset.row),
    ['r0-1'],
  )
  assert.equal(host.querySelectorAll('[aria-current="true"]').length, 1)
})

test('timeline board: a bar that is only read answers no key', (t) => {
  const heard: TimelineBoardTarget[] = []
  const note = (target: TimelineBoardTarget) => heard.push(target)
  const out = { ...priya, readOnly: true }
  const linked = { ...alex, readOnly: true }
  const { board, press } = open(
    t,
    { rows: [{ ...room(0, 0), bars: [linked, out] }] },
    { onSelect: note, onOpen: note },
  )
  for (const column of ['d0', 'd3']) {
    board.focus({ row: 'r0-0', column })
    // Space is still answered, so the page does not scroll under the reader.
    assert.equal(press(' '), false)
    press('Enter')
  }
  assert.deepEqual(heard, [])
})

test('timeline board: a bar that is only read is no link, whatever its href', (t) => {
  const linked = { ...alex, href: '#read-only-target', readOnly: true }
  const { board, host, said, page } = open(t, { rows: [{ ...room(0, 0), bars: [linked, priya] }] })
  board.focus({ row: 'r0-0', column: 'd0' })
  assert.match(said()!, /^Room 000, Alex Chen/)
  // The browser follows a link on Enter, a middle click or its menu; without a link there is nothing to follow.
  const bar = host.querySelector<HTMLElement>('[data-bar="alex"]')!
  assert.equal(bar.querySelector('a, button, [href]'), null)
  assert.equal(page.document.activeElement, bar)
  bar.querySelector<HTMLElement>('[data-ui="timeline-board-bar"]')!.click()
  assert.equal(page.window.location.hash, '')
})

test('timeline board: another row answers by its column, not by the bar the keyboard left', async (t) => {
  const heard: TimelineBoardTarget[] = []
  // The same id leaves on the first day of one row and arrives on it in the next.
  const leaving = { id: 'shared', start: -2.5, end: 0.5, label: 'Sam Okafor', status: 'Departing' }
  const arriving = { id: 'shared', start: 0.5, end: 2.5, label: 'Alex Chen', status: 'In house' }
  const next = { id: 'next', start: 0.5, end: 2.5, label: 'Priya Nair', status: 'Confirmed' }
  const two = [
    { ...room(0, 0), bars: [arriving] },
    { ...room(0, 1), bars: [leaving, next] },
  ]
  const { board, config, said, press } = open(t, { rows: two }, { onSelect: (at) => heard.push(at) })
  for (const key of ['ArrowDown', 'PageDown']) {
    board.focus({ row: 'r0-0', column: 'd0' })
    press(key)
    assert.match(said()!, /^Room 001, Priya Nair/, key)
    press(' ')
    assert.deepEqual(heard.splice(0), [{ row: 'r0-1', column: 'd0', bar: 'next' }])
  }
  // At the edge of the board there is no other row, so the keyboard stays on the bar it is on.
  press('ArrowLeft')
  assert.match(said()!, /^Room 001, Sam Okafor/)
  for (const key of ['ArrowDown', 'PageDown']) {
    press(key)
    assert.match(said()!, /^Room 001, Sam Okafor/, key)
  }
  config.set({
    ...config.peek(),
    rows: [two[1]!, two[0]!].map((row, index) => ({ ...row, id: `u${index}` })),
  })
  for (const key of ['ArrowUp', 'PageUp']) {
    board.focus({ row: 'u1', column: 'd0' })
    press(key)
    assert.match(said()!, /^Room 001, Priya Nair/, key)
  }
  // A filter that takes the row away hands the keyboard to the first row, by its column too.
  board.focus({ row: 'u1', column: 'd0', bar: 'shared' })
  config.set({ ...config.peek(), rows: [{ ...two[1]!, id: 'u0' }] })
  await wait(5)
  assert.match(said()!, /^Room 001, Priya Nair/)
})

test('timeline board: every command within a long bar names the column the keyboard is on', (t) => {
  const heard: [string, string][] = []
  const { board, press, page, host } = open(
    t,
    {},
    {
      onOpen: ({ column }, event) => {
        event.preventDefault()
        heard.push(['open', column])
      },
      onSelect: ({ column }) => heard.push(['select', column]),
      onApproach: ({ column }) => heard.push(['approach', column]),
    },
  )
  board.focus({ row: 'r0-1', column: 'd2' })
  press('ArrowUp')
  press(' ')
  // The browser answers Enter on a link with a click of its own, which counts no presses.
  ;(page.document.activeElement as HTMLElement).click()
  assert.deepEqual(heard.splice(0), [
    ['approach', 'd2'],
    ['select', 'd2'],
    ['open', 'd2'],
  ])
  // A pointer on the bar names the start of the bar, wherever the keyboard is.
  host
    .querySelector('a[data-ui="timeline-board-bar"]')!
    .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }))
  assert.deepEqual(heard, [['open', 'd0']])
})

test('timeline board: a click on a free column names the column under the pointer', (t) => {
  const heard: TimelineBoardTarget[] = []
  const { host, frame } = open(t, {}, { onSelect: (target) => heard.push(target) })
  frame().scrollLeft = 100
  const at = (clientX: number) =>
    host
      .querySelector('[data-row="r0-5"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true, clientX }))
  at(100 + 60)
  // Over the row header, which covers what has scrolled below it.
  at(40)
  assert.deepEqual(heard, [{ row: 'r0-5', column: 'd3', bar: null }])
})

test('timeline board: a click meant for another tab is left to the browser', (t) => {
  let opened = 0
  const { host } = open(t, {}, { onOpen: () => opened++ })
  const link = host.querySelector('a[data-ui="timeline-board-bar"]')!
  link.addEventListener('click', (event) => event.preventDefault())
  link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }))
  assert.equal(opened, 0)
})

test('timeline board: focus stays on the board when the bar under it goes', async (t) => {
  const { board, config, said } = open(t)
  board.focus({ row: 'r0-0', column: 'd3' })
  assert.match(said()!, /Priya Nair/)
  config.set({
    ...config.peek(),
    rows: rows.map((row) => (row.id === 'r0-0' ? { ...room(0, 0), bars: [alex] } : row)),
  })
  await wait(5)
  assert.equal(said(), 'Room 000, Mon 4/06, Free')
})

test('timeline board: a column and a row asked for while the rows load are shown once they are in', async (t) => {
  const { board, config, frame } = open(t, { loading: true, initialColumn: 'd2' })
  await wait(30)
  assert.equal(frame().scrollLeft, 100)
  assert.equal(frame().getAttribute('aria-busy'), 'true')
  assert.equal(frame().getAttribute('tabindex'), '0')
  board.scrollTo({ row: 'f4' })
  config.set({ ...config.peek(), loading: false })
  await wait(60)
  assert.equal(frame().scrollTop, 4 * (29 + 30 * 37))
  assert.deepEqual(board.visible(), { from: 'd2', to: 'd8', row: 'f4' })
  assert.equal(frame().getAttribute('tabindex'), null)
})

test('timeline board: the server draws the headings, the first rows and the names of every bar', () => {
  const lena = { id: 'lena', start: -2, end: 1, label: 'Lena Fox', status: 'In house' }
  const html = renderToString(
    createTimelineBoardView({
      ...base,
      rows: [...rows.slice(0, 2), room(0, 40, [lena]), ...rows.slice(2)],
    }).view(),
  )
  assert.match(html, /role="grid"/)
  assert.match(html, /aria-label="Room 000, Alex Chen, Mon 1\/06 – Mon 3\/06, In house"/)
  assert.match(html, /aria-current="date"/)
  assert.equal(html.match(/data-row="/g)?.length, 40)
  // A bar the board cuts says on which side, so its rounded end goes.
  assert.match(html, /data-clip="start"[^>]*title="Lena Fox/)
})

test('timeline board: the legend shows a look beside its name', () => {
  const html = renderToString(
    TimelineBoardLegend({
      label: 'Legend',
      items: [{ label: 'Booked', tone: 'info', appearance: 'outline' }],
    }),
  )
  assert.match(html, /<ul[^>]*aria-label="Legend"/)
  assert.match(html, /data-tone="info" data-appearance="outline" aria-hidden="true"/)
})

test('timeline board: every shaded band is one stop of one background layer', (t) => {
  const { frame } = open(t, {
    columns: columns.map((column, index) => ({ ...column, shaded: index % 7 > 4 })),
  })
  const style = frame().querySelector('[data-ui="timeline-board-grid"]')!.getAttribute('style')!
  // The stylesheet sizes and repeats three layers; a second image here would tile across the whole board.
  assert.equal(style.match(/linear-gradient\(/gu)?.length, 1)
  assert.equal(style.match(/var\(--timeline-board-shade\)/gu)?.length, 4)
})
