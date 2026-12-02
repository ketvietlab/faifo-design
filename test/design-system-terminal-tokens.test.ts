import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const css = readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8')

const color = (token: string, theme: 'light' | 'dark'): string => {
  const raw = css.match(new RegExp(`${token}: ([^;]+);`))?.[1]
  assert.ok(raw, `Missing colour token ${token}`)
  const resolved = raw.replace(/var\((--[\w-]+)\)/g, (_, name: string) => color(name, theme))
  const schemes = resolved.match(/^light-dark\((#[\da-f]+), (#[\da-f]+)\)$/)
  const value = schemes ? schemes[theme === 'light' ? 1 : 2]! : resolved
  assert.match(value, /^#[\da-f]{6}$/, `${token} must resolve to a measurable opaque colour`)
  return value
}

const luminance = (hex: string) => {
  const rgb = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255)
  const linear = rgb.map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
  return linear[0]! * 0.2126 + linear[1]! * 0.7152 + linear[2]! * 0.0722
}

const ratio = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

// The slot that is the background's own colour stays close to it, so text in that slot is faint:
// a limit of the palette, checked here so it cannot drift into the readable range unnoticed.
const background = { light: 15, dark: 0 } as const

test('design system: every terminal ANSI colour reads on the terminal background in both themes', () => {
  for (const theme of ['light', 'dark'] as const) {
    const page = color('--faifo-page-bg', theme)
    for (let index = 0; index < 16; index += 1) {
      const value = color(`--faifo-terminal-ansi-${index}`, theme)
      const contrast = ratio(value, page)
      if (index === background[theme]) {
        assert.ok(contrast < 3, `${theme}: ansi-${index} should stay close to the background`)
        continue
      }
      assert.ok(contrast >= 4.5, `${theme}: ansi-${index} ${value} on ${page} is ${contrast.toFixed(2)}:1`)
    }
  }
})

test('design system: terminal ANSI colours are sixteen distinct colours in each theme', () => {
  for (const theme of ['light', 'dark'] as const) {
    const values = Array.from({ length: 16 }, (_, index) => color(`--faifo-terminal-ansi-${index}`, theme))
    assert.equal(new Set(values).size, 16, `${theme}: ${values.join(' ')}`)
  }
  assert.doesNotMatch(css, /--faifo-terminal-ansi-16:/)
})
