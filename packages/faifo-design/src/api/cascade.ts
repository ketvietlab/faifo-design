import type { GeneratedUtility } from './index.ts'
import { responsiveQueries } from './utilities.ts'

const layers = ['base', 'state', ...Object.keys(responsiveQueries)]
// Important declarations use the reverse layer order in CSS.
const order = [...layers.map((name) => `important-${name}`).reverse(), ...layers]

export const apiLayerOrder = `@layer ${order.map((name) => `faifo.api.${name}`).join(',')};`

export function utilityLayer(rule: GeneratedUtility): number {
  let priority = rule.variants.length ? 1 : 0
  for (const { name } of rule.variants) priority = Math.max(priority, layers.indexOf(name))
  const important = Object.values(rule.declarations).some((value) => value.endsWith(' !important'))
  return important ? layers.length - 1 - priority : layers.length + priority
}

export function layerRule(priority: number, css: string): string {
  return `@layer faifo.api.${order[priority]}{${css}}`
}
