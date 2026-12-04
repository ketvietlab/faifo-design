import assert from 'node:assert/strict'
import { test } from 'node:test'
import { extractCss } from '../packages/faifo-design/src/api/extract.ts'
import { generate } from '../packages/faifo-design/src/api/index.ts'
import { staticClasses } from '../packages/faifo-design/src/api/static-classes.ts'

const groups = {
  motion: [
    ['transition-transform', 'transition-property', 'transform, translate, scale, rotate'],
    ['transition-shadow', 'transition-property', 'box-shadow'],
    ['transition-none', 'transition-property', 'none'],
    ['duration-200', 'transition-duration', 'calc(200 * var(--faifo-duration-unit))'],
    ['delay-15', 'transition-delay', 'calc(15 * var(--faifo-duration-unit))'],
    ['ease-in-out', 'transition-timing-function', 'var(--faifo-ease-in-out)'],
    ['animate-spin', 'animation', 'var(--faifo-animation-spin)'],
    ['animate-[appear_1s]', 'animation', 'appear 1s'],
    ['animate-none', 'animation', 'none'],
  ],
  transforms: [
    ['scale-105', '--faifo-api-scale-x', '105%'],
    ['scale-105', '--faifo-api-scale-y', '105%'],
    ['scale-none', 'scale', 'none'],
    ['scale-[1_2]', 'scale', '1 2'],
    ['translate-4', '--faifo-api-translate-x', 'var(--faifo-space-4)'],
    ['translate-4', '--faifo-api-translate-y', 'var(--faifo-space-4)'],
    ['translate-1/2', '--faifo-api-translate-y', 'calc(1 / 2 * 100%)'],
    ['translate-none', 'translate', 'none'],
    ['scale-y-75', '--faifo-api-scale-y', '75%'],
    ['-rotate-12', 'rotate', 'calc(12deg * -1)'],
    ['-translate-x-4', '--faifo-api-translate-x', 'calc(var(--faifo-space-4) * -1)'],
    ['translate-y-full', '--faifo-api-translate-y', '100%'],
    ['translate-x-1/2', '--faifo-api-translate-x', 'calc(1 / 2 * 100%)'],
    ['-translate-y-2/3', '--faifo-api-translate-y', 'calc(calc(2 / 3 * 100%) * -1)'],
    ['skew-x-6', '--faifo-api-skew-x', '6deg'],
    ['origin-bottom-left', 'transform-origin', 'bottom left'],
    ['perspective-near', 'perspective', 'var(--faifo-perspective-near)'],
    ['transform-gpu', '--faifo-api-gpu', 'translateZ(0px)'],
    ['transform-none', 'transform', 'none'],
    ['transform-3d', 'transform-style', 'preserve-3d'],
    ['backface-hidden', 'backface-visibility', 'hidden'],
  ],
  interaction: [
    ['cursor-pointer', 'cursor', 'pointer'],
    ['pointer-events-auto', 'pointer-events', 'auto'],
    ['select-none', 'user-select', 'none'],
    ['resize-x', 'resize', 'horizontal'],
    ['appearance-none', 'appearance', 'none'],
    ['accent-accent', 'accent-color', 'var(--faifo-color-accent)'],
    ['accent-accent/50', 'accent-color', 'color-mix(in oklab, var(--faifo-color-accent) 50%, transparent)'],
    ['caret-current', 'caret-color', 'currentColor'],
    ['caret-accent/50', 'caret-color', 'color-mix(in oklab, var(--faifo-color-accent) 50%, transparent)'],
    ['will-change-scroll', 'will-change', 'scroll-position'],
    ['field-sizing-content', 'field-sizing', 'content'],
    ['scheme-light-dark', 'color-scheme', 'light dark'],
    ['forced-color-adjust-none', 'forced-color-adjust', 'none'],
  ],
  scroll: [
    ['scroll-smooth', 'scroll-behavior', 'smooth'],
    ['-scroll-mt-2', 'scroll-margin-top', 'calc(var(--faifo-space-2) * -1)'],
    ['scroll-px-4', 'scroll-padding-inline', 'var(--faifo-space-4)'],
    ['snap-x', 'scroll-snap-type', 'x var(--faifo-api-snap-strictness, proximity)'],
    ['snap-mandatory', '--faifo-api-snap-strictness', 'mandatory'],
    ['snap-align-none', 'scroll-snap-align', 'none'],
    ['touch-pan-x', '--faifo-api-touch-x', 'pan-x'],
    ['touch-pinch-zoom', '--faifo-api-touch-pinch', 'pinch-zoom'],
  ],
  tables: [
    ['border-collapse', 'border-collapse', 'collapse'],
    ['border-separate', 'border-collapse', 'separate'],
    ['border-spacing-2', '--faifo-api-border-spacing-x', 'var(--faifo-space-2)'],
    ['border-spacing-2', '--faifo-api-border-spacing-y', 'var(--faifo-space-2)'],
    ['border-spacing-x-4', '--faifo-api-border-spacing-x', 'var(--faifo-space-4)'],
    ['table-auto', 'table-layout', 'auto'],
    ['table-fixed', 'table-layout', 'fixed'],
    ['caption-bottom', 'caption-side', 'bottom'],
  ],
  svg: [
    ['fill-none', 'fill', 'none'],
    ['fill-accent', 'fill', 'var(--faifo-color-accent)'],
    ['fill-accent/50', 'fill', 'color-mix(in oklab, var(--faifo-color-accent) 50%, transparent)'],
    ['stroke-none', 'stroke', 'none'],
    ['stroke-accent', 'stroke', 'var(--faifo-color-accent)'],
    ['stroke-accent/50', 'stroke', 'color-mix(in oklab, var(--faifo-color-accent) 50%, transparent)'],
    ['stroke-2', 'stroke-width', '2'],
    ['stroke-[length:2px]', 'stroke-width', '2px'],
    ['stroke-[color:currentColor]', 'stroke', 'currentColor'],
  ],
  content: [
    ['content-none', '--faifo-api-content', 'none'],
    ["content-['Ready_to_ship']", '--faifo-api-content', "'Ready to ship'"],
    ['content-start', 'align-content', 'start'],
    ['contain-paint', '--faifo-api-contain-paint', 'paint'],
    ['contain-layout', '--faifo-api-contain-layout', 'layout'],
    ['contain-inline-size', '--faifo-api-contain-size', 'inline-size'],
    ['contain-strict', 'contain', 'strict'],
    ['contain-[layout_paint]', 'contain', 'layout paint'],
  ],
}

