import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createFaifoGrid, type FaifoGridColumn } from 'faifo-design'
import { faifoGridSearchDemoConfig } from '../packages/faifo-design/src/interactions/faifo-grid/demo.ts'
import { faifoGridOptions } from '../packages/faifo-design/src/interactions/faifo-grid/index.tsx'
import { openPage } from './helpers/browser.ts'

type Line = { id: string; product: string }
type Search = NonNullable<FaifoGridColumn<Line>['search']>

// jsdom lays nothing out: the window is 1024 by 768, and the cell and the popup are given their boxes.
const editCell = async (
  search: Search,
  cellTop: number,
  run: (popup: HTMLElement, at: { top: number; height: number }) => unknown,
) => {
  const page = openPage('<div id="host"></div>')
  try {
    const at = { top: cellTop, height: 60 }
    page.window.HTMLElement.prototype.scrollIntoView = () => {}
    page.window.HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const popup = this.getAttribute('data-ui') === 'fg-popup'
      const limit = Number.parseFloat(this.style.maxHeight)
      const height = popup ? Math.min(at.height, Number.isNaN(limit) ? at.height : limit) : 30
      const top = popup ? 0 : at.top
      return { top, bottom: top + height, left: 100, right: 300, width: 200, height } as DOMRect
    }
    const grid = createFaifoGrid<Line>(page.document.getElementById('host')!, {
      label: 'Lines',
      rowId: (row) => row.id,
      columns: [{ key: 'product', label: 'Product', type: 'combobox', editable: true, search }],
      rows: [{ id: 'l1', product: '' }],
    })
    grid.focusCell('l1', 'product')
    page.document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true }),
    )
    try {
      await run(page.document.querySelector<HTMLElement>('[data-ui="fg-popup"]')!, at)
    } finally {
      grid.destroy()
    }
  } finally {
    page.restore()
  }
}
const pending: Search = () => new Promise(() => {})
const settled = () => new Promise((resolve) => setTimeout(resolve, 10))
const box = (popup: HTMLElement) => [popup.style.left, popup.style.top, popup.style.width]

test('FaifoGrid places the choices beside the cell while a search is running', async () => {
  await editCell(pending, 100, (popup) => {
    assert.match(popup.textContent!, /Searching/u)
    assert.deepEqual(box(popup), ['100px', '132px', '240px'])
  })
})

test('FaifoGrid places the choices beside the cell when the search fails', async () => {
  await editCell(
    () => Promise.reject(new Error('down')),
    700,
    async (popup, at) => {
      at.height = 40
      await settled()
      assert.deepEqual(box(popup), ['100px', '658px', '240px'], 'above a cell at the bottom edge')
    },
  )
})

test('FaifoGrid places the choices for results and for none', async () => {
  for (const found of [[{ value: 'a', label: 'Apple' }], []])
    await editCell(
      async () => found,
      700,
      async (popup, at) => {
        at.height = 200
        await settled()
        assert.equal(popup.style.top, '498px')
      },
    )
})

test('FaifoGrid keeps the choices with the cell through a page scroll', async () => {
  await editCell(pending, 100, (popup, at) => {
    at.top = 400
    document.dispatchEvent(new Event('scroll'))
    assert.equal(popup.style.top, '432px')
    at.top = 300
    popup.dispatchEvent(new Event('scroll'))
    assert.equal(popup.style.top, '432px', 'scrolling the choices moves nothing')
  })
})

test('FaifoGrid shortens the choices instead of covering the cell', async () => {
  await editCell(pending, 360, (popup, at) => {
    at.height = 600
    window.dispatchEvent(new Event('resize'))
    assert.equal(popup.style.maxHeight, '368px', '768 - 390 - 10')
    assert.equal(popup.style.top, '392px')
    at.height = 100
    window.dispatchEvent(new Event('resize'))
    assert.equal(popup.style.maxHeight, '', 'the limit is lifted once there is room')
  })
})

test('the FaifoGrid search specimen shows a running search and then its failure', async () => {
  const page = openPage('<div id="host"></div>')
  const fetched = globalThis.fetch
  try {
    page.window.HTMLElement.prototype.scrollIntoView = () => {}
    let answer = () => {}
    globalThis.fetch = () =>
      new Promise<Response>((resolve) => {
        answer = () => resolve(new Response('Not found', { status: 404 }))
      })
    const grid = createFaifoGrid(
      page.document.getElementById('host')!,
      faifoGridOptions(faifoGridSearchDemoConfig),
    )
    grid.focusCell('f1', 'product')
    page.document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true }),
    )
    const status = () => page.document.querySelector('[data-ui="fg-options-status"]')!.textContent
    await settled()
    assert.equal(status(), 'Searching…')
    answer()
    await settled()
    assert.equal(status(), 'Could not load choices')
    grid.destroy()
  } finally {
    globalThis.fetch = fetched
    page.restore()
  }
})
