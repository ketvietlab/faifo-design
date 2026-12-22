import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { createRoot, domHost, effect, signal } from '@faifoapp/ketjs-view'
import { FaifoTable } from 'faifo-design'
import * as html from 'faifo-design/html'
import { parseHTML } from 'linkedom'
import { htmlExclusions } from '../packages/faifo-design/src/html-exclusions.ts'
import { faifoTableDemoConfig } from '../packages/faifo-design/src/interactions/faifo-table/demo.ts'
import { lightboxDemoConfig } from '../packages/faifo-design/src/interactions/lightbox/demo.ts'
import { relationSelectDemoConfig } from '../packages/faifo-design/src/interactions/relation-select/demo.ts'
import { searchFilterDemoConfig } from '../packages/faifo-design/src/interactions/search-filter/demo.ts'

const { manager: _tableManager, ...tableConfig } = faifoTableDemoConfig
const { manager: _relationManager, ...relationConfig } = relationSelectDemoConfig
const { manager: _searchManager, ...searchConfig } = searchFilterDemoConfig
const gridConfig = {
  name: 'lines',
  label: 'Order lines',
  columns: [{ key: 'name', label: 'Name', kind: 'text' as const }],
  rows: [{ id: '1', name: 'Tea' }],
}

function trackListeners(target: EventTarget) {
  const active = new Set<EventListenerOrEventListenerObject>()
  const add = target.addEventListener.bind(target)
  const remove = target.removeEventListener.bind(target)
  target.addEventListener = (type, listener, options) => {
    if (listener) {
      assert.equal(typeof options, 'object', type)
      const signal = (options as AddEventListenerOptions).signal
      assert.ok(signal, type)
      active.add(listener)
      signal.addEventListener('abort', () => target.removeEventListener(type, listener, options), {
        once: true,
      })
    }
    add(type, listener, options)
  }
  target.removeEventListener = (type, listener, options) => {
    if (listener) active.delete(listener)
    remove(type, listener, options)
  }
  return active
}

function browser() {
  const { document, window } = parseHTML('<html><body></body></html>')
  const browserWindow = new EventTarget()
  const documentListeners = trackListeners(document)
  const windowListeners = trackListeners(browserWindow)
  const globals = {
    document,
    window: browserWindow,
    Element: window.Element,
    Node: window.Node,
    HTMLElement: window.HTMLElement,
    HTMLSelectElement: window.HTMLSelectElement,
    HTMLInputElement: window.HTMLInputElement,
    HTMLFormElement: window.HTMLFormElement,
    Event: window.Event,
    CustomEvent: window.CustomEvent,
    requestAnimationFrame: (callback: FrameRequestCallback) => setTimeout(() => callback(performance.now())),
    cancelAnimationFrame: clearTimeout,
  }
  const descriptors = Object.getOwnPropertyDescriptors(globalThis)
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, { value, configurable: true })
  }

  return {
    document,
    window,
    get listeners() {
      return documentListeners.size + windowListeners.size
    },
    host() {
      const element = document.createElement('div')
      element.dataset.owner = 'app'
      document.body.append(element)
      return element
    },
    restore() {
      for (const name of Object.keys(globals)) {
        const descriptor = descriptors[name]
        if (descriptor) Object.defineProperty(globalThis, name, descriptor)
        else Reflect.deleteProperty(globalThis, name)
      }
    },
  }
}

const mounts = {
  mountFaifoGrid: (host: HTMLElement, id: string) => html.mountFaifoGrid(host, { id, config: gridConfig }),
  mountFaifoTable: (host: HTMLElement, id: string) => html.mountFaifoTable(host, { id, config: tableConfig }),
  mountLightbox: (host: HTMLElement, id: string) =>
    html.mountLightbox(host, { id, config: lightboxDemoConfig }),
  mountRelationSelect: (host: HTMLElement, id: string) =>
    html.mountRelationSelect(host, { id, config: relationConfig }),
  mountSearchFilter: (host: HTMLElement, id: string) =>
    html.mountSearchFilter(host, { id, config: searchConfig, onApply() {} }),
}

