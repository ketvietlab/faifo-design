import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate, setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'
import { buildExample, readExample } from '../site/examples.mjs'

/** @param {import('node:test').TestContext} t @param {string} scenario @param {string} search */
function preview(t, scenario, search = '') {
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
    url: `https://example.test/${search}`,
  })
  t.after(() => dom.window.close())
  const { document } = dom.window
  // This session clones JSON values. Keep their prototypes inside the browser realm.
  dom.window.eval('globalThis.structuredClone = (value) => JSON.parse(JSON.stringify(value))')
  dom.window.Element.prototype.scrollTo ??= () => {}
  Object.defineProperty(dom.window, 'CSS', { value: { escape: (/** @type {string} */ value) => value } })
  Object.defineProperty(dom.window, 'matchMedia', {
    value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  })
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

/** The name a screen reader gives the element: aria-labelledby, then aria-label. @param {Element} element */
function labelledBy(element) {
  const ids = element.getAttribute('aria-labelledby')?.split(/\s+/).filter(Boolean) ?? []
  return ids.map((id) => element.ownerDocument.getElementById(id)?.textContent?.trim() ?? '').join(' ')
}

/** @param {ParentNode} root @param {string} label */
function click(root, label) {
  const button = Array.from(root.querySelectorAll('button')).find(
    (element) =>
      labelledBy(element) === label ||
      element.getAttribute('aria-label') === label ||
      element.textContent?.trim() === label,
  )
  assert.ok(button, label)
  button.click()
}

test('ketjs-view project form displays contract and server issues and commits a valid edit', async (t) => {
  const { document, window } = preview(t, 'form')
  const form = /** @type {HTMLFormElement} */ (get(document, '#project-form'))
  const status = () => get(document, '#save-status').textContent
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
  /** @param {string} id */
  const error = (id) => get(form, `#${id}-error`).textContent?.trim()
  click(form, 'Save project')
  await setImmediate()
  assert.equal(error('project-name'), 'Enter a project name.')
  assert.equal(error('project-email'), 'Enter a contact email.')
  assert.equal(name.getAttribute('aria-invalid'), 'true')
  assert.match(name.getAttribute('aria-describedby') ?? '', /project-name-error/u)
  assert.equal(status(), '')

  name.value = 'Support portal'
  email.value = 'invalid'
  email.dispatchEvent(new window.Event('input', { bubbles: true }))
  click(form, 'Save project')
  await setImmediate()
  assert.equal(error('project-email'), 'Enter a valid email address.')
  assert.equal(status(), '')

  email.value = 'project@example.test'
  email.dispatchEvent(new window.Event('input', { bubbles: true }))
  click(form, 'Save project')
  assert.equal(form.getAttribute('aria-busy'), 'true')
  assert.equal(get(form, 'button[type="submit"]').textContent?.trim(), 'Saving project…')
  await setTimeout(400)
  assert.equal(error('project-name'), 'A project with this name already exists.')
  assert.equal(document.activeElement, name)
  assert.equal(status(), '')

  name.value = 'Website refresh'
  name.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.equal(form.querySelector('#project-name-error'), null)
  click(form, 'Save project')
  await setTimeout(400)
  assert.equal(status(), 'Saved project: Website refresh.')
  assert.equal(form.getAttribute('aria-busy'), 'false')
})

