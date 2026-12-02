/** @jsxImportSource react */

import {
  FaifoTableIsland,
  type FaifoTableMountProps,
  SearchFilterIsland,
  type SearchFilterMountProps,
  Stack,
  Surface,
} from 'faifo-design/react'
import 'faifo-design/styles.css'
import { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'

const projects = [
  { id: '1', name: 'Website refresh', owner: 'Alex Chen', status: 'Active', dueDate: '2026-01-15' },
  { id: '2', name: 'Mobile onboarding', owner: 'Priya Nair', status: 'Active', dueDate: '2026-02-01' },
  { id: '3', name: 'Data warehouse migration', owner: 'Sam Okafor', status: 'Paused', dueDate: '2026-03-10' },
  { id: '4', name: 'Support portal', owner: 'Alex Chen', status: 'Done', dueDate: '2025-11-20' },
  { id: '5', name: 'Billing audit', owner: 'Priya Nair', status: 'Active', dueDate: '2026-01-30' },
  { id: '6', name: 'Design system rollout', owner: 'Sam Okafor', status: 'Done', dueDate: '2025-10-05' },
]

const search: SearchFilterMountProps['config'] = {
  name: 'q',
  presentation: 'expanded',
  applyOnInput: true,
  capabilities: { customFilters: false, favorites: false, groupBy: false },
  facets: [],
  filters: ['Active', 'Paused', 'Done'].map((status) => ({
    id: status.toLowerCase(),
    label: status,
    active: false,
    group: 'status',
    groupLabel: 'Status',
  })),
  groupBy: [],
  favorites: [],
  customFilterFields: [],
  labels: {
    searchLabel: 'Search projects',
    searchPlaceholder: 'Search projects…',
    toggleLabel: 'Toggle search panel',
    filters: 'Filters',
    groupBy: 'Group by',
    favorites: 'Favorites',
    searchGenericLabel: 'Search for',
    searchFieldPrefix: 'Search',
    searchFieldPreposition: 'for',
    customFilterField: 'Field',
    customFilterOperator: 'Condition',
    customFilterValue: 'Value',
    customFilterAdd: 'Add custom filter',
    customGroupByPlaceholder: 'Add custom group',
    saveSearch: 'Save current search',
    favoriteName: 'Name',
    favoriteDefault: 'Default',
    favoriteSaveAction: 'Save',
    favoriteRemove: 'Remove favorite',
    favoriteSetDefault: 'Set as default',
    noFavorites: 'No saved searches yet',
    clear: 'Clear',
    applyError: 'Could not apply the search',
    retry: 'Retry',
  },
}

const table: Omit<FaifoTableMountProps['config'], 'rows' | 'total'> = {
  idField: 'id',
  pager: false,
  columns: [
    { key: 'name', format: { kind: 'text', field: 'name' }, label: 'Name', priority: 'primary', wrap: true },
    { key: 'owner', format: { kind: 'text', field: 'owner' }, label: 'Owner' },
    { key: 'status', format: { kind: 'text', field: 'status' }, label: 'Status' },
    { key: 'dueDate', format: { kind: 'text', field: 'dueDate' }, label: 'Due date' },
  ],
  labels: {
    region: 'Projects',
    selectAll: 'Select all projects',
    selectRow: 'Select project',
    sortedAscending: 'Sorted ascending',
    sortedDescending: 'Sorted descending',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    loading: 'Loading projects',
    loadError: 'Could not load projects',
    retry: 'Retry',
    empty: 'No projects found',
    emptyHint: 'Try a different search.',
  },
}

function ProjectList() {
  const [rows, setRows] = useState(projects)
  const results = useMemo(() => ({ ...table, rows, total: rows.length }), [rows])

  const applySearch: SearchFilterMountProps['onApply'] = ({ query, filters }) => {
    const term = query.trim().toLowerCase()
    setRows(
      projects.filter(
        (project) =>
          (filters.length === 0 || filters.includes(project.status.toLowerCase())) &&
          `${project.name} ${project.owner}`.toLowerCase().includes(term),
      ),
    )
  }

  return (
    <Surface
      title="Projects"
      body={
        <Stack
          items={[
            <SearchFilterIsland key="search" id="project-search" config={search} onApply={applySearch} />,
            <FaifoTableIsland key="table" id="project-results" config={results} />,
          ]}
        />
      }
    />
  )
}

createRoot(document.querySelector('#example-root')!).render(<ProjectList />)
