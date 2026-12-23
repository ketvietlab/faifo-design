/**
 * The parts of a component a page's own script works with, found from any node inside it.
 *
 * A page that opens a row from its cells, moves focus to the first refused field or leaves Escape to an
 * open editor needs these elements and nothing else of the markup. These functions are that contract:
 * the `data-ui` hooks they read may change with the component, their results do not. Each takes an event
 * target or `document.activeElement` as it is and returns null outside its component.
 */

const FIELD = '[data-ui="field"]'
const FIELD_ERROR = '[data-ui="field-error"]'
const CONTROL =
  ':is(input, select, textarea):not([type="hidden"]):not([aria-hidden="true"]), button[aria-haspopup]'
const COMBOBOX = '[data-ui="combobox"], [data-ui="relation-select"]'
const TABLE = '[data-ui="faifo-table"]'
const ROW = '[data-ui="ft-row"]'
const GRID = '[data-ui="faifo-grid"]'
const CELL = '[data-ui="fg-cell"]'

/** @typedef {HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement} FieldControl */

/**
 * @typedef {{
 *   field: HTMLElement,
 *   control: FieldControl | null,
 *   error: HTMLElement | null,
 *   message: string,
 *   invalid: boolean,
 * }} FieldParts `control` is the one the node is, else the first the reader can use; `message` is the
 * text of `error`.
 */

/**
 * @typedef {{
 *   kind: 'combobox' | 'relation-select',
 *   element: HTMLElement,
 *   input: HTMLElement | null,
 *   open: boolean,
 *   listbox: HTMLElement | null,
 *   options: HTMLElement[],
 *   option: HTMLElement | null,
 *   value: string,
 * }} ComboboxParts `input` holds focus and the open state, `option` is the one holding the node, and
 * `value` is what the control posts.
 */

/**
 * @typedef {{
 *   table: HTMLElement,
 *   row: HTMLElement,
 *   id: string,
 *   href: string | null,
 *   link: HTMLAnchorElement | null,
 *   checkbox: HTMLInputElement | null,
 *   current: boolean,
 *   busy: boolean,
 * }} TableRowParts `busy` is true while the row waits to be replaced and takes no command.
 */

/**
 * @typedef {{
 *   grid: HTMLElement,
 *   cell: HTMLElement | null,
 *   rowId: string | null,
 *   column: string | null,
 *   editor: HTMLInputElement | null,
 *   value: HTMLInputElement | null,
 * }} GridParts `editor` is the open cell editor of the grid, wherever the node is; `value` is the input
 * that posts the grid's changes.
 */

/**
 * @param {EventTarget | null | undefined} node
 * @param {string} selector
 * @returns {HTMLElement | null}
 */
const around = (node, selector) => {
  const at = /** @type {Node | null | undefined} */ (node)
  const element = at?.nodeType === 1 ? /** @type {Element} */ (at) : at?.parentElement
  return element?.closest?.(selector) ?? null
}

/**
 * @template {HTMLElement} T
 * @param {ParentNode} root
 * @param {string} selector
 * @returns {T | null}
 */
const first = (root, selector) => /** @type {T | null} */ (root.querySelector(selector))

/**
 * The field around a node: its frame, control and error message.
 * @param {EventTarget | null | undefined} node
 * @returns {FieldParts | null}
 */
export const fieldParts = (node) => {
  const field = around(node, FIELD)
  if (!field) return null
  /** @param {Element} part */
  const own = (part) => part.closest(FIELD) === field
  const controls = [...field.querySelectorAll(CONTROL)].filter(own)
  const control = controls.find((candidate) => candidate === node) ?? controls[0] ?? null
  const error = /** @type {HTMLElement | null} */ ([...field.querySelectorAll(FIELD_ERROR)].find(own) ?? null)
  return {
    field,
    control: /** @type {FieldControl | null} */ (control),
    error,
    message: error?.textContent?.trim() ?? '',
    invalid: field.getAttribute('data-invalid') === 'true',
  }
}

/**
 * The fields that show an error, in reading order: the first is where focus goes after a refused save.
 * @param {ParentNode} [root]
 * @returns {FieldParts[]}
 */
export const invalidFields = (root = document) =>
  [...root.querySelectorAll(`${FIELD}[data-invalid="true"]`)].flatMap((field) => fieldParts(field) ?? [])

/**
 * The combobox around a node: `Combobox` or `RelationSelect`.
 * @param {EventTarget | null | undefined} node
 * @returns {ComboboxParts | null}
 */
export const comboboxParts = (node) => {
  const element = around(node, COMBOBOX)
  if (!element) return null
  const relation = element.getAttribute('data-ui') === 'relation-select'
  const input = first(element, relation ? '[aria-haspopup="listbox"]' : '[role="combobox"]')
  const listbox = first(element, '[role="listbox"]')
  const posted = /** @type {HTMLInputElement | HTMLSelectElement | null} */ (
    element.querySelector(relation ? 'select[aria-hidden="true"]' : 'input[type="hidden"]')
  )
  const option = around(node, '[role="option"]')
  return {
    kind: relation ? 'relation-select' : 'combobox',
    element,
    input,
    open: input?.getAttribute('aria-expanded') === 'true',
    listbox,
    options: listbox ? /** @type {HTMLElement[]} */ ([...listbox.querySelectorAll('[role="option"]')]) : [],
    option: option && element.contains(option) ? option : null,
    value: posted?.value ?? '',
  }
}

/**
 * The table row around a node: the record it stands for and its controls. Null in the head, a group
 * heading or a placeholder.
 * @param {EventTarget | null | undefined} node
 * @returns {TableRowParts | null}
 */
export const tableRowParts = (node) => {
  const row = around(node, ROW)
  const table = row?.closest(TABLE)
  if (!row || !table || table.getAttribute('data-loading') === 'true') return null
  const link = /** @type {HTMLAnchorElement | null} */ (first(row, '[data-ui="ft-row-link"][data-primary]'))
  return {
    table: /** @type {HTMLElement} */ (table),
    row,
    id: row.getAttribute('data-row') ?? '',
    href: row.getAttribute('data-row-href') ?? link?.getAttribute('href') ?? null,
    link,
    checkbox: first(row, '[data-ui="ft-row-select"]'),
    current: row.getAttribute('data-current') === 'true',
    busy: table.getAttribute('aria-busy') === 'true',
  }
}

/**
 * The editable grid around a node, with the cell the node is in and the editor that is open.
 * @param {EventTarget | null | undefined} node
 * @returns {GridParts | null}
 */
export const gridParts = (node) => {
  const grid = around(node, GRID)
  if (!grid) return null
  const cell = around(node, CELL)
  return {
    grid,
    cell,
    rowId: cell?.closest('[data-row]')?.getAttribute('data-row') ?? null,
    column: cell?.getAttribute('data-kg-key') ?? null,
    editor: first(grid, '[data-ui="fg-editor"]'),
    value: first(grid, '[data-ui="fg-value"]'),
  }
}
