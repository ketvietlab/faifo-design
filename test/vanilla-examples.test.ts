import assert from 'node:assert/strict'
import { type TestContext, test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { JSDOM, VirtualConsole } from 'jsdom'
import { startExample as startForm } from '../examples/vanilla/form/example.js'
import { startExample as startIslands } from '../examples/vanilla/islands/example.js'
import { startExample as startList } from '../examples/vanilla/list/example.js'
import { startExample as startTodo } from '../examples/vanilla/todo/example.js'

function browser(t: TestContext) {
  const errors: Error[] = []
  const virtualConsole = new VirtualConsole()
  virtualConsole.on('jsdomError', (error) => errors.push(error))
  const { window } = new JSDOM('<!doctype html><main id="example-root"></main>', {
    pretendToBeVisual: true,
    virtualConsole,
    url: 'http://localhost/',
  })
  Object.defineProperty(window, 'matchMedia', {
    value: () => Object.assign(new window.EventTarget(), { matches: false }),
  })
  const names = [
    'document',
    'MutationObserver',
    'AbortController',
    'Element',
    'Node',
    'HTMLElement',
    'HTMLInputElement',
    'HTMLButtonElement',
    'HTMLDetailsElement',
    'HTMLSelectElement',
    'HTMLFormElement',
    'FormData',
    'Event',
    'KeyboardEvent',
    'CustomEvent',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'getComputedStyle',
  ] as const
  const globals = { ...Object.fromEntries(names.map((name) => [name, window[name]])), window }
  const descriptors = Object.getOwnPropertyDescriptors(globalThis)
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, { value, configurable: true })
  }

  const root = window.document.querySelector<HTMLElement>('#example-root')!
  let dispose: (() => void) | undefined
  t.after(() => {
    try {
      dispose?.()
      assert.deepEqual(errors, [])
    } finally {
      window.close()
      for (const name of Object.keys(globals)) {
        const descriptor = descriptors[name]
        if (descriptor) Object.defineProperty(globalThis, name, descriptor)
        else Reflect.deleteProperty(globalThis, name)
      }
    }
  })
  return {
    window,
    mount(start: (root: HTMLElement) => () => void) {
      dispose = start(root)
    },
    element<El extends Element = HTMLElement>(selector: string): El {
      const element = root.querySelector<El>(selector)
      assert.ok(element, selector)
      return element
    },
  }
}

test('vanilla todo validates, adds, toggles, filters and removes tasks', (t) => {
  const dom = browser(t)
  dom.mount(startTodo)
  const title = () => dom.element<HTMLInputElement>('#todo-title')
  const submit = () => dom.element('button[type="submit"]').click()
  const clear = () => dom.element<HTMLButtonElement>('#clear-completed')
  const count = () => dom.element('#todo-count').textContent
  const select = (filter: string) => {
    dom.element(`#todo-filter-${filter}-tab`).click()
    assert.equal(dom.element(`#todo-filter-${filter}-tab`).getAttribute('aria-current'), 'page')
  }
  const rows = () =>
    [...dom.element('#todo-list').querySelectorAll<HTMLInputElement>('input[name="task"]')].map((input) => [
      input.id,
      input.labels?.[0]?.textContent?.trim(),
      input.checked,
    ])

  assert.deepEqual(rows(), [
    ['t1', 'Review open pull requests', false],
    ['t2', 'Write the release notes', true],
    ['t3', 'Plan the next sprint', false],
  ])
  assert.equal(count(), '2 items left')
  submit()
  assert.match(dom.element('#todo-form').textContent ?? '', /Enter a task title/u)
  assert.equal(title().getAttribute('aria-invalid'), 'true')
  title().value = '   '
  submit()
  assert.equal(rows().length, 3)
  assert.equal(title().getAttribute('aria-invalid'), 'true')

  title().value = '  Check the preview  '
  submit()
  assert.deepEqual(rows().at(-1), ['t4', 'Check the preview', false])
  assert.equal(count(), '3 items left')
  assert.equal(title().value, '')
  assert.notEqual(title().getAttribute('aria-invalid'), 'true')

  select('active')
  assert.deepEqual(
    rows().map(([id]) => id),
    ['t1', 't3', 't4'],
  )
  dom.element('#t1').click()
  assert.deepEqual(
    rows().map(([id]) => id),
    ['t3', 't4'],
  )
  assert.equal(count(), '2 items left')
  select('completed')
  assert.deepEqual(
    rows().map(([id]) => id),
    ['t1', 't2'],
  )
  dom.element('#t2').click()
  assert.deepEqual(
    rows().map(([id]) => id),
    ['t1'],
  )
  assert.equal(count(), '3 items left')

  assert.equal(clear().disabled, false)
  clear().click()
  assert.deepEqual(rows(), [])
  assert.match(dom.element('#todo-list').textContent ?? '', /No tasks to show/u)
  assert.equal(clear().disabled, true)
  assert.equal(count(), '3 items left')
  select('all')
  assert.deepEqual(
    rows().map(([id]) => id),
    ['t2', 't3', 't4'],
  )
  dom.element('#delete-t4').click()
  assert.deepEqual(
    rows().map(([id]) => id),
    ['t2', 't3'],
  )
  assert.equal(count(), '2 items left')
})

