import assert from 'node:assert/strict'
import { type TestContext, test } from 'node:test'
import { setImmediate as settle } from 'node:timers/promises'
import { domHost, mount, renderToString } from '@faifoapp/ketjs-view'
import { createSearchFilterView, ListChrome } from 'faifo-design'
import type {
  SearchFilterApplyInput,
  SearchFilterConfig,
  SearchFilterIntegration,
  SearchFilterNavigateDetail,
} from 'faifo-design'
import { mountSearchFilter } from 'faifo-design/html'
import { searchFilterDemoConfig } from '../packages/faifo-design/src/interactions/search-filter/demo.ts'
import { openPage } from './helpers/browser.ts'

// What a list does with its URL depends on why the bar asks (typing replaces an entry, Enter and a filter
// add one), and a list the reader has left must be able to drop what the bar has not finished.

const { manager: _manager, ...demo } = searchFilterDemoConfig
const config: SearchFilterConfig = {
  ...demo,
  applyOnInput: true,
  query: 'tea',
  facets: [],
  customFilters: [],
  filters: [{ id: 'open', label: 'Open', active: false }],
}

type Asked = { input: SearchFilterApplyInput; signal: AbortSignal; source: string | undefined }

const bar = (t: TestContext, answer: () => Promise<void> = async () => {}, given = config) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const page = openPage()
  const asked: Asked[] = []
  const view = createSearchFilterView(
    { id: 'orders', config: given },
    {
      apply: (input, signal, context) => {
        asked.push({ input, signal, source: context?.source })
        return answer()
      },
    },
  )
  const host = page.document.createElement('div')
  page.document.body.append(host)
  const lifetime = new AbortController()
  const shown = mount(domHost(page.document), host as never, view.view)
  view.mount?.({ root: host as never, lifetime: lifetime.signal })
  t.after(() => {
    lifetime.abort()
    shown.dispose()
    view.dispose?.()
    page.restore()
  })
  const field = host.querySelector<HTMLInputElement>('[data-ui="search-filter-input"]')!
  return {
    asked,
    view,
    host,
    field,
    type: (text: string) => {
      field.value = text
      field.dispatchEvent(new Event('input', { bubbles: true }))
    },
    enter: () => field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })),
    filter: (label: string) =>
      [...host.querySelectorAll<HTMLElement>('[data-ui="menu-item"]')]
        .find((item) => item.textContent?.trim() === label)!
        .click(),
    chips: () => host.querySelectorAll('[data-ui="search-filter-facet"]').length,
  }
}

test('an apply names what caused it: typing, Enter or a filter', async (t) => {
  const { asked, type, enter, filter } = bar(t)
  type('green')
  t.mock.timers.tick(250)
  await settle()
  enter()
  await settle()
  filter('Open')
  await settle()
  assert.deepEqual(
    asked.map((entry) => [entry.source, entry.input.query, entry.input.filters]),
    [
      ['typing', 'green', []],
      ['submit', 'green', []],
      ['filter', 'green', ['open']],
    ],
  )
})

test('a filter chosen during the typing pause sends the text once', async (t) => {
  const { asked, type, filter } = bar(t)
  type('green')
  filter('Open')
  t.mock.timers.tick(1000)
  await settle()
  assert.deepEqual(
    asked.map((entry) => [entry.source, entry.input.query]),
    [['filter', 'green']],
  )
})

test('a retry keeps the cause of the request that failed', async (t) => {
  let fail = true
  const { asked, type, host } = bar(t, async () => {
    if (!fail) return
    fail = false
    throw Object.assign(new Error('offline'), { retryable: true })
  })
  type('green')
  t.mock.timers.tick(250)
  await settle()
  const retry = [...host.querySelectorAll('button')].find(
    (button) => button.textContent?.trim() === config.labels.retry,
  )
  retry!.click()
  await settle()
  assert.deepEqual(
    asked.map((entry) => entry.source),
    ['typing', 'typing'],
  )
})

test('cancel drops a typing pause and shows the query in force again', async (t) => {
  const { asked, view, field, type } = bar(t)
  assert.equal(view.pending(), false)
  assert.equal(view.cancel(), false, 'nothing was waiting')
  type('green')
  assert.equal(view.pending(), true)
  assert.equal(view.cancel(), true)
  t.mock.timers.tick(1000)
  await settle()
  assert.equal(asked.length, 0)
  assert.equal(field.value, 'tea')
  assert.equal(view.pending(), false)
  // The bar is still mounted: the next words are searched as usual.
  type('black')
  t.mock.timers.tick(250)
  await settle()
  assert.deepEqual(
    asked.map((entry) => entry.input.query),
    ['black'],
  )
})

