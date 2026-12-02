import { Children, cloneElement, isValidElement } from 'react'
import { Fragment, jsx as reactJsx, jsxs as reactJsxs } from 'react/jsx-runtime'

export { Fragment }

const attributeNames = {
  class: 'className',
  for: 'htmlFor',
  tabindex: 'tabIndex',
  formnovalidate: 'formNoValidate',
  readonly: 'readOnly',
  inputmode: 'inputMode',
  maxlength: 'maxLength',
  minlength: 'minLength',
  autocomplete: 'autoComplete',
  'on:input': 'onInput',
  'on:change': 'onChange',
  'on:blur': 'onBlur',
}

function inlineStyle(source) {
  // Handles the fixture's simple declarations. A general adapter needs a CSS parser.
  return Object.fromEntries(
    source
      .split(';')
      .filter((part) => part.trim())
      .map((part) => {
        const colon = part.indexOf(':')
        const name = part.slice(0, colon).trim()
        const property = name.startsWith('--')
          ? name
          : name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
        return [property, part.slice(colon + 1).trim()]
      }),
  )
}

function adapt(renderer, type, props, key) {
  if (typeof type !== 'string') return renderer(type, props, key)
  const attributes = Object.fromEntries(
    Object.entries(props).map(([name, value]) => [
      attributeNames[name] ?? name,
      name === 'style' && typeof value === 'string' ? inlineStyle(value) : value,
    ]),
  )

  if (type === 'select') {
    // Field emits option-level selection. React owns this through the select.
    const options = Children.map(attributes.children, (option) => {
      if (!isValidElement(option) || option.type !== 'option') return option
      if (option.props.selected) attributes.defaultValue = option.props.value
      return cloneElement(option, { selected: undefined })
    })
    attributes.children = options
  }

  return renderer(type, attributes, key)
}

export const jsx = (type, props, key) => adapt(reactJsx, type, props, key)
export const jsxs = (type, props, key) => adapt(reactJsxs, type, props, key)

export function each(items, keyOf, render) {
  return items.map((item, index) => {
    const child = render(item, index)
    const key = keyOf(item, index)
    return isValidElement(child) ? cloneElement(child, { key }) : reactJsx(Fragment, { children: child }, key)
  })
}
