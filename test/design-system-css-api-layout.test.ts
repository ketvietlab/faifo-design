import assert from 'node:assert/strict'
import { test } from 'node:test'
import { generate } from '../packages/faifo-design/src/api/index.ts'

const groups = {
  grid: [
    ['grid-cols-3', 'grid-template-columns', 'repeat(3, minmax(0, 1fr))'],
    ['grid-rows-20', 'grid-template-rows', 'repeat(20, minmax(0, 1fr))'],
    ['grid-cols-none', 'grid-template-columns', 'none'],
    ['grid-cols-subgrid', 'grid-template-columns', 'subgrid'],
    ['grid-rows-[auto_1fr]', 'grid-template-rows', 'auto 1fr'],
    ['col-span-3', 'grid-column', 'span 3 / span 3'],
    ['col-span-full', 'grid-column', '1 / -1'],
    ['row-span-2', 'grid-row', 'span 2 / span 2'],
    ['row-span-full', 'grid-row', '1 / -1'],
    ['col-auto', 'grid-column', 'auto'],
    ['col-start-4', 'grid-column-start', '4'],
    ['-col-end-2', 'grid-column-end', 'calc(2 * -1)'],
    ['row-start-2', 'grid-row-start', '2'],
    ['row-end-3', 'grid-row-end', '3'],
  ],
  'logical spacing': [
    ['ms-4', 'margin-inline-start', 'var(--faifo-space-4)'],
    ['-me-4', 'margin-inline-end', 'calc(var(--faifo-space-4) * -1)'],
    ['ps-2', 'padding-inline-start', 'var(--faifo-space-2)'],
    ['pe-(--gutter)', 'padding-inline-end', 'var(--gutter)'],
    ['start-0', 'inset-inline-start', 'var(--faifo-space-0)'],
    ['end-full', 'inset-inline-end', '100%'],
    ['inset-s-4', 'inset-inline-start', 'var(--faifo-space-4)'],
    ['inset-e-auto', 'inset-inline-end', 'auto'],
  ],
  sizing: [
    ['w-dvw', 'width', '100dvw'],
    ['w-svh', 'width', '100svh'],
    ['h-lvh', 'height', '100lvh'],
    ['h-svw', 'height', '100svw'],
    ['h-screen', 'height', '100vh'],
    ['min-w-xs', 'min-width', 'var(--faifo-container-width-xs)'],
    ['max-w-7xl', 'max-width', 'var(--faifo-container-width-7xl)'],
    ['max-w-screen-2xl', 'max-width', 'var(--faifo-container-limit-screen-2xl)'],
    ['max-w-prose', 'max-width', '65ch'],
    ['min-h-dvh', 'min-height', '100dvh'],
    ['max-h-lvw', 'max-height', '100lvw'],
    ['aspect-square', 'aspect-ratio', '1 / 1'],
    ['aspect-video', 'aspect-ratio', '16 / 9'],
    ['aspect-auto', 'aspect-ratio', 'auto'],
    ['aspect-4/3', 'aspect-ratio', '4 / 3'],
    ['aspect-[1.25]', 'aspect-ratio', '1.25'],
  ],
  'flow and alignment': [
    ['float-start', 'float', 'inline-start'],
    ['clear-end', 'clear', 'inline-end'],
    ['object-scale-down', 'object-fit', 'scale-down'],
    ['object-top-right', 'object-position', 'top right'],
    ['object-[30%_60%]', 'object-position', '30% 60%'],
    ['columns-4', 'columns', '4'],
    ['columns-xs', 'columns', 'var(--faifo-container-width-xs)'],
    ['break-before-page', 'break-before', 'page'],
    ['break-after-column', 'break-after', 'column'],
    ['break-inside-avoid-column', 'break-inside', 'avoid-column'],
    ['box-border', 'box-sizing', 'border-box'],
    ['box-content', 'box-sizing', 'content-box'],
    ['overscroll-contain', 'overscroll-behavior', 'contain'],
    ['overscroll-x-none', 'overscroll-behavior-x', 'none'],
    ['overscroll-y-auto', 'overscroll-behavior-y', 'auto'],
    ['order-first', 'order', 'calc(-infinity)'],
    ['order-last', 'order', 'calc(infinity)'],
    ['order-none', 'order', '0'],
    ['flex-1', 'flex', '1'],
    ['flex-auto', 'flex', 'auto'],
    ['flex-initial', 'flex', 'initial'],
    ['flex-none', 'flex', 'none'],
    ['grow-2', 'flex-grow', '2'],
    ['shrink-3', 'flex-shrink', '3'],
    ['place-content-between', 'place-content', 'space-between'],
    ['place-self-end-safe', 'place-self', 'safe end'],
    ['justify-items-normal', 'justify-items', 'normal'],
    ['justify-self-center-safe', 'justify-self', 'safe center'],
  ],
  'display and visibility': [
    ['inline-table', 'display', 'inline-table'],
    ['table-caption', 'display', 'table-caption'],
    ['table-cell', 'display', 'table-cell'],
    ['table-column', 'display', 'table-column'],
    ['table-column-group', 'display', 'table-column-group'],
    ['table-footer-group', 'display', 'table-footer-group'],
    ['table-header-group', 'display', 'table-header-group'],
    ['table-row', 'display', 'table-row'],
    ['table-row-group', 'display', 'table-row-group'],
    ['list-item', 'display', 'list-item'],
    ['visible', 'visibility', 'visible'],
    ['invisible', 'visibility', 'hidden'],
    ['collapse', 'visibility', 'collapse'],
    ['isolate', 'isolation', 'isolate'],
    ['isolation-auto', 'isolation', 'auto'],
  ],
  container: [
    ['container', 'width', '100%'],
    ['2xl:container', 'width', '100%'],
  ],
} as const

