import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { createRoot, domHost, effect } from '@faifoapp/ketjs-view'
import { createLightbox, type LightboxItem } from 'faifo-design'
import { JSDOM } from 'jsdom'
import { lightboxDemoConfig } from '../packages/faifo-design/src/interactions/lightbox/demo.ts'

const [front, back, detail] = lightboxDemoConfig.items

function lightbox(t: TestContext) {
  const { window } = new JSDOM('<button id="opener">Gallery</button><main></main>')
  const document = window.document
  for (const [name, value] of Object.entries({ document, HTMLElement: window.HTMLElement })) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, value })
    t.after(() => {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else Reflect.deleteProperty(globalThis, name)
    })
  }
  const host = document.querySelector('main') as HTMLElement
  const opener = document.querySelector('button') as HTMLButtonElement
  const lifetime = new window.AbortController()
  const events: (number | null)[] = []
  const viewer = createLightbox(lightboxDemoConfig.labels, 'gallery', (at) => events.push(at))
  const root = createRoot(domHost(document as never), host as never)
  const stop = effect(() => root.render(<div>{viewer.layer()}</div>))
  viewer.attach(lifetime.signal)
  t.after(() => {
    lifetime.abort()
    stop()
    root.dispose()
    window.close()
  })

  const get = <T extends HTMLElement = HTMLElement>(selector: string): T => {
    const node = host.querySelector<T>(selector)
    assert.ok(node, selector)
    return node
  }
  const image = () => get<HTMLImageElement>('[data-ui="lightbox-image"]')
  const tool = (name: string) => get<HTMLButtonElement>(`[data-tool="${name}"]`)
  const press = (key: string) =>
    document.dispatchEvent(new window.KeyboardEvent('keydown', { key, cancelable: true }))
  const pointer = (type: string, clientX: number, clientY: number) =>
    get('[data-ui="lightbox-stage"]').dispatchEvent(
      new window.PointerEvent(type, { pointerId: 1, clientX, clientY, bubbles: true }),
    )
  const drag = () => {
    pointer('pointerdown', 100, 100)
    pointer('pointermove', 125, 115)
    pointer('pointerup', 125, 115)
  }
  const open = async (items: readonly LightboxItem[], index: number) => {
    opener.focus()
    viewer.open(items, index, opener)
    await Promise.resolve()
    assert.equal(document.activeElement, tool('close'))
  }
  return { viewer, document, host, opener, events, image, tool, press, pointer, drag, open, get }
}

test('removing a background image keeps the active image, zoom, pan, focus and overlay', async (t) => {
  const { viewer, document, opener, events, image, tool, press, drag, open, get } = lightbox(t)
  await open([front, back, detail], 1)
  const dialog = get('[role="dialog"]')
  const zoomIn = tool('zoom-in')
  zoomIn.focus()
  zoomIn.click()
  drag()
  assert.equal(image().style.transform, 'translate(25px, 15px) scale(1.5)')

  viewer.update([{ ...back, caption: 'New caption' }, detail])
  await Promise.resolve()

  assert.equal(image().src, back.src)
  assert.deepEqual(
    [image().style.transform, (document.activeElement as HTMLElement).dataset.tool],
    ['translate(25px, 15px) scale(1.5)', 'zoom-in'],
  )
  assert.equal(document.activeElement, zoomIn)
  assert.equal(get('[role="dialog"]'), dialog)
  assert.equal(get('[data-ui="lightbox-counter"]').textContent, '1 / 2')
  assert.equal(get('[data-ui="lightbox-caption"]').textContent, 'New caption')
  assert.deepEqual(events, [1, 0])

  assert.equal(press('ArrowRight'), false)
  assert.equal(image().src, detail.src)
  assert.equal(image().style.transform, 'translate(0px, 0px) scale(1)')
  assert.equal(press('Escape'), false)
  assert.equal(document.activeElement, opener)
  assert.deepEqual(events, [1, 0, 1, null])
})