test('vanilla form validates fields and confirms a valid submission', (t) => {
  const dom = browser(t)
  dom.mount(startForm)
  const form = dom.element<HTMLFormElement>('#project-form')
  const name = dom.element<HTMLInputElement>('input[name="name"]')
  const email = dom.element<HTMLInputElement>('input[name="email"]')
  const submit = dom.element<HTMLButtonElement>('button[type="submit"]')
  const status = dom.element('#save-status')
  const owner = dom.element<HTMLSelectElement>('select[name="owner"]')
  const dueDate = dom.element<HTMLInputElement>('input[name="dueDate"]')
  assert.deepEqual(
    [...owner.options].map((option) => option.label),
    ['Alex Chen', 'Priya Nair', 'Sam Okafor'],
  )
  assert.equal(dueDate.type, 'date')
  assert.equal(dueDate.required, false)
  assert.ok(dom.element('button[aria-label="Choose date: Due date"]'))
  assert.equal(name.labels?.[0]?.textContent?.trim(), 'Project name *')
  assert.equal(submit.textContent?.trim(), 'Save project')

  assert.equal(form.checkValidity(), false)
  name.value = 'Test project'
  email.value = 'invalid'
  assert.equal(email.validity.typeMismatch, true)
  submit.click()
  assert.equal(status.textContent, '')

  email.value = 'hello@example.test'
  assert.equal(form.checkValidity(), true)
  submit.click()
  assert.equal(status.textContent, 'Saved project: Test project.')
  name.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
  assert.equal(status.textContent, '')
})

test('vanilla list combines text and status filters and restores rendered rows', async (t) => {
  const dom = browser(t)
  dom.mount(startList)
  const table = dom.element<HTMLTableElement>('table')
  assert.equal(table.caption?.textContent, 'Projects')
  const names = () =>
    [...dom.element('table').querySelectorAll('tbody tr td:first-child')].map((cell) =>
      cell.textContent?.trim(),
    )
  const initialRows = names()
  assert.equal(initialRows.length, 6)
  const search = dom.element<HTMLInputElement>('input[aria-label="Search projects"]')
  async function filter(value: string) {
    search.value = value
    search.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
    search.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await setImmediate()
  }
  await filter(initialRows[0]!)
  assert.deepEqual(names(), [initialRows[0]])
  await filter('Alex Chen')
  assert.deepEqual(names(), ['Website refresh', 'Support portal'])

  dom.element('[data-ui="search-filter-section-toggle"]').click()
  await setImmediate()
  const done = [...dom.element('[role="group"][aria-label="Status"]').querySelectorAll('button')].find(
    (button) => button.textContent?.trim() === 'Done',
  )
  assert.ok(done)
  done.click()
  await setImmediate()
  assert.deepEqual(names(), ['Support portal'])

  await filter('')
  assert.deepEqual(names(), ['Support portal', 'Design system rollout'])
  dom.element('[data-ui="search-filter-clear"]').click()
  await setImmediate()
  assert.deepEqual(names(), initialRows)
})

test('vanilla islands open a viewer, select a relation and destroy both controllers', async (t) => {
  const dom = browser(t)
  dom.mount(startIslands)
  const gallery = dom.element('#project-gallery')
  const owner = dom.element('#project-owner')
  dom.element('[data-ui="lightbox-thumb"]').click()
  await setImmediate()
  assert.ok(gallery.querySelector('[role="dialog"]'))
  dom.element('[aria-label="Close"]').click()
  await setImmediate()
  assert.equal(gallery.querySelector('[role="dialog"]'), null)

  dom.element('[data-ui="relation-trigger"]').click()
  await setImmediate()
  const option = dom.element<HTMLButtonElement>('[role="option"]:not([aria-selected="true"])')
  const optionLabel = option.textContent?.trim()
  assert.ok(optionLabel)
  option.click()
  await setImmediate()
  assert.equal(dom.element('[data-ui="relation-value"]').textContent?.trim(), optionLabel)

  dom.element('#remove-islands').click()
  assert.equal(gallery.isConnected, false)
  assert.equal(owner.isConnected, false)
  assert.equal(gallery.hasChildNodes(), false)
  assert.equal(owner.hasChildNodes(), false)
  assert.equal(dom.element('output').textContent, 'Controls unmounted.')
})

test('vanilla islands create a local owner and show the demo toast', async (t) => {
  const dom = browser(t)
  dom.mount(startIslands)
  dom.element('[data-ui="relation-trigger"]').click()
  await setImmediate()
  const search = dom.element<HTMLInputElement>('[data-ui="relation-search"]')
  search.value = '  Jordan Lee  '
  search.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
  await setImmediate()

  const create = dom.element('#owner-relation-create')
  assert.equal(create.textContent?.trim(), 'Create “Jordan Lee”')
  create.click()
  await setImmediate()
  assert.equal(dom.element('[data-ui="relation-value"]').textContent?.trim(), 'Jordan Lee')
  assert.equal(
    dom.element('[data-ui="toast"][role="status"]').textContent?.trim(),
    'This is a demo: nothing was saved.',
  )
})