test('cancel aborts a request and puts back the chips and text of the last answer', async (t) => {
  const answers: (() => void)[] = []
  const { asked, view, field, type, filter, chips } = bar(
    t,
    () => new Promise<void>((resolve) => answers.push(resolve)),
  )
  type('green')
  t.mock.timers.tick(250)
  answers.shift()!()
  await settle()
  type('greener')
  filter('Open')
  assert.equal(chips(), 1)
  assert.equal(view.cancel(), true)
  assert.equal(asked.at(-1)!.signal.aborted, true)
  assert.equal(field.value, 'green')
  assert.equal(chips(), 0)
  answers.shift()!()
  await settle()
  assert.equal(field.value, 'green')
  assert.equal(view.pending(), false)
})

test('a standalone mount passes the cause on and can cancel', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const page = openPage()
  t.after(page.restore)
  const host = page.document.createElement('div')
  page.document.body.append(host)
  const causes: string[] = []
  const handle = mountSearchFilter(host, {
    id: 'orders',
    config: config as never,
    onApply: (_input, _signal, context) => void causes.push(context!.source),
  })
  const field = host.querySelector<HTMLInputElement>('[data-ui="search-filter-input"]')!
  field.value = 'green'
  field.dispatchEvent(new Event('input', { bubbles: true }))
  assert.equal(handle.pending(), true)
  assert.equal(handle.cancel(), true)
  t.mock.timers.tick(1000)
  field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  await settle()
  assert.deepEqual(causes, ['submit'])
  handle.destroy()
  assert.equal(handle.cancel(), false)
})

test('cancel, and a newer request, abort the call to the manager', async (t) => {
  const page = openPage()
  const signals: (AbortSignal | null | undefined)[] = []
  t.mock.method(globalThis, 'fetch', (_url: string, init?: RequestInit) => {
    signals.push(init?.signal)
    return new Promise<Response>((_resolve, reject) =>
      init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))),
    )
  })
  const view = createSearchFilterView({
    id: 'orders',
    config: { ...config, applyOnInput: false, manager: { applyFunction: 'orders.apply' } },
  } as never)
  const host = page.document.createElement('div')
  page.document.body.append(host)
  const shown = mount(domHost(page.document), host as never, view.view)
  t.after(() => {
    shown.dispose()
    view.dispose?.()
    page.restore()
  })
  const choose = () =>
    [...host.querySelectorAll<HTMLElement>('[data-ui="menu-item"]')]
      .find((item) => item.textContent?.trim() === 'Open')!
      .click()
  choose()
  await settle()
  assert.equal(signals[0]?.aborted, false)
  choose()
  await settle()
  assert.deepEqual(
    signals.map((signal) => signal?.aborted),
    [true, false],
  )
  assert.equal(view.cancel(), true)
  await settle()
  assert.equal(signals[1]?.aborted, true)
  assert.equal(host.querySelector('[role="alert"]'), null, 'a call the bar gave up is no failure')
})

test('code written for 0.7.1 still compiles: the cause is an addition', () => {
  // The type check covers this file; these are the calls an application made before the cause existed.
  const detail: SearchFilterNavigateDetail = {
    id: 'orders',
    href: '/orders',
    signal: new AbortController().signal,
    respondWith() {},
  }
  let calls = 0
  const integration: SearchFilterIntegration = {
    apply() {
      calls++
    },
  }
  void integration.apply({} as SearchFilterApplyInput, detail.signal)
  assert.equal(calls, 1)
})

test('ListChrome posts every value of a hidden field, in search and in sort', () => {
  const page = openPage(
    renderToString(
      ListChrome({
        search: { action: '/orders', hidden: { company: ['north', 'south'], view: 'open', none: [] } },
        sort: { action: '/orders', choices: [], hidden: { company: ['north', 'south'] } },
      }),
    ),
  )
  try {
    const [search, sort] = [...page.document.querySelectorAll('form')].map(
      (form) => new page.window.FormData(form as never),
    )
    assert.deepEqual(search!.getAll('company'), ['north', 'south'])
    assert.deepEqual(search!.getAll('view'), ['open'])
    assert.equal(search!.has('none'), false)
    assert.deepEqual(sort!.getAll('company'), ['north', 'south'])
  } finally {
    page.restore()
  }
})
