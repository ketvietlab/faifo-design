import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToString } from '@ketvietlab/ketjs-view'
import { TagAdd } from '../packages/faifo-design/src/index.ts'
import { TagAdd as htmlTagAdd } from '../packages/faifo-design/src/html.ts'

/** Drop the hydration markers so the assertions read the element tree. */
const render = (view: Parameters<typeof renderToString>[0]) =>
  renderToString(view).replace(/<!--k\[?-->/gu, '')

const styles = readFileSync('packages/faifo-design/src/primitives/status/styles.css', 'utf8')

test('design system: a plus-only TagAdd is a button named by its label', () => {
  const markup = render(<TagAdd label="Add label" controls="labels" expanded={false} />)
  assert.match(markup, /^<button /)
  assert.match(markup, /data-ui="tag-add"/)
  assert.match(markup, /data-icon-only="true"/)
  assert.match(markup, /aria-label="Add label"/)
  assert.match(markup, /title="Add label"/)
  assert.match(markup, /type="button"/)
  assert.match(markup, /aria-expanded="false"/)
  assert.match(markup, /aria-controls="labels"/)
  assert.match(markup, /<svg data-ui="icon" data-size="small"[^>]*aria-hidden="true"/)
  assert.doesNotMatch(markup, /tag-add-label/)
  assert.match(render(<TagAdd label="Add label" expanded />), /aria-expanded="true"/)
})

test('design system: a labelled TagAdd shows its text and follows a link or submits a command', () => {
  const link = render(<TagAdd label="Add tag" showLabel href="/tags/new" />)
  assert.match(link, /^<a /)
  assert.match(link, /href="\/tags\/new"/)
  assert.match(link, /<span data-ui="tag-add-label">Add tag<\/span>/)
  assert.doesNotMatch(link, /aria-label|data-icon-only|title=/)

  const command = render(
    <TagAdd
      label="Add label"
      size="small"
      command={{ name: 'intent', value: 'add-label', form: 'labels' }}
    />,
  )
  assert.match(command, /type="submit"/)
  assert.match(command, /name="intent"/)
  assert.match(command, /value="add-label"/)
  assert.match(command, /form="labels"/)
  assert.match(command, /data-size="small"/)
})

test('design system: a disabled TagAdd is a disabled button, never a live link', () => {
  const markup = render(<TagAdd label="Add tag" showLabel href="/tags/new" disabled />)
  assert.match(markup, /^<button /)
  assert.match(markup, /disabled/)
  assert.doesNotMatch(markup, /href=/)
})

test('design system: the html entry renders the same TagAdd markup', () => {
  assert.equal(String(htmlTagAdd({ label: 'Add label' })), render(<TagAdd label="Add label" />))
})

test('design system: TagAdd styles hover, open, disabled and small from tokens only', () => {
  for (const selector of [
    '[data-ui="tag-add"]:hover:not(:disabled)',
    '[data-ui="tag-add"][aria-expanded="true"]',
    '[data-ui="tag-add"]:disabled',
    '[data-ui="tag-add"][data-size="small"]',
  ])
    assert.ok(styles.includes(selector), `${selector} is styled`)
  const rules = styles.slice(
    styles.indexOf('[data-ui="tag-add"] {'),
    styles.indexOf('[data-ui="avatar-image"]'),
  )
  assert.doesNotMatch(rules, /#[\da-f]{3,6}\b|--faifo-ref-|z-index/iu)
})
