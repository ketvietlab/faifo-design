import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { JSDOM } from 'jsdom'
import { act, createElement, createRef, type ReactElement, StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { componentRegistry, reactIslandRegistry } from '../packages/faifo-design/src/catalogue/registry.ts'
import type { FaifoGridApi } from '../packages/faifo-design/src/interactions/faifo-grid/runtime.ts'
import { faifoTableDemoConfig } from '../packages/faifo-design/src/interactions/faifo-table/demo.ts'
import { lightboxDemoConfig } from '../packages/faifo-design/src/interactions/lightbox/demo.ts'
import { relationSelectDemoConfig } from '../packages/faifo-design/src/interactions/relation-select/demo.ts'
import { searchFilterDemoConfig } from '../packages/faifo-design/src/interactions/search-filter/demo.ts'
import {
  FaifoGridIsland,
  type FaifoGridMountProps,
  FaifoTableIsland,
  LightboxIsland,
  RelationSelectIsland,
  type RelationSelectMountProps,
  SearchFilterIsland,
  type SearchFilterIslandProps,
} from '../packages/faifo-design/src/react/islands.ts'

const { manager: _tableManager, ...tableConfig } = faifoTableDemoConfig
const { manager: _relationManager, ...relationConfig } = relationSelectDemoConfig
const { manager: _searchManager, ...searchConfig } = searchFilterDemoConfig
const gridConfig: FaifoGridMountProps['config'] = {
  name: 'lines',
  label: 'Order lines',
  columns: [{ key: 'name', label: 'Name', type: 'text' }],
  rows: [{ id: '1', name: 'Tea' }],
}
const grids = new WeakMap<EventTarget, FaifoGridApi>()

function gridAt(host: HTMLElement) {
  const grid = grids.get(get(host, '[data-ui="faifo-grid-island"]'))
  assert.ok(grid)
  return grid
}

function get<T extends HTMLElement = HTMLElement>(host: HTMLElement, selector: string) {
  const element = host.querySelector<T>(selector)
  assert.ok(element, selector)
  return element
}

type Fixture = {
  view: (id: string, notify: (value: unknown) => void) => ReactElement
  activate: (host: HTMLElement) => void
  active: (host: HTMLElement) => boolean
  replacement?: readonly unknown[]
}

const fixtures: Record<string, Fixture> = {
  FaifoGridIsland: {
    view: (id) => createElement(FaifoGridIsland, { id, config: gridConfig }),
    activate: (host) => gridAt(host).patch('1', { name: 'Coffee' }),
    active: (host) => gridAt(host).dirty(),
  },
  FaifoTableIsland: {
    view: (id, notify) =>
      createElement(FaifoTableIsland, { id, config: tableConfig, onSelectionChange: notify }),
    activate: (host) => get(host, '[data-ui="ft-row-select"]').click(),
    active: (host) => get<HTMLInputElement>(host, '[data-ui="ft-row-select"]').checked,
    replacement: [[]],
  },
  LightboxIsland: {
    view: (id, notify) => createElement(LightboxIsland, { id, config: lightboxDemoConfig, onChange: notify }),
    activate: (host) => get(host, '[data-ui="lightbox-thumb"]').click(),
    active: (host) => host.querySelector('[role="dialog"]') !== null,
    replacement: [null],
  },
  RelationSelectIsland: {
    view: (id, notify) =>
      createElement(RelationSelectIsland, { id, config: relationConfig, onChange: notify }),
    activate: (host) => get(host, '[data-ui="relation-trigger"]').click(),
    active: (host) => get(host, '[data-ui="relation-trigger"]').getAttribute('aria-expanded') === 'true',
    replacement: [[relationConfig.value]],
  },
  SearchFilterIsland: {
    view: (id, notify) => createElement(SearchFilterIsland, { id, config: searchConfig, onApply: notify }),
    activate: (host) => get(host, '[data-ui="search-filter-facet"][data-type="filter"] button').click(),
    active: (host) => !host.querySelector('[data-ui="search-filter-facet"][data-type="filter"]'),
  },
}

test('the React inventory, catalogue and documentation list exactly the supported wrappers', () => {
  const policy = JSON.parse(
    readFileSync(
      new URL('../packages/faifo-design/src/catalogue/inventory-policy.json', import.meta.url),
      'utf8',
    ),
  )
  const docs = readFileSync(new URL('../packages/docs/content/develop/react.md', import.meta.url), 'utf8')
  const names = Object.keys(fixtures)
  assert.deepEqual(policy.entryPoints['./react'].islandComponents, names)
  assert.deepEqual(Object.keys(reactIslandRegistry), names)
  for (const name of Object.values(reactIslandRegistry)) {
    assert.ok(
      componentRegistry.some((entry) => entry.name === name),
      name,
    )
  }
  assert.deepEqual(
    [...docs.matchAll(/^\| `(\w+Island)` \|/gm)].map((match) => match[1]),
    names,
  )
})

function installGlobals(window: JSDOM['window']) {
  const values = { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true }
  const names = [
    ...Object.keys(values),
    'AbortController',
    'CustomEvent',
    'Element',
    'Event',
    'HTMLDetailsElement',
    'HTMLElement',
    'HTMLFormElement',
    'HTMLInputElement',
    'HTMLSelectElement',
    'MutationObserver',
    'Node',
    'cancelAnimationFrame',
    'requestAnimationFrame',
  ]
  const previous = names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const)
  for (const name of names) {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      value: Object.hasOwn(values, name) ? Reflect.get(values, name) : Reflect.get(window, name),
    })
  }
  return () => {
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else Reflect.deleteProperty(globalThis, name)
    }
  }
}

