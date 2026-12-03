import assert from 'node:assert/strict'
import { test } from 'node:test'
import { generate } from '../packages/faifo-design/src/api/index.ts'

const declarations = [
  ['grid', 'display', 'grid'],
  ['flex', 'display', 'flex'],
  ['flex-auto', 'flex', 'auto'],
  ['flex-col', 'flex-direction', 'column'],
  ['items-center', 'align-items', 'center'],
  ['justify-between', 'justify-content', 'space-between'],
  ['grid-flow-col-dense', 'grid-auto-flow', 'column dense'],
  ['grid-cols-[1fr_2fr]', 'grid-template-columns', '1fr 2fr'],
  ['gap-x-2.5', 'column-gap', 'var(--faifo-space-2-5)'],
  ['p-4', 'padding', 'var(--faifo-space-4)'],
  ['px-2', 'padding-inline', 'var(--faifo-space-2)'],
  ['py-2', 'padding-block', 'var(--faifo-space-2)'],
  ['pt-2', 'padding-top', 'var(--faifo-space-2)'],
  ['pr-2', 'padding-right', 'var(--faifo-space-2)'],
  ['pb-2', 'padding-bottom', 'var(--faifo-space-2)'],
  ['pl-2', 'padding-left', 'var(--faifo-space-2)'],
  ['mx-auto', 'margin-inline', 'auto'],
  ['my-2', 'margin-block', 'var(--faifo-space-2)'],
  ['mt-2', 'margin-top', 'var(--faifo-space-2)'],
  ['mr-2', 'margin-right', 'var(--faifo-space-2)'],
  ['mb-2', 'margin-bottom', 'var(--faifo-space-2)'],
  ['ml-2', 'margin-left', 'var(--faifo-space-2)'],
  ['-m-4', 'margin', 'calc(var(--faifo-space-4) * -1)'],
  ['p-[13px]', 'padding', '13px'],
  ['p-(--my_gap)', 'padding', 'var(--my_gap)'],
  ['w-full', 'width', '100%'],
  ['w-screen', 'width', '100vw'],
  ['h-screen', 'height', '100vh'],
  ['h-8', 'height', 'var(--faifo-space-8)'],
  ['min-w-fit', 'min-width', 'fit-content'],
  ['max-w-16', 'max-width', 'var(--faifo-space-16)'],
  ['min-h-8', 'min-height', 'var(--faifo-space-8)'],
  ['max-h-[60vh]', 'max-height', '60vh'],
  ['w-[calc(100%-2rem)]', 'width', 'calc(100% - 2rem)'],
  ['w-[calc(var(--a_b)+1rem)]', 'width', 'calc(var(--a_b) + 1rem)'],
  ['absolute', 'position', 'absolute'],
  ['-inset-x-2', 'inset-inline', 'calc(var(--faifo-space-2) * -1)'],
  ['top-0', 'top', 'var(--faifo-space-0)'],
  ['overflow-y-auto', 'overflow-y', 'auto'],
  ['text-lg', 'font-size', 'var(--faifo-text-lg)'],
  ['text-ink-muted', 'color', 'var(--faifo-color-ink-muted)'],
  ['text-center', 'text-align', 'center'],
  ['text-[20px]', 'font-size', '20px'],
  ['text-[length:var(--size)]', 'font-size', 'var(--size)'],
  ['font-bold', 'font-weight', 'var(--faifo-weight-bold)'],
  ['leading-tight', 'line-height', 'var(--faifo-leading-tight)'],
  ['leading-sm', 'line-height', 'var(--faifo-line-sm)'],
  ['bg-surface', 'background-color', 'var(--faifo-color-surface)'],
  ['bg-[#0a0]', 'background-color', '#0a0'],
  ['bg-[url(/sample_image.svg)]', 'background-image', 'url(/sample_image.svg)'],
  ['text-(length:--size)', 'font-size', 'var(--size)'],
  ['border-(--ink)', 'border-color', 'var(--ink)'],
  ['border-(length:--width)', 'border-width', 'var(--width)'],
  ['border', 'border-width', 'var(--faifo-border-width-1)'],
  ['rounded', 'border-radius', 'var(--faifo-radius-md)'],
  ['shadow', 'box-shadow', 'var(--faifo-shadow-sm)'],
  ['border-2', 'border-width', 'var(--faifo-border-width-2)'],
  ['border-line', 'border-color', 'var(--faifo-color-line)'],
  ['border-solid', 'border-style', 'solid'],
  ['border-[3px]', 'border-width', '3px'],
  ['rounded-sm', 'border-radius', 'var(--faifo-radius-sm)'],
  ['shadow-md', 'box-shadow', 'var(--faifo-shadow-md)'],
  ['opacity-pending', 'opacity', 'var(--faifo-opacity-pending)'],
  ['z-dialog', 'z-index', 'var(--faifo-layer-dialog)'],
  ['z-[12345]', 'z-index', '12345'],
  ['z-[-2]', 'z-index', '-2'],
  ['!p-4', 'padding', 'var(--faifo-space-4) !important'],
  ['grid-cols-[[_main\\_start_]1fr]', 'grid-template-columns', '[ main_start ]1fr'],
] as const

