import { apiKeyframes } from '../packages/faifo-design/src/api/motion-interaction.ts'
import { readFileSync, writeFileSync } from 'node:fs'
import { apiLayerOrder, layerRule, utilityLayer } from '../packages/faifo-design/src/api/cascade.ts'
import { generate } from '../packages/faifo-design/src/api/index.ts'
import {
  compareRules,
  generatedRule,
  propertyRules,
  serializeUtilityBody,
  stylesheet,
} from '../packages/faifo-design/src/api/stylesheet.ts'
import { staticClasses } from '../packages/faifo-design/src/api/static-classes.ts'

const styles = new URL('../packages/faifo-design/src/styles.css', import.meta.url)

// Group the shipped catalogue into shared media blocks to keep the stylesheet compact.
function staticStylesheet() {
  /** @type {Map<number, Map<string, string[]>>} */
  const groups = new Map()
  for (const name of staticClasses) {
    const rule = generate(name)
    if (!rule) throw new Error(`Invalid static CSS API class: ${name}`)
    const priority = utilityLayer(rule)
    const [variant] = rule.variants
    const [path] = variant?.atRulePaths ?? []
    if (
      rule.alternatives ||
      rule.variants.length > 1 ||
      (variant?.atRulePaths.length ?? 0) > 1 ||
      (path?.length ?? 0) > 1
    ) {
      throw new Error(`Cannot group complex static CSS API class: ${name}`)
    }
    const wrapper = path?.[0] ?? ''
    const group = groups.get(priority) ?? new Map()
    const rules = group.get(wrapper) ?? []
    rules.push(...serializeUtilityBody(rule))
    group.set(wrapper, rules)
    groups.set(priority, group)
  }
  const css = [...groups].map(([priority, group]) => {
    const rules = [...group].map(([wrapper, entries]) =>
      wrapper ? `${wrapper}{\n${entries.join('\n')}\n}` : entries.join('\n'),
    )
    return layerRule(priority, `\n${rules.join('\n')}\n`)
  })
  return `${apiLayerOrder}\n${apiKeyframes}\n${propertyRules}\n${css.join('\n')}\n`
}

/**
 * @param {string | URL} output
 * @param {Iterable<string>} [classes]
 */
export function buildDesignSystemCssApi(output, classes) {
  const layerOrder = readFileSync(styles, 'utf8').match(/^@layer [^;]+;/)?.[0]
  if (!layerOrder) throw new Error('Missing cascade layer order in styles.css')

  if (!classes) {
    writeFileSync(output, `${layerOrder}\n${staticStylesheet()}`)
    return
  }
  const rules = Array.from(new Set(classes), (name) => {
    const rule = generatedRule(name)
    if (!rule) throw new Error(`Invalid static CSS API class: ${name}`)
    return rule
  })
  writeFileSync(output, `${layerOrder}\n${stylesheet(rules.sort(compareRules))}`)
}
