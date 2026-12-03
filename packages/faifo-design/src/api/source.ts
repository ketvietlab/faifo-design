import { classTokens, compareRules, type DynamicRule, dynamicRule, stylesheet } from './stylesheet.ts'

const classAttribute = /\s(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>\x60{}]+))/g
const markupStart = /^\s*<(?:!--|!doctype\b|[a-z][\w:-]*(?=[\s/>]))/i
const markupToken = /<!--[\s\S]*?(?:-->|$)|<([a-z][\w:-]*)(?=[\s/>])((?:"[^"]*"|'[^']*'|[^"'<>])*)>/gi
const htmlAttribute = /([^\s"'=<>`/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g
const rawTextTags = new Set(['iframe', 'noembed', 'noframes', 'script', 'style', 'textarea', 'title', 'xmp'])
const literal = /(["'`])((?:\\[\s\S]|(?!\1)[^\\])*?)\1/g
const entities: Readonly<Record<string, string>> = {
  amp: '&',
  apos: "'",
  gt: '>',
  lt: '<',
  nbsp: '\u00a0',
  quot: '"',
}

function decodeAttribute(value: string): string {
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (reference, entity: string) => {
    if (entity[0] !== '#') return Object.hasOwn(entities, entity) ? entities[entity] : reference
    const hex = entity[1].toLowerCase() === 'x'
    const code = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10)
    return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
      ? String.fromCodePoint(code)
      : '\ufffd'
  })
}

function* htmlCandidates(input: string): Iterable<string> {
  const tokens = new RegExp(markupToken)
  for (let match = tokens.exec(input); match; match = tokens.exec(input)) {
    if (!match[1]) continue
    const tag = match[1].toLowerCase()
    const attributes = new Set<string>()
    for (const [, name, doubleQuoted, singleQuoted, unquoted] of match[2].matchAll(htmlAttribute)) {
      const lower = name.toLowerCase()
      if (attributes.has(lower)) continue
      attributes.add(lower)
      if (lower === 'class')
        yield* classTokens(decodeAttribute(doubleQuoted ?? singleQuoted ?? unquoted ?? ''))
    }
    if (rawTextTags.has(tag)) {
      const end = new RegExp(`</${tag}(?=[\\s/>])[^>]*>`, 'gi')
      end.lastIndex = tokens.lastIndex
      tokens.lastIndex = end.exec(input) ? end.lastIndex : input.length
    }
  }
}

function* candidates(input: string): Iterable<string> {
  if (markupStart.test(input)) {
    yield* htmlCandidates(input)
    return
  }
  // Mask markup attributes before scanning string literals so encoded HTML isn't
  // interpreted a second time as JavaScript source.
  const source = input.replace(classAttribute, (attribute) => ' '.repeat(attribute.length))
  for (const match of input.matchAll(classAttribute)) {
    yield* classTokens(decodeAttribute(match[1] ?? match[2] ?? match[3]))
  }
  for (const [, quote, value] of source.matchAll(literal)) {
    if (quote === '`' && value.includes('${')) continue
    yield* classTokens(
      value.replace(/\\([\s\S])/g, (sequence, char: string) =>
        char === quote || char === '\\' ? char : sequence,
      ),
    )
  }
}

export function extractSourceRules(sources: Iterable<string>): DynamicRule[] {
  const rules = new Map<string, DynamicRule>()
  for (const source of sources) {
    for (const name of candidates(source)) {
      if (rules.has(name)) continue
      const rule = dynamicRule(name)
      if (rule) rules.set(name, rule)
    }
  }
  return [...rules.values()].sort(compareRules)
}

export function extractSources(sources: Iterable<string>): string {
  return stylesheet(extractSourceRules(sources))
}
