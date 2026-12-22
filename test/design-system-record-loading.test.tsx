import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { RecordPage } from 'faifo-design'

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
