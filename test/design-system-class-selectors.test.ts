import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as csstree from 'css-tree'
import { renderToString } from '@faifoapp/ketjs-view'
import { parseHTML } from 'linkedom'
import { generate } from '../packages/faifo-design/src/api/index.ts'
import { CataloguePage } from '../packages/faifo-design/src/catalogue/index.tsx'
import { migrateMarkup } from '../packages/faifo-design/src/codemod/classes.ts'
import { HOOK_CLASS_PREFIX, hookClass } from '../packages/faifo-design/src/contract/hook-class.ts'

// Since 0.9 the stylesheets select components by their `fd-` class. These tests hold the three
// sides of that: no selector goes back to the attribute, no element with a hook lacks its class,
// and no class of the design system is also a utility of the CSS API.

const SOURCE = 'packages/faifo-design/src'
const files = (pattern: string) => globSync(pattern, { cwd: SOURCE }).sort()
const read = (file: string) => readFileSync(`${SOURCE}/${file}`, 'utf8')

const selectorsOf = (css: string) => {
  const attributes: string[] = []
  const classes: string[] = []
  csstree.walk(csstree.parse(css, { parseValue: false }), (node) => {
    if (node.type === 'AttributeSelector' && node.name.name.toLowerCase() === 'data-ui')
      attributes.push(csstree.generate(node))
    if (node.type === 'ClassSelector') classes.push(csstree.ident.decode(node.name))
  })
  return { attributes, classes }
}

const stylesheets = files('**/*.css').map((file) => ({ file, ...selectorsOf(read(file)) }))

test('no stylesheet of the design system selects a component by data-ui', () => {
  assert.ok(stylesheets.length > 50)
  assert.deepEqual(
    stylesheets.flatMap(({ file, attributes }) => attributes.map((selector) => `${file}: ${selector}`)),
    [],
  )
  // The reader sees the selector it guards against.
  assert.deepEqual(selectorsOf(':where([DATA-UI^="x"]) .fd-y {}').attributes, ['[DATA-UI^="x"]'])
})

/** `data-ui` written without its class, as the codemod reads the source. */
const missingClass = (source: string) => {
  // The package types its spreads, and none of them carries a class.
  const options = { isHook: () => true, dynamic: true, spreadsWithoutClass: true }
  const result = migrateMarkup(source, options)
  return [...(result.changes ? [`${result.changes} element(s)`] : []), ...result.manual.map((m) => m.text)]
}

test('every data-ui the package writes comes with its class', () => {
  const sources = files('**/*.{ts,tsx,js}').filter(
    (file) => !/^(?:codemod|contract|api)\/|^migrate-classes|\.d\.ts$/u.test(file),
  )
  assert.ok(sources.length > 100)
  assert.deepEqual(
    sources.flatMap((file) => missingClass(read(file)).map((problem) => `${file}: ${problem}`)),
    [],
  )
  for (const source of ['<div data-ui="x" />', "el.dataset.ui = 'x'", "const a = { 'data-ui': 'x' }"])
    assert.notDeepEqual(missingClass(source), [], source)
})

/** The elements of a rendered page whose `data-ui` has no class to match. */
const unclassed = (html: string) =>
  [...parseHTML(`<html><body>${html}</body></html>`).document.querySelectorAll('[data-ui]')].flatMap(
    (element) => {
      const hook = element.getAttribute('data-ui')!
      return element.classList.contains(hookClass(hook)) ? [] : [hook]
    },
  )

test('every rendered element of the catalogue carries the class of its hook', () => {
  const html = [
    renderToString(CataloguePage({ mode: 'all' })),
    renderToString(CataloguePage({ mode: 'primitives' })),
  ].join('')
  assert.ok(html.split('data-ui="').length > 1000)
  assert.deepEqual([...new Set(unclassed(html))], [])
  assert.deepEqual(unclassed('<b data-ui="badge" class="fd-tag"></b>'), ['badge'])
})

test('no class of the design system is a utility of the CSS API', () => {
  const classes = new Set(stylesheets.flatMap((sheet) => sheet.classes))
  const components = [...classes].filter((name) => name.startsWith(HOOK_CLASS_PREFIX))
  assert.ok(components.length > 500)
  assert.deepEqual(
    components.filter((name) => generate(name) !== null),
    [],
  )
  // Without the prefix some would be.
  assert.ok(components.some((name) => generate(name.slice(HOOK_CLASS_PREFIX.length)) !== null))
  // The generated api.css names no class of the design system either.
  assert.deepEqual(
    files('api/**/*.css').flatMap((file) =>
      selectorsOf(read(file)).classes.filter((n) => n.startsWith('fd-')),
    ),
    [],
  )
})
