// @ts-check

let nextRailId = 0

/** @param {Document | HTMLElement} root */
export const attachRightRails = (root) => {
  const doc = root.ownerDocument ?? document
  const layouts = root.querySelectorAll('[data-ui="app-main-layout"]')
  /** @type {(() => void)[]} */
  const cleanups = []

  for (const layout of layouts) {
    if (!(layout instanceof HTMLElement) || layout.hasAttribute('data-rail-ready')) continue
    const tools = layout.querySelector(':scope > [data-ui="app-right-rail-tools"]')
    const toggle = tools?.querySelector('button')
    const label = toggle?.querySelector('[data-ui="action-label"]')
    const rail = layout.querySelector(':scope > [data-ui="app-right-rail"]')
    if (!(toggle instanceof HTMLButtonElement) || !label || !(rail instanceof HTMLElement)) continue
    const openLabel = label.textContent
    const closeLabel = tools?.getAttribute('data-close-label') ?? openLabel
    const originalId = rail.getAttribute('id')
    const originalControls = toggle.getAttribute('aria-controls')

    if (!rail.id) {
      let id
      do {
        id = `faifo-app-right-rail-${++nextRailId}`
      } while (doc.getElementById(id))
      rail.id = id
    }
    toggle.setAttribute('aria-controls', rail.id)
    layout.setAttribute('data-rail-ready', '')

    const isOpen = () => layout.hasAttribute('data-rail-open')
    /** @param {boolean} open */
    const setOpen = (open) => {
      layout.toggleAttribute('data-rail-open', open)
      toggle.setAttribute('aria-expanded', String(open))
      label.textContent = open ? closeLabel : openLabel
    }
    const onClick = () => {
      if (!toggle.getClientRects().length) return
      const open = !isOpen()
      setOpen(open)
      if (open) rail.focus()
      else toggle.focus()
    }
    /** @param {KeyboardEvent} event */
    const onKeydown = (event) => {
      const active = doc.activeElement
      if (
        event.defaultPrevented ||
        event.key !== 'Escape' ||
        !isOpen() ||
        !toggle.getClientRects().length ||
        !(active === toggle || rail.contains(active))
      )
        return
      event.preventDefault()
      setOpen(false)
      toggle.focus()
    }

    toggle.addEventListener('click', onClick)
    doc.addEventListener('keydown', onKeydown)
    cleanups.push(() => {
      toggle.removeEventListener('click', onClick)
      doc.removeEventListener('keydown', onKeydown)
      layout.removeAttribute('data-rail-ready')
      setOpen(false)
      if (originalId === null) rail.removeAttribute('id')
      else rail.setAttribute('id', originalId)
      if (originalControls === null) toggle.removeAttribute('aria-controls')
      else toggle.setAttribute('aria-controls', originalControls)
    })
  }
  return () => {
    for (const cleanup of cleanups) cleanup()
  }
}
