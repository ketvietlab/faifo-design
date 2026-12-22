import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate as settle } from 'node:timers/promises'
import { domHost, mount, renderToString, signal } from '@faifoapp/ketjs-view'
import { createFaifoTableView, FaifoTable } from 'faifo-design'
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

test('the wait is announced from outside the busy region, when it starts and until it ends', () => {
  const page = openPage('<div id="host"></div>')
  const busy = signal(false)
  const host = page.document.getElementById('host')!
  const shown = mount(domHost(page.document), host as never, () => (
    <FaifoTable
      rows={[{ id: 'r1', name: 'One' }]}
      id={(row) => row.id}
      columns={[{ key: 'name', label: 'Name', cell: (row: { name: string }) => row.name }] as never}
      busy={busy()}
      labels={labels}
    />
  ))
  try {
    const status = () => host.querySelector('[role="status"]')!
    const first = status()
    assert.equal(first.textContent, '')
    for (const wait of [true, false, true]) {
      busy.set(wait)
      assert.equal(status(), first, 'the region stays the same element')
      assert.equal(first.textContent, wait ? 'Loading results' : '')
      assert.equal(first.closest('[aria-busy]'), null)
      assert.equal(
        host.querySelector('[data-ui="faifo-table"]')!.getAttribute('aria-busy'),
        wait ? 'true' : null,
      )
    }
  } finally {
    shown.dispose()
    page.restore()
  }
})

type Answer = { input: Record<string, unknown>; ok(value: unknown): Promise<void>; fail(): Promise<void> }
const managed = (config: object, run: (host: HTMLElement, asked: Answer[]) => Promise<void>) => async () => {
  const page = openPage('<div id="host"></div>')
  const asked: Answer[] = []
  const held = globalThis.fetch
  globalThis.fetch = ((_url: string, init: RequestInit) =>
    new Promise((resolve) => {
      const answer = async (status: number, body: unknown) => {
        resolve(new Response(JSON.stringify(body), { status }))
        await settle()
        await settle()
      }
      asked.push({
        input: JSON.parse(String(init.body)),
        ok: (value) => answer(200, { ok: true, value }),
        fail: () => answer(500, { ok: false }),
      })
    })) as typeof fetch
  const host = page.document.getElementById('host')!
  const view = createFaifoTableView({
    id: 'orders',
    config: {
      idField: 'id',
      columns: [{ key: 'name', label: 'Name', sortable: true, format: { kind: 'text', field: 'name' } }],
      rows: [{ id: 'r0', name: 'Old' }],
      selection: { formId: 'bulk' },
      labels,
      manager: { listFunction: 'orders.list', pageSize: 1 },
      ...config,
    },
  } as never)
  const shown = mount(domHost(page.document), host as never, view.view)
  try {
    await run(host, asked)
  } finally {
    globalThis.fetch = held
    shown.dispose()
    page.restore()
  }
}
const isBusy = (host: HTMLElement) =>
  host.querySelector('[data-ui="faifo-table"]')!.getAttribute('aria-busy') === 'true'
const names = (host: HTMLElement) =>
  [...host.querySelectorAll('[data-ui="ft-row"]')].map((row) => row.textContent?.trim())

test(
  'only the answer to the latest sort replaces the rows and ends the wait',
  managed({}, async (host, asked) => {
    const sort = () => host.querySelector<HTMLElement>('thead button')!.click()
    sort()
    sort()
    assert.deepEqual(
      asked.map((call) => call.input.sortDirection),
      ['asc', 'desc'],
    )
    await asked[0]!.ok([{ id: 'r1', name: 'Ascending' }])
    assert.deepEqual(names(host), ['Old'])
    assert.equal(isBusy(host), true, 'the second answer is still awaited')
    await asked[1]!.ok([{ id: 'r2', name: 'Descending' }])
    assert.deepEqual(names(host), ['Descending'])
    assert.equal(isBusy(host), false)

    // The answers arrive in the other order, and the older one fails.
    sort()
    sort()
    await asked[3]!.ok([{ id: 'r3', name: 'Latest' }])
    assert.equal(isBusy(host), false)
    await asked[2]!.fail()
    assert.deepEqual(names(host), ['Latest'])
    assert.equal(host.textContent!.includes(labels.loadError), false)
  }),
)

test(
  'a group reopened while it is read shows its latest answer, and the table waits for every group',
  managed(
    {
      rows: [],
      groupBy: ['kind'],
      groups: [
        { id: 'a', label: 'A', count: 1 },
        { id: 'b', label: 'B', count: 1 },
      ],
    },
    async (host, asked) => {
      const waits = () => host.querySelector('[data-ui="faifo-table"]')!.getAttribute('data-busy') === 'true'
      const toggle = (at: number) =>
        host.querySelectorAll<HTMLElement>('[data-ui="ft-group-toggle"]')[at]!.click()
      toggle(0)
      toggle(0)
      toggle(0)
      toggle(1)
      assert.deepEqual(
        asked.map((call) => call.input.groupPath),
        [['a'], ['a'], ['b']],
      )
      await asked[1]!.ok([{ id: 'a2', name: 'Newer' }])
      assert.equal(waits(), true, 'group B is still being read')
      await asked[0]!.ok([{ id: 'a1', name: 'Older' }])
      assert.deepEqual(names(host), ['Newer'])
      await asked[2]!.ok([{ id: 'b0', name: 'B0' }])
      assert.deepEqual(names(host), ['Newer', 'B0'])
      assert.equal(waits(), false)
    },
  ),
)
