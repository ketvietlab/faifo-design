import { generate } from './index.ts'
import { responsiveQueries, tokenScales, utilities } from './utilities.ts'

const layoutProperty =
  /^(?:display$|flex(?:-|$)|grid(?:-|$)|align-|justify-|place-|order$|(?:row-|column-)?gap$|padding|margin|(?:min-|max-)?(?:width|height)$|position$|inset|top$|right$|bottom$|left$|overflow)/
const stateVariants = ['hover', 'focus-visible', 'disabled']
const breakpoints = Object.keys(responsiveQueries)
const colorProperties = new Set(['color', 'background-color', 'border-color', 'border-inline-color'])
const commonFractions = ['1/2', '1/3', '2/3', '1/4', '2/4', '3/4']

function baseClasses(): ReadonlySet<string> {
  const names = new Set<string>()
  for (const [prefix, rows] of Object.entries(utilities)) {
    for (const row of rows) {
      if (row.fractions) {
        for (const fraction of commonFractions) {
          names.add(`${prefix}-${fraction}`)
          if (row.negative) names.add(`-${prefix}-${fraction}`)
        }
      }
      if (row.key !== undefined) {
        names.add(prefix)
        if (row.negative) names.add(`-${prefix}`)
      }
      for (const key of row.keywords ?? []) names.add(`${prefix}-${key}`)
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
  const base = baseClasses()
  const variants = new Map([...stateVariants, ...breakpoints].map((variant) => [variant, [] as string[]]))
  for (const name of base) {
    const rule = generate(name)
    if (!rule) throw new Error(`Invalid static CSS API class: ${name}`)
    const [property] = Object.keys(rule.declarations)
    const names = colorProperties.has(property)
      ? stateVariants
      : layoutProperty.test(property)
        ? breakpoints
        : []
    for (const variant of names) variants.get(variant)?.push(`${variant}:${name}`)
  }
  return new Set([...base, ...[...variants.values()].flat()])
}

/** Exact class names shipped in api.css, in stylesheet order. */
export const staticClasses: ReadonlySet<string> = collectStaticClasses()
