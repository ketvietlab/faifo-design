import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRoot, domHost, renderToStaticString } from '@ketvietlab/ketjs-view'
import { DropZone, FileUpload, ImageDropZone } from 'faifo-design'
import type { DropZonePictureItem } from 'faifo-design'
import { pictureSelectionError } from '../packages/faifo-design/src/forms/upload/picture-grid-runtime.ts'
import { document as testDocument } from './helpers/dom.ts'

const gallery = { id: 'product-gallery', label: 'Product gallery', name: 'pictures' }

test('picture grid SSR associates one native picker and all field messages', () => {
  const html = renderToStaticString(
    <DropZone
      {...gallery}
      variant="picture-grid"
      multiple
      required
      help="Choose a photo"
      error="Attach at least one photo"
      status="Draft"
      labels={{ add: 'Thêm ảnh' }}
    />,
  )
  const picker = html.match(/<input[^>]+>/g)
  assert.equal(picker?.length, 1)
  assert.match(picker![0], /id="product-gallery" type="file" name="pictures" accept="image\/\*"/)
  assert.match(picker![0], /\bmultiple\b/)
  assert.match(picker![0], /\brequired\b/)
  assert.match(picker![0], /aria-label="Thêm ảnh · Product gallery"/)
  assert.match(picker![0], /aria-invalid="true"/)
  assert.match(
    picker![0],
    /aria-describedby="product-gallery-help product-gallery-error product-gallery-selection-error product-gallery-status"/,
  )
  assert.match(html, /<label[^>]+for="product-gallery"/)
  assert.match(html, /id="product-gallery-selection-error" role="alert"/)
  assert.doesNotMatch(html, /data-picture-id=/)
})

test('an upload control names the form it submits with only when asked', () => {
  const grid = renderToStaticString(
    <DropZone {...gallery} variant="picture-grid" form="product-image-add" />,
  ).match(/<input[^>]+>/g)
  assert.match(grid![0], /\bform="product-image-add"/)
  const zone = renderToStaticString(<DropZone {...gallery} form="product-image-add" />).match(/<input[^>]+>/g)
  assert.match(zone![0], /\bform="product-image-add"/)
  const linkedUpload = renderToStaticString(<FileUpload {...gallery} form="product-image-add" />).match(
    /<input[^>]+>/g,
  )
  assert.match(linkedUpload![0], /\bform="product-image-add"/)
  const upload = renderToStaticString(<FileUpload {...gallery} />).match(/<input[^>]+>/g)
  assert.doesNotMatch(upload![0], /\bform=/)
})

test('a read-only picture grid drops the add tile but keeps preview and the host actions', () => {
  const items = [{ id: 'p1', name: 'front.jpg', thumbnailSrc: '/front.jpg' }]
  const html = renderToStaticString(
    <DropZone {...gallery} variant="picture-grid" items={items} readOnly onRemove={() => {}} />,
  )
  assert.doesNotMatch(html, /type="file"/)
  assert.doesNotMatch(html, /data-ui="picture-grid-add"/)
  assert.match(html, /data-picture-action="preview"><button(?![^>]*disabled)/)
  assert.match(html, /data-picture-action="remove"><button(?![^>]*disabled)/)
  assert.match(html, /data-ui="picture-grid-preview"/)
  const locked = renderToStaticString(
    <DropZone {...gallery} variant="picture-grid" items={items} disabled onRemove={() => {}} />,
  )
  assert.match(locked, /data-picture-action="preview"><button[^>]*disabled/)
})

