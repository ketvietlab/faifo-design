// A hotel's room plan. The application owns rooms, stays, filters and the peek; the board owns the grid,
// the scroll, the rows it draws and the keyboard. One function turns the signals into the board's config.
import { batch, computed, domHost, type IslandElement, mount, signal } from '@faifoapp/ketjs-view'
import {
  attachPeekInteractions,
  Badge,
  createTimelineBoardView,
  DescriptionList,
  Inline,
  LinkButton,
  ListChrome,
  Menu,
  Notice,
  Peek,
  PeekLayout,
  type TimelineBoardBar,
  type TimelineBoardConfig,
  TimelineBoardLegend,
  type TimelineBoardTone,
  WorkspacePage,
} from 'faifo-design'
import { attachDesignSystemInteractions } from 'faifo-design/runtime'
import 'faifo-design/styles.css'
import {
  dayMonth,
  firstNight,
  floors,
  type Night,
  nights,
  type Room,
  rooms,
  type Stay,
  types,
  unroomed,
} from './fixtures.ts'

const root = document.querySelector<HTMLElement>('#example-root')!
const islandRoot = root as unknown as IslandElement
const peekId = 'reservation-peek'

const states: Record<Room['state'], { label: string; tone: TimelineBoardTone }> = {
  available: { label: 'Ready', tone: 'positive' },
  dirty: { label: 'Dirty', tone: 'warning' },
  cleaning: { label: 'Cleaning', tone: 'info' },
  occupied: { label: 'Occupied', tone: 'neutral' },
  maintenance: { label: 'Maintenance', tone: 'warning' },
}
const looks = {
  'in-house': { tone: 'info', appearance: 'solid' },
  booked: { tone: 'info', appearance: 'outline' },
  past: { tone: 'neutral', appearance: 'solid' },
  out: { tone: 'danger', appearance: 'hatched' },
} as const

const loading = signal(true)
const days = signal(14)
const type = signal('')
const view = signal('all')
const query = signal('')
// A stay opened in another tab arrives in the address.
const peeked = signal(new URLSearchParams(location.search).get('peek'))