test('ketjs-view project list combines text and status filters and explains the demo export', async (t) => {
  const { document, window } = preview(t, 'list')
  const table = get(document, 'table')
  const results = get(document, 'output[aria-label="List results"]')
  const names = () =>
    [...table.querySelectorAll('tbody tr td:nth-child(2)')].map((cell) => cell.textContent?.trim())
  assert.deepEqual(names(), [
    'Website refresh',
    'Mobile onboarding',
    'Data warehouse migration',
    'Support portal',
    'Billing audit',
    'Design system rollout',
  ])
  assert.equal(results.textContent?.trim(), '6 of 6 projects · 0 selected')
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
  assert.equal(results.textContent?.trim(), '1 of 6 projects · 0 selected')
  const project = /** @type {HTMLInputElement} */ (
    get(document, 'input[aria-label="Select project: Support portal"]')
  )
  project.click()
  assert.equal(results.textContent?.trim(), '1 of 6 projects · 1 selected')
  click(document, 'Clear filters')
  await setImmediate()
  assert.deepEqual(names(), ['Website refresh', 'Support portal'])
  assert.equal(results.textContent?.trim(), '2 of 6 projects · 0 selected')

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
  const gallery = get(document, '#project-gallery').closest('[data-ui="section"]')
  assert.ok(gallery)
  assert.equal(get(gallery, 'output').textContent, 'Selected: Priya Nair.')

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
  const firstToast = get(document, '[data-ui="toast-title"]')
  assert.equal(firstToast.textContent, 'This is a demo: nothing was saved.')
  click(document, 'Project owner')
  const nextOwner = /** @type {HTMLInputElement} */ (get(document, 'input[aria-label="Search owners"]'))
  nextOwner.value = 'Casey Morgan'
  nextOwner.dispatchEvent(new window.Event('input', { bubbles: true }))
  click(document, 'Create “Casey Morgan”')
  await setImmediate()
  const secondToast = get(document, '[data-ui="toast-title"]')
  assert.notEqual(secondToast, firstToast)
  assert.equal(secondToast.textContent, 'This is a demo: nothing was saved.')
  assert.equal(get(document, 'output').textContent, 'Selected: Alex Chen.')
})

test('ketjs-view todo validates titles and derives the filtered tasks and completion state', async (t) => {
  const { document, window } = preview(t, 'todo')
  const title = /** @type {HTMLInputElement} */ (get(document, '#todo-title'))
  const count = () => get(document, 'output').textContent
  const tasks = () =>
    Array.from(document.querySelectorAll('[role="listitem"] label'), (label) => label.textContent?.trim())
  const clearDisabled = () =>
    [...document.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Clear completed',
    )?.disabled
  const review = 'Review open pull requests'
  const release = 'Write the release notes'
  const plan = 'Plan the next sprint'
  const toggleReview = () => /** @type {HTMLInputElement} */ (get(document, '#t1')).click()

  assert.deepEqual(tasks(), [review, release, plan])
  assert.equal(count(), '2 items left')
  assert.equal(clearDisabled(), false)
  for (const blank of ['', '   ']) {
    title.value = blank
    title.dispatchEvent(new window.Event('input', { bubbles: true }))
    await setImmediate()
    assert.notEqual(title.getAttribute('aria-invalid'), 'true')
    click(document, 'Add task')
    await setImmediate()
    assert.equal(title.getAttribute('aria-invalid'), 'true')
    assert.equal(
      document.getElementById(title.getAttribute('aria-describedby') ?? '')?.textContent,
      'Enter a task title.',
    )
    assert.deepEqual(tasks(), [review, release, plan])
  }

  title.value = '  Ship the demo  '
  click(document, 'Add task')
  await setImmediate()
  assert.equal(title.value, '')
  assert.notEqual(title.getAttribute('aria-invalid'), 'true')
  assert.deepEqual(tasks(), [review, release, plan, 'Ship the demo'])
  assert.equal(count(), '3 items left')
  toggleReview()
  await setImmediate()
  assert.equal(count(), '2 items left')
  click(document, 'Active')
  await setImmediate()
  assert.deepEqual(tasks(), [plan, 'Ship the demo'])
  click(document, 'Completed')
  await setImmediate()
  assert.deepEqual(tasks(), [review, release])
  toggleReview()
  await setImmediate()
  assert.deepEqual(tasks(), [release])
  assert.equal(count(), '3 items left')
  click(document, 'Clear completed')
  await setImmediate()
  assert.deepEqual(tasks(), [])
  assert.match(document.body.textContent ?? '', /No tasks to show/u)
  assert.equal(clearDisabled(), true)
  assert.equal(count(), '3 items left')

  click(document, 'All')
  await setImmediate()
  assert.deepEqual(tasks(), [review, plan, 'Ship the demo'])
  click(get(document, 'form[aria-label="Delete Plan the next sprint"]'), 'Delete')
  await setImmediate()
  assert.deepEqual(tasks(), [review, 'Ship the demo'])
  assert.equal(count(), '2 items left')
})