test('an HTML grid mounts in a page composed with children', () => {
  const dom = browser()
  try {
    const page = dom.host()
    const gridHost = html.htmlFragment('<div id="dashboard-grid"></div>')
    const stack = html.Stack({ children: gridHost })
    page.innerHTML = html.Page({ title: 'Daily overview', children: html.htmlFragment(stack) })
    const host = page.querySelector<HTMLElement>('[data-ui="page-body"] [data-ui="stack"] > #dashboard-grid')
    assert.ok(host)
    const island = mounts.mountFaifoGrid(host, 'dashboard-grid')
    try {
      assert.ok(host.querySelector('[data-ui="faifo-grid-island"]'))
      assert.equal(page.querySelector('#dashboard-grid'), host)
    } finally {
      island.destroy()
    }
  } finally {
    dom.restore()
  }
})

test('HTML island exports match the documented support and exclusions', () => {
  const docs = readFileSync(new URL('../packages/docs/content/develop/vanilla.md', import.meta.url), 'utf8')
  const policy = JSON.parse(
    readFileSync(
      new URL('../packages/faifo-design/src/catalogue/inventory-policy.json', import.meta.url),
      'utf8',
    ),
  )
  const names = Object.keys(mounts)
  assert.deepEqual(
    Object.keys(html)
      .filter((name) => name.startsWith('mount'))
      .sort(),
    names,
  )
  assert.deepEqual([...docs.matchAll(/^\| `(mount\w+)` \|/gm)].map((match) => match[1]).sort(), names)
  assert.deepEqual(policy.entryPoints['./html'].islandMounts, names)
  for (const name of [
    'createLightboxView',
    'createRelationSelectView',
    'createSearchFilterView',
    'createFaifoTableView',
    'createFaifoGrid',
    'createTimelineBoardView',
    'lightbox',
    'relationSelect',
    'searchFilter',
    'faifoTable',
    'faifoGrid',
  ]) {
    assert.ok(Object.hasOwn(htmlExclusions, name), name)
    assert.ok(!Object.hasOwn(html, name), name)
  }
})

for (const [name, mount] of Object.entries(mounts)) {
  test(`${name} cleans up overlapping instances and repeated mounts`, () => {
    const dom = browser()
    try {
      const first = dom.host()
      const second = dom.host()
      for (let cycle = 0; cycle < 2; cycle++) {
        const handleA = mount(first, 'first')
        const count = dom.listeners
        assert.ok(count > 0, `${name} should exercise global listener cleanup`)
        const handleB = mount(second, 'second')
        assert.equal(dom.listeners, count * 2)
        assert.throws(() => mount(first, 'duplicate'), /empty host/)
        assert.ok(first.hasChildNodes())
        assert.ok(second.hasChildNodes())
        handleA.destroy()
        handleA.destroy()
        assert.equal(dom.listeners, count)
        assert.equal(first.hasChildNodes(), false)
        assert.equal(first.dataset.owner, 'app')
        assert.ok(second.hasChildNodes())
        handleB.destroy()
        assert.equal(dom.listeners, 0)
        assert.equal(second.hasChildNodes(), false)
      }
    } finally {
      dom.restore()
    }
  })
}

test('Lightbox update keeps active image for stable config and replaces it for a new config', async () => {
  const dom = browser()
  try {
    const host = dom.host()
    const events: (number | null)[] = []
    const props = { id: 'gallery', config: lightboxDemoConfig }
    const handle = html.mountLightbox(host, { ...props, onChange: (index) => events.push(index) })
    const click = (hook: string) => {
      const button = host.querySelector(`[data-ui="${hook}"]`)
      assert.ok(button, hook)
      button.dispatchEvent(new dom.window.Event('click', { bubbles: true }))
    }
    click('lightbox-thumb')
    await setImmediate()
    const overlay = host.querySelector('[role="dialog"]')
    assert.ok(overlay)
    assert.deepEqual([...events], [0])
    handle.update({ ...props, onChange: (index) => events.push(index === null ? null : index + 10) })
    assert.equal(host.querySelector('[role="dialog"]'), overlay)
    const next = host.querySelector('[data-direction="next"]')
    assert.ok(next)
    next.dispatchEvent(new dom.window.Event('click', { bubbles: true }))
    assert.deepEqual([...events], [0, 11])
    handle.update({
      ...props,
      config: { ...props.config, items: [] },
      onChange: (index) => events.push(index),
    })
    assert.deepEqual(events, [0, 11, null])
    assert.equal(host.querySelector('[role="dialog"]'), null)
    assert.ok(host.querySelector('[data-ui="lightbox-empty"]'))
    handle.destroy()
    handle.update(props)
    assert.equal(dom.listeners, 0)
    assert.equal(host.hasChildNodes(), false)
  } finally {
    dom.restore()
  }
})

