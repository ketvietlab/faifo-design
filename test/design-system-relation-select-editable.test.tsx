import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countingHost, mount } from '@ketvietlab/ketjs-view'
import type { HostNode } from '@ketvietlab/ketjs-view'
import { createRelationSelectView, relationSelect } from 'faifo-design'
import type { RelationManager, RelationSelectConfig } from 'faifo-design'
import { relationSelectDemoConfig } from '../packages/faifo-design/src/interactions/relation-select/demo.ts'

// A manager whose save function may create but not rename (the server refuses an
// edit) sets `editable: false`: the More dialog keeps Create and Select and drops
// Edit from every row, while a manager that leaves it out keeps Edit as before.

const byUi = (node: HostNode, ui: string): HostNode[] => [
  ...(node.attrs?.['data-ui'] === ui ? [node] : []),
  ...(node.children ?? []).flatMap((child) => byUi(child, ui)),
]
const textOf = (node: HostNode): string => node.text ?? (node.children ?? []).map(textOf).join('')
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

const rows = [
  { id: 'u-box', name: 'Box' },
  { id: 'u-kg', name: 'Kilogram' },
]

const config = (manager: RelationManager): RelationSelectConfig => ({
  ...relationSelectDemoConfig,
  name: 'unitId',
  value: null,
  options: rows.map((row) => ({ value: row.id, label: row.name })),
  labels: { ...relationSelectDemoConfig.labels, more: 'Browse all', create: 'Create unit' },
  manager,
})

const unitManager = (extra: Partial<RelationManager>): RelationManager => ({
  listFunction: 'catalog.listUnits',
  saveFunction: 'catalog.saveUnit',
  fields: [{ name: 'name', label: 'Unit name', required: true }],
  ...extra,
})

// Opens the More dialog over a stubbed list function and returns its rows.
const openManager = async (
  open: (host: ReturnType<typeof countingHost>, root: HostNode) => () => void,
): Promise<{ root: HostNode; host: ReturnType<typeof countingHost>; dispose: () => void }> => {
  const host = countingHost()
  const root = host.root()
  const dispose = open(host, root)
  host.fire(byUi(root, 'relation-trigger')[0]!, 'click', { currentTarget: null })
  const more = byUi(byUi(root, 'relation-footer')[0]!, 'action').find((n) => textOf(n) === 'Browse all')
  assert.ok(more, 'the footer offers the More dialog')
  host.fire(more, 'click', { currentTarget: null })
  await settle()
  assert.equal(byUi(root, 'relation-dialog-row').length, rows.length)
  return { root, host, dispose }
}

const rowCommands = (host: ReturnType<typeof countingHost>, root: HostNode): string[] => {
  const opener = byUi(byUi(root, 'relation-dialog-row')[0]!, 'relation-row-menu')[0]
  if (!opener) return []
  host.fire(byUi(opener, 'action')[0]!, 'click', { currentTarget: null })
  return byUi(root, 'menu-item').map((node) => textOf(node).trim())
}

const withFetch = async (run: () => Promise<void>): Promise<void> => {
  const globals = globalThis as unknown as Record<string, unknown>
  const previous = globals.fetch
  globals.fetch = async () => new Response(JSON.stringify({ ok: true, value: rows }), { status: 200 })
  try {
    await run()
  } finally {
    globals.fetch = previous
  }
}

const viewMount =
  (manager: RelationManager) =>
  (host: ReturnType<typeof countingHost>, root: HostNode): (() => void) => {
    const controller = createRelationSelectView({ id: 'unit', config: config(manager) })
    const view = mount(host, root, controller.view)
    return () => {
      view.dispose()
      controller.dispose?.()
    }
  }

test('relation select: the More dialog keeps Edit on its rows by default', async () => {
  await withFetch(async () => {
    const { root, host, dispose } = await openManager(viewMount(unitManager({})))
    try {
      assert.deepEqual(rowCommands(host, root), ['Edit'])
    } finally {
      dispose()
    }
  })
})

test('relation select: editable false drops Edit from the rows and keeps Create and Select', async () => {
  await withFetch(async () => {
    const { root, host, dispose } = await openManager(viewMount(unitManager({ editable: false })))
    try {
      const row = byUi(root, 'relation-dialog-row')[0]!
      // No command is left on the row, so it shows no "more" button at all.
      assert.equal(byUi(row, 'relation-row-menu').length, 0)
      assert.doesNotMatch(textOf(byUi(root, 'modal-sheet')[0]!), /Edit/)
      assert.deepEqual(
        byUi(row, 'action').map((node) => textOf(node).trim()),
        ['Select'],
      )
      const toolbar = byUi(root, 'relation-dialog-toolbar')[0]!
      assert.ok(byUi(toolbar, 'action').some((node) => textOf(node).includes('Create unit')))
    } finally {
      dispose()
    }
  })
})

test('relation select: editable false keeps Remove behind the row menu, without Edit', async () => {
  await withFetch(async () => {
    const manager = unitManager({ editable: false, removeFunction: 'catalog.removeUnit' })
    const { root, host, dispose } = await openManager(viewMount(manager))
    try {
      const opener = byUi(byUi(root, 'relation-dialog-row')[0]!, 'relation-row-menu')[0]!
      assert.equal(byUi(opener, 'action')[0]?.attrs?.['aria-label'], 'Remove')
      assert.deepEqual(rowCommands(host, root), ['Remove'])
    } finally {
      dispose()
    }
  })
})

test('relation select: the island export honours editable false from serialized props', async () => {
  await withFetch(async () => {
    const props = JSON.parse(
      JSON.stringify({ id: 'unit', config: config(unitManager({ editable: false })) }),
    ) as Parameters<typeof relationSelect>[0]
    const { root, dispose } = await openManager((host, mountRoot) => {
      const controller = relationSelect(props)
      const view = mount(host, mountRoot, controller.view)
      return () => {
        view.dispose()
        controller.dispose?.()
      }
    })
    try {
      assert.equal(byUi(root, 'relation-row-menu').length, 0)
    } finally {
      dispose()
    }
  })
})
