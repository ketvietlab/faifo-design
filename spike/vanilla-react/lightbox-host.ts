import { domHost, mount } from '@ketvietlab/ketjs-view'
import { createElement, useEffect, useRef } from 'react'
import { createLightboxView } from '../../packages/faifo-design/src/interactions/lightbox/index.tsx'

export function LightboxHost({ id, config, revision, children }) {
  const host = useRef(null)

  useEffect(() => {
    const node = host.current
    const document = node.ownerDocument
    const lifetime = new document.defaultView.AbortController()
    const island = createLightboxView({ id, config })
    const mounted = mount(domHost(document), node, island.view)
    const dispose = () => {
      lifetime.abort()
      mounted.dispose()
      // Remove only the nodes in the imperative mount; React owns the host itself.
      node.replaceChildren()
      island.dispose?.()
    }

    try {
      island.mount?.({ root: node, lifetime: lifetime.signal })
    } catch (error) {
      dispose()
      throw error
    }

    return dispose
  }, [id, config])

  return createElement('div', { ref: host, 'data-revision': revision }, children)
}
