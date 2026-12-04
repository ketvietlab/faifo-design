import { shadowRecipes } from './tokens.generated.ts'
import type { Utility } from './utilities.ts'
import { splitOutside } from './value.ts'

const length = /^[-+]?(?:\d|\.\d)|^(?:calc|min|max|clamp)\(/i
const borderStyles = ['solid', 'dashed', 'dotted', 'double', 'hidden', 'none']
const slots = new Set<string>()

function slot(name: string) {
  const property = `--faifo-api-${name}`
  slots.add(property)
  return property
}

function read(property: string, fallback = '') {
  return `var(${property}, ${fallback})`
}

function color(property: string): Utility {
  return {
    property,
    scales: ['color'],
    modifier: 'opacity',
    keywords: ['transparent', 'current'],
    arbitraryHint: 'color',
  }
}

function choices(property: string, values: Readonly<Record<string, string>>): Utility {
  return { property, values, arbitrary: false }
}

function keywords(property: string, names: readonly string[], key?: string): Utility {
  return { property, keywords: names, key, arbitrary: false }
}

const borderStyle = slot('border-style')
const borders = {
  t: 'border-top',
  r: 'border-right',
  b: 'border-bottom',
  l: 'border-left',
  x: 'border-inline',
  y: 'border-block',
  s: 'border-inline-start',
  e: 'border-inline-end',
}

function borderRows(edge: string): Utility[] {
  const property = `${edge}-width`
  const styleProperty = `${edge}-style`
  const styleSlot = slot(styleProperty)
  return [
    { ...color(`${edge}-color`), modifierKey: edge === 'border-inline' ? 'line' : undefined },
    {
      property,
      scales: ['border'],
      key: '1',
      numeric: 'px',
      arbitraryHint: 'length',
      arbitraryMatch: length,
      declarations: (value) => ({
        [property]: value,
        [styleProperty]: read(styleSlot, read(borderStyle, 'solid')),
      }),
    },
    {
      ...keywords(styleProperty, borderStyles),
      declarations: (value) => ({ [styleProperty]: value, [styleSlot]: value }),
    },
  ]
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

function radiusRow(corners: string[]): Utility {
  const properties = corners.map((corner) => `border-${corner}-radius`)
  return {
    property: properties[0],
    scales: ['radius'],
    key: 'md',
    arbitraryHint: 'length',
    declarations: (value) => Object.fromEntries(properties.map((property) => [property, value])),
  }
}

const outlineStyle = slot('outline-style')
const commonPixels = {
  0: '0px',
  1: 'var(--faifo-border-width-1)',
  2: 'var(--faifo-border-width-2)',
  4: 'var(--faifo-border-width-4)',
  8: 'var(--faifo-border-width-8)',
}
const outlineWidth: Utility = {
  property: 'outline-width',
  key: '1px',
  values: commonPixels,
  numeric: 'px',
  arbitraryHint: 'length',
  arbitraryMatch: length,
  declarations: (value) => ({ 'outline-width': value, 'outline-style': read(outlineStyle, 'solid') }),
}

const outlineRows = [
  color('outline-color'),
  outlineWidth,
  {
    ...keywords('outline-style', ['solid', 'dashed', 'dotted', 'double', 'none']),
    declarations: (style: string) => ({ 'outline-style': style, [outlineStyle]: style }),
  },
]

const shadow = slot('shadow')
const insetShadow = slot('inset-shadow')
const ring = slot('ring')
const insetRing = slot('inset-ring')
const offsetShadow = slot('ring-offset-shadow')
const offset = slot('ring-offset-width')
const offsetColor = slot('ring-offset-color')
const inset = slot('ring-inset')
const invisibleShadow = '0 0 transparent'
const shadowStack = [insetShadow, insetRing, offsetShadow, ring, shadow]
  .map((part) => read(part, invisibleShadow))
  .join(', ')

function ringRows(isInset: boolean): Utility[] {
  const property = isInset ? insetRing : ring
  const tint = slot(isInset ? 'inset-ring-color' : 'ring-color')
  return [
    color(tint),
    {
      property,
      key: '1',
      scales: ['border'],
      values: commonPixels,
      numeric: 'px',
      arbitraryHint: 'length',
      arbitraryMatch: length,
      declarations: (width) => {
        const offsetWidth = read(offset, '0px')
        const direction = read(inset)
        const paint = read(tint, 'var(--faifo-color-focus-ring)')
        const size = width === 'var(--faifo-border-width-0)' ? '0px' : width
        const spread = isInset ? size : `calc(${size} + ${offsetWidth})`
        return {
          'box-shadow': shadowStack,
          [property]: `${isInset ? 'inset' : direction} 0 0 0 ${spread} ${paint}`,
          ...(isInset
            ? {}
            : {
                [offsetShadow]: `${direction} 0 0 0 ${offsetWidth} ${read(offsetColor, 'var(--faifo-color-surface)')}`,
              }),
        }
      },
    },
  ]
}

function recolorShadow(value: string, tint: string) {
  let recipe = value
  const token = /^var\((--faifo-[\w-]+)\)$/.exec(value)?.[1]
  if (!token || !Object.hasOwn(shadowRecipes, token)) return value
  // Some elevations are aliases of another semantic shadow.
  for (let match = /^var\((--faifo-[\w-]+)\)$/.exec(recipe); match && shadowRecipes[match[1]]; ) {
    recipe = shadowRecipes[match[1]]
    match = /^var\((--faifo-[\w-]+)\)$/.exec(recipe)
  }
  return recipe.replace(
    /light-dark\(rgb\([^)]*\), rgb\([^)]*\)\)|(?:rgba?|oklch|var)\([^)]*\)|#[\da-f]+\b/gi,
    () => `var(${tint})`,
  )
}

