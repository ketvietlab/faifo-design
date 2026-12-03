// The store owns tasks and filters. Its computed values drive every view of the list.
import {
  defineFormContract,
  domHost,
  type IslandElement,
  mount,
  signal,
  validateForm,
} from '@ketvietlab/ketjs-view'
import { defineStore } from '@ketvietlab/ketjs-view/store'
import { ActionGroup, Button, Checkbox, EmptyState, Field, Inline, Stack, Text } from 'faifo-design'
import 'faifo-design/styles.css'

type Todo = { id: string; title: string; done: boolean }
type TodoDraft = { title: string }

const initialTodos: readonly Todo[] = [
  { id: 't1', title: 'Review open pull requests', done: false },
  { id: 't2', title: 'Write the release notes', done: true },
  { id: 't3', title: 'Plan the next sprint', done: false },
]
const filters = ['All', 'Active', 'Completed'] as const
type Filter = (typeof filters)[number]

const createTodoStore = defineStore('todo-list', (_input, _deps, use) => {
  const todos = use.state(initialTodos)
  const filter = use.state<Filter>('All')
  let nextId = initialTodos.length + 1

  const remaining = use.derived(() => todos().filter((todo) => !todo.done).length)
  return {
    filter,
    remaining,
    visibleTodos: use.derived(() => {
      const selected = filter()
      return todos().filter((todo) => selected === 'All' || todo.done === (selected === 'Completed'))
    }),
    canClear: use.derived(() => remaining() !== todos().length),
    add: use.action((title: string) => {
      todos.set([...todos(), { id: `t${nextId++}`, title, done: false }])
    }),
    toggle: use.action((id: string, done: boolean) => {
      todos.set(todos().map((todo) => (todo.id === id ? { ...todo, done } : todo)))
    }),
    remove: use.action((id: string) => {
      todos.set(todos().filter((todo) => todo.id !== id))
    }),
    // Store actions batch their writes so the remaining count and visible tasks update together.
    clearCompleted: use.action(() => {
      todos.set(todos().filter((todo) => !todo.done))
    }),
    selectFilter: use.action((selected: Filter) => filter.set(selected)),
  }
})

const list = createTodoStore({})
const titleError = signal('')
const addTodo = defineFormContract<TodoDraft>('todo-draft', {
  fields: { title: { required: true, trim: true } },
})

const root = document.getElementById('example-root')!
const view = mount(domHost(document), root as unknown as IslandElement, () => (
  <Stack
    items={[
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget as HTMLFormElement
          const title = String(new FormData(form).get('title') ?? '')
          // The form contract rejects an empty title; Field renders the validation feedback.
          const checked = validateForm(addTodo.schema, { title })
          if (!checked.valid) {
            titleError.set('Enter a task title.')
            return
          }
          list.add(checked.values.title)
          titleError.set('')
          form.reset()
        }}
      >
        <Field
          id="todo-title"
          name="title"
          label="Task title"
          error={titleError()}
          onInput={() => titleError.set('')}
          action={<Button type="submit" label="Add task" variant="primary" />}
        />
      </form>,
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const submitter = (event as SubmitEvent).submitter
          if (!(submitter instanceof HTMLButtonElement)) return
          const selected = filters.find((option) => option === submitter.value)
          if (selected) list.selectFilter(selected)
        }}
      >
        <ActionGroup
          label="Filter tasks"
          actions={filters.map((option) => (
            <Button type="submit" value={option} label={option} pressed={list.filter() === option} />
          ))}
        />
      </form>,
      list.visibleTodos().length ? (
        <div role="list" aria-label="Tasks">
          <Stack
            divided
            items={list.visibleTodos().map((todo) => (
              <div
                key={todo.id}
                role="listitem"
                onChange={({ target }) => {
                  if (target instanceof HTMLInputElement && target.id === todo.id)
                    list.toggle(todo.id, target.checked)
                }}
              >
                <Inline
                  align="between"
                  blockAlign="center"
                  items={[
                    <Checkbox id={todo.id} name={todo.id} label={todo.title} checked={todo.done} />,
                    <form
                      aria-label={`Delete ${todo.title}`}
                      onSubmit={(event) => {
                        event.preventDefault()
                        list.remove(todo.id)
                      }}
                    >
                      <Button type="submit" label="Delete" variant="tertiary" size="compact" />
                    </form>,
                  ]}
                />
              </div>
            ))}
          />
        </div>
      ) : (
        <EmptyState title="No tasks to show" message="Add a task or choose another filter." />
      ),
      <Inline
        align="between"
        blockAlign="center"
        items={[
          <output>
            <Text variant="bodySm">{list.remaining()} items left</Text>
          </output>,
          <form
            onSubmit={(event) => {
              event.preventDefault()
              list.clearCompleted()
            }}
          >
            <Button type="submit" label="Clear completed" disabled={!list.canClear()} />
          </form>,
        ]}
      />,
    ]}
  />
))

window.addEventListener('pagehide', (event) => {
  if (event.persisted) return
  view.dispose()
  list.dispose()
})
