import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { JSDOM } from 'jsdom'
import { Tabs } from 'faifo-design'
import { attachTabReveal } from '../packages/faifo-design/src/runtime/tabs.js'

test('a stacked group title wraps although a host holds header cells to one line', () => {
  const css = readFileSync('packages/faifo-design/src/patterns/data-table/styles.css', 'utf8')
  const rule =
    /data-responsive="stack"\]\s*\[data-ui="group-cell"\] \{([^}]*box-sizing: border-box;[^}]*)\}/.exec(
      css,
    )?.[1]
  assert.ok(rule, 'the stacked group title has no rule of its own')
  for (const declaration of ['position: static;', 'block-size: auto;', 'white-space: normal;'])
    assert.ok(rule.includes(declaration), declaration)
  assert.match(css, /\[data-ui="group-count"\] \{\s*flex: none;/)
})

/** A 390px bar of 100px tabs: jsdom has no layout, so the boxes follow the bar's scroll position. */
const scene = async (active: number) => {
  const items = [0, 1, 2, 3, 4, 5].map((at) => ({
    id: `t${at}`,
    label: `Tab ${at}`,
    href: `#t${at}`,
    active: at === active,
  }))
  const dom = new JSDOM(await renderToString(<Tabs label="Views" items={items} />))
  const doc = dom.window.document
  const bar = doc.querySelector('nav')
  assert.ok(bar)
  let width = 390
  Object.defineProperty(bar, 'clientWidth', { get: () => width })
  bar.getBoundingClientRect = () => ({ left: 0, right: 390 }) as DOMRect
  const tabs = [...bar.querySelectorAll('[data-ui="tab"]')]
  tabs.forEach((tab, at) => {
    tab.getBoundingClientRect = () =>
      ({ left: at * 100 - bar.scrollLeft, right: (at + 1) * 100 - bar.scrollLeft }) as DOMRect
  })
  const activate = (at: number) => {
    for (const [index, tab] of tabs.entries()) tab.setAttribute('data-active', String(index === at))
  }
  const hide = (hidden: boolean) => {
    width = hidden ? 0 : 390
  }
  return { doc, bar, activate, hide }
}

const settled = () => new Promise<void>((resolve) => setTimeout(resolve))

test('the bar scrolls to an active tab off the edge and leaves a visible one alone', async () => {
  const off = await scene(5)
  attachTabReveal(off.doc)
  assert.equal(off.bar.scrollLeft, 234)
  const seen = await scene(1)
  attachTabReveal(seen.doc)
  assert.equal(seen.bar.scrollLeft, 0)
})

test('the bar follows a new active tab, keeps a manual scroll, and waits until it is on screen', async () => {
  const view = await scene(0)
  view.hide(true)
  const detach = attachTabReveal(view.doc)
  view.activate(5)
  await settled()
  assert.equal(view.bar.scrollLeft, 0)
  view.hide(false)
  view.doc.body.append(view.doc.createElement('div'))
  await settled()
  assert.equal(view.bar.scrollLeft, 234)
  view.bar.scrollLeft = 0
  view.doc.body.append(view.doc.createElement('div'))
  await settled()
  assert.equal(view.bar.scrollLeft, 0)
  view.activate(4)
  await settled()
  assert.equal(view.bar.scrollLeft, 134)
  detach()
  view.activate(5)
  await settled()
  assert.equal(view.bar.scrollLeft, 134)
})
