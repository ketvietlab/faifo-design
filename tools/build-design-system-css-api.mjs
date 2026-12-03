import { readFileSync, writeFileSync } from 'node:fs'
import { apiLayerOrder, layerRule, utilityLayer } from '../packages/faifo-design/src/api/cascade.ts'
import { effectProperties } from '../packages/faifo-design/src/api/effects.ts'
import { generate } from '../packages/faifo-design/src/api/index.ts'
import { staticClasses } from '../packages/faifo-design/src/api/static-classes.ts'

const styles = new URL('../packages/faifo-design/src/styles.css', import.meta.url)

/** @param {NonNullable<ReturnType<typeof generate>>} rule */
function serialize(rule) {
  const declarations = Object.entries(rule.declarations).map(([property, value]) => `${property}:${value}`)
  return `${rule.selector}{${declarations.join(';')}}`
}

/** @param {string | URL} output */
export function buildDesignSystemCssApi(output) {
  const layerOrder = readFileSync(styles, 'utf8').match(/^@layer [^;]+;/)?.[0]
  if (!layerOrder) throw new Error('Missing cascade layer order in styles.css')

  /** @type {Map<number, Map<string, string[]>>} */
  const groups = new Map()
  for (const name of staticClasses) {
    const rule = generate(name)
    if (!rule) throw new Error(`Invalid static CSS API class: ${name}`)
    const priority = utilityLayer(rule)
    const wrapper = rule.variants[0]?.atRulePaths[0]?.[0] ?? ''
    const group = groups.get(priority) ?? new Map()
    const rules = group.get(wrapper) ?? []
    rules.push(serialize(rule))
    group.set(wrapper, rules)
    groups.set(priority, group)
  }
  const css = [...groups].map(([priority, group]) => {
    const rules = [...group].map(([wrapper, entries]) =>
      wrapper ? `${wrapper}{\n${entries.join('\n')}\n}` : entries.join('\n'),
    )
    return layerRule(priority, `\n${rules.join('\n')}\n`)
  })
  writeFileSync(output, `${layerOrder}\n${apiLayerOrder}\n${css.join('\n')}\n${effectProperties}\n`)
}
