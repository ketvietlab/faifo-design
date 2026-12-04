import {
  classTokens,
  compareRules,
  type DynamicRule,
  dynamicRule,
  type PreludeFeature,
  preludeRules,
  stylesheet,
} from './stylesheet.ts'

export type RuntimeOptions = {
  /** The document, shadow root, or element to scan. Defaults to document. */
  root?: Document | ShadowRoot | Element
  /** CSP nonce for the single style element that holds generated rules. */
  nonce?: string
}

let dispose: (() => void) | undefined

/** Scan the root and begin watching for new utilities. Replaces a previous start. */
export function start(options: RuntimeOptions = {}): void {
  const root = options.root ?? globalThis.document
  if (!root) return
  const document = root.ownerDocument ?? (root as Document)
  const Observer = document.defaultView?.MutationObserver
  if (!Observer) return

  stop()
  const scope = root.getRootNode()
  const target = 'host' in scope ? (scope as ShadowRoot) : (document.head ?? document.documentElement)
  const style = document.createElement('style')
  if (options.nonce !== undefined) style.nonce = options.nonce
  const seen = new Set<string>()
  const rules: DynamicRule[] = []
  const pending: DynamicRule[] = []
  const installed = new Set<PreludeFeature>()

  const scanElement = (element: Element) => {
    for (const name of classTokens(element.getAttribute('class') ?? '')) {
      if (seen.has(name)) continue
      const rule = dynamicRule(name)
      if (!rule) continue
      seen.add(name)
      pending.push(rule)
    }
  }

  const scan = (node: Document | ShadowRoot | Element) => {
    if ('getAttribute' in node) scanElement(node)
    for (const element of node.querySelectorAll('[class]')) scanElement(element)
  }

  scan(root)
  rules.push(...pending.sort(compareRules))
  pending.length = 0
  style.textContent = stylesheet(rules, installed)
  target.append(style)

  const observer = new Observer((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') {
        if (root.contains(mutation.target)) scanElement(mutation.target as Element)
        continue
      }
      for (const node of mutation.addedNodes) {
        if (node.nodeType === 1 && root.contains(node)) scan(node as Element)
      }
    }
    if (!pending.length) return
    const sheet = style.sheet
    const needsPropertyRules =
      sheet?.cssRules.length === rules.length + 1 && pending.some(({ css }) => css.includes('--faifo-api-'))
    if (!sheet || !rules.length || needsPropertyRules) {
      rules.push(...pending)
      rules.sort(compareRules)
      style.textContent = stylesheet(rules, installed)
    } else {
      let preludeEnd = sheet.cssRules.length - rules.length
      for (const rule of preludeRules(pending, installed)) {
        sheet.insertRule(rule, preludeEnd++)
      }
      const ruleOffset = sheet.cssRules.length - rules.length
      for (const rule of pending) {
        let left = 0
        let right = rules.length
        while (left < right) {
          const middle = (left + right) >>> 1
          if (compareRules(rules[middle], rule) < 0) left = middle + 1
          else right = middle
        }
        sheet.insertRule(rule.css, left + ruleOffset)
        rules.splice(left, 0, rule)
      }
    }
    pending.length = 0
  })
  observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
  dispose = () => {
    observer.disconnect()
    style.remove()
  }
}

/** Disconnect the observer and remove its generated stylesheet. */
export function stop(): void {
  dispose?.()
  dispose = undefined
}
