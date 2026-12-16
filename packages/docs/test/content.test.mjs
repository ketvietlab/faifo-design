import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compileMarkdown, slugify } from '../site/markdown.mjs'
import { categories, loadSite, parseTokens, readmeSection } from '../site/site-data.mjs'

const site = loadSite()

test('the content model is complete: nothing exported or shown is left without a page', () => {
  assert.deepEqual(site.problems, [])
})

test('every export is documented on exactly one component page', () => {
  const documented = site.components.flatMap((page) => page.entries.map((entry) => entry.name))
  assert.equal(new Set(documented).size, documented.length)
  assert.deepEqual(new Set(documented), new Set(site.entries.map((entry) => entry.name)))
})

test('component pages carry what a reader needs to choose and use a component', () => {
  assert.ok(site.components.length >= 60)
  for (const page of site.components) {
    assert.ok(categories.includes(page.category), `${page.slug}: category`)
    assert.ok(page.title && page.description, `${page.slug}: title and description`)
    assert.ok(
      page.toc.some((item) => item.id === 'when-to-use'),
      `${page.slug}: no "When to use"`,
    )
    assert.ok(page.entries.length > 0, `${page.slug}: documents no export`)
    for (const demo of page.demos)
      assert.match(demo.codeHtml, /^<pre class="shiki/u, `${page.slug}: ${demo.key}`)
  }
  // Pages are ordered as the sidebar shows them.
  const order = site.components.map((page) => categories.indexOf(page.category))
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  )
})

test('guides have a title, a description and a route of their own', () => {
  for (const page of [...site.design, ...site.develop]) {
    assert.ok(page.title && page.description, page.slug)
    assert.match(page.route, /^\/(?:design|develop)\/(?:[a-z0-9-]+\/)?$/u)
  }
  assert.ok(site.design.some((page) => page.route === '/design/'))
  assert.ok(site.develop.some((page) => page.route === '/develop/getting-started/'))
})

test('a README section is quoted up to the next heading of its level, code fences aside', () => {
  const readme =
    '# P\n\n### One\n\ntext\n\n```sh\n# not a heading\n```\n\n#### Inside\n\nmore\n\n### Two\n\nother\n'
  assert.equal(readmeSection(readme, 'One'), 'text\n\n```sh\n# not a heading\n```\n\n#### Inside\n\nmore')
  assert.equal(readmeSection(readme, 'Two'), 'other')
  assert.throws(() => readmeSection(readme, 'Three'), /no section "Three"/u)
})

test('tokens are read from the stylesheet with a family and a colour flag', () => {
  const tokens = parseTokens(
    ':root {\n    --faifo-ref-white: #ffffff;\n    --faifo-accent: #365fd6;\n    --faifo-color-accent: var(--faifo-accent);\n    --faifo-space-2: 0.5rem;\n    --faifo-shadow-xs: 0 1px 2px\n      rgb(0 0 0 / 8%);\n    --faifo-layer-menu: 40;\n  }\n',
  )
  assert.deepEqual(
    tokens.map((token) => [token.name, token.group, token.colour]),
    [
      ['--faifo-ref-white', 'Reference palette', true],
      ['--faifo-accent', 'Colour', true],
      ['--faifo-color-accent', 'Colour', true],
      ['--faifo-space-2', 'Spacing', false],
      ['--faifo-shadow-xs', 'Elevation and layers', false],
      ['--faifo-layer-menu', 'Elevation and layers', false],
    ],
  )
  assert.equal(tokens[4]?.value, '0 1px 2px rgb(0 0 0 / 8%)')
  assert.ok(site.tokens.length > 300)
  const icons = new Map(site.icons.map(({ name, exported }) => [name, exported]))
  assert.equal(icons.get('search'), 'iconSearch')
  assert.equal(icons.get('arrow-up-right'), 'iconArrowUpRight')
  assert.equal(icons.size, 94)
})

