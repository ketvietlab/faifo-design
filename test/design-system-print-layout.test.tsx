import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToStaticString } from '@ketvietlab/ketjs-view'
import { Stack, Text } from '@ketvietlab/design-system'

// The page break behaviour itself is checked on A4 paper by e2e/commerce_supply/count-minutes-a4.spec.ts;
// these pin the contract that spec relies on.
const css = (path: string) => readFileSync(`packages/design-system/src/${path}/styles.css`, 'utf8')
const printBlocks = (sheet: string) =>
  [...sheet.matchAll(/@media print \{([\s\S]*?)\n {2}\}/g)].map((match) => match[1]).join('\n')

test('a stack says how it prints: kept whole, left off the paper, or as the screen has it', () => {
  const kept = renderToStaticString(<Stack print="keep" items={[<Text>Line</Text>]} />)
  assert.match(kept, /^<div data-ui="stack" data-pattern="stack"[^>]* data-print="keep"/)
  const omitted = renderToStaticString(<Stack print="omit" items={[<Text>Back</Text>]} />)
  assert.match(omitted, /data-print="omit"/)
  assert.doesNotMatch(renderToStaticString(<Stack items={[<Text>Plain</Text>]} />), /data-print/)
})

test('on paper a kept stack is not split, an omitted one is not printed and a surface leaves its frame to the sheet', () => {
  const print = printBlocks(css('layouts/layout'))
  assert.match(
    print,
    /\[data-ui="stack"\]\[data-pattern="stack"\]\[data-print="keep"\] \{\s*break-inside: avoid;/,
  )
  assert.match(print, /\[data-ui="stack"\]\[data-pattern="stack"\]\[data-print="omit"\] \{\s*display: none;/)
  assert.match(print, /\[data-ui="surface"\]\[data-padding\] \{\s*padding: 0;\s*border: 0;/)
  assert.match(printBlocks(css('layouts/shell')), /\[data-ui="record-canvas"\] \{\s*padding: 0;/)
})

test('a grid narrows to one column on a phone screen only, so printed signatures stay side by side', () => {
  const sheet = css('layouts/layout')
  assert.match(
    sheet,
    /@media screen and \(max-width: 47\.9375rem\) \{\s*:where\(\[data-kv-design-system\]\) \[data-ui="grid"\] \{\s*grid-template-columns: 1fr;/,
  )
  assert.doesNotMatch(
    sheet,
    /@media \(max-width: 47\.9375rem\) \{\s*:where\(\[data-kv-design-system\]\) \[data-ui="grid"\]/,
  )
  assert.doesNotMatch(sheet, /@media \(max-width: 47\.9375rem\) \{[^@]*data-mobile-columns/)
})

test('on paper a data table wraps long text within the sheet and never cuts a row', () => {
  const print = printBlocks(css('patterns/data-table'))
  assert.match(print, /\[data-ui="cell"\] \{\s*white-space: normal;\s*overflow-wrap: anywhere;/)
  assert.match(print, /\[data-ui="row"\] \{\s*break-inside: avoid;/)
})
