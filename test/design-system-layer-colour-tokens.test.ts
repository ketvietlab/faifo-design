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
  // value it had before: [property, light before, dark before]. The grouped lines, table bands and
  // hover fills carry the values of 0.8.6, which made them stronger.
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
      ['--faifo-surface-hover', '#e8e9ec', 'var(--faifo-ref-surface-3)'],
      ['--faifo-panel-border', '#d7d9de', 'var(--faifo-ref-border-subtle)'],
      ['--faifo-sidebar-border', '#dddbdc', 'rgb(255 255 255 / 10%)'],
      ['--faifo-table-header-bg', '#ebecef', '#2d333b'],
      ['--faifo-table-row-hover', '#eeeff1', 'rgb(255 255 255 / 4.5%)'],
      // Dark moved with the field fill when the dark canvas and panel were lifted.
      ['--faifo-input-bg-hover', '#fdfdfe', '#292f36'],
      ['--faifo-interactive-hover', '#eeeff1', 'var(--faifo-ref-control-hover)'],
      ['--faifo-interactive-active', '#e2e3e7', 'var(--faifo-ref-control-active)'],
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

// A colour with alpha is measured over the surface it is drawn on.
const over = (value: string, theme: 'light' | 'dark', base: number[] = []): number[] => {
  const resolved = colour(value, theme)
  const hex = resolved.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/u)
  if (hex) return hex.slice(1).map((part) => parseInt(part, 16))
  const rgb = resolved.match(/^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)%\)$/u)
  assert.ok(rgb && base.length === 3, `${value} resolves to a measurable colour in ${theme}: ${resolved}`)
  const alpha = Number(rgb[4]) / 100
  return base.map((part, index) => part * (1 - alpha) + Number(rgb[index + 1]) * alpha)
}

const contrast = (first: number[], second: number[]) => {
  const [light, dark] = [first, second]
    .map((rgb) => {
      const [r, g, b] = rgb.map((part) => {
        const channel = part / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      })
      return r! * 0.2126 + g! * 0.7152 + b! * 0.0722
    })
    .sort((a, b) => b - a)
  return (light! + 0.05) / (dark! + 0.05)
}

test('design system: lines and control borders stand clear of the surface they sit on', () => {
  // [line, surface, least contrast]. A field needs more than a frame: its border is all that marks it.
  const lines: [string, string, number][] = [
    ['--faifo-panel-border', '--faifo-panel-bg', 1.25],
    ['--faifo-grouped-panel-border', '--faifo-grouped-panel-bg', 1.25],
    ['--faifo-border-default', '--faifo-panel-bg', 1.45],
    ['--faifo-input-border', '--faifo-input-bg', 1.5],
  ]
  for (const theme of ['light', 'dark'] as const)
    for (const [line, surface, least] of lines) {
      const base = over(`var(${surface})`, theme)
      const ratio = contrast(over(`var(${line})`, theme, base), base)
      assert.ok(ratio >= least, `${theme}: ${line} on ${surface} is ${ratio.toFixed(2)}:1`)
    }
})

test('design system: quiet text and tone text keep AA contrast on their fills', () => {
  const surfaces = ['--faifo-panel-bg', '--faifo-surface-raised', '--faifo-grouped-panel-bg']
  const pairs: [string, string][] = [
    ...['--faifo-text-secondary', '--faifo-text-muted'].flatMap((text) =>
      [
        ...surfaces,
        '--faifo-surface-hover',
        '--faifo-table-row-hover',
        '--faifo-grouped-surface-hover',
        '--faifo-grouped-table-row-hover',
      ].map((fill): [string, string] => [text, fill]),
    ),
    ['--faifo-input-placeholder', '--faifo-input-bg'],
    ['--faifo-table-header-text', '--faifo-table-header-bg'],
    ['--faifo-table-header-text', '--faifo-grouped-table-header-bg'],
    ['--faifo-positive', '--faifo-positive-bg'],
    ['--faifo-warning', '--faifo-warning-bg'],
    ['--faifo-badge-danger-text', '--faifo-danger-bg'],
    ['--faifo-info', '--faifo-info-bg'],
  ]
  for (const theme of ['light', 'dark'] as const)
    for (const surface of surfaces)
      for (const [text, fill] of pairs) {
        const background = over(`var(${fill})`, theme, over(`var(${surface})`, theme))
        const ratio = contrast(over(`var(${text})`, theme), background)
        assert.ok(ratio >= 4.5, `${theme}: ${text} on ${fill} over ${surface} is ${ratio.toFixed(2)}:1`)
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
