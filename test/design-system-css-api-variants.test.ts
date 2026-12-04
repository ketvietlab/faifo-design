import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { JSDOM, VirtualConsole } from 'jsdom'
import { extractCss } from '../packages/faifo-design/src/api/extract.ts'
import { generate } from '../packages/faifo-design/src/api/index.ts'
import { start, stop } from '../packages/faifo-design/src/api/runtime.ts'
import { buildDesignSystemCssApi } from '../tools/build-design-system-css-api.mjs'

const utility = 'p-[13px]'
const escapes = (value: string) => value.replace(/[^\w-]/g, '\\$&')
const rule = (variant: string) => generate(`${variant}:${utility}`)
const anchor = (variant: string) => `.${escapes(`${variant}:${utility}`)}`

const pseudos = [
  'focus-within',
  'first-of-type',
  'last-of-type',
  'only-of-type',
  'empty',
  'checked',
  'indeterminate',
  'default',
  'required',
  'optional',
  'valid',
  'invalid',
  'user-valid',
  'user-invalid',
  'in-range',
  'out-of-range',
  'placeholder-shown',
  'autofill',
  'read-only',
  'read-write',
  'enabled',
  'target',
  'visited',
]
const selectorCases = [
  ...pseudos.map((name) => [name, `:${name}`]),
  ['first', ':first-child'],
  ['last', ':last-child'],
  ['only', ':only-child'],
  ['odd', ':nth-child(odd)'],
  ['even', ':nth-child(even)'],
  ['open', ':is([open], :popover-open, :open)'],
  ['inert', ':is([inert], [inert] *)'],
  ['before', '::before'],
  ['after', '::after'],
  ['placeholder', '::placeholder'],
  ['file', '::file-selector-button'],
  ['first-line', '::first-line'],
  ['first-letter', '::first-letter'],
  ['backdrop', '::backdrop'],
  ['aria-expanded', '[aria-expanded="true"]'],
  ['aria-modal', '[aria-modal="true"]'],
  ['aria-[sort=ascending]', '[aria-sort="ascending"]'],
  ['data-active', '[data-active]'],
  ['data-[state=open]', '[data-state="open"]'],
  ['data-[status=partially_open_i]', '[data-status="partially open" i]'],
  ['data-[size~="Extra_Large"_i]', '[data-size~="Extra Large" i]'],
  ['nth-3', ':nth-child(3)'],
  ['nth-[2n+1]', ':nth-child(2n+1)'],
  ['nth-last-[2_of_.entry]', ':nth-last-child(2 of .entry)'],
  ['nth-of-type-3', ':nth-of-type(3)'],
  ['nth-last-of-type-[odd]', ':nth-last-of-type(odd)'],
  ['ltr', ':where(:dir(ltr), [dir="ltr"], [dir="ltr"] *)'],
  ['rtl', ':where(:dir(rtl), [dir="rtl"], [dir="rtl"] *)'],
]

for (const [variant, suffix] of selectorCases) {
  test(`CSS API variant ${variant} selects ${suffix}`, () => {
    assert.equal(rule(variant)?.selector, anchor(variant) + suffix)
  })
}

const compounds = [
  ['group-hover/menu', '&:is(:where(.group\\/menu):hover *)'],
  ['group-focus-within', '&:is(:where(.group):focus-within *)'],
  ['group-data-[state=open]', '&:is(:where(.group)[data-state="open"] *)'],
  ['group-[.is-active]', '&:is(:where(.group):is(.is-active) *)'],
  ['peer-checked/control', '&:is(:where(.peer\\/control):checked ~ *)'],
  ['in-focus', ':where(*:focus) &'],
  ['not-[.inactive]', '&:not(*:is(.inactive))'],
  ['not-hover', '&:not(*:hover)'],
  ['has-checked', '&:has(*:checked)'],
  ['has-[:focus]', '&:has(*:is(:focus))'],
  ['has-[>input:checked]', '&:has(>input:checked)'],
  ['*', ':is(& > *)'],
  ['**', ':is(& *)'],
]

