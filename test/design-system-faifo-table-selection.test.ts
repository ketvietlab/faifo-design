import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { createRoot, domHost, effect, renderToStaticString, signal } from '@ketvietlab/ketjs-view'
import { FaifoTable } from 'faifo-design'
import { JSDOM } from 'jsdom'
import { faifoTableDemoConfig } from '../packages/faifo-design/src/interactions/faifo-table/demo.ts'

const reservations = [{ id: 'A' }, { id: 'B' }]
const table = (rows: typeof reservations, ids: string[], onChange: (next: string[]) => void) =>
  FaifoTable({
    rows,
    id: (row) => row.id,
    selection: { formId: 'bulk' },
    selectionState: { ids, onChange },
    columns: [{ key: 'id', label: 'Reservation', cell: (row) => row.id }],
    labels: faifoTableDemoConfig.labels,
  })

const rowBox = (host: ParentNode, id: string) => {
  const box = host.querySelector<HTMLInputElement>(`[data-row="${id}"] [data-ui="ft-row-select"]`)
  assert.ok(box)
  return box
}

const headerBox = (host: ParentNode) => {
  const box = host.querySelector<HTMLInputElement>('[data-ui="ft-select-all"]')
  assert.ok(box)
  return box
}

test('FaifoTable clears clicked checkboxes when selection changes on retained rows', async () => {
  const { window } = new JSDOM('<main></main>')
  const globals = { document: window.document, Element: window.Element }
  const previous = Object.getOwnPropertyDescriptors(globalThis)
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, { configurable: true, value })
  }
  const host = window.document.querySelector('main')!
  const rows = signal(reservations)
  const ids = signal(['B'])
  const root = createRoot(domHost(window.document as never), host as never)
  const stop = effect(() => root.render(table(rows(), ids(), (next) => ids.set(next))))

  try {
    await setImmediate()
    const first = rowBox(host, 'A')
    const all = headerBox(host)
    const initialMixed = all.indeterminate

    first.click()
    await setImmediate()
    assert.deepEqual(ids(), ['B', 'A'])
    assert.equal(first.checked, true)

    ids.set([])
    await setImmediate()
    assert.strictEqual(rowBox(host, 'A'), first)
    assert.equal(first.checked, false, 'external clear must uncheck the clicked row in place')
    assert.equal(rowBox(host, 'B').checked, false)
    assert.equal(all.checked, false)
    assert.equal(all.indeterminate, false)
    assert.equal(initialMixed, true, 'initial partial selection sets the live mixed state')

    all.click()
    await setImmediate()
    assert.deepEqual(ids(), ['A', 'B'])
    assert.equal(all.checked, true)

    ids.set(['A'])
    await setImmediate()
    assert.strictEqual(headerBox(host), all)
    assert.equal(all.checked, false)
    assert.equal(all.indeterminate, true)

    rows.set([reservations[0]])
    await setImmediate()
    assert.strictEqual(rowBox(host, 'A'), first)
    assert.equal(first.checked, true)
    assert.equal(all.checked, true)
    assert.equal(all.indeterminate, false)

    rows.set(reservations)
    await setImmediate()
    assert.equal(all.checked, false)
    assert.equal(all.indeterminate, true)
    assert.equal(rowBox(host, 'B').checked, false)
  } finally {
    stop()
    root.dispose()
    window.close()
    for (const name of Object.keys(globals)) {
      const descriptor = previous[name]
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else Reflect.deleteProperty(globalThis, name)
    }
  }
})

test('FaifoTable renders checked attributes for the selection in SSR', () => {
  for (const ids of [[], ['A'], ['A', 'B']]) {
    const { window } = new JSDOM(renderToStaticString(table(reservations, ids, () => undefined)))
    try {
      const { document } = window
      assert.equal(rowBox(document, 'A').hasAttribute('checked'), ids.includes('A'))
      assert.equal(rowBox(document, 'B').hasAttribute('checked'), ids.includes('B'))
      assert.equal(headerBox(document).hasAttribute('checked'), ids.length === 2)
      assert.equal(headerBox(document).getAttribute('aria-checked'), ids.length === 1 ? 'mixed' : null)
    } finally {
      window.close()
    }
  }
})