test('a read-only picture grid names the grid with its label instead of pointing at a missing picker', () => {
  const items = [{ id: 'p1', name: 'front.jpg', thumbnailSrc: '/front.jpg' }]
  const ids = (html: string) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]))
  const targets = (html: string) => [...html.matchAll(/<label[^>]*\sfor="([^"]+)"/g)].map((match) => match[1])

  const readOnly = renderToStaticString(
    <DropZone {...gallery} variant="picture-grid" items={items} readOnly />,
  )
  assert.deepEqual(targets(readOnly), [])
  assert.match(readOnly, /<span data-ui="field-label" id="product-gallery-label">/)
  const grid = readOnly.match(/<div data-ui="picture-grid"[^>]*>/)![0]
  assert.match(grid, /role="group"/)
  assert.match(grid, /aria-labelledby="product-gallery-label"/)
  assert.doesNotMatch(grid, /aria-label=/)

  const editable = renderToStaticString(<DropZone {...gallery} variant="picture-grid" items={items} />)
  assert.deepEqual(targets(editable), ['product-gallery'])
  for (const target of targets(editable)) assert.ok(ids(editable).has(target), `label points at #${target}`)
  assert.doesNotMatch(editable, /id="product-gallery-label"/)
  const editableGrid = editable.match(/<div data-ui="picture-grid"[^>]*>/)![0]
  assert.match(editableGrid, /aria-label="Product gallery"/)
  assert.doesNotMatch(editableGrid, /aria-labelledby=/)
})

test('picture grid renders stable items, actions, progress modes and item error on the server', () => {
  const noop = () => {}
  const html = renderToStaticString(
    <DropZone
      {...gallery}
      variant="picture-grid"
      maxItems={4}
      required
      onRemove={noop}
      onReplace={noop}
      onRetry={noop}
      labels={{ remove: 'Xoá {name}' }}
      items={[
        {
          id: 'kept',
          name: 'Front',
          thumbnailSrc: '/front-thumb.png',
          previewSrc: '/front.png',
          status: 'done',
        },
        {
          id: 'new',
          name: 'Side',
          thumbnailSrc: 'blob:https://example.org/new',
          status: 'uploading',
          progress: 42,
          disabledActions: ['replace'],
        },
        { id: 'queued', name: 'Back', status: 'uploading' },
        { id: 'failed', name: 'Detail', status: 'error', error: 'Connection interrupted' },
      ]}
    />,
  )
  assert.deepEqual(
    [...html.matchAll(/data-picture-id="([^"]+)"/g)].map((match) => match[1]),
    ['kept', 'new', 'queued', 'failed'],
  )
  assert.match(html, /src="\/front-thumb.png" alt=""/)
  assert.match(html, /src="blob:https:\/\/example.org\/new"/)
  assert.match(html, /role="progressbar" aria-label="Uploading Side"[^>]+aria-valuenow="42"/)
  assert.match(html, /role="progressbar" aria-label="Uploading Back">/)
  assert.match(html, /role="status" aria-atomic="true"[^>]*>.*Uploaded/)
  assert.match(html, /data-picture-id="failed" data-status="error".*Connection interrupted/)
  assert.match(html, /data-picture-action="replace"><button[^>]*disabled[^>]*aria-label="Replace Side"/)
  assert.match(html, /data-picture-action="preview"><button[^>]*aria-label="Preview Front"/)
  assert.match(html, /data-picture-action="remove"><button[^>]*aria-label="Xoá Front"/)
  assert.equal([...html.matchAll(/data-picture-action="retry"/g)].length, 1)
  assert.match(html, /<dialog data-ui="picture-grid-preview" aria-labelledby="product-gallery-preview-title"/)
  assert.match(html, /aria-disabled="true"/)
  assert.doesNotMatch(html.match(/<input[^>]+>/)![0], /\srequired(?:=|\s|>)/)
})

test('picture grid disables the native picker and all configured actions', () => {
  const html = renderToStaticString(
    <DropZone
      {...gallery}
      variant="picture-grid"
      disabled
      items={[{ id: 'saved', name: 'Front', thumbnailSrc: '/front.png', status: 'error' }]}
      onReplace={() => {}}
      onRemove={() => {}}
      onRetry={() => {}}
    />,
  )
  for (const name of ['preview', 'replace', 'remove', 'retry']) {
    const action = html.match(new RegExp(`data-picture-action="${name}"><button[^>]+>`))?.[0]
    assert.match(action ?? '', /\sdisabled\b/)
  }
  assert.match(html, /<input[^>]*type="file"[^>]*\sdisabled\b/)
})