test('RelationSelectIsland exposes a single choice as a select-only combobox named by its field', async () => {
  const { window } = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true })
  const restore = installGlobals(window)
  const container = get(window.document.body, '#root')
  const root = createRoot(container)
  const name = (element: Element) =>
    (element.getAttribute('aria-labelledby') ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => window.document.getElementById(id)?.textContent?.trim() ?? '')
      .join(' ')
  const render = (config: RelationSelectMountProps['config']) =>
    act(() => root.render(createElement(RelationSelectIsland, { id: 'partners', config })))
  try {
    await render(relationConfig)
    const trigger = get(container, '[data-ui="relation-trigger"]')
    assert.equal(trigger.getAttribute('role'), 'combobox')
    assert.equal(trigger.getAttribute('aria-haspopup'), 'listbox')
    assert.equal(trigger.hasAttribute('aria-label'), false)
    assert.equal(name(trigger), 'Partner')
    assert.equal(trigger.textContent?.trim(), 'An Việt')
    await act(() => trigger.click())
    assert.equal(trigger.getAttribute('aria-expanded'), 'true')
    const listbox = get(container, `#${trigger.getAttribute('aria-controls')}`)
    assert.equal(listbox.getAttribute('role'), 'listbox')
    assert.equal(listbox.hasAttribute('aria-label'), false)
    assert.equal(name(listbox), 'Partner')

    await render({ ...relationConfig, value: null })
    const empty = get(container, '[data-ui="relation-trigger"]')
    assert.equal(empty.textContent?.trim(), 'Choose a partner')
    assert.equal(name(empty), 'Partner')
  } finally {
    await act(() => root.unmount())
    restore()
    window.close()
  }
})

test('RelationSelectIsland updates the create callback without replacing the open picker', async () => {
  const { window } = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true })
  const restore = installGlobals(window)
  const container = get(window.document.body, '#root')
  const root = createRoot(container)
  const events: string[][] = []
  const props: RelationSelectMountProps = {
    id: 'products',
    config: {
      ...relationConfig,
      labels: { ...relationConfig.labels, createNamed: 'Create “{query}”' },
    },
    onChange: (values) => events.push(values),
  }
  const render = (onCreate?: RelationSelectMountProps['onCreate']) =>
    act(() => root.render(createElement(RelationSelectIsland, { ...props, onCreate })))
  try {
    await render()
    const trigger = get(container, '[data-ui="relation-trigger"]')
    await act(() => trigger.click())
    const search = get<HTMLInputElement>(container, '[data-ui="relation-search"]')
    await act(() => {
      search.value = 'Herbal tea'
      search.dispatchEvent(new window.Event('input', { bubbles: true }))
    })
    assert.equal(container.querySelector('#products-relation-create'), null)

    const queries: string[] = []
    const create: NonNullable<RelationSelectMountProps['onCreate']> = async (query) => {
      queries.push(query)
      await setImmediate()
      return { value: 'product-tea', label: query }
    }
    await render(create)
    assert.equal(get(container, '#products-relation-create').textContent?.trim(), 'Create “Herbal tea”')
    await render()
    assert.equal(container.querySelector('#products-relation-create'), null)
    await render(() => assert.fail('The previous create callback was used'))
    await render(create)
    assert.equal(get(container, '[data-ui="relation-search"]'), search)
    await act(async () => {
      get(container, '#products-relation-create').click()
      await setImmediate()
    })
    assert.deepEqual(queries, ['Herbal tea'])
    assert.deepEqual(events, [['product-tea']])
    assert.equal(get(container, '[data-ui="relation-value"]').textContent, 'Herbal tea')
  } finally {
    await act(() => root.unmount())
    restore()
    window.close()
  }
})

