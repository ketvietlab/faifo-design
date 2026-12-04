import { interactionProperties, motionInteractionUtilities } from './motion-interaction.ts'
import { backgroundRows, effectUtilities, shadowRows } from './effects.ts'
import { tokenScales } from './tokens.generated.ts'

export type Utility = {
  readonly property: string
  readonly scales?: readonly (keyof typeof tokenScales)[]
  readonly keywords?: readonly string[]
  readonly negative?: boolean
  readonly prebuilt?: false
  readonly motion?: true
  readonly fractions?: boolean
  readonly modifierKey?: string
  readonly modifier?: 'opacity' | 'line-height' | 'container-name'
  readonly arbitrary?: boolean
  readonly arbitraryHint?: string
  readonly arbitraryMatch?: RegExp
  readonly key?: string
  readonly values?: Readonly<Record<string, string>>
  readonly numeric?: 'px' | '%' | 'deg' | 'percent-suffix'
  readonly integer?: 'positive' | 'nonnegative' | 'signed'
  readonly ratio?: boolean
  readonly staticKeys?: readonly string[]
  readonly integerUnit?: string
  readonly transformArbitrary?: boolean
  readonly transform?: (value: string) => string
  readonly declarations?: (value: string) => Readonly<Record<string, string>>
  readonly selectorSuffix?: string
  readonly container?: boolean
  readonly named?: (key: string) => string | undefined
  readonly scaleValue?: (value: string) => string
  readonly extra?: Readonly<Record<string, string>>
}

const spacing = ['space'] as const
const length = /^[-+]?(?:\d|\.\d)|^(?:calc|min|max|clamp)\(/i

const betweenChildren = ' > :not([hidden]):has(~ :not([hidden]))'
const viewportSizes = Object.fromEntries(
  ['dvw', 'dvh', 'svw', 'svh', 'lvw', 'lvh'].map((unit) => [unit, `100${unit}`]),
)
const sizeValues = { ...viewportSizes, px: '1px' }
const widthSizes = { ...sizeValues, screen: '100vw' }
const heightSizes = { ...sizeValues, screen: '100vh' }
const intrinsicSizes = ['full', 'min', 'max', 'fit']
const widthScale = ['space', 'containerWidth'] as const
const insets = { scales: spacing, negative: true, keywords: ['auto', 'full'] }
const contentAlignment = { 'center-safe': 'safe center', 'end-safe': 'safe end' }
const breakEdges = ['auto', 'avoid', 'all', 'avoid-page', 'page', 'left', 'right', 'column']
const overflowModes = ['auto', 'contain', 'none']
const siblingDirections = {
  'space-x': ['margin-inline-start', 'margin-inline-end'],
  'space-y': ['margin-block-start', 'margin-block-end'],
  'divide-x': ['border-inline-start-width', 'border-inline-end-width'],
  'divide-y': ['border-top-width', 'border-bottom-width'],
} as const

export const siblingReverseProperties = Object.keys(siblingDirections).map(
  (name) => `--faifo-api-${name}-reverse`,
)

function siblings(name: keyof typeof siblingDirections, options: Partial<Utility>): readonly Utility[] {
  const [start, end] = siblingDirections[name]
  const reverse = `--faifo-api-${name}-reverse`
  const factor = `var(${reverse}, 0)`
  return [
    {
      ...options,
      property: start,
      selectorSuffix: betweenChildren,
      declarations: (value) => ({
        ...(name.startsWith('divide') && {
          [start.replace(/-width$/, '-style')]: 'var(--faifo-api-divide-style, solid)',
          [end.replace(/-width$/, '-style')]: 'var(--faifo-api-divide-style, solid)',
        }),
        [start]: `calc(${value} * ${factor})`,
        [end]: `calc(${value} * (1 - ${factor}))`,
      }),
    },
    { property: reverse, values: { reverse: '1' }, arbitrary: false, selectorSuffix: betweenChildren },
  ]
}

const gridCounts = Array.from({ length: 12 }, (_, index) => String(index + 1))
const gridTrack: Partial<Utility> = {
  staticKeys: gridCounts,
  keywords: ['none', 'subgrid'],
  integer: 'positive',
  transform: (value) => `repeat(${value}, minmax(0, 1fr))`,
}
const gridSpan: Partial<Utility> = {
  transformArbitrary: true,
  staticKeys: gridCounts,
  values: { full: '1 / -1' },
  integer: 'positive',
  transform: (value) => `span ${value} / span ${value}`,
}
const gridLine = { keywords: ['auto'], integer: 'positive', negative: true } as const
const screenReaderOnly = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: '0',
  margin: '-1px',
  overflow: 'hidden',
  'clip-path': 'inset(50%)',
  'white-space': 'nowrap',
  'border-width': '0',
}
const screenReaderVisible = {
  position: 'static',
  width: 'auto',
  height: 'auto',
  padding: '0',
  margin: '0',
  overflow: 'visible',
  'clip-path': 'none',
  'white-space': 'normal',
}
const decimal = /^(?:0|[1-9]\d*)(?:\.\d+)?$/
const integer = /^(?:0|[1-9]\d*)$/
const fixed = (property: string, key: string, extra?: Utility['extra']): readonly Utility[] => [
  { property, key, extra, arbitrary: false },
]
const numericSlots = ['ordinal', 'slashed-zero', 'figure', 'spacing', 'fraction']
const textShadowColor = '--faifo-api-text-shadow-color'

