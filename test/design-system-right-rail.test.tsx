import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToString } from '@ketvietlab/ketjs-view'
import { AppShell } from 'faifo-design'
import { attachRightRails } from '../packages/faifo-design/src/runtime/right-rail.js'

test('AppShell labels the context region and associates it with its disclosure', () => {
  const html = renderToString(
    <AppShell
      sidebar="Navigation"
      main="Work surface"
      rightRail="Project facts"
      rightRailId="project-facts"
      rightRailLabels={{ panel: 'Project details', open: 'Show details', close: 'Hide details' }}
    />,
  )
  assert.match(html, /aria-expanded="false" aria-controls="project-facts"/)
  assert.match(html, /data-close-label="Hide details"/)
  assert.match(html, /Show details/)
  assert.match(html, /<section[^>]+id="project-facts"[^>]+aria-label="Project details"/)
  assert.match(html, /Show details[\s\S]*Work surface[\s\S]*Project facts/)
})

test('AppShell uses the available main width to remove the open rail from the content grid', () => {
  const css = readFileSync('packages/faifo-design/src/layouts/shell/styles.css', 'utf8')
  assert.match(css, /container: faifo-app-main \/ inline-size/)
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\) var\(--faifo-app-right-rail-width\)/)
  assert.match(
    css,
    /@container faifo-app-main \(width < 58rem\)[\s\S]*grid-template-columns: minmax\(0, 1fr\)/,
  )
  assert.match(
    css,
    /\[data-rail-ready\] > \[data-ui="app-right-rail"\] \{\s*display: none;\s*position: absolute/,
  )
  assert.match(css, /\[data-rail-open\]\s*> \[data-ui="app-right-rail"\] \{\s*display: block/)
})

test('the context toggle updates disclosure state, dismisses on Escape and restores focus', (t) => {
  const doc = Object.assign(new EventTarget(), {
    activeElement: null as Element | null,
    getElementById: () => null,
  })
  class Element extends EventTarget {
    attrs = new Map<string, string>()
    children = new Map<string, Element>()
    ownerDocument = doc
    textContent = ''
    visible = true
    get id() {
      return this.getAttribute('id') ?? ''
    }
    set id(value) {
      this.setAttribute('id', value)
    }
    getAttribute(key: string) {
      return this.attrs.get(key) ?? null
    }
    hasAttribute(key: string) {
      return this.attrs.has(key)
    }
    setAttribute(key: string, value: string) {
      this.attrs.set(key, value)
    }
    removeAttribute(key: string) {
      this.attrs.delete(key)
    }
    toggleAttribute(key: string, value: boolean) {
      if (value) this.setAttribute(key, '')
      else this.removeAttribute(key)
    }
    querySelector(query: string) {
      return this.children.get(query) ?? null
    }
    querySelectorAll() {
      return [...this.children.values()]
    }
    focus() {
      doc.activeElement = this
    }
    contains(element: Element) {
      return element === this || this.querySelectorAll().includes(element)
    }
    getClientRects() {
      return this.visible ? [{}] : []
    }
  }
  const globals = globalThis as Record<string, unknown>
  globals.HTMLElement = Element
  globals.HTMLButtonElement = Element
  t.after(() => {
    delete globals.HTMLElement
    delete globals.HTMLButtonElement
  })

  const root = new Element(),
    layout = new Element(),
    tools = new Element()
  const toggle = new Element(),
    label = new Element(),
    rail = new Element(),
    link = new Element()
  root.children.set('[data-ui="app-main-layout"]', layout)
  layout.children.set(':scope > [data-ui="app-right-rail-tools"]', tools)
  layout.children.set(':scope > [data-ui="app-right-rail"]', rail)
  rail.children.set('a', link)
  tools.children.set('button', toggle)
  toggle.children.set('[data-ui="action-label"]', label)
  tools.setAttribute('data-close-label', 'Hide details')
  label.textContent = 'Show details'
  toggle.setAttribute('aria-expanded', 'false')

  const detach = attachRightRails(root as unknown as HTMLElement)
  t.after(detach)
  assert.ok(layout.hasAttribute('data-rail-ready'))
  assert.ok(rail.id)
  assert.equal(toggle.getAttribute('aria-controls'), rail.id)

  const click = () => toggle.dispatchEvent(new Event('click'))
  const pressEscape = () =>
    doc.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { key: 'Escape' }))
  toggle.visible = false
  click()
  assert.equal(layout.hasAttribute('data-rail-open'), false)
  toggle.visible = true
  click()
  assert.ok(layout.hasAttribute('data-rail-open'))
  assert.equal(toggle.getAttribute('aria-expanded'), 'true')
  assert.equal(label.textContent, 'Hide details')
  assert.equal(doc.activeElement, rail)
  link.focus()
  assert.equal(pressEscape(), false)
  assert.equal(layout.hasAttribute('data-rail-open'), false)
  assert.equal(toggle.getAttribute('aria-expanded'), 'false')
  assert.equal(label.textContent, 'Show details')
  assert.equal(doc.activeElement, toggle)
  click()
  click()
  assert.equal(toggle.getAttribute('aria-expanded'), 'false')
  assert.equal(doc.activeElement, toggle)
})
