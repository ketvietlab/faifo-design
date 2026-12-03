import { readFileSync, writeFileSync } from 'node:fs'
import { compareRules, generatedRule, stylesheet } from '../packages/faifo-design/src/api/stylesheet.ts'
import { staticClasses } from '../packages/faifo-design/src/api/static-classes.ts'

const styles = new URL('../packages/faifo-design/src/styles.css', import.meta.url)

/**
 * @param {string | URL} output
 * @param {Iterable<string>} classes
 */
export function buildDesignSystemCssApi(output, classes = staticClasses) {
  const layerOrder = readFileSync(styles, 'utf8').match(/^@layer [^;]+;/)?.[0]
  if (!layerOrder) throw new Error('Missing cascade layer order in styles.css')

  const rules = Array.from(new Set(classes), (name) => {
    const rule = generatedRule(name)
    if (!rule) throw new Error(`Invalid static CSS API class: ${name}`)
    return rule
  })
  writeFileSync(output, `${layerOrder}\n${stylesheet(rules.sort(compareRules))}`)
}
