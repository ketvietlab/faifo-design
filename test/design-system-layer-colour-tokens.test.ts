import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { test } from 'node:test'

const root = 'packages/design-system/src'
const tokens = readFileSync(join(root, 'foundations/tokens.css'), 'utf8')

const sheets = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sheets(path)
    return path.endsWith('.css') ? [path] : []
  })

// tokens.css owns the palette and the scales; the catalogue is a specimen site, not the system.
const componentSheets = sheets(root)
  .map((path) => relative(root, path))
  .filter((path) => path !== 'foundations/tokens.css' && !path.startsWith('catalogue/'))

const read = (path: string) => readFileSync(join(root, path), 'utf8')
const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

const declared = (name: string) => {
  const matches = [...tokens.matchAll(new RegExp(`^\\s*${name}: ([^;]+);`, 'gmu'))]
  assert.equal(matches.length, 1, `${name} is declared once in tokens.css`)
  return matches[0]![1]!.trim()
}

const resolveVars = (value: string): string =>
  value.replace(/var\((--[\w-]+)\)/g, (_, name: string) => resolveVars(declared(name)))

// Custom properties keep light-dark() unresolved; the using element's scheme picks a side.
const scheme = (value: string, theme: 'light' | 'dark'): string => {
  const open = value.indexOf('light-dark(')
  if (open < 0) return value
  let depth = 0
  let split = -1
  let end = -1
  for (let index = open + 'light-dark('.length; index < value.length; index += 1) {
    const char = value[index]
    if (char === '(') depth += 1
    else if (char === ')') {
      if (depth === 0) {
        end = index
        break
      }
      depth -= 1
    } else if (char === ',' && depth === 0 && split < 0) split = index
  }
  const side = theme === 'light' ? value.slice(open + 11, split) : value.slice(split + 1, end)
  return scheme(value.slice(0, open) + side.trim() + value.slice(end + 1), theme)
}

