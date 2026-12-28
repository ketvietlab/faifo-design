/**
 * The consumer half of Faifo Design visual contract: a check an application runs over its own CSS.
 *
 * The design system decides what a container looks like where it sits (a frame on
 * the canvas, flat inside a white region). An application that restyles those
 * containers answers the same question a second time, screen by screen, and the
 * answers drift. So an enforced stylesheet may not:
 *
 * - `owned-hook` (L8): set frame, spacing or heading type on an element the design
 *   system renders, that is, a selector whose subject carries an `fd-` class,
 *   `data-ui` or `data-pattern`;
 * - `hand-made-frame` (L2): draw its own card, a rule with a visible border on all
 *   sides together with a radius or a fill;
 * - `revert-layer` (L8): undo the design system's layer to style it again.
 *
 * Dividers (`border-block-start` and similar single sides) stay available to app
 * content, because L3 allows a hairline between peer sections.
 *
 * The parser is deliberately small: comments, strings, at-rule blocks and CSS
 * nesting are handled; anything it cannot read is skipped, never reported.
 */

import { HOOK_CLASS_PREFIX, hookClass } from './hook-class.ts'

export type LayoutRule = 'owned-hook' | 'hand-made-frame' | 'revert-layer'

export type LayoutViolation = {
  rule: LayoutRule
  line: number
  selector: string
  property: string
  message: string
}

/** Properties that decide how a container is framed, spaced or titled. */
const OWNED_PROPERTY =
  /^(?:border(?:-.+)?|outline(?:-.+)?|background(?:-.+)?|box-shadow|padding(?:-.+)?|margin(?:-.+)?|gap|row-gap|column-gap|font-size|font-weight|line-height|inset(?:-.+)?)$/u

/** At-rules whose block holds ordinary rules. Every other at-rule block is skipped. */
/** At-rules whose block holds style rules, by decoded, lower-cased name. */
const CONDITIONAL_AT_RULE = /^(?:media|supports|layer|container|scope|document|starting-style)$/u

type Declaration = { property: string; value: string; line: number }

/** One style rule with its selectors resolved through CSS nesting. */
type StyleRule = { selectors: string[]; declarations: Declaration[]; line: number }

/**
 * `text` with every UTF-16 code unit but a newline replaced by `fill`, so a
 * character outside the Basic Multilingual Plane keeps both of its offsets.
 */
const blankOut = (text: string, fill: string): string => {
  let blank = ''
  for (let index = 0; index < text.length; index++) blank += text[index] === '\n' ? '\n' : fill
  return blank
}

/**
 * The shape of CSS text, offset for offset: comments become spaces, and string
 * contents and escapes become `a`, so a bracket, comma, quote or combinator inside
 * either is never read as syntax. Newlines stay, so lines still count. Every scan
 * for structure reads the shape and slices the original at the same offsets.
 */
const shapeOf = (text: string): string => {
  let shape = ''
  let quote = ''
  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (char === '\\') {
      const sequence = /^\\(?:[0-9a-f]{1,6}[ \t\n\f]?|[\s\S])?/iu.exec(text.slice(index))?.[0] ?? '\\'
      shape += blankOut(sequence, 'a')
      index += sequence.length - 1
    } else if (quote) {
      shape += char === quote ? char : char === '\n' ? '\n' : 'a'
      // An unclosed string ends at the line, as the tokenizer ends a bad string.
      if (char === quote || char === '\n') quote = ''
    } else if (char === '"' || char === "'") {
      quote = char
      shape += char
    } else if (char === '/' && text[index + 1] === '*') {
      const end = text.indexOf('*/', index + 2)
      const comment = text.slice(index, end < 0 ? text.length : end + 2)
      shape += blankOut(comment, ' ')
      index += comment.length - 1
    } else shape += char
  }
  return shape
}

/** Replaces comments, string contents and escapes, keeping every offset and line. */
const mask = shapeOf

/** A character that continues a name or number token, so two of them merge. */
const NAME_CHAR = /[\w\-\\]|\P{ASCII}/u