test('legacy uploads keep their existing layouts and native names', () => {
  const defaultDrop = renderToStaticString(
    <DropZone {...gallery} preview={{ src: '/old.png', alt: 'Front' }} />,
  )
  const file = renderToStaticString(<FileUpload {...gallery} />)
  const image = renderToStaticString(
    <ImageDropZone label="Image" picker={<input type="file" name="image" />} />,
  )
  assert.match(defaultDrop, /data-ui="drop-zone" data-preview="true"/)
  assert.match(defaultDrop, /data-ui="upload-preview" src="\/old.png" alt="Front"/)
  assert.match(file, /data-ui="file-upload".*type="file" name="pictures"/)
  assert.match(image, /data-ui="image-drop-zone".*type="file" name="image"/)
  for (const html of [defaultDrop, file, image]) assert.doesNotMatch(html, /data-ui="picture-grid"/)
})

test('picker and drop share atomic file-type and capacity validation', () => {
  const jpeg = { name: 'FRONT.JPG', type: 'image/jpeg' }
  const unknownMime = { name: 'side.PNG', type: '' }
  const pdf = { name: 'notes.pdf', type: 'application/pdf' }
  const accept = 'IMAGE/*, .png'
  assert.equal(pictureSelectionError([jpeg, unknownMime], accept, 2, true), null)
  assert.equal(pictureSelectionError([jpeg, unknownMime], accept, 1, true), 'limit')
  assert.equal(pictureSelectionError([jpeg, unknownMime], accept, 3, false), 'limit')
  assert.equal(pictureSelectionError([jpeg], accept, 0, true), 'limit')
  assert.equal(pictureSelectionError([jpeg, pdf], accept, 3, true), 'type')
  assert.equal(pictureSelectionError([jpeg], 'image/png', 3, true), 'type')
  assert.equal(pictureSelectionError([pdf], '', 3, true), null)
})

test('mounted picture grids route valid picker and drop events and preserve native form mode', () => {
  const image = new File([], 'front.png', { type: 'image/png' })
  const pdf = new File([], 'notes.pdf', { type: 'application/pdf' })

  const mount = (onFiles?: (files: File[]) => void) => {
    const container = testDocument.createElement('div')
    const root = createRoot(domHost(testDocument as never), container as never)
    root.render(<DropZone {...gallery} variant="picture-grid" multiple maxItems={1} onFiles={onFiles} />)
    const grid = container
      .querySelectorAll('[data-ui]')
      .find((node) => node.getAttribute('data-ui') === 'picture-grid')!
    const validation = { textContent: '' }
    const bubbled: Array<{ type: string; files: File[] }> = []
    const picker = container.querySelectorAll('input')[0]
    let value = ''
    const input = Object.assign(picker, {
      files: [] as File[],
      disabled: false,
      hasAttribute: (name: string) => picker.getAttribute(name) !== null,
      closest: () => ({ querySelector: () => validation }),
      dispatchEvent: (event: Event) => {
        let stopped = false
        input.fire(event.type, {
          currentTarget: input,
          stopPropagation: () => {
            stopped = true
          },
        })
        if (!stopped && event.bubbles) bubbled.push({ type: event.type, files: [...input.files] })
      },
    })
    const pickerValue = Object.defineProperty(input, 'value', {
      get: () => value,
      set: (nextValue: string) => {
        value = nextValue
        if (!value) input.files = []
      },
    }) as typeof input & { value: string }
    Object.assign(grid, { querySelector: () => input })
    const pick = (files: File[]) => {
      pickerValue.value = files.length ? 'selected' : ''
      input.files = files
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
      input.dispatchEvent(new Event('change', { bubbles: true }))
    }
    const drop = (files: File[]) =>
      grid.fire('drop', {
        currentTarget: grid,
        dataTransfer: { types: ['Files'], files },
        preventDefault: () => {},
      })
    return { input: pickerValue, validation, bubbled, pick, drop }
  }

  const accepted: File[][] = []
  const controlled = mount((files) => accepted.push(files))
  controlled.pick([pdf])
  assert.equal(controlled.input.value, '')
  assert.equal(controlled.input.getAttribute('aria-invalid'), 'true')
  assert.match(controlled.validation.textContent, /supported image format/)
  controlled.drop([image, image])
  assert.match(controlled.validation.textContent, /within the limit/)
  assert.deepEqual(accepted, [])
  controlled.pick([image])
  assert.equal(controlled.input.value, '')
  assert.equal(controlled.input.getAttribute('aria-invalid'), null)
  assert.equal(controlled.validation.textContent, '')
  controlled.drop([image])
  assert.deepEqual(accepted, [[image], [image]])
  assert.deepEqual(controlled.bubbled, [])

  const native = mount()
  native.pick([pdf])
  assert.match(native.validation.textContent, /supported image format/)
  assert.deepEqual(native.input.files, [])
  native.pick([image, image])
  assert.match(native.validation.textContent, /within the limit/)
  assert.deepEqual(native.input.files, [])
  assert.deepEqual(native.bubbled, [])

  native.pick([image])
  assert.equal(native.input.value, 'selected')
  assert.equal(native.validation.textContent, '')
  native.drop([pdf])
  assert.deepEqual(native.input.files, [image])
  native.drop([image])
  assert.deepEqual(native.input.files, [image])
  native.pick([])
  assert.deepEqual(native.bubbled, [
    { type: 'input', files: [image] },
    { type: 'change', files: [image] },
    { type: 'input', files: [image] },
    { type: 'change', files: [image] },
    { type: 'input', files: [] },
    { type: 'change', files: [] },
  ])
})

