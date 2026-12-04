import assert from 'node:assert/strict'
import { test } from 'node:test'
import { generate } from '../packages/faifo-design/src/api/index.ts'
import { staticClasses } from '../packages/faifo-design/src/api/static-classes.ts'

function check(cases: readonly (readonly [string, string, string | RegExp])[]) {
  for (const [name, property, expected] of cases) {
    const declaration = generate(name)?.declarations[property]
    if (typeof expected === 'string') assert.equal(declaration, expected, name)
    else assert.match(declaration ?? '', expected, name)
  }
}

test('directional borders and corner radii resolve logical and physical properties', () => {
  const sides = {
    t: 'top',
    r: 'right',
    b: 'bottom',
    l: 'left',
    x: 'inline',
    y: 'block',
    s: 'inline-start',
    e: 'inline-end',
  }
  for (const [key, side] of Object.entries(sides)) {
    check([
      [`border-${key}`, `border-${side}-width`, 'var(--faifo-border-width-1)'],
      [`border-${key}-line`, `border-${side}-color`, 'var(--faifo-color-line)'],
      [`border-${key}-3`, `border-${side}-width`, '3px'],
      [`border-${key}-[length:var(--width)]`, `border-${side}-width`, 'var(--width)'],
      [`border-${key}-dotted`, `border-${side}-style`, 'dotted'],
    ])
  }
  const corners = {
    t: ['top-left', 'top-right'],
    r: ['top-right', 'bottom-right'],
    b: ['bottom-right', 'bottom-left'],
    l: ['top-left', 'bottom-left'],
    s: ['start-start', 'end-start'],
    e: ['start-end', 'end-end'],
    tl: ['top-left'],
    tr: ['top-right'],
    br: ['bottom-right'],
    bl: ['bottom-left'],
    ss: ['start-start'],
    se: ['start-end'],
    ee: ['end-end'],
    es: ['end-start'],
  }
  for (const [key, corner] of Object.entries(corners)) {
    const rule = generate(`rounded-${key}-lg`)
    assert.deepEqual(
      rule?.declarations,
      Object.fromEntries(corner.map((name) => [`border-${name}-radius`, 'var(--faifo-radius-lg)'])),
    )
  }
  check([
    ['rounded-br-[13px]', 'border-bottom-right-radius', '13px'],
    ['rounded-none', 'border-radius', 'var(--faifo-radius-none)'],
    ['rounded-full', 'border-radius', 'var(--faifo-radius-full)'],
  ])
})

test('effect colors use theme tokens and slash opacity', () => {
  check([
    [
      'from-accent/50',
      '--faifo-api-gradient-from',
      'color-mix(in oklab, var(--faifo-color-accent) 50%, transparent)',
    ],
    [
      'via-ink/[0.3]',
      '--faifo-api-gradient-via',
      'color-mix(in oklab, var(--faifo-color-ink) 30%, transparent)',
    ],
    [
      'shadow-accent/50',
      '--faifo-api-shadow-color',
      'color-mix(in oklab, var(--faifo-color-accent) 50%, transparent)',
    ],
    [
      'ring-accent/40',
      '--faifo-api-ring-color',
      'color-mix(in oklab, var(--faifo-color-accent) 40%, transparent)',
    ],
    ['outline-accent/50', 'outline-color', 'color-mix(in oklab, var(--faifo-color-accent) 50%, transparent)'],
  ])
  for (const name of [
    'ring-inherit/50',
    'shadow-[initial]/50',
    'from-[unset]/50',
    'outline-[revert-layer]/50',
  ]) {
    assert.equal(generate(name), null, name)
  }
})