test('SearchFilter forwards edits and aborts its in-flight apply on destroy', () => {
  const dom = browser()
  try {
    const host = dom.host()
    const requests: AbortSignal[] = []
    const handle = html.mountSearchFilter(host, {
      id: 'orders',
      config: searchConfig,
      onApply: (_, signal) => {
        requests.push(signal)
        return new Promise<void>(() => {})
      },
    })
    for (let edit = 0; edit < 2; edit++) {
      const button = host.querySelector('[data-ui="search-filter-facet-remove"]')
      assert.ok(button)
      button.dispatchEvent(new dom.window.Event('click', { bubbles: true }))
    }
    assert.equal(requests.length, 2)
    assert.equal(requests[0].aborted, true)
    assert.equal(requests[1].aborted, false)
    handle.destroy()
    assert.equal(requests[1].aborted, true)
  } finally {
    dom.restore()
  }
})

test('HTML islands reject KetJS-backed configuration and release the host', () => {
  const dom = browser()
  try {
    const host = dom.host()
    const manager = { listFunction: 'lookup' } as never
    assert.throws(
      () => html.mountRelationSelect(host, { id: 'relation', config: { ...relationConfig, manager } }),
      /KetJS manager/,
    )
    assert.throws(
      () =>
        html.mountSearchFilter(host, { id: 'filters', config: { ...searchConfig, manager }, onApply() {} }),
      /KetJS manager/,
    )
    assert.throws(
      () => html.mountFaifoTable(host, { id: 'table', config: { ...tableConfig, manager } }),
      /KetJS manager/,
    )
    assert.throws(
      () =>
        html.mountFaifoGrid(host, {
          id: 'grid',
          config: { ...gridConfig, columns: [{ ...gridConfig.columns[0], search: manager }] },
        }),
      /KetJS column search/,
    )
    assert.equal(dom.listeners, 0)
    assert.equal(host.hasChildNodes(), false)
    mounts.mountLightbox(host, 'gallery').destroy()
  } finally {
    dom.restore()
  }
})

test('FaifoTable keeps selection when callbacks change and applies the next configuration', () => {
  const dom = browser()
  try {
    const host = dom.host()
    const events: string[][] = []
    const props = { id: 'orders', config: tableConfig }
    const handle = html.mountFaifoTable(host, { ...props, onSelectionChange: (ids) => events.push(ids) })
    const checkbox = host.querySelector('[data-ui="ft-row-select"]')
    assert.ok(checkbox)
    checkbox.dispatchEvent(new dom.window.Event('click', { bubbles: true }))
    assert.deepEqual(events, [[String(tableConfig.rows[0][tableConfig.idField])]])
    const row = checkbox.closest('tr')
    assert.equal(row?.getAttribute('data-selected'), 'true')
    handle.update(props)
    assert.equal(row?.getAttribute('data-selected'), 'true')
    handle.update({
      ...props,
      config: { ...tableConfig, rows: [], total: 0 },
      onSelectionChange: (ids) => events.push(ids),
    })
    assert.deepEqual(events, [[String(tableConfig.rows[0][tableConfig.idField])], []])
    assert.equal(host.querySelector('[data-ui="ft-row-select"]'), null)
    handle.destroy()
  } finally {
    dom.restore()
  }
})

test('FaifoTable writes the checked property of its selection boxes from the selection', async () => {
  const dom = browser()
  try {
    const host = dom.host()
    const handle = html.mountFaifoTable(host, { id: 'orders', config: tableConfig })
    const rowBoxes = () => [...host.querySelectorAll<HTMLInputElement>('[data-ui="ft-row-select"]')]
    const selectAll = () => host.querySelector<HTMLInputElement>('[data-ui="ft-select-all"]')
    assert.ok(rowBoxes().length > 1)
    // A user tick toggles the live property, which stops following the attribute.
    const first = rowBoxes()[0]
    first.checked = true
    first.dispatchEvent(new dom.window.Event('click', { bubbles: true }))
    await setImmediate()
    assert.equal(rowBoxes()[0].checked, true)
    // The selection is emptied from outside the box: select all, then select none.
    selectAll()?.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
    await setImmediate()
    selectAll()?.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
    await setImmediate()
    assert.ok(rowBoxes().length > 1, 'the rows are still there')
    assert.deepEqual(
      rowBoxes().map((box) => box.checked),
      rowBoxes().map(() => false),
    )
    assert.equal(selectAll()?.checked, false)
    handle.destroy()
  } finally {
    dom.restore()
  }
})

