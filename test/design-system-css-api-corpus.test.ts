import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cssApiCorpus } from '../packages/docs/site/css-api-corpus.mjs'
import { generate } from '../packages/faifo-design/src/api/index.ts'

test('the CSS API generator matches the Tailwind v4 corpus', () => {
  const entries = Object.values(cssApiCorpus).flat()
  assert.ok(entries.length >= 300)
  const names = new Set<string>()

  for (const { className, status, reason } of entries) {
    assert.ok(!names.has(className), `Duplicate corpus class: ${className}`)
    names.add(className)
    assert.ok(reason.trim(), `Missing corpus reason: ${className}`)
    assert.equal(
      generate(className) !== null,
      status === 'supported',
      `${className}: expected ${status}. ${reason}`,
    )
  }
})
