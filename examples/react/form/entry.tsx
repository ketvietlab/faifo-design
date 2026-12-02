/** @jsxImportSource react */

import { RecordForm, Stack } from 'faifo-design/react'
import 'faifo-design/styles.css'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'

const owners = [
  { value: 'alex-chen', label: 'Alex Chen' },
  { value: 'priya-nair', label: 'Priya Nair' },
  { value: 'sam-okafor', label: 'Sam Okafor' },
]

function ProjectForm() {
  const [status, setStatus] = useState('')

  return (
    <div
      onInput={() => setStatus('')}
      onSubmit={(event) => {
        event.preventDefault()
        if (event.target instanceof HTMLFormElement) {
          const name = new FormData(event.target).get('name')
          setStatus(`Saved project: ${name}.`)
        }
      }}
    >
      <Stack
        items={[
          <RecordForm
            key="form"
            id="project-form"
            action="#"
            submitLabel="Save project"
            fields={[
              { id: 'project-name', name: 'name', label: 'Project name', required: true },
              {
                id: 'project-email',
                name: 'email',
                label: 'Contact email',
                type: 'email',
                required: true,
              },
              {
                id: 'project-owner',
                name: 'owner',
                label: 'Owner',
                type: 'select',
                options: owners,
              },
              { id: 'project-due-date', name: 'dueDate', label: 'Due date', type: 'date' },
            ]}
          />,
          <output
            key="status"
            id="save-status"
            htmlFor="project-name project-email project-owner project-due-date"
          >
            {status}
          </output>,
        ]}
      />
    </div>
  )
}

createRoot(document.querySelector('#example-root')!).render(<ProjectForm />)
