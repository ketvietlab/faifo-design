import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { type CssNode, generate, parse, walk } from 'css-tree'
import { JSDOM } from 'jsdom'
import { Dock, DockRegion } from 'faifo-design'
import {
  answersStyleQueries,
  attachDockPresence,
  DOCK_PRESENCE_ATTRIBUTE,
} from '../packages/faifo-design/src/runtime/dock-presence.js'

const STYLES = 'packages/faifo-design/src/patterns/dock/styles.css'
const QUERY = 'style(--faifo-dock-presence: fixed)'
const SCOPE3 = '[data-faifo-design][data-faifo-design][data-faifo-design]'
const MARK = `[data-faifo-design][data-faifo-design][${DOCK_PRESENCE_ATTRIBUTE}="fixed"]`

type Rule = { selector: string; declarations: string; context: string; inQuery: boolean }

/** Every style rule of the dock sheet with the at-rules around it, in source order. */
function rules(): Rule[] {
  const found: Rule[] = []
  const stack: { node: CssNode; label: string }[] = []
  walk(parse(readFileSync(STYLES, 'utf8')), {
    enter(node: CssNode) {
      if (node.type === 'Atrule' && node.name !== 'layer')
        stack.push({ node, label: `@${node.name} ${node.prelude ? generate(node.prelude) : ''}` })
      if (node.type !== 'Rule') return
      const labels = stack.map((entry) => entry.label)
      found.push({
        selector: generate(node.prelude),
        declarations: generate(node.block),
        context: labels.filter((label) => !label.includes('--faifo-dock-presence')).join(' '),
        inQuery: labels.some((label) => label.replace(/\s+/gu, ' ').includes(QUERY)),
      })
    },
    leave(node: CssNode) {
      if (stack.at(-1)?.node === node) stack.pop()
    },
  })
  return found
}

