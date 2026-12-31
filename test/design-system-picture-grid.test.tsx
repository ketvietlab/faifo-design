import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createRoot, domHost, renderToStaticString } from '@faifoapp/ketjs-view'
import { DropZone, FileUpload, ImageDropZone, sortUploadFiles } from 'faifo-design'
import type {
  DropZonePictureItem,
  DropZonePictureLabels,
  DropZoneProps,
  DropZoneRejectedFile,
} from 'faifo-design'
import {
  droppedPictureIndex,
  movedPictureIds,
  pictureSelectionError,
  steppedPictureIndex,
} from '../packages/faifo-design/src/forms/upload/picture-grid-runtime.ts'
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
  assert.match(readOnly, /<span data-ui="field-label" class="fd-field-label" id="product-gallery-label">/)
  const grid = readOnly.match(/<div data-ui="picture-grid" class="fd-picture-grid"[^>]*>/)![0]
  assert.match(grid, /role="group"/)
  assert.match(grid, /aria-labelledby="product-gallery-label"/)
  assert.doesNotMatch(grid, /aria-label=/)

  const editable = renderToStaticString(<DropZone {...gallery} variant="picture-grid" items={items} />)
  assert.deepEqual(targets(editable), ['product-gallery'])
  for (const target of targets(editable)) assert.ok(ids(editable).has(target), `label points at #${target}`)
  assert.doesNotMatch(editable, /id="product-gallery-label"/)
  const editableGrid = editable.match(/<div data-ui="picture-grid" class="fd-picture-grid"[^>]*>/)![0]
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
  assert.match(
    html,
    /<dialog data-ui="picture-grid-preview" class="fd-picture-grid-preview" aria-labelledby="product-gallery-preview-title"/,
  )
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
  assert.match(defaultDrop, /data-ui="drop-zone" class="fd-drop-zone" data-preview="true"/)
  assert.match(defaultDrop, /data-ui="upload-preview" class="fd-upload-preview" src="\/old.png" alt="Front"/)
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

/** Mounts a picture grid whose picker and drop target the test drives, with a recorded validation line. */
const mountPictureGrid = (props: Partial<DropZoneProps>) => {
  const container = testDocument.createElement('div')
  const root = createRoot(domHost(testDocument as never), container as never)
  root.render(<DropZone {...gallery} variant="picture-grid" multiple {...props} />)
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
  return {
    grid,
    input: pickerValue,
    validation,
    bubbled,
    pick: (files: File[]) => {
      pickerValue.value = files.length ? 'selected' : ''
      input.files = files
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
      input.dispatchEvent(new Event('change', { bubbles: true }))
    },
    drop: (files: File[]) =>
      grid.fire('drop', {
        currentTarget: grid,
        dataTransfer: { types: ['Files'], files },
        preventDefault: () => {},
      }),
  }
}

const sized = (name: string, type: string, bytes: number) => new File([new Uint8Array(bytes)], name, { type })

test('sortUploadFiles keeps valid files in order and names why each other file is left out', () => {
  const front = { name: 'front.png', type: 'image/png', size: 10 }
  const notes = { name: 'notes.pdf', type: 'application/pdf', size: 10 }
  const huge = { name: 'huge.png', type: 'image/png', size: 500 }
  const back = { name: 'back.png', type: 'image/png', size: 10 }
  const side = { name: 'side.png', type: 'image/png', size: 10 }
  const rules = { accept: 'image/*', remaining: 2, maxFileSize: 100 }
  assert.deepEqual(sortUploadFiles([notes, front, huge, back, side], rules), {
    accepted: [front, back],
    rejected: [
      { file: notes, reason: 'type' },
      { file: huge, reason: 'size' },
      { file: side, reason: 'limit' },
    ],
  })
  assert.deepEqual(sortUploadFiles([front, back], { multiple: false }).accepted, [front])
  assert.deepEqual(sortUploadFiles([notes, huge], rules).accepted, [])
  assert.deepEqual(sortUploadFiles([notes]), { accepted: [notes], rejected: [] })
})