test('CSS API emits declarations for each utility family', () => {
  for (const [name, property, value] of declarations) {
    const rule = generate(name)
    assert.equal(rule?.layer, 'faifo.api', name)
    assert.deepEqual(rule.declarations, { [property]: value }, name)
  }
})

test('CSS API escapes classes and composes state and media variants', () => {
  const selectors = [
    ['md:hover:bg-[#0a0]', String.raw`.md\:hover\:bg-\[\#0a0\]:hover`],
    [
      'group-hover:focus-visible:!p-2.5',
      String.raw`:where(.group:hover) .group-hover\:focus-visible\:\!p-2\.5:focus-visible`,
    ],
    ['focus:active:disabled:p-4', String.raw`.focus\:active\:disabled\:p-4:focus:active:disabled`],
    ['dark:bg-surface', String.raw`.dark\:bg-surface:where(:scope, :scope *)`],
    [
      'group-hover:dark:bg-surface',
      String.raw`:where(.group:hover) .group-hover\:dark\:bg-surface:where(:scope, :scope *)`,
    ],
    ['aria-expanded:p-4', String.raw`.aria-expanded\:p-4[aria-expanded="true"]`],
    ['p-(--my-gap)', String.raw`.p-\(--my-gap\)`],
    ['grid-cols-[[_😀\\_start_]1fr]', String.raw`.grid-cols-\[\[_😀\\_start_\]1fr\]`],
  ] as const
  for (const [name, selector] of selectors) assert.equal(generate(name)?.selector, selector, name)
  const responsive = [
    ['sm', '(width > 42rem)'],
    ['md', '(min-width: 48rem)'],
    ['lg', '(min-width: 64rem)'],
    ['xl', '(width > 75rem)'],
  ] as const
  for (const [name, condition] of responsive) {
    assert.deepEqual(generate(`${name}:hover:p-4`)?.variants, [
      { name, atRulePaths: [[`@media ${condition}`]] },
      { name: 'hover', atRulePaths: [] },
    ])
  }
  assert.deepEqual(generate('md:dark:bg-surface')?.variants[1], {
    name: 'dark',
    atRulePaths: [
      [
        '@scope (:root[data-theme="dark"], [data-faifo-design][data-theme="dark"]) to ([data-faifo-design][data-theme="light"])',
      ],
      [
        '@media (prefers-color-scheme: dark)',
        '@scope (:root:not([data-theme="light"])) to ([data-faifo-design][data-theme="light"])',
      ],
    ],
  })
})

test('CSS API rejects unknown classes and malformed values', () => {
  const invalid = [
    '',
    'toString',
    'constructor:p-4',
    'p-constructor',
    'p-9',
    'p-9.5',
    'text-main',
    'bg-ref-black',
    'font-heavy',
    'opacity-55',
    'z-50',
    '-order',
    'border-(size:--width)',
    'border-(image:--width)',
    '-p-4',
    '-m-auto',
    'p-4!',
    'focus:focus:p-4',
    'unknown:p-4',
    'aria-label:p-4',
    'md:',
    'hover::p-4',
    '!md:p-4',
    'p-[]',
    'p-[_]',
    'p-[13px',
    'p-[13px]]',
    'p-[13px\\]',
    'p-(x)',
    'p-(--a))',
    'p-[calc(10px]',
    'p-[13px;display:none]',
    'p-[13px!important]',
    'p-[13px/*]',
    'p-[13px}]',
    'bg-[url(</style>)]',
    'p-["13px]',
    'p-[13 px]',
    'p-[13\u0000px]',
  ]
  for (const name of invalid) assert.equal(generate(name), null, name)
})
