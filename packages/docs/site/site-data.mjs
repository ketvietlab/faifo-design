// Everything the site renders, read once per build: the Markdown under content/, the
// API and example sources read from the package source, the tokens and the changelog.
// It also reports what is missing, so a build fails instead of publishing a gap.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { collectApi, packageRoot, repositoryRoot, withDesignSystemProject } from './api.mjs'
import { collectDemoSources } from './demo-sources.mjs'
import { cssApiCoverage, cssApiPreview, cssApiReference } from './css-api.mjs'
import { compileMarkdown, escapeHtml, highlight, inline, slugify } from './markdown.mjs'

export const docsRoot = join(repositoryRoot, 'packages/docs')
const contentRoot = join(docsRoot, 'content')

/** The public address of the site, when the deployment sets one; canonical links and the sitemap need it. */
export const origin = (process.env.FAIFO_DOCS_ORIGIN ?? '').replace(/\/$/u, '')
export const repositoryUrl = 'https://github.com/ketvietlab/faifo-design'

/** The order of the Components sidebar and overview. */
export const categories = [
  'General',
  'Layout',
  'Navigation',
  'Data Entry',
  'Data Display',
  'Feedback',
  'Page Patterns',
  'Other',
]

/**
 * @typedef {import('./markdown.mjs').TocItem} TocItem
 * @typedef {import('./api.mjs').ApiEntry} ApiEntry
 * @typedef {import('./demo-sources.mjs').DemoSource} DemoSource
 * @typedef {{ kind: 'design' | 'develop', slug: string, route: string, title: string, description: string, group: string, order: number, html: string, toc: TocItem[], text: string }} ArticlePage
 * @typedef {{ key: string, name: string, description: string, codeHtml: string, stage: 'default' | 'wide', code: string }} PageDemo
 * @typedef {{ kind: 'components', slug: string, route: string, title: string, description: string, category: string, order: number, html: string, contractHtml: string, toc: TocItem[], text: string, sources: string[], entries: ApiEntry[], demos: PageDemo[], hooks: string[], importNames: string[] }} ComponentPage
 * @typedef {{ name: string, value: string, group: string, colour: boolean }} Token
 */

const read = (/** @type {string} */ path) => readFileSync(path, 'utf8')
const markdownFiles = (/** @type {string} */ directory) =>
  readdirSync(join(contentRoot, directory))
    .filter((name) => name.endsWith('.md'))
    .sort()

/**
 * One `###` section of the package README, without its heading. The README is the
 * contract text; pages quote it instead of restating it.
 *
 * @param {string} readme
 * @param {string} title
 */
