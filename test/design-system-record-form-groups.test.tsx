import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderToString } from '@ketvietlab/ketjs-view'
import { RecordForm, Surface } from 'faifo-design'

test('public grouped RecordForm owns one save, peer dividers and field associations without nested working frames', () => {
  const html = renderToString(
    <Surface
      title="Property"
      body={
        <RecordForm
          action="/save"
          fields={[]}
          groups={[
            {
              id: 'identity',
              title: 'Identity',
              fields: [{ id: 'code', name: 'code', label: 'Code', value: 'HOTEL' }],
            },
            {
              id: 'contact',
              title: 'Contact',
              description: 'Reservations',
              fields: [{ id: 'email', name: 'email', label: 'Email', type: 'email' }],
            },
          ]}
          submitLabel="Save"
          hidden={{ version: '4' }}
          unsavedPrompt="Discard?"
        />
      }
    />,
  )
  assert.equal((html.match(/<form\b/g) ?? []).length, 1)
  assert.equal((html.match(/type="submit"/g) ?? []).length, 1)
  assert.equal((html.match(/data-ui="surface"/g) ?? []).length, 1)
  assert.equal((html.match(/data-ui="form-grid"/g) ?? []).length, 2, 'no leading empty grid')
  assert.match(html, /data-divided="true"/)
  assert.match(html, /for="email"/)
  assert.match(html, /id="email"/)
  assert.match(html, /name="version"/)
  assert.match(html, /data-unsaved-prompt="Discard\?"/)
})

test('RecordForm can hand submission validation to an application validator', () => {
  const props = {
    action: '/save',
    fields: [{ id: 'name', name: 'name', label: 'Name', required: true }],
    submitLabel: 'Save',
  }
  const html = renderToString(<RecordForm {...props} noValidate />)
  assert.match(html, /<form\b[^>]*\snovalidate(?:[\s=>]|$)/u)
  assert.match(html, /<input\b[^>]*\srequired(?:[\s=>]|$)/u)
  assert.doesNotMatch(renderToString(<RecordForm {...props} />), /\snovalidate\b/u)
})
