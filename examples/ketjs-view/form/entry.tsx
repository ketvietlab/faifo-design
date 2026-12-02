import { renderToStaticString } from '@ketvietlab/ketjs-view'
import { RecordForm, Stack } from 'faifo-design'
import 'faifo-design/styles.css'

const root = document.querySelector('#example-root')!
root.innerHTML = renderToStaticString(
  <Stack
    items={[
      <RecordForm
        id="project-form"
        action="#"
        submitLabel="Save project"
        fields={[
          { id: 'project-name', name: 'name', label: 'Project name', required: true },
          { id: 'project-email', name: 'email', label: 'Contact email', type: 'email', required: true },
          {
            id: 'project-owner',
            name: 'owner',
            label: 'Owner',
            type: 'select',
            options: [
              { value: 'alex-chen', label: 'Alex Chen' },
              { value: 'priya-nair', label: 'Priya Nair' },
              { value: 'sam-okafor', label: 'Sam Okafor' },
            ],
          },
          { id: 'project-due-date', name: 'dueDate', label: 'Due date', type: 'date' },
        ]}
      />,
      <output id="save-status" for="project-name project-email project-owner project-due-date" />,
    ]}
  />,
)

const form = root.querySelector<HTMLFormElement>('#project-form')!
const status = root.querySelector('#save-status')!
const lifetime = new AbortController()
const options = { signal: lifetime.signal }

window.addEventListener('pagehide', (event) => {
  if (!event.persisted) lifetime.abort()
})

form.addEventListener(
  'input',
  () => {
    status.textContent = ''
  },
  options,
)
form.addEventListener(
  'submit',
  (event) => {
    event.preventDefault()
    const name = new FormData(form).get('name')
    status.textContent = `Saved project: ${name}.`
  },
  options,
)
