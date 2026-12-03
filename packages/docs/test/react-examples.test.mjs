import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { buildSync } from 'esbuild'
import { JSDOM, VirtualConsole } from 'jsdom'

/** @param {import('node:test').TestContext} t @param {string} scenario @param {string} ready */
async function preview(t, scenario, ready) {
  const entry = fileURLToPath(new URL(`../../../examples/react/${scenario}/entry.tsx`, import.meta.url))
  const { outputFiles } = buildSync({
    entryPoints: [entry],
    bundle: true,
    write: false,
    jsx: 'automatic',
    jsxImportSource: 'react',
    loader: { '.css': 'empty' },
    define: { 'process.env.NODE_ENV': '"development"' },
  })

  const virtualConsole = new VirtualConsole()
  /** @type {string[]} */
  const warnings = []
  /** @param {...unknown} args */
  const recordWarning = (...args) => warnings.push(args.map(String).join(' '))
  virtualConsole.on('warn', recordWarning)
  virtualConsole.on('error', recordWarning)
  virtualConsole.on('jsdomError', recordWarning)
  const { window } = new JSDOM('<main id="example-root" data-faifo-design></main>', {
    pretendToBeVisual: true,
    runScripts: 'outside-only',
    virtualConsole,
  })
  Object.defineProperty(window, 'matchMedia', { value: () => ({ matches: false }) })
  window.HTMLDialogElement.prototype.close ??= function () {
    this.open = false
  }
  t.after(() => {
    window.close()
    assert.deepEqual(warnings, [])
  })

  window.eval(outputFiles[0].text)
  const document = window.document
  await until(window, () => document.querySelector(ready))
  return window
}

/**
 * @template T
 * @param {JSDOM['window']} window
 * @param {() => T} check
 * @returns {Promise<NonNullable<T>>}
 */
async function until(window, check) {
  const deadline = Date.now() + 2000
  do {
    const result = check()
    if (result) return result
    await new Promise((resolve) => window.setTimeout(resolve, 10))
  } while (Date.now() < deadline)
  assert.fail('The expected preview update never appeared')
}

/**
 * @template {HTMLElement} T
 * @param {ParentNode} container
 * @param {string} selector
 * @param {{new (...args: never[]): T}} type
 */
function get(container, selector, type) {
  const element = container.querySelector(selector)
  assert.ok(element instanceof type, selector)
  return element
}

test('React form validates and saves native field values', async (t) => {
  const window = await preview(t, 'form', '#project-form')
  const { document } = window
  const form = get(document, '#project-form', window.HTMLFormElement)
  const status = get(document, '#save-status', window.HTMLElement)
  const save = get(form, 'button[type="submit"]', window.HTMLButtonElement)
  const owner = get(form, 'select[name="owner"]', window.HTMLSelectElement)
  const name = get(form, 'input[name="name"]', window.HTMLInputElement)
  const email = get(form, 'input[name="email"]', window.HTMLInputElement)
  const dueDate = get(form, 'input[name="dueDate"]', window.HTMLInputElement)
  assert.deepEqual(Array.from(owner.options, ({ value, text }) => [value, text]).slice(-3), [
    ['alex-chen', 'Alex Chen'],
    ['priya-nair', 'Priya Nair'],
    ['sam-okafor', 'Sam Okafor'],
  ])
  assert.equal(dueDate.type, 'date')

  save.click()
  assert.equal(name.validity.valueMissing, true)
  assert.equal(status.textContent, '')
  name.value = 'Website refresh'
  email.value = 'invalid'
  save.click()
  assert.equal(email.validity.typeMismatch, true)
  assert.equal(status.textContent, '')

  email.value = 'owner@example.test'
  save.click()
  await until(window, () => status.textContent === 'Saved project: Website refresh.')
  assert.equal(name.value, 'Website refresh')
})

test('React list combines search text and status filters', async (t) => {
  const window = await preview(t, 'list', 'tbody tr')
  const { document } = window
  const names = () =>
    Array.from(document.querySelectorAll('tbody tr td:first-child'), (cell) => cell.textContent.trim())
  assert.equal(names().length, 6)

  const search = get(document, 'input[aria-label="Search projects"]', window.HTMLInputElement)
  search.value = 'Alex Chen'
  search.dispatchEvent(new window.Event('input', { bubbles: true }))
  await until(window, () => names().length === 2)
  assert.deepEqual(names(), ['Website refresh', 'Support portal'])

  get(document, 'summary[data-section="filter"]', window.HTMLElement).click()
  const done = await until(window, () =>
    Array.from(document.querySelectorAll('button')).find((button) => button.textContent.trim() === 'Done'),
  )
  done.click()
  await until(window, () => names().length === 1)
  assert.deepEqual(names(), ['Support portal'])
})

