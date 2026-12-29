import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { type Column, DataTable } from 'faifo-design'

// A column may name its place in a stacked row (`stack`), which turns the labelled list of a phone
// into a compact card. A table that names no place renders as before.

type Row = { id: string }

const sheet = readFileSync('packages/faifo-design/src/patterns/data-table/styles.css', 'utf8')
const cards = sheet.slice(sheet.indexOf('/* Compact cards:')).replace(/\s+/gu, ' ')
const block = (tail: string) => {
  const at = cards.indexOf(`[data-ui="row"]:has(> [data-stack])${tail} {`)
  assert.notEqual(at, -1, `missing rule ${tail}`)
  return cards.slice(at, cards.indexOf('}', at) + 1)
}

const render = (stack: boolean, responsive: 'stack' | 'scroll' = 'stack') => {
  const columns: Column<Row>[] = [
    { key: 'ref', label: 'Document', cell: (row) => row.id, ...(stack ? { stack: 'title' as const } : {}) },
    { key: 'note', label: 'Note', cell: () => '' },
  ]
  return renderToString(
    <DataTable
      label="Rows"
      rows={[{ id: 'A-1' }]}
      id={(row: Row) => row.id}
      responsive={responsive}
      columns={columns}
    />,
  )
}

test('only a stacked table writes the column role, and only for a column that names one', () => {
  const html = render(true)
  assert.match(html, /<td[^>]*data-col="ref"[^>]*data-stack="title"/u)
  assert.doesNotMatch(html, /<td[^>]*data-col="note"[^>]*data-stack/u)
  assert.doesNotMatch(render(false), /data-stack=/u)
  assert.doesNotMatch(render(true, 'scroll'), /data-stack=/u)
})

test('the card rules reach only rows that name a role, on a phone', () => {
  assert.ok(sheet.indexOf('/* Compact cards:') > sheet.indexOf('@media (max-width: 47.9375rem)'))
  const selectors = cards.replace(/\/\*[\s\S]*?\*\//gu, '').match(/[^{}]+(?=\{)/gu) ?? []
  assert.ok(selectors.length > 8)
  for (const selector of selectors) assert.match(selector, /:has\(> \[data-stack\]\)/u, selector.trim())
})

test('column names are hidden from view, not from assistive technology', () => {
  const name = block(' > [data-ui="cell"]::before')
  assert.match(name, /display: block;/u)
  assert.match(name, /clip-path: inset\(50%\);/u)
  assert.match(name, /content: attr\(data-label\) ": ";/u)
})

test('an empty or hidden cell takes no line', () => {
  assert.match(block(' > [data-ui="cell"]:is([data-stack="hidden"], :empty)'), /display: none;/u)
})

test('a long value at the end of a card wraps in at most half of it', () => {
  assert.match(block(''), /grid-template-columns: minmax\(0, 1fr\) fit-content\(50%\);/u)
  for (const role of ['aside', 'end']) assert.doesNotMatch(block(` > [data-stack="${role}"]`), /nowrap/u)
  assert.match(block(' > [data-ui="cell"] [data-ui="badge"]'), /white-space: normal;/u)
})
