import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  domHost,
  hydrateIslands,
  type IslandElement,
  renderIsland,
  renderToStaticString,
  renderToString,
} from '@faifoapp/ketjs-view'
import { Page, type PageProps, Section, Stack, Surface } from 'faifo-design'
import * as html from 'faifo-design/html'
import { JSDOM } from 'jsdom'
import { dashboardWithChildren } from './fixtures/jsx-children-dashboard.tsx'

// These calls are type-checked without running the deliberately invalid ones.
function checkLayoutContentTypes(page: PageProps) {
  Page(page)
  html.Page(page)
  // @ts-expect-error Page accepts one concrete source of content.
  Page({ title: 'Report', body: null, children: 0 })
  // @ts-expect-error Section accepts one concrete source of content.
  Section({ title: 'Report', body: false, children: 0 })
}
void checkLayoutContentTypes

function checkLayoutItemsTypes() {
  // @ts-expect-error Surface accepts one concrete source of content.
  html.Surface({ body: '', children: 'Report' })
  // @ts-expect-error Stack accepts one concrete source of items.
  Stack({ items: [], children: 'Report' })
  // @ts-expect-error Grid accepts one concrete source of items.
  html.Grid({ items: [0], children: 'Report' })
}
void checkLayoutItemsTypes

test('dashboard JSX children match legacy SSR byte for byte, including hydration markers', (t) => {
  const control = <button type="button">Refresh</button>
  const legacy = renderToString(dashboardWithChildren(true, control))
  const actual = renderToString(dashboardWithChildren(false, control))
  assert.equal(actual, legacy)
  assert.match(actual, /North &amp; central/)
  assert.match(actual, /&lt;West&gt;/)
  assert.doesNotMatch(actual, /Hidden/)

  const { window } = new JSDOM(actual)
  t.after(() => window.close())
  const { document } = window
  const grid = document.querySelector('[data-ui="grid"]')
  assert.deepEqual(
    Array.from(grid?.children ?? [], (child) => child.textContent),
    ['North & central', '<East>', '0', '<West>'],
  )
  assert.equal(document.querySelector('[data-ui="stack"]')?.getAttribute('data-divided'), 'true')
  assert.equal(document.querySelector('[data-ui="stack"]')?.getAttribute('data-mobile-gap'), 'tight')
  assert.equal(document.querySelector('[data-ui="page-actions"]')?.textContent, 'Export')
  assert.equal(document.querySelector('[data-ui="section-actions"]')?.textContent, 'View report')
  assert.equal(document.querySelector('[data-ui="surface-actions"]')?.textContent, 'View log')

  const sparse = new Array<string>(2)
  sparse[1] = 'Scheduled'
  assert.equal(renderToString(<Stack>{sparse}</Stack>), renderToString(<Stack items={sparse} />))
  assert.equal(renderToString(<Stack>{control}</Stack>), renderToString(<Stack items={[control]} />))
})

test('body wins at runtime for all defined values; undefined permits children', () => {
  const slots = [Page, Section, Surface] as const
  for (const slot of slots) {
    for (const body of [null, false, 0, '']) {
      const props = { title: 'Report', body, children: 'Fallback' }
      // @ts-expect-error JavaScript callers can supply both sources.
      const actual = renderToString(slot(props))
      assert.equal(actual, renderToString(slot({ title: 'Report', body })))
    }
    assert.equal(
      renderToString(slot({ title: 'Report', body: undefined, children: 'Fallback' })),
      renderToString(slot({ title: 'Report', body: 'Fallback' })),
    )
  }
})

test('HTML entry preserves nested slots, escaped content, single items and empty lists', () => {
  const panel = (legacy: boolean) => {
    const stack = legacy
      ? html.Stack({ items: ['<West>'], divided: true })
      : html.Stack({ children: '<West>', divided: true })
    const grid = legacy ? html.Grid({ items: [] }) : html.Grid({ children: [] })
    const inner = [html.htmlFragment(stack), html.htmlFragment(grid)]
    const surface = legacy ? html.Surface({ body: inner }) : html.Surface({ children: inner })
    const content = html.htmlFragment(surface)
    const section = legacy
      ? html.Section({ title: 'Regions', body: content })
      : html.Section({ title: 'Regions', children: content })
    const body = html.htmlFragment(section)
    return legacy ? html.Page({ title: 'Report', body }) : html.Page({ title: 'Report', children: body })
  }
  assert.equal(panel(false), panel(true))
  assert.match(panel(false), /<span>&lt;West&gt;<\/span>/)
  assert.equal(
    html.Grid({ children: [<i />, [0, false, <b />]] }),
    html.Grid({ items: [<i />, 0, false, <b />] }),
  )
  assert.equal(
    html.Page({ title: 'Direct', children: 'Unsafe <text>' }),
    renderToStaticString(<Page title="Direct" body="Unsafe <text>" />),
  )
})

test('a native KetJS dashboard island hydrates over legacy SSR and retains its DOM', (t) => {
  let calls = 0
  const factory = (legacy: boolean) => () => () =>
    dashboardWithChildren(
      legacy,
      <button
        type="button"
        on:click={() => {
          calls++
        }}
      >
        Refresh
      </button>,
    )
  const { window } = new JSDOM()
  t.after(() => window.close())
  const { document } = window
  document.body.innerHTML = renderIsland('dashboard', factory(true), {})
  const before = document.body.querySelector('button')
  assert.ok(before)
  const islands = hydrateIslands(domHost(document), document.body as unknown as IslandElement, {
    dashboard: factory(false),
  })
  try {
    assert.equal(islands.length, 1)
    assert.ok(document.body.querySelector('button') === before)
    before.dispatchEvent(new window.Event('click'))
    assert.equal(calls, 1)
  } finally {
    for (const island of islands) island.dispose()
  }
})
