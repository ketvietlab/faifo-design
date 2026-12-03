import { classTokens, dynamicRules, stylesheet } from './stylesheet.ts'

const classAttribute = /\s(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>\x60{}]+))/g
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

function* candidates(input: string): Iterable<string> {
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

export function extractSources(sources: Iterable<string>): string {
  const rules = new Map<string, string[]>()
  for (const source of sources) {
    for (const name of candidates(source)) {
      if (rules.has(name)) continue
      const generated = dynamicRules(name)
      if (generated.length) rules.set(name, generated)
    }
  }
  return stylesheet(rules)
}