const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`
const holds = (stay: Stay, night: number) => stay.arrival <= night && night < stay.arrival + stay.nights
const freeOn = (room: Room, night: number) =>
  !(night === 0 && room.state === 'maintenance') && !room.stays.some((stay) => holds(stay, night))
const range = (stay: Stay) =>
  `${dayMonth(stay.arrival)}–${dayMonth(stay.arrival + stay.nights)} · ${plural(stay.nights, 'night')}`
const statusOf = (stay: Stay) =>
  stay.kind === 'past'
    ? 'Checked out'
    : stay.kind === 'booked'
      ? 'Confirmed'
      : stay.arrival + stay.nights === 0
        ? 'Departing today'
        : 'In house'

// A stay runs from the afternoon it arrives to the morning it leaves, so a day has two halves.
const stayBar = (stay: Stay): TimelineBoardBar => ({
  id: stay.code,
  start: stay.arrival - firstNight + 0.5,
  end: stay.arrival - firstNight + stay.nights + 0.5,
  label: stay.guest,
  period: range(stay),
  status: statusOf(stay),
  href: `?peek=${stay.code}`,
  ...looks[stay.kind],
})
const barsOf = (room: Room): TimelineBoardBar[] => [
  ...room.stays.map(stayBar),
  ...(room.state === 'maintenance' && !room.stays.some((stay) => holds(stay, 0))
    ? [
        {
          id: 'out',
          start: -firstNight,
          end: 1 - firstNight,
          label: 'Out of service',
          period: 'Today',
          status: 'Maintenance',
          readOnly: true,
          ...looks.out,
        },
      ]
    : []),
]

const scope = computed(() => {
  const text = query().trim().toLowerCase()
  return rooms.filter(
    (room) =>
      (!type() || room.type === type()) &&
      (!text ||
        room.number.startsWith(text) ||
        room.stays.some((stay) => stay.guest.toLowerCase().includes(text))),
  )
})
const byView = computed(
  (): Record<string, Room[]> => ({
    all: scope(),
    free: scope().filter((room) => freeOn(room, 0)),
    arriving: scope().filter((room) => room.stays.some((stay) => stay.arrival === 0)),
  }),
)
const shown = computed(() => byView()[view()] ?? [])
const rows = computed((): TimelineBoardConfig['rows'] =>
  floors.flatMap((floor) => {
    const members = shown().filter((room) => room.floor === floor.id)
    if (!members.length) return []
    return [
      {
        kind: 'group' as const,
        id: `floor-${floor.id}`,
        name: floor.name,
        detail: plural(members.length, 'room'),
      },
      ...members.map((room) => {
        const kind = types.find((item) => item.id === room.type)!
        return {
          id: room.id,
          name: room.number,
          label: `Room ${room.number}`,
          detail: kind.short,
          status: states[room.state],
          title: `Room ${room.number} · ${kind.name} · ${states[room.state].label}`,
          bars: barsOf(room),
        }
      }),
    ]
  }),
)
const columns: TimelineBoardConfig['columns'] = nights.map((item) => ({
  id: item.id,
  caption: item.weekday,
  name: item.short,
  shaded: item.weekend,
  current: item.night === 0,
}))
const summaries = computed(() => [
  {
    id: 'free',
    name: 'Free rooms',
    totals: nights.map(({ night }) => ({
      text: loading() ? '' : String(scope().filter((room) => freeOn(room, night)).length),
    })),
  },
  {
    id: 'unroomed',
    name: 'Not roomed',
    totals: unroomed.map((count, index) =>
      count && !loading()
        ? {
            text: String(count),
            href: '#arrivals',
            label: `${plural(count, 'arrival')} on ${nights[index]!.short} without a room`,
          }
        : null,
    ),
  },
])

const peekedRoom = computed(() => rooms.find((room) => room.stays.some((stay) => stay.code === peeked())))

const board = createTimelineBoardView(
  () => ({
    id: 'room-plan',
    label: `Tape chart ${nights[0]!.short}–${nights.at(-1)!.long}`,
    columns,
    divisions: 2,
    columnsInView: days(),
    initialColumn: '0',
    rows: rows(),
    summaries: summaries(),
    loading: loading(),
    selected: peekedRoom() ? { row: peekedRoom()!.id, bar: peeked()! } : null,
    controls: peekId,
    labels: { corner: 'Room', loading: 'Loading rooms…', empty: 'Free' },
  }),
  {
    onOpen: ({ bar }, event) => {
      event.preventDefault()
      if (bar) peeked.set(bar)
    },
  },
)

const night = (id: string) => nights.find((item) => item.id === id) ?? nights[-firstNight]!
// The controls follow the dates and the floor in view, not every row that passes.
const period = computed(() => {
  const { from, to } = board.visible()
  return `${from} ${to}`
})
const floorInView = computed(() => {
  const row = board.visible().row
  const id = row?.startsWith('floor-') ? row.slice(6) : rooms.find((room) => room.id === row)?.floor
  return floors.find((floor) => floor.id === id) ?? floors[0]!
})

const controls = () => {
  const [start, end] = period().split(' ').map(night) as [Night, Night]
  const step = end.night - start.night + 1
  const floor = floorInView()
  const typeName = types.find((item) => item.id === type())?.name ?? 'All room types'
  return (
    <ListChrome
      filtersLabel="Filter the tape chart"
      filtersToggle={{ label: 'Filters', count: Number(type() !== '') + Number(view() !== 'all') }}
      search={{
        id: 'room-search',
        action: '',
        name: 'q',
        value: query(),
        label: 'Find a room or guest',
        placeholder: 'Room or guest',
        submitLabel: 'Find',
      }}
      filterMenus={[
        <Menu
          id="room-floor"
          label={`Floor: ${floor.name}`}
          selectionMode="single"
          trigger={<span style="display: inline-block; min-inline-size: 3.5rem">{floor.name}</span>}
          items={floors.map((item) => ({
            id: `floor-${item.id}`,
            label: item.name,
            href: `?floor=${item.id}`,
            checked: item === floor,
          }))}
        />,
        <Menu
          id="room-type"
          label={`Room type: ${typeName}`}
          selectionMode="single"
          trigger={<span>{typeName}</span>}
          items={[{ id: '', name: 'All room types' }, ...types].map((item) => ({
            id: `type-${item.id || 'all'}`,
            label: item.name,
            href: `?type=${item.id}`,
            checked: item.id === type(),
          }))}
        />,
      ]}
      facets={[
        { id: 'all', label: 'All rooms' },
        { id: 'free', label: 'Free tonight' },
        { id: 'arriving', label: 'Arriving today' },
      ].map((facet) => ({
        ...facet,
        href: `?view=${facet.id}`,
        active: facet.id === view(),
        count: loading() ? '…' : String(byView()[facet.id]!.length),
      }))}
      actions={
        <Inline
          gap="compact"
          blockAlign="center"
          items={[
            <LinkButton label="Today" href="?from=0" variant="secondary" />,
            <Menu
              id="room-days"
              label={`Days shown: ${days()} days`}
              selectionMode="single"
              trigger={<span>{days()} days</span>}
              items={[7, 14].map((count) => ({
                id: `days-${count}`,
                label: `${count} days`,
                href: `?days=${count}`,
                checked: count === days(),
              }))}
            />,
          ]}
        />
      }
      pager={{
        label: 'Move the date range',
        summary: `${start.short}–${end.long}`,
        previousHref: start !== nights[0] ? `?from=${Math.max(firstNight, start.night - step)}` : null,
        nextHref: end !== nights.at(-1) ? `?from=${start.night + step}` : null,
        previousLabel: `Previous ${plural(step, 'day')}`,
        nextLabel: `Next ${plural(step, 'day')}`,
      }}
    />
  )
}

const peek = () => {
  const room = peekedRoom()
  const stay = room?.stays.find((item) => item.code === peeked())
  if (!room || !stay) return null
  return (
    <Peek
      id={peekId}
      eyebrow={stay.code}
      title={stay.guest}
      status={<Badge label={statusOf(stay)} tone={stay.kind === 'in-house' ? 'info' : 'neutral'} />}
      body={
        <DescriptionList
          label="Stay"
          columns={2}
          items={[
            { id: 'arrival', label: 'Check-in', value: dayMonth(stay.arrival) },
            { id: 'departure', label: 'Check-out', value: dayMonth(stay.arrival + stay.nights) },
            { id: 'nights', label: 'Nights', value: plural(stay.nights, 'night') },
            { id: 'room', label: 'Room', value: room.number },
          ]}
        />
      }
      record={{ label: 'Open reservation', href: `#${stay.code}` }}
      closeLabel="Close preview"
      closeHref="?peek="
    />
  )
}