for (const [variant, selector] of compounds) {
  test(`CSS API compounds ${variant}`, () => {
    assert.equal(
      rule(variant)?.selector,
      selector.replace('&', () => anchor(variant)),
    )
  })
}

const conditions = [
  ['hover', '@media (hover: hover)'],
  ['group-hover', '@media (hover: hover)'],
  ['motion-safe', '@media (prefers-reduced-motion: no-preference)'],
  ['motion-reduce', '@media (prefers-reduced-motion: reduce)'],
  ['contrast-more', '@media (prefers-contrast: more)'],
  ['contrast-less', '@media (prefers-contrast: less)'],
  ['forced-colors', '@media (forced-colors: active)'],
  ['not-forced-colors', '@media not (forced-colors: active)'],
  ['print', '@media print'],
  ['portrait', '@media (orientation: portrait)'],
  ['landscape', '@media (orientation: landscape)'],
  ['pointer-fine', '@media (pointer: fine)'],
  ['pointer-coarse', '@media (pointer: coarse)'],
  ['pointer-none', '@media (pointer: none)'],
  ['any-pointer-fine', '@media (any-pointer: fine)'],
  ['any-pointer-coarse', '@media (any-pointer: coarse)'],
  ['any-pointer-none', '@media (any-pointer: none)'],
  ['noscript', '@media (scripting: none)'],
  ['starting', '@starting-style'],
  ['supports-[display:grid]', '@supports (display:grid)'],
  ['supports-[selector(:focus-visible)]', '@supports selector(:focus-visible)'],
]

for (const [variant, atRule] of conditions) {
  test(`CSS API wraps ${variant} in ${atRule}`, () => {
    assert.deepEqual(rule(variant)?.variants[0].atRulePaths, [[atRule]])
  })
}

test('CSS API keeps every alternative for compound negation, selection and markers', () => {
  assert.deepEqual(rule('not-hover')?.alternatives, [
    {
      selector: anchor('not-hover'),
      variants: [{ name: 'not-hover', atRulePaths: [['@media not (hover: hover)']] }],
    },
  ])
  for (const variant of ['marker', 'selection']) {
    const generated = rule(variant)
    assert.equal(generated?.selector, `${anchor(variant)} *::${variant}`)
    assert.equal(generated?.alternatives?.[0].selector, `${anchor(variant)}::${variant}`)
  }
  assert.deepEqual(
    rule('marker')
      ?.alternatives?.slice(1)
      .map(({ selector }) => selector),
    [`${anchor('marker')} *::-webkit-details-marker`, `${anchor('marker')}::-webkit-details-marker`],
  )
})

test('CSS API variants combine with theme scopes and preserve generated pseudo-element content', () => {
  const variant = 'md:dark:group-hover/menu:before'
  assert.equal(
    rule(variant)?.selector,
    `${anchor(variant)}:where(:scope, :scope *):is(:where(.group\\/menu):hover *)::before`,
  )
  assert.deepEqual(
    rule(variant)?.variants.map(({ name }) => name),
    ['md', 'dark', 'group-hover/menu', 'before'],
  )
  assert.equal(rule(variant)?.declarations.content, 'var(--faifo-api-content, "")')
  assert.equal(generate("before:[content:'New']")?.declarations.content, "'New'")
  assert.deepEqual(rule('light')?.variants[0].atRulePaths, [
    [
      '@scope (:root[data-theme="light"], [data-faifo-design][data-theme="light"]) to ([data-faifo-design][data-theme="dark"])',
    ],
    [
      '@media (prefers-color-scheme: light)',
      '@scope (:root:not([data-theme="dark"])) to ([data-faifo-design][data-theme="dark"])',
    ],
  ])
})

