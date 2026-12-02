// Renders catalogue specimens for the Examples of a component page. The specimen is the
// same function the package's own catalogue and tests render.
import { renderToStaticString } from '@ketvietlab/ketjs-view'
import { type ComponentExample, componentGroups } from 'faifo-design/catalogue'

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

/** The specimen's markup, as the package catalogue renders it. */
export function renderDemo(key: string): string {
  const example = examples.get(key)
  if (!example) throw new Error(`The catalogue has no specimen "${key}".`)
  return staticIslandNames(renderToStaticString(<>{example.render()}</>))
}
