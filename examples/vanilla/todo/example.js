// Vanilla keeps tasks in module memory, renders Faifo HTML, and delegates events from the root.
import {
  Button,
  Checkbox,
  EmptyState,
  Icon,
  IconButton,
  Inline,
  Stack,
  Tabs,
  Text,
  TextField,
  htmlFragment,
} from 'faifo-design/html'
import { iconTrash2 } from 'faifo-design/icons'
import { attachDesignSystemInteractions } from 'faifo-design/runtime'

let tasks = [
  { id: 't1', title: 'Review open pull requests', done: false },
  { id: 't2', title: 'Write the release notes', done: true },
  { id: 't3', title: 'Plan the next sprint', done: false },
]
let nextId = 4

const filters = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
]

/** @param {HTMLElement} root */
export function startExample(root) {
  const events = new AbortController()
  const options = { signal: events.signal }
  let filter = 'all'
  let error = ''
  let disposeRuntime = () => {}

  /** @param {string} focusId @param {string | undefined} [title] */
  function render(focusId = '', title) {
    const input = root.querySelector('#todo-title')
    const draft = title ?? (input instanceof HTMLInputElement ? input.value : '')
    disposeRuntime()
    const activeCount = tasks.filter((task) => !task.done).length
    const visible = tasks.filter((task) => filter === 'all' || task.done === (filter === 'completed'))

    const field = TextField({
      id: 'todo-title',
      name: 'title',
      label: 'Task title',
      required: true,
      value: draft,
      error,
    })
    const add = Button({ label: 'Add task', type: 'submit', variant: 'primary' })
    const form = `<form id="todo-form" novalidate>${Stack({
      items: [htmlFragment(field), htmlFragment(Inline({ items: [htmlFragment(add)] }))],
    })}</form>`
    const tabs = Tabs({
      id: 'todo-filter',
      label: 'Filter tasks',
      panelId: 'todo-list',
      items: filters.map((item) => ({ ...item, href: `#${item.id}`, active: filter === item.id })),
    })
    const rows = visible.map(({ id, title, done }) =>
      htmlFragment(
        Inline({
          align: 'between',
          blockAlign: 'center',
          items: [
            htmlFragment(Checkbox({ id, name: 'task', label: title, checked: done })),
            htmlFragment(
              IconButton({
                id: `delete-${id}`,
                label: `Delete ${title}`,
                name: 'delete',
                value: id,
                variant: 'tertiary',
                icon: htmlFragment(Icon({ icon: iconTrash2 })),
              }),
            ),
          ],
        }),
      ),
    )
    const list = rows.length
      ? Stack({ items: rows, divided: true })
      : EmptyState({ title: 'No tasks to show', message: 'Add a task or choose a different filter.' })
    const count = Text({ variant: 'bodySm', children: `${activeCount} items left` })
    const clear = Button({
      id: 'clear-completed',
      label: 'Clear completed',
      disabled: activeCount === tasks.length,
    })

    root.innerHTML = Stack({
      items: [
        htmlFragment(form),
        htmlFragment(tabs),
        htmlFragment(`<div id="todo-list">${list}</div>`),
        htmlFragment(
          Inline({
            align: 'between',
            blockAlign: 'center',
            items: [htmlFragment(`<output id="todo-count">${count}</output>`), htmlFragment(clear)],
          }),
        ),
      ],
    })
    disposeRuntime = attachDesignSystemInteractions(root)
    if (focusId) {
      const target =
        root.querySelector(`#${focusId}:not(:disabled)`) ?? root.querySelector(`#todo-filter-${filter}-tab`)
      if (target instanceof HTMLElement) target.focus()
    }
  }

  root.addEventListener(
    'submit',
    (event) => {
      const form = event.target
      if (!(form instanceof HTMLFormElement) || form.id !== 'todo-form') return
      event.preventDefault()
      const title = String(new FormData(form).get('title')).trim()
      error = title ? '' : 'Enter a task title.'
      if (title) tasks = [...tasks, { id: `t${nextId++}`, title, done: false }]
      render('todo-title', '')
    },
    options,
  )

  root.addEventListener(
    'change',
    (event) => {
      const input = event.target
      if (!(input instanceof HTMLInputElement) || input.name !== 'task') return
      tasks = tasks.map((task) => (task.id === input.id ? { ...task, done: input.checked } : task))
      render(input.id)
    },
    options,
  )

  root.addEventListener(
    'click',
    (event) => {
      if (!(event.target instanceof Element)) return
      const tab = event.target.closest('a[id^="todo-filter-"]')
      const selected = filters.find(({ id }) => tab?.getAttribute('href') === `#${id}`)
      if (tab && selected) {
        event.preventDefault()
        filter = selected.id
        render(tab.id)
        return
      }
      const button = event.target.closest('button')
      if (button?.name === 'delete') {
        tasks = tasks.filter(({ id }) => id !== button.value)
        render(button.id)
      } else if (button?.id === 'clear-completed') {
        tasks = tasks.filter(({ done }) => !done)
        render(button.id)
      }
    },
    options,
  )

  render()
  return () => {
    events.abort()
    disposeRuntime()
  }
}
