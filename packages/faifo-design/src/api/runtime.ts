import { classTokens, dynamicRules, stylesheet } from './stylesheet.ts'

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
  const rules = new Map<string, string[]>()

  const scanElement = (element: Element) => {
    for (const name of classTokens(element.getAttribute('class') ?? '')) {
      if (rules.has(name)) continue
      const generated = dynamicRules(name)
      if (generated.length) rules.set(name, generated)
    }
  }

  const scan = (node: Document | ShadowRoot | Element) => {
    if ('getAttribute' in node) scanElement(node)
    for (const element of node.querySelectorAll('[class]')) scanElement(element)
  }

  scan(root)
  if (rules.size) style.textContent = stylesheet(rules)
  target.append(style)

  const observer = new Observer((mutations) => {
    const previousSize = rules.size
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') {
        if (root.contains(mutation.target)) scanElement(mutation.target as Element)
        continue
      }
      for (const node of mutation.addedNodes) {
        if (node.nodeType === 1 && root.contains(node)) scan(node as Element)
      }
    }
    if (rules.size !== previousSize) style.textContent = stylesheet(rules)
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
