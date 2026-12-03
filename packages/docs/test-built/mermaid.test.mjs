import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

/** @param {string} file */
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8')
const renderer = '/_generated/mermaid.js'
const mermaidCode = 'flowchart-v2'

test('Mermaid ships as a pinned module outside the eager docs scripts', () => {
  assert.match(JSON.parse(read('../package.json')).devDependencies.mermaid, /^\d+\.\d+\.\d+$/u)
  assert.ok(!Object.hasOwn(JSON.parse(read('../../faifo-design/package.json')).dependencies, 'mermaid'))
  assert.ok(read(`../dist${renderer}`).includes(mermaidCode), 'the separate module contains Mermaid')

  for (const [route, hasDiagram] of [
    ['button', false],
    ['help-drawer', true],
  ]) {
    const html = read(`../dist/components/${route}/index.html`)
    assert.equal(html.includes('data-ui="mermaid"'), hasDiagram)
    assert.ok(!html.includes(renderer), `${route} must not preload the renderer`)
    assert.ok(!html.includes(mermaidCode), `${route} must not inline the renderer`)

    const scripts = [...html.matchAll(/<script\b[^>]*\ssrc="([^"]+)"/gu)].map((match) =>
      read(`../dist${match[1]}`),
    )
    assert.ok(
      scripts.some((script) => script.includes(renderer)),
      'the app can find the renderer',
    )
    for (const script of scripts) {
      assert.ok(!script.includes(mermaidCode), `${route} must not bundle Mermaid in an eager script`)
    }
  }
})
