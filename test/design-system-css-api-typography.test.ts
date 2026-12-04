import assert from 'node:assert/strict'
import { test } from 'node:test'
import { generate } from '../packages/faifo-design/src/api/index.ts'

const numeric =
  'var(--faifo-api-num-ordinal,) var(--faifo-api-num-slashed-zero,) var(--faifo-api-num-figure,) var(--faifo-api-num-spacing,) var(--faifo-api-num-fraction,)'
const cases: Record<string, ReadonlyArray<readonly [string, Record<string, string>]>> = {
  font: [
    ...['sans', 'serif', 'mono'].map(
      (name) => [`font-${name}`, { 'font-family': `var(--faifo-font-${name})` }] as const,
    ),
    ['font-(family-name:--display)', { 'font-family': 'var(--display)' }],
    ['font-[Georgia,serif]', { 'font-family': 'Georgia,serif' }],
    ['italic', { 'font-style': 'italic' }],
    ['not-italic', { 'font-style': 'normal' }],
    ...[
      ['ultra-condensed', '50%'],
      ['extra-condensed', '62.5%'],
      ['condensed', '75%'],
      ['semi-condensed', '87.5%'],
      ['normal', '100%'],
      ['semi-expanded', '112.5%'],
      ['expanded', '125%'],
      ['extra-expanded', '150%'],
      ['ultra-expanded', '200%'],
      ['75%', '75%'],
    ].map(([name, value]) => [`font-stretch-${name}`, { 'font-stretch': value }] as const),
    ['font-stretch-(--stretch)', { 'font-stretch': 'var(--stretch)' }],
    ['normal-nums', { 'font-variant-numeric': 'normal' }],
    ...[
      ['ordinal', 'ordinal'],
      ['slashed-zero', 'slashed-zero'],
      ['figure', 'lining-nums'],
      ['figure', 'oldstyle-nums'],
      ['spacing', 'proportional-nums'],
      ['spacing', 'tabular-nums'],
      ['fraction', 'diagonal-fractions'],
      ['fraction', 'stacked-fractions'],
    ].map(
      ([slot, value]) =>
        [value, { 'font-variant-numeric': numeric, [`--faifo-api-num-${slot}`]: value }] as const,
    ),
    ['antialiased', { '-webkit-font-smoothing': 'antialiased', '-moz-osx-font-smoothing': 'grayscale' }],
    ['subpixel-antialiased', { '-webkit-font-smoothing': 'auto', '-moz-osx-font-smoothing': 'auto' }],
  ],
  spacing: [
    ...['tighter', 'tight', 'normal', 'wide', 'wider', 'widest'].map(
      (name) => [`tracking-${name}`, { 'letter-spacing': `var(--faifo-tracking-${name})` }] as const,
    ),
    ['tracking-[.08em]', { 'letter-spacing': '.08em' }],
    ['tracking-(--tracking)', { 'letter-spacing': 'var(--tracking)' }],
    ['indent-4', { 'text-indent': 'var(--faifo-space-4)' }],
    ['indent-9', { 'text-indent': 'calc(var(--faifo-space-1) * 9)' }],
    ['-indent-4', { 'text-indent': 'calc(var(--faifo-space-4) * -1)' }],
    ['indent-px', { 'text-indent': '1px' }],
    ['-indent-px', { 'text-indent': 'calc(1px * -1)' }],
    ['indent-[50%]', { 'text-indent': '50%' }],
    ...['baseline', 'top', 'middle', 'bottom', 'text-top', 'text-bottom', 'sub', 'super'].map(
      (value) => [`align-${value}`, { 'vertical-align': value }] as const,
    ),
    ['align-[.2em]', { 'vertical-align': '.2em' }],
  ],
  case: [
    ['uppercase', { 'text-transform': 'uppercase' }],
    ['lowercase', { 'text-transform': 'lowercase' }],
    ['capitalize', { 'text-transform': 'capitalize' }],
    ['normal-case', { 'text-transform': 'none' }],
  ],
  wrapping: [
    ['truncate', { overflow: 'hidden', 'text-overflow': 'ellipsis', 'white-space': 'nowrap' }],
    ['text-ellipsis', { 'text-overflow': 'ellipsis' }],
    ['text-clip', { 'text-overflow': 'clip' }],
    ...[
      ['line-clamp-2', '2'],
      ['line-clamp-17', '17'],
      ['line-clamp-(--lines)', 'var(--lines)'],
      ['line-clamp-[5]', '5'],
    ].map(
      ([name, value]) =>
        [
          name,
          {
            overflow: 'hidden',
            display: '-webkit-box',
            '-webkit-box-orient': 'vertical',
            '-webkit-line-clamp': value,
          },
        ] as const,
    ),
    [
      'line-clamp-none',
      {
        overflow: 'visible',
        display: 'block',
        '-webkit-box-orient': 'horizontal',
        '-webkit-line-clamp': 'unset',
      },
    ],
    [
      'md:!line-clamp-2',
      {
        overflow: 'hidden !important',
        display: '-webkit-box !important',
        '-webkit-box-orient': 'vertical !important',
        '-webkit-line-clamp': '2 !important',
      },
    ],
    ...['normal', 'nowrap', 'pre', 'pre-line', 'pre-wrap', 'break-spaces'].map(
      (value) => [`whitespace-${value}`, { 'white-space': value }] as const,
    ),
    ['break-normal', { 'word-break': 'normal' }],
    ['break-words', { 'overflow-wrap': 'break-word' }],
    ['break-all', { 'word-break': 'break-all' }],
    ['break-keep', { 'word-break': 'keep-all' }],
    ...['normal', 'break-word', 'anywhere'].map(
      (value) => [`wrap-${value}`, { 'overflow-wrap': value }] as const,
    ),
    ...['wrap', 'nowrap', 'balance', 'pretty'].map(
      (value) => [`text-${value}`, { 'text-wrap': value }] as const,
    ),
    ...['none', 'manual', 'auto'].map((value) => [`hyphens-${value}`, { hyphens: value }] as const),
  ],
  decoration: [
    ...['underline', 'overline', 'line-through'].map(
      (value) => [value, { 'text-decoration-line': value }] as const,
    ),
    ['no-underline', { 'text-decoration-line': 'none' }],
    ...['solid', 'double', 'dotted', 'dashed', 'wavy'].map(
      (value) => [`decoration-${value}`, { 'text-decoration-style': value }] as const,
    ),
    ['decoration-accent', { 'text-decoration-color': 'var(--faifo-color-accent)' }],
    [
      'decoration-accent/50',
      { 'text-decoration-color': 'color-mix(in oklab, var(--faifo-color-accent) 50%, transparent)' },
    ],
    [
      'decoration-ink/50',
      { 'text-decoration-color': 'color-mix(in oklab, var(--faifo-color-ink) 50%, transparent)' },
    ],
    ['decoration-(color:--rule)', { 'text-decoration-color': 'var(--rule)' }],
    ['decoration-2', { 'text-decoration-thickness': 'var(--faifo-decoration-thickness-2)' }],
    ['decoration-3', { 'text-decoration-thickness': '3px' }],
    ['decoration-[.25rem]', { 'text-decoration-thickness': '.25rem' }],
    ['decoration-(length:--width)', { 'text-decoration-thickness': 'var(--width)' }],
    ['decoration-auto', { 'text-decoration-thickness': 'auto' }],
    ['decoration-from-font', { 'text-decoration-thickness': 'from-font' }],
    ['underline-offset-2', { 'text-underline-offset': 'var(--faifo-underline-offset-2)' }],
    ['underline-offset-3', { 'text-underline-offset': '3px' }],
    ['-underline-offset-2', { 'text-underline-offset': 'calc(var(--faifo-underline-offset-2) * -1)' }],
    ['underline-offset-auto', { 'text-underline-offset': 'auto' }],
    ['underline-offset-(--offset)', { 'text-underline-offset': 'var(--offset)' }],
  ],
  lists: [
    ...['none', 'disc', 'decimal'].map((value) => [`list-${value}`, { 'list-style-type': value }] as const),
    ...['inside', 'outside'].map((value) => [`list-${value}`, { 'list-style-position': value }] as const),
    ['list-[lower-roman]', { 'list-style-type': 'lower-roman' }],
    ['list-image-none', { 'list-style-image': 'none' }],
    ['list-image-[url(/list_marker.svg)]', { 'list-style-image': 'url(/list_marker.svg)' }],
    ['list-image-(--marker)', { 'list-style-image': 'var(--marker)' }],
  ],
  shadows: [
    ...['2xs', 'xs', 'sm', 'md', 'lg'].map(
      (value) =>
        [
          `text-shadow-${value}`,
          {
            'text-shadow': `var(--faifo-text-shadow-${value}) var(--faifo-api-text-shadow-color, var(--faifo-text-shadow-color-default))`,
          },
        ] as const,
    ),
    ['text-shadow-none', { 'text-shadow': 'none' }],
    ['text-shadow-accent', { '--faifo-api-text-shadow-color': 'var(--faifo-color-accent)' }],
    [
      'text-shadow-accent/50',
      { '--faifo-api-text-shadow-color': 'color-mix(in oklab, var(--faifo-color-accent) 50%, transparent)' },
    ],
    [
      'text-shadow-ink/50',
      { '--faifo-api-text-shadow-color': 'color-mix(in oklab, var(--faifo-color-ink) 50%, transparent)' },
    ],
    ['text-shadow-[0_1px_2px_currentColor]', { 'text-shadow': '0 1px 2px currentColor' }],
    ['text-shadow-(--label-shadow)', { 'text-shadow': 'var(--label-shadow)' }],
  ],
  'existing text, font and leading resolution': [
    ['text-accent', { color: 'var(--faifo-color-accent)' }],
    ['text-sm', { 'font-size': 'var(--faifo-text-sm)' }],
    ['text-center', { 'text-align': 'center' }],
    ['text-[12px]', { 'font-size': '12px' }],
    ['text-(--label-color)', { color: 'var(--label-color)' }],
    ['font-medium', { 'font-weight': 'var(--faifo-weight-medium)' }],
    ['font-[550]', { 'font-weight': '550' }],
    ['font-[bold]', { 'font-weight': 'bold' }],
    ['font-(--emphasis)', { 'font-weight': 'var(--emphasis)' }],
    ['leading-tight', { 'line-height': 'var(--faifo-leading-tight)' }],
    ['leading-sm', { 'line-height': 'var(--faifo-line-sm)' }],
  ],
}

for (const [group, examples] of Object.entries(cases)) {
  test(`CSS API typography resolves ${group}`, () => {
    for (const [name, declarations] of examples) {
      assert.deepEqual(generate(name)?.declarations, declarations, name)
    }
  })
}

test('CSS API rejects unmatched typography modifiers', () => {
  for (const name of [
    'font-fantasy',
    'font-stretch-75',
    'font-stretch-compact',
    'italic-oblique',
    'tabular-nums-2',
    'tracking-widestest',
    'indent-auto',
    'align-center',
    'uppercase-first',
    'truncate-2',
    'line-clamp-0',
    '-line-clamp-2',
    'line-clamp-2.5',
    'whitespace-collapse',
    'wrap-pretty',
    'hyphens-disabled',
    'decoration-thick',
    'decoration-2.5',
    '-underline-offset-auto',
    'list-number',
    'list-image-disc',
    'text-shadow-xl',
  ]) {
    assert.equal(generate(name), null, name)
  }
})