test('ketjs-view room plan filters its rooms and opens a stay in the peek', async (t) => {
  const { document, window } = preview(t, 'room-plan')
  const board = () => get(document, '[data-ui="timeline-board"]')
  assert.equal(board().getAttribute('aria-busy'), 'true')
  await setTimeout(350)
  assert.equal(board().getAttribute('aria-busy'), null)
  // 320 rooms, 16 floors and three heading rows, of which a part is drawn.
  assert.equal(board().getAttribute('aria-rowcount'), '339')
  assert.ok(document.querySelectorAll('[data-row]').length < 60)

  const stay = /** @type {HTMLAnchorElement} */ (get(board(), 'a[data-ui="timeline-board-bar"]'))
  const guest = stay.textContent ?? ''
  stay.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }))
  await setImmediate()
  assert.match(get(document, '#reservation-peek').textContent ?? '', new RegExp(guest))
  assert.equal(document.querySelectorAll('[data-selected="true"]').length, 1)

  const free = /** @type {HTMLAnchorElement} */ (get(document, 'a[href="?view=free"]'))
  const count = Number(free.textContent?.match(/\d+/)?.[0])
  free.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }))
  await setImmediate()
  assert.equal(get(document, 'a[href="?view=free"]').getAttribute('aria-current'), 'page')
  assert.ok(count > 0 && Number(board().getAttribute('aria-rowcount')) < 339)

  const search = /** @type {HTMLInputElement} */ (get(document, '#room-search'))
  search.value = 'nobody by this name'
  search.dispatchEvent(new window.Event('input', { bubbles: true }))
  await setImmediate()
  assert.equal(document.querySelector('[data-ui="timeline-board"]'), null)
  assert.match(document.body.textContent ?? '', /No matching rooms/)
})

test('ketjs-view room plan leaves a click for another tab to the browser', async (t) => {
  const { document, window } = preview(t, 'room-plan')
  await setTimeout(350)
  const stay = /** @type {HTMLAnchorElement} */ (get(document, 'a[data-ui="timeline-board-bar"]'))
  for (const key of ['metaKey', 'ctrlKey', 'shiftKey']) {
    let left = false
    // jsdom cannot open a tab: the window hears the click last, notes what is left of it and ends it.
    window.addEventListener(
      'click',
      (event) => {
        left = !event.defaultPrevented
        event.preventDefault()
      },
      { once: true },
    )
    stay.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, [key]: true }))
    await setImmediate()
    assert.ok(left, key)
    assert.equal(get(document, '#reservation-peek').textContent?.trim(), '')
    assert.equal(document.querySelectorAll('[data-selected="true"]').length, 0)
  }

  // The other tab shows the stay its address names.
  const other = preview(t, 'room-plan', stay.getAttribute('href') ?? '')
  await setTimeout(350)
  assert.match(get(other.document, '#reservation-peek').textContent ?? '', new RegExp(stay.textContent ?? ''))
  assert.equal(other.document.querySelectorAll('[data-selected="true"]').length, 1)
})

test('ketjs-view room plan pages back to its first day and no further', async (t) => {
  const { document, window } = preview(t, 'room-plan')
  // jsdom lays nothing out: columns of 50px in a frame that shows fourteen of them.
  const proto = window.HTMLElement.prototype
  proto.getBoundingClientRect = function () {
    return /** @type {DOMRect} */ ({
      left: 0,
      top: 0,
      width: this.dataset.ui === 'timeline-board-column' ? 50 : 0,
      height: 0,
    })
  }
  for (const [name, value] of Object.entries({ clientWidth: 700, clientHeight: 400, scrollWidth: 2100 }))
    Object.defineProperty(proto, name, { configurable: true, get: () => value })
  proto.scrollTo = /** @type {typeof proto.scrollTo} */ (
    /** @this {HTMLElement} @param {ScrollToOptions} to */
    function (to) {
      if (to.left !== undefined) this.scrollLeft = to.left
      if (to.top !== undefined) this.scrollTop = to.top
    }
  )
  await setTimeout(400)
  const board = get(document, '[data-ui="timeline-board"]')
  // One day after the first, which is less than a page away.
  board.scrollLeft = 50
  board.dispatchEvent(new window.Event('scroll'))
  await setTimeout(50)
  const back = /** @type {HTMLAnchorElement} */ (get(document, 'a[aria-label="Previous 14 days"]'))
  assert.equal(back.getAttribute('href'), '?from=-14')
  back.click()
  await setTimeout(50)
  assert.equal(board.scrollLeft, 0)
  assert.equal(document.querySelector('a[aria-label="Previous 14 days"][href]'), null)
})
