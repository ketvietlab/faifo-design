import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { type JSXChild, renderToString } from '@faifoapp/ketjs-view'
import { generate, parse, walk } from 'css-tree'
import { JSDOM } from 'jsdom'
import { AppShell, AppTopbar, FullScreenPage } from 'faifo-design'
import { exampleApplications } from '../packages/faifo-design/src/catalogue/application-switcher.ts'

const STYLES = 'packages/faifo-design/src/layouts/shell/styles.css'
const ANCHOR = ':root[data-faifo-shell="content"]'

type Rule = { selectors: string[]; declarations: Map<string, string>; order: number }

/** Every style rule of the shell's stylesheet, in source order, with its selectors and declarations. */
function rules(): Rule[] {
  const found: Rule[] = []
  walk(parse(readFileSync(STYLES, 'utf8')), {
    visit: 'Rule',
    enter(node) {
      if (node.prelude.type !== 'SelectorList') return
      const selectors: string[] = []
      node.prelude.children.forEach((selector) => {
        selectors.push(generate(selector))
      })
      const declarations = new Map<string, string>()
      node.block.children.forEach((child) => {
        if (child.type === 'Declaration') declarations.set(child.property, generate(child.value).trim())
      })
      found.push({ selectors, declarations, order: found.length })
    },
  })
  return found
}

const contentRules = () =>
  rules().filter((rule) => rule.selectors.some((s) => s.includes('data-faifo-shell')))

const SEARCH = { action: '/search', label: 'Search', placeholder: 'Search', submitLabel: 'Search' }

/** The shells a host renders: suite rail with a sidebar, without one, a single app, and a top bar. */
const shells = {
  suite: (
    <AppShell
      applications={exampleApplications}
      location={<AppTopbar location="Company" search={SEARCH} />}
      sidebar={<nav />}
      main={<p>Work</p>}
    />
  ),
  sidebarless: (
    <AppShell
      applications={exampleApplications}
      location={
        <div data-host-slot="location">
          <AppTopbar location="Company" search={SEARCH} />
        </div>
      }
      sidebar={false}
      main={<FullScreenPage title="Inbox" body={<p>Thread</p>} />}
    />
  ),
  single: (
    <AppShell
      location={<AppTopbar location="Projects" search={SEARCH} />}
      sidebar={<nav />}
      main={<p>Work</p>}
    />
  ),
  topbar: (
    <AppShell
      applications={exampleApplications}
      topbar={<header>Top</header>}
      sidebar={<nav />}
      main={<p>Work</p>}
      rightRail={<p>Context</p>}
      rightRailId="context"
    />
  ),
}

const HIDDEN = ['app-switcher', 'app-navigation', 'app-shell-topbar', 'app-sidebar', 'app-location-bar']

function documentFor(shell: JSXChild, root?: string) {
  const html = renderToString(<div data-faifo-design>{shell}</div>)
  const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`)
  if (root !== undefined) dom.window.document.documentElement.setAttribute('data-faifo-shell', root)
  return dom.window.document
}

/** The declarations of the content rules that select `element`, merged in source order. */
function contentStyle(element: Element) {
  const style = new Map<string, string>()
  for (const rule of contentRules())
    if (rule.selectors.some((selector) => element.matches(selector)))
      for (const [property, value] of rule.declarations) style.set(property, value)
  return style
}

function hiddenAncestor(element: Element) {
  for (let parent = element.parentElement; parent; parent = parent.parentElement)
    if (contentStyle(parent).get('display') === 'none') return true
  return false
}

test('content only: every rule hangs on the root attribute and none uses :has()', () => {
  const content = contentRules()
  assert.ok(content.length >= 4, 'the content-only rules are missing')
  for (const rule of content)
    for (const selector of rule.selectors) {
      assert.ok(selector.startsWith(ANCHOR), `${selector} is not anchored on ${ANCHOR}`)
      assert.doesNotMatch(selector, /:has\(/u, `${selector} uses :has()`)
    }
})

test('content only: the rules come after every other shell rule, so they win at equal specificity', () => {
  const all = rules()
  const first = Math.min(...contentRules().map((rule) => rule.order))
  const others = all.filter((rule) => !rule.selectors.some((s) => s.includes('data-faifo-shell')))
  assert.ok(
    others.every((rule) => rule.order < first),
    'a shell rule follows the content-only rules',
  )
})

test('content only: the shell regions are not displayed and main takes the single track', () => {
  for (const [name, shell] of Object.entries(shells)) {
    const document = documentFor(shell, 'content')
    const appShell = document.querySelector('[data-ui="app-shell"]')
    assert.ok(appShell, name)
    const grid = contentStyle(appShell)
    assert.equal(grid.get('grid-template-columns'), 'minmax(0,1fr)', `${name}: columns`)
    assert.equal(grid.get('grid-template-rows'), 'minmax(0,1fr)', `${name}: rows`)
    const main = document.querySelector('[data-ui="app-shell"] > [data-ui="app-main"]')
    assert.ok(main, name)
    assert.equal(contentStyle(main).get('grid-area'), '1/1/-1/-1', `${name}: main area`)
    assert.notEqual(contentStyle(main).get('display'), 'none', `${name}: main stays`)
    let regions = 0
    for (const hook of HIDDEN)
      for (const element of document.querySelectorAll(`[data-ui="${hook}"]`)) {
        // A region inside one already hidden goes with it: a single app's location bar is its top bar.
        if (hiddenAncestor(element)) continue
        regions += 1
        assert.equal(contentStyle(element).get('display'), 'none', `${name}: ${hook} is still displayed`)
      }
    assert.ok(regions >= 2, `${name}: no shell region was checked`)
    for (const kept of document.querySelectorAll('[data-ui="app-main"] p, [data-ui="full-screen-page"]'))
      assert.equal(contentStyle(kept).get('display'), undefined, `${name}: the work surface is hidden`)
  }
})

test('content only: without the attribute, or with another value, nothing changes', () => {
  for (const root of [undefined, '', 'full']) {
    const document = documentFor(shells.sidebarless, root)
    for (const element of document.querySelectorAll('*'))
      assert.equal(contentStyle(element).size, 0, `root ${String(root)}: ${element.outerHTML.slice(0, 60)}`)
  }
})

test('content only: the right rail returns to the top of the window when the top bar is gone', () => {
  const rail = rules().find(
    (rule) =>
      rule.selectors.some((s) => s.startsWith(ANCHOR) && s.includes('app-right-rail')) &&
      rule.declarations.has('inset-block-start'),
  )
  assert.ok(rail, 'no content-only rule places the right rail')
  assert.equal(rail.declarations.get('inset-block-start'), '0')
  assert.equal(rail.declarations.get('block-size'), '100dvh')
})

test('content only: the shell markup is the same; the host sets the attribute on the root', () => {
  for (const shell of Object.values(shells)) assert.doesNotMatch(renderToString(shell), /data-faifo-shell/u)
})
