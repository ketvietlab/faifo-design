import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'
import { buildExample, readExample } from '../site/examples.mjs'

/** @param {import('node:test').TestContext} t @param {string} scenario */
function preview(t, scenario) {
  const example = readExample('ketjs-view', scenario)
  assert.ok(example)
  const output = buildExample(
    example,
    'ketjs-view',
    scenario,
    fileURLToPath(new URL('../public/', import.meta.url)),
  )
  const script = output.find(({ path }) => path.endsWith('/preview.js'))
  assert.ok(script)
  const dom = new JSDOM('<main id="example-root"></main>', {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    url: 'https://example.test/',
  })
  t.after(() => dom.window.close())
  const { document } = dom.window
  dom.window.eval(Buffer.from(script.contents).toString())
  return { document, window: dom.window }
}

/**
 * @template {Element} T
 * @param {ParentNode} root
 * @param {string} selector
 * @returns {T}
 */
function get(root, selector) {
  const element = root.querySelector(selector)
  assert.ok(element, selector)
  return /** @type {T} */ (element)
}

/** @param {ParentNode} root @param {string} label */
function click(root, label) {
  const button = Array.from(root.querySelectorAll('button')).find(
    (element) => element.getAttribute('aria-label') === label || element.textContent?.trim() === label,
  )
  assert.ok(button, label)
  button.click()
}

test('ketjs-view project form validates required fields and saves a valid edit', (t) => {
  const { document } = preview(t, 'form')
  const form = /** @type {HTMLFormElement} */ (get(document, '#project-form'))
  const status = get(document, '#save-status')
  const name = /** @type {HTMLInputElement} */ (get(form, 'input[name="name"]'))
  const email = /** @type {HTMLInputElement} */ (get(form, 'input[name="email"]'))
  const owner = /** @type {HTMLSelectElement} */ (get(form, 'select[name="owner"]'))
  const dueDate = /** @type {HTMLInputElement} */ (get(form, 'input[name="dueDate"]'))

  assert.deepEqual(
    [...owner.options].filter((option) => option.value).map((option) => option.text),
    ['Alex Chen', 'Priya Nair', 'Sam Okafor'],
  )
  assert.equal(dueDate.type, 'date')
  assert.equal(dueDate.required, false)
  click(form, 'Save project')
  assert.equal(form.checkValidity(), false)
  assert.equal(status.textContent, '')

  name.value = 'Website refresh'
  email.value = 'invalid'
  click(form, 'Save project')
  assert.equal(email.validity.typeMismatch, true)
  assert.equal(status.textContent, '')

  email.value = 'project@example.test'
  click(form, 'Save project')
  assert.equal(status.textContent, 'Saved project: Website refresh.')
})

test('ketjs-view project list combines text and status filters and explains the demo export', async (t) => {
  const { document, window } = preview(t, 'list')
  const table = get(document, 'table')
  const names = () =>
    [...table.querySelectorAll('tbody tr td:first-child')].map((cell) => cell.textContent?.trim())
  assert.deepEqual(names(), [
    'Website refresh',
    'Mobile onboarding',
    'Data warehouse migration',
    'Support portal',
    'Billing audit',
    'Design system rollout',
  ])
  const search = /** @type {HTMLInputElement} */ (get(document, 'input[aria-label="Search projects"]'))
  search.value = 'Alex Chen'
  search.dispatchEvent(new window.Event('input', { bubbles: true }))
  search.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  await setImmediate()
  assert.deepEqual(names(), ['Website refresh', 'Support portal'])

  get(document, 'summary[aria-controls="project-search-preset-0-panel"]').dispatchEvent(
    new window.MouseEvent('click', { bubbles: true, cancelable: true }),
  )
  click(document, 'Done')
  await setImmediate()
  assert.deepEqual(names(), ['Support portal'])
  click(document, 'Export projects')
  assert.equal(get(document, '[data-ui="toast-title"]').textContent, 'this is a demo')
})

test('ketjs-view gallery and project-owner islands open, navigate, select and preview creation', async (t) => {
  const { document, window } = preview(t, 'islands')
  assert.equal(document.querySelectorAll('[data-ui="lightbox-thumb"]').length, 3)
  assert.equal(document.querySelector('[role="dialog"]'), null)
  click(document, 'Open Jacket, front')
  assert.equal(get(document, '[role="dialog"]').getAttribute('aria-label'), 'Jacket, front')
  click(document, 'Next image')
  assert.equal(get(document, '[role="dialog"]').getAttribute('aria-label'), 'Jacket, back')
  click(document, 'Close')
  assert.equal(document.querySelector('[role="dialog"]'), null)

  click(document, 'Project owner')
  click(document, 'Priya Nair')
  await setImmediate()
  assert.equal(get(document, 'output').textContent, 'Selected: Priya Nair.')

  click(document, 'Project owner')
  click(document, 'Alex Chen')
  await setImmediate()
  assert.equal(get(document, 'output').textContent, 'Selected: Alex Chen.')

  click(document, 'Project owner')
  const owner = /** @type {HTMLInputElement} */ (get(document, 'input[aria-label="Search owners"]'))
  owner.value = 'Casey Morgan'
  owner.dispatchEvent(new window.Event('input', { bubbles: true }))
  click(document, 'Create “Casey Morgan”')
  await setImmediate()
  assert.equal(get(document, '[data-ui="toast-title"]').textContent, 'This is a demo: nothing was saved.')
  assert.equal(get(document, 'output').textContent, 'Selected: Alex Chen.')
})
