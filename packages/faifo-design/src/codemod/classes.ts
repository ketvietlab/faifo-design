/**
 * Rewrites markup and stylesheets for the `fd-` hook classes of Faifo Design 0.9.
 *
 * It edits only what the text alone decides:
 *
 * - a stylesheet selector `[data-ui="<hook>"]` becomes `.fd-<hook>`, which has the same
 *   specificity;
 * - a lowercase HTML or JSX tag with a literal `data-ui`, no spread or template hole, and no
 *   class or a literal one, gets `class="fd-<hook>"`; the attribute stays.
 *
 * Everything else, such as an object with a `data-ui` key, a component, a computed hook or a
 * script that sets the hook, is left as it is and reported with its line and the class it needs,
 * until it names that class. A comment `faifo-migrate-ignore: <reason>` on the line above
 * accepts a place that needs none. Running again changes nothing.
 */

import { hookClass } from '../contract/hook-class.ts'

export type ManualChange = { line: number; reason: string; text: string }

export type Migration = { source: string; changes: number; manual: ManualChange[] }

export type MarkupOptions = {
  /** Which hooks belong to the design system. */
  isHook: (hook: string) => boolean
  /** Write `className` in JSX, for a React file. HTML in strings always gets `class`. */
  react?: boolean
  /** No spread in these files carries a class, so a spread after `class` overrides nothing. */
  spreadsWithoutClass?: boolean
}

type Attribute = {
  name: string
  /** `quoted` is the text between quotes, `braces` the text between `{` and `}`. */
  kind: 'quoted' | 'braces' | 'bare' | 'none'
  value: string
  quote: string
  valueStart: number
  end: number
}

/**
 * Something in a tag that can bring attributes of its own. A JSX or Svelte `spread` overrides the
 * attributes written before it; in HTML built by a `template` the first `class` written wins.
 */
type Hole = { at: number; kind: 'spread' | 'template' }

type Tag = { name: string; start: number; attributes: Attribute[]; holes: Hole[] }

type Edit = { at: number; remove: number; insert: string }

/** The offset just past the string that opens at `from`, or -1 when the quote does not close. */
const skipString = (source: string, from: number): number => {
  const quote = source[from]
  for (let index = from + 1; index < source.length; index++) {
    const char = source[index]
    if (char === '\\') index++
    else if (char === quote) return index + 1
    else if (char === '\n' && quote !== '`') return -1
    else if (quote === '`' && char === '$' && source[index + 1] === '{') {
      const end = skipBraces(source, index + 1)
      if (end < 0) return -1
      index = end - 1
    }
  }
  return -1
}

/** The offset just past the `}` that closes the `{` at `from`, or -1. */
const skipBraces = (source: string, from: number): number => {
  let depth = 0
  for (let index = from; index < source.length; index++) {
    const char = source[index]
    if (char === '{') depth++
    else if (char === '}') {
      if (--depth === 0) return index + 1
    } else if (char === '"' || char === "'" || char === '`') {
      // An apostrophe in JSX text opens no string: it does not close on its line.
      const end = skipString(source, index)
      if (end >= 0) index = end - 1
    } else if (char === '/' && source[index + 1] === '*') {
      const end = source.indexOf('*/', index + 2)
      if (end < 0) return -1
      index = end + 1
    } else if (char === '/' && source[index + 1] === '/' && source[index - 1] !== ':') {
      const end = source.indexOf('\n', index)
      if (end < 0) return -1
      index = end
    }
  }
  return -1
}

