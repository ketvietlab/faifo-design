import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { generate as printCss, ident, parse, walk } from 'css-tree'
import { extractCss } from '../packages/faifo-design/src/api/extract.ts'
import { generate } from '../packages/faifo-design/src/api/index.ts'
import { staticClasses } from '../packages/faifo-design/src/api/static-classes.ts'
import { buildDesignSystemCssApi } from '../tools/build-design-system-css-api.mjs'

function compiledStylesheet() {
  const temporary = mkdtempSync(join(tmpdir(), 'faifo-css-api-'))
  try {
    const path = join(temporary, 'api.css')
    buildDesignSystemCssApi(path)
    return readFileSync(path, 'utf8')
  } finally {
    rmSync(temporary, { force: true, recursive: true })
  }
}

test('prebuilt rules agree with generate() for a seeded sample and representative variants', () => {
  const stylesheet = parse(compiledStylesheet())
  assert.equal(stylesheet.type, 'StyleSheet')
  const [order, variants, ...layers] = stylesheet.children.toArray()
  assert.equal(printCss(order), '@layer faifo.reset,faifo.theme,faifo.app,faifo.api,faifo.user;')
  assert.match(
    printCss(variants),
    /faifo\.api\.base,faifo\.api\.viewport-max,faifo\.api\.sm,faifo\.api\.md,faifo\.api\.lg,faifo\.api\.xl,faifo\.api\.bp-2xl,faifo\.api\.viewport-min,faifo\.api\.container-max,faifo\.api\.container-min,faifo\.api\.condition,faifo\.api\.state,/,
  )
  const rules = new Map<string, { declarations: string; layer: string; wrapper?: string }>()
  const registrations = layers.flatMap((node) =>
    node.type === 'Atrule' && node.name === 'property' && node.prelude ? [printCss(node.prelude)] : [],
  )
  assert.equal(registrations.length, new Set(registrations).size)
  for (const name of [
    'space-x-reverse',
    'space-y-reverse',
    'divide-x-reverse',
    'divide-y-reverse',
    'divide-style',
    'content',
    'filter-brightness',
    'gradient-from',
    'ring-color',
    'shadow-color',
    'translate-x',
    'snap-strictness',
  ]) {
    assert.ok(registrations.includes(`--faifo-api-${name}`), name)
  }
  for (const layer of layers) {
    if (layer.type === 'Atrule' && layer.name === 'property') continue
    assert.ok(layer.type === 'Atrule' && layer.name === 'layer' && layer.block && layer.prelude)
    const name = printCss(layer.prelude)
    if (name === 'faifo.api') continue
    for (const node of layer.block.children) {
      if (node.type === 'Rule') {
        rules.set(printCss(node.prelude), { declarations: printCss(node.block), layer: name })
      } else {
        assert.ok(node.type === 'Atrule' && node.name === 'media' && node.prelude && node.block)
        for (const rule of node.block.children) {
          // Container media rules add max-width to the same utility selector.
          if (rule.type === 'Atrule' && rule.name === 'media') continue
          assert.equal(rule.type, 'Rule')
          if (
            printCss(rule.block).startsWith('{max-width:var(--faifo-container-limit-screen-') &&
            /container\$/.test(printCss(rule.prelude))
          )
            continue
          rules.set(printCss(rule.prelude), {
            declarations: printCss(rule.block),
            layer: name,
            wrapper: printCss(node.prelude),
          })
        }
      }
    }
  }
  assert.equal(rules.get('.md\\:p-4')?.layer, 'faifo.api.md')

  assert.equal(rules.size, staticClasses.size)
  const names = [...staticClasses]
  let seed = 0xface
  const sample = Array.from({ length: 64 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return names[seed % names.length]
  })
  sample.push('sm:grid', 'md:-mx-4', 'lg:w-screen', 'xl:gap-4', 'grid-cols-3', 'space-x-4', 'divide-y-2')
  sample.push('hover:bg-surface', 'focus-within:bg-surface', 'checked:bg-surface', 'enabled:bg-surface')
  for (const name of sample) {
    const rule = generate(name)
    assert.ok(rule, name)
    const declarations = Object.entries(rule.declarations).map(([property, value]) => `${property}:${value}`)
    const wrapper =
      rule.variants[0]?.atRulePaths[0]?.[0] ??
      (rule.motion ? '@media (prefers-reduced-motion: no-preference)' : undefined)
    const actual = rules.get(printCss(parse(rule.selector, { context: 'selectorList' })))
    assert.equal(
      actual?.declarations,
      printCss(parse(`{${declarations.join(';')}}`, { context: 'block' })),
      name,
    )
    assert.equal(
      actual?.wrapper,
      wrapper && printCss(parse(wrapper.slice(7), { context: 'atrulePrelude', atrule: 'media' })),
      name,
    )
  }
  for (const name of [
    '2xl:p-2',
    'w-1/2',
    'size-1/2',
    'p-[13px]',
    'p-(--gap)',
    '!p-4',
    'md:hover:bg-surface',
    'hover:p-4',
    'sm:text-sm',
    'line-clamp-8',
    'font-stretch-75%',
    'indent-9',
    'decoration-3',
    'underline-offset-3',
  ]) {
    const rule = generate(name)
    assert.ok(rule, name)
    assert.equal(rules.has(rule.selector), false, name)
  }
})

test('the prebuilt stylesheet preserves every static class from v0.4.0', () => {
  const released = readFileSync(new URL('./fixtures/css-api-static-v0.4.0.txt', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith('#'))
  assert.equal(released.length, 4564)

  const shipped = new Set<string>()
  walk(parse(compiledStylesheet()), {
    visit: 'ClassSelector',
    enter: ({ name }) => {
      shipped.add(ident.decode(name))
    },
  })

  for (const name of released) {
    assert.ok(staticClasses.has(name), `Missing from staticClasses: ${name}`)
    assert.ok(shipped.has(name), `Missing from api.css: ${name}`)
  }
})

test('released variants ship in api.css and additional variants generate on demand', () => {
  for (const name of [
    'sm:grid',
    'md:grid-cols-subgrid',
    'lg:-mx-4',
    'xl:gap-4',
    'sm:w-screen',
    'md:relative',
    'lg:overflow-hidden',
    'hover:bg-surface',
    'focus-visible:text-accent',
    'disabled:border-transparent',
  ]) {
    assert.equal(staticClasses.has(name), true, name)
    assert.equal(extractCss(`<div class="${name}"></div>`), '', name)
  }

  for (const name of [
    'md:grid-cols-3',
    'lg:col-span-2',
    'md:space-x-4',
    'sm:divide-y-2',
    'xl:size-8',
    'md:w-dvh',
    'sm:max-w-xs',
    '2xl:p-4',
  ]) {
    const rule = generate(name)
    assert.ok(rule, name)
    assert.equal(staticClasses.has(name), false, name)
    assert.ok(extractCss(`<div class="${name}"></div>`).includes(rule.selector), name)
  }
})

test('api.css package export ships the standalone layer within the gzip budget', () => {
  const manifest = JSON.parse(
    readFileSync(new URL('../packages/faifo-design/package.json', import.meta.url), 'utf8'),
  )
  assert.equal(manifest.exports['./api.css'], './dist/api.css')
  assert.ok(gzipSync(compiledStylesheet()).length <= 64_000)
})