/**
 * The selector text between `from` and `to`, with runs of whitespace folded into
 * one space. A comment is not whitespace: it only separates tokens, so
 * `[data-ui="x"]/**\/.y` stays one compound while `[data-ui="x"] /**\/.y` keeps its
 * descendant combinator. Where a comment is all that keeps two name characters
 * apart (`2n/**\/of`), one space stands in for it so they stay two tokens.
 * Whitespace inside a string or an escape is kept as written.
 */
const selectorText = (source: string, shape: string, from: number, to: number): string => {
  let text = ''
  for (let index = from; index < to; index++) {
    // The shape blanks a comment, never one inside a string or after an escape.
    if (shape[index] === ' ' && source.startsWith('/*', index)) {
      const end = source.indexOf('*/', index + 2)
      index = Math.min(to, end < 0 ? to : end + 2) - 1
      const next = index + 1 < to ? source[index + 1] : ''
      if (NAME_CHAR.test(text.at(-1) ?? '') && NAME_CHAR.test(next)) text += ' '
    } else if (!/\s/u.test(shape[index])) text += source[index]
    else if (!text.endsWith(' ')) text += ' '
  }
  return text.trim()
}

/** Splits at `separator` where it is not inside brackets or parentheses. */
const splitTopLevel = (text: string, separator: string): { part: string; offset: number }[] => {
  const parts: { part: string; offset: number }[] = []
  const shape = shapeOf(text)
  let depth = 0
  let start = 0
  for (let index = 0; index < text.length; index++) {
    const char = shape[index]
    if (char === '(' || char === '[') depth++
    else if (char === ')' || char === ']') depth--
    else if (char === separator && depth === 0) {
      parts.push({ part: text.slice(start, index), offset: start })
      start = index + 1
    }
  }
  parts.push({ part: text.slice(start), offset: start })
  return parts
}

/** Removes the arguments of `:not(...)` and `:has(...)`, which name other elements. */
const stripRelational = (compound: string): string => {
  let result = compound
  for (;;) {
    const shape = shapeOf(result)
    const relational = pseudosOf(result, shape).find(
      ({ name, call }) => call && (name === 'not' || name === 'has'),
    )
    if (!relational) return result
    const end = closingParen(shape, relational.end + 1)
    result = result.slice(0, relational.start) + result.slice(end)
  }
}

/** The offset just past the `)` that closes a group opened before `from`, in a shape. */
const closingParen = (shape: string, from: number): number => {
  let depth = 1
  let end = from
  while (end < shape.length && depth > 0) {
    if (shape[end] === '(') depth++
    else if (shape[end] === ')') depth--
    end++
  }
  return end
}

/** A run of identifier code units in a shape; an escape there reads as `a`. */
const IDENT_RUN = /(?:[\w-]|\P{ASCII})+/gu

/** An identifier as the tokenizer reads it: escapes decoded, lower-cased, so `\69 s` is `is`. */
const identName = (text: string): string => unescapeCss(text).toLowerCase()

type Pseudo = { start: number; end: number; name: string; call: boolean }

/**
 * Every pseudo-class and pseudo-element in `text`, found on the shape so a colon in
 * a string or escape is not one, named from the original so an escaped name such
 * as `:\69 s(` reads `is`. `end` is just past the name; `call` says a `(` follows.
 */
const pseudosOf = (text: string, shape: string = shapeOf(text)): Pseudo[] =>
  [...shape.matchAll(/::?((?:[\w-]|\P{ASCII})+)/gu)].map((match) => {
    const end = match.index + match[0].length
    return {
      start: match.index,
      end,
      name: identName(text.slice(end - match[1].length, end)),
      call: shape[end] === '(',
    }
  })

/** Pseudo-classes whose arguments are alternative forms of the same element. */
const MATCHES_ANY = /^(?:is|where|matches|-webkit-any|-moz-any)$/u

/** `:nth-child(An+B of S)` and `:nth-last-child(...)`: the element itself must match `S`. */
const NTH_OF = /^nth-(?:last-)?child$/u