for (const route of ['pick', 'drop'] as const) {
  test(`a partial picture grid takes the valid files of a ${route} and reports the rest`, () => {
    const front = sized('front.png', 'image/png', 10)
    const back = sized('back.png', 'image/png', 10)
    const side = sized('side.png', 'image/png', 10)
    const notes = sized('notes.pdf', 'application/pdf', 10)
    const huge = sized('huge.png', 'image/png', 500)
    const items = [{ id: 'kept', name: 'kept.png' }]
    const accepted: File[][] = []
    const rejected: DropZoneRejectedFile[][] = []
    const grid = mountPictureGrid({
      items,
      maxItems: 3,
      maxFileSize: 100,
      partial: true,
      onFiles: (files) => accepted.push(files),
      onRejected: (files) => rejected.push(files),
    })
    const send = grid[route]

    // Mixed valid and wrong-type files.
    send([front, notes])
    // Mixed valid and too-large files.
    send([huge, back])
    // More than the two places left: the first two valid files fit.
    send([side, front, back])
    // Nothing valid.
    send([notes, huge])
    // Every file valid: the host hears an empty list and can clear its report.
    send([side])
    assert.deepEqual(accepted, [[front], [back], [side, front], [side]])
    assert.deepEqual(rejected, [
      [{ file: notes, reason: 'type' }],
      [{ file: huge, reason: 'size' }],
      [{ file: back, reason: 'limit' }],
      [
        { file: notes, reason: 'type' },
        { file: huge, reason: 'size' },
      ],
      [],
    ])
    // The host reports the files it was given, so the grid adds no message of its own.
    assert.equal(grid.validation.textContent, '')
    assert.deepEqual(grid.bubbled, [])
  })

  test(`a partial picture grid without onRejected says how many files of a ${route} it left out`, () => {
    const front = sized('front.png', 'image/png', 10)
    const notes = sized('notes.pdf', 'application/pdf', 10)
    const accepted: File[][] = []
    const grid = mountPictureGrid({ partial: true, onFiles: (files) => accepted.push(files) })
    grid[route]([notes, front, notes])
    assert.deepEqual(accepted, [[front]])
    assert.equal(grid.validation.textContent, '2 files were not added.')
    assert.equal(grid.input.getAttribute('aria-invalid'), 'true')
    grid[route]([front])
    assert.equal(grid.validation.textContent, '')
  })

  test(`a partial picture grid in native form mode keeps only the valid files of a ${route}`, () => {
    const front = sized('front.png', 'image/png', 10)
    const notes = sized('notes.pdf', 'application/pdf', 10)
    const rejected: DropZoneRejectedFile[][] = []
    const grid = mountPictureGrid({ partial: true, onRejected: (files) => rejected.push(files) })
    grid[route]([notes, front])
    assert.deepEqual(grid.input.files, [front])
    assert.deepEqual(grid.bubbled, [
      { type: 'input', files: [front] },
      { type: 'change', files: [front] },
    ])
    // The change after input and the events a drop forwards report the rejection once.
    assert.deepEqual(rejected, [[{ file: notes, reason: 'type' }]])
  })
}

test('a full partial picture grid still takes a drop so it can name each file it leaves out', () => {
  const front = sized('front.png', 'image/png', 10)
  const notes = sized('notes.pdf', 'application/pdf', 10)
  const rejected: DropZoneRejectedFile[][] = []
  const accepted: File[][] = []
  const items = [{ id: 'kept', name: 'kept.png' }]
  const full = mountPictureGrid({
    items,
    maxItems: 1,
    partial: true,
    onFiles: (files) => accepted.push(files),
    onRejected: (files) => rejected.push(files),
  })
  const dataTransfer = { types: ['Files'], dropEffect: 'none' }
  full.grid.fire('dragover', {
    currentTarget: full.grid,
    dataTransfer,
    preventDefault: () => {},
  })
  assert.equal(dataTransfer.dropEffect, 'copy')
  full.drop([front, notes])
  assert.deepEqual(accepted, [])
  assert.deepEqual(rejected, [
    [
      { file: front, reason: 'limit' },
      { file: notes, reason: 'type' },
    ],
  ])

  // Without partial a full grid keeps refusing the drop.
  const refusing = mountPictureGrid({ items, maxItems: 1 })
  const refused = { types: ['Files'], dropEffect: 'copy' }
  refusing.grid.fire('dragover', {
    currentTarget: refusing.grid,
    dataTransfer: refused,
    preventDefault: () => {},
  })
  assert.equal(refused.dropEffect, 'none')
})

