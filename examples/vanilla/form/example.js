import { htmlFragment, RecordForm, Stack } from 'faifo-design/html'
import { attachDesignSystemInteractions } from 'faifo-design/runtime'

/** @param {HTMLElement} root */
export function startExample(root) {
  root.innerHTML = Stack({
    items: [
      htmlFragment(
        RecordForm({
          id: 'project-form',
          action: '#',
          submitLabel: 'Save project',
          fields: [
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
            { id: 'project-due-date', name: 'dueDate', label: 'Due date', type: 'date', locale: 'en' },
          ],
        }),
      ),
      htmlFragment(
        '<output id="save-status" for="project-name project-email project-owner project-due-date"></output>',
      ),
    ],
  })

  const form = root.querySelector('#project-form')
  const status = root.querySelector('#save-status')
  if (!(form instanceof HTMLFormElement) || !status) throw new Error('Missing project form.')
  const dispose = attachDesignSystemInteractions(root)
  const events = new AbortController()
  const options = { signal: events.signal }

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

  return () => {
    events.abort()
    dispose()
  }
}
