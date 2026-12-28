import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { Tag } from '../packages/faifo-design/src/index.ts'

const tokens = readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8')
const styles = readFileSync('packages/faifo-design/src/primitives/status/styles.css', 'utf8')
const tones = ['neutral', 'info', 'positive', 'warning', 'danger', 'purple', 'teal', 'pink'] as const

const declared = (name: string) => {
  const matches = [...tokens.matchAll(new RegExp(`^\\s*${name}: ([^;]+);`, 'gmu'))]
  assert.equal(matches.length, 1, `${name} is declared once in tokens.css`)
  return matches[0]![1]!.trim()
}

const luminance = (hex: string) => {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
}

const contrast = (first: string, second: string) => {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (light! + 0.05) / (dark! + 0.05)
}

test('design system: an outline tag keeps its markup and a solid tag states variant, tone and size', () => {
  const outline = renderToString(<Tag label="Operations" />)
  assert.doesNotMatch(outline, /data-variant|data-tone|data-size/)

  const solid = renderToString(<Tag label="Regular" variant="solid" />)
  assert.match(solid, /data-ui="tag" class="fd-tag" data-variant="solid" data-tone="neutral"/)
  assert.doesNotMatch(solid, /data-size/)

  for (const tone of tones)
    assert.match(
      renderToString(<Tag label="Regular" variant="solid" tone={tone} />),
      new RegExp(`data-variant="solid" data-tone="${tone}"`),
    )

  const small = renderToString(
    <Tag label="Regular" variant="solid" tone="positive" size="small" removeHref="/?remove=regular" />,
  )
  assert.match(small, /data-size="small"/)
  assert.match(
    small,
    /<a data-ui="tag-remove" class="fd-tag-remove" href="\/\?remove=regular" aria-label="Remove Regular"/,
  )
})

test('design system: every solid tag fill keeps 4.5:1 under the white label in both schemes', () => {
  assert.equal(declared('--faifo-tag-solid-ink'), 'var(--faifo-ref-white)')
  const ink = declared('--faifo-ref-white')
  for (const tone of tones) {
    const fill = declared(`--faifo-tag-solid-${tone}`).match(/^light-dark\((#[\da-f]{6}), (#[\da-f]{6})\)$/u)
    assert.ok(fill, `--faifo-tag-solid-${tone} is a light-dark pair of colours`)
    for (const [scheme, colour] of [
      ['light', fill[1]!],
      ['dark', fill[2]!],
    ] as const)
      assert.ok(contrast(colour, ink) >= 4.5, `${tone} in ${scheme}: ${contrast(colour, ink).toFixed(2)}:1`)
  }
})

test('design system: solid tag styles read the fill tokens and keep the remove control on the label colour', () => {
  const rule = (selector: string) => {
    const start = styles.indexOf(`${selector} {`)
    assert.ok(start >= 0, `${selector} has a rule`)
    return styles.slice(start, styles.indexOf('}', start))
  }
  const solid = ':where([data-faifo-design]) .fd-tag[data-variant="solid"]'
  assert.match(rule(solid), /background: var\(--faifo-tag-solid-neutral\);/)
  assert.match(rule(solid), /color: var\(--faifo-tag-solid-ink\);/)
  assert.match(rule(solid), /border-color: transparent;/)
  for (const tone of tones.slice(1))
    assert.match(
      rule(`${solid}[data-tone="${tone}"]`),
      new RegExp(`background: var\\(--faifo-tag-solid-${tone}\\);`),
    )
  assert.match(rule(`${solid} .fd-tag-remove`), /color: inherit;/)
  assert.match(rule(`${solid} :where(a, button):focus-visible`), /outline-color: currentcolor;/)
  assert.match(
    rule(':where([data-faifo-design]) .fd-tag[data-size="small"]'),
    /font-size: var\(--faifo-text-2xs\);/,
  )
})
