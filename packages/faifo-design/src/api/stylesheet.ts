import { apiLayerOrder, layerRule, utilityLayer } from './cascade.ts'
import { effectProperties } from './effects.ts'
import { generate, type GeneratedUtility } from './index.ts'
import { staticClasses } from './static-classes.ts'

const whitespace = /[\t\n\f\r ]+/

export function classTokens(value: string): string[] {
  return value.split(whitespace).filter(Boolean)
}

function serialize({ selector, declarations, variants }: GeneratedUtility): string[] {
  const body = Object.entries(declarations)
    .map(([property, value]) => `${property}:${value};`)
    .join('')
  let rules = [`${selector}{${body}}`]
  for (const variant of [...variants].reverse()) {
    if (!variant.atRulePaths.length) continue
    rules = variant.atRulePaths.flatMap((path) =>
      rules.map((rule) => path.reduceRight((inner, atRule) => `${atRule}{${inner}}`, rule)),
    )
  }
  return rules
}

export type DynamicRule = { readonly name: string; readonly priority: number; readonly css: string }

export function dynamicRule(name: string): DynamicRule | undefined {
  if (staticClasses.has(name)) return
  const utility = generate(name)
  if (!utility) return
  const priority = utilityLayer(utility)
  return { name, priority, css: layerRule(priority, serialize(utility).join('')) }
}

export function compareRules(a: DynamicRule, b: DynamicRule): number {
  return a.priority - b.priority || (a.name < b.name ? -1 : Number(a.name > b.name))
}

export function stylesheet(rules: readonly DynamicRule[]): string {
  if (!rules.length) return ''
  return `${apiLayerOrder}\n${rules.map(({ css }) => css).join('\n')}\n${effectProperties}\n`
}
