import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { Dock, DockRegion } from 'faifo-design'

const render = (view: Parameters<typeof renderToString>[0]) =>
  renderToString(view).replace(/<!--.*?-->/gs, '')
const sheet = readFileSync('packages/faifo-design/src/patterns/dock/styles.css', 'utf8')
const tokens = readFileSync('packages/faifo-design/src/foundations/tokens.css', 'utf8')

const dockView = (overrides: Partial<Parameters<typeof Dock>[0]> = {}) => (
  <Dock
    id="call-dock"
    eyebrow="On a call"
    title="Alex Morgan"
    status={<span data-test="timer">04:12</span>}
    toggle={{ collapseLabel: 'Collapse call', expandLabel: 'Expand call' }}
    body={<p data-test="notes">Notes</p>}
    actions={<button type="button">End call</button>}
    {...overrides}
  />
)
const dock = (overrides: Partial<Parameters<typeof Dock>[0]> = {}) => render(dockView(overrides))
// The rule block of a selector, so a property is checked where it applies.
const rule = (selector: string) => {
  const start = sheet.indexOf(`${selector} {`)
  assert.ok(start >= 0, `no rule for ${selector}`)
  return sheet.slice(start, sheet.indexOf('}', start))
}

test('dock is a labelled, non-modal region that announces its state but not its timer', () => {
  const html = dock()
  assert.match(
    html,
    /<section data-ui="dock" class="fd-dock" id="call-dock" aria-labelledby="call-dock-title" data-tone="default" data-collapsed="false">/,
  )
  assert.doesNotMatch(html, /role="dialog"|aria-modal|tabindex/)
  assert.match(
    html,
    /<div data-ui="dock-heading" class="fd-dock-heading" aria-live="polite"><p data-ui="dock-eyebrow" class="fd-dock-eyebrow">On a call<\/p><h2 data-ui="dock-title" class="fd-dock-title" id="call-dock-title">Alex Morgan<\/h2><\/div>/,
  )
  // The timer ticks every second: it sits outside the live heading.
  const heading = html.slice(html.indexOf('data-ui="dock-heading"'), html.indexOf('data-ui="dock-tools"'))
  assert.doesNotMatch(heading, /data-test="timer"/)
  assert.match(html, /data-ui="dock-status" class="fd-dock-status"><span data-test="timer">/)
  assert.match(
    html,
    /<div data-ui="dock-body" class="fd-dock-body" id="call-dock-body"><p data-test="notes">/,
  )
  assert.match(
    html,
    /<footer data-ui="dock-foot" class="fd-dock-foot"><div data-ui="dock-actions" class="fd-dock-actions"><button type="button">End call/,
  )
})

test('dock toggle names the body it hides, and collapsed keeps the actions', () => {
  assert.match(
    dock(),
    /<button id="call-dock-toggle"[^>]*aria-label="Collapse call"[^>]*aria-expanded="true" aria-controls="call-dock-body"/,
  )
  const collapsed = dock({ collapsed: true })
  assert.match(collapsed, /data-collapsed="true"/)
  assert.match(
    collapsed,
    /<button id="call-dock-toggle"[^>]*aria-label="Expand call"[^>]*aria-expanded="false" aria-controls="call-dock-body"/,
  )
  assert.match(
    collapsed,
    /<div data-ui="dock-body" class="fd-dock-body" id="call-dock-body" hidden(="[^"]*")?>/,
  )
  // A collapsed call can still be ended.
  assert.match(collapsed, /data-ui="dock-actions" class="fd-dock-actions"><button type="button">End call/)
  // Without a body there is nothing to collapse: no toggle, never collapsed.
  const bare = dock({ body: undefined, collapsed: true })
  assert.match(bare, /data-collapsed="false"/)
  assert.doesNotMatch(bare, /call-dock-toggle|dock-body|dock-tools/)
})

test('dock region holds several channels, newest at the end edge, and hides while empty', () => {
  const html = render(<DockRegion docks={[dockView({ id: 'chat-dock', title: 'Chat' }), dockView()]} />)
  assert.match(
    html,
    /^<div data-ui="dock-region" class="fd-dock-region" data-placement="fixed"><section data-ui="dock" class="fd-dock" id="chat-dock"/,
  )
  assert.ok(html.indexOf('id="chat-dock"') < html.indexOf('id="call-dock"'))
  assert.equal(
    render(<DockRegion />),
    '<div data-ui="dock-region" class="fd-dock-region" data-placement="fixed"></div>',
  )
  assert.match(sheet, /\.fd-dock-region:not\(:has\(> \.fd-dock\)\) \{\s*display: none;/)
  assert.match(rule(':where([data-faifo-design]) .fd-dock-region'), /justify-content: flex-end;/)
})

test('dock region stacks over dialogs, keeps page and dialog room and sends toasts to the top', () => {
  const z = (name: string) => Number(tokens.match(new RegExp(`--faifo-layer-${name}: (\\d+);`, 'u'))?.[1])
  // A call runs across dialogs: the dock sits over them and under toasts.
  assert.ok(z('popover') < z('dialog') && z('dialog') < z('dock') && z('dock') < z('toast'))
  assert.match(tokens, /--faifo-z-dock: var\(--faifo-layer-dock\);/)
  const fixed = rule(':where([data-faifo-design]) .fd-dock-region[data-placement="fixed"]')
  assert.match(fixed, /position: fixed;/)
  assert.match(fixed, /z-index: var\(--faifo-layer-dock\);/)
  assert.match(fixed, /pointer-events: none;/)
  // The panel itself never positions itself: an embedded region and a lone dock stay in the flow.
  assert.doesNotMatch(rule(':where([data-faifo-design]) .fd-dock'), /position:/)
  // The scope states that it holds a fixed dock; the page's regions read it with a style query. No
  // ancestor `:has()` sits before a descendant selector, so a change in the page restyles the scope only.
  assert.match(
    sheet,
    /:where\(\[data-faifo-design\]\):has\(\.fd-dock-region\[data-placement="fixed"\] > \.fd-dock\) \{\s*--faifo-dock-presence: fixed;\s*\}/,
  )
  assert.doesNotMatch(sheet, /:has\([^{]*\)\s+\.fd-(app-main|modal-layer|modal-sheet|toast-region)(?![\w-])/)
  const docked = sheet.slice(sheet.indexOf('@container style(--faifo-dock-presence: fixed)'))
  assert.match(docked, /\.fd-app-main \{\s*padding-block-end: var\(--faifo-dock-reserve\);/)
  assert.match(
    docked,
    /\.fd-toast-region \{\s*top: calc\(var\(--faifo-app-topbar-height\) \+ var\(--faifo-space-3\)\);\s*bottom: auto;/,
  )
  // A dialog keeps the collapsed dock's room free, so its actions stay clear of the call.
  assert.match(
    docked,
    /\.fd-modal-layer:not\(\[data-mode="embedded"\]\) \{\s*padding-block-end: var\(--faifo-dock-reserve\);/,
  )
  // On a phone the docks span the bottom edge, one above the other.
  const phone = sheet.slice(sheet.indexOf('@media (max-width: 47.9375rem)'))
  assert.match(
    phone,
    /\.fd-dock-region\[data-placement="fixed"\] \{\s*inset-inline: 0;\s*bottom: 0;[^}]*flex-direction: column;/,
  )
})
