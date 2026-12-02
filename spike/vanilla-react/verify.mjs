import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { specimens } from 'spike:react'
import { LightboxHost } from './lightbox-host.ts'
import { renderSpecimens } from './vanilla.ts'

const warnings = []
const originalError = console.error
console.error = (...args) => warnings.push(args.map(String).join(' '))

try {
  const vanilla = renderSpecimens()
  for (const [name, specimen] of Object.entries(specimens)) {
    const react = renderToStaticMarkup(createElement(specimen))
    const expected = vanilla[name]
    // Account for every raw serialization difference observed in these fixtures.
    const normalized = {
      Button: () =>
        react.replace('formNoValidate=""', 'formnovalidate="true"').replace('disabled=""', 'disabled="true"'),
      Field: () =>
        react
          .replace('required=""', 'required="true"')
          .replace('disabled=""', 'disabled="true"')
          .replace('selected=""', 'selected="true"'),
      Card: () =>
        react
          .replace(/^<link rel="preload" as="image" href="\/desk.png"\/>/, '')
          .replace('alt="Desk"/>', 'alt="Desk">')
          .replace('font-weight:600;--fixture-width:2rem', 'font-weight: 600; --fixture-width: 2rem;'),
    }
    assert.notEqual(react, expected)
    assert.equal(normalized[name](), expected, `${name} has an unaccounted-for HTML difference`)
    console.log(`\n${name}\n  ketjs-view: ${vanilla[name]}\n  React:      ${react}`)
  }

  const { window } = new JSDOM('<main id="root"></main>')
  const { document } = window
  Object.assign(globalThis, {
    window,
    document,
    HTMLElement: window.HTMLElement,
    IS_REACT_ACT_ENVIRONMENT: true,
  })
  const container = document.getElementById('root')
  const config = {
    items: [
      { src: '/one.png', alt: 'Desk' },
      { src: '/two.png', alt: 'Lamp' },
    ],
    labels: {
      open: 'Open {alt}',
      close: 'Close',
      previous: 'Previous',
      next: 'Next',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      counter: '{index} / {total}',
    },
  }
  const root = createRoot(container)
  const view = (revision, children, currentConfig = config) =>
    createElement(
      StrictMode,
      null,
      createElement(LightboxHost, { id: 'gallery', config: currentConfig, revision }, children),
    )
  const hook = (name) => container.querySelector(`[data-ui="lightbox-${name}"]`)
  const key = (name) => {
    const event = new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })
    document.dispatchEvent(event)
    return event.defaultPrevented
  }

  await act(() => root.render(view(1)))
  const trigger = hook('thumb')
  const host = container.firstElementChild
  assert.equal(container.querySelectorAll('[data-ui="lightbox-thumb"]').length, 1)
  await act(() => trigger.click())
  assert.equal(hook('counter').textContent, '1 / 2')
  assert.equal(document.activeElement.id, 'gallery-lightbox-close')
  assert.equal(key('ArrowRight'), true)
  assert.equal(hook('counter').textContent, '2 / 2')

  await act(() => root.render(view(2)))
  assert.equal(host.dataset.revision, '2')
  assert.equal(hook('thumb'), trigger)
  assert.equal(hook('counter').textContent, '2 / 2')
  assert.equal(key('Escape'), true)
  assert.equal(hook('layer'), null)
  assert.equal(document.activeElement, trigger)
  console.log(
    '\nLightbox: Strict Mode mounts once in the DOM. Host attribute re-render retains node, slide and Escape/focus behavior.',
  )

  await act(() => trigger.click())
  const replacement = { ...config }
  await act(() => root.render(view(3, undefined, replacement)))
  assert.notEqual(hook('thumb'), trigger)
  assert.equal(hook('layer'), null)
  assert.equal(key('Escape'), false)
  await act(() => trigger.click())
  assert.equal(hook('layer'), null)
  console.log('Lightbox: a new config identity disposes the old mount and resets open state.')

  await act(() => hook('thumb').click())
  await act(() => root.render(view(4, 'React took ownership', replacement)))
  assert.equal(hook('layer'), null)
  assert.equal(host.textContent, 'React took ownership')
  assert.equal(key('Escape'), true)
  console.log(
    'Lightbox collision: React text replaces island DOM, but the live island still intercepts Escape.',
  )

  await act(() => root.render(view(5)))
  await act(() => hook('thumb').click())
  assert.equal(hook('counter').textContent, '1 / 2')
  await act(() => root.unmount())
  assert.equal(host.childNodes.length, 0)
  assert.equal(container.childNodes.length, 0)
  assert.equal(key('Escape'), false)
  window.close()
  console.log('Lightbox: unmount removes the host and its children and releases document keyboard handling.')
} finally {
  console.error = originalError
}
assert.equal(warnings.length, 1, warnings.join('\n'))
assert.match(warnings[0], /unique "key" prop.*Check the render method of `Icon`/s)
console.log('React emits one expected key warning from the raw SVG path map in Icon.')
