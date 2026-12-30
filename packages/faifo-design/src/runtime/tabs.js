// @ts-check

/**
 * A tab bar scrolls sideways when its tabs do not fit, as on a phone, and a page can open on a tab that
 * is off the edge. This scrolls the bar, never the page, so the active tab is in view: once when the
 * bar appears and again when another tab becomes active. A bar the person scrolled stays where it is.
 */

const BAR = '[data-ui="tabs"][data-pattern="tabs"]'
const ACTIVE = '[data-ui="tab"][data-active="true"]'
/** Room left beside the revealed tab, so its neighbour shows that the bar goes on. */
const PEEK = 24

/** @param {Element} bar @param {Element} tab */
const reveal = (bar, tab) => {
  const frame = bar.getBoundingClientRect()
  const box = tab.getBoundingClientRect()
  if (box.left < frame.left) bar.scrollLeft += box.left - frame.left - PEEK
  else if (box.right > frame.right)
    // A tab wider than the bar keeps its start in view.
    bar.scrollLeft += Math.min(box.right - frame.right + PEEK, box.left - frame.left)
}

/** @param {Document | Element} root */
export const attachTabReveal = (root) => {
  const doc = root.nodeType === 9 ? /** @type {Document} */ (root) : root.ownerDocument
  const view = doc?.defaultView
  if (!doc || !view) return () => {}
  /** @type {WeakMap<Element, Element>} */
  const revealed = new WeakMap()
  const update = () => {
    for (const bar of root.querySelectorAll(BAR)) {
      const tab = bar.querySelector(ACTIVE)
      // A bar with no width is not on screen yet, such as one in a closed dialog: try again later.
      if (!tab || bar.clientWidth === 0 || revealed.get(bar) === tab) continue
      revealed.set(bar, tab)
      reveal(bar, tab)
    }
  }
  update()
  if (typeof view.MutationObserver !== 'function') return () => {}
  const observer = new view.MutationObserver(update)
  observer.observe(root.nodeType === 9 ? doc.documentElement : root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-active', 'open', 'hidden'],
  })
  return () => observer.disconnect()
}