/** The offset in `text` where `S` starts after the `of` keyword of `An+B of S`, or -1. */
const afterOf = (text: string, shape: string = shapeOf(text)): number => {
  for (const match of shape.matchAll(IDENT_RUN)) {
    const end = match.index + match[0].length
    if (identName(text.slice(match.index, end)) === 'of')
      return end + (/^\s*/u.exec(shape.slice(end))?.[0].length ?? 0)
  }
  return -1
}

/** Replaces each `&` that is syntax, not inside a string or an escape, with `by`. */
const replaceNesting = (selector: string, by: string): string => {
  const shape = shapeOf(selector)
  let result = ''
  for (let index = 0; index < selector.length; index++) result += shape[index] === '&' ? by : selector[index]
  return result
}

const hasNesting = (selector: string): boolean => shapeOf(selector).includes('&')

/** Replaces each `:scope` pseudo-class, however its name is written, with `by`. */
const replaceScope = (selector: string, by: string): string => {
  let result = ''
  let from = 0
  for (const pseudo of pseudosOf(selector))
    if (pseudo.name === 'scope' && !pseudo.call && selector[pseudo.start + 1] !== ':') {
      result += selector.slice(from, pseudo.start) + by
      from = pseudo.end
    }
  return result + selector.slice(from)
}

/** What is left of a compound once universal parts are removed; empty for `*`, `:first-child`. */
const identityOf = (compound: string): string => {
  const shape = shapeOf(compound)
  let rest = ''
  let from = 0
  for (const pseudo of pseudosOf(compound, shape)) {
    if (pseudo.start < from) continue
    if (pseudo.call) {
      const end = closingParen(shape, pseudo.end + 1)
      const inner = compound.slice(pseudo.end + 1, end - 1)
      // `:is()`, `:where()` and `:nth-child(... of S)` are conditions on the element itself.
      if (MATCHES_ANY.test(pseudo.name) || (NTH_OF.test(pseudo.name) && afterOf(inner) >= 0)) continue
      rest += shape.slice(from, pseudo.start)
      from = end
    } else {
      rest += shape.slice(from, pseudo.start)
      from = pseudo.end
    }
  }
  return (rest + shape.slice(from)).replace(/\*/gu, '').trim()
}

/**
 * The compound a rule styles. A universal subject (`*`, `:not(...)`, `:first-child`)
 * styles the children of the compound before it, so it belongs to whoever owns
 * that one: `[data-ui="surface"] > :not(.x)` restyles the surface's own parts,
 * while `.my-list > * + *` spaces the app's own list. A sibling combinator (`+`,
 * `~`) only reaches back to a sibling that is itself universal, because both are
 * then children of the same parent: `[data-ui="stack"] > * + *` spaces the stack's
 * parts, but `[data-ui="badge"] + :not([data-ui])` styles whatever follows the
 * badge, which is not the badge.
 */
const subjectOf = (selector: string): string => {
  const compounds: { compound: string; sibling: boolean }[] = []
  let depth = 0
  let start = 0
  let combinator = ''
  const shape = shapeOf(selector)
  for (let index = 0; index <= selector.length; index++) {
    const char = shape[index] ?? ' '
    if (char === '(' || char === '[') depth++
    else if (char === ')' || char === ']') depth--
    else if (depth === 0 && /[\s>+~]/u.test(char)) {
      if (index > start) {
        compounds.push({
          compound: selector.slice(start, index),
          sibling: /[+~]/u.test(combinator),
        })
        combinator = ''
      }
      combinator += char
      start = index + 1
    }
  }
  for (let index = compounds.length - 1; index >= 0; index--) {
    // `:not()` and `:has()` name other elements, so they never make a subject;
    // the compound is returned whole, so `:not()` can still rule hooks out.
    const { compound } = compounds[index]
    if (identityOf(stripRelational(compound))) return compound
    // The element before a sibling combinator is a different element; only a
    // universal sibling shares the subject's parent and may stand in for it.
    if (compounds[index].sibling && index > 0 && identityOf(stripRelational(compounds[index - 1].compound)))
      return ''
  }
  return ''
}

