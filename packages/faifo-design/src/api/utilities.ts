import { tokenScales } from './tokens.generated.ts'

export type Utility = {
  readonly property: string
  readonly scales?: readonly (keyof typeof tokenScales)[]
  readonly keywords?: readonly string[]
  readonly negative?: boolean
  readonly arbitrary?: boolean
  readonly arbitraryHint?: string
  readonly arbitraryMatch?: RegExp
  readonly key?: string
  readonly values?: Readonly<Record<string, string>>
  readonly integer?: 'positive' | 'nonnegative' | 'signed'
  readonly ratio?: boolean
  readonly staticKeys?: readonly string[]
  readonly integerUnit?: string
  readonly transformArbitrary?: boolean
  readonly transform?: (value: string) => string
  readonly declarations?: (value: string) => Readonly<Record<string, string>>
  readonly selectorSuffix?: string
  readonly container?: boolean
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
export const apiPropertyRules = siblingReverseProperties
  .map((property) => `@property ${property}{syntax:"<number>";inherits:false;initial-value:0;}`)
  .concat('@property --faifo-api-divide-style{syntax:"*";inherits:false;initial-value:solid;}')
  .join('\n')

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

// A class resolves by its longest matching prefix. For shared prefixes, row order
// decides which scales and arbitrary value types take priority.
export const utilities: Readonly<Record<string, readonly Utility[]>> = {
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
  basis: [{ property: 'flex-basis', scales: spacing, keywords: ['auto', 'full'] }],
  order: [
    {
      property: 'order',
      key: '0',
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
      property: 'align-content',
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
      keywords: ['auto', ...intrinsicSizes],
      values: sizeValues,
      declarations: (value) => ({ width: value, height: value }),
    },
  ],
  w: [{ property: 'width', scales: widthScale, keywords: ['auto', ...intrinsicSizes], values: widthSizes }],
  h: [{ property: 'height', scales: spacing, keywords: ['auto', ...intrinsicSizes], values: heightSizes }],
  'min-w': [
    { property: 'min-width', scales: widthScale, keywords: ['auto', ...intrinsicSizes], values: widthSizes },
  ],
  'max-w': [
    {
      property: 'max-width',
      scales: [...widthScale, 'containerScreen'],
      keywords: ['none', ...intrinsicSizes],
      values: { ...widthSizes, prose: '65ch' },
    },
  ],
  'min-h': [
    { property: 'min-height', scales: spacing, keywords: ['auto', ...intrinsicSizes], values: heightSizes },
  ],
  'max-h': [
    { property: 'max-height', scales: spacing, keywords: ['none', ...intrinsicSizes], values: heightSizes },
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
  inset: [{ property: 'inset', scales: spacing, negative: true, keywords: ['auto', 'full'] }],
  'inset-x': [{ property: 'inset-inline', scales: spacing, negative: true, keywords: ['auto', 'full'] }],
  'inset-y': [{ property: 'inset-block', scales: spacing, negative: true, keywords: ['auto', 'full'] }],
  start: [{ property: 'inset-inline-start', ...insets }],
  end: [{ property: 'inset-inline-end', ...insets }],
  'inset-s': [{ property: 'inset-inline-start', ...insets }],
  'inset-e': [{ property: 'inset-inline-end', ...insets }],
  top: [{ property: 'top', scales: spacing, negative: true, keywords: ['auto', 'full'] }],
  right: [{ property: 'right', scales: spacing, negative: true, keywords: ['auto', 'full'] }],
  bottom: [{ property: 'bottom', scales: spacing, negative: true, keywords: ['auto', 'full'] }],
  left: [{ property: 'left', scales: spacing, negative: true, keywords: ['auto', 'full'] }],
  overflow: [{ property: 'overflow', keywords: ['auto', 'hidden', 'clip', 'visible', 'scroll'] }],
  'overflow-x': [{ property: 'overflow-x', keywords: ['auto', 'hidden', 'clip', 'visible', 'scroll'] }],
  'overflow-y': [{ property: 'overflow-y', keywords: ['auto', 'hidden', 'clip', 'visible', 'scroll'] }],
  text: [
    { property: 'color', scales: ['color'], arbitraryHint: 'color' },
    { property: 'font-size', scales: ['text'], arbitraryHint: 'length', arbitraryMatch: length },
    {
      property: 'text-align',
      keywords: ['left', 'center', 'right', 'justify', 'start', 'end'],
      arbitrary: false,
    },
  ],
  font: [{ property: 'font-weight', scales: ['weight'] }],
  leading: [{ property: 'line-height', scales: ['leading', 'line'] }],
  bg: [
    {
      property: 'background-color',
      scales: ['color'],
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
  ],
  border: [
    {
      property: 'border-color',
      scales: ['color'],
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
    },
  ],
  rounded: [{ property: 'border-radius', scales: ['radius'], key: 'md' }],
  shadow: [{ property: 'box-shadow', scales: ['shadow'], key: 'sm', keywords: ['none'] }],
  opacity: [{ property: 'opacity', scales: ['opacity'] }],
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
export const responsiveQueries: Readonly<Record<string, string>> = {
  sm: '(width > 42rem)',
  md: '(min-width: 48rem)',
  lg: '(min-width: 64rem)',
  xl: '(width > 75rem)',
  '2xl': '(min-width: 96rem)',
}

export { tokenScales }
