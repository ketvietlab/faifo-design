import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countingHost, mount } from '@ketvietlab/ketjs-view'
import type { HostNode } from '@ketvietlab/ketjs-view'
import { relationSelect } from 'faifo-design'
import type { RelationSelectConfig } from 'faifo-design'
import { relationSelectDemoConfig } from '../packages/faifo-design/src/interactions/relation-select/demo.ts'

// The listbox a single-choice picker opens is named by its field, the same label
// that names its combobox, so a screen reader announces "Partner, listbox" rather
// than an unnamed list. The multiple presentations keep the names they had.

const walk = (node: HostNode): HostNode[] => [node, ...(node.children ?? []).flatMap(walk)]
const byUi = (node: HostNode, ui: string) => walk(node).filter((n) => n.attrs?.['data-ui'] === ui)
const byId = (root: HostNode, id: string) => walk(root).find((n) => n.attrs?.id === id)
const textOf = (node: HostNode): string => node.text ?? (node.children ?? []).map(textOf).join('')
const nameOf = (root: HostNode, node: HostNode) =>
  String(node.attrs?.['aria-labelledby'] ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((id) => {
      const label = byId(root, id)
      return label ? textOf(label).trim() : ''
    })
    .join(' ')

// Mounts the island export from serialized props, the way a ketjs-view page hydrates it.
const open = (config: RelationSelectConfig) => {
  const host = countingHost()
  const root = host.root()
  const props = JSON.parse(JSON.stringify({ id: 'partners', config })) as Parameters<typeof relationSelect>[0]
  const controller = relationSelect(props)
  const view = mount(host, root, controller.view)
  // The tags presentation has no trigger: a click on its control box opens it.
  const trigger = byUi(root, 'relation-trigger')[0]
  const opener = trigger ?? byUi(root, 'relation-control')[0]
  if (opener) host.fire(opener, 'click', { currentTarget: null, target: null })
  const dispose = () => {
    view.dispose()
    controller.dispose?.()
  }
  return { root, trigger, dispose }
}

test('relation select: a single choice names its listbox by the field, like its combobox', () => {
  const { root, trigger, dispose } = open(relationSelectDemoConfig)
  try {
    assert.ok(trigger)
    assert.equal(trigger.attrs?.['aria-expanded'], 'true')
    const listbox = byId(root, String(trigger.attrs?.['aria-controls']))
    assert.ok(listbox, 'the combobox controls the listbox')
    assert.equal(listbox.attrs?.role, 'listbox')
    assert.equal(listbox.attrs?.['aria-label'], undefined)
    assert.equal(listbox.attrs?.['aria-labelledby'], trigger.attrs?.['aria-labelledby'])
    assert.equal(nameOf(root, listbox), 'Partner')
  } finally {
    dispose()
  }
})

test('relation select: a list of several keeps its listbox inside the named menu group', () => {
  const { root, dispose } = open({ ...relationSelectDemoConfig, multiple: true, value: null })
  try {
    const menu = byUi(root, 'relation-menu')[0]
    assert.equal(menu?.attrs?.['aria-label'], 'Partner')
    const listbox = byUi(root, 'relation-options')[0]
    assert.equal(listbox?.attrs?.role, 'listbox')
    assert.equal(listbox?.attrs?.['aria-labelledby'], undefined)
  } finally {
    dispose()
  }
})

test('relation select: the tags presentation keeps its listbox named by aria-label', () => {
  const { root, dispose } = open({
    ...relationSelectDemoConfig,
    multiple: true,
    presentation: 'tags',
    value: null,
  })
  try {
    const listbox = byUi(root, 'relation-options')[0]
    assert.equal(listbox?.attrs?.role, 'listbox')
    assert.equal(listbox?.attrs?.['aria-label'], 'Partner')
    assert.equal(listbox?.attrs?.['aria-labelledby'], undefined)
  } finally {
    dispose()
  }
})