test('a render-pure FaifoTable with selectionState keeps a ticked box and clears it with the selection', async () => {
  const dom = browser()
  try {
    const host = dom.host()
    const rows = [{ id: 'A' }, { id: 'B' }]
    const ids = signal<string[]>([])
    const root = createRoot(domHost(dom.document as never), host as never)
    // The adopter renders the table again every time its selection changes.
    const stop = effect(() =>
      root.render(
        FaifoTable({
          rows,
          id: (row: { id: string }) => row.id,
          selection: { formId: 'bulk' },
          selectionState: { ids: ids(), onChange: (next: string[]) => ids.set(next) },
          columns: [{ key: 'id', label: 'Id', cell: (row: { id: string }) => row.id }],
          labels: tableConfig.labels,
        }) as never,
      ),
    )
    const boxes = () => [...host.querySelectorAll<HTMLInputElement>('[data-ui="ft-row-select"]')]
    // A user tick toggles the live property, then the click reaches the table.
    boxes()[0].checked = true
    boxes()[0].dispatchEvent(new dom.window.Event('click', { bubbles: true }))
    await setImmediate()
    assert.deepEqual(ids(), ['A'])
    assert.deepEqual(
      boxes().map((box) => box.checked),
      [true, false],
    )
    // The selection is emptied from outside while both rows stay.
    ids.set([])
    await setImmediate()
    assert.equal(boxes().length, 2, 'the rows are still there')
    assert.deepEqual(
      boxes().map((box) => box.checked),
      [false, false],
    )
    stop()
    root.dispose()
  } finally {
    dom.restore()
  }
})

test('destroy during a SearchFilter apply abort leaves the host available for reuse', () => {
  const dom = browser()
  try {
    const host = dom.host()
    const props: html.SearchFilterMountProps = {
      id: 'orders',
      config: searchConfig,
      onApply: (_, signal) => {
        signal.addEventListener('abort', () => handle.destroy(), { once: true })
        return new Promise<void>(() => {})
      },
    }
    const handle = html.mountSearchFilter(host, props)
    const button = host.querySelector('[data-ui="search-filter-facet-remove"]')
    assert.ok(button)
    button.dispatchEvent(new dom.window.Event('click', { bubbles: true }))
    handle.update({ ...props, config: { ...searchConfig } })
    assert.equal(dom.listeners, 0)
    assert.equal(host.hasChildNodes(), false)
    mounts.mountLightbox(host, 'gallery').destroy()
  } finally {
    dom.restore()
  }
})

test('RelationSelect replacement reports its configured selection to the new callback', () => {
  const dom = browser()
  try {
    const host = dom.host()
    const events: string[][] = []
    const props = { id: 'relations', config: relationConfig }
    const handle = html.mountRelationSelect(host, props)
    handle.update({
      ...props,
      config: { ...relationConfig, multiple: true, values: ['one', '', 'two'] },
      onChange: (values) => events.push(values),
    })
    assert.deepEqual(events, [['one', 'two']])
    handle.destroy()
  } finally {
    dom.restore()
  }
})

// The accessible name a screen reader gives an element named by aria-labelledby.
function labelledName(element: Element) {
  const ids = element.getAttribute('aria-labelledby')?.split(/\s+/).filter(Boolean) ?? []
  return ids.map((id) => element.ownerDocument.getElementById(id)?.textContent?.trim() ?? '').join(' ')
}

