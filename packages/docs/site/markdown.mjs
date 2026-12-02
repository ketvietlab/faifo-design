// Compiles the repository's own Markdown into HTML at build time: frontmatter, stable
// heading anchors, a table of contents and highlighted code. The input is content
// committed to this repository, so its HTML is trusted as source code is.
import { Marked } from 'marked'
import { createCssVariablesTheme, createHighlighter } from 'shiki'
import { parse as parseYaml } from 'yaml'

/** @typedef {{ id: string, title: string, depth: number }} TocItem */
/** @typedef {{ metadata: Record<string, any>, html: string, toc: TocItem[], text: string }} Compiled */

const highlighter = await createHighlighter({
  themes: [createCssVariablesTheme({ name: 'faifo', variablePrefix: '--syntax-' })],
  langs: ['typescript', 'tsx', 'javascript', 'json', 'bash', 'html', 'css', 'markdown', 'yaml', 'diff'],
})

export const escapeHtml = (/** @type {string} */ value) =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const plain = (/** @type {string} */ html) =>
  html
    .replace(/<[^>]*>/gu, '')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")

export function slugify(/** @type {string} */ value) {
  return (
    value
      .normalize('NFKD')
      // Accents decompose into combining marks; without them a Vietnamese word stays whole.
      .replace(/\p{M}+/gu, '')
      .toLowerCase()
      .replace(/đ/gu, 'd')
      .replace(/<[^>]*>/gu, '')
      .replace(/[^a-z0-9]+/gu, '-')
      .replace(/^-|-$/gu, '')
  )
}

/** Highlights one block; an unknown language is shown as plain text. */
export function highlight(/** @type {string} */ code, /** @type {string} */ language = 'text') {
  const lang = highlighter.getLoadedLanguages().includes(language) ? language : 'text'
  return highlighter.codeToHtml(code.replace(/\n$/u, ''), { lang, theme: 'faifo' })
}

/** Inline Markdown for one-line descriptions that come from JSDoc: code, emphasis, links. */
export function inline(/** @type {string} */ source) {
  return /** @type {string} */ (new Marked({ gfm: true }).parseInline(source))
}

/**
 * @param {string} source Markdown with optional YAML frontmatter
 * @param {{ label: string, headingOffset?: number }} options
 * @returns {Compiled}
 */
export function compileMarkdown(source, { label, headingOffset = 0 }) {
  const front = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(source)
  const metadata = front ? (parseYaml(/** @type {string} */ (front[1]), { maxAliasCount: 0 }) ?? {}) : {}
  if (typeof metadata !== 'object') throw new Error(`${label}: frontmatter must be a mapping`)
  /** @type {TocItem[]} */
  const toc = []
  /** @type {Map<string, number>} */
  const used = new Map()
  const parser = new Marked({ gfm: true })
  parser.use({
    renderer: {
      heading({ tokens, depth }) {
        const level = Math.min(6, Math.max(2, depth + headingOffset))
        const content = this.parser.parseInline(tokens)
        const title = plain(content)
        const base = slugify(title) || 'section'
        const seen = used.get(base) ?? 0
        used.set(base, seen + 1)
        const id = seen ? `${base}-${seen}` : base
        if (level === 2 || level === 3) toc.push({ id, title, depth: level })
        return `<h${level} id="${id}"><a class="heading-anchor" href="#${id}" aria-label="Link to ${escapeHtml(title)}">#</a>${content}</h${level}>\n`
      },
      code({ text, lang }) {
        return highlight(text, (lang ?? 'text').split(/\s/u)[0])
      },
      table(token) {
        const cell = (/** @type {any} */ item, /** @type {string} */ tag) =>
          `<${tag}${item.align ? ` style="text-align:${item.align}"` : ''}>${this.parser.parseInline(item.tokens)}</${tag}>`
        const head = `<tr>${token.header.map((item) => cell(item, 'th')).join('')}</tr>`
        const body = token.rows
          .map((row) => `<tr>${row.map((item) => cell(item, 'td')).join('')}</tr>`)
          .join('')
        return `<div class="table-scroll" tabindex="0" role="region" aria-label="Table"><table><thead>${head}</thead><tbody>${body}</tbody></table></div>\n`
      },
    },
  })
  const body = (front ? source.slice(front[0].length) : source)
    // The page header renders the title; a leading `# Title` would repeat it.
    .replace(/^\s*# [^\n]+\n/u, '')
    // :::note[Title] … ::: becomes a callout.
    .replace(
      /^:::(\w+)(?:\[([^\]]+)\])?\n([\s\S]*?)\n:::$/gmu,
      (_, tone, title, content) =>
        `<aside class="callout" data-tone="${tone}">${title ? `<p class="callout-title">${escapeHtml(title)}</p>` : ''}\n\n${content}\n\n</aside>`,
    )
  const html = /** @type {string} */ (parser.parse(body))
  return { metadata, html, toc, text: plain(html).replace(/\s+/gu, ' ').trim() }
}