for (const outcome of ['uploading', 'removed'] as const) {
  test(`retry preserves keyboard focus when its card is ${outcome}`, async () => {
    const container = testDocument.createElement('div')
    const root = createRoot(domHost(testDocument as never), container as never)
    const failed: DropZonePictureItem = { id: 'failed', name: 'Detail', status: 'error' }

    const renderGrid = (items: DropZonePictureItem[]) =>
      root.render(<DropZone {...gallery} variant="picture-grid" items={items} onRetry={retryUpload} />)
    const retryUpload = (item: DropZonePictureItem) => {
      assert.equal(item, failed)
      assert.equal(ownerDocument.activeElement, card)
      if (outcome === 'removed') {
        renderGrid([])
        ownerDocument.activeElement = ownerDocument.body
      } else renderGrid([{ ...item, status: 'uploading', progress: 0 }])
    }
    renderGrid([failed])

    const grid = container
      .querySelectorAll('[data-ui]')
      .find((node) => node.getAttribute('data-ui') === 'picture-grid')!
    const card = grid.querySelectorAll('[data-picture-id]')[0]
    const retry = card.querySelectorAll('button')[0]
    const picker = grid.querySelectorAll('input')[0]
    let frame: (() => void) | undefined
    const ownerDocument = {
      activeElement: retry,
      body: testDocument.createElement('body'),
      defaultView: {
        requestAnimationFrame: (callback: () => void) => {
          frame = callback
        },
      },
    }
    Object.assign(grid, { isConnected: true, querySelector: () => picker })
    Object.assign(picker, {
      focus: () => {
        ownerDocument.activeElement = picker
      },
    })
    Object.defineProperty(card, 'isConnected', { get: () => card.parentNode !== null })
    Object.assign(card, {
      closest: () => grid,
      contains: (element: unknown) => element === retry || element === card,
      focus: () => {
        if (card.getAttribute('tabindex') === '-1') ownerDocument.activeElement = card
      },
    })
    Object.assign(retry, {
      ownerDocument,
      parentElement: retry.parentNode,
      closest: (selector: string) => {
        if (selector === 'button') return retry
        if (selector === '[data-picture-id]') return card
        return grid
      },
      matches: () => false,
    })

    grid.fire('click', { currentTarget: grid, target: retry })
    await Promise.resolve()
    frame?.()

    if (outcome === 'removed') {
      assert.equal(grid.querySelectorAll('[data-picture-id]').length, 0)
      assert.equal(ownerDocument.activeElement, picker)
    } else {
      assert.equal(grid.querySelectorAll('[data-picture-id]')[0], card)
      assert.equal(card.getAttribute('data-status'), 'uploading')
      assert.equal(card.querySelectorAll('button').length, 0)
      assert.equal(ownerDocument.activeElement, card)
    }
  })
}
