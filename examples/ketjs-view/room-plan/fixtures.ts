// A fictional hotel: 320 rooms on 16 floors and the stays around one business date. Generated from a fixed
// seed, so the plan is the same on every load.

export type StayKind = 'past' | 'in-house' | 'booked'
export type Stay = {
  code: string
  guest: string
  /** The night the stay begins, counted from the business date. */
  arrival: number
  nights: number
  kind: StayKind
}
export type Room = {
  id: string
  number: string
  floor: string
  type: string
  state: 'available' | 'dirty' | 'cleaning' | 'occupied' | 'maintenance'
  stays: Stay[]
}
export type Night = {
  night: number
  id: string
  weekday: string
  short: string
  long: string
  weekend: boolean
}

export const businessDate = '2026-08-12'
/** The plan holds a fortnight back and four weeks ahead. */
export const firstNight = -14
export const lastNight = 27

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const dateOf = (night: number): string =>
  new Date(Date.parse(`${businessDate}T00:00:00Z`) + night * 86_400_000).toISOString().slice(0, 10)
export const dayMonth = (night: number): string => {
  const date = dateOf(night)
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`
}

export const nights: Night[] = Array.from({ length: lastNight - firstNight + 1 }, (_, index) => {
  const night = firstNight + index
  const weekday = new Date(`${dateOf(night)}T00:00:00Z`).getUTCDay()
  return {
    night,
    id: String(night),
    weekday: weekdays[weekday]!,
    short: dayMonth(night),
    long: `${dayMonth(night)}/${dateOf(night).slice(0, 4)}`,
    weekend: weekday === 0 || weekday === 6,
  }
})

export const types = [
  { id: 'standard', name: 'Standard double', short: 'STD' },
  { id: 'deluxe', name: 'Deluxe twin', short: 'DLX' },
  { id: 'suite', name: 'Corner suite', short: 'STE' },
]
export const floors = Array.from({ length: 16 }, (_, index) => ({
  id: String(index + 1),
  name: `Floor ${index + 1}`,
}))

const guests = [
  'Alex Chen',
  'Priya Nair',
  'Sam Okafor',
  'Maria Silva',
  'Jonas Weber',
  'Aiko Tanaka',
  'Emma Clarke',
  'Liam Murphy',
  'Sofia Rossi',
  'Noah Kim',
  'Chloe Dubois',
  'Omar Haddad',
]

let seed = 53
const random = () => {
  seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648
  return seed / 2_147_483_648
}
const below = (limit: number) => Math.floor(random() * limit)

let codes = 1000
export const rooms: Room[] = floors.flatMap((floor) =>
  Array.from({ length: 20 }, (_, index): Room => {
    const number = `${floor.id}${String(index + 1).padStart(2, '0')}`
    const maintenance = below(24) === 0
    const stays: Stay[] = []
    let night = firstNight - 3 + below(4)
    while (night <= lastNight) {
      const length = 1 + below(6)
      const free = below(3) === 0 ? 1 + below(4) : 0
      // A room out of service takes nobody tonight.
      if (!(maintenance && night <= 0 && night + length > 0))
        stays.push({
          code: `R-${++codes}`,
          guest: guests[below(guests.length)]!,
          arrival: night,
          nights: length,
          kind: night + length < 0 ? 'past' : night < 0 ? 'in-house' : 'booked',
        })
      night += length + free
    }
    const occupied = stays.some((stay) => stay.kind === 'in-house' && stay.arrival + stay.nights > 0)
    return {
      id: `room-${number}`,
      number,
      floor: floor.id,
      type: types[index % 7 === 6 ? 2 : index % 2]!.id,
      state: maintenance
        ? 'maintenance'
        : occupied
          ? 'occupied'
          : (['available', 'available', 'dirty', 'cleaning'] as const)[below(4)]!,
      stays,
    }
  }),
)

/** Arrivals of each night that hold no room yet. */
export const unroomed = nights.map(({ night }) => (night >= 0 && night % 3 === 0 ? 1 + below(3) : 0))