const plan = () =>
  loading() || shown().length ? (
    board.view()
  ) : (
    <Notice
      title="No matching rooms"
      message="Remove a filter to see more rooms."
      tone="info"
      actions={<LinkButton label="Clear filters" href="?clear=1" variant="secondary" />}
    />
  )

// The page is drawn once. The controls, the plan and the peek are islands of their own, so scrolling the
// plan never draws the page again.
const host = domHost(document)
const page = mount(host, islandRoot, () => (
  <WorkspacePage
    variant="operational"
    layout="canvas"
    title="Tape chart"
    controls={<div id="plan-controls" />}
    body={
      <>
        <TimelineBoardLegend
          label="Legend"
          items={[
            { label: 'In house', ...looks['in-house'] },
            { label: 'Booked, not checked in', ...looks.booked },
            { label: 'Checked out', ...looks.past },
            { label: 'Out of service', ...looks.out },
          ]}
        />
        <PeekLayout peekId={peekId} main={<div id="plan-board" />} peek={<div id="plan-peek" />} />
      </>
    }
  />
))
const island = (id: string) => root.querySelector(`#${id}`) as unknown as IslandElement
const islands = [
  mount(host, island('plan-controls'), controls),
  mount(host, island('plan-board'), plan),
  mount(host, island('plan-peek'), () => <>{peek()}</>),
]

const lifetime = new AbortController()
board.mount?.({ root: island('plan-board'), lifetime: lifetime.signal })
const detach = attachDesignSystemInteractions(document)
const detachPeek = attachPeekInteractions(root.querySelector<HTMLElement>('[data-ui="peek-layout"]')!)

// Every command is a link, as in an application that keeps the plan's state in its URL. The example
// answers them in place, and leaves a click for another tab or window to the browser.
root.addEventListener(
  'click',
  (event) => {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
    if (!link || event.defaultPrevented) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const change = new URL(link.href, 'https://example.test').searchParams
    link.closest('details[open]')?.removeAttribute('open')
    batch(() => {
      if (change.has('days')) days.set(Number(change.get('days')))
      if (change.has('type')) type.set(change.get('type')!)
      if (change.has('view')) view.set(change.get('view')!)
      if (change.has('peek')) peeked.set(change.get('peek') || null)
      if (change.has('clear')) {
        type.set('')
        view.set('all')
        query.set('')
      }
    })
    if (change.has('from')) board.scrollTo({ column: change.get('from')! }, 'smooth')
    if (change.has('floor')) board.scrollTo({ row: `floor-${change.get('floor')}` }, 'smooth')
    if (change.has('type') || change.has('view')) board.scrollTo({ row: rows()[0]?.id })
  },
  { signal: lifetime.signal },
)
root.addEventListener('submit', (event) => event.preventDefault(), { signal: lifetime.signal })
root.addEventListener(
  'input',
  (event) => {
    if (event.target instanceof HTMLInputElement && event.target.id === 'room-search') {
      query.set(event.target.value)
      board.scrollTo({ row: rows()[0]?.id })
    }
  },
  { signal: lifetime.signal },
)
// Stands for the read an application makes after its page is shown.
const read = setTimeout(() => loading.set(false), 300)
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return
  clearTimeout(read)
  lifetime.abort()
  detachPeek()
  detach()
  board.dispose?.()
  for (const mounted of islands) mounted.dispose()
  page.dispose()
})
