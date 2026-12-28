/**
 * Rewrites markup and stylesheets for the `fd-` hook classes of Faifo Design 0.9.
 *
 * Markup: every element with `data-ui="<hook>"` also gets `class="fd-<hook>"`; the attribute
 * stays. Stylesheets: `[data-ui="<hook>"]` becomes `.fd-<hook>`, which has the same
 * specificity. Both passes leave their own output alone, so running them again changes
 * nothing. What cannot be rewritten safely is reported with its line, never guessed.
 */

import { hookClass } from '../contract/hook-class.ts'

export type ManualChange = { line: number; reason: string; text: string }

export type Migration = { source: string; changes: number; manual: ManualChange[] }

export type MarkupOptions = {
  /** Which hooks belong to the design system. */
  isHook: (hook: string) => boolean
  /** Write `className` in JSX, for a React file. HTML in strings always gets `class`. */
  react?: boolean
  /** Also rewrite a computed `data-ui={…}`. Only safe when every value it can take is a hook. */
  dynamic?: boolean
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

type Tag = { name: string; start: number; attributes: Attribute[] }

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
    if (char === '>' || (char === '/' && source[index + 1] === '>')) return { name, start, attributes }
    if (char === '{' || (char === '$' && source[index + 1] === '{')) {
      const end = skipBraces(source, char === '{' ? index : index + 1)
      if (end < 0) return null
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

/** The classes of a computed hook, written as the expression is: a template, a choice or a name. */
const dynamicClass = (expression: string): string | null => {
  const text = expression.trim()
  const literal = /^(['"])([\w-]+)\1$/u.exec(text)
  if (literal) return `"${hookClass(literal[2]!)}"`
  if (/^`[^`]*`$/u.test(text)) return `{\`${hookClass(text.slice(1))}}`
  const choice = /^([\s\S]+?)\s\?\s'([\w-]+)'\s:\s'([\w-]+)'$/u.exec(text)
  if (choice) return `{${choice[1]} ? '${hookClass(choice[2]!)}' : '${hookClass(choice[3]!)}'}`
  if (/^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/u.test(text)) return `{\`${hookClass(`\${${text}}`)}\`}`
  return null
}

const applyEdits = (source: string, edits: Edit[]): string => {
  let result = source
  for (const edit of [...edits].sort((left, right) => right.at - left.at))
    result = result.slice(0, edit.at) + edit.insert + result.slice(edit.at + edit.remove)
  return result
}

/** The `{` that opens the block or object literal around `offset`, or -1. */
const openingBrace = (source: string, offset: number): number => {
  let depth = 0
  for (let index = offset - 1; index >= 0; index--) {
    if (source[index] === '}') depth++
    else if (source[index] === '{') {
      if (depth === 0) return index
      depth--
    }
  }
  return -1
}

/** Adds the hook classes to JSX, HTML, attribute objects and DOM assignments in one file. */
export const migrateMarkup = (source: string, options: MarkupOptions): Migration => {
  const { isHook, react = false, dynamic = false } = options
  const edits: Edit[] = []
  const manual: ManualChange[] = []
  /** Offsets of every `data-ui` that was read, so the rest can be reported. */
  const read = new Set<number>()
  const report = (offset: number, reason: string) =>
    manual.push({ line: lineAt(source, offset), reason, text: lineText(source, offset) })

  for (const open of source.matchAll(/<(?=[A-Za-z])/gu)) {
    const tag = readTag(source, open.index)
    if (!tag) continue
    const hook = tag.attributes.find((attribute) => attribute.name === 'data-ui')
    if (!hook) continue
    read.add(source.lastIndexOf('data-ui', hook.valueStart))
    const literal = hook.kind === 'quoted' || hook.kind === 'bare' ? hook.value : null
    const computed = literal === null || literal.includes('${')
    if (!computed && !isHook(literal)) continue
    if (hook.kind === 'none') continue
    if (/^[A-Z]|\./u.test(tag.name)) {
      if (tag.attributes.some(({ name, value }) => /^class(?:Name)?$/u.test(name) && value.includes('fd-')))
        continue
      report(tag.start, `<${tag.name}> takes data-ui as a prop; give the element it renders the class`)
      continue
    }
    const existing = tag.attributes.find(
      (attribute) => attribute.name === 'class' || attribute.name === 'className',
    )
    const jsx = react && !inString(source, tag.start)
    const name = jsx ? 'className' : 'class'
    let added: string | null
    if (computed) {
      added = dynamic && hook.kind === 'braces' ? dynamicClass(hook.value) : null
      if (added === null) {
        if (existing?.value.includes('fd-')) continue
        report(tag.start, 'data-ui is computed; add the matching fd- class by hand')
        continue
      }
    } else added = `"${hookClass(literal)}"`
    if (!existing) {
      const quoted = added.startsWith('"')
        ? `${hook.quote || '"'}${added.slice(1, -1)}${hook.quote || '"'}`
        : added
      edits.push({ at: hook.end, remove: 0, insert: ` ${name}=${quoted}` })
    } else if (computed || existing.kind !== 'quoted') {
      const wanted = computed ? 'fd-' : hookClass(literal!)
      if (!existing.value.includes(wanted))
        report(tag.start, `add ${computed ? 'the fd- class' : wanted} to the computed ${existing.name}`)
    } else if (!hasToken(existing.value, hookClass(literal!))) {
      edits.push({
        at: existing.end - 1,
        remove: 0,
        insert: `${existing.value ? ' ' : ''}${hookClass(literal!)}`,
      })
    }
  }

  // Attributes written as an object: `{ 'data-ui': 'tag' }`.
  for (const match of source.matchAll(/(['"])data-ui\1\s*:\s*(?:(['"])([\w-]+)\2)?/gu)) {
    read.add(match.index + 1)
    const hook = match[3]
    if (hook === undefined) {
      if (!/:\s*(?:string|unknown)\b/u.test(source.slice(match.index, match.index + 40)))
        report(match.index, 'data-ui is computed in an object; add the matching fd- class by hand')
      continue
    }
    if (!isHook(hook)) continue
    const start = openingBrace(source, match.index)
    const end = start < 0 ? -1 : skipBraces(source, start)
    const object = end < 0 ? '' : source.slice(start, end)
    const key = /(?:^|[{,\s])(?:class|className)\s*:/u.test(object)
    if (key) {
      if (!object.includes(hookClass(hook)))
        report(match.index, `add ${hookClass(hook)} to the object’s class`)
      continue
    }
    const quote = match[2]!
    edits.push({
      at: match.index + match[0].length,
      remove: 0,
      insert: `, ${react ? 'className' : 'class'}: ${quote}${hookClass(hook)}${quote}`,
    })
  }

  // Elements a script creates: `el.dataset.ui = 'tag'`, `el.setAttribute('data-ui', 'tag')`.
  const assignment =
    /^([ \t]*)([\w$]+(?:\??\.[\w$]+)*)(?:\.setAttribute\(\s*(['"])data-ui\3\s*,\s*(['"])([\w-]+)\4\s*\)|\.dataset\.ui\s*=\s*(['"])([\w-]+)\6)(;?)[ \t]*$/gmu
  for (const match of source.matchAll(assignment)) {
    const [whole, indent, target] = match
    const hook = match[5] ?? match[7]!
    const attribute = whole.indexOf('data-ui')
    if (attribute >= 0) read.add(match.index + attribute)
    read.add(match.index + whole.indexOf('dataset.ui'))
    if (!isHook(hook)) continue
    const added = `${target}.classList.add('${hookClass(hook)}')${match[8]}`
    const after = source.slice(match.index + whole.length + 1)
    if (after.trimStart().startsWith(added)) continue
    edits.push({ at: match.index + whole.length, remove: 0, insert: `\n${indent}${added}` })
  }
  for (const match of source.matchAll(/\.dataset\.ui\s*=(?!=)|setAttribute\(\s*['"]data-ui['"]/gu)) {
    const offset = match.index + (match[0].startsWith('.') ? 1 : match[0].indexOf('data-ui'))
    if (!read.has(offset))
      report(match.index, 'data-ui is set by a script; add the fd- class with classList.add')
  }

  // A `data-ui` written where none of the above reads it, such as a tag built from pieces.
  for (const match of source.matchAll(/(?<![\w[-])data-ui=(?=["'\\{$])/gu)) {
    if (
      !read.has(match.index) &&
      !/^(?:\/\/|\/\*|\*)/u.test(lineText(source, match.index).trim()) &&
      !/\[[^\]\n]*$/u.test(source.slice(Math.max(0, match.index - 40), match.index))
    )
      report(match.index, 'data-ui outside a tag the codemod can read; add the fd- class by hand')
  }

  manual.sort((left, right) => left.line - right.line)
  return { source: applyEdits(source, edits), changes: edits.length, manual }
}

/** Turns `[data-ui="<hook>"]` into `.fd-<hook>` in a stylesheet. */
export const migrateCss = (source: string, isHook: (hook: string) => boolean): Migration => {
  let changes = 0
  const result = source.replace(
    /\[data-ui=(?:"([\w-]+)"|'([\w-]+)'|([\w-]+))\]/gu,
    (selector, double?: string, single?: string, bare?: string) => {
      const hook = (double ?? single ?? bare)!
      if (!isHook(hook)) return selector
      changes++
      return `.${hookClass(hook)}`
    },
  )
  const manual: ManualChange[] = []
  // Other operators, a case flag or the bare attribute select by pattern; a class cannot.
  // A comment selects nothing, and `:not([data-ui])` still means "no data-ui": neither is work.
  const code = result.replace(/\/\*[\s\S]*?\*\//gu, (comment) => comment.replace(/[^\n]/gu, ' '))
  for (const match of code.matchAll(
    /(?<!:not\(\s*(?=\[\s*data-ui\s*\]\s*\)))\[\s*data-ui\s*(?:\]|[~|^$*]=|=\s*(?:"[^"]*"|'[^']*'|[\w-]+)\s+[is]\s*\])/giu,
  ))
    manual.push({
      line: lineAt(result, match.index),
      reason: 'selects data-ui by pattern; name the fd- classes it means',
      text: lineText(result, match.index),
    })
  return { source: result, changes, manual }
}