// Unset typography slots use the consuming utility's var() fallback.
export const apiPropertyRules = [
  ...siblingReverseProperties.map(
    (property) => `@property ${property}{syntax:"<number>";inherits:false;initial-value:0;}`,
  ),
  '@property --faifo-api-divide-style{syntax:"*";inherits:false;initial-value:solid;}',
  '@property --faifo-api-content{syntax:"*";inherits:false;initial-value:"";}',
  ...[...numericSlots.map((slot) => `--faifo-api-num-${slot}`), textShadowColor].map(
    (property) => `@property ${property}{syntax:"*";inherits:false}`,
  ),
  ...interactionProperties,
].join('\n')

const numericValue = numericSlots.map((slot) => `var(--faifo-api-num-${slot},)`).join(' ')
const numeric = (slot: string, feature: string) =>
  fixed('font-variant-numeric', numericValue, { [`--faifo-api-num-${slot}`]: feature })

// A class resolves by its longest matching prefix. For shared prefixes, row order
// decides which scales and arbitrary value types take priority.
export const utilities: Readonly<Record<string, readonly Utility[]>> = {
  '@container': [
    { property: 'container-type', key: 'inline-size', arbitrary: false, modifier: 'container-name' },
  ],
  flex: [
    { property: 'display', key: 'flex', arbitrary: false },
    { property: 'flex', keywords: ['auto', 'initial', 'none'], integer: 'nonnegative', staticKeys: ['1'] },
  ],
  'inline-flex': [{ property: 'display', key: 'inline-flex' }],
  grid: [{ property: 'display', key: 'grid' }],
  'inline-grid': [{ property: 'display', key: 'inline-grid' }],
  block: [{ property: 'display', key: 'block' }],
  inline: [{ property: 'display', key: 'inline' }],
  'inline-block': [{ property: 'display', key: 'inline-block' }],
  contents: [{ property: 'display', key: 'contents' }],
  'flow-root': [{ property: 'display', key: 'flow-root' }],
  table: [{ property: 'display', key: 'table' }],
  ...Object.fromEntries(
    [
      'inline-table',
      'table-caption',
      'table-cell',
      'table-column',
      'table-column-group',
      'table-footer-group',
      'table-header-group',
      'table-row',
      'table-row-group',
      'list-item',
    ].map((key) => [key, [{ property: 'display', key, arbitrary: false }]]),
  ),
  visible: [{ property: 'visibility', key: 'visible', arbitrary: false }],
  invisible: [{ property: 'visibility', key: 'hidden', arbitrary: false }],
  collapse: [{ property: 'visibility', key: 'collapse', arbitrary: false }],
  isolate: [{ property: 'isolation', key: 'isolate', arbitrary: false }],
  'isolation-auto': [{ property: 'isolation', key: 'auto', arbitrary: false }],
  hidden: [{ property: 'display', key: 'none' }],
  'flex-row': [{ property: 'flex-direction', key: 'row' }],
  'flex-row-reverse': [{ property: 'flex-direction', key: 'row-reverse' }],
  'flex-col': [{ property: 'flex-direction', key: 'column' }],
  'flex-col-reverse': [{ property: 'flex-direction', key: 'column-reverse' }],
  'flex-wrap': [{ property: 'flex-wrap', key: 'wrap' }],
  'flex-wrap-reverse': [{ property: 'flex-wrap', key: 'wrap-reverse' }],
  'flex-nowrap': [{ property: 'flex-wrap', key: 'nowrap' }],
  grow: [{ property: 'flex-grow', key: '1', integer: 'nonnegative', staticKeys: ['0'] }],
  shrink: [{ property: 'flex-shrink', key: '1', integer: 'nonnegative', staticKeys: ['0'] }],
  basis: [{ property: 'flex-basis', scales: spacing, fractions: true, keywords: ['auto', 'full'] }],
  order: [
    { property: 'order', key: '0', arbitrary: false },
    {
      property: 'order',
      integer: 'signed',
      negative: true,
      values: { first: 'calc(-infinity)', last: 'calc(infinity)', none: '0' },
    },
  ],
  items: [{ property: 'align-items', keywords: ['start', 'end', 'center', 'baseline', 'stretch'] }],
  self: [{ property: 'align-self', keywords: ['auto', 'start', 'end', 'center', 'baseline', 'stretch'] }],
  justify: [
    {
      property: 'justify-content',
      keywords: ['start', 'end', 'center', 'between', 'around', 'evenly', 'stretch'],
    },
  ],
  content: [
    {
      property: 'content',
      values: { none: 'none' },
      declarations: (value) => ({ '--faifo-api-content': value, content: 'var(--faifo-api-content)' }),
    },
    {
      property: 'align-content',
      arbitraryMatch:
        /^(?:(?:safe |unsafe )?(?:start|end|center|flex-start|flex-end)|(?:first |last )?baseline|space-between|space-around|space-evenly|stretch)$/,
      keywords: ['start', 'end', 'center', 'between', 'around', 'evenly', 'stretch'],
    },
  ],
  'place-items': [{ property: 'place-items', keywords: ['start', 'end', 'center', 'stretch'] }],
  'place-content': [
    {
      property: 'place-content',
      keywords: ['start', 'end', 'center', 'between', 'around', 'evenly', 'baseline', 'stretch'],
      values: contentAlignment,
    },
  ],
  'place-self': [
    {
      property: 'place-self',
      keywords: ['auto', 'start', 'end', 'center', 'stretch'],
      values: contentAlignment,
    },
  ],
  'justify-items': [
    {
      property: 'justify-items',
      keywords: ['start', 'end', 'center', 'stretch', 'normal'],
      values: contentAlignment,
    },
  ],
  'justify-self': [
    {
      property: 'justify-self',
      keywords: ['auto', 'center', 'stretch'],
      values: { ...contentAlignment, start: 'flex-start', end: 'flex-end', 'end-safe': 'safe flex-end' },
    },
  ],
  'grid-cols': [{ property: 'grid-template-columns', ...gridTrack }],
  'grid-rows': [{ property: 'grid-template-rows', ...gridTrack }],
  'grid-flow': [{ property: 'grid-auto-flow', keywords: ['row', 'col', 'dense', 'row-dense', 'col-dense'] }],
  'auto-cols': [{ property: 'grid-auto-columns', keywords: ['auto', 'min', 'max'] }],
  'auto-rows': [{ property: 'grid-auto-rows', keywords: ['auto', 'min', 'max'] }],
  col: [{ property: 'grid-column', ...gridLine }],
  'col-span': [{ property: 'grid-column', ...gridSpan }],
  row: [{ property: 'grid-row', ...gridLine }],
  'row-span': [{ property: 'grid-row', ...gridSpan }],
  'col-start': [{ property: 'grid-column-start', ...gridLine }],
  'col-end': [{ property: 'grid-column-end', ...gridLine }],
  'row-start': [{ property: 'grid-row-start', ...gridLine }],
  'row-end': [{ property: 'grid-row-end', ...gridLine }],
  gap: [{ property: 'gap', scales: spacing }],
  'gap-x': [{ property: 'column-gap', scales: spacing }],
  'gap-y': [{ property: 'row-gap', scales: spacing }],
  p: [{ property: 'padding', scales: spacing }],
  px: [{ property: 'padding-inline', scales: spacing }],
  py: [{ property: 'padding-block', scales: spacing }],
  pt: [{ property: 'padding-top', scales: spacing }],
  pr: [{ property: 'padding-right', scales: spacing }],
  pb: [{ property: 'padding-bottom', scales: spacing }],
  pl: [{ property: 'padding-left', scales: spacing }],
  ps: [{ property: 'padding-inline-start', scales: spacing }],
  pe: [{ property: 'padding-inline-end', scales: spacing }],
  m: [{ property: 'margin', scales: spacing, negative: true, keywords: ['auto'] }],
  mx: [{ property: 'margin-inline', scales: spacing, negative: true, keywords: ['auto'] }],
  my: [{ property: 'margin-block', scales: spacing, negative: true, keywords: ['auto'] }],
  mt: [{ property: 'margin-top', scales: spacing, negative: true, keywords: ['auto'] }],
  mr: [{ property: 'margin-right', scales: spacing, negative: true, keywords: ['auto'] }],
  mb: [{ property: 'margin-bottom', scales: spacing, negative: true, keywords: ['auto'] }],
  ml: [{ property: 'margin-left', scales: spacing, negative: true, keywords: ['auto'] }],
  ms: [{ property: 'margin-inline-start', ...insets, keywords: ['auto'] }],
  me: [{ property: 'margin-inline-end', ...insets, keywords: ['auto'] }],
  'space-x': siblings('space-x', { scales: spacing, negative: true, values: { px: '1px' } }),
  'space-y': siblings('space-y', { scales: spacing, negative: true, values: { px: '1px' } }),
  'divide-x': siblings('divide-x', {
    scales: ['border'],
    key: '1',
    integer: 'nonnegative',
    integerUnit: 'px',
    staticKeys: ['4', '8'],
  }),
  'divide-y': siblings('divide-y', {
    scales: ['border'],
    key: '1',
    integer: 'nonnegative',
    integerUnit: 'px',
    staticKeys: ['4', '8'],
  }),
  divide: [
    {
      property: 'border-color',
      scales: ['color'],
      keywords: ['transparent', 'current', 'inherit'],
      arbitraryHint: 'color',
      modifier: 'opacity',
      selectorSuffix: betweenChildren,
    },
    {
      property: 'border-style',
      keywords: ['solid', 'dashed', 'dotted', 'double', 'none'],
      arbitrary: false,
      selectorSuffix: betweenChildren,
      declarations: (value) => ({ '--faifo-api-divide-style': value }),
    },
  ],
  container: [{ property: 'width', key: '100%', arbitrary: false, container: true }],
  size: [
    {
      property: 'width',
      scales: spacing,
      fractions: true,
      keywords: ['auto', ...intrinsicSizes],
      values: sizeValues,
      declarations: (value) => ({ width: value, height: value }),
    },
  ],
  w: [
    {
      property: 'width',
      scales: widthScale,
      fractions: true,
      keywords: ['auto', ...intrinsicSizes],
      values: widthSizes,
    },
  ],
  h: [
    {
      property: 'height',
      scales: spacing,
      fractions: true,
      keywords: ['auto', ...intrinsicSizes],
      values: heightSizes,
    },
  ],
  'min-w': [
    {
      property: 'min-width',
      scales: widthScale,
      fractions: true,
      keywords: ['auto', ...intrinsicSizes],
      values: widthSizes,
    },
  ],
  'max-w': [
    {
      property: 'max-width',
      scales: [...widthScale, 'containerScreen'],
      fractions: true,
      keywords: ['none', ...intrinsicSizes],
      values: { ...widthSizes, prose: '65ch' },
    },
  ],
  'min-h': [
    {
      property: 'min-height',
      scales: spacing,
      fractions: true,
      keywords: ['auto', ...intrinsicSizes],
      values: heightSizes,
    },
  ],
  'max-h': [
    {
      property: 'max-height',
      scales: spacing,
      fractions: true,
      keywords: ['none', ...intrinsicSizes],
      values: heightSizes,
    },
  ],
  aspect: [
    {
      property: 'aspect-ratio',
      keywords: ['auto'],
      values: { square: '1 / 1', video: '16 / 9' },
      ratio: true,
    },
  ],
  float: [
    {
      property: 'float',
      keywords: ['left', 'right', 'none'],
      values: { start: 'inline-start', end: 'inline-end' },
      arbitrary: false,
    },
  ],
  clear: [
    {
      property: 'clear',
      keywords: ['left', 'right', 'both', 'none'],
      values: { start: 'inline-start', end: 'inline-end' },
      arbitrary: false,
    },
  ],
  object: [
    {
      property: 'object-fit',
      keywords: ['contain', 'cover', 'fill', 'none', 'scale-down'],
      arbitrary: false,
    },
    {
      property: 'object-position',
      keywords: ['bottom', 'center', 'left', 'right', 'top'],
      values: {
        'top-left': 'top left',
        'top-right': 'top right',
        'bottom-left': 'bottom left',
        'bottom-right': 'bottom right',
        'left-top': 'left top',
        'right-top': 'right top',
        'left-bottom': 'left bottom',
        'right-bottom': 'right bottom',
      },
    },
  ],
  columns: [{ property: 'columns', scales: ['containerWidth'], keywords: ['auto'], integer: 'positive' }],
  'break-before': [{ property: 'break-before', keywords: breakEdges, arbitrary: false }],
  'break-after': [{ property: 'break-after', keywords: breakEdges, arbitrary: false }],
  'break-inside': [
    { property: 'break-inside', keywords: ['auto', 'avoid', 'avoid-page', 'avoid-column'], arbitrary: false },
  ],
  box: [
    { property: 'box-sizing', values: { border: 'border-box', content: 'content-box' }, arbitrary: false },
  ],
  overscroll: [{ property: 'overscroll-behavior', keywords: overflowModes, arbitrary: false }],
  'overscroll-x': [{ property: 'overscroll-behavior-x', keywords: overflowModes, arbitrary: false }],
  'overscroll-y': [{ property: 'overscroll-behavior-y', keywords: overflowModes, arbitrary: false }],
  'sr-only': [
    { property: 'position', key: 'absolute', arbitrary: false, declarations: () => screenReaderOnly },
  ],
  'not-sr-only': [
    { property: 'position', key: 'static', arbitrary: false, declarations: () => screenReaderVisible },
  ],
  static: [{ property: 'position', key: 'static' }],
  relative: [{ property: 'position', key: 'relative' }],
  absolute: [{ property: 'position', key: 'absolute' }],
  fixed: [{ property: 'position', key: 'fixed' }],
  sticky: [{ property: 'position', key: 'sticky' }],
  inset: [
    { property: 'inset', scales: spacing, fractions: true, negative: true, keywords: ['auto', 'full'] },
  ],
  'inset-x': [
    {
      property: 'inset-inline',
      scales: spacing,
      fractions: true,
      negative: true,
      keywords: ['auto', 'full'],
    },
  ],
  'inset-y': [
    { property: 'inset-block', scales: spacing, fractions: true, negative: true, keywords: ['auto', 'full'] },
  ],
  start: [{ property: 'inset-inline-start', ...insets, fractions: true }],
  end: [{ property: 'inset-inline-end', ...insets, fractions: true }],
  'inset-s': [{ property: 'inset-inline-start', ...insets, fractions: true }],
  'inset-e': [{ property: 'inset-inline-end', ...insets, fractions: true }],
  top: [{ property: 'top', scales: spacing, fractions: true, negative: true, keywords: ['auto', 'full'] }],
  right: [
    { property: 'right', scales: spacing, fractions: true, negative: true, keywords: ['auto', 'full'] },
  ],
  bottom: [
    { property: 'bottom', scales: spacing, fractions: true, negative: true, keywords: ['auto', 'full'] },
  ],
  left: [{ property: 'left', scales: spacing, fractions: true, negative: true, keywords: ['auto', 'full'] }],
  overflow: [{ property: 'overflow', keywords: ['auto', 'hidden', 'clip', 'visible', 'scroll'] }],
  'overflow-x': [{ property: 'overflow-x', keywords: ['auto', 'hidden', 'clip', 'visible', 'scroll'] }],
  'overflow-y': [{ property: 'overflow-y', keywords: ['auto', 'hidden', 'clip', 'visible', 'scroll'] }],
  text: [
    { property: 'color', scales: ['color'], modifier: 'opacity', arbitraryHint: 'color' },
    {
      property: 'font-size',
      scales: ['text'],
      modifier: 'line-height',
      arbitraryHint: 'length',
      arbitraryMatch: length,
    },
    {
      property: 'text-align',
      keywords: ['left', 'center', 'right', 'justify', 'start', 'end'],
      arbitrary: false,
    },
  ],
  font: [
    {
      property: 'font-weight',
      scales: ['weight'],
      arbitraryHint: 'number',
      arbitraryMatch: /^(?:\d|[+-]\d|(?:calc|min|max|clamp)\()/i,
    },
    {
      property: 'font-family',
      scales: ['font'],
      arbitraryHint: 'family-name',
      arbitraryMatch:
        /^(?!(?:var\(|inherit$|initial$|unset$|revert(?:-layer)?$|normal$|bold(?:er)?$|lighter$))(?:["']|[a-z])/i,
    },
  ],
  leading: [{ property: 'line-height', scales: ['leading', 'line'] }],
  italic: fixed('font-style', 'italic'),
  'not-italic': fixed('font-style', 'normal'),
  'font-stretch': [
    {
      property: 'font-stretch',
      named: (key) => (key.endsWith('%') && decimal.test(key.slice(0, -1)) ? key : undefined),
    },
  ],
  'font-stretch-ultra-condensed': fixed('font-stretch', '50%'),
  'font-stretch-extra-condensed': fixed('font-stretch', '62.5%'),
  'font-stretch-condensed': fixed('font-stretch', '75%'),
  'font-stretch-semi-condensed': fixed('font-stretch', '87.5%'),
  'font-stretch-normal': fixed('font-stretch', '100%'),
  'font-stretch-semi-expanded': fixed('font-stretch', '112.5%'),
  'font-stretch-expanded': fixed('font-stretch', '125%'),
  'font-stretch-extra-expanded': fixed('font-stretch', '150%'),
  'font-stretch-ultra-expanded': fixed('font-stretch', '200%'),
  ordinal: numeric('ordinal', 'ordinal'),
  'slashed-zero': numeric('slashed-zero', 'slashed-zero'),
  'lining-nums': numeric('figure', 'lining-nums'),
  'oldstyle-nums': numeric('figure', 'oldstyle-nums'),
  'proportional-nums': numeric('spacing', 'proportional-nums'),
  'tabular-nums': numeric('spacing', 'tabular-nums'),
  'diagonal-fractions': numeric('fraction', 'diagonal-fractions'),
  'stacked-fractions': numeric('fraction', 'stacked-fractions'),
  'normal-nums': fixed('font-variant-numeric', 'normal'),
  antialiased: fixed('-webkit-font-smoothing', 'antialiased', { '-moz-osx-font-smoothing': 'grayscale' }),
  'subpixel-antialiased': fixed('-webkit-font-smoothing', 'auto', { '-moz-osx-font-smoothing': 'auto' }),
  tracking: [{ property: 'letter-spacing', scales: ['tracking'], negative: true }],
  indent: [
    {
      property: 'text-indent',
      scales: spacing,
      negative: true,
      named: (key) => (decimal.test(key) ? `calc(var(--faifo-space-1) * ${key})` : undefined),
    },
  ],
  'indent-px': [{ property: 'text-indent', key: '1px', negative: true, arbitrary: false }],
  align: [
    {
      property: 'vertical-align',
      keywords: ['baseline', 'top', 'middle', 'bottom', 'text-top', 'text-bottom', 'sub', 'super'],
    },
  ],
  uppercase: fixed('text-transform', 'uppercase'),
  lowercase: fixed('text-transform', 'lowercase'),
  capitalize: fixed('text-transform', 'capitalize'),
  'normal-case': fixed('text-transform', 'none'),
  truncate: fixed('overflow', 'hidden', { 'text-overflow': 'ellipsis', 'white-space': 'nowrap' }),
  'text-ellipsis': fixed('text-overflow', 'ellipsis'),
  'text-clip': fixed('text-overflow', 'clip'),
  'line-clamp': [
    {
      property: '-webkit-line-clamp',
      named: (key) => (/^[1-9]\d*$/.test(key) ? key : undefined),
      keywords: ['1', '2', '3', '4', '5', '6'],
      extra: { overflow: 'hidden', display: '-webkit-box', '-webkit-box-orient': 'vertical' },
    },
  ],
  'line-clamp-none': fixed('-webkit-line-clamp', 'unset', {
    overflow: 'visible',
    display: 'block',
    '-webkit-box-orient': 'horizontal',
  }),
  whitespace: [
    {
      property: 'white-space',
      keywords: ['normal', 'nowrap', 'pre', 'pre-line', 'pre-wrap', 'break-spaces'],
      arbitrary: false,
    },
  ],
  'break-normal': fixed('word-break', 'normal'),
  'break-words': fixed('overflow-wrap', 'break-word'),
  'break-all': fixed('word-break', 'break-all'),
  'break-keep': fixed('word-break', 'keep-all'),
  wrap: [{ property: 'overflow-wrap', keywords: ['normal', 'break-word', 'anywhere'], arbitrary: false }],
  'text-wrap': fixed('text-wrap', 'wrap'),
  'text-nowrap': fixed('text-wrap', 'nowrap'),
  'text-balance': fixed('text-wrap', 'balance'),
  'text-pretty': fixed('text-wrap', 'pretty'),
  hyphens: [{ property: 'hyphens', keywords: ['none', 'manual', 'auto'], arbitrary: false }],
  underline: fixed('text-decoration-line', 'underline'),
  overline: fixed('text-decoration-line', 'overline'),
  'line-through': fixed('text-decoration-line', 'line-through'),
  'no-underline': fixed('text-decoration-line', 'none'),
  decoration: [
    {
      property: 'text-decoration-color',
      scales: ['color'],
      modifier: 'opacity',
      arbitraryHint: 'color',
      keywords: ['transparent', 'current', 'inherit'],
    },
    {
      property: 'text-decoration-thickness',
      scales: ['decoration'],
      arbitraryHint: 'length',
      arbitraryMatch: length,
      keywords: ['auto', 'from-font'],
      named: (key) => (integer.test(key) ? `${key}px` : undefined),
    },
    {
      property: 'text-decoration-style',
      keywords: ['solid', 'double', 'dotted', 'dashed', 'wavy'],
      arbitrary: false,
    },
  ],
  'underline-offset': [
    {
      property: 'text-underline-offset',
      scales: ['underlineOffset'],
      negative: true,
      keywords: ['auto'],
      named: (key) => (integer.test(key) ? `${key}px` : undefined),
    },
  ],
  list: [{ property: 'list-style-type', keywords: ['none', 'disc', 'decimal'] }],
  'list-inside': fixed('list-style-position', 'inside'),
  'list-outside': fixed('list-style-position', 'outside'),
  'list-image': [{ property: 'list-style-image', keywords: ['none'], arbitraryHint: 'image' }],
  'text-shadow': [
    {
      property: 'text-shadow',
      scales: ['textShadow'],
      keywords: ['none'],
      scaleValue: (value) => `${value} var(${textShadowColor}, var(--faifo-text-shadow-color-default))`,
    },
    {
      property: textShadowColor,
      scales: ['color'],
      modifier: 'opacity',
      keywords: ['transparent', 'current', 'inherit'],
      arbitraryHint: 'color',
      arbitraryMatch:
        /^(?!none$|inherit$|initial$|unset$|revert(?:-layer)?$)(?:#|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(|[a-z]+$)/i,
    },
  ],
  bg: [
    {
      property: 'background-color',
      scales: ['color'],
      modifier: 'opacity',
      keywords: ['transparent', 'current'],
      arbitraryHint: 'color',
    },
    {
      property: 'background-image',
      keywords: ['none'],
      arbitraryHint: 'image',
      arbitraryMatch:
        /^(?:url|image|image-set|cross-fade|(?:repeating-)?(?:linear|radial|conic)-gradient)\(/i,
    },
    ...backgroundRows,
  ],
  border: [
    {
      property: 'border-color',
      scales: ['color'],
      modifier: 'opacity',
      keywords: ['transparent', 'current'],
      arbitraryHint: 'color',
    },
    {
      property: 'border-width',
      scales: ['border'],
      key: '1',
      arbitraryHint: 'length',
      arbitraryMatch: length,
    },
    {
      property: 'border-style',
      keywords: ['solid', 'dashed', 'dotted', 'double', 'hidden', 'none'],
      arbitrary: false,
      declarations: (style) => ({ 'border-style': style, '--faifo-api-border-style': style }),
    },
  ],
  rounded: [{ property: 'border-radius', scales: ['radius'], key: 'md' }],
  shadow: shadowRows,
  ...effectUtilities,
  opacity: [{ property: 'opacity', scales: ['opacity'] }],
  ...motionInteractionUtilities,
  z: [{ property: 'z-index', scales: ['layer'], negative: true, keywords: ['auto'] }],
}

export const keywordValues: Readonly<Record<string, string>> = {
  full: '100%',
  min: 'min-content',
  max: 'max-content',
  fit: 'fit-content',
  between: 'space-between',
  around: 'space-around',
  evenly: 'space-evenly',
  col: 'column',
  'row-dense': 'row dense',
  'col-dense': 'column dense',
  current: 'currentColor',
}

// These thresholds come from page-shell (42rem), shell (48rem and >75rem)
// and Peek (the first width after its 63.9375rem compact range).
export const viewportWidths = { sm: '42rem', md: '48rem', lg: '64rem', xl: '75rem', '2xl': '96rem' }

export const responsiveQueries: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(viewportWidths).map(([name, width]) => [
    name,
    name === 'sm' || name === 'xl' ? `(width > ${width})` : `(min-width: ${width})`,
  ]),
)

export { tokenScales }
