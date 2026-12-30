import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { DescriptionList, RecordPage } from 'faifo-design'

const read = (path: string): string =>
  readFileSync(new URL(`../packages/faifo-design/src/${path}`, import.meta.url), 'utf8')

/** The body of the first rule or at-rule block that opens with `head`, braces matched. */
const block = (css: string, head: string): string => {
  const from = css.indexOf(head)
  assert.notEqual(from, -1, `no block starts with ${head}`)
  const open = css.indexOf('{', from + head.length - 1)
  let depth = 0
  for (let at = open; at < css.length; at += 1) {
    if (css[at] === '{') depth += 1
    if (css[at] === '}' && --depth === 0) return css.slice(open + 1, at)
  }
  throw new Error(`unclosed block ${head}`)
}

const declarations = (body: string): Record<string, string> =>
  Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/gu)].map((match) => [match[1], match[2]]))

const tokens = read('foundations/tokens.css')
const recordCss = read('patterns/record-page/styles.css')
const scale = ':root[data-type-scale="large"],\n  [data-faifo-design][data-type-scale="large"] {'

test('the large type scale raises each text token one step and no control height', () => {
  assert.deepEqual(declarations(block(tokens, scale)), {
    '--faifo-text-2xs': '0.75rem',
    '--faifo-text-xs': '0.8125rem',
    '--faifo-text-sm': '0.875rem',
    '--faifo-text-base': '0.875rem',
    '--faifo-text-md': '0.9375rem',
    '--faifo-text-lg': '1rem',
    '--faifo-action-font-size': 'var(--faifo-text-sm)',
  })
})

test('under the large scale fields follow from md and a phone input keeps 16px', () => {
  const wide = block(tokens.slice(tokens.indexOf(scale)), '@media (min-width: 48rem) {')
  assert.match(wide, /data-type-scale="large"/u)
  assert.equal(declarations(wide)['--faifo-input-font-size'], 'var(--faifo-text-sm)')
  assert.equal(declarations(wide)['--faifo-label-font-size'], 'calc(var(--faifo-input-font-size) - 1px)')
  const phone = block(tokens.slice(tokens.indexOf(scale)), '@media (max-width: 47.9375rem) {')
  assert.deepEqual(declarations(phone), { '--faifo-label-font-size': 'var(--faifo-text-sm)' })
})

