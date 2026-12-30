import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { designSystemHookRestyles, HOOKS } from '../packages/faifo-design/src/contract/index.ts'
import { ModalSheet } from '../packages/faifo-design/src/patterns/modal-sheet/index.tsx'
import { RecordPage } from '../packages/faifo-design/src/patterns/record-page/index.tsx'
import {
  ActionGroup,
  BackAction,
  Button,
  LockReason,
} from '../packages/faifo-design/src/primitives/actions/index.tsx'
import { ActivityTimeline } from '../packages/faifo-design/src/record/activity/index.tsx'

const source = (path: string) =>
  readFileSync(new URL(`../packages/faifo-design/src/${path}`, import.meta.url), 'utf8')
const styled = (path: string) => new Set(designSystemHookRestyles(source(path), HOOKS).map((r) => r.hook))

test('a record page without a way back keeps its markup', async () => {
  const html = await renderToString(RecordPage({ title: 'Order', body: 'x' }))
  assert.doesNotMatch(html, /data-back|record-page-back/)
})

test('a record page draws its way back ahead of the title', async () => {
  const html = await renderToString(
    RecordPage({ title: 'Order', body: 'x', back: <BackAction label="Back" href="/orders" reload /> }),
  )
  assert.match(html, /data-back="true"/)
  assert.match(
    html,
    /data-ui="record-page-back"[\s\S]*<a data-ui="back-action" class="fd-back-action" href="\/orders" title="Back" data-ket-reload[\s\S]*data-ui="record-page-title-row"/,
  )
  const button = await renderToString(<BackAction label="Back" />)
  assert.match(button, /<button data-ui="back-action" class="fd-back-action" type="button" title="Back"/)
  assert.doesNotMatch(button, /href/)
})

test('a header group adds its overflow and primary slots only when given', async () => {
  const actions = [<Button label="Print" />]
  assert.doesNotMatch(await renderToString(<ActionGroup actions={actions} />), /action-group-/)
  const html = await renderToString(
    <ActionGroup
      actions={actions}
      overflow={<span>menu</span>}
      overflowViewport="phone"
      primary={<Button label="Ship" variant="primary" />}
    />,
  )
  assert.match(html, /action-group-overflow" data-viewport="phone"[\s\S]*action-group-primary/)
  const lock = await renderToString(<LockReason id="why" message="Pay first." />)
  assert.match(lock, /<p data-ui="lock-reason" class="fd-lock-reason" id="why">[\s\S]*Pay first\./)
})

test('the header, lock and activity hooks are owned and styled by the design system', () => {
  for (const hook of ['back-action', 'lock-reason', 'action-group-primary', 'action-group-overflow'])
    assert.ok(HOOKS.includes(hook as never), hook)
  const actions = styled('primitives/actions/styles.css')
  for (const hook of ['back-action', 'lock-reason', 'action-group-primary', 'action-group-overflow'])
    assert.ok(actions.has(hook), `${hook} has no style`)
  // On a phone the primary command takes the row and the menu leaves it for the header's corner.
  const header = source('patterns/page-shell/styles.css')
  assert.match(header, /\.fd-action-group-primary\s+> \.fd-action\b/)
  assert.match(header, /\.fd-action-group-overflow \{\s*display: inline-flex;\s*position: absolute;/)
  const record = styled('patterns/record-page/styles.css')
  assert.ok(record.has('record-page-back'))
  assert.match(source('patterns/record-page/styles.css'), /\[data-back\]\s+\.fd-record-page-heading/)
  const activity = styled('record/activity/styles.css')
  for (const hook of HOOKS.filter((name) => name.startsWith('activity-') && name !== 'activity-timeline'))
    assert.ok(hook === 'activity-marker' || activity.has(hook), `${hook} has no style`)
  // A planned activity stacks its parts; the two-column grid belongs to the timeline entry.
  assert.match(
    source('record/activity/styles.css'),
    /\.fd-activity-record\)\s*\.fd-activity-item \{\s*display: block;/,
  )
})

test('a timeline draws cards only when asked', async () => {
  const items = [{ id: 'a', actor: 'A', action: 'Created', datetime: '2026-09-08', timeLabel: '8 Sep' }]
  assert.doesNotMatch(
    await renderToString(<ActivityTimeline label="History" items={items} />),
    /data-surface/,
  )
  assert.match(
    await renderToString(<ActivityTimeline label="History" items={items} surface="card" />),
    /data-ui="activity-timeline" class="fd-activity-timeline" data-surface="card"/,
  )
  assert.match(
    source('record/activity/styles.css'),
    /\.fd-activity-timeline\[data-surface="card"\] \.fd-activity-item \{[^}]*border-inline-start: 3px solid/,
  )
})

test('the narrow dialog widths apply from 768px and only to their own size', async () => {
  const html = await renderToString(
    <ModalSheet id="m" title="T" body="b" closeLabel="Close" mode="client" size="narrow" />,
  )
  assert.match(html, /data-size="narrow"/)
  const css = source('patterns/modal-sheet/styles.css')
  for (const [size, width] of [
    ['narrow', '25rem'],
    ['compact', '27.5rem'],
  ])
    assert.match(
      css,
      new RegExp(
        `@media \\(min-width: 48rem\\)[\\s\\S]*data-size="${size}"\\] \\{\\s*width: min\\(${width}, 100%\\)`,
      ),
    )
})

test('planned-activity styles reach a block inside the design scope or carrying it, and no other', () => {
  const css = source('record/activity/styles.css')
  const scopes = [...css.matchAll(/:where\(([^()]*\.fd-activity-record[^()]*)\)/g)].map(
    ([, list = '']) => list,
  )
  assert.ok(scopes.length > 30)
  const { document } = new JSDOM(`
    <main data-faifo-design><section id="inside" class="fd-activity-record" data-ui="activity-record"></section></main>
    <section id="itself" class="fd-activity-record" data-faifo-design data-ui="activity-record"></section>
    <section id="outside" class="fd-activity-record" data-ui="activity-record"></section>`).window
  const matched = (id: string, list: string) => document.getElementById(id)?.matches(list)
  for (const list of scopes) {
    assert.equal(matched('inside', list), true, list)
    assert.equal(matched('itself', list), true, list)
    assert.equal(matched('outside', list), false, list)
  }
})