test('outlines, rings and shadows use independent size, color and inset slots', () => {
  check([
    ['outline', 'outline-width', '1px'],
    ['outline-3', 'outline-width', '3px'],
    ['outline-focus', 'outline-color', 'var(--faifo-color-focus)'],
    ['outline-solid', 'outline-style', 'solid'],
    ['outline-dashed', 'outline-style', 'dashed'],
    ['outline-dotted', 'outline-style', 'dotted'],
    ['outline-double', 'outline-style', 'double'],
    ['outline-none', 'outline-style', 'none'],
    ['outline-hidden', 'outline', '2px solid transparent'],
    ['outline-offset-3', 'outline-offset', '3px'],
    ['-outline-offset-2', 'outline-offset', 'calc(var(--faifo-border-width-2) * -1)'],
    ['ring', '--faifo-api-ring', /border-width-1.*color-focus-ring/],
    ['ring-2', '--faifo-api-ring', /border-width-2.*color-focus-ring/],
    ['ring-accent', '--faifo-api-ring-color', 'var(--faifo-color-accent)'],
    ['ring-inset', '--faifo-api-ring-inset', 'inset'],
    ['ring-offset-3', '--faifo-api-ring-offset-width', '3px'],
    ['ring-offset-surface', '--faifo-api-ring-offset-color', 'var(--faifo-color-surface)'],
    ['inset-ring-2', '--faifo-api-inset-ring', /^inset .*border-width-2/],
    ['inset-ring-line', '--faifo-api-inset-ring-color', 'var(--faifo-color-line)'],
    ['shadow-accent', '--faifo-api-shadow-color', 'var(--faifo-color-accent)'],
    ['shadow-md', '--faifo-api-shadow-tinted', /0 2px 4px -2px var\(--faifo-api-shadow-color\)/],
    ['inset-shadow-sm', '--faifo-api-inset-shadow', /var\(--faifo-inset-shadow-sm\)/],
    ['inset-shadow-line', '--faifo-api-inset-shadow-color', 'var(--faifo-color-line)'],
    ['drop-shadow-md', '--faifo-api-filter-drop-shadow', /drop-shadow\(.*var\(--faifo-drop-shadow-md\)/],
    ['drop-shadow-accent', '--faifo-api-drop-shadow-color', 'var(--faifo-color-accent)'],
    ['shadow-(--raised)', '--faifo-api-shadow', /var\(--raised\)/],
  ])
})

test('backgrounds distinguish colors, images, sizing, positioning and gradient stops', () => {
  check([
    ['bg-cover', 'background-size', 'cover'],
    ['bg-contain', 'background-size', 'contain'],
    ['bg-auto', 'background-size', 'auto'],
    ['bg-top-right', 'background-position', 'top right'],
    ['bg-[position:25%_50%]', 'background-position', '25% 50%'],
    ['bg-(size:--picture-size)', 'background-size', 'var(--picture-size)'],
    ['bg-repeat', 'background-repeat', 'repeat'],
    ['bg-no-repeat', 'background-repeat', 'no-repeat'],
    ['bg-repeat-x', 'background-repeat', 'repeat-x'],
    ['bg-repeat-y', 'background-repeat', 'repeat-y'],
    ['bg-repeat-round', 'background-repeat', 'round'],
    ['bg-repeat-space', 'background-repeat', 'space'],
    ['bg-fixed', 'background-attachment', 'fixed'],
    ['bg-local', 'background-attachment', 'local'],
    ['bg-scroll', 'background-attachment', 'scroll'],
    ['bg-clip-text', 'background-clip', 'text'],
    ['bg-clip-padding', 'background-clip', 'padding-box'],
    ['bg-origin-content', 'background-origin', 'content-box'],
    ['bg-blend-multiply', 'background-blend-mode', 'multiply'],
    ['mix-blend-screen', 'mix-blend-mode', 'screen'],
    ['bg-none', 'background-image', 'none'],
    ['bg-linear-to-r', 'background-image', /^linear-gradient\(to right in oklab,/],
    ['bg-linear-45', 'background-image', /^linear-gradient\(45deg in oklab,/],
    ['-bg-linear-45', 'background-image', /^linear-gradient\(calc\(45deg \* -1\) in oklab,/],
    ['bg-linear-[25deg,red_5%,yellow_60%]', 'background-image', 'linear-gradient(25deg,red 5%,yellow 60%)'],
    ['bg-radial-[at_25%_25%]', 'background-image', /^radial-gradient\(at 25% 25% in oklab,/],
    ['bg-conic-[from_15deg,red,yellow]', 'background-image', 'conic-gradient(from 15deg,red,yellow)'],
    [
      'bg-linear-[var(--angle,25deg)]',
      'background-image',
      /^linear-gradient\(var\(--angle,25deg\) in oklab,/,
    ],
    ['bg-radial', 'background-image', /^radial-gradient\(ellipse in oklab,/],
    ['bg-conic', 'background-image', /^conic-gradient\(from 0deg in oklab,/],
    ['from-accent', '--faifo-api-gradient-from', 'var(--faifo-color-accent)'],
    ['from-10%', '--faifo-api-gradient-from-position', '10%'],
    ['via-surface', '--faifo-api-gradient-via', 'var(--faifo-color-surface)'],
    ['via-[40%]', '--faifo-api-gradient-via-position', '40%'],
    ['via-none', '--faifo-api-gradient-via-stop', 'initial'],
    ['to-[color:rebeccapurple]', '--faifo-api-gradient-to', 'rebeccapurple'],
    ['to-80.5%', '--faifo-api-gradient-to-position', '80.5%'],
  ])
})

test('filter and backdrop filter compose independently', () => {
  const filters = [
    ['blur-sm', 'blur', 'blur(var(--faifo-blur-sm))'],
    ['brightness-75', 'brightness', 'brightness(75%)'],
    ['contrast-125', 'contrast', 'contrast(125%)'],
    ['grayscale', 'grayscale', 'grayscale(100%)'],
    ['hue-rotate-90', 'hue-rotate', 'hue-rotate(90deg)'],
    ['invert', 'invert', 'invert(100%)'],
    ['saturate-150', 'saturate', 'saturate(150%)'],
    ['sepia', 'sepia', 'sepia(100%)'],
  ] as const
  for (const [name, slot, value] of filters) {
    check([
      [name, `--faifo-api-filter-${slot}`, value],
      [`backdrop-${name}`, `--faifo-api-backdrop-filter-${slot}`, value],
    ])
  }
  check([
    ['blur-(--blur)', '--faifo-api-filter-blur', 'blur(var(--blur))'],
    ['-hue-rotate-30', '--faifo-api-filter-hue-rotate', 'hue-rotate(calc(30deg * -1))'],
    ['backdrop-opacity-25', '--faifo-api-backdrop-filter-opacity', 'opacity(25%)'],
    ['filter-none', 'filter', 'none'],
    ['backdrop-filter-none', 'backdrop-filter', 'none'],
    ['!blur-sm', '--faifo-api-filter-blur', 'blur(var(--faifo-blur-sm)) !important'],
  ])
})

test('existing border, background, shadow and radius values retain their meaning', () => {
  check([
    ['border-solid', 'border-style', 'solid'],
    ['border-line', 'border-color', 'var(--faifo-color-line)'],
    ['border-[length:0_0_1px]', 'border-width', '0 0 1px'],
    ['border-(--ink)', 'border-color', 'var(--ink)'],
    ['bg-surface', 'background-color', 'var(--faifo-color-surface)'],
    ['bg-[url(/sample_image.svg)]', 'background-image', 'url(/sample_image.svg)'],
    ['bg-(--paint)', 'background-color', 'var(--paint)'],
    ['shadow', 'box-shadow', /var\(--faifo-api-shadow, 0 0 transparent\)$/],
    ['shadow-md', 'box-shadow', /var\(--faifo-api-shadow, 0 0 transparent\)$/],
    ['shadow', '--faifo-api-shadow', /var\(--faifo-shadow-sm\)/],
    ['shadow-md', '--faifo-api-shadow', /var\(--faifo-shadow-md\)/],
    ['shadow-none', '--faifo-api-shadow', 'initial'],
    ['rounded-[1em]', 'border-radius', '1em'],
  ])
  for (const name of ['border-b', 'rounded-t-lg', 'ring-2', 'bg-linear-to-r', 'blur', 'backdrop-blur']) {
    assert.ok(staticClasses.has(name), name)
  }
  for (const name of ['border-b-3', 'bg-linear-45', 'via-40%', 'brightness-75']) {
    assert.ok(generate(name), name)
    assert.equal(staticClasses.has(name), false, name)
  }
})
