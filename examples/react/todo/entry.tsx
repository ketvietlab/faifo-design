/** @jsxImportSource react */

// useReducer owns the todo list, native forms submit commands, and item IDs keep React keys stable.
import { ActionGroup, Button, Checkbox, EmptyState, Field, Inline, Stack, Text } from 'faifo-design/react'
import 'faifo-design/styles.css'
import { type FormEvent, useReducer, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'

type Todo = { id: string; title: string; done: boolean }
type Action =
  | { type: 'add'; item: Todo }
  | { type: 'toggle'; id: string; done: boolean }
  | { type: 'remove'; id: string }
  | { type: 'clearCompleted' }

const initialTodos: Todo[] = [
  { id: 't1', title: 'Review open pull requests', done: false },
  { id: 't2', title: 'Write the release notes', done: true },
  { id: 't3', title: 'Plan the next sprint', done: false },
]
const filters = ['All', 'Active', 'Completed'] as const
type Filter = (typeof filters)[number]

function updateTodos(todos: Todo[], action: Action): Todo[] {
  switch (action.type) {
    case 'add':
      return [...todos, action.item]
    case 'toggle':
      return todos.map((todo) => (todo.id === action.id ? { ...todo, done: action.done } : todo))
    case 'remove':
      return todos.filter((todo) => todo.id !== action.id)
    case 'clearCompleted':
      return todos.filter((todo) => !todo.done)
  }
}

function TodoList() {
  const [todos, dispatch] = useReducer(updateTodos, initialTodos)
  const [filter, setFilter] = useState<Filter>('All')
  const [error, setError] = useState('')
  const nextId = useRef(initialTodos.length + 1)
  const remaining = todos.filter((todo) => !todo.done).length
  const visibleTodos = todos.filter((todo) => filter === 'All' || todo.done === (filter === 'Completed'))

  function addTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const title = String(new FormData(form).get('title') ?? '').trim()
    if (!title) {
      setError('Enter a task title.')
      return
    }

    dispatch({ type: 'add', item: { id: `t${nextId.current++}`, title, done: false } })
    setError('')
    form.reset()
  }

  function selectFilter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { submitter } = event.nativeEvent as SubmitEvent
    if (submitter instanceof HTMLButtonElement) {
      const selected = filters.find((option) => option === submitter.value)
      if (selected) setFilter(selected)
    }
  }

  return (
    <Stack
      items={[
        <form key="add" onSubmit={addTodo}>
          <Field
            id="todo-title"
            name="title"
            label="Task title"
            error={error}
            onInput={() => setError('')}
            action={<Button type="submit" label="Add task" variant="primary" />}
          />
        </form>,
        <form key="filters" onSubmit={selectFilter}>
          <ActionGroup
            label="Filter tasks"
            actions={filters.map((option) => (
              <Button key={option} type="submit" value={option} label={option} pressed={filter === option} />
            ))}
          />
        </form>,
        visibleTodos.length ? (
          <div key="tasks" role="list" aria-label="Tasks">
            <Stack
              divided
              items={visibleTodos.map((todo) => (
                // The public Checkbox uses a native input, so React handles change on its row.
                <div
                  key={todo.id}
                  role="listitem"
                  onChange={({ target }) => {
                    if (target instanceof HTMLInputElement && target.id === todo.id) {
                      dispatch({ type: 'toggle', id: todo.id, done: target.checked })
                    }
                  }}
                >
                  <Inline
                    align="between"
                    blockAlign="center"
                    items={[
                      <Checkbox
                        key="task"
                        id={todo.id}
                        name={todo.id}
                        label={todo.title}
                        checked={todo.done}
                      />,
                      <form
                        key="remove"
                        aria-label={`Delete ${todo.title}`}
                        onSubmit={(event) => {
                          event.preventDefault()
                          dispatch({ type: 'remove', id: todo.id })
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
          <EmptyState key="empty" title="No tasks to show" message="Add a task or choose another filter." />
        ),
        <Inline
          key="summary"
          align="between"
          blockAlign="center"
          items={[
            <output key="count">
              <Text variant="bodySm">{remaining} items left</Text>
            </output>,
            <form
              key="clear"
              onSubmit={(event) => {
                event.preventDefault()
                dispatch({ type: 'clearCompleted' })
              }}
            >
              <Button type="submit" label="Clear completed" disabled={remaining === todos.length} />
            </form>,
          ]}
        />,
      ]}
    />
  )
}

createRoot(document.querySelector('#example-root')!).render(<TodoList />)
