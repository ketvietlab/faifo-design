// A form contract validates the draft and the simulated server request. A form
// session tracks submission and issues while attachForm binds the native form.
import {
  attachForm,
  createFormSession,
  defineFormContract,
  domHost,
  type IslandElement,
  mount,
  signal,
  validateForm,
  validationIssue,
  type ValidationIssue,
} from '@ketvietlab/ketjs-view'
import { RecordForm, Stack } from 'faifo-design'
import 'faifo-design/styles.css'

type ProjectEdit = { name: string; email: string; owner: string; dueDate?: string }

const contract = defineFormContract<ProjectEdit>('project-edit', {
  fields: {
    name: { required: true, trim: true },
    email: { required: true, trim: true, pattern: /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/ },
    owner: {},
    dueDate: { type: 'date' },
  },
})

const formatIssue = (issue: ValidationIssue) => {
  if (issue.code === 'duplicate') return 'A project with this name already exists.'
  if (issue.field === 'name') return 'Enter a project name.'
  if (issue.field === 'dueDate') return 'Enter a valid due date.'
  if (issue.code === 'required') return 'Enter a contact email.'
  return 'Enter a valid email address.'
}

const session = createFormSession(contract, {
  recordId: 'demo-project',
  revision: null,
  initial: { name: '', email: '', owner: 'alex-chen', dueDate: '' },
  async transport({ values, mutationId }) {
    // Simulate latency and a server-only uniqueness check without making a request.
    await new Promise((resolve) => setTimeout(resolve, 350))
    const checked = validateForm(contract.schema, values)
    if (!checked.valid) return { status: 'invalid', issues: checked.issues }
    if (checked.values.name.toLowerCase() === 'support portal') {
      return { status: 'invalid', issues: [validationIssue('name', 'duplicate')] }
    }
    return {
      status: 'committed',
      accepted: checked.values,
      revision: mutationId,
      value: checked.values.name,
    }
  },
})

const savedName = signal<string | null>(null)
const fieldError = (field: keyof ProjectEdit) => session.errors(field).map(formatIssue).join(' ')

const root = document.getElementById('example-root')!
const view = mount(domHost(document), root as unknown as IslandElement, () => (
  <Stack
    items={[
      <RecordForm
        id="project-form"
        action="#"
        submitLabel={session.status() === 'submitting' ? 'Saving project…' : 'Save project'}
        fields={[
          {
            id: 'project-name',
            name: 'name',
            label: 'Project name',
            required: true,
            error: fieldError('name'),
          },
          {
            id: 'project-email',
            name: 'email',
            label: 'Contact email',
            type: 'email',
            required: true,
            error: fieldError('email'),
          },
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
          {
            id: 'project-due-date',
            name: 'dueDate',
            label: 'Due date',
            type: 'date',
            error: fieldError('dueDate'),
          },
        ]}
      />,
      <output id="save-status" for="project-name project-email project-owner project-due-date">
        {session.status() === 'committed' && savedName() !== null ? `Saved project: ${savedName()}.` : ''}
      </output>,
    ]}
  />
))

const form = document.getElementById('project-form') as HTMLFormElement
// Let the session handle validation so Field can show the same client and server issues.
form.noValidate = true
const detach = attachForm(form, session, {
  formatIssue,
  onOutcome: (outcome) => savedName.set(outcome.status === 'committed' ? outcome.value : null),
})

window.addEventListener('pagehide', (event) => {
  if (event.persisted) return
  detach()
  session.dispose()
  view.dispose()
})
