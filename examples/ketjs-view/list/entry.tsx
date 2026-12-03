// A store owns filters, rows and selection. Its computed values feed the mounted
// table and result count, and each store action batches its changes.
import { domHost, type IslandElement, mount, signal } from '@ketvietlab/ketjs-view'
import { defineStore } from '@ketvietlab/ketjs-view/store'
import { Button, createSearchFilterView, FaifoTable, Stack, ToastRegion } from 'faifo-design'
import 'faifo-design/styles.css'
import { projects, searchConfig, tableLabels } from './fixtures.ts'

const root = document.querySelector<HTMLElement>('#example-root')!
const islandRoot = root as unknown as IslandElement
const createProjectList = defineStore('project-list', (_input, _deps, use) => {
  const query = use.state('')
  const statuses = use.state<readonly string[]>([])
  const rows = use.state(projects)
  const selection = use.state<{ ids: string[]; anchor: string | null }>({ ids: [], anchor: null })

  const visibleRows = use.derived(() => {
    const text = query().trim().toLowerCase()
    const filters = statuses()
    return rows().filter(
      ({ name, owner, status, dueDate }) =>
        (!filters.length || filters.includes(status.toLowerCase())) &&
        `${name} ${owner} ${status} ${dueDate}`.toLowerCase().includes(text),
    )
  })

  return {
    visibleRows,
    resultCount: use.derived(() => visibleRows().length),
    // The same batched action handles applying and clearing filters.
    applyFilters: use.action((nextQuery: string, nextStatuses: string[]) => {
      query.set(nextQuery)
      statuses.set(nextStatuses)
      selection.set({ ids: [], anchor: null })
    }),
    selection,
    select: use.action((ids: string[], anchor: string | null) => selection.set({ ids, anchor })),
  }
})

const list = createProjectList({})
const showToast = signal(false)

// Apply runs against local fixture data without a KetJS host or endpoint.
const search = createSearchFilterView(
  { id: 'project-search', config: searchConfig },
  {
    apply: ({ query, filters }) => {
      list.applyFilters(query, filters)
    },
  },
  { standalone: true },
)

const view = mount(domHost(document), islandRoot, () => (
  <Stack
    items={[
      search.view(),
      <output aria-label="List results">
        {list.resultCount()} of {projects.length} projects · {list.selection().ids.length} selected
      </output>,
      <FaifoTable
        caption="Projects"
        columns={[
          { key: 'name', label: 'Name', cell: (project) => project.name },
          { key: 'owner', label: 'Owner', cell: (project) => project.owner },
          { key: 'status', label: 'Status', cell: (project) => project.status },
          { key: 'dueDate', label: 'Due date', cell: (project) => project.dueDate },
        ]}
        rows={list.visibleRows()}
        rowName={(project) => project.name}
        selection={{ formId: 'project-export' }}
        selectionState={{ ...list.selection(), onChange: list.select }}
        id={(project) => project.id}
        labels={tableLabels}
      />,
      <form
        id="project-export"
        onSubmit={(event) => {
          event.preventDefault()
          showToast.set(true)
        }}
      >
        <Button type="submit" label="Export projects" />
      </form>,
      <ToastRegion
        label="Notifications"
        toasts={showToast() ? [{ id: 'demo', title: 'this is a demo' }] : []}
      />,
    ]}
  />
))

const lifetime = new AbortController()
search.mount?.({ root: islandRoot, lifetime: lifetime.signal })
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return
  lifetime.abort()
  search.dispose?.()
  view.dispose()
  list.dispose()
})
