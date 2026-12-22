// A money field without a locale is the browser's number input: it reads "28.600" typed by a Vietnamese
// reader as 28.6 and shows no grouping. The stylesheet audit cannot see that, so this one reads rendered
// HTML: a page or fragment an application's test or build has written.

export type MoneyFieldIssue = {
  rule: 'money-locale'
  line: number
  /** The control's name, or its id. */
  control: string
  message: string
}

type Open = { tag: string; attributes: ReadonlyMap<string, string> }

const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '))
const RAW = new Set(['script', 'style', 'textarea', 'title'])
const MISSING =
  'a money field needs `locale`: "vi", "en" or "inherit" for the locale of its form or page. Without one the browser reads "28.600" as 28.6.'
const UNRESOLVED =
  'this money field inherits its locale, and neither its form (`data-number-locale`) nor the page (`lang`) names one.'

const entities: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }
const attributesOf = (source: string): Map<string, string> => {
  const found = new Map<string, string>()
  for (const match of source.matchAll(/([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/gu)) {
    const name = match[1]!.toLowerCase()
    const value = match[2] ?? match[3] ?? match[4] ?? ''
    if (!found.has(name))
      found.set(
        name,
        value.replace(/&(amp|lt|gt|quot|#39);/gu, (_, key: string) => entities[key]!),
      )
  }
  return found
}

/**
 * The money fields (`MoneyField`, or a `decimal` field) of rendered HTML that have no locale. A field with
 * `inherit` is checked on a whole page only, since a fragment's form or page may be elsewhere.
 */
export const auditMoneyFields = (html: string): MoneyFieldIssue[] => {
  const issues: MoneyFieldIssue[] = []
  const forms = new Map<string, string>()
  const waiting: { form: string; issue: MoneyFieldIssue }[] = []
  const open: Open[] = []
  const wholePage = /<html[\s>]/iu.test(html)
  let line = 1
  let counted = 0
  const lineAt = (index: number): number => {
    for (; counted < index; counted += 1) if (html[counted] === '\n') line += 1
    return line
  }
  const token = /<!--[\s\S]*?(?:-->|$)|<(\/?)([a-z][^\s/>]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/giu
  for (let match = token.exec(html); match; match = token.exec(html)) {
    const tag = match[2]?.toLowerCase()
    if (!tag) continue
    if (match[1]) {
      const at = open.findLastIndex((entry) => entry.tag === tag)
      if (at >= 0) open.length = at
      continue
    }
    const attributes = attributesOf(match[3] ?? '')
    if (RAW.has(tag)) {
      const close = new RegExp(`</${tag}[\\s>]`, 'giu')
      close.lastIndex = token.lastIndex
      token.lastIndex = close.exec(html)?.index ?? html.length
      continue
    }
    if (tag === 'form' && attributes.get('id'))
      forms.set(attributes.get('id')!, attributes.get('data-number-locale') ?? '')
    if (!VOID.has(tag)) {
      // Only foreign elements (an icon's `<path/>`) close themselves; they hold no field either way.
      if (!/\/\s*$/u.test(match[3] ?? '')) open.push({ tag, attributes })
      continue
    }
    if (tag !== 'input' || attributes.get('data-ui') !== 'field-control') continue
    const frame = open.findLast((entry) => entry.attributes.get('data-ui') === 'field')
    if (frame?.attributes.get('data-kind') !== 'decimal') continue
    const locale = attributes.get('data-number-locale')
    if (locale && locale !== 'inherit') continue
    const issue: MoneyFieldIssue = {
      rule: 'money-locale',
      line: lineAt(match.index),
      control: attributes.get('name') || attributes.get('id') || 'input',
      message: locale ? UNRESOLVED : MISSING,
    }
    if (!locale) {
      issues.push(issue)
      continue
    }
    if (!wholePage) continue
    const language = open.findLast((entry) => entry.attributes.has('lang'))?.attributes.get('lang')
    if (language?.trim()) continue
    const form = attributes.get('form')
    if (form) waiting.push({ form, issue })
    else if (!open.findLast((entry) => entry.tag === 'form')?.attributes.get('data-number-locale'))
      issues.push(issue)
  }
  // A control may name a form that comes after it.
  for (const { form, issue } of waiting) if (!forms.get(form)) issues.push(issue)
  return issues.sort((left, right) => left.line - right.line)
}
