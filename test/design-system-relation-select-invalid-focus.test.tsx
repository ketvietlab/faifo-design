import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { domHost, mount } from '@ketvietlab/ketjs-view'
import { relationSelect } from 'faifo-design'
import * as html from 'faifo-design/html'
import { JSDOM } from 'jsdom'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { relationSelectDemoConfig } from '../packages/faifo-design/src/interactions/relation-select/demo.ts'
import {
  RelationSelectIsland,
  type RelationSelectMountProps,
} from '../packages/faifo-design/src/react/islands.ts'

// A refused submit fires `invalid` on every invalid control of the form, in form order, and the
// browser focuses the first one. A required RelationSelect must follow that rule: it takes the
// focus only when it is the first invalid control, it never takes it from a control before it,
// and it does not open its list for an error.

const { manager: _manager, ...relationConfig } = relationSelectDemoConfig
const required = (name: string, ariaLabel: string): RelationSelectMountProps['config'] => ({
  ...relationConfig,
  name,
  ariaLabel,
  value: null,
  required: true,
})

function installGlobals(window: JSDOM['window']) {
  const values = { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true }
  const names = [
    ...Object.keys(values),
    'AbortController',
    'CustomEvent',
    'Element',
    'Event',
    'HTMLElement',
    'HTMLFormElement',
    'HTMLInputElement',
    'HTMLSelectElement',
    'MutationObserver',
    'Node',
    'cancelAnimationFrame',
    'requestAnimationFrame',
  ]
  const previous = names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const)
  for (const name of names) {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      value: Object.hasOwn(values, name) ? Reflect.get(values, name) : Reflect.get(window, name),
    })
  }
  return () => {
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else Reflect.deleteProperty(globalThis, name)
    }
  }
}

// Submits the form the way a browser does: every invalid control receives `invalid`, then the
// first one whose event was not cancelled is focused. jsdom runs the first step but not the second.
const submit = (form: HTMLFormElement): void => {
  const reported: Event[] = []
  const record = (event: Event) => reported.push(event)
  form.addEventListener('invalid', record, true)
  form.requestSubmit()
  form.removeEventListener('invalid', record, true)
  const unhandled = reported.find((event) => !event.defaultPrevented)
  ;(unhandled?.target as HTMLElement | undefined)?.focus()
}

// A submit a person starts has no script below it, so the browser runs a microtask checkpoint
// after each `invalid` listener returns. This submits the way that click does: it reports each
// invalid control in form order, lets queued microtasks run between them, then focuses the first
// report nobody cancelled.
const clickSubmit = async (form: HTMLFormElement): Promise<void> => {
  const invalid = Array.from(form.elements).filter(
    (element): element is HTMLInputElement =>
      (element as HTMLInputElement).willValidate && !(element as HTMLInputElement).validity.valid,
  )
  const reported: Event[] = []
  for (const control of invalid) {
    const event = new Event('invalid', { cancelable: true })
    control.dispatchEvent(event)
    reported.push(event)
    for (let turn = 0; turn < 3; turn++) await Promise.resolve()
  }
  const unhandled = reported.find((event) => !event.defaultPrevented)
  ;(unhandled?.target as HTMLElement | undefined)?.focus()
}

type Picker = (
  slot: HTMLElement,
  id: string,
  config: RelationSelectMountProps['config'],
) => Promise<() => void>

const paths: Record<string, Picker> = {
  'HTML mount': async (slot, id, config) => {
    const handle = html.mountRelationSelect(slot, { id, config })
    return () => handle.destroy()
  },
  'React island': async (slot, id, config) => {
    const root = createRoot(slot)
    await act(() => root.render(createElement(RelationSelectIsland, { id, config })))
    return () => act(() => root.unmount())
  },
  'ketjs-view island': async (slot, id, config) => {
    const props = JSON.parse(JSON.stringify({ id, config })) as Parameters<typeof relationSelect>[0]
    const controller = relationSelect(props)
    const view = mount(domHost(slot.ownerDocument as never), slot as never, controller.view)
    return () => {
      view.dispose()
      controller.dispose?.()
    }
  },
}