for (const [group, cases] of Object.entries(groups)) {
  test(`CSS API layout: ${group}`, () => {
    for (const [name, property, value] of cases) {
      assert.deepEqual(generate(name)?.declarations, { [property]: value }, name)
    }
  })
}

test('CSS API layout: size pairs and screen-reader utilities', () => {
  assert.deepEqual(generate('size-8')?.declarations, {
    width: 'var(--faifo-space-8)',
    height: 'var(--faifo-space-8)',
  })
  assert.deepEqual(generate('size-[20px]')?.declarations, { width: '20px', height: '20px' })
  for (const [name, position, size, margin, overflow, clip, whitespace] of [
    ['sr-only', 'absolute', '1px', '-1px', 'hidden', 'inset(50%)', 'nowrap'],
    ['focus:not-sr-only', 'static', 'auto', '0', 'visible', 'none', 'normal'],
  ]) {
    const rule = generate(name)
    assert.ok(rule, name)
    assert.deepEqual(rule.declarations, {
      position,
      width: size,
      height: size,
      padding: '0',
      margin,
      overflow,
      'clip-path': clip,
      'white-space': whitespace,
      ...(name === 'sr-only' && { 'border-width': '0' }),
    })
  }
})

test('CSS API layout: spacing and dividers select direct non-hidden children with a visible sibling', () => {
  const childSelector = ' > :not([hidden]):has(~ :not([hidden]))'
  const cases = [
    [
      'md:space-x-4',
      String.raw`.md\:space-x-4`,
      'margin-inline-end',
      'calc(var(--faifo-space-4) * (1 - var(--faifo-api-space-x-reverse, 0)))',
    ],
    [
      '-space-y-2',
      '.-space-y-2',
      'margin-block-start',
      'calc(calc(var(--faifo-space-2) * -1) * var(--faifo-api-space-y-reverse, 0))',
    ],
    ['space-x-reverse', '.space-x-reverse', '--faifo-api-space-x-reverse', '1'],
    [
      'divide-x',
      '.divide-x',
      'border-inline-end-width',
      'calc(var(--faifo-border-width-1) * (1 - var(--faifo-api-divide-x-reverse, 0)))',
    ],
    [
      'divide-y-4',
      '.divide-y-4',
      'border-bottom-width',
      'calc(var(--faifo-border-width-4) * (1 - var(--faifo-api-divide-y-reverse, 0)))',
    ],
    ['divide-y-reverse', '.divide-y-reverse', '--faifo-api-divide-y-reverse', '1'],
    ['divide-line', '.divide-line', 'border-color', 'var(--faifo-color-line)'],
    ['divide-dashed', '.divide-dashed', '--faifo-api-divide-style', 'dashed'],
    [
      'group-hover:focus:divide-line',
      String.raw`.group-hover\:focus\:divide-line:is(:where(.group):hover *):focus`,
      'border-color',
      'var(--faifo-color-line)',
    ],
  ]
  for (const [name, selector, property, value] of cases) {
    const rule = generate(name)
    assert.equal(rule?.selector, `:where(${selector}${childSelector})`, name)
    assert.equal(rule.declarations[property], value, name)
  }
})

test('CSS API layout: rejects unsupported named values and validates the 2xl variant', () => {
  for (const name of [
    'grid-cols-0',
    'col-start-0',
    'space-x-9',
    'ps-9',
    'size-9',
    'size-screen',
    'w-unknown',
    'max-w-8xl',
    'aspect-4/0',
    'aspect-4/3/2',
    'divide-unknown',
    'columns-0',
    'float-top',
    '3xl:container',
  ]) {
    assert.equal(generate(name), null, name)
  }
  const rule = generate('2xl:grid-cols-4')
  assert.equal(rule?.selector, String.raw`.\32 xl\:grid-cols-4`)
  assert.deepEqual(rule?.variants, [
    {
      name: '2xl',
      atRulePaths: [['@media (min-width: 96rem)']],
      query: { atRule: '@media (min-width: 96rem)', layer: 'bp-2xl', unit: 'rem', width: 96 },
    },
  ])
})