export function readmeSection(readme, title) {
  const lines = readme.split('\n')
  let fenced = false
  let start = -1
  let depth = 0
  for (const [index, line] of lines.entries()) {
    if (/^(?:```|~~~)/u.test(line)) fenced = !fenced
    if (fenced) continue
    const heading = /^(#{1,6}) (.+)$/u.exec(line)
    if (!heading) continue
    if (start < 0) {
      if (/** @type {string} */ (heading[2]).trim() === title) {
        start = index
        depth = /** @type {string} */ (heading[1]).length
      }
    } else if (/** @type {string} */ (heading[1]).length <= depth)
      return lines
        .slice(start + 1, index)
        .join('\n')
        .trim()
  }
  if (start < 0) throw new Error(`The package README has no section "${title}".`)
  return lines
    .slice(start + 1)
    .join('\n')
    .trim()
}

/** Links that pointed into the repository become links to it; site pages stay relative. */
const repositoryLinks = (/** @type {string} */ markdown) =>
  markdown
    .replace(/\]\((?:\.\/)?src\//gu, `](${repositoryUrl}/blob/main/packages/faifo-design/src/`)
    .replace(/\]\(\.\.\/\.\.\/skills\//gu, `](${repositoryUrl}/blob/main/skills/`)
    .replace(/\]\(\.\.\/\.\.\/tools\//gu, `](${repositoryUrl}/blob/main/tools/`)
    .replace(/\]\((?:\.\/)?CHANGELOG\.md\)/gu, '](/changelog/)')

/** The family a token belongs to, from its name; values decide only the last two. */
const tokenGroup = (/** @type {string} */ name, /** @type {string} */ value) => {
  if (name.startsWith('ref-')) return 'Reference palette'
  if (
    /^(?:font-|text-(?:\d?x[sl]|sm|md|base|lg)$|line-|leading-|weight-|page-title-|label-font|input-font|input-line|action-font|action-line)/u.test(
      name,
    )
  )
    return 'Typography'
  if (/^(?:space-|gap-|layout-gap|stack-gap|surface-inset|surface-head-gap|page-padding)/u.test(name))
    return 'Spacing'
  if (/^(?:shadow-|layer-|z-)/u.test(name)) return 'Elevation and layers'
  if (/^(?:duration-|ease-|motion-)/u.test(name)) return 'Motion'
  if (/^radius-/u.test(name)) return 'Shape'
  if (
    /(?:-height|-width|-size|-target|-indent|-max-width|-min-width)(?:-[a-z]+)?$|^container-|^control-|^density-/u.test(
      name,
    )
  )
    return 'Dimensions'
  if (
    /^(?:color-|page-bg|app-bg|sidebar-bg|right-rail-bg|panel-|surface-|text-|border-|interactive-|accent|focus-|selection-|scrollbar-|on-accent|positive|success|warning|danger|info|nav-|tab-|badge-)/u.test(
      name,
    )
  )
    return 'Colour'
  return /#[0-9a-f]{3,8}\b|rgba?\(|light-dark\(|color-mix\(/iu.test(value) ? 'Component colour' : 'Component'
}

/**
 * The tokens of the first `:root` block.
 *
 * @param {string} css
 * @returns {Token[]}
 */
export function parseTokens(css) {
  const start = css.indexOf(':root {')
  const end = css.indexOf('\n  }', start)
  /** @type {Token[]} */
  const tokens = []
  const colourValue = /#[0-9a-f]{3,8}\b|rgba?\(|light-dark\(|color-mix\(/iu
  /** @type {Map<string, string>} */
  const values = new Map()
  for (const match of css.slice(start, end).matchAll(/--faifo-([a-z0-9-]+):\s*([^;]+);/gu)) {
    const name = /** @type {string} */ (match[1])
    const value = /** @type {string} */ (match[2]).replace(/\s+/gu, ' ').trim()
    values.set(name, value)
    const group = tokenGroup(name, value)
    // An alias is a colour when what it points at is, however long the chain.
    let resolved = value
    for (let hop = 0; hop < 8; hop++) {
      const target = /^var\(--faifo-([a-z0-9-]+)\)$/u.exec(resolved)?.[1]
      const next = target ? values.get(target) : undefined
      if (!next) break
      resolved = next
    }
    tokens.push({
      name: `--faifo-${name}`,
      value,
      group,
      // A shadow or a focus ring holds a colour inside a longer value; it is not a swatch.
      colour:
        colourValue.test(resolved) && !/shadow|ring|font|opacity/u.test(name) && !/^\d|inset/u.test(resolved),
    })
  }
  return tokens
}

/** Blocks a page can ask for with `{{name}}` on a line of its own. */
const generatedBlocks = (
  /** @type {Token[]} */ tokens,
  /** @type {{ name: string, exported: string }[]} */ icons,
) => ({
  /** @param {string} argument a group name, or empty for every token */
  tokens(argument) {
    const wanted = argument
      ? tokens.filter((token) => token.group.toLowerCase().startsWith(argument.toLowerCase()))
      : tokens
    if (!wanted.length) throw new Error(`No token group starts with "${argument}".`)
    const rows = wanted
      .map(
        (token) =>
          `<tr><td><code>${token.name}</code></td><td>${token.colour ? `<span class="swatch" style="background:var(${token.name})"></span>` : ''}</td><td><code>${escapeHtml(token.value)}</code></td><td>${escapeHtml(token.group)}</td></tr>`,
      )
      .join('')
    return `<div class="table-scroll" tabindex="0" role="region" aria-label="Design tokens"><table class="token-table"><thead><tr><th>Token</th><th></th><th>Value</th><th>Group</th></tr></thead><tbody>${rows}</tbody></table></div>`
  },
  icons() {
    return `<div class="icon-gallery" data-icon-gallery>${icons.map(({ name, exported }) => `<span class="icon-tile" data-icon="${name}" data-export="${exported}"><span class="icon-tile-name">${name}</span><code class="icon-tile-export">${exported}</code></span>`).join('')}</div>`
  },
})

/** @returns {{ version: string, design: ArticlePage[], develop: ArticlePage[], components: ComponentPage[], changelog: { html: string, toc: TocItem[], text: string }, entries: ApiEntry[], tokens: Token[], icons: { name: string, exported: string }[], problems: string[] }} */
export function loadSite() {
  const readme = read(join(packageRoot, 'README.md'))
  const tokens = parseTokens(read(join(packageRoot, 'src/foundations/tokens.css')))
  const iconSource = read(join(packageRoot, 'src/primitives/icon/porto-faifo.generated.ts'))
  const icons = [...iconSource.matchAll(/^ {2}(?:'([a-z0-9-]+)'|([a-z0-9]+)): (icon[A-Za-z0-9]+),$/gmu)].map(
    (match) => ({ name: /** @type {string} */ (match[1] ?? match[2]), exported: match[3] }),
  )
  const blocks = generatedBlocks(tokens, icons)
  /** @type {string[]} */
  const problems = []

  /** @param {string} markdown @param {string} label */
  const expand = (markdown, label) =>
    markdown
      .replace(/^\{\{readme:(.+?)\}\}$/gmu, (_, title) =>
        repositoryLinks(readmeSection(readme, title.trim())),
      )
      .replace(
        /^\{\{(tokens|icons)(?::(.*?))?\}\}$/gmu,
        (_, name, argument) =>
          // Raw HTML passes through Markdown when it stands as its own block.
          `\n${blocks[/** @type {'tokens' | 'icons'} */ (name)](argument ?? '')}\n`,
      )
      .replace(/^\{\{css-api-coverage\}\}$/gmu, () => cssApiCoverage())
      .replace(/^\{\{css-api-reference\}\}$/gmu, () => cssApiReference())
      .replace(/^\{\{css-api-preview:([\w-]+)\}\}$/gmu, (_, platform) => cssApiPreview(platform))
      .replace(/\{\{version\}\}/gu, version)
      .replace(/\{\{[a-z]+(?::[^}]*)?\}\}/gu, (unknown) => {
        problems.push(`${label}: unknown placeholder ${unknown}`)
        return unknown
      })

  const { api, demoSources } = withDesignSystemProject((project) => {
    const read = collectApi(project)
    return {
      api: read,
      demoSources: collectDemoSources(project, new Set(read.entries.map((entry) => entry.name))),
    }
  })
  const { version } = api

  /** @param {'design' | 'develop'} kind @returns {ArticlePage[]} */
  const articles = (kind) =>
    markdownFiles(kind)
      .map((file) => {
        const slug = file.replace(/\.md$/u, '')
        const label = `content/${kind}/${file}`
        const compiled = compileMarkdown(expand(read(join(contentRoot, kind, file)), label), { label })
        const { title, description, group, order } = compiled.metadata
        if (typeof title !== 'string' || typeof description !== 'string')
          throw new Error(`${label}: title and description are required`)
        return {
          kind,
          slug,
          route: slug === 'index' ? `/${kind}/` : `/${kind}/${slug}/`,
          title,
          description,
          group: typeof group === 'string' ? group : 'Guides',
          order: typeof order === 'number' ? order : 50,
          html: compiled.html,
          toc: compiled.toc,
          text: compiled.text,
        }
      })
      .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))

  /** @type {Map<string, string>} which page documents each export */
  const documented = new Map()
  /** @type {Set<string>} */
  const shown = new Set()
  const components = markdownFiles('components')
    .map((file) => {
      const slug = file.replace(/\.md$/u, '')
      const label = `content/components/${file}`
      const source = read(join(contentRoot, 'components', file))
      const compiled = compileMarkdown(expand(source, label), { label })
      const meta = compiled.metadata
      for (const key of ['title', 'description', 'category'])
        if (typeof meta[key] !== 'string') throw new Error(`${label}: ${key} is required`)
      if (!categories.includes(meta.category))
        throw new Error(`${label}: unknown category "${meta.category}"`)
      /** @type {string[]} */
      const sources = meta.sources ?? []
      /** @type {string[] | undefined} */
      const only = meta.only
      const entries = api.entries.filter(
        (entry) => sources.includes(entry.source) && (!only || only.includes(entry.name)),
      )
      for (const name of only ?? [])
        if (!entries.some((entry) => entry.name === name))
          problems.push(`${label}: "only" names ${name}, which its sources do not export`)
      for (const name of sources)
        if (!api.entries.some((entry) => entry.source === name))
          problems.push(`${label}: no export comes from source "${name}"`)
      for (const entry of entries) {
        const other = documented.get(entry.name)
        if (other) problems.push(`${entry.name} is documented on both ${other} and ${slug}`)
        documented.set(entry.name, slug)
      }
      // Specimens that draw a whole application frame need more room than a column of prose.
      /** @type {string[]} */
      const wide = meta.wide ?? []
      for (const key of wide)
        if (!(meta.specimens ?? []).includes(key))
          problems.push(`${label}: "wide" names ${key}, which is not one of its specimens`)
      /** @type {PageDemo[]} */
      const demos = []
      for (const key of /** @type {string[]} */ (meta.specimens ?? [])) {
        const demo = demoSources.get(key)
        if (!demo) {
          problems.push(`${label}: the catalogue has no specimen "${key}"`)
          continue
        }
        shown.add(key)
        demos.push({
          key,
          name: demo.name,
          description: demo.description,
          code: demo.code,
          codeHtml: highlight(demo.code, 'tsx'),
          stage: wide.includes(key) ? 'wide' : 'default',
        })
      }
      /** @type {string[]} */
      const hooks = []
      for (const name of sources) {
        const candidates = [
          `src/${name}/index.tsx`,
          `src/${name}/index.ts`,
          `src/${name}.ts`,
          `src/${name}.js`,
        ]
        for (const candidate of candidates) {
          let text
          try {
            text = read(join(packageRoot, candidate))
          } catch {
            continue
          }
          const list = /export const HOOKS = \[([\s\S]*?)\] as const/u.exec(text)
          if (list && !only)
            hooks.push(
              ...[...list[1].matchAll(/'([a-z0-9-]+)'/gu)].map((match) => /** @type {string} */ (match[1])),
            )
          break
        }
      }
      /** @type {string[]} */
      const contract = meta.readme ?? []
      const contractHtml = contract.length
        ? compileMarkdown(
            contract
              .map((title) => `## ${title}\n\n${repositoryLinks(readmeSection(readme, title))}`)
              .join('\n\n'),
            { label: `${label} (README)`, headingOffset: 1 },
          )
        : null
      const apiToc = entries.length ? [{ id: 'api', title: 'API', depth: 2 }] : []
      return {
        kind: /** @type {const} */ ('components'),
        slug,
        route: `/components/${slug}/`,
        title: /** @type {string} */ (meta.title),
        description: /** @type {string} */ (meta.description),
        category: /** @type {string} */ (meta.category),
        order: typeof meta.order === 'number' ? meta.order : 50,
        html: compiled.html,
        contractHtml: contractHtml?.html ?? '',
        toc: [
          ...compiled.toc,
          ...(demos.length ? [{ id: 'examples', title: 'Examples', depth: 2 }] : []),
          ...(demos.length
            ? demos.map((demo) => ({ id: `example-${slugify(demo.key)}`, title: demo.name, depth: 3 }))
            : []),
          ...(contractHtml
            ? [
                { id: 'contract', title: 'Contract', depth: 2 },
                ...contractHtml.toc.filter((item) => item.depth === 3),
              ]
            : []),
          ...apiToc,
          ...entries
            .filter((entry) => entry.kind !== 'type')
            .map((entry) => ({ id: `api-${entry.name}`, title: entry.name, depth: 3 })),
          ...(entries.some((entry) => entry.kind === 'type')
            ? [{ id: 'api-types', title: 'Types', depth: 3 }]
            : []),
          ...(hooks.length ? [{ id: 'hooks', title: 'Hooks', depth: 2 }] : []),
        ],
        text: `${compiled.text} ${entries.map((entry) => entry.name).join(' ')}`,
        sources,
        entries,
        demos,
        hooks: [...new Set(hooks)],
        importNames: entries.filter((entry) => entry.kind === 'component').map((entry) => entry.name),
      }
    })
    .sort(
      (a, b) =>
        categories.indexOf(a.category) - categories.indexOf(b.category) ||
        a.order - b.order ||
        a.title.localeCompare(b.title),
    )

  for (const entry of api.entries)
    if (!documented.has(entry.name))
      problems.push(`${entry.name} (${entry.source}) is exported but no component page documents it`)
  for (const key of demoSources.keys())
    if (!shown.has(key)) problems.push(`The specimen ${key} is shown on no component page`)

  const changelogSource = read(join(packageRoot, 'CHANGELOG.md'))
  const changelog = compileMarkdown(changelogSource, { label: 'CHANGELOG.md' })

  return {
    version,
    design: articles('design'),
    develop: articles('develop'),
    components,
    changelog,
    entries: api.entries,
    tokens,
    icons,
    problems,
  }
}

export { inline }
