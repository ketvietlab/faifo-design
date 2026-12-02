import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countingHost, mount } from '@ketvietlab/ketjs-view'
import type { HostNode } from '@ketvietlab/ketjs-view'
import { createRelationSelectView } from 'faifo-design'
import type { RelationSelectConfig } from 'faifo-design'
import { relationSelectDemoConfig } from '../packages/faifo-design/src/interactions/relation-select/demo.ts'

// The single picker creates what was typed, as the tags presentation does: an item's
// unit picker with no unit yet must still reach its first one by keyboard.

const byUi = (node: HostNode, ui: string): HostNode[] => [
  ...(node.attrs?.['data-ui'] === ui ? [node] : []),
  ...(node.children ?? []).flatMap((child) => byUi(child, ui)),
]
const textOf = (node: HostNode): string => node.text ?? (node.children ?? []).map(textOf).join('')

const units = [
  { value: 'u-box', label: 'Box' },
  { value: 'u-kg', label: 'Kg' },
]

const withDom = (run: (keydown: (key: string) => { key: string; defaultPrevented: boolean }) => void) => {
  class Input {
    value = ''
  }
  class KeyboardEvent {
    key = ''
    defaultPrevented = false
    preventDefault() {
      this.defaultPrevented = true
    }
    stopPropagation() {}
  }
  const globals = globalThis as unknown as Record<string, unknown>
  const previous = { HTMLInputElement: globals.HTMLInputElement, KeyboardEvent: globals.KeyboardEvent }
  globals.HTMLInputElement = Input
  globals.KeyboardEvent = KeyboardEvent
  try {
    run((key) => Object.assign(new KeyboardEvent(), { key }))
  } finally {
    for (const [name, value] of Object.entries(previous))
      if (value === undefined) delete globals[name]
      else globals[name] = value
  }
}

const config = (manager: RelationSelectConfig['manager']): RelationSelectConfig => ({
  ...relationSelectDemoConfig,
  name: 'uomId',
  triggerId: 'item-uomId',
  required: true,
  value: null,
  options: units,
  labels: { ...relationSelectDemoConfig.labels, createTitle: 'New unit', createNamed: 'Create “{query}”' },
  manager,
})

const typeInto = (host: ReturnType<typeof countingHost>, node: HostNode, value: string): void => {
  const typed = new (
    globalThis as unknown as { HTMLInputElement: new () => { value: string } }
  ).HTMLInputElement()
  typed.value = value
  host.fire(node, 'input', { currentTarget: typed })
}

test('relation select: a typed name with no match offers its create command, reached by the arrows', () => {
  withDom((keydown) => {
    const controller = createRelationSelectView({
      id: 'uom',
      config: config({
        listFunction: 'uom.listUnits',
        saveFunction: 'uom.saveUnit',
        saveDefaults: { relativeFactor: '1' },
        fields: [{ name: 'name', label: 'Unit name', required: true }],
      }),
    })
    const host = countingHost()
    const root = host.root()
    const view = mount(host, root, controller.view)
    try {
      host.fire(byUi(root, 'relation-trigger')[0]!, 'click', { currentTarget: null })
      const search = () => byUi(root, 'relation-search')[0]!
      // Nothing typed: no create command, the first unit is the one the arrows stand on.
      assert.doesNotMatch(textOf(byUi(root, 'relation-footer')[0]!), /Create “/)
      assert.equal(search().attrs?.['aria-activedescendant'], 'uom-relation-option-0')
      // A partial match lists it first and the create command after it.
      typeInto(host, search(), 'Bo')
      assert.deepEqual(byUi(root, 'relation-option').map(textOf), ['Box'])
      const create = () =>
        byUi(root, 'relation-footer')[0]!.children!.find((n) => textOf(n) === 'Create “Bo”')
      assert.ok(create(), 'the footer names what was typed')
      host.fire(search(), 'keydown', keydown('ArrowDown'))
      assert.equal(search().attrs?.['aria-activedescendant'], create()!.attrs?.id)
      assert.equal(create()!.attrs?.['data-active'], 'true')
      // The arrows stop at the create command.
      host.fire(search(), 'keydown', keydown('ArrowDown'))
      assert.equal(search().attrs?.['aria-activedescendant'], create()!.attrs?.id)
      // Enter there opens the small create dialog with the typed name, never submitting the form.
      const enter = keydown('Enter')
      host.fire(search(), 'keydown', enter)
      assert.equal(enter.defaultPrevented, true)
      assert.equal(byUi(root, 'relation-menu').length, 0)
      assert.equal(byUi(root, 'modal-sheet')[0]?.attrs?.['data-size'], 'small')
      assert.equal(textOf(byUi(root, 'modal-title')[0]!), 'New unit')
      const editor = byUi(root, 'relation-editor')[0]!
      const name = byUi(editor, 'field-control').find((node) => node.attrs?.name === 'name')
      assert.equal(name?.attrs?.value, 'Bo')
      // Escape leaves the dialog without choosing anything.
      host.fire(byUi(root, 'relation-select')[0]!, 'keydown', keydown('Escape'))
      assert.equal(byUi(root, 'modal-sheet').length, 0)
      assert.deepEqual(controller.getSelectedValues(), [])
    } finally {
      view.dispose()
      controller.dispose?.()
    }
  })
})

