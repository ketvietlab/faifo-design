import { type Query, resolveQuery } from './queries.ts'
import { bracketValue, splitOutside } from './value.ts'

export type Variant = {
  readonly name: string
  readonly query?: Query
  readonly conditional?: boolean
  /** Alternative wrapper chains, ordered outermost first. Empty means no wrapper. */
  readonly atRulePaths: readonly (readonly string[])[]
}

// Classes exclude whitespace and controls. A digit in either CSSOM position
// where it would start a number needs a hex escape followed by a space.
export function escapeClass(value: string): string {
  return Array.from(value, (char, index) => {
    if ((index === 0 || (index === 1 && value[0] === '-')) && /\d/.test(char)) {
      return `\\${char.charCodeAt(0).toString(16)} `
    }
    return /[\w\u0080-\u{10ffff}-]/u.test(char) ? char : `\\${char}`
  }).join('')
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

export function replaceAnchor(template: string, selector: string): string {
  return template.replace(selectorAnchor, (token) => (token === '&' ? selector : token))
}

const pseudos = new Set([
  'active',
  'autofill',
  'checked',
  'default',
  'disabled',
  'empty',
  'enabled',
  'first-of-type',
  'focus',
  'focus-visible',
  'focus-within',
  'hover',
  'in-range',
  'indeterminate',
  'invalid',
  'last-of-type',
  'only-of-type',
  'optional',
  'out-of-range',
  'placeholder-shown',
  'read-only',
  'read-write',
  'required',
  'target',
  'user-invalid',
  'user-valid',
  'valid',
  'visited',
])
const structural = new Map([
  ['first', ':first-child'],
  ['last', ':last-child'],
  ['only', ':only-child'],
  ['odd', ':nth-child(odd)'],
  ['even', ':nth-child(even)'],
  ['open', ':is([open], :popover-open, :open)'],
  ['inert', ':is([inert], [inert] *)'],
])
const pseudoElements = new Map([
  ['before', 'before'],
  ['after', 'after'],
  ['placeholder', 'placeholder'],
  ['file', 'file-selector-button'],
  ['first-line', 'first-line'],
  ['first-letter', 'first-letter'],
  ['backdrop', 'backdrop'],
])
const media = new Map([
  ['motion-safe', '(prefers-reduced-motion: no-preference)'],
  ['motion-reduce', '(prefers-reduced-motion: reduce)'],
  ['contrast-more', '(prefers-contrast: more)'],
  ['contrast-less', '(prefers-contrast: less)'],
  ['forced-colors', '(forced-colors: active)'],
  ['print', 'print'],
  ['portrait', '(orientation: portrait)'],
  ['landscape', '(orientation: landscape)'],
  ['noscript', '(scripting: none)'],
])
const hover = '@media (hover: hover)'
const attributeName = /^[a-zA-Z_][\w-]*$/
const nth = new Map([
  ['nth-last-of-type', 'nth-last-of-type'],
  ['nth-of-type', 'nth-of-type'],
  ['nth-last', 'nth-last-child'],
  ['nth', 'nth-child'],
])

type Branch = Pick<Variant, 'atRulePaths'> & { readonly selector: string }
type ResolvedVariant = Variant &
  Branch & {
    readonly alternatives?: readonly Branch[]
    readonly nonCompound?: true
    readonly scoped?: true
  }

function state(name: string, selector: string, atRulePaths: Variant['atRulePaths'] = []): ResolvedVariant {
  return { name, selector, atRulePaths }
}

function condition(name: string, rule: string): ResolvedVariant {
  return { ...state(name, '&', [[rule]]), conditional: true }
}

function theme(name: string, mode: 'dark' | 'light'): ResolvedVariant {
  const opposite = mode === 'dark' ? 'light' : 'dark'
  const boundary = `[data-faifo-design][data-theme="${opposite}"]`
  return {
    ...state(name, '&', [
      [`@scope (:root[data-theme="${mode}"], [data-faifo-design][data-theme="${mode}"]) to (${boundary})`],
      [
        `@media (prefers-color-scheme: ${mode})`,
        `@scope (:root:not([data-theme="${opposite}"])) to (${boundary})`,
      ],
    ]),
    nonCompound: true,
    scoped: true,
  }
}

function attribute(prefix: string, input: string): string | null {
  const arbitrary = bracketValue(input)
  if (arbitrary === null) {
    if (!attributeName.test(input)) return null
    return `&[${prefix}-${input}${prefix === 'aria' ? '="true"' : ''}]`
  }
  const match = /^([a-zA-Z_][\w-]*)(?:([~|^$*]?=)(.+))?$/.exec(arbitrary)
  if (!match) return null
  if (!match[2]) return `&[${prefix}-${match[1]}]`
  const [, name, operator, value] = match
  const quoted = /^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')(?:\s+[is])?$/i
  if (quoted.test(value.trim())) return `&[${prefix}-${name}${operator}${value.trim()}]`
  const unquoted = /^([^"'[\]]+?)(\s+[is])?$/i.exec(value.trim())
  return unquoted ? `&[${prefix}-${name}${operator}"${unquoted[1]}"${unquoted[2] ?? ''}]` : null
}

function positional(name: string): string | null {
  for (const [root, pseudo] of nth) {
    if (!name.startsWith(`${root}-`)) continue
    const input = name.slice(root.length + 1)
    const arbitrary = bracketValue(input)
    if (/^[1-9]\d*$/.test(input)) return `&:${pseudo}(${input})`
    if (!arbitrary) return null
    const formula = /^(even|odd|[+-]?\d+|[+-]?\d*n(?:\s*[+-]\s*\d+)?)(?:\s+of\s+(.+))?$/i.exec(arbitrary)
    if (!formula || (formula[2] && (root.endsWith('of-type') || !arbitrarySelector(formula[2], '&'))))
      return null
    return `&:${pseudo}(${arbitrary})`
  }
  return null
}

function negateRule(input: string): string | null {
  const match = /^(@media|@supports|@container) (.+)$/.exec(input)
  if (!match || splitOutside(match[2], ',')?.length !== 1) return null
  const [, rule, params] = match
  const name = rule === '@container' ? (/^([\w-]+) (?=not |\()/.exec(params)?.[0] ?? '') : ''
  const test = params.slice(name.length)
  return `${rule} ${name}${test.startsWith('not ') ? test.slice(4) : `not ${test}`}`
}

function compound(name: string, operator: string, input: string, depth: number): ResolvedVariant | null {
  const parts = splitOutside(input, '/')
  if (!parts || parts.length > 2) return null
  const [inner, marker] = parts
  const marked = operator === 'group' || operator === 'peer'
  if (marker !== undefined && (!marked || !/^[\w\p{L}\p{N}.-]+$/u.test(marker))) return null
  const arbitrary = bracketValue(inner, true)
  if (operator === 'has' && arbitrary && /^[>+~]/.test(arbitrary)) {
    const relative = splitOutside(arbitrary, ',')
    if (
      !relative?.every((part) => {
        const selector = part.trim().replace(/^[>+~]\s*/, '')
        return !selector.includes('::') && arbitrarySelector(selector, '&')
      })
    )
      return null
    return state(name, `&:has(${arbitrary})`)
  }
  const child = resolveVariant(inner, depth + 1)
  if (!child || child.nonCompound || child.alternatives || child.selector.includes('::')) return null
  if (operator === 'not') {
    const selector = child.selector === '&' ? '&' : `&:not(${replaceAnchor(child.selector, '*')})`
    if (!child.atRulePaths.length) return state(name, selector)
    const rule =
      child.atRulePaths.length === 1 && child.atRulePaths[0].length === 1
        ? negateRule(child.atRulePaths[0][0])
        : null
    if (!rule) return null
    if (selector === '&') return condition(name, rule)
    return { ...state(name, selector), alternatives: [{ selector: '&', atRulePaths: [[rule]] }] }
  }
  if (child.selector === '&') return null
  if (marked) {
    const className = marker ? `${operator}/${marker}` : operator
    const target = replaceAnchor(child.selector, `:where(.${escapeClass(className)})`)
    return state(name, `&:is(${target}${operator === 'group' ? ' ' : ' ~ '}*)`, child.atRulePaths)
  }
  const target = replaceAnchor(child.selector, '*')
  if (operator === 'has' && target.includes(':has(')) return null
  const selector = operator === 'has' ? `&:has(${target})` : `:where(${target}) &`
  return state(name, selector, child.atRulePaths)
}

export function resolveVariant(name: string, depth = 0): ResolvedVariant | null {
  if (depth > 32) return null
  const query = resolveQuery(name)
  if (query) return { ...state(name, '&', [[query.atRule]]), query }
  if (name === 'dark' || name === 'not-light') return theme(name, 'dark')
  if (name === 'light' || name === 'not-dark') return theme(name, 'light')
  if (name === 'ltr' || name === 'rtl') {
    return state(name, `&:where(:dir(${name}), [dir="${name}"], [dir="${name}"] *)`)
  }
  if (pseudos.has(name)) return state(name, `&:${name}`, name === 'hover' ? [[hover]] : [])
  const structure = structural.get(name)
  if (structure) return state(name, `&${structure}`)
  const element = pseudoElements.get(name)
  if (element) return { ...state(name, `&::${element}`), nonCompound: true }
  if (name === 'marker' || name === 'selection') {
    const selectors = [`& *::${name}`, `&::${name}`]
    if (name === 'marker') selectors.push('& *::-webkit-details-marker', '&::-webkit-details-marker')
    return {
      ...state(name, selectors[0]),
      alternatives: selectors.slice(1).map((selector) => ({ selector, atRulePaths: [] })),
      nonCompound: true,
    }
  }
  if (name === '*' || name === '**') {
    return { ...state(name, name === '*' ? ':is(& > *)' : ':is(& *)'), nonCompound: true }
  }
  if (name === 'starting') return { ...condition(name, '@starting-style'), nonCompound: true }
  const pointer = /^(pointer|any-pointer)-(none|coarse|fine)$/.exec(name)
  const mediaQuery = media.get(name) ?? (pointer && `(${pointer[1]}: ${pointer[2]})`)
  if (mediaQuery) return condition(name, `@media ${mediaQuery}`)
  const prefixed = /^(group|peer|has|not|in|aria|data|supports)-(.+)$/.exec(name)
  if (prefixed) {
    const [, operator, input] = prefixed
    if (operator === 'aria' || operator === 'data') {
      const selector = attribute(operator, input)
      return selector ? state(name, selector) : null
    }
    if (operator === 'supports') {
      const test = bracketValue(input, true) ?? (/^[a-z-]+$/.test(input) ? input : null)
      if (!test) return null
      if (/^(?:[\w-]+\s*)?\(/.test(test)) {
        const query = test.replace(/(?<=\))\s*(and|or)\s*(?=\()/g, ' $1 ').replace(/^not(?=\()/, 'not ')
        return condition(name, `@supports ${query}`)
      }
      if (!/^(?:--)?[a-z][\w-]*(?::\s*\S.*)?$/i.test(test)) return null
      return condition(name, `@supports (${test.includes(':') ? test : `${test}: var(--faifo-api-support)`})`)
    }
    return compound(name, operator, input, depth)
  }
  if (name.startsWith('nth-')) {
    const selector = positional(name)
    return selector ? state(name, selector) : null
  }
  const arbitrary = bracketValue(name, true)
  if (arbitrary && /^@(?:media|supports|container)(?=\([^)]| +\S)/.test(arbitrary)) {
    return condition(name, arbitrary.replace(/^(@[a-z]+)(?=\()/, '$1 '))
  }
  const selector = arbitrary && !arbitrary.startsWith('@') && arbitrarySelector(arbitrary, '&')
  return selector ? state(name, selector) : null
}