test('the grouped record rail keeps the card title size only under the large scale', () => {
  assert.match(
    read('layouts/layering/styles.css'),
    /\[data-presentation="grouped"\]:is\(\[data-type-scale="large"\], \[data-type-scale="large"\] \*\)\s+\[data-ui="record-page-aside"\]\s+\[data-ui="surface"\]\s+\[data-ui="surface-title"\] \{\s+font-size: var\(--faifo-text-md\);/u,
  )
})

test('without the type scale option the text tokens are the ones they were', () => {
  const root = declarations(block(tokens, ':root {'))
  assert.equal(root['--faifo-text-2xs'], '0.6875rem')
  assert.equal(root['--faifo-text-xs'], '0.75rem')
  assert.equal(root['--faifo-text-sm'], '0.8125rem')
  assert.equal(root['--faifo-text-base'], '0.8125rem')
  assert.equal(root['--faifo-text-md'], '0.875rem')
  assert.equal(root['--faifo-text-lg'], '0.875rem')
})

test('a full-width record page is 120rem at most with a 22.5rem rail', async () => {
  const html = await renderToString(RecordPage({ title: 'Order', body: 'x', width: 'full' }))
  assert.match(html, /data-width="full"/u)
  const layout = block(
    recordCss,
    '[data-ui="record-page"][data-width="full"] [data-ui="record-page-layout"] {',
  )
  assert.match(layout, /max-width: 120rem;/u)
  assert.equal(declarations(layout)['--faifo-record-page-column'], '120rem')
  assert.equal(declarations(layout)['--faifo-right-rail-width'], '22.5rem')
  // No rail, no empty column.
  assert.match(
    recordCss,
    /\[data-has-aside="false"\]\[data-width="full"\]\s+\[data-ui="record-page-layout"\] \{\s+grid-template-columns: minmax\(0, 1fr\);/u,
  )
  // The header's commands end where the rail does.
  assert.match(
    block(recordCss, '[data-ui="record-page"][data-width="full"] [data-ui="record-page-header"] {'),
    /padding-inline-end: max\(/u,
  )
  // A grid in the body does not move the rail's breakpoint off the page's 61.25rem.
  assert.match(recordCss, /\[data-has-aside="true"\]:not\(\[data-width="full"\]\):has\(/u)
})

test('a document stacks its rail in a window narrower than 1760px', async () => {
  const html = await renderToString(
    RecordPage({ title: 'Order', body: 'x', aside: 'y', width: 'full', asideBreakpoint: 'wide-window' }),
  )
  assert.match(html, /data-aside-breakpoint="wide-window"/u)
  for (const css of [recordCss, read('layouts/grouped/styles.css')]) {
    const window = block(css, '@media (width < 110rem) {')
    assert.match(window, /\[data-aside-breakpoint="wide-window"\]/u)
    assert.doesNotMatch(window, /\[data-aside-breakpoint="wide"\]/u)
  }
  assert.match(block(recordCss, '@media (width < 110rem) {'), /position: static;/u)
})

test('a record page without the options keeps its width, rail and measure', async () => {
  const html = await renderToString(RecordPage({ title: 'Order', body: 'x', aside: 'y' }))
  assert.match(html, /data-width="default"/u)
  assert.doesNotMatch(html, /data-aside-breakpoint/u)
  const layout = block(recordCss, ':where([data-faifo-design]) [data-ui="record-page-layout"] {')
  assert.match(layout, /var\(--faifo-record-page-column, 68\.75rem\)/u)
  assert.match(layout, /var\(\s*--faifo-right-rail-width\s*\)/u)
  assert.doesNotMatch(layout, /max-width/u)
})

const facts = [
  { id: 'code', label: 'Code', value: 'P-1' },
  { id: 'address', label: 'Address', value: 'A long street address', long: true },
]

test('short facts stand in two columns on a narrow list, a long one takes the row', async () => {
  const html = await renderToString(<DescriptionList columns="auto" narrowColumns={2} items={facts} />)
  assert.match(html, /data-narrow-columns="2"/u)
  assert.equal(html.match(/data-long="true"/gu)?.length, 1)
  const css = read('record/display/styles.css')
  assert.match(css, /\[data-ui="key-value"\]\[data-long\] \{\s+grid-column: 1 \/ -1;/u)
  assert.match(
    block(css, '@container (max-width: 34rem) {'),
    /\[data-narrow-columns="2"\]:not\(\[data-columns="1"\], \[data-layout="strip"\]\) \{\s+grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/u,
  )
})

test('a description list without the options renders as it did', async () => {
  const html = await renderToString(<DescriptionList items={[{ id: 'code', label: 'Code', value: 'P-1' }]} />)
  assert.doesNotMatch(html, /data-narrow-columns|data-long/u)
  assert.match(
    block(read('record/display/styles.css'), '@container (max-width: 34rem) {'),
    /\[data-ui="description-list"\]\[data-columns\] \{\s+--faifo-description-columns: 1;/u,
  )
})

test('on a phone the menu of a header with a way back is on the title line, flush with the edge', () => {
  assert.match(
    recordCss,
    /\[data-ui="record-page"\]\[data-back\]\s+\[data-ui="record-page-header"\]\s+\[data-ui="action-group-overflow"\] \{\s+inset-block-start: calc\(\(var\(--faifo-touch-target\) - var\(--faifo-control-height-md\)\) \/ 2\);\s+inset-inline-end: 0;/u,
  )
})

test('at exactly 61.25rem a full-width page has two columns, the default page still stacks', () => {
  const boundary =
    /@container record-page \(width < 61\.25rem\) or \( ?\(width <= 61\.25rem\) and \(not style\(--faifo-record-page-full: true\) ?\) ?\) \{/u
  for (const css of [recordCss, read('layouts/grouped/styles.css')])
    assert.match(css.replace(/\s+/gu, ' '), boundary)
  assert.match(
    recordCss,
    /\[data-ui="record-page"\]\[data-width="full"\] \{\s+--faifo-record-page-full: true;/u,
  )
})

test('a page stacked by a new option keeps the layout gap between its cards', () => {
  assert.match(recordCss, /(?:\[data-width="full"\]){5}\s+\[data-ui="record-page-layout"\] \{\s+row-gap: 0;/u)
  const window = block(recordCss, '@media (width < 110rem) {')
  assert.doesNotMatch(window, /row-gap: var\(--faifo-space-5\)/u)
})

test('a stacked wide-window page with a FaifoGrid keeps the record inset as its only gap', () => {
  // The measure rule comes later in the sheet, so the window rule has to outweigh it, not tie with it.
  const rowGapRule = (head: string, gap: string): number => {
    const body = block(recordCss, head)
    const rule = [...body.matchAll(/([^{}]+)\{([^{}]*)\}/gu)].find(
      ([, selector, rules]) =>
        !selector?.includes('data-aside-stacked') && rules?.includes(`row-gap: ${gap};`),
    )
    assert.ok(rule?.[1], `${head} sets no row-gap: ${gap}`)
    // Everything inside `:where()` weighs nothing; the rest are attribute selectors.
    return rule[1].replace(':where([data-faifo-design])', '').match(/\[data-[^\]]+\]/gu)?.length ?? 0
  }
  const window = rowGapRule('@media (width < 110rem) {', '0')
  const measure = rowGapRule(
    '@container record-page (max-width: 91.5rem) and style(--faifo-record-page-measure: wide) {',
    'var(--faifo-space-5)',
  )
  assert.ok(window > measure, `wide-window weighs ${window}, the measure rule ${measure}`)
})