test('relation select: Enter in the search takes the match it stands on and closes the list', () => {
  withDom((keydown) => {
    const controller = createRelationSelectView({
      id: 'uom',
      config: config({ listFunction: 'uom.listUnits' }),
    })
    const host = countingHost()
    const root = host.root()
    const view = mount(host, root, controller.view)
    try {
      host.fire(byUi(root, 'relation-trigger')[0]!, 'click', { currentTarget: null })
      const search = () => byUi(root, 'relation-search')[0]!
      typeInto(host, search(), 'kg')
      const enter = keydown('Enter')
      host.fire(search(), 'keydown', enter)
      assert.equal(enter.defaultPrevented, true)
      assert.deepEqual(controller.getSelectedValues(), ['u-kg'])
      assert.equal(byUi(root, 'relation-menu').length, 0)
    } finally {
      view.dispose()
      controller.dispose?.()
    }
  })
})

test('relation select: without a save function a typed name offers no create command', () => {
  withDom((keydown) => {
    const controller = createRelationSelectView({
      id: 'uom',
      config: config({ listFunction: 'uom.listUnits' }),
    })
    const host = countingHost()
    const root = host.root()
    const view = mount(host, root, controller.view)
    try {
      host.fire(byUi(root, 'relation-trigger')[0]!, 'click', { currentTarget: null })
      const search = () => byUi(root, 'relation-search')[0]!
      typeInto(host, search(), 'Crate')
      assert.equal(byUi(root, 'relation-option').length, 0)
      assert.doesNotMatch(textOf(byUi(root, 'relation-footer')[0]!), /Create “/)
      const enter = keydown('Enter')
      host.fire(search(), 'keydown', enter)
      assert.equal(enter.defaultPrevented, true, 'Enter in the search never submits the form')
      assert.equal(byUi(root, 'modal-sheet').length, 0)
      assert.deepEqual(controller.getSelectedValues(), [])
    } finally {
      view.dispose()
      controller.dispose?.()
    }
  })
})

test('relation select: the record saved from the create command becomes the choice', async () => {
  const calls: Array<{ url: string; body: Record<string, unknown> }> = []
  const dispatched: string[] = []
  class Form {
    fields: Record<string, string> = {}
    dispatchEvent(event: { type: string }) {
      dispatched.push(event.type)
      return true
    }
  }
  class Data {
    form: Form
    constructor(form: Form) {
      this.form = form
    }
    entries() {
      return Object.entries(this.form.fields)[Symbol.iterator]()
    }
  }
  class Custom {
    type: string
    constructor(type: string) {
      this.type = type
    }
  }
  const globals = globalThis as unknown as Record<string, unknown>
  const previous = {
    HTMLFormElement: globals.HTMLFormElement,
    FormData: globals.FormData,
    CustomEvent: globals.CustomEvent,
    fetch: globals.fetch,
  }
  globals.HTMLFormElement = Form
  globals.FormData = Data
  globals.CustomEvent = Custom
  globals.fetch = async (url: string, init: { body: string }) => {
    calls.push({ url, body: JSON.parse(init.body) })
    return { ok: true, status: 200, json: async () => ({ ok: true, value: { id: 'u-crate' } }) }
  }
  try {
    let pending: Promise<void> = Promise.resolve()
    withDom((keydown) => {
      const controller = createRelationSelectView({
        id: 'uom',
        config: config({
          listFunction: 'uom.listUnits',
          saveFunction: 'uom.saveUnit',
          saveDefaults: { relativeFactor: '1' },
          fields: [{ name: 'name', label: 'Unit name', required: true }],
        }),
      })
      const host = countingHost()
      const root = host.root()
      const view = mount(host, root, controller.view)
      host.fire(byUi(root, 'relation-trigger')[0]!, 'click', { currentTarget: null })
      const search = () => byUi(root, 'relation-search')[0]!
      typeInto(host, search(), 'Crate')
      // No match: the create command is the only entry, so Enter takes it at once.
      host.fire(search(), 'keydown', keydown('Enter'))
      const form = Object.assign(new Form(), { fields: { name: 'Crate' } })
      host.fire(byUi(root, 'relation-editor')[0]!, 'submit', {
        currentTarget: form,
        preventDefault() {},
      })
      pending = (async () => {
        for (let tick = 0; tick < 10; tick++) await new Promise((resolve) => setImmediate(resolve))
        try {
          assert.equal(calls.length, 1)
          assert.match(calls[0]!.url, /\/_ket\/fn\/uom\.saveUnit/)
          assert.equal(calls[0]!.body.name, 'Crate')
          assert.equal(calls[0]!.body.relativeFactor, '1')
          assert.deepEqual(dispatched, ['faifo:relation-created'])
          assert.deepEqual(controller.getSelectedValues(), ['u-crate'])
          assert.equal(byUi(root, 'modal-sheet').length, 0)
          assert.match(textOf(byUi(root, 'relation-trigger')[0]!), /Crate/)
        } finally {
          view.dispose()
          controller.dispose?.()
        }
      })()
    })
    await pending
  } finally {
    for (const [name, value] of Object.entries(previous))
      if (value === undefined) delete globals[name]
      else globals[name] = value
  }
})

