import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { build } from 'esbuild'
import * as icons from '../packages/faifo-design/src/icons/index.ts'
import {
  Icon,
  registerIcons,
  type IconData,
  type IconName,
} from '../packages/faifo-design/src/primitives/icon/index.tsx'
import { portoFaifoSymbols } from '../packages/faifo-design/src/primitives/icon/porto-faifo.generated.ts'

// No test in this file imports `faifo-design/icons/legacy`: names start unregistered here.
const exportName = (name: string) =>
  `icon${name.replace(/(?:^|-)([a-z0-9])/gu, (_, letter: string) => letter.toUpperCase())}`
const iconExports = Object.entries(icons).filter(([key]) => /^icon[A-Z0-9]/u.test(key)) as [
  string,
  IconData,
][]

test('icons: every Porto Faifo name has its own export, generated from the same geometry', () => {
  const mapping = JSON.parse(readFileSync('tools/design/porto-faifo-symbols.json', 'utf8')).primitive
  const names = Object.keys(portoFaifoSymbols) as IconName[]
  assert.deepEqual(names.slice().sort(), Object.keys(mapping).sort())
  assert.equal(iconExports.length, names.length)
  for (const name of names) {
    const own = (icons as unknown as Record<string, IconData>)[exportName(name)]
    assert.ok(own, `${name} is exported as ${exportName(name)}`)
    assert.equal(portoFaifoSymbols[name], own, `the name table points at ${exportName(name)}`)
    for (const size of [16, 20, 24] as const) assert.ok(own[size].length > 0, `${name} draws at ${size}`)
  }
})

test('icons: a name that nothing registered fails at render and says how to fix it', () => {
  assert.throws(
    () => renderToString(<Icon name="plus" />),
    (error: Error) =>
      error.message.includes('"plus"') &&
      error.message.includes("`iconPlus` from 'faifo-design/icons'") &&
      error.message.includes("'faifo-design/icons/legacy'"),
  )
})

test('icons: icon data and a registered name draw the same markup', () => {
  registerIcons({ plus: icons.iconPlus, 'arrow-down-left': icons.iconArrowDownLeft })
  for (const size of ['small', 'default', 'large'] as const) {
    assert.equal(
      renderToString(<Icon name="plus" size={size} label="Add" />),
      renderToString(<Icon icon={icons.iconPlus} size={size} label="Add" />),
    )
  }
  assert.equal(
    renderToString(<Icon icon="arrow-down-left" />),
    renderToString(<Icon icon={icons.iconArrowDownLeft} />),
  )
  // Registering a few names leaves the others unregistered.
  assert.throws(() => renderToString(<Icon name="x" />), /no icon is registered as "x"/u)
})

/** Bundles `source` against the built package as an application would, and lists the icons in it. */
const bundle = async (sources: Record<string, string>, splitting = false) => {
  const directory = mkdtempSync(join(tmpdir(), 'faifo-icons-'))
  try {
    for (const [file, source] of Object.entries(sources)) writeFileSync(join(directory, file), source)
    const result = await build({
      entryPoints: Object.keys(sources).map((file) => join(directory, file)),
      absWorkingDir: process.cwd(),
      // Resolve `faifo-design` to the built package, through its `exports` and `sideEffects`.
      nodePaths: [join(process.cwd(), 'node_modules')],
      outdir: join(directory, 'out'),
      bundle: true,
      splitting,
      format: 'esm',
      platform: 'browser',
      minify: true,
      write: false,
      logLevel: 'silent',
    })
    const files = result.outputFiles.map((file) => ({ path: file.path, text: file.text }))
    const all = files.map((file) => file.text).join('\n')
    const present = iconExports.filter(([, data]) => all.includes(data[20][0].d)).map(([key]) => key)
    return { files, present, bytes: all.length }
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

test('icons: a bundle that uses three icons holds only those three', async () => {
  const { present, bytes } = await bundle({
    'entry.mjs': `import { Icon } from 'faifo-design'
import { iconPlus, iconSearch, iconX } from 'faifo-design/icons'
export const view = [Icon({ icon: iconPlus }), Icon({ icon: iconX }), Icon({ icon: iconSearch })]`,
  })
  assert.deepEqual(present.sort(), ['iconPlus', 'iconSearch', 'iconX'])
  assert.ok(bytes < 20_000, `three icons bundle to ${bytes} bytes`)
})

test('icons: components carry only the icons they draw themselves', async () => {
  const { present } = await bundle({
    'entry.mjs': `import { Button, Notice } from 'faifo-design'
export const view = [Button({ label: 'Save' }), Notice({ tone: 'info', title: 'Saved' })]`,
  })
  // Button's selection check and Notice's four tone marks.
  assert.deepEqual(present.sort(), [
    'iconCheck',
    'iconCircleAlert',
    'iconCircleCheck',
    'iconInfo',
    'iconTriangleAlert',
  ])
})

test('icons: the HTML entry tree-shakes the same way', async () => {
  const { present } = await bundle({
    'entry.mjs': `import { Icon } from 'faifo-design/html'
import { iconPlus } from 'faifo-design/icons'
export const markup = Icon({ icon: iconPlus })`,
  })
  assert.deepEqual(present, ['iconPlus'])
})

test('icons: the legacy module registers, and bundles, every name', async () => {
  const { present } = await bundle({
    'entry.mjs': `import 'faifo-design/icons/legacy'
import { Icon } from 'faifo-design'
export const view = Icon({ name: 'plus' })`,
  })
  assert.equal(present.length, iconExports.length)
})

test('icons: entries that share components share one chunk of them', async () => {
  const { files } = await bundle(
    {
      'orders.mjs': `import { Button, Icon } from 'faifo-design'
import { iconPlus } from 'faifo-design/icons'
export const view = [Button({ label: 'New order', icon: iconPlus }), Icon({ icon: iconPlus })]`,
      'tags.mjs': `import { Button, Icon } from 'faifo-design'
import { iconPlus, iconTag } from 'faifo-design/icons'
export const view = [Button({ label: 'New tag', icon: iconPlus }), Icon({ icon: iconTag })]`,
    },
    true,
  )
  const occurrences = (text: string) =>
    files.reduce((count, file) => count + file.text.split(text).length - 1, 0)
  // The shared geometry and the shared component code each land once, in a chunk both entries import.
  assert.equal(occurrences(icons.iconPlus[20][0].d), 1)
  assert.equal(occurrences(icons.iconCheck[20][0].d), 1)
  assert.equal(occurrences('fd-action-selection'), 1)
  const chunk = files.find((file) => file.text.includes(icons.iconPlus[20][0].d))
  assert.ok(chunk && /chunk-[^/]+\.js$/u.test(chunk.path), 'the shared code is in a chunk, not an entry')
  assert.equal(occurrences(icons.iconTag[20][0].d), 1)
})