const form = async (
  picker: Picker,
  fields: Array<{ input: string } | { relation: string; label: string }>,
): Promise<{ form: HTMLFormElement; document: Document; close: () => Promise<void> }> => {
  const { window } = new JSDOM('<form></form>', { pretendToBeVisual: true })
  const restore = installGlobals(window)
  const { document } = window
  const element = document.querySelector('form') as HTMLFormElement
  const disposers: Array<() => void> = []
  for (const field of fields) {
    const slot = document.createElement('div')
    element.append(slot)
    if ('input' in field) {
      const input = document.createElement('input')
      input.name = field.input
      input.required = true
      slot.append(input)
    } else {
      disposers.push(await picker(slot, field.relation, required(field.relation, field.label)))
    }
  }
  await setImmediate()
  return {
    form: element,
    document,
    close: async () => {
      for (const dispose of disposers) await dispose()
      restore()
      window.close()
    },
  }
}

const triggerOf = (root: ParentNode, name: string): HTMLElement => {
  const select = root.querySelector(`select[name="${name}"]`)
  const trigger = select?.parentElement?.querySelector<HTMLElement>('[data-ui="relation-trigger"]')
  assert.ok(trigger, name)
  return trigger
}

for (const [path, picker] of Object.entries(paths)) {
  test(`${path}: of two empty required pickers, the first one takes the focus`, async () => {
    const page = await form(picker, [
      { relation: 'comboId', label: 'Combo choice' },
      { relation: 'unitId', label: 'Unit' },
    ])
    try {
      const first = triggerOf(page.form, 'comboId')
      const second = triggerOf(page.form, 'unitId')
      await act(async () => submit(page.form))
      await act(() => setImmediate())
      assert.equal(page.document.activeElement, first, 'the first invalid picker is focused')
      assert.equal(first.getAttribute('aria-expanded'), 'false', 'an error does not open the list')
      assert.equal(second.getAttribute('aria-expanded'), 'false')
    } finally {
      await page.close()
    }
  })

  test(`${path}: an empty input before an empty picker keeps the focus`, async () => {
    const page = await form(picker, [{ input: 'title' }, { relation: 'unitId', label: 'Unit' }])
    try {
      const input = page.form.querySelector('input[name="title"]')
      const trigger = triggerOf(page.form, 'unitId')
      // Focus that passes through the picker on its way back still fires its focus and blur.
      let pickerFocused = false
      trigger.addEventListener('focus', () => {
        pickerFocused = true
      })
      await act(async () => submit(page.form))
      await act(() => setImmediate())
      assert.equal(page.document.activeElement, input, 'the first invalid control is the input')
      assert.equal(pickerFocused, false, 'the picker never takes the focus from the input')
      assert.equal(trigger.getAttribute('aria-expanded'), 'false', 'the picker does not open behind it')
    } finally {
      await page.close()
    }
  })

  test(`${path}: an empty picker before an empty input keeps the focus`, async () => {
    const page = await form(picker, [{ relation: 'unitId', label: 'Unit' }, { input: 'title' }])
    try {
      const trigger = triggerOf(page.form, 'unitId')
      await act(async () => submit(page.form))
      await act(() => setImmediate())
      assert.equal(page.document.activeElement, trigger, 'the input after the picker does not take the focus')
      assert.equal(trigger.getAttribute('aria-expanded'), 'false', 'an error does not open the list')
      // A later submit is a new validation, in a later task: the input reports again once the
      // picker is no longer invalid.
      await act(() => new Promise((resolve) => setTimeout(resolve)))
      const select = page.form.querySelector<HTMLSelectElement>('select[name="unitId"]')
      assert.ok(select)
      select.required = false
      await act(async () => submit(page.form))
      assert.equal(page.document.activeElement, page.form.querySelector('input[name="title"]'))
    } finally {
      await page.close()
    }
  })
}

test('a submit a person starts keeps the focus on a first picker over a later input', async () => {
  const page = await form(paths['HTML mount'] as Picker, [
    { relation: 'unitId', label: 'Unit' },
    { input: 'title' },
  ])
  try {
    const trigger = triggerOf(page.form, 'unitId')
    await clickSubmit(page.form)
    assert.equal(page.document.activeElement, trigger, 'microtasks between reports do not end the validation')
  } finally {
    await page.close()
  }
})

test('tags presentation: the first invalid picker focuses its input', async () => {
  const page = await form(paths['HTML mount'] as Picker, [])
  try {
    const slot = page.document.createElement('div')
    page.form.append(slot)
    const handle = html.mountRelationSelect(slot, {
      id: 'tags',
      config: { ...required('tagIds', 'Tags'), multiple: true, presentation: 'tags' },
    })
    try {
      submit(page.form)
      const input = slot.querySelector('[data-ui="relation-input"]')
      assert.ok(input)
      assert.equal(page.document.activeElement, input)
    } finally {
      handle.destroy()
    }
  } finally {
    await page.close()
  }
})
