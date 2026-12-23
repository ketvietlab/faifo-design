// While a table reads its next rows it keeps the old ones on screen, dimmed. Those rows are about to go:
// a click that opens, selects or deletes one would act on a record the reader is no longer asking for.
// The guard takes the click and the Enter or Space before the page hears them. Focus stays where it is,
// Tab leaves the row, and the headings, tools and pager keep working, so the reader can ask again.

const STALE = '[data-ui="faifo-table"][aria-busy="true"]'
const PART =
  '[data-ui="ft-row"], [data-ui="ft-group-row"], [data-ui="ft-group-pager"], [data-ui="ft-selection-target"]'
const TYPING = 'textarea, select, input:not([type="checkbox"]):not([type="radio"]):not([type="button"])'

/** @param {Event} event */
export const guardBusyRow = (event) => {
  const target = /** @type {Element | null} */ (event.target)
  if (!target?.closest) return
  if (event.type === 'keydown') {
    const { key } = /** @type {KeyboardEvent} */ (event)
    if (key !== 'Enter' && (key !== ' ' || target.closest(TYPING))) return
  }
  const part = target.closest(PART)
  if (!part?.closest(STALE)) return
  event.preventDefault()
  event.stopImmediatePropagation()
}

const EVENTS = ['click', 'auxclick', 'dblclick', 'keydown']
const attached = new WeakSet()

/**
 * Guard every busy table of a page. It listens on the window, ahead of any listener of the document.
 * @param {Document} doc
 * @returns {() => void}
 */
export const attachBusyTables = (doc = document) => {
  const target = doc.defaultView
  if (!target?.addEventListener || attached.has(doc)) return () => {}
  attached.add(doc)
  for (const type of EVENTS) target.addEventListener(type, guardBusyRow, true)
  return () => {
    for (const type of EVENTS) target.removeEventListener(type, guardBusyRow, true)
    attached.delete(doc)
  }
}

/**
 * The same guard for one table that a page without the runtime mounts.
 * @param {HTMLElement} root
 * @param {AbortSignal} signal
 */
export const guardBusyRows = (root, signal) => {
  for (const type of EVENTS) root.addEventListener(type, guardBusyRow, { capture: true, signal })
}
