// Declarative RecordForm conditions. These are presentation rules, never authorization.
/** @typedef {{name: string, readOnlyWhen?: string, hiddenWhen?: string}} Rule */
/** @typedef {HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLButtonElement} Control */
/** @type {WeakMap<HTMLFormElement, { users: number, update: () => void, restore: () => void }>} */
const attached = new WeakMap()
const selector = 'form[data-field-dependencies]'

/** @param {HTMLFormElement} form @param {string | undefined} name */
const populated = (form, name) =>
  !!name &&
  Array.from(form.elements).some((node) => {
    if (
      !(
        node instanceof HTMLInputElement ||
        node instanceof HTMLSelectElement ||
        node instanceof HTMLTextAreaElement
      ) ||
      node.name !== name
    )
      return false
    if (node instanceof HTMLInputElement && (node.type === 'checkbox' || node.type === 'radio'))
      return node.checked
    return node.value.trim() !== ''
  })

/** @param {HTMLFormElement} form */
const bind = (form) => {
  /** @type {Rule[]} */
  let rules
  try {
    rules = JSON.parse(form.dataset.fieldDependencies || '[]')
  } catch {
    rules = []
  }
  if (!Array.isArray(rules)) rules = []
  /** @type {Map<Control, {disabled: boolean, readOnly: boolean}>} */
  const originals = new Map()
  /** @type {Map<HTMLElement, boolean | "until-found">} */
  const wrappers = new Map()
  const update = () => {
    for (const rule of rules) {
      if (!rule || typeof rule.name !== 'string') continue
      const field = Array.from(form.elements).find((node) => 'name' in node && node.name === rule.name)
      const wrapper = field?.closest('[data-ui="field"], [data-ui="form-field"]')
      if (!(wrapper instanceof HTMLElement)) continue
      if (!wrappers.has(wrapper)) wrappers.set(wrapper, wrapper.hidden)
      const hidden = populated(form, rule.hiddenWhen)
      const readOnly = populated(form, rule.readOnlyWhen)
      wrapper.hidden = wrappers.get(wrapper) || hidden
      for (const node of Array.from(form.elements).filter(
        (node) => 'name' in node && node.name === rule.name,
      )) {
        if (
          !(
            node instanceof HTMLInputElement ||
            node instanceof HTMLTextAreaElement ||
            node instanceof HTMLSelectElement ||
            node instanceof HTMLButtonElement
          )
        )
          continue
        if (!originals.has(node))
          originals.set(node, { disabled: node.disabled, readOnly: 'readOnly' in node && node.readOnly })
        const original = originals.get(node)
        if (!original) continue
        // Native readOnly keeps the value readable, focusable, and submitted. Choices use disabled.
        node.disabled =
          original.disabled ||
          hidden ||
          (readOnly &&
            (node instanceof HTMLSelectElement ||
              node instanceof HTMLButtonElement ||
              (node instanceof HTMLInputElement && ['checkbox', 'radio'].includes(node.type))))
        if ('readOnly' in node) node.readOnly = original.readOnly || readOnly
      }
    }
  }
  form.addEventListener('input', update)
  form.addEventListener('change', update)
  update()
  return {
    users: 0,
    update,
    restore: () => {
      form.removeEventListener('input', update)
      form.removeEventListener('change', update)
      for (const [node, original] of originals) {
        node.disabled = original.disabled
        if ('readOnly' in node) node.readOnly = original.readOnly
      }
      for (const [wrapper, hidden] of wrappers) wrapper.hidden = hidden
    },
  }
}

/** Attach to a page or modal; repeated attachment shares state and restores only after the last dispose.
 * @param {Document | HTMLElement} [root]
 */
export const attachFieldDependencies = (root = document) => {
  /** @type {Set<HTMLFormElement>} */
  const forms = new Set()
  const scan = () => {
    for (const form of forms) {
      if (root === form || root.contains(form)) continue
      const entry = attached.get(form)
      if (entry && --entry.users === 0) {
        entry.restore()
        attached.delete(form)
      }
      forms.delete(form)
    }
    const candidates = [...root.querySelectorAll(selector)]
    if (root instanceof HTMLFormElement && root.matches(selector)) candidates.unshift(root)
    for (const node of candidates) {
      if (!(node instanceof HTMLFormElement)) continue
      let entry = attached.get(node)
      if (!entry) {
        entry = bind(node)
        attached.set(node, entry)
      }
      if (!forms.has(node)) {
        forms.add(node)
        entry.users++
      }
      entry.update()
    }
  }
  scan()
  const observer = new MutationObserver(scan)
  observer.observe(root, { childList: true, subtree: true })
  return () => {
    observer.disconnect()
    for (const form of forms) {
      const entry = attached.get(form)
      if (entry && --entry.users === 0) {
        entry.restore()
        attached.delete(form)
      }
    }
    forms.clear()
  }
}