test('Markdown compiles to anchored headings, a table of contents, callouts and highlighted code', () => {
  const compiled = compileMarkdown(
    '---\ntitle: T\n---\n# T\n\n## When to use\n\n### Twice\n\n### Twice\n\n:::note[Heads up]\nA *callout*.\n:::\n\n```tsx\nconst a = 1\n```\n',
    { label: 'test' },
  )
  assert.equal(compiled.metadata.title, 'T')
  assert.deepEqual(
    compiled.toc.map((item) => item.id),
    ['when-to-use', 'twice', 'twice-1'],
  )
  assert.doesNotMatch(compiled.html, /<h1/u)
  assert.match(
    compiled.html,
    /<aside class="callout" data-tone="note"><p class="callout-title">Heads up<\/p>/u,
  )
  assert.match(compiled.html, /<pre class="shiki faifo"/u)
  assert.equal(slugify('Cards & metrics: Một'), 'cards-metrics-mot')
})

test('site styles never select into an example stage', async () => {
  const { readFileSync } = await import('node:fs')
  const css = readFileSync(new URL('../site/styles.css', import.meta.url), 'utf8').replace(
    /\/\*[\s\S]*?\*\//gu,
    '',
  )
  // A stage holds a specimen's own markup. A site rule that ends on a bare element under
  // the article would restyle the headings and code a component renders there.
  const offenders = []
  /** Splits a selector list on the commas that are not inside parentheses. */
  const selectors = (/** @type {string} */ list) => {
    const parts = ['']
    let depth = 0
    for (const character of list) {
      if (character === '(') depth++
      if (character === ')') depth--
      if (character === ',' && depth === 0) parts.push('')
      else parts[parts.length - 1] += character
    }
    return parts.map((part) => part.trim())
  }
  for (const match of css.matchAll(/(^|\})\s*([^{}@]+)\{/gu)) {
    for (const selector of selectors(/** @type {string} */ (match[2]))) {
      if (!/^\.doc\b/u.test(selector)) continue
      const subject =
        selector
          .replace(/:not\([^)]*\)/gu, '')
          .split(/[\s>+~]+/u)
          .at(-1) ?? ''
      const bare = /^(?:h[1-6]|code|p|a|ul|ol|li|table|pre|:is\(h[^)]*\))$/u.test(
        subject.replace(/:[a-z-]+$/u, ''),
      )
      if (
        bare &&
        !selector.includes('.demo-stage *') &&
        !/\.(?:demo-head|doc-header|doc-pager)\b/u.test(selector)
      )
        offenders.push(selector)
    }
  }
  assert.deepEqual(offenders, [])
})

// The application island starts the islands of examples (so it can dispose them when the
// page changes), from its own registry. A name ket-view.config.ts registers and that
// registry lacks would pass the build and fail in the browser.
test('the application island can start every island the site registers for examples', async () => {
  const { readFileSync } = await import('node:fs')
  const read = (/** @type {string} */ path) => readFileSync(new URL(path, import.meta.url), 'utf8')
  const names = (/** @type {string} */ source) =>
    [...source.matchAll(/^\s*'(ds-[a-z0-9-]+)':/gmu)].map((match) => match[1]).sort()
  const registered = names(read('../ket-view.config.ts'))
  assert.ok(registered.length > 0)
  assert.deepEqual(names(read('../site/islands.ts')), registered)
})

test('every full-page specimen uses a wide stage wherever it is shown', () => {
  const pageLayout =
    /<(?:AppShell|DemoShell|Page|ListPage|RecordPage|WorkspacePage|FormPage|DashboardPage|BoardPage|EmbeddedPage|FullScreenPage|PeekLayout)\b/u
  const missingWide = site.components.flatMap((page) =>
    page.demos
      .filter((demo) => pageLayout.test(demo.code) && demo.stage !== 'wide')
      .map((demo) => `${page.slug}: add ${demo.key} to wide`),
  )
  assert.deepEqual(missingWide, [])
})