test('RelationSelect mount exposes a single choice as a select-only combobox named by its field', async () => {
  const dom = browser()
  let handle: html.IslandHandle<html.RelationSelectMountProps> | undefined
  try {
    const host = dom.host()
    const props: html.RelationSelectMountProps = { id: 'partners', config: relationConfig }
    handle = html.mountRelationSelect(host, props)
    const trigger = host.querySelector<HTMLElement>('[data-ui="relation-trigger"]')
    assert.ok(trigger)
    assert.equal(trigger.getAttribute('role'), 'combobox')
    assert.equal(trigger.getAttribute('aria-haspopup'), 'listbox')
    assert.equal(trigger.hasAttribute('aria-label'), false)
    assert.equal(labelledName(trigger), 'Partner')
    assert.equal(trigger.textContent?.trim(), 'An Việt')
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')

    trigger.click()
    assert.equal(trigger.getAttribute('aria-expanded'), 'true')
    const listbox = host.querySelector(`#${trigger.getAttribute('aria-controls')}`)
    assert.equal(listbox?.getAttribute('role'), 'listbox')
    assert.equal(listbox?.hasAttribute('aria-label'), false)
    assert.equal(labelledName(listbox!), 'Partner')

    handle.update({ ...props, config: { ...relationConfig, value: null } })
    const empty = host.querySelector<HTMLElement>('[data-ui="relation-trigger"]')
    assert.equal(empty?.textContent?.trim(), 'Choose a partner')
    assert.equal(labelledName(empty!), 'Partner')

    handle.update({ ...props, config: { ...relationConfig, multiple: true, value: null } })
    const multiple = host.querySelector<HTMLElement>('[data-ui="relation-trigger"]')
    assert.equal(multiple?.hasAttribute('role'), false)
    assert.equal(multiple?.getAttribute('aria-label'), 'Partner')
  } finally {
    handle?.destroy()
    await setImmediate()
    dom.restore()
  }
})

test('RelationSelect mount offers and selects a local creation using the latest callback', async () => {
  const dom = browser()
  let handle: html.IslandHandle<html.RelationSelectMountProps> | undefined
  try {
    const host = dom.host()
    const events: string[][] = []
    const props: html.RelationSelectMountProps = {
      id: 'units',
      config: {
        ...relationConfig,
        value: null,
        labels: { ...relationConfig.labels, createNamed: 'Create “{query}”' },
      },
      onChange: (values) => events.push(values),
    }
    handle = html.mountRelationSelect(host, props)
    const trigger = host.querySelector<HTMLElement>('[data-ui="relation-trigger"]')
    assert.ok(trigger)
    trigger.click()
    const search = host.querySelector<HTMLInputElement>('[data-ui="relation-search"]')
    assert.ok(search)
    search.value = '  Carton  '
    search.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
    assert.equal(host.querySelector('#units-relation-create'), null)

    const queries: string[] = []
    handle.update({
      ...props,
      onCreate(query) {
        queries.push(query)
        return { value: 'unit-carton', label: query }
      },
    })
    assert.equal(host.querySelector('[data-ui="relation-search"]'), search)
    const create = host.querySelector<HTMLElement>('#units-relation-create')
    assert.ok(create)
    assert.equal(create?.textContent?.trim(), 'Create “Carton”')
    create.click()
    await setImmediate()
    assert.deepEqual(queries, ['Carton'])
    assert.deepEqual(events, [['unit-carton']])
    assert.equal(host.querySelector('[data-ui="relation-value"]')?.textContent, 'Carton')
  } finally {
    handle?.destroy()
    await setImmediate()
    dom.restore()
  }
})

test('RelationSelect clears rejected creation feedback when the search or selection changes', async () => {
  const dom = browser()
  const host = dom.host()
  const handle = html.mountRelationSelect(host, {
    id: 'units',
    config: {
      ...relationConfig,
      labels: { ...relationConfig.labels, createNamed: 'Create “{query}”' },
    },
    async onCreate() {
      throw new Error('Could not create the unit')
    },
  })
  try {
    const click = (selector: string) => {
      const button = host.querySelector<HTMLElement>(selector)
      assert.ok(button, selector)
      button.click()
    }
    const type = (value: string) => {
      const input = host.querySelector<HTMLInputElement>('[data-ui="relation-search"]')
      assert.ok(input)
      input.value = value
      input.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
    }
    const feedback = () => host.querySelector('[data-ui="notice"][role="alert"]')
    const rejectCreation = async () => {
      click('#units-relation-create')
      await setImmediate()
      assert.equal(
        feedback()?.querySelector('[data-ui="notice-title"]')?.textContent,
        'Could not create the unit',
      )
    }

    click('[data-ui="relation-trigger"]')
    type('Carton')
    await rejectCreation()
    type('Crate')
    assert.equal(Boolean(feedback()), false)

    click('#units-relation-create')
    type('Coop')
    await setImmediate()
    assert.equal(Boolean(feedback()), false)

    await rejectCreation()
    click('[data-ui="relation-option"]')
    assert.equal(Boolean(feedback()), false)

    click('[data-ui="relation-trigger"]')
    type('Pallet')
    await rejectCreation()
    click('[data-ui="relation-trigger"]')
    click('[data-ui="relation-trigger"]')
    assert.equal(Boolean(feedback()), false)
  } finally {
    handle.destroy()
    await setImmediate()
    dom.restore()
  }
})

