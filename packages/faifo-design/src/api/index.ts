import { isContainerName, type Query, resolveQuery } from './queries.ts'
import { keywordValues, tokenScales, type Utility, utilities } from './utilities.ts'
import { bracketValue, customValue, decodeValue, splitOutside } from './value.ts'

export type Variant = {
  readonly name: string
  readonly query?: Query
  readonly conditional?: boolean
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
  const variable =
    /^\((?:(color|length|image|position|size|shadow|number|family-name|generic-name):)?(--[\w-]+)\)$/.exec(
      key,
    )
  const bracket = /^\[(.+)\]$/.exec(key)
  if (!variable && !bracket) return null

  const bracketHint = /^(color|length|image|position|size|shadow|number|family-name|generic-name):/.exec(
    bracket?.[1] ?? '',
  )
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
  modifier: string | undefined,
): { utility: Utility; value: string; keyword?: true; fraction?: true; ratio?: true; integer?: true } | null {
  const prefix = prefixes.find((item) => name === item || name.startsWith(`${item}-`))
  if (!prefix) return null
  const rows = utilities[prefix]
  if (name === prefix) {
    const modified = modifier && rows.find((row) => row.modifierKey !== undefined)
    const utility = modified || rows.find((row) => row.key !== undefined)
    const key = modified ? modified.modifierKey : utility?.key
    if (!utility || key === undefined) return null
    const value = utility.scales ? fromScale(utility, key) : key
    return value === undefined ? null : { utility, value }
  }

  const key = name.slice(prefix.length + 1)
  if (/^[[(]/.test(key)) return resolveArbitrary(rows, key)
  if (modifier && /^\d+$/.test(key) && /^[1-9]\d*$/.test(modifier)) {
    const utility = rows.find((row) => row.fractions)
    if (utility) return { utility, value: `calc(${key} / ${modifier} * 100%)`, fraction: true }
  }
  for (const utility of rows) {
    const value = fromScale(utility, key)
    if (value) return { utility, value }
    const fixed = utility.values && own(utility.values, key)
    if (fixed !== undefined) return { utility, value: fixed, ...(/^\d+$/.test(key) ? {} : { keyword: true }) }
    if (utility.numeric === 'percent-suffix' && /^\d+(?:\.\d+)?%$/.test(key)) return { utility, value: key }
    if (utility.numeric && utility.numeric !== 'percent-suffix' && /^\d+$/.test(key)) {
      return { utility, value: `${key}${utility.numeric}` }
    }
    if (utility.integer && /^(?:0|[1-9]\d*)$/.test(key) && (key !== '0' || utility.integer !== 'positive')) {
      const value = key + (utility.integerUnit ?? '')
      return { utility, value, integer: true }
    }
    if (utility.ratio && modifier && /^(?:0|[1-9]\d*)$/.test(key) && /^[1-9]\d*$/.test(modifier)) {
      return { utility, value: `${key} / ${modifier}`, keyword: true, ratio: true }
    }
    if (utility.keywords?.includes(key)) {
      return { utility, value: own(keywordValues, key) ?? key, keyword: true }
    }
    const resolvedName = utility.named?.(key)
    if (resolvedName !== undefined) return { utility, value: resolvedName }
  }
  return null
}

function opacity(value: string, modifier: string): string | null {
  if (/^(?:auto|none|inherit|initial|unset|revert(?:-layer)?)$/i.test(value)) return null
  const custom = customValue(modifier)
  const number = /^(?:\d+\.?\d*|\.\d+)$/
  let alpha = custom
  if (custom && number.test(custom)) alpha = `${Number((Number(custom) * 100).toPrecision(15))}%`
  if (!custom && number.test(modifier)) alpha = `${modifier}%`
  if (!alpha || !/^(?:[\d.]+%|(?:var|calc|min|max|clamp)\(.+\))$/i.test(alpha)) return null
  if (alpha.endsWith('%') && (!number.test(alpha.slice(0, -1)) || Number(alpha.slice(0, -1)) > 100))
    return null
  return alpha === '100%' ? value : `color-mix(in oklab, ${value} ${alpha}, transparent)`
}

function declarationsFor(
  input: string,
  important: boolean,
): { declarations: Record<string, string>; utility?: Utility } | null {
  const parts = splitOutside(input, '/')
  if (!parts || parts.length > 2 || parts.some((part) => !part)) return null
  const [name, modifier] = parts
  const declarations: Record<string, string> = {}
  const add = (property: string, value: string) => {
    declarations[property] = important ? `${value} !important` : value
  }
  if (name.startsWith('[')) {
    const property = /^\[((?:--[\w-]+|-?[a-zA-Z][\w-]*)):/.exec(name)
    const value = property && !modifier && decodeValue(name.slice(property[0].length, -1))
    if (!property || !name.endsWith(']') || !value) return null
    add(property[1], value)
    return { declarations }
  }
  const negative = name.startsWith('-')
  const resolved = resolveUtility(negative ? name.slice(1) : name, modifier)
  if (!resolved || (negative && (!resolved.utility.negative || resolved.keyword))) return null
  const { utility, value } = resolved
  const signed = negative ? `calc(${value} * -1)` : value
  let cssValue =
    !resolved.keyword && (resolved.integer || utility.transformArbitrary)
      ? (utility.transform?.(signed) ?? signed)
      : signed
  let extra: Record<string, string> = {}
  if (modifier) {
    if (utility.modifier === 'opacity') {
      const color = opacity(cssValue, modifier)
      if (!color) return null
      cssValue = color
    } else if (utility.modifier === 'line-height') {
      const token = own<string>(tokenScales.space, modifier) ?? own<string>(tokenScales.leading, modifier)
      const lineHeight = token ? `var(${token})` : customValue(modifier)
      if (!lineHeight) return null
      extra = { 'line-height': lineHeight }
    } else if (utility.modifier === 'container-name' && name === '@container' && isContainerName(modifier)) {
      extra = { 'container-name': modifier }
    } else if (!resolved.fraction && !resolved.ratio) {
      return null
    }
  }
  const values = utility.declarations?.(cssValue) ?? { [utility.property]: cssValue, ...utility.extra }
  for (const [property, value] of Object.entries({ ...values, ...extra })) add(property, value)
  return { declarations, utility }
}

const selectorAnchor = /\\.|"[^"\\]*(?:\\.[^"\\]*)*"|'[^'\\]*(?:\\.[^'\\]*)*'|&/g

// A bare type selector followed by one colon is also the shape of a declaration.
const bareTypeAndPseudo = /^[a-z_-][\w-]*:([\w-]+)$/i
const simplePseudos = new Set([
  'active',
  'after',
  'any-link',
  'autofill',
  'before',
  'blank',
  'checked',
  'current',
  'default',
  'defined',
  'disabled',
  'empty',
  'enabled',
  'first-child',
  'first-letter',
  'first-line',
  'first-of-type',
  'focus',
  'focus-visible',
  'focus-within',
  'fullscreen',
  'future',
  'heading',
  'host',
  'hover',
  'indeterminate',
  'in-range',
  'interest-source',
  'interest-target',
  'invalid',
  'last-child',
  'last-of-type',
  'link',
  'local-link',
  'modal',
  'only-child',
  'only-of-type',
  'open',
  'optional',
  'out-of-range',
  'past',
  'paused',
  'picture-in-picture',
  'placeholder-shown',
  'playing',
  'popover-open',
  'read-only',
  'read-write',
  'required',
  'root',
  'scope',
  'seeking',
  'stalled',
  'target',
  'target-within',
  'user-invalid',
  'user-valid',
  'valid',
  'visited',
  'volume-locked',
])

function arbitrarySelector(value: string, selector: string): string | null {
  const branches = splitOutside(value, ',')
  if (!branches) return null
  const selectors = []
  for (const branch of branches) {
    const input = branch.trim()
    if (!input || /^[>+~]|[>+~]$/.test(input)) return null
    const pseudo = bareTypeAndPseudo.exec(input)?.[1].toLowerCase()
    if (pseudo && !simplePseudos.has(pseudo) && !pseudo.startsWith('-')) return null
    let anchored = false
    const replaced = input.replace(selectorAnchor, (token) => {
      if (token !== '&') return token
      anchored = true
      return selector
    })
    selectors.push(anchored ? replaced : `${selector}:is(${replaced})`)
  }
  return selectors.length === 1 ? selectors[0] : `:is(${selectors.join(',')})`
}

export function generate(className: string): GeneratedUtility | null {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: Control characters are invalid class input.
  if (!className || /[\s\u0000-\u001f\u007f]/.test(className)) return null
  const parts = splitOutside(className, ':')
  if (!parts || parts.some((part) => !part)) return null
  let name = parts.pop() ?? ''
  const important = name.startsWith('!') || name.endsWith('!')
  if (important) name = name.startsWith('!') ? name.slice(1) : name.slice(0, -1)
  const result = declarationsFor(name, important)
  if (!result) return null
  const { declarations, utility } = result

  const variants: Variant[] = []
  const seen = new Set<string>()
  // Attach the scope guard to the utility's element even when a selector variant retargets it.
  let selector = `.${escapeClass(className)}${parts.includes('dark') ? ':where(:scope, :scope *)' : ''}`
  for (const variant of parts) {
    if (seen.has(variant)) return null
    seen.add(variant)
    const query = resolveQuery(variant)
    if (query) variants.push({ name: variant, atRulePaths: [[query.atRule]], query })
    else if (variant === 'dark') variants.push({ name: variant, atRulePaths: darkPaths })
    else {
      const arbitrary = bracketValue(variant, true)
      if (arbitrary && /^@(?:media|supports|container)(?=\([^)]| +\S)/.test(arbitrary)) {
        const atRule = arbitrary.replace(/^(@[a-z]+)(?=\()/, '$1 ')
        variants.push({ name: variant, atRulePaths: [[atRule]], conditional: true })
        continue
      }
      if (variant === 'group-hover') selector = `:where(.group:hover) ${selector}`
      else if (pseudoClasses.has(variant)) selector += `:${variant}`
      else if (variant.startsWith('aria-') && booleanAria.has(variant.slice(5))) {
        selector += `[${variant}="true"]`
      } else if (arbitrary && !arbitrary.startsWith('@')) {
        const next = arbitrarySelector(arbitrary, selector)
        if (!next) return null
        selector = next
      } else return null
      variants.push({ name: variant, atRulePaths: [] })
    }
  }

  // Utilities applied directly to a child take precedence over its parent's sibling utilities.
  return {
    selector: utility?.selectorSuffix ? `:where(${selector}${utility.selectorSuffix})` : selector,
    declarations,
    ...(utility?.container && { container: true }),
    ...(utility?.motion && { motion: true }),
    layer: 'faifo.api',
    variants,
  }
}
