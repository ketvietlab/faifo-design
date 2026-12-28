import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cssHooks, misplacedStylesheets } from '../tools/design-css-hooks.mjs'

// The reader behind the inventory's hooks per stylesheet and the governance ownership rule.

test('a stylesheet’s hooks are read from classes and attributes alike', () => {
  assert.deepEqual(cssHooks('.fd-button > .fd-icon, [data-ui="badge"] {}'), ['button', 'icon', 'badge'])
  assert.deepEqual(cssHooks('@media (width < 40rem) { .x:has(.fd-row) { & .fd-cell {} } }'), ['row', 'cell'])
  assert.deepEqual(cssHooks('.grid, .x-fd-button, a[title=".fd-tag"] {} /* .fd-badge */'), [])
})

test('governance rejects a hook selected outside a component directory, written either way', () => {
  const files: Record<string, string> = {
    '/src/patterns/stray.css': '.fd-button {}',
    '/src/forms/old.css': '[data-ui="field"] {}',
    '/src/forms/field/styles.css': '.fd-field {}',
    '/src/layouts/layouts.css': '.fd-stack {}',
    '/src/forms/plain.css': '.mine {}',
    '/src/catalogue/styles.css': '.fd-catalogue {}',
  }
  assert.deepEqual(
    misplacedStylesheets(Object.keys(files), (path) => files[path]!),
    ['/src/patterns/stray.css', '/src/forms/old.css'],
  )
})
