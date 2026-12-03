import { readFileSync, writeFileSync } from 'node:fs'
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

  const base = []
  /** @type {Map<string, string[]>} */
  const media = new Map()
  for (const name of staticClasses) {
    const rule = generate(name)
    if (!rule) throw new Error(`Invalid static CSS API class: ${name}`)
    const wrapper = rule.variants[0]?.atRulePaths[0]?.[0]
    if (wrapper) {
      if (!media.has(wrapper)) media.set(wrapper, [])
      media.get(wrapper)?.push(serialize(rule))
    } else {
      base.push(serialize(rule))
    }
  }
  const groups = [...media].map(([wrapper, rules]) => `${wrapper}{\n${rules.join('\n')}\n}`)
  writeFileSync(output, `${layerOrder}\n@layer faifo.api{\n${[...base, ...groups].join('\n')}\n}\n`)
}
