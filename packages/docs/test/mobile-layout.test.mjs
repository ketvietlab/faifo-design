import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const css = readFileSync(new URL('../site/styles.css', import.meta.url), 'utf8')
const wideRule =
  /\.site\[data-layout="docs"\] \.site-main\[data-wide="true"\] \{\s*grid-column: (\d) \/ -1;/gu

test('wide docs pages start in the first grid track when the drawer replaces the sidebar', () => {
  const oneColumn = /grid-template-columns: minmax\(0, 1fr\);/u
  const phone = [...css.matchAll(/@media [^{]+\{((?:[^{}]|\{[^{}]*\})*)\}/gu)].find(([, rules]) =>
    oneColumn.test(rules),
  )
  assert.ok(phone, 'A phone breakpoint must switch the docs body to a single column')
  const [desktop, mobile] = [...css.matchAll(wideRule)]
  assert.equal(desktop?.[1], '2', 'Wide desktop pages start after the sidebar')
  assert.equal(mobile?.[1], '1', 'Wide phone pages must start on the single explicit track')
  assert.ok(phone[1].includes(mobile[0]), 'The wide span must change at the same breakpoint as the tracks')
})
