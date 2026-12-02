import { renderToStaticString } from '@ketvietlab/ketjs-view'
import { specimens } from './specimens'

export function renderSpecimens() {
  return Object.fromEntries(
    Object.entries(specimens).map(([name, specimen]) => [name, renderToStaticString(specimen())]),
  )
}
