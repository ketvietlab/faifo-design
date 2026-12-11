import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parseHTML } from 'linkedom'

test('the Lightbox update specimen ships its interactive island for hydration', () => {
  const html = readFileSync(new URL('../dist/components/media/index.html', import.meta.url), 'utf8')
  const { document } = parseHTML(html)
  const island = document.querySelector('deferred-island[data-island="ds-lightbox-update-demo"]')
  assert.ok(island, 'the specimen must be an island host, not escaped markup')
  assert.deepEqual(
    [...island.querySelectorAll('button[type="submit"]')].map((button) => button.getAttribute('value')),
    ['first', 'current', 'all'],
  )
})
