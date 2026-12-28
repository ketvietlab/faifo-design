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

/** Whether the text of an expression names `token` as a class of its own, not as part of one. */
const namesClass = (text: string, token: string): boolean =>
  new RegExp(`(?<![\\w-])${token}(?![\\w$-])`, 'u').test(text)

/** Whether the text names some hook class, such as `fd-badge` or `fd-${kind}`. */
const namesAnyClass = (text: string): boolean => /(?<![\w-])fd-[\w$]/u.test(text)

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

/**
 * Whether the `{`, `[` at `brace` begins a value or a type. `value` is said only where no type
 * can be written: an argument of a call, a declaration's initializer, an assignment, `return`, a
 * spread, or inside such a value. Anywhere else the codemod leaves the object alone, since a key
 * added to a type changes what it accepts.
 */
const contextOf = (code: string, brace: number): 'value' | 'type' | 'unknown' => {
  const before = code.slice(0, brace).trimEnd()
  const last = before.at(-1) ?? ''
  if (/\binterface\s+[\w$]+(?:\s*<[^{};=]*>)?(?:\s+extends\s+[^{};=]+)?$/u.test(before)) return 'type'
  if (/\btype\s+[\w$]+(?:\s*<[^{};]*>)?\s*=\s*[|&]?$/u.test(before)) return 'type'
  if (/(?:\.\.\.|\breturn|\bexport\s+default|\b(?:const|let|var)\s+[\w$]+\s*=|=\s*\{)$/u.test(before))
    return 'value'
  // A declaration with a written type: what follows its `=` is the value.
  if (/\b(?:const|let|var)\s+[\w$]+\s*:[^;={}]*=$/u.test(before)) return 'value'
  if (/(?:(?<!\|)\||(?<!&)&|<|\b(?:as|satisfies|extends|implements))$/u.test(before)) return 'type'
  if (before.endsWith('?:') || /\b(?:const|let|var)\s+[\w$]+\s*:$/u.test(before)) return 'type'
  const open = openerOf(code, before.length - 1)
  const opener = code[open] ?? ''
  /** Whether the `(` at `at` calls something, as opposed to grouping or listing a type. */
  const calls = (at: number): boolean => {
    const callee = code.slice(0, at).trimEnd()
    return /[\w$\])]$/u.test(callee) && !/\b(?:extends|keyof|typeof|infer|is|in|new|asserts)$/u.test(callee)
  }
  if (/[\w$\]]\s*=$/u.test(before)) return opener === '<' ? 'unknown' : 'value'
  if (last === '(') return calls(before.length - 1) ? 'value' : 'unknown'
  if (last === '[') return contextOf(code, before.length - 1)
  if (last === ':') {
    // A `?` before the colon makes it a choice, of values or of types: neither is certain.
    const segment = before
      .slice(open + 1, -1)
      .split(/[,;]/u)
      .at(-1)!
    if (/\?(?![.?])/u.test(segment)) return 'unknown'
    if (opener === '{') return contextOf(code, open)
    return opener === '(' || opener === '<' ? 'type' : 'unknown'
  }
  if (last === ',') {
    if (opener === '<') return 'type'
    if (opener === '(') return calls(open) ? 'value' : 'unknown'
    return opener === '[' ? contextOf(code, open) : 'unknown'
  }
  return 'unknown'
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
 * Whether a statement written at `offset` stands on its own, so that a second statement can
 * follow it. Under an `if` or a loop without braces, or inside a longer expression, it does not.
 */
