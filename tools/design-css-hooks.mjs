// The design-system hooks a stylesheet selects, shared by the governance and inventory checks.
// A hook is selected by its class (`.fd-button`) or by its attribute (`[data-ui="button"]`).
import { ident, parse, walk } from 'css-tree'

const CLASS_PREFIX = 'fd-'

/** @param {string} source @returns {string[]} hooks in source order, repeats included */
export const cssHooks = (source) => {
  /** @type {string[]} */
  const hooks = []
  walk(parse(source, { parseValue: false }), (node) => {
    if (node.type === 'ClassSelector') {
      const name = ident.decode(node.name)
      if (name.startsWith(CLASS_PREFIX)) hooks.push(name.slice(CLASS_PREFIX.length))
    } else if (node.type === 'AttributeSelector' && node.name.name === 'data-ui' && node.value) {
      hooks.push(node.value.type === 'String' ? node.value.value : ident.decode(node.value.name))
    }
  })
  return hooks
}

const COMPONENT_DIRECTORY =
  /\/(?:primitives|interactions|forms|data-display|data-operations|record|layouts|patterns)\//u
const OWNED_STYLESHEET =
  /\/(?:primitives|interactions|forms|data-display|data-operations|record|layouts|patterns)\/[^/]+\/[^/]+\.css$/u
const LEGACY = ['primitives.css', 'layouts.css', 'shell.css', 'flat.css', 'grouped.css', 'patterns.css']

/**
 * The stylesheets that select a hook without living below the component that owns it.
 *
 * @param {readonly string[]} paths @param {(path: string) => string} read
 */
export const misplacedStylesheets = (paths, read) =>
  paths.filter(
    (path) =>
      path.endsWith('.css') &&
      COMPONENT_DIRECTORY.test(path) &&
      !LEGACY.some((legacy) => path.endsWith(`/${legacy}`)) &&
      !OWNED_STYLESHEET.test(path) &&
      cssHooks(read(path)).length > 0,
  )
