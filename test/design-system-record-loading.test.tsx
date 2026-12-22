import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { RecordPage } from 'faifo-design'

const sheet = (path: string) => readFileSync(`packages/faifo-design/src/${path}`, 'utf8')
const count = (html: string, pattern: RegExp) => html.match(pattern)?.length ?? 0

test('a record page that waits for its record keeps the header rows it will have', () => {
  const html = renderToString(
    <RecordPage
      title=""
      loading={{ label: 'Loading order', slots: ['status', 'actions', 'meta', 'path'] }}
      body="…"
    />,
  )
  assert.match(html, /<section[^>]*aria-busy="true"/u)
  for (const slot of ['status', 'actions', 'meta', 'path']) {
    assert.match(html, new RegExp(`data-ui="record-page-${slot}"`, 'u'))
    assert.match(html, new RegExp(`data-ui="record-page-placeholder"[^>]*data-slot="${slot}"`, 'u'))
  }
  assert.match(html, /<h1[^>]*>.*Loading order.*<\/h1>/su, 'the page has a name while the title is unknown')
  assert.match(html, /data-ui="record-page-placeholder"[^>]*data-slot="title"/u)
  assert.equal(count(html, /data-ui="record-page-placeholder"[^>]*aria-hidden="true"/gu), 5)
})

test('what the page already knows is shown, and only the named rows are held', () => {
  const html = renderToString(
    <RecordPage
      title="SO-1"
      status="Draft"
      loading={{ label: 'Loading', slots: ['status', 'meta'] }}
      body="…"
    />,
  )
  assert.match(html, /<h1[^>]*>(?:<!--[^>]*-->)*SO-1(?:<!--[^>]*-->)*<\/h1>/u)
  assert.match(html, /Draft/u)
  assert.equal(count(html, /record-page-placeholder/gu), 1)
  assert.doesNotMatch(html, /record-page-(?:actions|path)/u)
})

test('a loaded page renders as before', () => {
  const html = renderToString(<RecordPage title="SO-1" status="Draft" body="…" />)
  assert.doesNotMatch(html, /aria-busy|record-page-placeholder/u)
})

test('the size of the commands to come is held in the title row, and in the actions slot only when it is named', () => {
  const page = (slots: readonly 'actions'[], actionSize?: 'default' | 'large') =>
    renderToString(<RecordPage title="WO-1" loading={{ label: 'Loading', slots, actionSize }} body="…" />)
  assert.match(page([], 'large'), /<section[^>]*data-loading-action-size="large"/u)
  assert.doesNotMatch(page([], 'large'), /record-page-actions|record-page-placeholder/u)
  assert.match(page(['actions'], 'large'), /data-slot="actions"[^>]*data-size="large"/u)
  assert.doesNotMatch(page(['actions']), /data-loading-action-size|data-size/u)

  for (const kind of ['record-page', 'form-page']) {
    const css = sheet(`patterns/${kind}/styles.css`)
    for (const [size, token] of [
      ['default', '--faifo-control-height'],
      ['large', '--faifo-control-height-large'],
    ])
      assert.match(
        css,
        new RegExp(
          `\\[data-loading-action-size="${size}"\\]\\s*\\[data-ui="${kind}-title-row"\\] \\{\\s*min-block-size: var\\(${token}\\);`,
          'u',
        ),
      )
  }
})

test('room for two title lines is kept while the record is read and once it is there', () => {
  const waiting = renderToString(
    <RecordPage title="" titleLines={2} loading={{ label: 'Loading', slots: [] }} body="…" />,
  )
  for (const html of [waiting, renderToString(<RecordPage title="WO-1" titleLines={2} body="…" />)])
    assert.match(html, /<section[^>]*data-title-lines="2"/u)
  assert.doesNotMatch(renderToString(<RecordPage title="WO-1" body="…" />), /data-title-lines/u)
  for (const [kind, narrow] of [
    ['record-page', '@container record-page (max-width: 47.9375rem)'],
    ['form-page', '@media (max-width: 42rem)'],
  ] as const) {
    const css = sheet(`patterns/${kind}/styles.css`)
    const rule = css.indexOf('[data-title-lines="2"]')
    const start = css.lastIndexOf('\n  @', rule)
    assert.ok(rule > 0 && css.startsWith(narrow, start + 3), `${kind} keeps the room only where it is narrow`)
    assert.match(css.slice(rule), /^[^{]*-title"\] \{\s*min-block-size: 2lh;/u)
  }
})

test('the skeleton delay is off by default and hides the bars alone', () => {
  assert.match(sheet('foundations/tokens.css'), /--faifo-skeleton-delay: 0ms;/u)
  const css = sheet('interactions/skeleton/styles.css')
  const bar = css.match(/\[data-ui="skeleton-line"\] \{[^}]*\}/u)?.[0] ?? ''
  // No length and `step-start`: a wait of 0 hides no frame, even when reduced motion sets a duration.
  assert.match(bar, /faifo-skeleton-wait 0s step-start var\(--faifo-skeleton-delay\) backwards/u)
  assert.equal(count(css, /var\(--faifo-skeleton-delay\)/gu), 1)
  assert.doesNotMatch(css.match(/\[data-ui="skeleton"\] \{[^}]*\}/u)?.[0] ?? '', /visibility|animation/u)
  assert.doesNotMatch(sheet('interactions/faifo-table/styles.css'), /skeleton/u)
})
