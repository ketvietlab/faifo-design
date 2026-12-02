import { domHost, type IslandElement, mount, signal } from '@ketvietlab/ketjs-view'
import { Button, createSearchFilterView, FaifoTable, Stack, ToastRegion } from 'faifo-design'
import 'faifo-design/styles.css'
import { projects, searchConfig, tableLabels } from './fixtures.ts'

const root = document.querySelector<HTMLElement>('#example-root')!
const islandRoot = root as unknown as IslandElement
const rows = signal(projects)
const showToast = signal(false)

// Apply runs against local fixture data. A KetJS host and fragment endpoint are optional.
const search = createSearchFilterView(
  { id: 'project-search', config: searchConfig },
  {
    apply: ({ query, filters }) => {
      const text = query.trim().toLowerCase()
      rows.set(
        projects.filter(
          ({ name, owner, status, dueDate }) =>
            (!filters.length || filters.includes(status.toLowerCase())) &&
            `${name} ${owner} ${status} ${dueDate}`.toLowerCase().includes(text),
        ),
      )
    },
  },
  { standalone: true },
)

const view = mount(domHost(document), islandRoot, () => (
  <Stack
    items={[
      search.view(),
      <FaifoTable
        caption="Projects"
        columns={[
          { key: 'name', label: 'Name', cell: (project) => project.name },
          { key: 'owner', label: 'Owner', cell: (project) => project.owner },
          { key: 'status', label: 'Status', cell: (project) => project.status },
          { key: 'dueDate', label: 'Due date', cell: (project) => project.dueDate },
        ]}
        rows={rows()}
        id={(project) => project.id}
        labels={tableLabels}
      />,
      <div>
        <Button id="export-projects" label="Export projects" />
      </div>,
      <ToastRegion
        label="Notifications"
        toasts={showToast() ? [{ id: 'demo', title: 'this is a demo' }] : []}
      />,
    ]}
  />
))

const lifetime = new AbortController()
root.querySelector('#export-projects')!.addEventListener('click', () => showToast.set(true), {
  signal: lifetime.signal,
})
search.mount?.({ root: islandRoot, lifetime: lifetime.signal })
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return
  lifetime.abort()
  search.dispose?.()
  view.dispose()
})