const standsAlone = (code: string, offset: number, end: number, terminated: boolean): boolean => {
  const before = code.slice(0, offset).trimEnd()
  if (/(?:\b(?:else|do)|=>|(?<!\+)\+|(?<!-)-|[=,:?&|*/<([!~^%.])$/u.test(before)) return false
  if (before.endsWith(')')) {
    let depth = 0
    for (let index = before.length - 1; index >= 0; index--) {
      if (before[index] === ')') depth++
      else if (before[index] === '(' && --depth === 0) {
        if (/\b(?:if|for|while|with|for\s+await)\s*$/u.test(before.slice(0, index))) return false
        break
      }
    }
  }
  return (
    terminated ||
    !/^(?:[+\-*/%&|^=<>?.,`]|(?:in|instanceof|as|satisfies)\b)/u.test(code.slice(end).trimStart())
  )
}

/** Adds the hook classes to JSX, HTML, attribute objects and DOM assignments in one file. */
export const migrateMarkup = (source: string, options: MarkupOptions): Migration => {
  const { isHook, react = false, dynamic = false, spreadsWithoutClass = false } = options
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
    const literal = hook.kind === 'quoted' || hook.kind === 'bare' ? hook.value : null
    const computed = literal === null || literal.includes('${')
    if (!computed && !isHook(literal)) continue
    if (hook.kind === 'none') continue
    if (/^[A-Z]|\./u.test(tag.name)) {
      if (tag.attributes.some(({ name, value }) => /^class(?:Name)?$/u.test(name) && namesAnyClass(value)))
        continue
      report(tag.start, `<${tag.name}> takes data-ui as a prop; give the element it renders the class`)
      continue
    }
    // HTML reads `CLASS` as `class`, and a second one would be dropped.
    const existing = tag.attributes.find((attribute) => /^class(?:name)?$/iu.test(attribute.name))
    if (tag.attributes.some((attribute) => attribute.name === 'class:list')) {
      report(tag.start, 'add the fd- class to class:list by hand')
      continue
    }
    // A spread overrides what stands before it, and in HTML a `class` a template writes first
    // wins: only a `class` on the safe side of both can carry the hook class.
    const spread = spreadsWithoutClass ? undefined : tag.holes.findLast((hole) => hole.kind === 'spread')
    const template = tag.holes.find((hole) => hole.kind === 'template')
    const at = existing?.valueStart
    if ((spread && !(at! > spread.at)) || (template && !(at! < template.at))) {
      report(
        tag.start,
        spread
          ? 'a spread can override class; write the fd- class in a class after the spread, joined with its class'
          : 'the template may write a class of its own; join it with the fd- class by hand',
      )
      continue
    }
    const jsx = react && !inString(source, tag.start)
    const name = jsx ? 'className' : 'class'
    let added: string | null
    if (computed) {
      added = dynamic && hook.kind === 'braces' ? dynamicClass(hook.value) : null
      if (added === null) {
        if (existing && namesAnyClass(existing.value)) continue
        report(tag.start, 'data-ui is computed; add the matching fd- class by hand')
        continue
      }
    } else added = hook.kind === 'bare' ? hookClass(literal) : `"${hookClass(literal)}"`
    if (!existing) {
      const quoted = added.startsWith('"')
        ? `${hook.quote || '"'}${added.slice(1, -1)}${hook.quote || '"'}`
        : added
      edits.push({ at: hook.end, remove: 0, insert: ` ${name}=${quoted}` })
    } else if (computed || existing.kind !== 'quoted') {
      if (!(computed ? namesAnyClass(existing.value) : namesClass(existing.value, hookClass(literal!))))
        report(
          tag.start,
          `add ${computed ? 'the fd- class' : hookClass(literal!)} to the computed ${existing.name}`,
        )
    } else if (!hasToken(existing.value, hookClass(literal!))) {
      edits.push({
        at: existing.end - 1,
        remove: 0,
        insert: `${existing.value ? ' ' : ''}${hookClass(literal!)}`,
      })
    }
  }

  // Attributes written as an object: `{ 'data-ui': 'tag' }`. The same text can declare a type.
  for (const match of source.matchAll(/(['"])data-ui\1\s*:\s*(?:(['"])([\w-]+)\2(?:\s+as\s+const\b)?)?/gu)) {
    read.add(match.index + 1)
    if (code[match.index] === ' ') continue
    if (code[match.index] !== match[1]) {
      report(match.index, 'data-ui is written inside a string; add the matching fd- class by hand')
      continue
    }
    const hook = match[3]
    if (hook !== undefined && !isHook(hook)) continue
    const start = openerOf(code, match.index)
    const context = start < 0 || code[start] !== '{' ? 'unknown' : contextOf(code, start)
    const rest = code.slice(match.index + match[0].length).trimStart()
    // A union, an intersection or a `;` after the value only occurs in a type.
    if (context === 'type' || /^(?:;|\|(?!\|)|&(?!&))/u.test(rest)) continue
    if (hook === undefined) {
      if (!/:\s*(?:string|unknown)\b/u.test(source.slice(match.index, match.index + 40)))
        report(match.index, 'data-ui is computed in an object; add the matching fd- class by hand')
      continue
    }
    const end = context === 'value' ? skipBraces(code, start) : -1
    if (end < 0 || !/^[,}]/u.test(rest)) {
      report(match.index, `if this object is a value, give it the class ${hookClass(hook)} by hand`)
      continue
    }
    const entries = entriesOf(code, start, end)
    const spread = entries.findLast((entry) => code.startsWith('...', entry))
    // The name of every other entry; `null` for a computed key only the program knows.
    const keys = entries
      .filter((entry) => !code.startsWith('...', entry))
      .map((entry) => ({ entry, name: keyOf(source.slice(entry, end)) }))
    if (keys.some(({ name }) => name === null)) {
      report(match.index, `a computed key may be class; give the object the class ${hookClass(hook)} by hand`)
      continue
    }
    const key = keys.findLast(({ name }) => /^class(?:Name)?$/u.test(name!))?.entry
    if (spread !== undefined && !(key! > spread)) {
      report(match.index, 'a spread can override class; join the fd- class with its class after the spread')
      continue
    }
    if (key !== undefined) {
      const after = entries.find((entry) => entry > key) ?? end
      if (!namesClass(source.slice(key, after), hookClass(hook)))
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

  for (const match of source.matchAll(/\[\s*(['"`])data-ui\1\s*\]\s*:(?!\s*(?:string|unknown)\b)/gu))
    if (code[match.index] === '[')
      report(match.index, 'data-ui is a computed key; add the matching fd- class by hand')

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
    const statement = match.index + indent!.length
    if (code[statement] === ' ') continue
    if (!standsAlone(code, match.index, match.index + whole.length, match[8] === ';')) {
      report(match.index, `add braces around the statement and ${hookClass(hook)} with classList.add`)
      continue
    }
    const rest = code.slice(match.index + whole.length)
    const escaped = target!.replace(/[$?.]/gu, '\\$&')
    if (
      new RegExp(
        `(?<![\\w$.])${escaped}\\.(?:className\\s*\\+?=(?!=)|setAttribute\\(\\s*['"]_{5}['"])`,
        'u',
      ).test(rest)
    ) {
      report(match.index, `a later class assignment would remove ${hookClass(hook)}; write it there`)
      continue
    }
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
  return { source: result, changes, manual }
}
