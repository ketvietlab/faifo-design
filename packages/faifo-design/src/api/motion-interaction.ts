import type { Utility } from './utilities.ts'
import { splitOutside } from './value.ts'

const colors = 'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke'
const transforms = 'transform, translate, scale, rotate'

function transition(value: string): Readonly<Record<string, string>> {
  return {
    'transition-property': value,
    'transition-duration': 'var(--faifo-api-duration, var(--faifo-duration-normal))',
    'transition-timing-function': 'var(--faifo-api-ease, var(--faifo-ease-default))',
  }
}

const animationNames = ['spin', 'ping', 'pulse', 'bounce']
export const apiKeyframes = `@layer faifo.api {
@keyframes faifo-api-spin{to{transform:rotate(360deg)}}
@keyframes faifo-api-ping{75%,100%{transform:scale(2);opacity:0}}
@keyframes faifo-api-pulse{50%{opacity:0.5}}
@keyframes faifo-api-bounce{0%,100%{transform:translateY(-25%);animation-timing-function:var(--faifo-ease-bounce-out)}50%{transform:none;animation-timing-function:var(--faifo-ease-bounce-in)}}
}`

export const interactionProperties = [
  'duration',
  'ease',
  'scale-x',
  'scale-y',
  'translate-x',
  'translate-y',
  'skew-x',
  'skew-y',
  'gpu',
  'border-spacing-x',
  'border-spacing-y',
  'snap-strictness',
  'touch-x',
  'touch-y',
  'touch-pinch',
  'contain-size',
  'contain-layout',
  'contain-style',
  'contain-paint',
].map((name) => `@property --faifo-api-${name}{syntax:"*";inherits:false;}`)

const keywords = (property: string, names: string, options: Partial<Utility> = {}): Utility[] => [
  { property, keywords: names.split(' '), arbitrary: false, ...options },
]
const values = (property: string, names: Utility['values'], options: Partial<Utility> = {}): Utility[] => [
  { property, values: names, ...options },
]
const fixed = (property: string, key: string, options: Partial<Utility> = {}): Utility[] => [
  { property, key, arbitrary: false, ...options },
]
const spacing = { scales: ['space'], values: { px: '1px' } } as const
const milliseconds: Partial<Utility> = {
  integer: 'nonnegative',
  transform: (value) => `calc(${value} * var(--faifo-duration-unit))`,
  motion: true,
}
const scale: Partial<Utility> = { integer: 'nonnegative', integerUnit: '%', negative: true }
const angle: Partial<Utility> = { integer: 'nonnegative', integerUnit: 'deg', negative: true }
const translate: Partial<Utility> = {
  ...spacing,
  negative: true,
  fractions: true,
  named: (key) => (key === 'full' ? '100%' : undefined),
  prebuilt: false,
}

function state(axis: string, value: string): Record<string, string> {
  return { [`--faifo-api-${axis}`]: value }
}

function slot(axis: string, fallback: string): string {
  return `var(--faifo-api-${axis}, ${fallback})`
}

function pair(property: string, axis: 'x' | 'y' | 'both', fallback: string, value: string) {
  const x = `${property}-x`
  const y = `${property}-y`
  return {
    ...(axis !== 'y' && state(x, value)),
    ...(axis !== 'x' && state(y, value)),
    [property]: `${slot(x, fallback)} ${slot(y, fallback)}`,
  }
}

function arbitraryPair(property: string, fallback: string, value: string) {
  const singleValue = splitOutside(value, ' ')?.length === 1
  return singleValue && !/^(?:none|inherit|initial|unset|revert(?:-layer)?)$/i.test(value)
    ? pair(property, 'both', fallback, value)
    : { [property]: value }
}

const containmentSlots = ['size', 'layout', 'style', 'paint'] as const
const composedContainment = containmentSlots.map((name) => slot(`contain-${name}`, ' ')).join(' ')

const compositeTransform = `${slot('gpu', ' ')} skewX(${slot('skew-x', '0deg')}) skewY(${slot('skew-y', '0deg')})`
const color: Partial<Utility> = {
  scales: ['color'],
  arbitraryHint: 'color',
  modifier: 'opacity',
  prebuilt: false,
}

const scrollEdges = {
  '': '',
  x: '-inline',
  y: '-block',
  s: '-inline-start',
  e: '-inline-end',
  bs: '-block-start',
  be: '-block-end',
  t: '-top',
  r: '-right',
  b: '-bottom',
  l: '-left',
}

const scrollSpacing = Object.fromEntries(
  (['m', 'p'] as const).flatMap((kind) =>
    Object.entries(scrollEdges).map(([suffix, edge]) => [
      `scroll-${kind}${suffix}`,
      [
        {
          ...spacing,
          property: `scroll-${kind === 'm' ? 'margin' : 'padding'}${edge}`,
          negative: kind === 'm',
          keywords: kind === 'p' ? ['auto'] : [],
          prebuilt: false,
        } satisfies Utility,
      ],
    ]),
  ),
)