/** Mounts a plain DropZone whose native input, which covers the frame, the test drives. */
const mountPlainDropZone = (props: Partial<DropZoneProps>) => {
  const container = testDocument.createElement('div')
  const root = createRoot(domHost(testDocument as never), container as never)
  root.render(<DropZone {...gallery} {...props} />)
  const validation = { textContent: '' }
  const bubbled: Array<{ type: string; files: File[] }> = []
  const picker = container.querySelectorAll('input')[0]
  let value = ''
  const input = Object.assign(picker, {
    files: [] as File[],
    disabled: false,
    hasAttribute: (name: string) => picker.getAttribute(name) !== null,
    closest: () => null,
    parentElement: { querySelector: () => validation },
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
  const zone = container
    .querySelectorAll('[data-ui]')
    .find((node) => node.getAttribute('data-ui') === 'drop-zone')!
  Object.assign(zone, { querySelector: () => input })
  return {
    html: container.innerHTML,
    zone,
    input: pickerValue,
    validation,
    bubbled,
    pick: (files: File[]) => {
      pickerValue.value = files.length ? 'selected' : ''
      input.files = files
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
      input.dispatchEvent(new Event('change', { bubbles: true }))
    },
    // A drop reaches the frame as a drop event: the browser never fills the input itself.
    drop: (files: File[]) => {
      let prevented = false
      zone.fire('drop', {
        currentTarget: zone,
        dataTransfer: { types: ['Files'], files },
        preventDefault: () => {
          prevented = true
        },
      })
      assert.equal(prevented, true)
    },
  }
}

for (const route of ['pick', 'drop'] as const) {
  test(`a partial plain DropZone takes the valid files of a ${route} and reports the rest`, () => {
    const front = sized('front.png', 'image/png', 10)
    const back = sized('back.png', 'image/png', 10)
    const side = sized('side.png', 'image/png', 10)
    const notes = sized('notes.pdf', 'application/pdf', 10)
    const huge = sized('huge.png', 'image/png', 500)
    const accepted: File[][] = []
    const rejected: DropZoneRejectedFile[][] = []
    const zone = mountPlainDropZone({
      accept: 'image/*',
      multiple: true,
      maxItems: 2,
      maxFileSize: 100,
      partial: true,
      onFiles: (files) => accepted.push(files),
      onRejected: (files) => rejected.push(files),
    })
    zone[route]([front, notes])
    zone[route]([huge, back])
    zone[route]([side, front, back])
    zone[route]([notes, huge])
    assert.deepEqual(accepted, [[front], [back], [side, front]])
    assert.deepEqual(rejected, [
      [{ file: notes, reason: 'type' }],
      [{ file: huge, reason: 'size' }],
      [{ file: back, reason: 'limit' }],
      [
        { file: notes, reason: 'type' },
        { file: huge, reason: 'size' },
      ],
    ])
    assert.deepEqual(zone.bubbled, [])

    // Native form mode keeps only the taken files and reports once.
    const nativeRejected: DropZoneRejectedFile[][] = []
    const native = mountPlainDropZone({
      accept: 'image/*',
      multiple: true,
      partial: true,
      onRejected: (files) => nativeRejected.push(files),
    })
    native[route]([notes, front])
    assert.deepEqual(native.input.files, [front])
    assert.deepEqual(native.bubbled, [
      { type: 'input', files: [front] },
      { type: 'change', files: [front] },
    ])
    assert.deepEqual(nativeRejected, [[{ file: notes, reason: 'type' }]])

    // Without onRejected the zone announces how many files it left out.
    const quiet = mountPlainDropZone({ accept: 'image/*', multiple: true, partial: true })
    quiet[route]([notes, front, notes])
    assert.equal(quiet.validation.textContent, '2 files were not added.')
    assert.equal(quiet.input.getAttribute('aria-invalid'), 'true')
  })
}

for (const route of ['pick', 'drop'] as const) {
  test(`a partial plain DropZone without multiple keeps the first valid file of a ${route}`, () => {
    const front = sized('front.png', 'image/png', 10)
    const back = sized('back.png', 'image/png', 10)
    const notes = sized('notes.pdf', 'application/pdf', 10)
    const huge = sized('huge.png', 'image/png', 500)
    const accepted: File[][] = []
    const rejected: DropZoneRejectedFile[][] = []
    const zone = mountPlainDropZone({
      accept: 'image/*',
      maxFileSize: 100,
      partial: true,
      onFiles: (files) => accepted.push(files),
      onRejected: (files) => rejected.push(files),
    })
    zone[route]([notes, front, huge, back])
    assert.deepEqual(accepted, [[front]])
    assert.deepEqual(rejected, [
      [
        { file: notes, reason: 'type' },
        { file: huge, reason: 'size' },
        { file: back, reason: 'limit' },
      ],
    ])

    // Native form mode: the input holds only the kept file.
    const native = mountPlainDropZone({ accept: 'image/*', partial: true, onRejected: () => {} })
    native[route]([front, back])
    assert.deepEqual(native.input.files, [front])
    assert.deepEqual(native.bubbled, [
      { type: 'input', files: [front] },
      { type: 'change', files: [front] },
    ])
  })

  for (const variant of ['plain', 'picture-grid'] as const) {
    test(`an undefined label falls back to its default for a ${route} on a ${variant} DropZone`, () => {
      const front = sized('front.png', 'image/png', 10)
      const notes = sized('notes.pdf', 'application/pdf', 10)
      const props = {
        accept: 'image/*',
        multiple: true,
        partial: true,
        labels: { skipped: undefined, tooLarge: undefined },
      }
      const upload = variant === 'plain' ? mountPlainDropZone(props) : mountPictureGrid(props)
      upload[route]([notes, front])
      assert.equal(upload.validation.textContent, '1 files were not added.')
      // The rejected file never stays in the native input.
      assert.deepEqual(upload.input.files, [front])
    })
  }
}

test('a partial plain DropZone takes the drag over its frame; without partial it leaves the drag alone', () => {
  const zone = mountPlainDropZone({ partial: true })
  const dataTransfer = { types: ['Files'], dropEffect: 'none' }
  let prevented = false
  zone.zone.fire('dragover', {
    currentTarget: zone.zone,
    dataTransfer,
    preventDefault: () => {
      prevented = true
    },
  })
  assert.equal(prevented, true)
  assert.equal(dataTransfer.dropEffect, 'copy')

  const plain = mountPlainDropZone({})
  let plainPrevented = false
  const plainTransfer = { types: ['Files'], files: [sized('notes.pdf', 'application/pdf', 1)] }
  for (const type of ['dragover', 'drop'])
    plain.zone.fire(type, {
      currentTarget: plain.zone,
      dataTransfer: plainTransfer,
      preventDefault: () => {
        plainPrevented = true
      },
    })
  assert.equal(plainPrevented, false)
  assert.deepEqual(plain.bubbled, [])
})

test('a picture grid without multiple keeps the first valid file of a drop', () => {
  const front = sized('front.png', 'image/png', 10)
  const back = sized('back.png', 'image/png', 10)
  const notes = sized('notes.pdf', 'application/pdf', 10)
  const accepted: File[][] = []
  const rejected: DropZoneRejectedFile[][] = []
  const grid = mountPictureGrid({
    multiple: false,
    partial: true,
    onFiles: (files) => accepted.push(files),
    onRejected: (files) => rejected.push(files),
  })
  grid.drop([notes, front, back])
  assert.deepEqual(accepted, [[front]])
  assert.deepEqual(rejected, [
    [
      { file: notes, reason: 'type' },
      { file: back, reason: 'limit' },
    ],
  ])
})

test('a partial plain DropZone keeps accept on its input and names its message line', () => {
  const zone = mountPlainDropZone({ accept: 'image/png', partial: true })
  assert.match(zone.html, /accept="image\/png"/)
  assert.match(zone.html, /aria-describedby="product-gallery-selection-error"/)
  assert.match(
    zone.html,
    /data-ui="upload-validation" class="fd-upload-validation" id="product-gallery-selection-error" role="alert"/,
  )
})

test('a plain DropZone without partial leaves every file to the application', () => {
  const front = sized('front.png', 'image/png', 10)
  const notes = sized('notes.pdf', 'application/pdf', 10)
  const rejected: DropZoneRejectedFile[][] = []
  const zone = mountPlainDropZone({
    accept: 'image/*',
    multiple: true,
    maxItems: 1,
    maxFileSize: 1,
    onRejected: (files) => rejected.push(files),
  })
  zone.pick([front, notes])
  assert.deepEqual(zone.input.files, [front, notes])
  assert.deepEqual(zone.bubbled, [
    { type: 'input', files: [front, notes] },
    { type: 'change', files: [front, notes] },
  ])
  assert.deepEqual(rejected, [])
  assert.doesNotMatch(zone.html, /upload-validation/)
})

test('label sets written before tooLarge and skipped still type-check and fall back to defaults', () => {
  const labels: DropZonePictureLabels = {
    add: 'Add',
    full: 'Full',
    limit: 'Too many',
    invalidType: 'Wrong type',
    preview: 'Preview {name}',
    move: 'Move {name}',
    moved: '{name} moved',
    replace: 'Replace {name}',
    remove: 'Remove {name}',
    retry: 'Retry {name}',
    uploading: 'Uploading {name}',
    pending: 'Uploading',
    done: 'Done',
    failed: 'Failed',
    close: 'Close',
  }
  const grid = mountPictureGrid({ labels, maxFileSize: 1 })
  grid.pick([sized('front.png', 'image/png', 10)])
  assert.equal(grid.validation.textContent, 'Choose smaller images.')
})

test('a partial picture grid still hands accept to the system file picker', () => {
  const html = renderToStaticString(
    <DropZone {...gallery} variant="picture-grid" accept="image/png,.jpg" partial maxFileSize={100} />,
  )
  assert.match(html, /<input[^>]*type="file"[^>]*accept="image\/png,\.jpg"/)
})

test('without partial a picture grid still refuses the whole batch and calls no onRejected', () => {
  const front = sized('front.png', 'image/png', 10)
  const notes = sized('notes.pdf', 'application/pdf', 10)
  const huge = sized('huge.png', 'image/png', 500)
  const accepted: File[][] = []
  const rejected: DropZoneRejectedFile[][] = []
  const grid = mountPictureGrid({
    maxItems: 2,
    maxFileSize: 100,
    onFiles: (files) => accepted.push(files),
    onRejected: (files) => rejected.push(files),
  })
  grid.pick([front, notes])
  assert.match(grid.validation.textContent, /supported image format/)
  grid.drop([front, huge])
  assert.equal(grid.validation.textContent, 'Choose smaller images.')
  grid.pick([front, front, front])
  assert.match(grid.validation.textContent, /within the limit/)
  assert.deepEqual(accepted, [])
  assert.deepEqual(rejected, [])
  grid.drop([front])
  assert.deepEqual(accepted, [[front]])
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

// ── Reordering ──────────────────────────────────────────────────────────────────────────────────

const three: DropZonePictureItem[] = [
  { id: 'a', name: 'Front', thumbnailSrc: '/front.png' },
  { id: 'b', name: 'Back', thumbnailSrc: '/back.png' },
  { id: 'c', name: 'Side', thumbnailSrc: '/side.png' },
]

test('a picture is never dragged out of the grid as a file', () => {
  const html = renderToStaticString(<DropZone {...gallery} variant="picture-grid" items={three} />)
  assert.equal([...html.matchAll(/<img src="\/[a-z]+\.png"[^>]*draggable="false"/g)].length, 3)

  const container = testDocument.createElement('div')
  createRoot(domHost(testDocument as never), container as never).render(
    <DropZone {...gallery} variant="picture-grid" items={three} />,
  )
  const grid = container
    .querySelectorAll('[data-ui]')
    .find((node) => node.getAttribute('data-ui') === 'picture-grid')!
  let prevented = false
  grid.fire('dragstart', {
    currentTarget: grid,
    preventDefault: () => {
      prevented = true
    },
  })
  assert.equal(prevented, true)
})

test('a Move handle sits beside Preview once the host can reorder two pictures', () => {
  const handle = (html: string) => html.match(/data-picture-action="move"><button[^>]+>/g) ?? []
  const html = renderToStaticString(
    <DropZone {...gallery} variant="picture-grid" items={three} onReorder={() => {}} onRemove={() => {}} />,
  )
  assert.deepEqual(
    [...html.matchAll(/data-picture-action="([a-z]+)"/g)].map((match) => match[1]).slice(0, 3),
    ['preview', 'move', 'remove'],
  )
  assert.equal(handle(html).length, 3)
  assert.match(handle(html)[0]!, /aria-label="Move Front"/)
  assert.doesNotMatch(handle(html)[0]!, /\sdisabled\b/)
  assert.match(
    html,
    /<span data-ui="visually-hidden" class="fd-visually-hidden" role="status" data-picture-announcement/,
  )

  const one = renderToStaticString(
    <DropZone {...gallery} variant="picture-grid" items={three.slice(0, 1)} onReorder={() => {}} />,
  )
  assert.equal(handle(one).length, 0)
  const without = renderToStaticString(<DropZone {...gallery} variant="picture-grid" items={three} />)
  assert.equal(handle(without).length, 0)
  assert.doesNotMatch(without, /data-picture-announcement/)

  const locked = renderToStaticString(
    <DropZone
      {...gallery}
      variant="picture-grid"
      items={[three[0], { ...three[1], status: 'uploading', disabledActions: ['move'] }]}
      onReorder={() => {}}
      labels={{ move: 'Đổi vị trí {name}' }}
    />,
  )
  assert.doesNotMatch(handle(locked)[0]!, /\sdisabled\b/)
  assert.match(handle(locked)[0]!, /aria-label="Đổi vị trí Front"/)
  assert.match(handle(locked)[1]!, /\sdisabled\b/)
  const disabled = renderToStaticString(
    <DropZone {...gallery} variant="picture-grid" items={three} onReorder={() => {}} disabled />,
  )
  for (const button of handle(disabled)) assert.match(button, /\sdisabled\b/)
})

test('the new order puts the moved picture where it was dropped or stepped', () => {
  const ids = ['a', 'b', 'c', 'd']
  assert.deepEqual(movedPictureIds(ids, 'a', 2), ['b', 'c', 'a', 'd'])
  assert.deepEqual(movedPictureIds(ids, 'd', 0), ['d', 'a', 'b', 'c'])
  assert.deepEqual(movedPictureIds(ids, 'b', 9), ['a', 'c', 'd', 'b'])
  assert.equal(movedPictureIds(ids, 'b', 1), null)
  assert.equal(movedPictureIds(ids, 'a', -1), null)
  assert.equal(movedPictureIds(ids, 'x', 0), null)

  // Dropped before or after a picture, on either side of where it came from.
  assert.equal(droppedPictureIndex(ids, 'a', 'c', true), 1)
  assert.equal(droppedPictureIndex(ids, 'a', 'c', false), 2)
  assert.equal(droppedPictureIndex(ids, 'd', 'b', true), 1)
  assert.equal(droppedPictureIndex(ids, 'd', 'a', true), 0)
  assert.deepEqual(movedPictureIds(ids, 'a', droppedPictureIndex(ids, 'a', 'd', false)), ['b', 'c', 'd', 'a'])

  assert.equal(steppedPictureIndex('ArrowLeft', 2, 4, false), 1)
  assert.equal(steppedPictureIndex('ArrowRight', 2, 4, false), 3)
  assert.equal(steppedPictureIndex('ArrowUp', 2, 4, true), 1)
  assert.equal(steppedPictureIndex('ArrowDown', 2, 4, true), 3)
  assert.equal(steppedPictureIndex('ArrowLeft', 2, 4, true), 3)
  assert.equal(steppedPictureIndex('ArrowRight', 2, 4, true), 1)
  assert.equal(steppedPictureIndex('Home', 2, 4, false), 0)
  assert.equal(steppedPictureIndex('End', 0, 4, false), 3)
  assert.equal(steppedPictureIndex('Enter', 0, 4, false), null)
})

/**
 * A mounted grid whose elements answer the selectors the grid asks of them (the test DOM matches
 * only tag names and bare attributes), with focus and a frame the test runs by hand.
 */
const mountReorderable = (onReorder: (ids: string[], item: DropZonePictureItem) => void | Promise<void>) => {
  const container = testDocument.createElement('div')
  const root = createRoot(domHost(testDocument as never), container as never)
  const frames: Array<() => void> = []
  const body = testDocument.createElement('body')
  type Node = ReturnType<typeof testDocument.createElement>
  const ownerDocument = {
    activeElement: body as Node | null,
    body,
    elementFromPoint: (_x: number, _y: number): Node | null => null,
    defaultView: {
      requestAnimationFrame: (callback: () => void) => frames.push(callback),
      getComputedStyle: () => ({ direction: 'ltr' }),
    },
  }
  const matches = (node: Node, selector: string): boolean => {
    const child = /^(.+) > (.+)$/.exec(selector)
    if (child)
      return matches(node, child[2]) && Boolean(node.parentNode && matches(node.parentNode, child[1]))
    const attribute = /^\[([a-z-]+)(?:="([^"]*)")?\]$/.exec(selector)
    if (attribute) {
      const value = node.getAttribute(attribute[1])
      return attribute[2] === undefined ? value !== null : value === attribute[2]
    }
    return node.nodeName.toLowerCase() === selector
  }
  const walk = (node: Node, visit: (node: Node) => void) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 1) visit(child)
      walk(child, visit)
    }
  }
  const all = (node: Node, selector: string) => {
    const found: Node[] = []
    walk(node, (each) => {
      if (matches(each, selector)) found.push(each)
    })
    return found
  }
  const patch = () =>
    walk(container, (node) =>
      Object.assign(node, {
        ownerDocument,
        get isConnected() {
          let at: Node | null = node
          while (at && at !== container) at = at.parentNode
          return at === container
        },
        get parentElement() {
          return node.parentNode
        },
        get disabled() {
          return node.getAttribute('disabled') !== null
        },
        matches: (selector: string) => matches(node, selector),
        closest: (selector: string) => {
          let at: Node | null = node
          while (at && at !== container) {
            if (matches(at, selector)) return at
            at = at.parentNode
          }
          return null
        },
        querySelector: (selector: string) => all(node, selector)[0] ?? null,
        querySelectorAll: (selector: string) => all(node, selector),
        focus: () => {
          ownerDocument.activeElement = node
        },
        getBoundingClientRect: () => ({ left: 0, width: 100 }),
        setPointerCapture: () => {},
        hasPointerCapture: () => false,
        releasePointerCapture: () => {},
      }),
    )
  const render = (items: DropZonePictureItem[]) => {
    root.render(<DropZone {...gallery} variant="picture-grid" items={items} onReorder={onReorder} />)
    patch()
  }
  render(three)
  const grid = all(container, '[data-ui="picture-grid"]')[0]
  const card = (id: string) => all(grid, `[data-picture-id="${id}"]`)[0]
  const handle = (id: string) => all(card(id), '[data-picture-action="move"] > button')[0]
  const announcement = () =>
    (all(grid, '[data-picture-announcement]')[0] as unknown as { textContent: string }).textContent
  const settle = async () => {
    await Promise.resolve()
    await Promise.resolve()
    for (const frame of frames.splice(0)) frame()
  }
  return { ownerDocument, grid, card, handle, announcement, render, settle }
}

test('a Move handle moves its picture with the arrow, Home and End keys and keeps focus', async () => {
  const calls: Array<{ ids: string[]; id: string }> = []
  let view: ReturnType<typeof mountReorderable>
  view = mountReorderable(async (ids, item) => {
    calls.push({ ids, id: item.id })
    view.render(ids.map((id) => three.find((each) => each.id === id)!))
    // Moving the card takes focus away from its handle in a browser.
    view.ownerDocument.activeElement = view.ownerDocument.body
  })
  const key = (id: string, name: string) => {
    let prevented = false
    view.grid.fire('keydown', {
      key: name,
      target: view.handle(id),
      currentTarget: view.grid,
      preventDefault: () => {
        prevented = true
      },
    })
    return prevented
  }

  // The first picture has nowhere further back to go.
  key('a', 'ArrowLeft')
  assert.equal(key('a', 'Enter'), false)
  assert.deepEqual(calls, [])

  assert.equal(key('a', 'ArrowRight'), true)
  assert.deepEqual(calls, [{ ids: ['b', 'a', 'c'], id: 'a' }])
  await view.settle()
  assert.equal(view.ownerDocument.activeElement, view.handle('a'))
  assert.equal(view.announcement(), 'Front moved to position 2 of 3')

  key('c', 'Home')
  assert.deepEqual(calls[1], { ids: ['c', 'b', 'a'], id: 'c' })
  await view.settle()
  key('c', 'End')
  assert.deepEqual(calls[2], { ids: ['b', 'a', 'c'], id: 'c' })

  // Clicking the handle moves nothing.
  view.grid.fire('click', { target: view.handle('b'), currentTarget: view.grid })
  assert.equal(calls.length, 3)

  // Nor does a handle the host disabled for one picture.
  view.render([three[0], three[1], { ...three[2], disabledActions: ['move'] }])
  key('c', 'Home')
  assert.equal(calls.length, 3)
})

test('dragging a Move handle drops the picture before or after the one under the pointer', async () => {
  const calls: string[][] = []
  const view = mountReorderable((ids) => {
    calls.push(ids)
  })
  const drag = (id: string, moves: Array<{ over: string | null; x: number }>, end: string) => {
    const handle = view.handle(id)
    view.grid.fire('pointerdown', {
      button: 0,
      pointerId: 7,
      target: handle,
      currentTarget: view.grid,
      preventDefault: () => {},
    })
    assert.equal(view.card(id).getAttribute('data-moving'), 'true')
    assert.equal(view.grid.getAttribute('data-reordering'), 'true')
    assert.equal(view.ownerDocument.activeElement, handle)
    for (const move of moves) {
      view.ownerDocument.elementFromPoint = () =>
        move.over === null ? view.grid : all(view.card(move.over), 'img')[0]
      handle.fire('pointermove', { pointerId: 7, clientX: move.x, clientY: 10 })
    }
    const marked = ['a', 'b', 'c'].map((each) => view.card(each).getAttribute('data-drop'))
    if (end === 'escape') handle.fire('keydown', { key: 'Escape', preventDefault() {}, stopPropagation() {} })
    else handle.fire(end, { pointerId: 7 })
    assert.equal(view.card(id).getAttribute('data-moving'), null)
    assert.equal(view.grid.getAttribute('data-reordering'), null)
    for (const each of ['a', 'b', 'c']) assert.equal(view.card(each).getAttribute('data-drop'), null)
    return marked
  }
  const all = (node: ReturnType<typeof testDocument.createElement>, selector: string) =>
    (
      node as unknown as { querySelectorAll: (s: string) => ReturnType<typeof testDocument.createElement>[] }
    ).querySelectorAll(selector)

  // Over the trailing half of Side, through the gap between cards: dropped after Side.
  assert.deepEqual(
    drag(
      'a',
      [
        { over: 'c', x: 80 },
        { over: null, x: 80 },
      ],
      'pointerup',
    ),
    [null, null, 'after'],
  )
  assert.deepEqual(calls, [['b', 'c', 'a']])
  // Leading half of Back: dropped before it, which is where Side already is not.
  drag('c', [{ over: 'b', x: 20 }], 'pointerup')
  assert.deepEqual(calls[1], ['a', 'c', 'b'])
  // Back over itself, a cancelled pointer and Escape move nothing.
  drag('b', [{ over: 'b', x: 20 }], 'pointerup')
  drag('a', [{ over: 'c', x: 80 }], 'pointercancel')
  drag('a', [{ over: 'c', x: 80 }], 'escape')
  assert.equal(calls.length, 2)
})

test('design system: the cover picture layout is opt-in and lays the pictures out', async () => {
  const items = [{ id: 'a', name: 'A.jpg', status: 'done' as const }]
  const plain = await renderToStaticString(<DropZone {...gallery} variant="picture-grid" items={items} />)
  const cover = await renderToStaticString(
    <DropZone {...gallery} variant="picture-grid" pictureLayout="cover" items={items} />,
  )
  assert.doesNotMatch(plain, /data-layout/u)
  assert.match(cover, /data-ui="picture-grid" class="fd-picture-grid" data-layout="cover"/u)

  const css = readFileSync('packages/faifo-design/src/forms/upload/styles.css', 'utf8').replace(/\s+/gu, ' ')
  const scope = String.raw`\.fd-picture-grid\[data-layout="cover"\]`
  assert.match(
    css,
    new RegExp(`${scope} \\.fd-picture-grid-items \\{ grid-template-columns: repeat\\(3,`, 'u'),
  )
  assert.match(
    css,
    new RegExp(
      `${scope} :is\\(\\.fd-picture-grid-item:first-child, \\.fd-picture-grid-add:only-child\\) \\{ grid-column: 1 / -1;`,
      'u',
    ),
  )
  assert.match(css, new RegExp(`${scope} \\.fd-picture-grid-thumbnail \\{ aspect-ratio: 1; \\}`, 'u'))
  // The compact add tile is its own option: it lowers the height and touches nothing else.
  const compact = await renderToStaticString(
    <DropZone {...gallery} variant="picture-grid" addTile="compact" />,
  )
  assert.match(compact, /class="fd-picture-grid" data-add-tile="compact"/u)
  assert.doesNotMatch(compact, /data-layout/u)
  assert.doesNotMatch(cover, /data-add-tile/u)
  assert.match(
    css,
    /@media \(max-width: 47\.9375rem\) \{ :where\(\[data-faifo-design\]\) \.fd-picture-grid\[data-add-tile="compact"\] \.fd-picture-grid-add \{ min-block-size: var\(--faifo-control-height-lg\); \} \}/u,
  )
})
