import { apiLayerOrder, layerRule, utilityLayer } from './cascade.ts'
import { generate, type GeneratedUtility } from './index.ts'
import { apiKeyframes } from './motion-interaction.ts'
import { staticClasses } from './static-classes.ts'
import { apiPropertyRules, responsiveQueries } from './utilities.ts'

const whitespace = /[\t\n\f\r ]+/

export function classTokens(value: string): string[] {
  return value.split(whitespace).filter(Boolean)
}

export function serializeUtilityBody(
  { selector, declarations, container, motion }: GeneratedUtility,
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
  return motion ? rules.map((rule) => `@media (prefers-reduced-motion: no-preference){${rule}}`) : rules
}

function serialize(utility: GeneratedUtility): string[] {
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

export type DynamicRule = {
  readonly name: string
  readonly priority: number
  readonly css: string
  readonly keyframes: boolean
}

export function dynamicRule(name: string): DynamicRule | undefined {
  if (staticClasses.has(name)) return
  const utility = generate(name)
  if (!utility) return
  const priority = utilityLayer(utility)
  return {
    name,
    priority,
    css: layerRule(priority, serialize(utility).join('')),
    keyframes: utility.motion === true && Object.hasOwn(utility.declarations, 'animation'),
  }
}

export function compareRules(a: DynamicRule, b: DynamicRule): number {
  return a.priority - b.priority || (a.name < b.name ? -1 : Number(a.name > b.name))
}

const prelude = {
  properties: apiPropertyRules.split('\n'),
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
