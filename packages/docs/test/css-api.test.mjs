import assert from 'node:assert/strict'
import { test } from 'node:test'
import { utilities } from '../../faifo-design/src/api/utilities.ts'
import { cssApiCoverage, cssApiReference } from '../site/css-api.mjs'
import { loadSite } from '../site/site-data.mjs'

test('the Develop reference picks up a utility added to the core table', (t) => {
  assert.doesNotMatch(cssApiReference(), /css-api-test-fit/u)

  const table = /** @type {Record<string, (typeof utilities)[string]>} */ (utilities)
  table['css-api-test'] = [{ property: 'object-fit', keywords: ['fit'], arbitrary: false }]
  t.after(() => {
    delete table['css-api-test']
  })

  const site = loadSite()
  const page = site.develop.find(({ route }) => route === '/develop/css-api/')
  assert.ok(page)
  assert.deepEqual(site.problems, [])
  assert.match(page.html, /<code>object-fit<\/code><\/td><td><code>css-api-test-fit<\/code>/u)
  assert.match(page.html, /<td>Accessibility<\/td><td>Supported<\/td>/u)
  for (const platform of ['ketjs-view', 'vanilla', 'react']) {
    assert.ok(page.html.includes(`src="/_generated/examples/${platform}/css-api/preview.html"`))
  }
})

test('the CSS API coverage matrix counts newly accepted utility classes', (t) => {
  const row = /^\| Flexbox & Grid \| Partial \| (\d+) of (\d+) \|$/mu
  const before = cssApiCoverage().match(row)
  assert.ok(before)

  const table = /** @type {Record<string, (typeof utilities)[string]>} */ (utilities)
  const original = table['auto-cols']
  table['auto-cols'] = [...original, { property: 'grid-auto-columns', values: { fr: 'minmax(0, 1fr)' } }]
  t.after(() => {
    table['auto-cols'] = original
  })

  const after = cssApiCoverage().match(row)
  assert.ok(after)
  assert.equal(Number(after[1]), Number(before[1]) + 1)
  assert.equal(after[2], before[2])
})
