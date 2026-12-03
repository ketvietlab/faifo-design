import type { GeneratedUtility } from './index.ts'
import { responsiveQueries } from './utilities.ts'

const breakpoints = Object.keys(responsiveQueries)
const layers = ['base', ...breakpoints, 'state', ...breakpoints.map((name) => `state-${name}`)]
// Important declarations use the reverse layer order in CSS.
const order = [...layers.map((name) => `important-${name}`).reverse(), ...layers]

function apiLayerName(name: string): string {
  return `faifo.api.${/^\d/.test(name) ? `bp-${name}` : name}`
}

export const apiLayerOrder = `@layer ${order.map(apiLayerName).join(',')};`

export function utilityLayer(rule: GeneratedUtility): number {
  let breakpoint = 0
  let state = false
  for (const { name } of rule.variants) {
    const index = breakpoints.indexOf(name)
    if (index === -1) state = true
    else breakpoint = Math.max(breakpoint, index + 1)
  }
  const priority = (state ? breakpoints.length + 1 : 0) + breakpoint
  const important = Object.values(rule.declarations).some((value) => value.endsWith(' !important'))
  return important ? layers.length - 1 - priority : layers.length + priority
}

export function layerRule(priority: number, css: string): string {
  return `@layer ${apiLayerName(order[priority])}{${css}}`
}