for (const [group, rows] of Object.entries(groups)) {
  test(`CSS API generates ${group} utilities`, () => {
    for (const [name, property, value] of rows) {
      assert.equal(generate(name)?.declarations[property], value, name)
    }
  })
}

test('malformed motion and interaction classes are ignored', () => {
  for (const name of [
    'delay-fast',
    'duration--200',
    'animate-slither',
    'scale-3/4',
    'translate-x-1/0',
    'accent-auto/50',
    'accent-inherit/50',
    'caret-[unset]/50',
    'fill-none/50',
    'fill-[revert-layer]/50',
    'stroke-inherit/50',
    'stroke-2/50',
    'scroll-pi-1',
    'snap-z',
    'stroke-wide',
    'content-empty',
  ]) {
    assert.equal(generate(name), null, name)
  }
})

test('static and extracted motion rules respect reduced motion', () => {
  for (const name of ['transition-colors', 'duration-200', 'animate-spin', 'hover:scale-105']) {
    assert.ok(staticClasses.has(name), name)
  }
  const css = extractCss(
    '<div class="hover:animate-spin hover:transition-opacity animate-[appear_1s] motion-reduce:animate-none group-hover:rotate-3"></div>',
  )
  assert.match(css, /@layer faifo\.api\s*\{\s*@keyframes faifo-api-spin/)
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)\{\.hover\\:animate-spin:hover/)
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)\{\.hover\\:transition-opacity:hover/)
  assert.match(css, /@media \(hover: hover\)\{@media \(prefers-reduced-motion: no-preference\)/)
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\)\{\.motion-reduce\\:animate-none\{animation:none;/,
  )
  assert.match(
    css,
    /@media \(hover: hover\)\{\.group-hover\\:rotate-3:is\(:where\(\.group\):hover \*\)\{rotate:3deg;/,
  )
})

test('animation keyframes preserve individual transforms', () => {
  const css = extractCss(
    '<div class="-translate-x-1/2 animate-bounce hover:animate-bounce rotate-45 scale-75"></div>',
  )
  assert.match(css, /@keyframes faifo-api-spin\{to\{transform:rotate\(360deg\)/)
  assert.match(css, /@keyframes faifo-api-ping\{75%,100%\{transform:scale\(2\)/)
  assert.match(css, /@keyframes faifo-api-bounce\{0%,100%\{transform:translateY\(-25%\)/)
  assert.match(css, /--faifo-api-translate-x:calc\(calc\(1 \/ 2 \* 100%\) \* -1\)/)
  assert.match(css, /rotate:45deg/)
  assert.match(css, /--faifo-api-scale-y:75%/)
})

test('axis-specific rules follow both-axis rules even when the axis value is negative', () => {
  const css = extractCss('<div class="-translate-y-1/2 translate-4 -scale-x-125 scale-75"></div>')
  assert.match(css, /translate-4\{[^}]*\}[\s\S]*-translate-y-1/)
  assert.match(css, /scale-75\{[^}]*\}[\s\S]*-scale-x-125/)
})

test('explicit motion variants supply the only preference wrapper', () => {
  for (const [variant, preference] of [
    ['motion-reduce', 'reduce'],
    ['motion-safe', 'no-preference'],
  ]) {
    const css = extractCss(`<div class="${variant}:animate-spin"></div>`)
    const wrapper = `@media (prefers-reduced-motion: ${preference})`
    assert.ok(css.includes(`${wrapper}{.${variant}\\:animate-spin{animation:var(--faifo-animation-spin);`))
    assert.equal(css.match(/@media \(prefers-reduced-motion:/g)?.length, 1)
  }
})

test('single arbitrary values compose with axis overrides while lists stay intact', () => {
  for (const [property, value, decoded, override, fallback] of [
    ['scale', '1.7', '1.7', 'scale-x-50', '1'],
    ['translate', '3px', '3px', 'translate-x-4', '0px'],
    ['border-spacing', 'calc(2px_+_1px)', 'calc(2px + 1px)', 'border-spacing-x-4', '0px'],
  ]) {
    const name = `${property}-[${value}]`
    const x = `--faifo-api-${property}-x`
    const y = `--faifo-api-${property}-y`
    assert.deepEqual(generate(name)?.declarations, {
      [x]: decoded,
      [y]: decoded,
      [property]: `var(${x}, ${fallback}) var(${y}, ${fallback})`,
    })
    const css = extractCss(`<div class="${override} ${name}"></div>`)
    const base = css.indexOf(`${y}:${decoded};`)
    assert.ok(base >= 0 && base < css.indexOf(`.${override}{`))
  }
  for (const [property, value, decoded] of [
    ['scale', '1_2', '1 2'],
    ['translate', '3px_7px', '3px 7px'],
    ['border-spacing', '2px_4px', '2px 4px'],
    ['scale', 'inherit', 'inherit'],
  ]) {
    assert.deepEqual(generate(`${property}-[${value}]`)?.declarations, { [property]: decoded })
  }
})
