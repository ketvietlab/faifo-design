import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { FaifoTable } from 'faifo-design'
import { mountFaifoTable } from 'faifo-design/html'
import { attachBusyTables } from '../packages/faifo-design/src/runtime/busy-table.js'
import { openPage } from './helpers/browser.ts'

const labels = {
  selectAll: 'Select all',
  selectRow: 'Select row',
  sortedAscending: 'Ascending',
  sortedDescending: 'Descending',
  previousPage: 'Previous',
  nextPage: 'Next',
  loading: 'Loading results',
  loadError: 'Could not load',
  retry: 'Retry',
  empty: 'Empty',
  emptyHint: '',
}
const table = (busy?: boolean) =>
  renderToString(
    <FaifoTable
      rows={[{ id: 'r1', name: 'One' }]}
      id={(row) => row.id}
      columns={
        [
          { key: 'name', label: 'Name', cell: (row: { name: string }) => row.name, sortHref: '?sort=name' },
        ] as never
      }
      rowHref={(row) => `/orders/${row.id}`}
      selection={{ formId: 'bulk' } as never}
      busy={busy}
      labels={labels}
    />,
  )

const press = (node: Element, type: 'click' | 'keydown' | 'auxclick', key = '') => {
  const init = { bubbles: true, cancelable: true }
  const event = type === 'keydown' ? new KeyboardEvent(type, { ...init, key }) : new MouseEvent(type, init)
  node.dispatchEvent(event)
  return event
}

test('rows of a busy table take no click and no Enter or Space; the rest of it stays usable', () => {
  const page = openPage(table(true))
  const heard: string[] = []
  // The application listens first, and still hears nothing.
  for (const type of ['click', 'auxclick', 'keydown'])
    page.document.addEventListener(type, (event) => heard.push(event.type), true)
  const detach = attachBusyTables(page.document)
  try {
    const row = page.document.querySelector('tbody tr')!
    const link = row.querySelector('a')!
    const box = row.querySelector<HTMLInputElement>('input')!
    for (const node of [link, row.querySelector('td:last-child')!, box]) {
      assert.equal(press(node, 'click').defaultPrevented, true)
      assert.equal(press(node, 'auxclick').defaultPrevented, true)
      assert.equal(press(node, 'keydown', 'Enter').defaultPrevented, true)
      assert.equal(press(node, 'keydown', ' ').defaultPrevented, true)
    }
    assert.equal(box.checked, false)
    assert.equal(press(page.document.querySelector('thead input')!, 'click').defaultPrevented, true)
    assert.deepEqual(heard, [])
    assert.equal(press(link, 'keydown', 'Tab').defaultPrevented, false, 'the reader can leave the row')
    assert.equal(press(page.document.querySelector('thead a')!, 'keydown', 'Enter').defaultPrevented, false)
    assert.deepEqual(heard, ['keydown', 'keydown'])

    page.document.body.innerHTML = table(false)
    assert.equal(
      press(page.document.querySelector('tbody a')!, 'keydown', 'Enter').defaultPrevented,
      false,
      'the new rows answer at once',
    )
  } finally {
    detach()
    page.restore()
  }
})

test('a busy table says so to assistive technology, and its row controls read as unavailable', () => {
  const read = (html: string) => {
    const page = openPage(html)
    try {
      const status = page.document.querySelector('[role="status"]')
      return {
        status: status?.textContent ?? null,
        disabled: page.document.querySelectorAll('tbody [aria-disabled="true"]').length,
        busy: page.document.querySelector('[aria-busy="true"]') !== null,
        focusable: page.document.querySelectorAll('tbody a[href]').length,
      }
    } finally {
      page.restore()
    }
  }
  assert.deepEqual(read(table(true)), { status: 'Loading results', disabled: 2, busy: true, focusable: 1 })
  // The region is there before the wait begins, so the change of its text is what gets read out.
  assert.deepEqual(read(table(false)), { status: '', disabled: 0, busy: false, focusable: 1 })
  assert.deepEqual(read(table()), { status: null, disabled: 0, busy: false, focusable: 1 })
})

test('a table whose rows are being replaced guards them without the page runtime', () => {
  const page = openPage('<div id="host"></div>')
  try {
    const host = page.document.getElementById('host')!
    const handle = mountFaifoTable(host, {
      id: 'orders',
      config: {
        idField: 'id',
        columns: [{ key: 'name', label: 'Name', format: { kind: 'text' } }],
        rows: [{ id: 'r1', name: 'One' }],
        selection: { formId: 'bulk' },
        labels,
      } as never,
    })
    const box = host.querySelector<HTMLInputElement>('tbody input')!
    host.querySelector('[data-ui="faifo-table"]')!.setAttribute('aria-busy', 'true')
    assert.equal(press(box, 'click').defaultPrevented, true)
    handle.destroy()
  } finally {
    page.restore()
  }
})
