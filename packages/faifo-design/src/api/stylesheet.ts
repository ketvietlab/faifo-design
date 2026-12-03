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

export function dynamicRules(className: string): string[] {
  if (staticClasses.has(className)) return []
  const utility = generate(className)
  return utility ? serialize(utility) : []
}

export function stylesheet(rules: ReadonlyMap<string, string[]>): string {
  if (!rules.size) return ''
  const css = [...rules.keys()].sort().flatMap((name) => rules.get(name) ?? [])
  return `@layer faifo.api{\n${css.join('\n')}\n}\n`
}