function shadowSize(property: string, scale: 'shadow' | 'insetShadow', key?: string): Utility {
  const tint = slot(`${property.slice('--faifo-api-'.length)}-color`)
  const tinted = slot(`${property.slice('--faifo-api-'.length)}-tinted`)
  return {
    property: 'box-shadow',
    scales: [scale],
    key,
    keywords: ['none'],
    arbitraryHint: 'shadow',
    arbitraryMatch: length,
    declarations: (value) => {
      if (value === 'none') return { 'box-shadow': shadowStack, [property]: 'initial', [tinted]: 'initial' }
      const size =
        scale === 'insetShadow' && !value.startsWith('inset ') && !value.startsWith('var(')
          ? `inset ${value}`
          : value
      return {
        'box-shadow': shadowStack,
        [property]: read(tinted, size),
        [tinted]: recolorShadow(size, tint),
      }
    },
  }
}

const outerShadowSize = shadowSize(shadow, 'shadow', 'sm')
const innerShadowSize = shadowSize(insetShadow, 'insetShadow')
export const shadowRows = [outerShadowSize, color('--faifo-api-shadow-color')]

const positions = {
  center: 'center',
  top: 'top',
  right: 'right',
  bottom: 'bottom',
  left: 'left',
  'top-right': 'top right',
  'top-left': 'top left',
  'bottom-right': 'bottom right',
  'bottom-left': 'bottom left',
}

export const backgroundRows: Utility[] = [
  keywords('background-size', ['auto', 'cover', 'contain']),
  choices('background-position', positions),
  keywords('background-attachment', ['fixed', 'local', 'scroll']),
  keywords('background-repeat', ['no-repeat']),
  { property: 'background-position', arbitraryHint: 'position' },
  { property: 'background-size', arbitraryHint: 'size' },
]

const boxes = { border: 'border-box', padding: 'padding-box', content: 'content-box' }
const blendModes = [
  'normal',
  'multiply',
  'screen',
  'overlay',
  'darken',
  'lighten',
  'color-dodge',
  'color-burn',
  'hard-light',
  'soft-light',
  'difference',
  'exclusion',
  'hue',
  'saturation',
  'color',
  'luminosity',
]

const from = slot('gradient-from')
const via = slot('gradient-via')
const to = slot('gradient-to')
const fromPosition = slot('gradient-from-position')
const viaPosition = slot('gradient-via-position')
const toPosition = slot('gradient-to-position')
const viaStop = slot('gradient-via-stop')
const stops = `${read(from, 'transparent')} ${read(fromPosition, '0%')}, ${read(viaStop)}${read(to, 'transparent')} ${read(toPosition, '100%')}`

function stopRows(property: string, position: string): Utility[] {
  return [
    {
      ...color(property),
      declarations:
        property === via
          ? (value) => ({ [via]: value, [viaStop]: `${read(via)} ${read(viaPosition, '50%')},` })
          : undefined,
    },
    {
      property: position,
      numeric: 'percent-suffix',
      arbitraryHint: 'length',
      arbitraryMatch: length,
    },
  ]
}

function gradient(kind: 'linear' | 'radial' | 'conic', key?: string): Utility {
  const direction = (value: string) => (kind === 'conic' ? `from ${value}` : value)
  return {
    property: 'background-image',
    key,
    numeric: kind === 'radial' ? undefined : 'deg',
    negative: kind !== 'radial',
    declarations: (value) => ({
      'background-image':
        (splitOutside(value, ',')?.length ?? 0) > 1
          ? `${kind}-gradient(${value})`
          : `${kind}-gradient(${direction(value)} in oklab, ${stops})`,
    }),
  }
}

const directions = {
  t: 'to top',
  tr: 'to top right',
  r: 'to right',
  br: 'to bottom right',
  b: 'to bottom',
  bl: 'to bottom left',
  l: 'to left',
  tl: 'to top left',
}