for (const [name, fixture] of Object.entries(fixtures)) {
  test(`${name} hydrates, preserves local state, replaces on update and disposes in Strict Mode`, async (t) => {
    const dom = new JSDOM('<main></main>', { pretendToBeVisual: true })
    const { window } = dom
    Object.defineProperty(window, 'matchMedia', {
      value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    })
    const container = get(window.document.body, 'main')
    container.addEventListener('faifo:grid-ready', (event) => {
      assert.ok(event.target)
      grids.set(event.target, (event as CustomEvent<{ grid: FaifoGridApi }>).detail.grid)
    })
    const warnings = t.mock.method(console, 'error', () => {})
    const registrations = [window, window.document].map((target) =>
      t.mock.method(target as EventTarget, 'addEventListener'),
    )
    const lifetimes = () =>
      registrations.flatMap(({ mock }) =>
        mock.calls.flatMap(({ arguments: [, , options] }) =>
          typeof options === 'object' && options.signal ? [options.signal] : [],
        ),
      )
    const oldEvents: unknown[] = []
    const newEvents: unknown[] = []
    const view = (id: string, version: number, notify: (value: unknown) => void) =>
      createElement(
        StrictMode,
        null,
        createElement('section', { 'data-version': version }, fixture.view(id, notify)),
      )

    container.innerHTML = renderToString(view('example', 0, (value) => oldEvents.push(value)))
    const serverHost = get(container, 'section > div')
    assert.equal(serverHost.childNodes.length, 0)
    const restore = installGlobals(window)
    let root: ReturnType<typeof hydrateRoot> | undefined
    const hydrationErrors: unknown[] = []
    try {
      await act(() => {
        root = hydrateRoot(
          container,
          view('example', 0, (value) => oldEvents.push(value)),
          {
            onRecoverableError: (error) => hydrationErrors.push(error),
          },
        )
      })
      assert.deepEqual(hydrationErrors, [])
      assert.equal(warnings.mock.callCount(), 0)
      assert.equal(get(container, 'section > div'), serverHost)
      assert.ok(serverHost.firstElementChild)
      await act(() => root?.unmount())
      assert.equal(serverHost.childNodes.length, 0)
      assert.ok(lifetimes().every((signal) => signal.aborted))
      for (const { mock } of registrations) mock.resetCalls()

      await act(() => {
        root = createRoot(container)
        root.render(view('example', 0, (value) => oldEvents.push(value)))
      })
      const host = get(container, 'section > div')
      const firstInstance = host.firstElementChild
      assert.ok(firstInstance)
      const registered = lifetimes()
      const live = registered.filter((signal) => !signal.aborted)
      assert.ok(live.length > 0)
      assert.equal(registered.length, live.length * 2)

      assert.equal(fixture.active(host), false)
      await act(async () => {
        fixture.activate(host)
        await setImmediate()
      })
      assert.equal(fixture.active(host), true)
      await act(() => root?.render(view('example', 1, (value) => newEvents.push(value))))
      assert.equal(host.parentElement?.dataset.version, '1')
      assert.equal(host.firstElementChild, firstInstance)
      assert.equal(fixture.active(host), true)
      assert.deepEqual(lifetimes(), registered)

      const previousEvents = [...oldEvents]
      if (name === 'LightboxIsland') {
        await act(() => get(host, '[data-direction="next"]').click())
        assert.deepEqual(oldEvents, previousEvents)
        assert.deepEqual(newEvents, [1])
        newEvents.length = 0
      }
      await act(() => root?.render(view('replacement', 2, (value) => newEvents.push(value))))
      assert.equal(get(container, 'section > div'), host)
      assert.notEqual(host.firstElementChild, firstInstance)
      assert.equal(fixture.active(host), false)
      assert.ok(live.every((signal) => signal.aborted))
      assert.equal(lifetimes().filter((signal) => !signal.aborted).length, live.length)
      assert.deepEqual(oldEvents, previousEvents)
      assert.deepEqual(newEvents, fixture.replacement ?? [])
      if (name === 'LightboxIsland') {
        assert.equal(window.document.activeElement, get(host, '[data-ui="lightbox-thumb"]'))
        await act(() =>
          root?.render(
            createElement(
              StrictMode,
              null,
              createElement(
                'section',
                null,
                createElement(LightboxIsland, {
                  id: 'replacement',
                  config: { ...lightboxDemoConfig, items: [] },
                }),
              ),
            ),
          ),
        )
        assert.ok(get(host, '[data-ui="lightbox-empty"]'))
        assert.equal(window.document.activeElement, host)
      }

      await act(() => root?.unmount())
      root = undefined
      assert.equal(host.childNodes.length, 0)
      assert.ok(lifetimes().every((signal) => signal.aborted))
    } finally {
      await act(() => root?.unmount())
      restore()
      window.close()
    }
  })
}

test('SearchFilterIsland gives its ref the bar it mounted, to drop text that waits', async () => {
  const { window } = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true })
  const restore = installGlobals(window)
  const container = get(window.document.body, '#root')
  const root = createRoot(container)
  const bar =
    createRef<NonNullable<Exclude<SearchFilterIslandProps['ref'], (...args: never) => unknown>>['current']>()
  const applied: unknown[] = []
  try {
    await act(() =>
      root.render(
        createElement(SearchFilterIsland, {
          id: 'orders',
          config: { ...searchConfig, applyOnInput: true, query: 'tea' },
          onApply: (...asked) => void applied.push(asked),
          ref: bar,
        }),
      ),
    )
    const field = get<HTMLInputElement>(container, '[data-ui="search-filter-input"]')
    field.value = 'green'
    field.dispatchEvent(new window.Event('input', { bubbles: true }))
    assert.equal(bar.current?.pending(), true)
    assert.equal(bar.current?.cancel(), true)
    assert.equal(field.value, 'tea')
    assert.equal(bar.current?.pending(), false)
    assert.equal(applied.length, 0)
  } finally {
    await act(() => root.unmount())
    assert.equal(bar.current, null)
    restore()
    window.close()
  }
})
