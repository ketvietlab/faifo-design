import type { GeneratedUtility } from './index.ts'
import { breakpointLayer } from './queries.ts'
import { responsiveQueries } from './utilities.ts'

const breakpoints = Object.keys(responsiveQueries).map(breakpointLayer)
const conditions = [
  'viewport-max',
  ...breakpoints,
  'viewport-min',
  'container-max',
  'container-min',
  // Arbitrary conditions, supports, environment media and starting-style.
  'condition',
]
const layers = ['base', ...conditions, 'state', ...conditions.map((name) => `state-${name}`)]
// Important declarations use the reverse layer order in CSS.
const order = [...layers.map((name) => `important-${name}`).reverse(), ...layers]

const layerNames = order.map((name) => `faifo.api.${name}`)
export const apiLayerOrder = `@layer ${layerNames.join(',')};`

export function utilityLayer(rule: GeneratedUtility): number {
  let breakpoint = 0
  let state = false
  for (const variant of rule.variants) {
    const condition = variant.query?.layer ?? (variant.conditional ? 'condition' : '')
    if (condition) breakpoint = Math.max(breakpoint, conditions.indexOf(condition) + 1)
    // Theme scopes, direction, structural/state selectors, pseudo-elements,
    // and compounds (including hover-capability guards) are selector states.
    else state = true
  }
  const priority = (state ? conditions.length + 1 : 0) + breakpoint
  const important = Object.values(rule.declarations).some((value) => value.endsWith(' !important'))
  return important ? layers.length - 1 - priority : layers.length + priority
}

export function layerRule(priority: number, css: string): string {
  return `@layer ${layerNames[priority]}{${css}}`
}
