import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { test } from 'node:test'

const root = 'packages/faifo-design/src'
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
    layer(`var(--faifo-layer-${name})`),
  )
  assert.deepEqual(page, [0, 10, 40, 50, 100, 150, 200])
  const local = ['below', 'raised', 'overlay', 'edge'].map((name) =>
    layer(`var(--faifo-layer-local-${name})`),
  )
  assert.deepEqual(local, [-1, 1, 2, 3])
  assert.ok(Math.max(...local) < layer('var(--faifo-layer-sticky)'))
})

test('design system: deprecated --faifo-z-* names stay as aliases of the layer scale', () => {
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
    assert.equal(declared(`--faifo-z-${old}`), `var(--faifo-layer-${current})`)
  const before = { base: 0, sticky: 10, dropdown: 40, popover: 50, modal: 100, dock: 150, toast: 200 }
  for (const [old, value] of Object.entries(before)) assert.equal(layer(`var(--faifo-z-${old})`), value)
})

test('design system: every converted stacking site keeps its former computed layer', () => {
  // Values in source order as they were before the scale was unified.
  const before: Record<string, number[]> = {
    'data-display/data-grid/styles.css': [1, 1],
    'data-display/matrix/styles.css': [1],
    'data-display/tree/styles.css': [1],
    'forms/upload/styles.css': [1],
    'interactions/faifo-grid/styles.css': [3, 3, 1, 1, 1, 2, 2, 50],
    'interactions/faifo-table/styles.css': [1, 1, 1, 1],
    'interactions/lightbox/styles.css': [110],
    'interactions/menu/styles.css': [1, 40],
    'interactions/tooltip/styles.css': [50, -1],
    'layouts/layout/styles.css': [1, 1],
    'layouts/shell/styles.css': [2, 10, 40, 50, 100],
    'patterns/data-table/styles.css': [1, 1],
    'patterns/modal-sheet/styles.css': [100, 0, 1],
    'patterns/peek/styles.css': [50],
    'record/stage-path/styles.css': [-1],
  }
  // The sidebarless viewport launcher adds sticky at rest and dialog while open.
  const appended: Record<string, number[]> = { 'layouts/shell/styles.css': [10, 100] }
  for (const [path, values] of Object.entries(before)) {
    const now = [...withoutComments(read(path)).matchAll(/z-index: ([^;]+);/gu)].map((match) =>
      layer(match[1]!),
    )
    assert.deepEqual(now, [...values, ...(appended[path] ?? [])], path)
  }
})

test('design system: every converted colour keeps its former value in light and dark', () => {
  // Every declaration that now reads a component colour role, per sheet in source order, with the
  // value it had before: [property, light before, dark before].
  const white = 'var(--faifo-ref-white)'
  const before: Record<string, [string, string, string][]> = {
    'layouts/grouped/styles.css': [
      ['--faifo-page-bg', '#efeff1', 'var(--faifo-ref-bg-app)'],
      ['--faifo-panel-bg', '#f9f9fa', 'var(--faifo-ref-surface-1)'],
      ['--faifo-app-bg', '#efeff1', 'var(--faifo-ref-bg-app)'],
      ['--faifo-sidebar-bg', '#f7f5f5', 'var(--faifo-ref-bg-sidebar)'],
      ['--faifo-nav-selected', 'var(--faifo-ref-primary-50)', 'var(--faifo-ref-nav-selected)'],
      ['--faifo-nav-selected-hover', 'var(--faifo-ref-primary-100)', 'var(--faifo-ref-nav-selected-hover)'],
      ['--faifo-panel-bg-subtle', '#f3f3f5', 'var(--faifo-ref-surface-0)'],
      ['--faifo-surface-raised', '#fcfcfd', 'var(--faifo-ref-surface-2)'],
      ['--faifo-surface-hover', '#f0f1f3', 'var(--faifo-ref-surface-3)'],
      ['--faifo-panel-border', '#e2e4e8', 'var(--faifo-ref-border-subtle)'],
      ['--faifo-sidebar-border', '#e9e7e8', 'rgb(255 255 255 / 7%)'],
      ['--faifo-table-header-bg', '#f0f1f3', '#282d34'],
      ['--faifo-table-row-hover', '#f2f2f4', 'rgb(255 255 255 / 2.7%)'],
      // Dark moved with the field fill when the dark canvas and panel were lifted.
      ['--faifo-input-bg-hover', '#fdfdfe', '#292f36'],
      ['--faifo-interactive-hover', '#f2f2f4', 'var(--faifo-ref-control-hover)'],
      ['--faifo-interactive-active', '#f0f1f3', 'var(--faifo-ref-control-active)'],
      ['--faifo-interactive-disabled', '#f0f1f3', 'var(--faifo-ref-control-disabled)'],
    ],
    'layouts/flat/styles.css': [
      ['--faifo-page-bg', white, white],
      ['--faifo-page-chrome-bg', white, white],
      ['--faifo-page-content-bg', white, white],
      ['--faifo-panel-bg', white, white],
      ['--faifo-panel-bg-subtle', white, white],
      ['--faifo-table-bg', white, white],
      ['--faifo-table-header-bg', white, white],
      ['--faifo-table-row-bg', white, white],
      ['background', white, white],
    ],
    'primitives/actions/styles.css': [
      ['--faifo-accent-text', 'var(--faifo-ref-primary-600)', 'var(--faifo-ref-primary-600)'],
      ['background', '#fff', '#fff'],
      ['background', '#fff', '#fff'],
    ],
    'data-display/qr-code/styles.css': [
      ['background', white, white],
      ['color', 'var(--faifo-ref-black)', 'var(--faifo-ref-black)'],
    ],
  }
  const role =
    /(?:^|[;{\s])([\w-]+):\s*([^;{}]*var\(--faifo-(?:grouped-[\w-]+|flat-bg|action-logo-(?:stage|selection)|qr-code-(?:bg|ink))\)[^;{}]*);/gmu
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
    /^(?:auto|inherit|initial|unset|var\(--faifo-layer-[a-z-]+\)|calc\(var\(--faifo-layer-[a-z-]+\) [+-] \d+\))$/u
  const offences: string[] = []
  for (const path of componentSheets) {
    const css = withoutComments(read(path))
    const at = (index: number) => `${path}:${css.slice(0, index).split('\n').length}`
    for (const match of css.matchAll(/(?<![\w-])z-index\s*:\s*([^;}]+)/giu))
      if (!layer.test(match[1]!.trim())) offences.push(`${at(match.index)} raw z-index ${match[1]!.trim()}`)
    for (const match of css.matchAll(/--faifo-z-[\w-]+/gu))
      offences.push(`${at(match.index)} deprecated ${match[0]}`)
    for (const match of css.matchAll(/--faifo-ref-[\w-]+/gu))
      offences.push(`${at(match.index)} palette token ${match[0]}`)
    for (const match of css.matchAll(/#[\da-f]{3,8}\b/giu))
      offences.push(`${at(match.index)} hex colour ${match[0]}`)
  }
  assert.deepEqual(offences, [])
})
