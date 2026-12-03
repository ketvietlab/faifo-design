import parse from 'css-tree/parser'
import {
  cloneElement,
  isValidElement,
  type Key,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
} from 'react'
import { Fragment, jsx as reactJsx, jsxs as reactJsxs } from 'react/jsx-runtime'

export type RenderChild = ReactNode
export type RenderResult = ReactElement
export type RenderEvent = SyntheticEvent

export { Fragment }

const attributeNames = new Map(
  Object.entries({
    autocomplete: 'autoComplete',
    class: 'className',
    datetime: 'dateTime',
    enctype: 'encType',
    for: 'htmlFor',
    'font-family': 'fontFamily',
    'font-size': 'fontSize',
    formnovalidate: 'formNoValidate',
    inputmode: 'inputMode',
    maxlength: 'maxLength',
    minlength: 'minLength',
    novalidate: 'noValidate',
    readonly: 'readOnly',
    referrerpolicy: 'referrerPolicy',
    'shape-rendering': 'shapeRendering',
    'stroke-width': 'strokeWidth',
    tabindex: 'tabIndex',
    'text-anchor': 'textAnchor',
    'on:blur': 'onBlur',
    'on:change': 'onChange',
    'on:input': 'onInput',
  }),
)

const booleanAttributes = new Set([
  'checked',
  'controls',
  'disabled',
  'formnovalidate',
  'hidden',
  'multiple',
  'novalidate',
  'open',
  'readonly',
  'required',
  'selected',
])

function inlineStyle(source: string) {
  const list = parse(source, { context: 'declarationList', positions: true, parseValue: false })
  if (list.type !== 'DeclarationList') return {}
  return Object.fromEntries(
    list.children.toArray().flatMap((node) => {
      if (node.type !== 'Declaration' || !node.value.loc) return []
      const name = node.property.startsWith('--')
        ? node.property
        : node.property
            .toLowerCase()
            .replace(/^-ms-/, 'ms-')
            .replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
      const value = source.slice(node.value.loc.start.offset, node.value.loc.end.offset).trim()
      return [[name, node.important ? `${value} !important` : value]]
    }),
  )
}

type Props = Record<string, unknown>
type SelectOptionProps = { children?: ReactNode; selected?: boolean; value?: string }

function selectedOptions(children: unknown, values: string[]): unknown {
  if (Array.isArray(children)) return children.map((child) => selectedOptions(child, values))
  if (!isValidElement<SelectOptionProps>(children)) return children
  if (children.type === 'option') {
    if (children.props.selected) values.push(String(children.props.value ?? children.props.children ?? ''))
    if ('selected' in children.props) return cloneElement(children, { selected: undefined })
  } else if (children.type === 'optgroup' || children.type === Fragment) {
    return cloneElement(children, { children: selectedOptions(children.props.children, values) as ReactNode })
  }
  return children
}

function keyedSlot(children: readonly ReactNode[]): ReactNode[] {
  return children.map((child, index) => {
    if (Array.isArray(child)) return keyedSlot(child)
    if (!isValidElement(child) || child.key !== null) return child
    return cloneElement(child, { key: `faifo-slot-${index}` })
  })
}

function adapt(renderer: typeof reactJsx, type: Parameters<typeof reactJsx>[0], props: Props, key?: Key) {
  // Static JSX siblings are already handled by jsxs. A raw array inside an
  // authored slot still needs keys, which are positional when none are supplied.
  if (Array.isArray(props.children)) {
    const children = props.children as ReactNode[]
    props = {
      ...props,
      children:
        renderer === reactJsxs
          ? children.map((child) => (Array.isArray(child) ? keyedSlot(child) : child))
          : keyedSlot(children),
    }
  }
  if (typeof type !== 'string') return renderer(type, props, key)
  const attributes: Props = Object.fromEntries(
    Object.entries(props).map(([name, value]) => [
      attributeNames.get(name) ?? name,
      name === 'style' && typeof value === 'string'
        ? inlineStyle(value)
        : booleanAttributes.has(name)
          ? value !== null && value !== undefined && value !== false
          : value,
    ]),
  )

  if (type === 'input' || type === 'textarea' || type === 'select') {
    if (
      'value' in attributes &&
      (type !== 'input' || !['checkbox', 'radio', 'file'].includes(String(props.type)))
    ) {
      attributes.defaultValue = attributes.value
      delete attributes.value
    }
    if (type === 'input' && 'checked' in attributes) {
      attributes.defaultChecked = attributes.checked
      delete attributes.checked
    }
    if (type === 'textarea' && attributes.children != null) {
      attributes.defaultValue ??= attributes.children
      delete attributes.children
    }
    if (type === 'select') {
      const values: string[] = []
      attributes.children = selectedOptions(attributes.children, values)
      if (values.length && attributes.defaultValue == null) {
        attributes.defaultValue = attributes.multiple ? values : values.at(-1)
      }
    }
  }
  return renderer(type, attributes, key)
}

export const jsx = (type: Parameters<typeof reactJsx>[0], props: Props, key?: Key) =>
  adapt(reactJsx, type, props, key)
export const jsxs = (type: Parameters<typeof reactJsx>[0], props: Props, key?: Key) =>
  adapt(reactJsxs, type, props, key)

export function each<T>(
  items: Iterable<T>,
  keyOf: (item: T, index: number) => unknown,
  render: (item: T, index: number) => ReactNode,
) {
  return Array.from(items, (item, index) => {
    const child = render(item, index)
    const key = String(keyOf(item, index))
    return isValidElement(child) ? cloneElement(child, { key }) : reactJsx(Fragment, { children: child }, key)
  })
}
