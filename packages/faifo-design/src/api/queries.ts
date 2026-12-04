import { responsiveQueries, viewportWidths } from './utilities.ts'
import { bracketValue, splitOutside } from './value.ts'

const containerWidths = {
  '3xs': '16rem',
  '2xs': '18rem',
  xs: '20rem',
  sm: '24rem',
  md: '28rem',
  lg: '32rem',
  xl: '36rem',
  '2xl': '42rem',
  '3xl': '48rem',
  '4xl': '56rem',
  '5xl': '64rem',
  '6xl': '72rem',
  '7xl': '80rem',
}
const dimension = /^(\d*\.\d+|\d+)(px|r?em|ch|ex|vw|vh|vi|vb|vmin|vmax|cm|mm|q|in|pc|pt)?$/i
const invalidContainerNames = /^(?:none|initial|inherit|unset|revert|revert-layer|default|and|or|not)$/i

export function isContainerName(name: string): boolean {
  return /^(?:--|-?[a-z_])[\w-]*$/i.test(name) && !invalidContainerNames.test(name)
}

export function breakpointLayer(name: string): string {
  return name === '2xl' ? 'bp-2xl' : name
}

export type Query = {
  readonly atRule: string
  readonly layer: string
  readonly unit: string
  readonly width: number
}

export function resolveQuery(variant: string): Query | null {
  const container = variant.startsWith('@')
  const parts = splitOutside(container ? variant.slice(1) : variant, '/')
  if (!parts || parts.length > (container ? 2 : 1)) return null
  const [key, name] = parts
  if (name !== undefined && !isContainerName(name)) return null

  const bound = /^(min|max)-/.exec(key)?.[1]
  const size = bound ? key.slice(4) : key
  const widths: Readonly<Record<string, string>> = container ? containerWidths : viewportWidths
  const named = Object.hasOwn(widths, size) ? widths[size] : undefined
  const width = named ?? (bound || container ? bracketValue(size) : null)
  if (!width) return null
  const match = dimension.exec(width)
  const math = /^(?:calc|min|max|clamp)\(.+\)$/i.test(width)
  if (match ? !Number.isFinite(Number(match[1])) || (!match[2] && Number(match[1]) !== 0) : !math) return null

  const max = bound === 'max'
  const exclusiveMin = !container && named && responsiveQueries[size]?.startsWith('(width > ')
  const comparison = max ? (exclusiveMin ? '<=' : '<') : '>='
  const condition = !container && named && !max ? responsiveQueries[size] : `(width ${comparison} ${width})`
  const viewportLayer = named ? breakpointLayer(size) : 'viewport-min'
  const layer = container ? `container-${max ? 'max' : 'min'}` : max ? 'viewport-max' : viewportLayer
  return {
    atRule: `@${container ? 'container' : 'media'}${name ? ` ${name}` : ''} ${condition}`,
    layer,
    unit: match ? (match[2] ?? '').toLowerCase() : 'expression',
    width: match ? Number(match[1]) * (max ? -1 : 1) : 0,
  }
}