/** The length of the class name that starts just past the `.` at `dot`, read on the shape. */
const classNameAt = (text: string, shape: string, dot: number): { name: string; end: number } => {
  const end = dot + 1 + (/^(?:[\w-]|\P{ASCII})*/u.exec(shape.slice(dot + 1))?.[0].length ?? 0)
  return { name: unescapeCss(text.slice(dot + 1, end)), end }
}

/** Whether a selector part names a class of the design system. A dot in a string is not one. */
const namesHookClass = (text: string): boolean => {
  const shape = shapeOf(text)
  return [...shape.matchAll(/\./gu)].some((dot) =>
    classNameAt(text, shape, dot.index).name.startsWith(HOOK_CLASS_PREFIX),
  )
}

const ownsHook = (selector: string): boolean => {
  const subject = stripRelational(subjectOf(selector))
  const decoded = unescapeCss(subject)
  return (
    /\[\s*(?:\*?\|)?data-(?:ui|pattern)\b/iu.test(decoded) ||
    /\[\s*(?:\*?\|)?class\s*[~|^$*]?=\s*["']?[^\]]*fd-/iu.test(decoded) ||
    namesHookClass(subject)
  )
}

const lineAt = (source: string, offset: number): number => source.slice(0, offset).split('\n').length

const visibleBorder = (value: string): boolean =>
  !/^(?:0(?:px)?|none|hidden|initial|unset|revert|revert-layer)(?:\s|$)/u.test(value.trim())

const check = ({ selectors, declarations }: StyleRule, violations: LayoutViolation[]): void => {
  const selector = selectors.join(', ')
  for (const declaration of declarations) {
    if (/\brevert-layer\b/u.test(declaration.value))
      violations.push({
        rule: 'revert-layer',
        line: declaration.line,
        selector,
        property: declaration.property,
        message: 'revert-layer undoes the design system to restyle it; change the component instead',
      })
  }
  const owned = selectors.filter(ownsHook)
  if (owned.length > 0)
    for (const declaration of declarations)
      if (OWNED_PROPERTY.test(declaration.property))
        violations.push({
          rule: 'owned-hook',
          line: declaration.line,
          selector: owned.join(', '),
          property: declaration.property,
          message: `${declaration.property} on a design-system element; the component owns its frame, spacing and headings`,
        })
  const border = declarations.find(
    (declaration) => declaration.property === 'border' && visibleBorder(declaration.value),
  )
  const shaped = declarations.some((declaration) =>
    /^(?:border-radius|background|background-color)$/u.test(declaration.property),
  )
  if (border && shaped && owned.length === 0)
    violations.push({
      rule: 'hand-made-frame',
      line: border.line,
      selector,
      property: border.property,
      message: 'a bordered, rounded or filled box is a hand-made card; use Surface, Section or a divider',
    })
}

/**
 * The scoping root of an `@scope (R) to (L)` prelude as one selector, `:is(R)`, or
 * `null` without a root. The limit only cuts descendants off; the root stays the
 * root. A nested `@scope` resolves `&` in R against its parent rule, and otherwise
 * looks for R among the parent's descendants.
 */
const scopeRoot = (prelude: string, masked: string, parents: string[] | null): string | null => {
  // Read the masked prelude, where comments and strings are blank, so a `(` in
  // either never opens the root. The root is optional: `@scope to (L)` has none.
  // The caller has read the name, which may be escaped; the root opens after it.
  const open = /^\s*@(?:[\w-]|\P{ASCII})+\s*\(/u.exec(masked)?.[0].length
  if (open === undefined) return null
  let depth = 1
  let close = -1
  for (let index = open; index < masked.length && close < 0; index++) {
    if (masked[index] === '(') depth++
    else if (masked[index] === ')' && --depth === 0) close = index
  }
  if (close < 0) return null
  const root = selectorText(prelude, masked, open, close)
  if (!root) return null
  const parent = parents ? `:is(${parents.join(', ')})` : null
  const alternatives = splitTopLevel(root, ',').map(({ part }) => {
    const alternative = part.trim()
    if (!parent) return alternative
    return hasNesting(alternative) ? replaceNesting(alternative, parent) : `${parent} ${alternative}`
  })
  return `:is(${alternatives.join(', ')})`
}

const walk = (
  source: string,
  masked: string,
  from: number,
  to: number,
  parents: string[] | null,
  parentLine: number,
  scope: string | null,
  visit: (rule: StyleRule) => void,
): void => {
  let cursor = from
  let statementStart = from
  const declarations: Declaration[] = []
  const flush = (text: string, offset: number) => {
    const colon = text.indexOf(':')
    if (colon < 0) return
    const property = text.slice(0, colon).trim().toLowerCase()
    if (!/^-?[a-z][a-z-]*$/u.test(property)) return
    const valueStart = offset + colon + 1
    const value = source.slice(valueStart, offset + text.length).trim()
    declarations.push({ property, value, line: lineAt(source, offset + text.search(/\S/u)) })
  }
  while (cursor < to) {
    const char = masked[cursor]
    if (char === ';') {
      if (parents) flush(masked.slice(statementStart, cursor), statementStart)
      statementStart = cursor + 1
    } else if (char === '{') {
      let depth = 1
      let end = cursor + 1
      while (end < to && depth > 0) {
        if (masked[end] === '{') depth++
        else if (masked[end] === '}') depth--
        end++
      }
      const prelude = masked.slice(statementStart, cursor).trim()
      const bodyStart = cursor + 1
      const bodyEnd = end - 1
      if (prelude.startsWith('@')) {
        // The at-keyword is an identifier: `@\73 cope` and `@SCOPE` are `@scope`.
        const at = statementStart + masked.slice(statementStart, cursor).indexOf('@') + 1
        const name = identName(
          source.slice(at, at + (/^(?:[\w-]|\P{ASCII})*/u.exec(masked.slice(at))?.[0].length ?? 0)),
        )
        const root =
          name === 'scope'
            ? scopeRoot(source.slice(statementStart, cursor), masked.slice(statementStart, cursor), parents)
            : null
        if (root) {
          // Inside `@scope (R)`, `:scope` and `&` are the root and every other rule
          // styles its descendants, which is how a nested rule reads its parent.
          const line = lineAt(source, statementStart + masked.slice(statementStart, cursor).search(/\S/u))
          walk(source, masked, bodyStart, bodyEnd, [root], line, root, visit)
        } else if (CONDITIONAL_AT_RULE.test(name))
          walk(source, masked, bodyStart, bodyEnd, parents, parentLine, scope, visit)
      } else if (prelude) {
        const own = splitTopLevel(selectorText(source, masked, statementStart, cursor), ',')
          .map(({ part }) => part.trim())
          .filter(Boolean)
          // Inside `@scope`, `:scope` is the scoping root wherever the rule is nested;
          // directly in the block that root is the parent, so it anchors the rule.
          .map((child) =>
            scope ? replaceScope(child, parents?.length === 1 && parents[0] === scope ? '&' : scope) : child,
          )
        const selectors = parents
          ? parents.flatMap((parent) =>
              own.map((child) => (hasNesting(child) ? replaceNesting(child, parent) : `${parent} ${child}`)),
            )
          : own
        const line = lineAt(source, statementStart + masked.slice(statementStart, cursor).search(/\S/u))
        walk(source, masked, bodyStart, bodyEnd, selectors, line, scope, visit)
      }
      cursor = end
      statementStart = end
      continue
    }
    cursor++
  }
  if (parents) {
    flush(masked.slice(statementStart, to), statementStart)
    visit({ selectors: parents, declarations, line: parentLine })
  }
}

/** Calls `visit` for every style rule in a stylesheet, in source order. */
const eachRule = (source: string, visit: (rule: StyleRule) => void): void =>
  walk(source, mask(source), 0, source.length, null, 0, null, visit)

/** Every layout-rule violation in one stylesheet, in source order. */
export const auditLayoutCss = (source: string): LayoutViolation[] => {
  const violations: LayoutViolation[] = []
  eachRule(source, (rule) => check(rule, violations))
  return violations.sort((left, right) => left.line - right.line)
}

/** A rule outside the design system that styles an element the design system renders. */
export type HookRestyle = { hook: string; line: number; selector: string }

/**
 * Decodes CSS escapes (`\\61 `, `\\"`) the way the tokenizer does, so
 * `[data-ui="b\\61 dge"]` compares as `badge`. A code point that is zero, a
 * surrogate or beyond Unicode becomes U+FFFD.
 */
const unescapeCss = (text: string): string =>
  text.replace(
    /\\(?:([0-9a-f]{1,6})[ \t\n\f]?|([\s\S]))/giu,
    (_, hex: string | undefined, char: string | undefined) => {
      // A backslash before a newline continues a string and is removed with it.
      if (hex === undefined) return char === '\n' ? '' : (char ?? '')
      const code = Number.parseInt(hex, 16)
      return code === 0 || (code >= 0xd800 && code <= 0xdfff) || code > 0x10ffff
        ? '\ufffd'
        : String.fromCodePoint(code)
    },
  )

/** The offset just past the `]` that closes the attribute selector at `start`, read on the shape. */
const attributeEnd = (text: string, start: number): number => {
  const end = shapeOf(text).indexOf(']', start + 1)
  return end < 0 ? -1 : end + 1
}

/**
 * An attribute selector: its namespace prefix, name, operator, raw value and flag.
 * Name and value may hold CSS escapes; they are decoded before comparing.
 */
const ATTRIBUTE =
  /^\[\s*(?:(\*|(?:[\w-]|\\[0-9a-f]{1,6}[ \t\n\f]?|\\[^\n0-9a-f])*)\|)?((?:[\w-]|\\[0-9a-f]{1,6}[ \t\n\f]?|\\[^\n0-9a-f])+)\s*(?:([~|^$*]?=)\s*(?:"((?:\\[\s\S]|[^"\\])*)"|'((?:\\[\s\S]|[^'\\])*)'|((?:\\[0-9a-f]{1,6}[ \t\n\f]?|\\[^\n0-9a-f]|[^\s\]\\"'])+))\s*([is])?\s*)?\]$/iu

/**
 * A `data-ui` or `class` attribute selector that names a hook, decoded: the operator, the value and whether it
 * compares case-insensitively. `[data-ui]` alone has neither operator nor value.
 * Attribute names compare case-insensitively in HTML.
 */
const hookAttribute = (
  attribute: string,
): { name: string; operator: string | undefined; value: string; flag: string | undefined } | null => {
  const match = ATTRIBUTE.exec(attribute)
  if (!match) return null
  const name = unescapeCss(match[2]).toLowerCase()
  if (name !== 'data-ui' && name !== 'class') return null
  // `[data-ui]`, `[|data-ui]` (no namespace) and `[*|data-ui]` (any) select the HTML
  // attribute; a named namespace never does, since HTML attributes have none.
  if (match[1] !== undefined && match[1] !== '' && match[1] !== '*') return null
  const [, , , operator, double, single, bare, flag] = match
  const value = unescapeCss(double ?? single ?? bare ?? '')
  // `[class]` and `[class~="mine"]` are conditions on the application's own classes.
  if (name === 'class' && !(operator && value.toLowerCase().includes(HOOK_CLASS_PREFIX))) return null
  return { name, operator, value, flag }
}

/** Whether `[data-ui OPERATOR value]` matches an element whose hook is `hook`. */
const matchesHook = (operator: string, value: string, hook: string): boolean => {
  switch (operator) {
    case '=':
      return hook === value
    case '~=':
      return value !== '' && !/\s/u.test(value) && hook.split(/\s+/u).includes(value)
    case '|=':
      return hook === value || hook.startsWith(`${value}-`)
    case '^=':
      return value !== '' && hook.startsWith(value)
    case '$=':
      return value !== '' && hook.endsWith(value)
    case '*=':
      return value !== '' && hook.includes(value)
    default:
      return false
  }
}

/**
 * Whether `[class OPERATOR value]` can match an element that carries `hookName`. The attribute
 * holds any number of classes, so each `fd-` token of the value is compared as the whole or the
 * part of one class that the operator and the spaces around it make it.
 */
const matchesClass = (operator: string, value: string, hookName: string): boolean => {
  if (operator === '~=') return value === hookName
  const tokens = value.split(/\s+/u)
  return tokens.some((token, index) => {
    if (!token.includes(HOOK_CLASS_PREFIX)) return false
    const openStart = index === 0 && (operator === '$=' || operator === '*=')
    const openEnd = index === tokens.length - 1 && (operator === '^=' || operator === '*=')
    if (openStart) return openEnd ? hookName.includes(token) : hookName.endsWith(token)
    if (openEnd) return hookName.startsWith(token)
    return operator === '|=' ? matchesHook(operator, token, hookName) : hookName === token
  })
}

/**
 * The hooks of `known` an attribute selector such as `[data-ui^="bad" i]` selects. With
 * `certain`, only those every element carrying the hook matches: `[class="fd-badge"]` does not
 * match a badge that has a second class.
 */
const hooksOfAttribute = (attribute: string, known: readonly string[], certain = false): string[] => {
  const parsed = hookAttribute(attribute)
  if (!parsed) return []
  const { name, operator, flag } = parsed
  // `[data-ui]` selects every element the design system renders.
  if (!operator) return [...known]
  const insensitive = flag?.toLowerCase() === 'i'
  const value = insensitive ? parsed.value.toLowerCase() : parsed.value
  // Of the class tests, only a whole class and a part of one hold whatever else the element has.
  if (name === 'class' && certain && !(operator === '~=' || (operator === '*=' && !/\s/u.test(value))))
    return []
  return known.filter((hook) => {
    const actual = name === 'class' ? hookClass(hook) : hook
    const compared = insensitive ? actual.toLowerCase() : actual
    return name === 'class' ? matchesClass(operator, value, compared) : matchesHook(operator, value, compared)
  })
}

/** The hooks of `known` a class selector selects, or `null` for a class of the application. */
const hooksOfClass = (name: string, known: readonly string[]): string[] | null =>
  name.startsWith(HOOK_CLASS_PREFIX) ? known.filter((hook) => hookClass(hook) === name) : null

/**
 * The hooks one selector list can select, or `null` when no alternative names a
 * hook. An alternative without a `data-ui` condition is the application's own
 * element; `loose` says some alternative is one, so the list does not narrow the
 * compound it sits in.
 */
const listHooks = (list: string, known: readonly string[]): { hooks: Set<string>; loose: boolean } | null => {
  const hooks = new Set<string>()
  let named = false
  let loose = false
  for (const { part } of splitTopLevel(list, ',')) {
    const alternative = compoundHooks(subjectOf(part.trim()), known)
    if (alternative === null) loose = true
    else {
      named = true
      for (const hook of alternative) hooks.add(hook)
    }
  }
  return named ? { hooks, loose } : null
}

/**
 * The hooks of `known` that `:not(list)` rules out for certain: those every element
 * carrying the hook matches. Only an alternative made of hook conditions alone
 * is that sure; `.disabled`, a combinator or any other condition may leave the
 * hook selected, so `[data-ui="badge"]:not(.disabled)` still restyles `badge`.
 */
const certainHooks = (list: string, known: readonly string[]): Set<string> => {
  const certain = new Set<string>()
  for (const { part } of splitTopLevel(list, ',')) {
    let rest = part.trim()
    let hooks = null as Set<string> | null
    for (let start = shapeOf(rest).search(/[[.]/u); start >= 0; start = shapeOf(rest).search(/[[.]/u)) {
      let end: number
      let selected: string[] | null
      if (rest[start] === '.') {
        const found = classNameAt(rest, shapeOf(rest), start)
        end = found.end
        selected = hooksOfClass(found.name, known)
      } else {
        end = attributeEnd(rest, start)
        const attribute = end < 0 ? '' : rest.slice(start, end)
        selected = hookAttribute(attribute) ? hooksOfAttribute(attribute, known, true) : null
      }
      if (selected === null) {
        hooks = null
        break
      }
      const next = new Set(selected)
      const previous = hooks
      hooks = previous === null ? next : new Set([...previous].filter((hook) => next.has(hook)))
      // Keep a placeholder so `[data-ui] [data-ui]` still reads as two compounds.
      rest = `${rest.slice(0, start)}@${rest.slice(end)}`
    }
    if (hooks !== null && /^\*?@+$/u.test(rest)) for (const hook of hooks) certain.add(hook)
  }
  return certain
}

/**
 * The hooks of `known` one compound selects, or `null` when it has no hook
 * condition (an `fd-` class or `data-ui`). The conditions of a compound all hold at once, so they intersect:
 * `[data-ui][data-ui="app-widget"]` selects only `app-widget`. Attribute selectors
 * are conditions; so are `:is()`/`:where()` and `:nth-child(... of S)`, through the
 * subject of each argument, so `:is([data-ui="x"] .mine)` selects `.mine`. `:not()`
 * removes the hooks it rules out for certain; `:has()` and every other functional
 * pseudo-class name other elements.
 */
const compoundHooks = (compound: string, known: readonly string[]): Set<string> | null => {
  let narrowed: Set<string> | null = null
  const loose = new Set<string>()
  const narrow = (hooks: Iterable<string>) => {
    const next = new Set(hooks)
    narrowed = narrowed === null ? next : new Set([...narrowed].filter((hook) => next.has(hook)))
  }
  let sawLoose = false
  const excluded = new Set<string>()
  const shape = shapeOf(compound)
  const calls = new Map(pseudosOf(compound, shape).map((pseudo) => [pseudo.end, pseudo.name]))
  for (let index = 0; index < compound.length; index++) {
    const char = shape[index]
    if (char === '[') {
      const end = attributeEnd(compound, index)
      if (end < 0) break
      const attribute = compound.slice(index, end)
      if (hookAttribute(attribute)) narrow(hooksOfAttribute(attribute, known))
      index = end - 1
    } else if (char === '.') {
      const { name, end } = classNameAt(compound, shape, index)
      const hooks = hooksOfClass(name, known)
      if (hooks) narrow(hooks)
      index = end - 1
    } else if (char === '(') {
      const end = closingParen(shape, index + 1)
      // The name is read from the original, so an escaped `:\69 s(` is `:is(`.
      const name = calls.get(index) ?? ''
      const inner = compound.slice(index + 1, end - 1)
      const of = NTH_OF.test(name) ? afterOf(inner) : -1
      const list = MATCHES_ANY.test(name) ? inner : of >= 0 ? inner.slice(of) : null
      if (name === 'not') for (const hook of certainHooks(inner, known)) excluded.add(hook)
      const selected = list === null ? null : listHooks(list, known)
      if (selected?.loose) {
        sawLoose = true
        for (const hook of selected.hooks) loose.add(hook)
      } else if (selected) narrow(selected.hooks)
      index = end - 1
    }
  }
  const selected: Set<string> | null = narrowed ?? (sawLoose ? loose : null)
  return selected === null ? null : new Set([...selected].filter((hook) => !excluded.has(hook)))
}

/** The hooks of `known` that the subject compound of `selector` selects. */
const subjectHooks = (selector: string, known: readonly string[]): Set<string> =>
  compoundHooks(subjectOf(selector), known) ?? new Set()

/**
 * Every rule in `source` whose subject is one of `hooks` and that declares anything
 * on it, one entry per (rule, hook). The subject follows the same reading as the
 * `owned-hook` rule, so `.fd-x .mine` and `.row:has(.fd-x)` style the
 * application's own element and are not reported. Custom properties are not
 * counted: setting a token the component reads is how a host themes it.
 */
export const designSystemHookRestyles = (source: string, hooks: Iterable<string>): HookRestyle[] => {
  const known = [...new Set(hooks)]
  const found: HookRestyle[] = []
  eachRule(source, ({ selectors, declarations, line }) => {
    if (declarations.length === 0) return
    for (const selector of selectors)
      for (const hook of subjectHooks(selector, known)) found.push({ hook, line, selector })
  })
  return found.sort((left, right) => left.line - right.line || left.hook.localeCompare(right.hook))
}
