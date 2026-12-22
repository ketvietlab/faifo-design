import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import {
  Combobox,
  comboboxParts,
  createFaifoGrid,
  FaifoTable,
  type FaifoGridCell,
  fieldParts,
  gridParts,
  invalidFields,
  RadioGroup,
  showFieldError,
  tableRowParts,
  TextField,
} from 'faifo-design'
import { relationSelect } from 'faifo-design'
import { openPage } from './helpers/browser.ts'

const onPage = async (body: string, run: (page: ReturnType<typeof openPage>) => unknown) => {
  const page = openPage(body)
  try {
    await run(page)
  } finally {
    page.restore()
  }
}
const labels = {
  selectAll: 'Select all',
  selectRow: 'Select row',
  sortedAscending: 'Ascending',
  sortedDescending: 'Descending',
  previousPage: 'Previous',
  nextPage: 'Next',
  loading: 'Loading results',
  loadError: 'Could not load',
  retry: 'Retry',
  empty: 'Empty',
  emptyHint: '',
}

test('fieldParts names the field, control and message around any node of it', async () => {
  const body = `<form>${renderToString(<TextField id="code" name="code" label="Code" value="x" />)}${renderToString(
    <TextField id="name" name="name" label="Name" value="" error="Enter a name" />,
  )}${renderToString(
    <RadioGroup
      id="kind"
      name="kind"
      label="Kind"
      options={[
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ]}
    />,
  )}</form><p id="outside"></p>`
  await onPage(body, ({ document }) => {
    const code = document.getElementById('code')!
    const parts = fieldParts(code)!
    assert.equal(parts.control, code)
    assert.equal(parts.error, null)
    assert.equal(parts.message, '')
    assert.equal(parts.invalid, false)
    assert.equal(fieldParts(document.querySelector('label[for="code"]'))?.control, code)
    assert.deepEqual(
      invalidFields(document).map((field) => [field.control?.id, field.message]),
      [['name', 'Enter a name']],
    )
    showFieldError(code, 'Already used', { focus: false })
    assert.deepEqual(
      invalidFields(document).map((field) => field.message),
      ['Already used', 'Enter a name'],
    )
    const radio = document.querySelector<HTMLInputElement>('input[value="b"]')!
    assert.equal(fieldParts(radio)?.control, radio, 'the choice asked about, not the first of its group')
    assert.equal(fieldParts(document.getElementById('outside')), null)
    assert.equal(fieldParts(null), null)
  })
})

test('comboboxParts reads a Combobox and a RelationSelect the same way', async () => {
  const combobox = renderToString(
    <Combobox
      id="owner"
      name="owner"
      label="Owner"
      query="An"
      value="2"
      open
      openHref="/?open=1"
      closeHref="/"
      options={[
        { value: '1', label: 'An' },
        { value: '2', label: 'Anh' },
      ]}
    />,
  )
  const relation = renderToString(
    relationSelect({
      id: 'team',
      config: {
        name: 'team',
        ariaLabel: 'Team',
        placeholder: 'Choose',
        value: 'n',
        options: [
          { value: 'n', label: 'North' },
          { value: 's', label: 'South' },
        ],
      },
    } as never).view(),
  )
  await onPage(combobox + relation, ({ document }) => {
    const option = document.querySelectorAll('[role="option"]')[1]!
    const parts = comboboxParts(option.firstElementChild)!
    assert.equal(parts.kind, 'combobox')
    assert.equal(parts.input, document.getElementById('owner'))
    assert.equal(parts.open, true)
    assert.equal(parts.option, option)
    assert.equal(parts.options.length, 2)
    assert.equal(parts.value, '2')
    assert.ok(parts.listbox?.contains(option))
    const trigger = document.querySelector('button[aria-haspopup="listbox"]')!
    const closed = comboboxParts(trigger)!
    assert.equal(closed.kind, 'relation-select')
    assert.equal(closed.input, trigger)
    assert.equal(closed.open, false)
    assert.equal(closed.option, null)
    assert.equal(closed.value, 'n')
    assert.equal(comboboxParts(document.body), null)
  })
})

