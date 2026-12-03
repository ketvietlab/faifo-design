import { tokenScales, utilities } from './utilities.ts'

// Keep the responsive subset limited to layout classes available in 0.4.0.
const staticBreakpoints = ['sm', 'md', 'lg', 'xl']
const staticResponsiveClasses = new Set(
  `flex inline-flex grid inline-grid block inline inline-block contents flow-root table hidden
  flex-auto flex-initial flex-none flex-row flex-row-reverse flex-col flex-col-reverse
  flex-wrap flex-wrap-reverse flex-nowrap grow grow-0 shrink shrink-0 order
  items-start items-end items-center items-baseline items-stretch
  self-auto self-start self-end self-center self-baseline self-stretch
  justify-start justify-end justify-center justify-between justify-around justify-evenly justify-stretch
  content-start content-end content-center content-between content-around content-evenly content-stretch
  place-items-start place-items-end place-items-center place-items-stretch
  justify-items-start justify-items-end justify-items-center justify-items-stretch
  justify-self-auto justify-self-start justify-self-end justify-self-center justify-self-stretch
  grid-cols-none grid-cols-subgrid grid-rows-none grid-rows-subgrid
  grid-flow-row grid-flow-col grid-flow-dense grid-flow-row-dense grid-flow-col-dense
  auto-cols-auto auto-cols-min auto-cols-max auto-rows-auto auto-rows-min auto-rows-max
  col-auto col-start-auto col-end-auto row-auto row-start-auto row-end-auto
  basis-auto basis-full w-screen h-screen`.split(/\s+/),
)
const marginPrefixes = ['m', 'mx', 'my', 'mt', 'mr', 'mb', 'ml']
const dimensionPrefixes = ['w', 'h', 'min-w', 'max-w', 'min-h', 'max-h']

for (const prefix of [
  'gap',
  'gap-x',
  'gap-y',
  'p',
  'px',
  'py',
  'pt',
  'pr',
  'pb',
  'pl',
  'basis',
  ...marginPrefixes,
  ...dimensionPrefixes,
]) {
  for (const key of Object.keys(tokenScales.space)) staticResponsiveClasses.add(`${prefix}-${key}`)
}
for (const prefix of marginPrefixes) {
  staticResponsiveClasses.add(`${prefix}-auto`)
  for (const key of Object.keys(tokenScales.space)) staticResponsiveClasses.add(`-${prefix}-${key}`)
}
for (const prefix of dimensionPrefixes) {
  for (const key of ['full', 'min', 'max', 'fit', prefix.startsWith('max-') ? 'none' : 'auto']) {
    staticResponsiveClasses.add(`${prefix}-${key}`)
  }
}

function baseClasses(): ReadonlySet<string> {
  const names = new Set<string>()
  for (const [prefix, rows] of Object.entries(utilities)) {
    for (const row of rows) {
      if (row.key !== undefined) {
        names.add(prefix)
        if (row.negative) names.add(`-${prefix}`)
      }
      for (const key of [
        ...(row.keywords ?? []),
        ...Object.keys(row.values ?? {}),
        ...(row.staticKeys ?? []),
      ]) {
        names.add(`${prefix}-${key}`)
      }
      for (const scale of row.scales ?? []) {
        for (const key of Object.keys(tokenScales[scale])) {
          names.add(`${prefix}-${key}`)
          if (row.negative) names.add(`-${prefix}-${key}`)
        }
      }
    }
  }
  return names
}

function collectStaticClasses(): ReadonlySet<string> {
  const base = [...baseClasses()]
  const responsive = base.filter((name) => staticResponsiveClasses.has(name))
  return new Set([
    ...base,
    ...staticBreakpoints.flatMap((variant) => responsive.map((name) => `${variant}:${name}`)),
  ])
}

/** Exact class names shipped in api.css, in stylesheet order. */
export const staticClasses: ReadonlySet<string> = collectStaticClasses()
