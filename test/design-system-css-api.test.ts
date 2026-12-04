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
      String.raw`.group-hover\:focus-visible\:\!p-2\.5:is(:where(.group):hover *):focus-visible`,
    ],
    ['focus:active:disabled:p-4', String.raw`.focus\:active\:disabled\:p-4:focus:active:disabled`],
    ['dark:bg-surface', String.raw`.dark\:bg-surface:where(:scope, :scope *)`],
    [
      'group-hover:dark:bg-surface',
      String.raw`.group-hover\:dark\:bg-surface:where(:scope, :scope *):is(:where(.group):hover *)`,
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
    assert.deepEqual(
      generate(`${name}:hover:p-4`)?.variants.map(({ name, atRulePaths }) => ({ name, atRulePaths })),
      [
        { name, atRulePaths: [[`@media ${condition}`]] },
        { name: 'hover', atRulePaths: [['@media (hover: hover)']] },
      ],
    )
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
    '!p-4!',
    'focus:focus:p-4',
    'unknown:p-4',
    'aria-:p-4',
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

test('CSS API emits arbitrary declarations and interprets each slash modifier', async (suite) => {
  const cases = [
    ['[mask-type:luminance]', { 'mask-type': 'luminance' }],
    ['[--my-var:10px]', { '--my-var': '10px' }],
    ['[color:red]', { color: 'red' }],
    [
      String.raw`[--my-var:var(--name_with_underscore,_1px)_bar\_baz]`,
      { '--my-var': 'var(--name_with_underscore, 1px) bar_baz' },
    ],
    ['w-1/2', { width: 'calc(1 / 2 * 100%)' }],
    ['size-1/2', { width: 'calc(1 / 2 * 100%)', height: 'calc(1 / 2 * 100%)' }],
    ['start-1/4', { 'inset-inline-start': 'calc(1 / 4 * 100%)' }],
    ['end-1/4', { 'inset-inline-end': 'calc(1 / 4 * 100%)' }],
    ['inset-s-1/4', { 'inset-inline-start': 'calc(1 / 4 * 100%)' }],
    ['inset-e-1/4', { 'inset-inline-end': 'calc(1 / 4 * 100%)' }],
    ['h-1/2', { height: 'calc(1 / 2 * 100%)' }],
    ['min-w-1/2', { 'min-width': 'calc(1 / 2 * 100%)' }],
    ['max-w-1/2', { 'max-width': 'calc(1 / 2 * 100%)' }],
    ['min-h-1/2', { 'min-height': 'calc(1 / 2 * 100%)' }],
    ['max-h-1/2', { 'max-height': 'calc(1 / 2 * 100%)' }],
    ['basis-2/3', { 'flex-basis': 'calc(2 / 3 * 100%)' }],
    ['inset-1/4', { inset: 'calc(1 / 4 * 100%)' }],
    ['inset-x-1/4', { 'inset-inline': 'calc(1 / 4 * 100%)' }],
    ['inset-y-1/4', { 'inset-block': 'calc(1 / 4 * 100%)' }],
    ['-top-1/4', { top: 'calc(calc(1 / 4 * 100%) * -1)' }],
    ['right-1/4', { right: 'calc(1 / 4 * 100%)' }],
    ['bottom-1/4', { bottom: 'calc(1 / 4 * 100%)' }],
    ['left-1/4', { left: 'calc(1 / 4 * 100%)' }],
    [
      'bg-surface/50',
      { 'background-color': 'color-mix(in oklab, var(--faifo-color-surface) 50%, transparent)' },
    ],
    ['bg-current/50', { 'background-color': 'color-mix(in oklab, currentColor 50%, transparent)' }],
    ['bg-transparent/50', { 'background-color': 'color-mix(in oklab, transparent 50%, transparent)' }],
    ['text-primary/[0.3]', { color: 'color-mix(in oklab, var(--faifo-color-primary) 30%, transparent)' }],
    [
      'border-accent/[33%]',
      { 'border-color': 'color-mix(in oklab, var(--faifo-color-accent) 33%, transparent)' },
    ],
    [
      'border-x/(--o)',
      { 'border-inline-color': 'color-mix(in oklab, var(--faifo-color-line) var(--o), transparent)' },
    ],
    [
      'border-x-primary/(--o)',
      { 'border-inline-color': 'color-mix(in oklab, var(--faifo-color-primary) var(--o), transparent)' },
    ],
    ['bg-[rgb(0_0_0/.5)]/50', { 'background-color': 'color-mix(in oklab, rgb(0 0 0/.5) 50%, transparent)' }],
    ['text-sm/6', { 'font-size': 'var(--faifo-text-sm)', 'line-height': 'var(--faifo-space-6)' }],
    ['text-sm/[1.2]!', { 'font-size': 'var(--faifo-text-sm) !important', 'line-height': '1.2 !important' }],
    ['hover:p-4!', { padding: 'var(--faifo-space-4) !important' }],
    ['@container', { 'container-type': 'inline-size' }],
    ['@container/card', { 'container-type': 'inline-size', 'container-name': 'card' }],
  ] as const
  for (const [name, expected] of cases) {
    await suite.test(name, () => assert.deepEqual(generate(name)?.declarations, expected))
  }
})

test('CSS API rejects opacity modifiers on CSS-wide keywords', async (suite) => {
  for (const name of [
    'decoration-inherit/50',
    'text-shadow-inherit/50',
    'divide-inherit/50',
    'bg-[color:InHeRiT]/50',
    'text-[color:initial]/50',
    'border-[color:unset]/50',
    'bg-[color:revert]/50',
    'bg-[color:revert-layer]/50',
  ]) {
    await suite.test(name, () => assert.equal(generate(name), null))
  }
})

test('CSS API escapes arbitrary selectors and composes queries left to right', async (suite) => {
  const selectors = [
    ['[&>*]:p-2', String.raw`.\[\&\>\*\]\:p-2>*`],
    ['[&:nth-child(3)]:p-2', String.raw`.\[\&\:nth-child\(3\)\]\:p-2:nth-child(3)`],
    ['hover:[&_.body]:p-2', String.raw`.hover\:\[\&_\.body\]\:p-2:hover .body`],
    ['[&>*]:hover:p-2', String.raw`.\[\&\>\*\]\:hover\:p-2>*:hover`],
    ['[&[data-name="&"]]:p-2', String.raw`.\[\&\[data-name\=\"\&\"\]\]\:p-2[data-name="&"]`],
    ['[button:hover]:p-2', String.raw`.\[button\:hover\]\:p-2:is(button:hover)`],
    ['2xl:p-2', String.raw`.\32 xl\:p-2`],
  ] as const
  for (const [name, expected] of selectors) {
    await suite.test(`selector ${name}`, () => assert.equal(generate(name)?.selector, expected))
  }

  const queries = [
    ['[@media(min-width:900px)]:p-2', ['@media (min-width:900px)']],
    ['[@supports(display:grid)]:hover:p-2', ['@supports (display:grid)', '@media (hover: hover)']],
    ['2xl:p-2', ['@media (min-width: 96rem)']],
    ['sm:p-2', ['@media (width > 42rem)']],
    ['max-sm:p-2', ['@media (width <= 42rem)']],
    ['min-md:p-2', ['@media (min-width: 48rem)']],
    ['max-md:p-2', ['@media (width < 48rem)']],
    ['xl:p-2', ['@media (width > 75rem)']],
    ['max-xl:p-2', ['@media (width <= 75rem)']],
    ['max-2xl:p-2', ['@media (width < 96rem)']],
    ['md:max-lg:p-2', ['@media (min-width: 48rem)', '@media (width < 64rem)']],
    ['min-[900px]:max-[1200px]:p-2', ['@media (width >= 900px)', '@media (width < 1200px)']],
    ['@sm:p-2', ['@container (width >= 24rem)']],
    ['@md:flex', ['@container (width >= 28rem)']],
    ['@lg:p-2', ['@container (width >= 32rem)']],
    ['@xl:p-2', ['@container (width >= 36rem)']],
    ['@2xl:p-2', ['@container (width >= 42rem)']],
    ['@sm/card:@max-lg/card:p-2', ['@container card (width >= 24rem)', '@container card (width < 32rem)']],
    [
      '@min-[475px]/card:@max-[960px]:p-2',
      ['@container card (width >= 475px)', '@container (width < 960px)'],
    ],
  ] as const
  for (const [name, expected] of queries) {
    await suite.test(`query ${name}`, () =>
      assert.deepEqual(
        generate(name)?.variants.flatMap(({ atRulePaths }) => atRulePaths.flat()),
        expected,
      ),
    )
  }
})

test('CSS API rejects malformed new syntax', () => {
  for (const name of [
    '[color:]',
    '[:red]',
    '[color:red;outline:0]',
    '[color:red]/50',
    '[color:red]:p-2',
    '[--accent:red]:p-2',
    '[&>*:p-2',
    '[&,,&]:p-2',
    '[@import(url(test))]:p-2',
    'w-1/0',
    'w-1/2/3',
    'w-[3px]/2',
    'p-4/2',
    'bg-surface/hello',
    'bg-surface/[1px]',
    'text-sm/',
    'text-sm/unknown',
    'text-center/6',
    'border-x/(--)',
    'max-3xl:p-2',
    'min-[]:p-2',
    'min-[10]:p-2',
    '@md/:flex',
    '@md/a/b:flex',
    '@container/',
    '@container/none',
    '@container/#bad',
    'hover:p-2!!',
  ])
    assert.equal(generate(name), null, name)
})