test('dock presence: every style-query rule has a twin on the runtime mark, same media and declarations', () => {
  const all = rules()
  const queried = all.filter((rule) => rule.inQuery)
  assert.ok(queried.length >= 6, 'the dock-presence style queries are missing')
  for (const rule of queried) {
    assert.ok(rule.selector.includes(SCOPE3), `${rule.selector} does not name the scope three times`)
    const twin = all.find(
      (other) =>
        !other.inQuery &&
        other.context === rule.context &&
        other.selector === rule.selector.replaceAll(SCOPE3, MARK),
    )
    assert.ok(twin, `no fallback twin for ${rule.selector} (${rule.context || 'no media'})`)
    assert.equal(twin.declarations, rule.declarations, rule.selector)
  }
  const marked = all.filter((rule) => rule.selector.includes(DOCK_PRESENCE_ATTRIBUTE))
  assert.equal(marked.length, queried.length, 'a rule on the mark has no style-query original')
  for (const rule of marked) assert.doesNotMatch(rule.selector, /:has\(/u, rule.selector)
})

test('dock presence: the probe answers only from inside a style query, on scopes and a root scope body', () => {
  const probe = rules().filter((rule) => rule.declarations.includes('--faifo-style-queries'))
  assert.equal(probe.length, 1)
  const [rule] = probe
  assert.ok(rule)
  assert.match(rule.context, /@container style\(--faifo-style-query-probe:\s*on\)/u)
  assert.match(rule.selector, /\[data-faifo-design\]>body/u)
})

const scene = (placement: 'fixed' | 'embedded' = 'fixed') =>
  renderToString(
    <div data-faifo-design data-test="outer">
      <main data-ui="app-main" class="fd-app-main">
        <div data-faifo-design data-test="inner">
          <p>Page</p>
        </div>
      </main>
      <DockRegion
        placement={placement}
        docks={[
          <Dock id="call" eyebrow="Call" title="Alex" toggle={{ collapseLabel: 'C', expandLabel: 'E' }} />,
        ]}
      />
    </div>,
  )

function documentWith(html: string) {
  return new JSDOM(`<!doctype html><html><body>${html}</body></html>`).window.document
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
const mark = (document: Document, name: string) =>
  document.querySelector(`[data-test="${name}"]`)?.getAttribute(DOCK_PRESENCE_ATTRIBUTE) ?? null

test('dock presence: without style queries the runtime marks the scope that holds a fixed dock and follows it', async () => {
  const document = documentWith(scene())
  const stop = attachDockPresence(document, { styleQueries: false })
  assert.equal(mark(document, 'outer'), 'fixed')
  // A scope that does not hold the dock is not marked: its rules would not have matched either.
  assert.equal(mark(document, 'inner'), null)

  const region = document.querySelector('[data-ui="dock-region"]')
  const dock = document.querySelector('[data-ui="dock"]')
  assert.ok(region && dock)
  dock.remove()
  await settle()
  assert.equal(mark(document, 'outer'), null, 'the mark stays after the dock left')

  region.append(dock)
  await settle()
  assert.equal(mark(document, 'outer'), 'fixed', 'the mark did not come back with the dock')

  region.setAttribute('data-placement', 'embedded')
  await settle()
  assert.equal(mark(document, 'outer'), null, 'an embedded region keeps the mark')

  region.setAttribute('data-placement', 'fixed')
  await settle()
  assert.equal(mark(document, 'outer'), 'fixed')

  stop()
  assert.equal(mark(document, 'outer'), null, 'cleanup leaves the mark')
  dock.remove()
  region.append(dock)
  await settle()
  assert.equal(mark(document, 'outer'), null, 'the observer outlived its cleanup')
})

test('dock presence: a scope rendered later is marked, and embedded docks never are', async () => {
  const document = documentWith('<div id="host"></div>')
  const stop = attachDockPresence(document, { styleQueries: false })
  document.getElementById('host')!.innerHTML = scene('embedded')
  await settle()
  assert.equal(mark(document, 'outer'), null)
  document.getElementById('host')!.innerHTML = scene('fixed')
  await settle()
  assert.equal(mark(document, 'outer'), 'fixed')
  stop()
})

test('dock presence: with style queries nothing is marked or observed', async () => {
  const document = documentWith(scene())
  const stop = attachDockPresence(document, { styleQueries: true })
  assert.equal(mark(document, 'outer'), null)
  document.querySelector('[data-ui="dock-region"]')?.setAttribute('data-placement', 'fixed')
  await settle()
  assert.equal(mark(document, 'outer'), null)
  stop()
})

test('dock presence: islands share one watcher, which stops with the last of them', async () => {
  const document = documentWith(scene())
  const first = attachDockPresence(document, { styleQueries: false })
  const island = document.querySelector('[data-ui="app-main"]') as HTMLElement
  const second = attachDockPresence(island)
  first()
  const dock = document.querySelector('[data-ui="dock"]')!
  dock.remove()
  await settle()
  assert.equal(mark(document, 'outer'), null, 'the watcher stopped while an island still used it')
  second()
  second()
  document.querySelector('[data-ui="dock-region"]')!.append(dock)
  await settle()
  assert.equal(mark(document, 'outer'), null, 'the watcher outlived its last island')
})

test('dock presence: the browser answers through the probe property, read on a root scope from its body', () => {
  const window = new JSDOM(
    '<!doctype html><html data-faifo-design><body><div data-faifo-design></div></body></html>',
  ).window
  const document = window.document
  const nested = document.querySelector('body > [data-faifo-design]')!
  const seen: Element[] = []
  const answer = new Map<Element, string>([[nested, ' on']])
  Object.defineProperty(window, 'getComputedStyle', {
    value: (element: Element) => {
      seen.push(element)
      return { getPropertyValue: () => answer.get(element) ?? '' }
    },
  })
  assert.equal(answersStyleQueries(nested), true)
  assert.equal(answersStyleQueries(document.documentElement), false)
  assert.equal(seen.at(-1), document.body, 'a root scope is asked on itself')
  answer.set(document.body, 'on')
  assert.equal(answersStyleQueries(document.documentElement), true)
})

test('dock presence: a browser that leaves the probe unset gets the mark (jsdom evaluates no style query)', () => {
  const document = documentWith(scene())
  const stop = attachDockPresence(document)
  assert.equal(mark(document, 'outer'), 'fixed')
  stop()
})