test('removing the current image chooses the next survivor in the old order and resets the view', async (t) => {
  const { viewer, document, opener, events, image, tool, press, drag, open, get } = lightbox(t)
  const side = { src: '/side.jpg', alt: 'Jacket, side' }
  await open([front, back, detail, side], 2)
  const dialog = get('[role="dialog"]')
  tool('zoom-in').click()
  drag()
  const nav = get('[data-direction="next"]')
  nav.focus()

  viewer.update([side, back])
  assert.equal(image().src, '/side.jpg')
  assert.equal(image().style.transform, 'translate(0px, 0px) scale(1)')
  assert.equal(get('[role="dialog"]'), dialog)
  assert.equal(document.activeElement, nav)
  assert.deepEqual(events, [2, 0])

  nav.click()
  assert.equal(image().src, back.src)
  viewer.update([back])
  assert.equal(document.activeElement, tool('close'))
  assert.equal(get('[data-ui="lightbox-counter"]').textContent, '')
  press('Escape')
  assert.equal(document.activeElement, opener)
  assert.deepEqual(events, [2, 0, 1, 0, null])
})

test('falling back to a previous image or a new set notifies only changed selections', async (t) => {
  const { viewer, document, events, image, tool, open } = lightbox(t)
  await open([front, back, detail], 2)
  tool('zoom-in').click()
  tool('zoom-out').focus()

  viewer.update([back, front])
  assert.equal(image().src, back.src)
  assert.equal(document.activeElement, tool('close'))
  viewer.update([{ ...back, alt: 'Updated alt' }, front])
  assert.equal(image().alt, 'Updated alt')
  assert.deepEqual(events, [2, 0])

  viewer.update([detail])
  assert.equal(image().src, detail.src)
  assert.deepEqual(events, [2, 0, 0])
})

test('removing the current image mid-drag does not turn the release into a swipe or backdrop click', async (t) => {
  const { viewer, document, opener, events, image, tool, pointer, open, get } = lightbox(t)
  await open([front, back, detail], 1)
  const dialog = get('[role="dialog"]')
  const stage = get('[data-ui="lightbox-stage"]')
  tool('zoom-in').click()
  pointer('pointerdown', 100, 100)
  pointer('pointermove', 125, 115)
  assert.equal(image().style.transform, 'translate(25px, 15px) scale(1.5)')

  viewer.update([detail, front])
  assert.equal(image().src, detail.src)
  assert.equal(image().style.transform, 'translate(0px, 0px) scale(1)')
  pointer('pointermove', 200, 115)
  pointer('pointerup', 200, 115)
  // A captured pointer's generated click can target the stage itself.
  stage.click()
  assert.equal(viewer.isOpen(), true)
  assert.equal(get('[role="dialog"]'), dialog)
  assert.equal(image().src, detail.src)
  assert.deepEqual(events, [1, 0])

  // A separate click on the empty stage must still close normally.
  pointer('pointerdown', 200, 115)
  pointer('pointerup', 200, 115)
  stage.click()
  assert.equal(viewer.isOpen(), false)
  assert.equal(document.activeElement, opener)
  assert.deepEqual(events, [1, 0, null])
})

test('an empty update closes once and restores the opener without reopening', async (t) => {
  const { viewer, document, host, opener, events, open, tool } = lightbox(t)
  viewer.update([front, back])
  assert.equal(viewer.isOpen(), false)
  assert.deepEqual(events, [])

  await open([front], 0)
  viewer.update([])
  assert.equal(viewer.isOpen(), false)
  assert.equal(host.querySelector('[role="dialog"]'), null)
  assert.equal(document.activeElement, opener)
  viewer.update([back])
  assert.deepEqual(events, [0, null])

  await open([back], 0)
  tool('close').click()
  assert.equal(document.activeElement, opener)
  assert.deepEqual(events, [0, null, 0, null])
})