/** Reads the start tag at `start` (a `<`), or `null` when the text there is not one. */
const readTag = (source: string, start: number): Tag | null => {
  const name = /^<([A-Za-z][\w.:-]*)(?=[\s/>])/u.exec(source.slice(start, start + 200))?.[1]
  if (!name) return null
  const attributes: Attribute[] = []
  const holes: Hole[] = []
  let index = start + 1 + name.length
  const skip = () => {
    for (;;) {
      const gap = /^(?:\s+|\/\*[\s\S]*?\*\/|\/\/[^\n]*)/u.exec(source.slice(index))?.[0]
      if (!gap) return
      index += gap.length
    }
  }
  for (;;) {
    skip()
    const char = source[index]
    if (char === '>' || (char === '/' && source[index + 1] === '>')) return { name, start, attributes, holes }
    if (char === '{' || (char === '$' && source[index + 1] === '{')) {
      const end = skipBraces(source, char === '{' ? index : index + 1)
      if (end < 0) return null
      const text = source.slice(index, end)
      // `{disabled}` is Svelte's shorthand for one attribute; `{class}` is one for the class.
      const shorthand = /^\{\s*(?!class(?:Name)?\s*\})[A-Za-z_$][\w$]*\s*\}$/u.test(text)
      if (!shorthand) holes.push({ at: index, kind: /^(?:\$|\{[{%#])/u.test(text) ? 'template' : 'spread' })
      index = end
      continue
    }
    const attribute = /^[^\s=/>{}"'<`\\$]+/u.exec(source.slice(index))?.[0]
    if (!attribute) return null
    index += attribute.length
    let end = index
    skip()
    if (source[index] !== '=') {
      attributes.push({ name: attribute, kind: 'none', value: '', quote: '', valueStart: end, end })
      continue
    }
    index++
    skip()
    const open = source[index]
    if (open === '"' || open === "'") {
      const close = source.indexOf(open, index + 1)
      if (close < 0) return null
      end = close + 1
      const value = source.slice(index + 1, close)
      attributes.push({ name: attribute, kind: 'quoted', value, quote: open, valueStart: index, end })
    } else if (open === '{' || (open === '$' && source[index + 1] === '{')) {
      end = skipBraces(source, open === '{' ? index : index + 1)
      if (end < 0) return null
      const value = source.slice(open === '{' ? index + 1 : index, open === '{' ? end - 1 : end)
      attributes.push({ name: attribute, kind: 'braces', value, quote: '', valueStart: index, end })
    } else {
      const bare = /^[^\s>"'`{}\\]+/u.exec(source.slice(index))?.[0]
      if (!bare) return null
      end = index + bare.length
      attributes.push({ name: attribute, kind: 'bare', value: bare, quote: '', valueStart: index, end })
    }
    index = end
  }
}

const lineAt = (source: string, offset: number): number => source.slice(0, offset).split('\n').length

const lineText = (source: string, offset: number): string => {
  const from = source.lastIndexOf('\n', offset) + 1
  const to = source.indexOf('\n', offset)
  return source.slice(from, to < 0 ? source.length : to).trim()
}

/** Whether the offset sits inside a string or template literal, as far as its line and backticks say. */
const inString = (source: string, offset: number): boolean => {
  const before = source.slice(0, offset)
  const line = before.slice(before.lastIndexOf('\n') + 1)
  const odd = (text: string, quote: string) => (text.replace(/\\./gu, '').split(quote).length - 1) % 2 === 1
  return odd(before, '`') || odd(line, "'") || odd(line, '"')
}

const hasToken = (classes: string, token: string): boolean => classes.split(/\s+/u).includes(token)

/**
 * Whether the text of a value or an expression names `token` as a whole class: only a space or a
 * quote ends one, so `group/fd-badge` and `fd-badge/large` are other classes.
 */
const namesClass = (text: string, token: string): boolean =>
  new RegExp(`(?<![^\\s'"\`])${token.replace(/[$()*+.?[\\\]^{|}]/gu, '\\$&')}(?![^\\s'"\`])`, 'u').test(text)

/**
 * Whether `classes`, as written by hand, certainly holds the class of the hook `expression`
 * gives: a hook name, a choice between two names, a template or a variable.
 */
const coversHook = (classes: string, expression: string): boolean => {
  const text = expression.trim()
  const name = /^(['"])([\w-]+)\1$/u.exec(text)?.[2] ?? (/^[\w-]+$/u.test(text) ? text : undefined)
  const choice = /^[^?:]+\?\s*(['"])([\w-]+)\1\s*:\s*(['"])([\w-]+)\3$/u.exec(text)
  if (choice) return [choice[2]!, choice[4]!].every((hook) => namesClass(classes, hookClass(hook)))
  // A template, in backticks or written into an HTML string, gets the same template after `fd-`.
  const template = /^`([^`]*)`$/u.exec(text)?.[1] ?? (text.includes('${') ? text : undefined)
  if (template !== undefined) return namesClass(classes, hookClass(template))
  // A class a condition can leave out is not certain; what a template holds in `${}` is not the class.
  const fixed = classes.replace(/\$\{[^}]*\}/gu, '$')
  if (name !== undefined && namesClass(fixed, hookClass(name))) return !/\?(?!\.)|&&|\|\|/u.test(classes)
  return /^[A-Za-z_$][\w$.]*$/u.test(text) && namesClass(classes, hookClass(`\${${text}}`))
}

const applyEdits = (source: string, edits: Edit[]): string => {
  let result = source
  for (const edit of [...edits].sort((left, right) => right.at - left.at))
    result = result.slice(0, edit.at) + edit.insert + result.slice(edit.at + edit.remove)
  return result
}

/**
 * The source with the inside of comments blanked and the inside of strings written as `_`, so a
 * search for structure reads code only. Offsets and line breaks stay.
 */
const mask = (source: string, lineComments = true): string => {
  const out = source.split('')
  const blank = (from: number, to: number, fill: string) => {
    for (let index = from; index < to; index++) if (out[index] !== '\n') out[index] = fill
  }
  for (let index = 0; index < source.length; index++) {
    const char = source[index]
    if (char === '\\') index++
    else if (char === '"' || char === "'" || char === '`') {
      // An apostrophe in running text opens no string: it does not close on its line.
      const end = skipString(source, index)
      if (end < 0) continue
      blank(index + 1, end - 1, '_')
      index = end - 1
    } else if (char === '/' && source[index + 1] === '*') {
      const close = source.indexOf('*/', index + 2)
      const end = close < 0 ? source.length : close + 2
      blank(index, end, ' ')
      index = end - 1
    } else if (lineComments && char === '/' && source[index + 1] === '/' && source[index - 1] !== ':') {
      const close = source.indexOf('\n', index)
      const end = close < 0 ? source.length : close
      blank(index, end, ' ')
      index = end - 1
    }
  }
  return out.join('')
}

/** The bracket, or the `<` of a type argument list, still open at `offset`; -1 at statement level. */
const openerOf = (code: string, offset: number): number => {
  let depth = 0
  for (let index = offset - 1; index >= 0; index--) {
    const char = code[index]!
    if (char === ')' || char === ']' || char === '}' || (char === '>' && code[index - 1] !== '=')) depth++
    else if (char === '(' || char === '[' || char === '{' || char === '<') {
      if (depth === 0) return index
      depth--
    } else if (char === ';' && depth === 0) return -1
  }
  return -1
}

/** The entries of the object literal between `start` and `end`, as offsets of their first character. */
const entriesOf = (code: string, start: number, end: number): number[] => {
  const entries: number[] = []
  let depth = 0
  let begin = true
  for (let index = start + 1; index < end - 1; index++) {
    const char = code[index]!
    if (/\s/u.test(char)) continue
    if (begin) entries.push(index)
    begin = false
    if (char === '{' || char === '(' || char === '[') depth++
    else if (char === '}' || char === ')' || char === ']') depth--
    else if (char === ',' && depth === 0) begin = true
  }
  return entries
}

/** The key an object entry defines, or `null` when it is computed from something else. */
const keyOf = (entry: string): string | null => {
  const match =
    /^(?:(?:get|set|async)\s+)?\*?\s*(?:\[\s*(['"`])([^'"`$\\]*)\1\s*\]|(['"])([^'"\\]*)\3|([\w$]+))/u.exec(
      entry,
    )
  return match ? (match[2] ?? match[4] ?? match[5]!) : null
}

/**
 * Whether the script certainly gives the element of `target` the class of `expression`: the next
 * line is `target.classList.add(…)` with it, and no later line assigns a class without it.
 */
const scriptAdds = (source: string, from: number, target: string, expression: string): boolean => {
  const name = target.replace(/[$?.]/gu, '\\$&')
  const next = /\n[ \t]*([^\n]*)/u.exec(source.slice(from))?.[1] ?? ''
  if (!new RegExp(`^${name}\\.classList\\.add\\(`, 'u').test(next) || !coversHook(next, expression))
    return false
  const assigned = new RegExp(
    `(?<![\\w$.])${name}\\??\\.(?:className\\s*=(?!=)|setAttribute\\(\\s*(['"])class\\1)[^\\n]*`,
    'gu',
  )
  return [...source.slice(from).matchAll(assigned)].every((write) => coversHook(write[0], expression))
}

/** A comment on the line above a place says it needs no class, and why. */
const accepted = (source: string, manual: ManualChange[]): ManualChange[] => {
  const lines = source.split('\n')
  return manual
    .filter((change) => !/faifo-migrate-ignore:\s*[^\s*}>-]/u.test(lines[change.line - 2] ?? ''))
    .sort((left, right) => left.line - right.line)
}

/** The class a report asks for: the hook's own when it is written out. */
const wanted = (hook: string | undefined): string => (hook ? hookClass(hook) : 'the matching fd- class')

/** Adds the hook classes to HTML and JSX tags in one file, and reports every other place. */
export const migrateMarkup = (source: string, options: MarkupOptions): Migration => {
  const { isHook, react = false, spreadsWithoutClass = false } = options
  const edits: Edit[] = []
  const manual: ManualChange[] = []
  /** Offsets of every `data-ui` that was read, so the rest can be reported. */
  const read = new Set<number>()
  const report = (offset: number, reason: string) =>
    manual.push({ line: lineAt(source, offset), reason, text: lineText(source, offset) })
  const code = mask(source)

  for (const open of source.matchAll(/<(?=[A-Za-z])/gu)) {
    const tag = readTag(source, open.index)
    if (!tag) continue
    const hook = tag.attributes.find((attribute) => attribute.name === 'data-ui')
    if (!hook) continue
    read.add(source.lastIndexOf('data-ui', hook.valueStart))
    if (hook.kind === 'none') continue
    const literal =
      (hook.kind === 'quoted' || hook.kind === 'bare') && /^[\w-]+$/u.test(hook.value)
        ? hook.value
        : undefined
    if (literal !== undefined && !isHook(literal)) continue
    // HTML reads `CLASS` as `class`, and a second one would be dropped.
    const existing = tag.attributes.find((attribute) => /^class(?:name)?$/iu.test(attribute.name))
    const spread = spreadsWithoutClass ? undefined : tag.holes.findLast((hole) => hole.kind === 'spread')
    const template = tag.holes.find((hole) => hole.kind === 'template')
    // A spread overrides what stands before it; of two classes in HTML the first one wins.
    const holds =
      existing !== undefined &&
      !(spread && existing.valueStart < spread.at) &&
      !(template && existing.valueStart > template.at)
    if (holds && coversHook(existing.value, literal ?? hook.value)) continue
    const fixed =
      literal !== undefined &&
      /^[a-z][a-z0-9-]*$/u.test(tag.name) &&
      !spread &&
      !template &&
      !tag.attributes.some((attribute) => attribute.name === 'class:list') &&
      (existing === undefined || (existing.kind === 'quoted' && !/[{}$<]/u.test(existing.value)))
    if (!fixed) {
      report(
        tag.start,
        spread
          ? `give <${tag.name}> ${wanted(literal)} in a class after the spread, joined with its class`
          : `give <${tag.name}> ${wanted(literal)} by hand`,
      )
      continue
    }
    const added = hookClass(literal)
    if (existing) {
      if (!hasToken(existing.value, added))
        edits.push({ at: existing.end - 1, remove: 0, insert: `${existing.value ? ' ' : ''}${added}` })
      continue
    }
    const name = react && !inString(source, tag.start) ? 'className' : 'class'
    // An unquoted hook gets an unquoted class: a quote could end the string around the tag.
    edits.push({ at: hook.end, remove: 0, insert: ` ${name}=${hook.quote}${added}${hook.quote}` })
  }

  // Attributes written as an object: `{ 'data-ui': 'tag' }`, a value or a type.
  for (const match of source.matchAll(/(\[\s*)?(['"`])data-ui\2(\s*\])?\s*\??:\s*(?:(['"])([\w-]+)\4)?/gu)) {
    const quoteAt = match.index + (match[1]?.length ?? 0)
    read.add(quoteAt + 1)
    if (code[quoteAt] === ' ') continue
    const hook = match[5]
    if (hook !== undefined && !isHook(hook)) continue
    const start = code[quoteAt] === match[2] ? openerOf(code, match.index) : -1
    const end = start < 0 || code[start] !== '{' ? -1 : skipBraces(code, start)
    if (end >= 0) {
      const entries = entriesOf(code, start, end)
      const keys = entries.map((entry) =>
        code.startsWith('...', entry) ? null : keyOf(source.slice(entry, end)),
      )
      // A spread, or a key only the program knows, can replace a class written before it.
      const after = keys.lastIndexOf(null)
      const at = keys.findLastIndex((key) => /^class(?:Name)?$/u.test(key ?? ''))
      const value = source.slice(match.index + match[0].length).split(/[,}\n]/u)[0]!
      const written = at > after ? source.slice(entries[at], entries[at + 1] ?? end) : ''
      if (at > after && coversHook(written, hook ?? value)) continue
    }
    report(match.index, `this object has a data-ui: give it ${wanted(hook)} by hand`)
  }

  // A script that sets the hook: `el.dataset.ui = 'tag'`, `el.setAttribute('data-ui', 'tag')`.
  for (const match of source.matchAll(
    /\.dataset\.ui\s*=(?!=)\s*|\.setAttribute\(\s*(['"])data-ui\1\s*,\s*/gu,
  )) {
    read.add(match.index + 1)
    read.add(match.index + match[0].indexOf('data-ui'))
    if (code[match.index] !== '.') continue
    const from = match.index + match[0].length
    const expression = source.slice(from).split(match[0].startsWith('.data') ? /[;\n}]/u : /[;\n)]/u)[0]!
    const hook = /^(['"])([\w-]+)\1\s*$/u.exec(expression)?.[2]
    if (hook !== undefined && !isHook(hook)) continue
    const target = /[\w$]+(?:\??\.[\w$]+)*\??$/u.exec(source.slice(0, match.index))?.[0]
    if (target && scriptAdds(source, from, target, hook ?? expression)) continue
    report(match.index, `a script sets data-ui: add ${wanted(hook)} with classList.add`)
  }

  // A `data-ui` written where none of the above reads it, such as a tag built from pieces.
  for (const match of source.matchAll(/(?<![\w[-])data-ui=(?=["'\\{$])/gu)) {
    if (
      !read.has(match.index) &&
      !/^(?:\/\/|\/\*|\*)/u.test(lineText(source, match.index).trim()) &&
      !/\[[^\]\n]*$/u.test(source.slice(Math.max(0, match.index - 40), match.index))
    )
      report(match.index, 'data-ui outside a tag the codemod can read: add the fd- class by hand')
  }

  return { source: applyEdits(source, edits), changes: edits.length, manual: accepted(source, manual) }
}

/** Turns `[data-ui="<hook>"]` into `.fd-<hook>` in a stylesheet. */
export const migrateCss = (source: string, isHook: (hook: string) => boolean): Migration => {
  let changes = 0
  // Comments select nothing and a string such as a `content` value is text: neither is rewritten.
  const written = mask(source, false)
  const result = source.replace(
    /\[\s*data-ui\s*=\s*(?:"([\w-]+)"|'([\w-]+)'|([\w-]+))\s*\]/giu,
    (
      selector,
      double: string | undefined,
      single: string | undefined,
      bare: string | undefined,
      offset: number,
    ) => {
      const hook = (double ?? single ?? bare)!
      if (written[offset] !== '[' || !isHook(hook)) return selector
      changes++
      return `.${hookClass(hook)}`
    },
  )
  const manual: ManualChange[] = []
  // Other operators, a case flag or the bare attribute select by pattern; a class cannot.
  // `:not([data-ui])` still means "no data-ui", so it is not work.
  for (const match of mask(result, false).matchAll(
    /(?<!:not\(\s*(?=\[\s*data-ui\s*\]\s*\)))\[\s*data-ui\s*(?:\]|[~|^$*]=|=\s*(?:"[^"]*"|'[^']*'|[\w-]+)\s+[is]\s*\])/giu,
  ))
    manual.push({
      line: lineAt(result, match.index),
      reason: 'selects data-ui by pattern; name the fd- classes it means',
      text: lineText(result, match.index),
    })
  return { source: result, changes, manual: accepted(result, manual) }
}