const colour = (value: string, theme: 'light' | 'dark') =>
  scheme(resolveVars(value), theme)
    .replace(/#([\da-f])([\da-f])([\da-f])\b/giu, '#$1$1$2$2$3$3')
    .toLowerCase()

const layer = (value: string) => {
  const resolved = resolveVars(value)
  const sum = resolved.match(/^calc\((-?\d+) ([+-]) (\d+)\)$/u)
  if (sum) return Number(sum[1]) + (sum[2] === '+' ? 1 : -1) * Number(sum[3])
  assert.match(resolved, /^-?\d+$/u, `${value} resolves to a number`)
  return Number(resolved)
}

test('design system: the layer scale orders menu < popover < dialog < dock < toast', () => {
  const page = ['base', 'sticky', 'menu', 'popover', 'dialog', 'dock', 'toast'].map((name) =>
    layer(`var(--kv-layer-${name})`),
  )
  assert.deepEqual(page, [0, 10, 40, 50, 100, 150, 200])
  const local = ['below', 'raised', 'overlay', 'edge'].map((name) => layer(`var(--kv-layer-local-${name})`))
  assert.deepEqual(local, [-1, 1, 2, 3])
  assert.ok(Math.max(...local) < layer('var(--kv-layer-sticky)'))
})

test('design system: deprecated --kv-z-* names stay as aliases of the layer scale', () => {
  const aliases = {
    base: 'base',
    sticky: 'sticky',
    dropdown: 'menu',
    popover: 'popover',
    modal: 'dialog',
    dock: 'dock',
    toast: 'toast',
  }
  for (const [old, current] of Object.entries(aliases))
    assert.equal(declared(`--kv-z-${old}`), `var(--kv-layer-${current})`)
  const before = { base: 0, sticky: 10, dropdown: 40, popover: 50, modal: 100, dock: 150, toast: 200 }
  for (const [old, value] of Object.entries(before)) assert.equal(layer(`var(--kv-z-${old})`), value)
})

test('design system: every converted stacking site keeps its former computed layer', () => {
  // Values in source order as they were before the scale was unified.
  const before: Record<string, number[]> = {
    'data-display/data-grid/styles.css': [1, 1],
    'data-display/matrix/styles.css': [1],
    'data-display/tree/styles.css': [1],
    'forms/upload/styles.css': [1],
    'interactions/ket-grid/styles.css': [3, 3, 1, 1, 1, 2, 2, 50],
    'interactions/ket-table/styles.css': [1, 1, 1, 1],
    'interactions/lightbox/styles.css': [110],
    'interactions/menu/styles.css': [1, 40],
    'interactions/tooltip/styles.css': [50, -1],
    'layouts/layout/styles.css': [1, 1],
    'layouts/shell/styles.css': [10, 40, 50, 100],
    'patterns/data-table/styles.css': [1, 1],
    'patterns/modal-sheet/styles.css': [100, 0, 1],
    'patterns/peek/styles.css': [50],
    'record/stage-path/styles.css': [-1],
  }
  for (const [path, values] of Object.entries(before)) {
    const now = [...withoutComments(read(path)).matchAll(/z-index: ([^;]+);/gu)].map((match) =>
      layer(match[1]!),
    )
    assert.deepEqual(now, values, path)
  }
})

test('design system: every converted colour keeps its former value in light and dark', () => {
  // Every declaration that now reads a component colour role, per sheet in source order, with the
  // value it had before: [property, light before, dark before].
  const white = 'var(--kv-ref-white)'
  const before: Record<string, [string, string, string][]> = {
    'layouts/grouped/styles.css': [
      ['--kv-page-bg', '#efeff1', 'var(--kv-ref-bg-app)'],
      ['--kv-panel-bg', '#f9f9fa', 'var(--kv-ref-surface-1)'],
      ['--kv-app-bg', '#efeff1', 'var(--kv-ref-bg-app)'],
      ['--kv-sidebar-bg', '#f7f5f5', 'var(--kv-ref-bg-sidebar)'],
      ['--kv-nav-selected', 'var(--kv-ref-primary-50)', 'var(--kv-ref-nav-selected)'],
      ['--kv-nav-selected-hover', 'var(--kv-ref-primary-100)', 'var(--kv-ref-nav-selected-hover)'],
      ['--kv-panel-bg-subtle', '#f3f3f5', 'var(--kv-ref-surface-0)'],
      ['--kv-surface-raised', '#fcfcfd', 'var(--kv-ref-surface-2)'],
      ['--kv-surface-hover', '#f0f1f3', 'var(--kv-ref-surface-3)'],
      ['--kv-panel-border', '#e2e4e8', 'var(--kv-ref-border-subtle)'],
      ['--kv-sidebar-border', '#e9e7e8', 'rgb(255 255 255 / 7%)'],
      ['--kv-table-header-bg', '#f0f1f3', '#282d34'],
      ['--kv-table-row-hover', '#f2f2f4', 'rgb(255 255 255 / 2.7%)'],
      // Dark moved with the field fill when the dark canvas and panel were lifted.
      ['--kv-input-bg-hover', '#fdfdfe', '#292f36'],
      ['--kv-interactive-hover', '#f2f2f4', 'var(--kv-ref-control-hover)'],
      ['--kv-interactive-active', '#f0f1f3', 'var(--kv-ref-control-active)'],
      ['--kv-interactive-disabled', '#f0f1f3', 'var(--kv-ref-control-disabled)'],
    ],
    'layouts/flat/styles.css': [
      ['--kv-page-bg', white, white],
      ['--kv-page-chrome-bg', white, white],
      ['--kv-page-content-bg', white, white],
      ['--kv-panel-bg', white, white],
      ['--kv-panel-bg-subtle', white, white],
      ['--kv-table-bg', white, white],
      ['--kv-table-header-bg', white, white],
      ['--kv-table-row-bg', white, white],
      ['background', white, white],
    ],
    'primitives/actions/styles.css': [
      ['--kv-accent-text', 'var(--kv-ref-primary-600)', 'var(--kv-ref-primary-600)'],
      ['background', '#fff', '#fff'],
      ['background', '#fff', '#fff'],
    ],
    'data-display/qr-code/styles.css': [
      ['background', white, white],
      ['color', 'var(--kv-ref-black)', 'var(--kv-ref-black)'],
    ],
  }
  const role =
    /(?:^|[;{\s])([\w-]+):\s*([^;{}]*var\(--kv-(?:grouped-[\w-]+|flat-bg|action-logo-(?:stage|selection)|qr-code-(?:bg|ink))\)[^;{}]*);/gmu
  for (const [path, sites] of Object.entries(before)) {
    const now = [...withoutComments(read(path)).matchAll(role)].map((match) => [match[1]!, match[2]!.trim()])
    assert.deepEqual(
      now.map(([property]) => property),
      sites.map(([property]) => property),
      `${path} reads a component colour role at exactly these declarations`,
    )
    for (const [index, [property, light, dark]] of sites.entries()) {
      const current = now[index]![1]!
      assert.equal(colour(current, 'light'), colour(light, 'light'), `${path} ${property} #${index} light`)
      assert.equal(colour(current, 'dark'), colour(dark, 'dark'), `${path} ${property} #${index} dark`)
    }
  }
})

test('design system: component CSS uses only the layer scale and semantic colour tokens', () => {
  const layer =
    /^(?:auto|inherit|initial|unset|var\(--kv-layer-[a-z-]+\)|calc\(var\(--kv-layer-[a-z-]+\) [+-] \d+\))$/u
  const offences: string[] = []
  for (const path of componentSheets) {
    const css = withoutComments(read(path))
    const at = (index: number) => `${path}:${css.slice(0, index).split('\n').length}`
    for (const match of css.matchAll(/(?<![\w-])z-index\s*:\s*([^;}]+)/giu))
      if (!layer.test(match[1]!.trim())) offences.push(`${at(match.index)} raw z-index ${match[1]!.trim()}`)
    for (const match of css.matchAll(/--kv-z-[\w-]+/gu))
      offences.push(`${at(match.index)} deprecated ${match[0]}`)
    for (const match of css.matchAll(/--kv-ref-[\w-]+/gu))
      offences.push(`${at(match.index)} palette token ${match[0]}`)
    for (const match of css.matchAll(/#[\da-f]{3,8}\b/giu))
      offences.push(`${at(match.index)} hex colour ${match[0]}`)
  }
  assert.deepEqual(offences, [])
})
