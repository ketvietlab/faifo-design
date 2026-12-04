import { keywordValues, responsiveQueries, tokenScales, type Utility, utilities } from './utilities.ts'
import { decodeValue } from './value.ts'

export type Variant = {
  readonly name: string
  /** Alternative wrapper chains, ordered outermost first. Empty means no wrapper. */
  readonly atRulePaths: readonly (readonly string[])[]
}

export type GeneratedUtility = {
  readonly selector: string
  readonly declarations: Readonly<Record<string, string>>
  readonly layer: 'faifo.api'
  readonly variants: readonly Variant[]
  readonly container?: true
  readonly motion?: true
}

const pseudoClasses = new Set(['hover', 'focus', 'focus-visible', 'active', 'disabled'])
const booleanAria = new Set([
  'busy',
  'checked',
  'disabled',
  'expanded',
  'hidden',
  'modal',
  'multiline',
  'multiselectable',
  'pressed',
  'readonly',
  'required',
  'selected',
])
const lightBoundary = '[data-faifo-design][data-theme="light"]'
const darkPaths = [
  ['@scope (:root[data-theme="dark"], [data-faifo-design][data-theme="dark"]) to (' + lightBoundary + ')'],
  [
    '@media (prefers-color-scheme: dark)',
    '@scope (:root:not([data-theme="light"])) to (' + lightBoundary + ')',
  ],
] as const

const prefixes = Object.keys(utilities).sort((a, b) => b.length - a.length)

function own<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined
}

// Classes exclude whitespace and controls. A digit in either CSSOM position
// where it would start a number needs a hex escape followed by a space.
function escapeClass(value: string): string {
  return Array.from(value, (char, index) => {
    if ((index === 0 || (index === 1 && value[0] === '-')) && /\d/.test(char)) {
      return `\\${char.charCodeAt(0).toString(16)} `
    }
    return /[\w\u0080-\u{10ffff}-]/u.test(char) ? char : `\\${char}`
  }).join('')
}

function fromScale(utility: Utility, key: string): string | undefined {
  for (const scale of utility.scales ?? []) {
    const token = own<string>(tokenScales[scale], key)
    if (token) {
      const value = `var(${token})`
      return utility.scaleValue?.(value) ?? value
    }
  }
  return undefined
}

function resolveArbitrary(rows: readonly Utility[], key: string) {
  const candidates = rows.filter((row) => row.arbitrary !== false)
  const variable = /^\((?:(color|length|image|number|family-name|generic-name):)?(--[\w-]+)\)$/.exec(key)
  const bracket = /^\[(.+)\]$/.exec(key)
  if (!variable && !bracket) return null

  const bracketHint = /^(color|length|image|number|family-name|generic-name):/.exec(bracket?.[1] ?? '')
  const hint = variable?.[1] ?? bracketHint?.[1]
  const value = variable
    ? `var(${variable[2]})`
    : decodeValue(bracket?.[1].slice(bracketHint?.[0].length ?? 0) ?? '')
  if (!value) return null

  const utility = hint
    ? candidates.find((row) => row.arbitraryHint === (hint === 'generic-name' ? 'family-name' : hint))
    : (candidates.find((row) => row.arbitraryMatch?.test(value)) ?? candidates[0])
  return utility ? { utility, value } : null
}

function resolveUtility(
  name: string,
): { utility: Utility; value: string; keyword?: true; integer?: true } | null {
  const prefix = prefixes.find((item) => name === item || name.startsWith(`${item}-`))
  if (!prefix) return null
  const rows = utilities[prefix]
  if (name === prefix) {
    const utility = rows.find((row) => row.key !== undefined)
    if (utility?.key === undefined) return null
    const value = utility.scales ? fromScale(utility, utility.key) : utility.key
    return value === undefined ? null : { utility, value }
  }

  const key = name.slice(prefix.length + 1)
  if (/^[[(]/.test(key)) return resolveArbitrary(rows, key)
  for (const utility of rows) {
    const value = fromScale(utility, key)
    if (value) return { utility, value }
    const named = utility.values && own(utility.values, key)
    if (named !== undefined) return { utility, value: named, keyword: true }
    if (utility.integer && /^(?:0|[1-9]\d*)$/.test(key) && (key !== '0' || utility.integer !== 'positive')) {
      const value = key + (utility.integerUnit ?? '')
      return { utility, value, integer: true }
    }
    if (utility.ratio && /^(?:0|[1-9]\d*)\/[1-9]\d*$/.test(key)) {
      return { utility, value: key.replace('/', ' / '), keyword: true }
    }
    if (utility.keywords?.includes(key)) {
      return { utility, value: own(keywordValues, key) ?? key, keyword: true }
    }
    const resolvedName = utility.named?.(key)
    if (resolvedName !== undefined) return { utility, value: resolvedName }
  }
  return null
}

export function generate(className: string): GeneratedUtility | null {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: Control characters are invalid class input.
  if (!className || /[\s\u0000-\u001f\u007f]/.test(className)) return null
  let name = className
  let pseudo = ''
  let grouped = false
  const variants: Variant[] = []
  const seen = new Set<string>()
  const variantPrefix = /^([a-z0-9][a-z0-9-]*):/
  for (let prefix = variantPrefix.exec(name); prefix; prefix = variantPrefix.exec(name)) {
    const variant = prefix[1]
    if (seen.has(variant)) return null
    seen.add(variant)
    name = name.slice(prefix[0].length)
    const media = own(responsiveQueries, variant)
    let atRulePaths: Variant['atRulePaths'] = []
    if (media) atRulePaths = [[`@media ${media}`]]
    else if (variant === 'dark') atRulePaths = darkPaths
    else if (variant === 'group-hover') grouped = true
    else if (pseudoClasses.has(variant)) pseudo += `:${variant}`
    else if (variant.startsWith('aria-') && booleanAria.has(variant.slice(5))) {
      pseudo += `[${variant}="true"]`
    } else return null
    variants.push({ name: variant, atRulePaths })
  }

  const important = name.startsWith('!')
  if (important) name = name.slice(1)
  const negative = name.startsWith('-')
  if (negative) name = name.slice(1)
  const resolved = resolveUtility(name)
  if (!resolved || (negative && (!resolved.utility.negative || resolved.keyword))) return null
  const { utility, value } = resolved
  const signed = negative ? `calc(${value} * -1)` : value
  const cssValue =
    !resolved.keyword && (resolved.integer || utility.transformArbitrary)
      ? (utility.transform?.(signed) ?? signed)
      : signed
  const declarations = utility.declarations?.(cssValue) ?? { [utility.property]: cssValue, ...utility.extra }
  // An explicit :scope matches the theme root itself and keeps ancestor
  // selectors, such as .group:hover, free to match outside the theme.
  const theme = seen.has('dark') ? ':where(:scope, :scope *)' : ''
  const selector = `${grouped ? ':where(.group:hover) ' : ''}.${escapeClass(className)}${theme}${pseudo}`
  // Utilities applied directly to a child take precedence over its parent's sibling utilities.
  return {
    selector: utility.selectorSuffix ? `:where(${selector}${utility.selectorSuffix})` : selector,
    declarations: important
      ? Object.fromEntries(
          Object.entries(declarations).map(([property, value]) => [property, `${value} !important`]),
        )
      : declarations,
    ...(utility.container && { container: true }),
    ...(utility.motion && { motion: true }),
    layer: 'faifo.api',
    variants,
  }
}
