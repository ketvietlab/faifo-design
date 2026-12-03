import { tokenScales } from './tokens.generated.ts'

export type Utility = {
  readonly property: string
  readonly scales?: readonly (keyof typeof tokenScales)[]
  readonly keywords?: readonly string[]
  readonly negative?: boolean
  readonly fractions?: boolean
  readonly modifierKey?: string
  readonly modifier?: 'opacity' | 'line-height' | 'container-name'
  readonly arbitrary?: boolean
  readonly arbitraryHint?: string
  readonly arbitraryMatch?: RegExp
  readonly key?: string
}

const spacing = ['space'] as const
const length = /^[-+]?(?:\d|\.\d)|^(?:calc|min|max|clamp)\(/i

// A class resolves by its longest matching prefix. For shared prefixes, row order
// decides which scales and arbitrary value types take priority.
export const utilities: Readonly<Record<string, readonly Utility[]>> = {
  '@container': [
    { property: 'container-type', key: 'inline-size', arbitrary: false, modifier: 'container-name' },
  ],
  flex: [
    { property: 'display', key: 'flex', arbitrary: false },
    { property: 'flex', keywords: ['auto', 'initial', 'none'] },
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
  hidden: [{ property: 'display', key: 'none' }],
  'flex-row': [{ property: 'flex-direction', key: 'row' }],
  'flex-row-reverse': [{ property: 'flex-direction', key: 'row-reverse' }],
  'flex-col': [{ property: 'flex-direction', key: 'column' }],
  'flex-col-reverse': [{ property: 'flex-direction', key: 'column-reverse' }],
  'flex-wrap': [{ property: 'flex-wrap', key: 'wrap' }],
  'flex-wrap-reverse': [{ property: 'flex-wrap', key: 'wrap-reverse' }],
  'flex-nowrap': [{ property: 'flex-wrap', key: 'nowrap' }],
  grow: [{ property: 'flex-grow', key: '1', keywords: ['0'] }],
  shrink: [{ property: 'flex-shrink', key: '1', keywords: ['0'] }],
  basis: [{ property: 'flex-basis', scales: spacing, fractions: true, keywords: ['auto', 'full'] }],
  order: [{ property: 'order', key: '0' }],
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
  'justify-items': [{ property: 'justify-items', keywords: ['start', 'end', 'center', 'stretch'] }],
  'justify-self': [{ property: 'justify-self', keywords: ['auto', 'start', 'end', 'center', 'stretch'] }],
  'grid-cols': [{ property: 'grid-template-columns', keywords: ['none', 'subgrid'] }],
  'grid-rows': [{ property: 'grid-template-rows', keywords: ['none', 'subgrid'] }],
  'grid-flow': [{ property: 'grid-auto-flow', keywords: ['row', 'col', 'dense', 'row-dense', 'col-dense'] }],
  'auto-cols': [{ property: 'grid-auto-columns', keywords: ['auto', 'min', 'max'] }],
  'auto-rows': [{ property: 'grid-auto-rows', keywords: ['auto', 'min', 'max'] }],
  col: [{ property: 'grid-column', keywords: ['auto'] }],
  row: [{ property: 'grid-row', keywords: ['auto'] }],
  'col-start': [{ property: 'grid-column-start', keywords: ['auto'] }],
  'col-end': [{ property: 'grid-column-end', keywords: ['auto'] }],
  'row-start': [{ property: 'grid-row-start', keywords: ['auto'] }],
  'row-end': [{ property: 'grid-row-end', keywords: ['auto'] }],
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
  m: [{ property: 'margin', scales: spacing, negative: true, keywords: ['auto'] }],
  mx: [{ property: 'margin-inline', scales: spacing, negative: true, keywords: ['auto'] }],
  my: [{ property: 'margin-block', scales: spacing, negative: true, keywords: ['auto'] }],
  mt: [{ property: 'margin-top', scales: spacing, negative: true, keywords: ['auto'] }],
  mr: [{ property: 'margin-right', scales: spacing, negative: true, keywords: ['auto'] }],
  mb: [{ property: 'margin-bottom', scales: spacing, negative: true, keywords: ['auto'] }],
  ml: [{ property: 'margin-left', scales: spacing, negative: true, keywords: ['auto'] }],
  w: [
    { property: 'width', scales: spacing, fractions: true, keywords: ['auto', 'full', 'min', 'max', 'fit'] },
  ],
  h: [
    { property: 'height', scales: spacing, fractions: true, keywords: ['auto', 'full', 'min', 'max', 'fit'] },
  ],
  'w-screen': [{ property: 'width', key: '100vw', arbitrary: false }],
  'h-screen': [{ property: 'height', key: '100vh', arbitrary: false }],
  'min-w': [
    {
      property: 'min-width',
      scales: spacing,
      fractions: true,
      keywords: ['auto', 'full', 'min', 'max', 'fit'],
    },
  ],
  'max-w': [
    {
      property: 'max-width',
      scales: spacing,
      fractions: true,
      keywords: ['none', 'full', 'min', 'max', 'fit'],
    },
  ],
  'min-h': [
    {
      property: 'min-height',
      scales: spacing,
      fractions: true,
      keywords: ['auto', 'full', 'min', 'max', 'fit'],
    },
  ],
  'max-h': [
    {
      property: 'max-height',
      scales: spacing,
      fractions: true,
      keywords: ['none', 'full', 'min', 'max', 'fit'],
    },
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
  font: [{ property: 'font-weight', scales: ['weight'] }],
  leading: [{ property: 'line-height', scales: ['leading', 'line'] }],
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
    },
  ],
  'border-x': [
    {
      property: 'border-inline-color',
      scales: ['color'],
      modifierKey: 'line',
      modifier: 'opacity',
      arbitraryHint: 'color',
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
export const viewportWidths = { sm: '42rem', md: '48rem', lg: '64rem', xl: '75rem', '2xl': '96rem' }

export const responsiveQueries: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(viewportWidths).map(([name, width]) => [
    name,
    name === 'sm' || name === 'xl' ? `(width > ${width})` : `(min-width: ${width})`,
  ]),
)

export { tokenScales }
