import { apiLayerOrder, layerRule, utilityLayer } from './cascade.ts'
import { effectProperties } from './effects.ts'
import { generate, type GeneratedUtility } from './index.ts'
import { staticClasses } from './static-classes.ts'
import { apiPropertyRules, responsiveQueries } from './utilities.ts'

export const propertyRules = `${apiPropertyRules}\n${effectProperties}`

const whitespace = /[\t\n\f\r ]+/

export function classTokens(value: string): string[] {
  return value.split(whitespace).filter(Boolean)
}

export function serializeUtilityBody(
  { selector, declarations, container }: GeneratedUtility,
  terminator = '',
): string[] {
  const body = Object.entries(declarations)
    .map(([property, value]) => `${property}:${value}`)
    .join(';')
  const rules = [`${selector}{${body}${terminator}}`]
  if (container) {
    const important = declarations.width.endsWith(' !important') ? ' !important' : ''
    for (const [name, query] of Object.entries(responsiveQueries)) {
      rules.push(
        `@media ${query}{${selector}{max-width:var(--faifo-container-limit-screen-${name})${important}${terminator}}}`,
      )
    }
  }
  return rules
}

function serialize(utility: GeneratedUtility): string[] {
  return [utility, ...(utility.alternatives ?? [])].flatMap((branch) =>
    serializeBranch({ ...utility, ...branch }),
  )
}

function serializeBranch(utility: GeneratedUtility): string[] {
  let rules = serializeUtilityBody(utility, ';')
  const { variants } = utility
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
  const css = rules.map(({ css }) => css).join('\n')
  const properties = css.includes('--faifo-api-') ? `${propertyRules}\n` : ''
  return `${apiLayerOrder}\n${properties}${css}\n`
}