test('React islands open the gallery and choose a project owner', async (t) => {
  const window = await preview(t, 'islands', '[data-ui="lightbox-thumb"]')
  const { document } = window
  const thumbnails = document.querySelectorAll('[data-ui="lightbox-thumb"]')
  assert.equal(thumbnails.length, 3)
  get(document, '[data-ui="lightbox-thumb"]', window.HTMLButtonElement).click()
  const dialog = await until(window, () => document.querySelector('[role="dialog"]'))
  assert.ok(dialog.querySelector('img[alt="Jacket, front"]'))
  get(dialog, 'button[aria-label="Close"]', window.HTMLButtonElement).click()
  await until(window, () => !document.querySelector('[role="dialog"]'))

  get(document, '[data-ui="relation-trigger"]', window.HTMLButtonElement).click()
  const priya = await until(window, () =>
    Array.from(document.querySelectorAll('[role="option"]')).find(
      (option) => option.textContent.trim() === 'Priya Nair',
    ),
  )
  assert.ok(priya instanceof window.HTMLElement)
  priya.click()
  await until(
    window,
    () => get(document, '#owner-selection', window.HTMLElement).textContent === 'Selected owner: Priya Nair.',
  )
})

test('React islands create a demo owner and show that nothing was saved', async (t) => {
  const window = await preview(t, 'islands', '[data-ui="relation-trigger"]')
  const { document } = window
  assert.equal(document.querySelector('[data-ui="toast"]'), null)

  for (const name of ['Mina Park', 'Jordan Lee']) {
    const previousToast = document.querySelector('[data-ui="toast"]')
    get(document, '[data-ui="relation-trigger"]', window.HTMLButtonElement).click()
    const search = get(document, '[data-ui="relation-search"]', window.HTMLInputElement)
    search.value = name
    search.dispatchEvent(new window.Event('input', { bubbles: true }))
    const create = await until(window, () =>
      Array.from(document.querySelectorAll('button')).find(
        (button) => button.textContent.trim() === `Create “${name}”`,
      ),
    )
    create.click()
    await until(
      window,
      () => document.querySelector('#owner-selection')?.textContent === `Selected owner: ${name}.`,
    )
    const toast = get(document, '[data-ui="toast"]', window.HTMLElement)
    assert.notEqual(toast, previousToast)
    assert.equal(toast.textContent.trim(), 'This is a demo: nothing was saved.')
  }
})

test('React todo validates titles and manages tasks through the filtered list', async (t) => {
  const window = await preview(t, 'todo', '#todo-title')
  const { document } = window
  const title = get(document, '#todo-title', window.HTMLInputElement)
  const count = get(document, 'output', window.HTMLElement)
  const tasks = () =>
    Array.from(document.querySelectorAll('[role="listitem"] label'), (label) => label.textContent.trim())
  /** @param {string} label */
  const button = (label) => {
    const match = Array.from(document.querySelectorAll('button')).find(
      (candidate) => candidate.textContent.trim() === label,
    )
    assert.ok(match, label)
    return match
  }
  const review = 'Review open pull requests'
  const release = 'Write the release notes'
  const plan = 'Plan the next sprint'
  const clear = button('Clear completed')
  const releaseCheckbox = get(document, '#t2', window.HTMLInputElement)
  assert.deepEqual(tasks(), [review, release, plan])
  assert.equal(releaseCheckbox.checked, true)
  assert.equal(count.textContent, '2 items left')
  assert.equal(clear.disabled, false)

  for (const blank of ['', '   ']) {
    title.value = blank
    title.dispatchEvent(new window.Event('input', { bubbles: true }))
    await until(window, () => title.getAttribute('aria-invalid') !== 'true')
    button('Add task').click()
    await until(window, () => title.getAttribute('aria-invalid') === 'true')
    const errorId = title.getAttribute('aria-describedby')
    assert.equal(document.getElementById(errorId ?? '')?.textContent, 'Enter a task title.')
    assert.deepEqual(tasks(), [review, release, plan])
  }

  title.value = '  Ship the demo  '
  button('Add task').click()
  await until(window, () => count.textContent === '3 items left')
  assert.deepEqual(tasks(), [review, release, plan, 'Ship the demo'])
  assert.equal(title.value, '')
  assert.notEqual(title.getAttribute('aria-invalid'), 'true')

  const reviewCheckbox = get(document, '#t1', window.HTMLInputElement)
  reviewCheckbox.click()
  await until(window, () => count.textContent === '2 items left')
  assert.equal(reviewCheckbox.checked, true)
  button('Active').click()
  await until(window, () => button('Active').getAttribute('aria-pressed') === 'true')
  assert.deepEqual(tasks(), [plan, 'Ship the demo'])

  button('Completed').click()
  await until(window, () => button('Completed').getAttribute('aria-pressed') === 'true')
  assert.deepEqual(tasks(), [review, release])
  get(document, '#t1', window.HTMLInputElement).click()
  await until(window, () => count.textContent === '3 items left')
  assert.deepEqual(tasks(), [release])

  clear.click()
  await until(window, () => document.querySelector('[data-ui="empty"]'))
  assert.match(document.body.textContent, /No tasks to show/u)
  assert.equal(clear.disabled, true)
  assert.equal(count.textContent, '3 items left')
  button('All').click()
  await until(window, () => button('All').getAttribute('aria-pressed') === 'true')
  assert.deepEqual(tasks(), [review, plan, 'Ship the demo'])
  assert.equal(get(document, '#t1', window.HTMLInputElement).checked, false)

  get(document, 'form[aria-label="Delete Plan the next sprint"] button', window.HTMLButtonElement).click()
  await until(window, () => count.textContent === '2 items left')
  assert.deepEqual(tasks(), [review, 'Ship the demo'])
})