test('CSS API content utilities set pseudo-element content and preserve alignment classes', () => {
  for (const [name, value] of [
    ["before:content-['New']", "'New'"],
    ['after:content-none', 'none'],
    ['before:content-(--label)', 'var(--label)'],
  ]) {
    assert.deepEqual(
      generate(name)?.declarations,
      {
        '--faifo-api-content': value,
        content: 'var(--faifo-api-content)',
      },
      name,
    )
  }
  assert.deepEqual(generate('content-center')?.declarations, { 'align-content': 'center' })
  assert.deepEqual(generate('content-[safe_center]')?.declarations, { 'align-content': 'safe center' })
})

test('CSS API negated theme variants match the opposite Faifo scope and preference', () => {
  for (const [variant, opposite] of [
    ['not-dark', 'light'],
    ['not-light', 'dark'],
  ]) {
    const generated = rule(variant)
    assert.equal(generated?.selector, `${anchor(variant)}:where(:scope, :scope *)`)
    assert.deepEqual(generated?.variants[0].atRulePaths, rule(opposite)?.variants[0].atRulePaths)
  }
})

test('CSS API rejects malformed variants and incompatible compounds', () => {
  for (const variant of [
    'group-before',
    'group-print',
    'group-not-hover',
    'peer-not-hover',
    'in-dark',
    'group-hover/',
    'peer-checked/a/b',
    'in-focus/name',
    'not-[>p]',
    'not-before',
    'has-[>.foo,]',
    'has-has-checked',
    'not-starting',
    'aria-[]',
    'aria-[sort=]',
    'data-[state=open]junk',
    'data-[state="open"x]',
    'data-[state=open;display:none]',
    'nth-0',
    'nth-[3n+]',
    'nth-last-of-type-[3_of_.row]',
    'supports-[]',
    'supports-[grid;display:none]',
    'any-pointer-touch',
    'focus-within:focus-within',
  ]) {
    assert.equal(rule(variant), null, variant)
  }
  for (const name of ['group', 'group/menu', 'peer/control']) {
    assert.equal(generate(name), null, name)
  }
})

test('CSS API cascades plain conditions below selector states in both importance bands', () => {
  const classes = [
    'md:focus-within:p-[8px]',
    'hover:p-[5px]',
    'md:hover:p-[7px]',
    'md:p-[2px]',
    'p-[1px]',
    'motion-reduce:p-[3px]',
    'rtl:p-[6px]',
    'has-checked:p-[4px]',
  ]
  for (const suffix of ['', '!']) {
    const markup = `<div class="${classes.map((name) => name + suffix).join(' ')}"></div>`
    const css = extractCss(markup)
    const order = [...css.matchAll(/padding:(\d+)px/g)].map(([, value]) => Number(value))
    assert.deepEqual(order, suffix ? [8, 7, 4, 5, 6, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 8, 7])
  }
})

test('CSS API runtime, extraction and prebuilding agree for the same on-demand variants', () => {
  const variants = [...selectorCases, ...compounds, ...conditions].map(([variant]) => variant)
  variants.push('selection', 'marker', 'md:dark:group-hover/menu:before', 'light', 'not-dark', 'not-light')
  const dom = new JSDOM('<main></main>', { virtualConsole: new VirtualConsole() })
  const root = dom.window.document.querySelector('main')
  assert.ok(root)
  root.classList.add(...new Set(variants.map((variant) => `${variant}:${utility}`)))
  const directory = mkdtempSync(join(tmpdir(), 'faifo-api-variants-'))
  try {
    start({ root })
    const extracted = extractCss(root.outerHTML)
    buildDesignSystemCssApi(join(directory, 'api.css'), root.classList)
    const prebuilt = readFileSync(join(directory, 'api.css'), 'utf8')
    assert.equal(root.ownerDocument.head.querySelector('style')?.textContent, extracted)
    assert.equal(prebuilt.slice(prebuilt.indexOf('\n') + 1), extracted)
  } finally {
    stop()
    dom.window.close()
    rmSync(directory, { recursive: true, force: true })
  }
})