test('relation select: Escape in the search closes the list and returns focus to the field', () => {
  withDom((keydown) => {
    const controller = createRelationSelectView({
      id: 'uom',
      config: config({ listFunction: 'uom.listUnits' }),
    })
    const host = countingHost()
    const root = host.root()
    const view = mount(host, root, controller.view)
    try {
      host.fire(byUi(root, 'relation-trigger')[0]!, 'click', { currentTarget: null })
      typeInto(host, byUi(root, 'relation-search')[0]!, 'Bo')
      let focused = false
      const escapeKey = Object.assign(keydown('Escape'), {
        currentTarget: { querySelector: () => ({ focus: () => (focused = true) }) },
      })
      host.fire(byUi(root, 'relation-select')[0]!, 'keydown', escapeKey)
      assert.equal(escapeKey.defaultPrevented, true)
      assert.equal(byUi(root, 'relation-menu').length, 0)
      assert.equal(focused, true)
      assert.deepEqual(controller.getSelectedValues(), [])
    } finally {
      view.dispose()
      controller.dispose?.()
    }
  })
})

test('relation select: the tags presentation keeps its single create command', () => {
  withDom(() => {
    const controller = createRelationSelectView({
      id: 'labels',
      config: {
        ...config({
          listFunction: 'uom.listUnits',
          saveFunction: 'uom.saveUnit',
          fields: [{ name: 'name', label: 'Unit name', required: true }],
        }),
        multiple: true,
        presentation: 'tags',
      },
    })
    const host = countingHost()
    const root = host.root()
    const view = mount(host, root, controller.view)
    try {
      const input = byUi(root, 'relation-input')[0]!
      host.fire(input, 'focus', { currentTarget: null })
      typeInto(host, input, 'Bo')
      const creates = byUi(root, 'relation-footer').flatMap((footer) =>
        (footer.children ?? []).filter((node) => textOf(node) === 'Create “Bo”'),
      )
      assert.equal(creates.length, 1)
    } finally {
      view.dispose()
      controller.dispose?.()
    }
  })
})

test('relation select: a name that is already a record offers no create command', () => {
  withDom((keydown) => {
    const controller = createRelationSelectView({
      id: 'uom',
      config: config({
        listFunction: 'uom.listUnits',
        saveFunction: 'uom.saveUnit',
        fields: [{ name: 'name', label: 'Unit name', required: true }],
      }),
    })
    const host = countingHost()
    const root = host.root()
    const view = mount(host, root, controller.view)
    try {
      host.fire(byUi(root, 'relation-trigger')[0]!, 'click', { currentTarget: null })
      const search = () => byUi(root, 'relation-search')[0]!
      // Case and spacing aside, "kg " names the unit that exists.
      typeInto(host, search(), 'kg ')
      assert.doesNotMatch(textOf(byUi(root, 'relation-footer')[0]!), /Create “/)
      // The arrows stop on the match, so Enter takes it rather than creating a twin.
      host.fire(search(), 'keydown', keydown('ArrowDown'))
      host.fire(search(), 'keydown', keydown('Enter'))
      assert.equal(byUi(root, 'modal-sheet').length, 0)
      assert.deepEqual(controller.getSelectedValues(), ['u-kg'])
    } finally {
      view.dispose()
      controller.dispose?.()
    }
  })
})

test('relation select: a multiple list keeps its dropdown without create or keyboard path', () => {
  withDom((keydown) => {
    const controller = createRelationSelectView({
      id: 'uom',
      config: {
        ...config({
          listFunction: 'uom.listUnits',
          saveFunction: 'uom.saveUnit',
          fields: [{ name: 'name', label: 'Unit name', required: true }],
        }),
        multiple: true,
      },
    })
    const host = countingHost()
    const root = host.root()
    const view = mount(host, root, controller.view)
    try {
      host.fire(byUi(root, 'relation-trigger')[0]!, 'click', { currentTarget: null })
      const search = () => byUi(root, 'relation-search')[0]!
      typeInto(host, search(), 'Zz')
      assert.doesNotMatch(textOf(byUi(root, 'relation-footer')[0]!), /Create “/)
      typeInto(host, search(), 'o')
      assert.equal(search().attrs?.['aria-activedescendant'], undefined)
      assert.ok(byUi(root, 'relation-option').every((node) => node.attrs?.['data-active'] === 'false'))
      const down = keydown('ArrowDown')
      host.fire(search(), 'keydown', down)
      const enter = keydown('Enter')
      host.fire(search(), 'keydown', enter)
      assert.equal(down.defaultPrevented, false)
      assert.equal(enter.defaultPrevented, false)
      assert.deepEqual(controller.getSelectedValues(), [])
      assert.equal(byUi(root, 'relation-menu').length, 1)
    } finally {
      view.dispose()
      controller.dispose?.()
    }
  })
})