const filterFunctions = [
  'blur',
  'brightness',
  'contrast',
  'grayscale',
  'hue-rotate',
  'invert',
  'opacity',
  'saturate',
  'sepia',
] as const

function filters(backdrop: boolean): Record<string, readonly Utility[]> {
  const property = backdrop ? 'backdrop-filter' : 'filter'
  const prefix = backdrop ? 'backdrop-' : ''
  const parts = new Map(filterFunctions.map((name) => [name, slot(`${prefix}filter-${name}`)]))
  const dropShadow = backdrop ? undefined : slot('filter-drop-shadow')
  const chain = [...parts.values(), ...(dropShadow ? [dropShadow] : [])].map((part) => read(part)).join(' ')
  const rows = Object.fromEntries(
    Array.from(parts, ([name, part]): [string, Utility[]] => {
      const scalars = { grayscale: '100%', invert: '100%', sepia: '100%' }
      const key =
        name === 'blur'
          ? 'sm'
          : Object.hasOwn(scalars, name)
            ? scalars[name as keyof typeof scalars]
            : undefined
      return [
        `${prefix}${name}`,
        [
          {
            property,
            key,
            scales: name === 'blur' ? ['blur'] : undefined,
            numeric: name === 'blur' ? undefined : name === 'hue-rotate' ? 'deg' : '%',
            values: name === 'blur' ? { none: 'initial' } : undefined,
            negative: name === 'hue-rotate',
            declarations: (value) => ({
              [property]: chain,
              [part]: value === 'initial' ? value : `${name}(${value})`,
            }),
          },
        ],
      ]
    }).filter(([name]) => name !== 'opacity'),
  )
  rows[property] = [{ property, key: chain, keywords: ['none'] }]
  if (dropShadow) {
    const tint = slot('drop-shadow-color')
    const tinted = slot('drop-shadow-tinted')
    rows['drop-shadow'] = [
      {
        property,
        scales: ['dropShadow'],
        key: 'sm',
        keywords: ['none'],
        arbitraryHint: 'shadow',
        arbitraryMatch: length,
        declarations: (value) => ({
          [property]: chain,
          [dropShadow]: value === 'none' ? 'initial' : `drop-shadow(${read(tinted, value)})`,
          [tinted]: value === 'none' ? 'initial' : recolorShadow(value, tint),
        }),
      },
      color(tint),
    ]
  }
  return rows
}

const linear = gradient('linear')
export const effectUtilities: Readonly<Record<string, readonly Utility[]>> = {
  ...Object.fromEntries(Object.entries(borders).map(([key, edge]) => [`border-${key}`, borderRows(edge)])),
  ...Object.fromEntries(
    Object.entries(corners).map(([key, sides]) => [`rounded-${key}`, [radiusRow(sides)]]),
  ),
  outline: outlineRows,
  'outline-offset': [{ property: 'outline-offset', values: commonPixels, numeric: 'px', negative: true }],
  'outline-hidden': [
    {
      property: 'outline',
      key: '2px solid transparent',
      arbitrary: false,
      declarations: (value) => ({ outline: value, 'outline-offset': '2px' }),
    },
  ],
  ring: ringRows(false),
  'ring-inset': [{ property: inset, key: 'inset', arbitrary: false }],
  'ring-offset': [
    color(offsetColor),
    {
      property: offset,
      values: commonPixels,
      numeric: 'px',
      arbitraryHint: 'length',
      arbitraryMatch: length,
    },
  ],
  'inset-ring': ringRows(true),
  'inset-shadow': [innerShadowSize, color('--faifo-api-inset-shadow-color')],
  'bg-repeat': [
    keywords('background-repeat', ['round', 'space'], 'repeat'),
    choices('background-repeat', { x: 'repeat-x', y: 'repeat-y' }),
  ],
  'bg-clip': [choices('background-clip', { ...boxes, text: 'text' })],
  'bg-origin': [choices('background-origin', boxes)],
  'bg-blend': [keywords('background-blend-mode', blendModes)],
  'mix-blend': [keywords('mix-blend-mode', [...blendModes, 'plus-darker', 'plus-lighter'])],
  'bg-linear-to': [{ ...linear, values: directions, numeric: undefined, negative: false, arbitrary: false }],
  'bg-linear': [linear],
  'bg-radial': [gradient('radial', 'ellipse')],
  'bg-conic': [gradient('conic', '0deg')],
  from: stopRows(from, fromPosition),
  via: [...stopRows(via, viaPosition), choices(viaStop, { none: 'initial' })],
  to: stopRows(to, toPosition),
  ...filters(false),
  ...filters(true),
}

// Composable utilities share state on one element. Registered slots prevent
// that state from leaking into nested elements which use the same utilities.
export const effectProperties = [...slots]
  .map((property) => `@property ${property}{syntax:"*";inherits:false}`)
  .join('\n')
