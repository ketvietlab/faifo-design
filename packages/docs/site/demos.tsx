// Renders catalogue specimens for the Examples of a component page. The specimen is the
// same function the package's own catalogue and tests render.
import { ISLAND_TAG, renderToStaticString } from '@ketvietlab/ketjs-view'
import { type ComponentExample, componentGroups } from 'faifo-design/catalogue'
import { DEFERRED_ISLAND_TAG } from './islands.ts'

const examples = new Map<string, ComponentExample>(
  componentGroups.flatMap((group) =>
    group.examples.map((example): [string, ComponentExample] => [`${group.id}/${example.id}`, example]),
  ),
)

/**
 * The catalogue names its islands `design-system.<name>`. The static builder takes
 * kebab-case names, registered in ket-view.config.ts, so the host is renamed here;
 * props and markers inside the island are untouched.
 */
const staticIslandNames = (html: string): string =>
  html.replace(/(\sdata-island=")design-system\.([a-z0-9-]+)"/gu, '$1ds-$2"')

/**
 * An example island is started by the application island, which also disposes it when
 * the page changes. Its host is therefore written as a deferred element, which the
 * page-wide hydration does not look for; the application island turns it back into a host.
 */
const deferredIslands = (html: string): string => {
  const deferred = html
    .replaceAll(`<${ISLAND_TAG} `, `<${DEFERRED_ISLAND_TAG} `)
    .replaceAll(`</${ISLAND_TAG}>`, `</${DEFERRED_ISLAND_TAG}>`)
  // Any other host form would be hydrated by the page and never disposed.
  const live = deferred.match(/<(?!deferred-island\b)[a-z][^>]*\sdata-island="[^"]*"/u)
  if (live) throw new Error(`An example island has a host this site does not defer: ${live[0].slice(0, 120)}`)
  return deferred
}

/** The specimen's markup, as the package catalogue renders it. */
export function renderDemo(key: string): string {
  const example = examples.get(key)
  if (!example) throw new Error(`The catalogue has no specimen "${key}".`)
  return deferredIslands(staticIslandNames(renderToStaticString(<>{example.render()}</>)))
}