const touchValues = {
  'pan-x': ['touch-x', 'pan-x'],
  'pan-left': ['touch-x', 'pan-left'],
  'pan-right': ['touch-x', 'pan-right'],
  'pan-y': ['touch-y', 'pan-y'],
  'pan-up': ['touch-y', 'pan-up'],
  'pan-down': ['touch-y', 'pan-down'],
  'pinch-zoom': ['touch-pinch', 'pinch-zoom'],
} as const
const touchAction = `${slot('touch-x', ' ')} ${slot('touch-y', ' ')} ${slot('touch-pinch', ' ')}`

export const motionInteractionUtilities = {
  transition: [
    ...values('transition-property', { none: 'none' }, { arbitrary: false }),
    {
      property: 'transition-property',
      key: `${colors}, opacity, box-shadow, ${transforms}, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events`,
      values: { all: 'all', colors, opacity: 'opacity', shadow: 'box-shadow', transform: transforms },
      declarations: transition,
      motion: true,
    },
  ],
  duration: [
    {
      ...milliseconds,
      property: 'transition-duration',
      staticKeys: ['75', '100', '150', '200', '300', '500', '700', '1000'],
      declarations: (value) => ({ ...state('duration', value), 'transition-duration': value }),
    },
    ...keywords('transition-duration', 'initial', {
      declarations: () => ({ ...state('duration', 'initial'), 'transition-duration': 'initial' }),
    }),
  ],
  delay: [{ ...milliseconds, property: 'transition-delay' }],
  ease: values(
    'transition-timing-function',
    {
      linear: 'var(--faifo-ease-linear)',
      in: 'var(--faifo-ease-in)',
      out: 'var(--faifo-ease-out)',
      'in-out': 'var(--faifo-ease-in-out)',
      initial: 'initial',
    },
    {
      declarations: (value) => ({ ...state('ease', value), 'transition-timing-function': value }),
      motion: true,
    },
  ),
  animate: [
    ...keywords('animation', 'none'),
    ...values(
      'animation',
      Object.fromEntries(animationNames.map((name) => [name, `var(--faifo-animation-${name})`])),
      {
        motion: true,
      },
    ),
  ],
  scale: [
    ...keywords('scale', 'none'),
    {
      property: 'scale',
      ...scale,
      arbitrary: false,
      staticKeys: ['100', '105'],
      declarations: (value) => pair('scale', 'both', '1', value),
    },
    {
      property: 'scale',
      negative: true,
      declarations: (value) => arbitraryPair('scale', '1', value),
    },
  ],
  'scale-x': [{ property: 'scale', ...scale, declarations: (value) => pair('scale', 'x', '1', value) }],
  'scale-y': [{ property: 'scale', ...scale, declarations: (value) => pair('scale', 'y', '1', value) }],
  rotate: [{ property: 'rotate', ...angle, keywords: ['none'] }],
  translate: [
    ...keywords('translate', 'none'),
    {
      property: 'translate',
      ...translate,
      arbitrary: false,
      declarations: (value) => pair('translate', 'both', '0px', value),
    },
    {
      property: 'translate',
      negative: true,
      declarations: (value) => arbitraryPair('translate', '0px', value),
    },
  ],
  'translate-x': [
    { property: 'translate', ...translate, declarations: (value) => pair('translate', 'x', '0px', value) },
  ],
  'translate-y': [
    { property: 'translate', ...translate, declarations: (value) => pair('translate', 'y', '0px', value) },
  ],
  skew: [
    {
      property: 'transform',
      ...angle,
      declarations: (value) => ({
        ...state('skew-x', value),
        ...state('skew-y', value),
        transform: compositeTransform,
      }),
    },
  ],
  'skew-x': [
    {
      property: 'transform',
      ...angle,
      declarations: (value) => ({ ...state('skew-x', value), transform: compositeTransform }),
    },
  ],
  'skew-y': [
    {
      property: 'transform',
      ...angle,
      declarations: (value) => ({ ...state('skew-y', value), transform: compositeTransform }),
    },
  ],
  origin: values('transform-origin', {
    center: 'center',
    top: 'top',
    'top-right': 'top right',
    right: 'right',
    'bottom-right': 'bottom right',
    bottom: 'bottom',
    'bottom-left': 'bottom left',
    left: 'left',
    'top-left': 'top left',
  }),
  perspective: values('perspective', {
    none: 'none',
    dramatic: 'var(--faifo-perspective-dramatic)',
    near: 'var(--faifo-perspective-near)',
    normal: 'var(--faifo-perspective-normal)',
    midrange: 'var(--faifo-perspective-midrange)',
    distant: 'var(--faifo-perspective-distant)',
  }),
  'perspective-origin': values('perspective-origin', {
    center: 'center',
    top: 'top',
    'top-right': 'top right',
    right: 'right',
    'bottom-right': 'bottom right',
    bottom: 'bottom',
    'bottom-left': 'bottom left',
    left: 'left',
    'top-left': 'top left',
  }),
  transform: [
    ...keywords('transform', 'none', { arbitrary: true }),
    ...values(
      'transform',
      { gpu: 'translateZ(0px)', cpu: 'translateX(0px)' },
      {
        arbitrary: false,
        declarations: (value) => ({ ...state('gpu', value), transform: compositeTransform }),
      },
    ),
    ...values('transform-style', { '3d': 'preserve-3d', flat: 'flat' }, { arbitrary: false }),
  ],
  backface: keywords('backface-visibility', 'visible hidden'),
  cursor: keywords(
    'cursor',
    'auto default pointer wait text move help not-allowed none context-menu progress cell crosshair vertical-text alias copy no-drop grab grabbing all-scroll col-resize row-resize n-resize e-resize s-resize w-resize ne-resize nw-resize se-resize sw-resize ew-resize ns-resize nesw-resize nwse-resize zoom-in zoom-out',
    { arbitrary: true },
  ),
  'pointer-events': keywords('pointer-events', 'none auto'),
  select: keywords('user-select', 'none text all auto', {
    declarations: (value) => ({ '-webkit-user-select': value, 'user-select': value }),
  }),
  resize: [
    ...fixed('resize', 'both'),
    ...values('resize', { none: 'none', x: 'horizontal', y: 'vertical' }, { arbitrary: false }),
  ],
  appearance: keywords('appearance', 'none auto'),
  accent: [{ property: 'accent-color', ...color, keywords: ['auto', 'current', 'transparent', 'inherit'] }],
  caret: [{ property: 'caret-color', ...color, keywords: ['current', 'transparent', 'inherit'] }],
  scroll: keywords('scroll-behavior', 'auto smooth'),
  ...scrollSpacing,
  snap: [
    ...keywords('scroll-snap-type', 'none'),
    ...keywords('scroll-snap-type', 'x y both', {
      declarations: (value) => ({ 'scroll-snap-type': `${value} ${slot('snap-strictness', 'proximity')}` }),
    }),
    ...keywords('--faifo-api-snap-strictness', 'mandatory proximity'),
    ...keywords('scroll-snap-align', 'start end center'),
    ...values('scroll-snap-align', { 'align-none': 'none' }, { arbitrary: false }),
    ...keywords('scroll-snap-stop', 'normal always'),
  ],
  touch: [
    ...keywords('touch-action', 'auto none manipulation'),
    ...values('touch-action', Object.fromEntries(Object.keys(touchValues).map((name) => [name, name])), {
      arbitrary: false,
      declarations: (value) => {
        const [axis, action] = touchValues[value as keyof typeof touchValues]
        return { ...state(axis, action), 'touch-action': touchAction }
      },
    }),
  ],
  'will-change': values('will-change', {
    auto: 'auto',
    scroll: 'scroll-position',
    contents: 'contents',
    transform: 'transform',
  }),
  'field-sizing': keywords('field-sizing', 'fixed content'),
  scheme: values(
    'color-scheme',
    {
      normal: 'normal',
      dark: 'dark',
      light: 'light',
      'light-dark': 'light dark',
      'only-dark': 'only dark',
      'only-light': 'only light',
    },
    { arbitrary: false },
  ),
  'forced-color-adjust': keywords('forced-color-adjust', 'auto none'),
  'border-collapse': fixed('border-collapse', 'collapse'),
  'border-separate': fixed('border-collapse', 'separate'),
  'border-spacing': [
    {
      property: 'border-spacing',
      ...spacing,
      arbitrary: false,
      prebuilt: false,
      declarations: (value) => pair('border-spacing', 'both', '0px', value),
    },
    { property: 'border-spacing', declarations: (value) => arbitraryPair('border-spacing', '0px', value) },
  ],
  'border-spacing-x': [
    {
      property: 'border-spacing',
      ...spacing,
      prebuilt: false,
      declarations: (value) => pair('border-spacing', 'x', '0px', value),
    },
  ],
  'border-spacing-y': [
    {
      property: 'border-spacing',
      ...spacing,
      prebuilt: false,
      declarations: (value) => pair('border-spacing', 'y', '0px', value),
    },
  ],
  'table-auto': fixed('table-layout', 'auto'),
  'table-fixed': fixed('table-layout', 'fixed'),
  caption: keywords('caption-side', 'top bottom'),
  fill: [{ property: 'fill', ...color, keywords: ['none', 'current', 'transparent', 'inherit'] }],
  stroke: [
    { property: 'stroke', ...color, keywords: ['none', 'current', 'transparent', 'inherit'] },
    {
      property: 'stroke-width',
      integer: 'nonnegative',
      arbitraryHint: 'number',
      arbitraryMatch: /^[-+]?(?:\d|\.\d)/,
    },
    { property: 'stroke-width', arbitraryHint: 'length' },
  ],
  contain: [
    ...keywords('contain', 'none strict content'),
    ...keywords('contain', 'size inline-size layout style paint', {
      declarations: (value) => ({
        ...state(`contain-${value === 'inline-size' ? 'size' : value}`, value),
        contain: composedContainment,
      }),
    }),
    { property: 'contain' },
  ],
} satisfies Readonly<Record<string, readonly Utility[]>>
