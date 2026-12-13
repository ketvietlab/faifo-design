// @ts-check

/**
 * A fixed dock makes room for itself: the page keeps scroll room under its last row, toasts move to
 * the top end, and a modal sheet or dialog ends above the dock. The stylesheet reads that from
 * `--faifo-dock-presence` with a container style query. A browser without container style queries
 * (Firefox before 151, Safari before 18) cannot, so there this marks each scope that holds a fixed
 * dock with `data-faifo-dock-presence="fixed"`, which the stylesheet reads instead, and keeps the mark
 * current as docks come, go or change placement. A browser with style queries gets nothing: no
 * observer and no attribute.
 */

export const DOCK_PRESENCE_ATTRIBUTE = 'data-faifo-dock-presence'
const SCOPE = '[data-faifo-design]'
const FIXED_DOCK = '[data-ui="dock-region"][data-placement="fixed"] > [data-ui="dock"]'

/**
 * Whether this document's browser answers container style queries. The stylesheet states it as
 * `--faifo-style-queries: on` on a scope (or, for a scope on the root element, on its body) from
 * inside a style query, so a browser that does not evaluate them leaves the property unset.
 * @param {Element} scope
 */
export const answersStyleQueries = (scope) => {
  const view = scope.ownerDocument.defaultView
  if (!view || typeof view.getComputedStyle !== 'function') return false
  const probe = scope.parentElement === null && scope.ownerDocument.body ? scope.ownerDocument.body : scope
  return view.getComputedStyle(probe).getPropertyValue('--faifo-style-queries').trim() === 'on'
}

/** @type {WeakMap<Document, { users: number, stop: () => void }>} */
const watchers = new WeakMap()

/**
 * @param {Document} doc
 * @param {{ styleQueries?: boolean }} options
 */
const watch = (doc, options) => {
  const view = doc.defaultView
  if (!view || typeof view.MutationObserver !== 'function') return () => {}
  /** @type {boolean | undefined} */
  let styleQueries = options.styleQueries
  /** @type {MutationObserver | null} */
  let observer = null
  const marked = () => doc.querySelectorAll(`[${DOCK_PRESENCE_ATTRIBUTE}]`)
  const update = () => {
    const scopes = doc.querySelectorAll(SCOPE)
    if (scopes.length === 0) return
    // Asked once, on the first scope the page renders with its stylesheet.
    styleQueries ??= answersStyleQueries(scopes[0])
    if (styleQueries) {
      observer?.disconnect()
      observer = null
      for (const scope of marked()) scope.removeAttribute(DOCK_PRESENCE_ATTRIBUTE)
      return
    }
    for (const scope of scopes) {
      const holds = scope.querySelector(FIXED_DOCK) !== null
      if (holds && scope.getAttribute(DOCK_PRESENCE_ATTRIBUTE) !== 'fixed')
        scope.setAttribute(DOCK_PRESENCE_ATTRIBUTE, 'fixed')
      else if (!holds && scope.hasAttribute(DOCK_PRESENCE_ATTRIBUTE))
        scope.removeAttribute(DOCK_PRESENCE_ATTRIBUTE)
    }
  }
  let queued = false
  const schedule = () => {
    if (queued) return
    queued = true
    queueMicrotask(() => {
      queued = false
      if (observer) update()
    })
  }
  if (styleQueries !== true) {
    observer = new view.MutationObserver(schedule)
    // A dock comes or goes as a child; its region changes placement through its attribute.
    observer.observe(doc, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-placement'],
    })
  }
  update()
  return () => {
    observer?.disconnect()
    observer = null
    for (const scope of marked()) scope.removeAttribute(DOCK_PRESENCE_ATTRIBUTE)
  }
}

/**
 * Keep the dock-presence mark for the document `root` belongs to. Islands attach the runtime one by
 * one, and a scope can hold a dock outside the island, so one watcher serves the whole document and
 * stops with its last user.
 * @param {Document | HTMLElement} root
 * @param {{ styleQueries?: boolean }} [options] `styleQueries` overrides the browser's answer (tests).
 */
export const attachDockPresence = (root, options = {}) => {
  const doc = root.ownerDocument ?? /** @type {Document} */ (root)
  const current = watchers.get(doc)
  if (current) current.users += 1
  else watchers.set(doc, { users: 1, stop: watch(doc, options) })
  let attached = true
  return () => {
    if (!attached) return
    attached = false
    const watcher = watchers.get(doc)
    if (!watcher) return
    watcher.users -= 1
    if (watcher.users > 0) return
    watchers.delete(doc)
    watcher.stop()
  }
}
