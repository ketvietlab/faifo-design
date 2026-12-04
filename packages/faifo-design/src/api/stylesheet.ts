import { apiLayerOrder, layerRule, utilityLayer } from './cascade.ts'
import { effectProperties } from './effects.ts'
import { generate, type GeneratedUtility } from './index.ts'
import { apiKeyframes } from './motion-interaction.ts'
import { staticClasses } from './static-classes.ts'
import { apiPropertyRules, responsiveQueries } from './utilities.ts'

export const propertyRules = `${apiPropertyRules}\n${effectProperties}`

const whitespace = /[\t\n\f\r ]+/

export function classTokens(value: string): string[] {
  return value.split(whitespace).filter(Boolean)
}

export function serializeUtilityBody(
  { selector, declarations, container, motion, variants }: GeneratedUtility,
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
  const explicitMotion = variants.some(({ name }) => name === 'motion-reduce' || name === 'motion-safe')
  return motion && !explicitMotion
    ? rules.map((rule) => `@media (prefers-reduced-motion: no-preference){${rule}}`)
    : rules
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
  readonly keyframes: boolean
  readonly queries: readonly Query[]
  readonly axisSpecific: boolean
}

export function dynamicRule(name: string): DynamicRule | undefined {
  return staticClasses.has(name) ? undefined : generatedRule(name)
}

export function generatedRule(name: string): DynamicRule | undefined {
  const utility = generate(name)
  if (!utility) return
  const priority = utilityLayer(utility)
  const queries = utility.variants.flatMap(({ query }) => (query ? [query] : [])).sort(compareQueries)
  const axisSpecific = ['scale', 'translate', 'border-spacing', 'skew'].some(
    (property) =>
      Object.hasOwn(utility.declarations, `--faifo-api-${property}-x`) !==
      Object.hasOwn(utility.declarations, `--faifo-api-${property}-y`),
  )
  return {
    name,
    priority,
    axisSpecific,
    css: layerRule(priority, serialize(utility).join('')),
    queries,
    keyframes: utility.motion === true && Object.hasOwn(utility.declarations, 'animation'),
  }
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
  // With the same variants, an axis override follows a utility that sets both axes.
  return Number(a.axisSpecific) - Number(b.axisSpecific) || compareText(a.name, b.name)
}

const prelude = {
  properties: propertyRules.split('\n'),
  keyframes: [apiKeyframes],
}

export type PreludeFeature = keyof typeof prelude

export function preludeRules(rules: readonly DynamicRule[], installed: Set<PreludeFeature>): string[] {
  const result: string[] = []
  if (!installed.has('properties') && rules.some(({ css }) => css.includes('--faifo-api-'))) {
    result.push(...prelude.properties)
    installed.add('properties')
  }
  if (!installed.has('keyframes') && rules.some(({ keyframes }) => keyframes)) {
    result.push(...prelude.keyframes)
    installed.add('keyframes')
  }
  return result
}

export function stylesheet(rules: readonly DynamicRule[], installed = new Set<PreludeFeature>()): string {
  installed.clear()
  if (!rules.length) return ''
  return [apiLayerOrder, ...preludeRules(rules, installed), ...rules.map(({ css }) => css), ''].join('\n')
}
