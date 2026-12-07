import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToString } from '@ketvietlab/ketjs-view'
import { Icon, type IconName } from '../packages/faifo-design/src/primitives/icon/index.js'

// The commands of a message thread and its composer, named as Lucide names them.
const conversation: Partial<Record<IconName, string>> = {
  ellipsis: 'more',
  tag: 'tag',
  mail: 'mail',
  'panel-right': 'panel-right',
  pin: 'pin',
  'check-check': 'check-all',
  smile: 'smile',
  paperclip: 'attachment',
  sticker: 'sticker',
  send: 'send',
  reply: 'mail-reply',
}

test('design system: conversation symbols come from Porto Faifo Symbols at every optical size', () => {
  const mapping = JSON.parse(readFileSync('tools/design/porto-faifo-symbols.json', 'utf8')).primitive
  const drawings = new Set<string>()
  for (const [name, source] of Object.entries(conversation) as [IconName, string][]) {
    assert.equal(mapping[name], source, `${name} is drawn from the Porto Faifo symbol ${source}`)
    for (const [size, box] of [
      ['small', 16],
      ['default', 20],
      ['large', 24],
    ] as const) {
      const markup = renderToString(<Icon name={name} size={size} />)
      assert.match(markup, new RegExp(`viewBox="0 0 ${box} ${box}"`))
      assert.match(markup, /<path d="M/)
      assert.match(markup, /aria-hidden="true"/)
      drawings.add(markup)
    }
    const labeled = renderToString(<Icon name={name} size="small" label={`${name} label`} />)
    assert.match(labeled, /role="img"/)
    assert.ok(labeled.includes(`aria-label="${name} label"`))
  }
  assert.equal(drawings.size, Object.keys(conversation).length * 3, 'every symbol has its own drawing')
})
