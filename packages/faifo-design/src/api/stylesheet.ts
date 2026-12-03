import { apiLayerOrder, layerRule, utilityLayer } from './cascade.ts'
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

type Query = NonNullable<GeneratedUtility['variants'][number]['query']>

export type DynamicRule = {
  readonly name: string
  readonly priority: number
  readonly css: string
  readonly queries: readonly Query[]
}

export function dynamicRule(name: string): DynamicRule | undefined {
  return staticClasses.has(name) ? undefined : generatedRule(name)
}

export function generatedRule(name: string): DynamicRule | undefined {
  const utility = generate(name)
  if (!utility) return
  const priority = utilityLayer(utility)
  const queries = utility.variants.flatMap(({ query }) => (query ? [query] : [])).sort(compareQueries)
  return { name, priority, css: layerRule(priority, serialize(utility).join('')), queries }
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : Number(a > b)
}

function compareQueries(a: Query, b: Query): number {
  return compareText(a.layer, b.layer) || compareText(a.unit, b.unit) || a.width - b.width
}

export function compareRules(a: DynamicRule, b: DynamicRule): number {
  const priority = a.priority - b.priority || a.queries.length - b.queries.length
  if (priority) return priority
  for (const [index, query] of a.queries.entries()) {
    const difference = compareQueries(query, b.queries[index])
    if (difference) return difference
  }
  return compareText(a.name, b.name)
}

export function stylesheet(rules: readonly DynamicRule[]): string {
  if (!rules.length) return ''
  return `${apiLayerOrder}\n${rules.map(({ css }) => css).join('\n')}\n`
}
