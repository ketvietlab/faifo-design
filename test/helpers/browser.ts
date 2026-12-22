import { JSDOM } from 'jsdom'

/**
 * A page for tests of browser behaviour: jsdom's document, with the globals the components read put on
 * `globalThis` until `restore`. jsdom lays nothing out and opens no
 * dialog, so geometry and modal sheets stay with the browser checks.
 */
export const openPage = (body = '', lang = 'en') => {
  const dom = new JSDOM(`<!doctype html><html lang="${lang}"><body>${body}</body></html>`, {
    url: 'https://app.test/orders',
    pretendToBeVisual: true,
  })
  const { window } = dom
  const names = [
    'window',
    'document',
    'location',
    'history',
    'Node',
    'Element',
    'HTMLElement',
    'HTMLInputElement',
    'HTMLSelectElement',
    'HTMLFormElement',
    'HTMLDetailsElement',
    'AbortController',
    'AbortSignal',
    'Event',
    'CustomEvent',
    'KeyboardEvent',
    'MouseEvent',
    'MutationObserver',
    'FormData',
    'CSS',
    'ResizeObserver',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'getComputedStyle',
  ]
  const held = names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const)
  const source = window as unknown as Record<string, unknown>
  for (const name of names) {
    const value = name === 'window' ? window : source[name]
    if (value !== undefined) Object.defineProperty(globalThis, name, { value, configurable: true })
  }
  return {
    window,
    document: window.document as unknown as Document,
    restore: () => {
      for (const [name, descriptor] of held)
        if (descriptor) Object.defineProperty(globalThis, name, descriptor)
        else Reflect.deleteProperty(globalThis, name)
      window.close()
    },
  }
}
