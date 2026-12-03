import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

/** @param {string} file */
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8')

test('the site registers a pinned lazy Mermaid renderer before attaching interactions', () => {
  const app = read('../site/app.tsx')
  const registration = /configureMermaidLoader\(async \(\) => \(await import\('mermaid'\)\)\.default\)/u
  assert.match(app, registration)
  assert.ok(app.search(registration) < app.indexOf('detachRuntime = attachDesignSystemInteractions('))
  assert.doesNotMatch(app, /from ['"]mermaid['"]|import ['"]mermaid['"]/u)
  assert.match(JSON.parse(read('../package.json')).devDependencies.mermaid, /^\d+\.\d+\.\d+$/u)
  assert.ok(!Object.hasOwn(JSON.parse(read('../../faifo-design/package.json')).dependencies, 'mermaid'))
})
