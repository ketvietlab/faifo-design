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
        ]}
      />,
      <output id="save-status" for="project-name project-email" />,
    ]}
  />,
)

const form = document.querySelector<HTMLFormElement>('#project-form')!
const status = document.querySelector('#save-status')!

form.addEventListener('input', () => {
  status.textContent = ''
})
form.addEventListener('submit', (event) => {
  event.preventDefault()
  const name = new FormData(form).get('name')
  status.textContent = `Saved project: ${name}.`
})
