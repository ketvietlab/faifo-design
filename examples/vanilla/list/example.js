import { FaifoTable, htmlFragment, mountSearchFilter, Stack } from 'faifo-design/html'
import { attachDesignSystemInteractions } from 'faifo-design/runtime'
import { projects, searchConfig, tableLabels } from './fixtures.js'

/** @param {HTMLElement} root */
export function startExample(root) {
  root.innerHTML = Stack({
    items: [
      htmlFragment('<div id="project-search"></div>'),
      htmlFragment('<div id="project-results"></div>'),
    ],
  })

  const results = root.querySelector('#project-results')
  const searchHost = root.querySelector('#project-search')
  if (!results || !(searchHost instanceof HTMLElement)) throw new Error('Missing project list.')

  /** @param {typeof projects} rows */
  const renderResults = (rows) => {
    results.innerHTML = FaifoTable({
      caption: 'Projects',
      id: (project) => project.id,
      columns: [
        { key: 'name', label: 'Name', cell: (project) => project.name },
        { key: 'owner', label: 'Owner', cell: (project) => project.owner },
        { key: 'status', label: 'Status', cell: (project) => project.status },
        { key: 'dueDate', label: 'Due date', cell: (project) => project.dueDate },
      ],
      rows,
      labels: tableLabels,
    })
  }

  renderResults(projects)
  const filter = mountSearchFilter(searchHost, {
    id: 'project-search-filter',
    config: searchConfig,
    onApply({ query, filters }) {
      const search = query.trim().toLowerCase()
      renderResults(
        projects.filter((project) => {
          const matchesText = [project.name, project.owner, project.status, project.dueDate].some((value) =>
            value.toLowerCase().includes(search),
          )
          return matchesText && (filters.length === 0 || filters.includes(project.status))
        }),
      )
    },
  })

  const dispose = attachDesignSystemInteractions(root)
  return () => {
    dispose()
    filter.destroy()
  }
}
