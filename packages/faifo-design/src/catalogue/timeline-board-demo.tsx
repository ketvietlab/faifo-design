import { type IslandController, type IslandProps, signal } from '@faifoapp/ketjs-view'
import {
  createTimelineBoardView,
  type TimelineBoardBar,
  type TimelineBoardConfig,
  TimelineBoardLegend,
  type TimelineBoardTarget,
} from '../interactions/timeline-board/index.tsx'
import { Stack } from '../layouts/index.tsx'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const columns: TimelineBoardConfig['columns'] = Array.from({ length: 28 }, (_, index) => ({
  id: `day-${index + 1}`,
  caption: weekdays[index % 7]!,
  name: `${String(index + 1).padStart(2, '0')}/06`,
  shaded: index % 7 > 4,
  current: index === 2,
}))
const looks = [
  { status: 'On hire', tone: 'info', appearance: 'solid' },
  { status: 'Reserved', tone: 'info', appearance: 'outline' },
  { status: 'Returned', tone: 'neutral', appearance: 'solid' },
  { status: 'In repair', tone: 'danger', appearance: 'hatched' },
] as const
const customers = ['Harbour Works', 'Alex Chen', 'North Mill', 'Priya Nair']
const kinds = ['Forklift', 'Generator', 'Scissor lift']

/** 120 machines, so the board draws only the rows near the scroll. */
const rows: TimelineBoardConfig['rows'] = kinds.flatMap((kind, group) => [
  { kind: 'group' as const, id: `kind-${group}`, name: kind, detail: '40 machines' },
  ...Array.from({ length: 40 }, (_, index) => {
    const bars: TimelineBoardBar[] = []
    for (let day = ((index * 5 + group) % 6) - 2, turn = index; day < 28; turn++) {
      const length = 2 + ((turn * 3) % 5)
      const look = looks[day + length < 3 ? 2 : day < 3 ? 0 : turn % 9 === 4 ? 3 : 1]!
      bars.push({
        id: `hire-${turn}`,
        start: day + 0.5,
        end: day + length + 0.5,
        label: look.status === 'In repair' ? 'Workshop' : customers[turn % customers.length]!,
        ...look,
      })
      day += length + (turn % 3 === 0 ? 2 : 0)
    }
    const number = `${'FGS'[group]}${String(index + 1).padStart(2, '0')}`
    const free = index % 4 !== 0
    return {
      id: number,
      name: number,
      label: `${kind} ${number}`,
      detail: kind,
      status: free
        ? { label: 'Ready', tone: 'positive' as const }
        : { label: 'Needs a check', tone: 'warning' as const },
      bars,
    }
  }),
])

export const timelineBoardDemo = (props: IslandProps): IslandController => {
  const selected = signal<TimelineBoardConfig['selected']>(null)
  const message = signal('Choose a hire or a free day.')
  const say = (verb: string, { row, column, bar }: TimelineBoardTarget) =>
    message.set(`${verb} ${bar ?? columns.find((item) => item.id === column)!.name} on ${row}.`)
  const board = createTimelineBoardView(
    () => ({
      id: String(props.id),
      label: 'Equipment hire, June',
      columns,
      divisions: 2,
      columnsInView: 14,
      rows,
      summaries: [
        {
          id: 'pickups',
          name: 'Pickups',
          totals: columns.map((_, index) => (index % 4 === 0 ? { text: String(1 + (index % 3)) } : null)),
        },
      ],
      loading: props.loading === true,
      selected: selected(),
      maxHeight: '28rem',
      labels: { corner: 'Machine', loading: 'Loading machines…', empty: 'Free' },
    }),
    {
      onSelect: (target) => {
        selected.set(target)
        say('Selected', target)
      },
      onOpen: (target) => {
        selected.set(target)
        say('Opened', target)
      },
    },
  )
  return {
    view: () => (
      <Stack
        items={[
          <TimelineBoardLegend
            label="Legend"
            items={looks.map(({ status, ...look }) => ({ label: status, ...look }))}
          />,
          board.view(),
          <output>{message()}</output>,
        ]}
      />
    ),
    mount: board.mount,
    dispose: board.dispose,
  }
}