test('tableRowParts gives the record a node of a row stands for', async () => {
  const html = renderToString(
    <FaifoTable
      rows={[{ id: 'r1', name: 'One' }]}
      id={(row) => row.id}
      columns={[{ key: 'name', label: 'Name', cell: (row: { name: string }) => row.name }] as never}
      rowHref={(row) => `/orders/${row.id}`}
      currentRow="r1"
      selection={{ formId: 'bulk' } as never}
      labels={labels}
    />,
  )
  await onPage(html, ({ document }) => {
    const cell = document.querySelector('tbody td:last-child')!
    const parts = tableRowParts(cell)!
    assert.equal(parts.id, 'r1')
    assert.equal(parts.href, '/orders/r1')
    assert.equal(parts.link?.getAttribute('href'), '/orders/r1')
    assert.equal(parts.checkbox?.type, 'checkbox')
    assert.equal(parts.current, true)
    assert.equal(parts.busy, false)
    assert.ok(parts.table.contains(parts.row))
    assert.equal(tableRowParts(document.querySelector('thead th')), null, 'a heading is no record')
  })
})

test('a grid reports the cell being edited, and gridParts maps any node to its cell', async () => {
  await onPage('<form><div id="host"></div></form>', ({ document }) => {
    const heard: (FaifoGridCell | null)[] = []
    const events: unknown[] = []
    document.addEventListener('faifo:grid-editing', (event) => events.push((event as CustomEvent).detail))
    const grid = createFaifoGrid(document.getElementById('host')!, {
      label: 'Lines',
      name: 'lines',
      rowId: (row: { id: string }) => String(row.id),
      columns: [{ key: 'name', label: 'Name', type: 'text', editable: true }],
      rows: [
        { id: 'l1', name: 'Tea' },
        { id: 'l2', name: 'Rice' },
      ],
      onEditingChange: (cell: FaifoGridCell | null) => heard.push(cell),
    } as never)
    assert.equal(grid.editing(), null)
    const text = [...document.querySelectorAll('span')].find((node) => node.textContent === 'Rice')!
    const at = gridParts(text)!
    assert.deepEqual([at.rowId, at.column], ['l2', 'name'])
    assert.equal(at.grid, grid.element)
    assert.equal(at.editor, null)
    assert.equal(at.value?.name, 'lines')

    grid.focusCell('l2', 'name')
    const cell = gridParts(document.activeElement)!.cell!
    cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true }))
    assert.deepEqual(grid.editing(), { id: 'l2', key: 'name', changed: false })
    const open = gridParts(document.activeElement)!
    assert.equal(open.editor, document.activeElement)
    assert.deepEqual([open.rowId, open.column], ['l2', 'name'])
    open.editor!.value = 'Brown rice'
    assert.deepEqual(grid.editing(), { id: 'l2', key: 'name', changed: true })
    assert.equal(grid.dirty(), false, 'what is still being typed is not a draft yet')
    assert.equal(gridParts(open.value)?.editor, open.editor, 'the posted input leads to the open editor')

    open.editor!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    )
    assert.equal(grid.editing(), null)
    assert.deepEqual(heard, [{ id: 'l2', key: 'name' }, null])
    assert.deepEqual(events, [{ cell: { id: 'l2', key: 'name' } }, { cell: null }])
    grid.destroy()
  })
})

test('a closed editor is reported once the grid holds what was typed', async () => {
  await onPage('<div id="host"></div>', ({ document }) => {
    type Line = { id: string; name: string }
    const seen: unknown[] = []
    const grid = createFaifoGrid<Line>(document.getElementById('host')!, {
      label: 'Lines',
      rowId: (row: Line) => row.id,
      columns: [{ key: 'name', label: 'Name', type: 'text', editable: true }],
      rows: [
        { id: 'l1', name: 'Tea' },
        { id: 'l2', name: 'Rice' },
      ],
      onEditingChange: (cell: FaifoGridCell | null) => {
        if (!cell)
          seen.push({ open: grid.editing(), dirty: grid.dirty(), names: grid.rows().map((row) => row.name) })
      },
    } as never)
    const edit = (text: string) => {
      grid.focusCell('l1', 'name')
      const key = (name: string) =>
        document.activeElement!.dispatchEvent(
          new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }),
        )
      key('F2')
      ;(document.activeElement as HTMLInputElement).value = text
      return key
    }
    edit('Green tea')('Enter')
    assert.deepEqual(seen, [{ open: null, dirty: true, names: ['Green tea', 'Rice'] }])

    edit('Black tea')
    grid.setRows([{ id: 'l1', name: 'Coffee' }])
    assert.deepEqual(seen.slice(1), [{ open: null, dirty: false, names: ['Coffee'] }])

    edit('Cocoa')
    grid.revert()
    assert.deepEqual(seen.slice(2), [{ open: null, dirty: false, names: ['Coffee'] }])
    grid.destroy()
  })
})