for (const action of ['changing the search', 'closing the picker'] as const) {
  test(`RelationSelect keeps a successful creation after ${action}`, async () => {
    const dom = browser()
    const host = dom.host()
    const pending = Promise.withResolvers<{ value: string; label: string }>()
    const events: string[][] = []
    const handle = html.mountRelationSelect(host, {
      id: 'units',
      config: {
        ...relationConfig,
        labels: { ...relationConfig.labels, createNamed: 'Create “{query}”' },
      },
      onCreate: () => pending.promise,
      onChange: (values) => events.push(values),
    })
    try {
      const trigger = host.querySelector<HTMLElement>('[data-ui="relation-trigger"]')
      assert.ok(trigger)
      const selection = trigger.querySelector('[data-ui="relation-value"]')?.textContent
      const type = (value: string) => {
        const search = host.querySelector<HTMLInputElement>('[data-ui="relation-search"]')
        assert.ok(search)
        search.value = value
        search.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
      }
      trigger.click()
      type('Carton')
      const create = host.querySelector<HTMLElement>('#units-relation-create')
      assert.ok(create)
      create.click()

      if (action === 'closing the picker') trigger.click()
      else type('Coop')
      pending.resolve({ value: 'unit-carton', label: 'Carton' })
      await setImmediate()

      assert.deepEqual(events, [])
      assert.equal(trigger.querySelector('[data-ui="relation-value"]')?.textContent, selection)
      if (action === 'closing the picker') {
        assert.equal(trigger.getAttribute('aria-expanded'), 'false')
      } else {
        assert.equal(host.querySelector<HTMLInputElement>('[data-ui="relation-search"]')?.value, 'Coop')
        trigger.click()
      }
      trigger.click()
      type('Carton')
      const option = host.querySelector('[data-ui="relation-option"]')
      assert.equal(option?.textContent?.trim(), 'Carton')
      assert.ok(option)
      assert.equal(option.getAttribute('aria-selected'), 'false')
    } finally {
      handle.destroy()
      await setImmediate()
      dom.restore()
    }
  })
}

test('Lightbox restores focus when replacing or destroying the focused viewer', async () => {
  const dom = browser()
  const elementPrototype = dom.window.HTMLElement.prototype
  const focus = Object.getOwnPropertyDescriptor(elementPrototype, 'focus')
  let activeElement: HTMLElement | null = null
  Object.defineProperty(dom.document, 'activeElement', { get: () => activeElement })
  Object.defineProperty(elementPrototype, 'focus', {
    configurable: true,
    value(this: HTMLElement) {
      if (this.isConnected) activeElement = this
    },
  })
  try {
    const host = dom.host()
    const props = { id: 'gallery', config: lightboxDemoConfig }
    const handle = html.mountLightbox(host, props)
    const open = async () => {
      const thumb = host.querySelector<HTMLElement>('[data-ui="lightbox-thumb"]')
      assert.ok(thumb)
      thumb.dispatchEvent(new dom.window.Event('click', { bubbles: true }))
      await setImmediate()
      assert.equal(dom.document.activeElement?.id, 'gallery-lightbox-close')
      return thumb
    }
    const oldThumb = await open()
    handle.update({ ...props, config: { ...props.config } })
    assert.equal(oldThumb.isConnected, false)
    assert.ok(dom.document.activeElement === host.querySelector('[data-ui="lightbox-thumb"]'))
    await open()
    handle.destroy()
    assert.ok(dom.document.activeElement === host)
    assert.equal(host.hasAttribute('tabindex'), false)
  } finally {
    if (focus) Object.defineProperty(elementPrototype, 'focus', focus)
    else Reflect.deleteProperty(elementPrototype, 'focus')
    dom.restore()
  }
})
