import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { AppShell, AppSwitcher } from 'faifo-design'
import { exampleApplications } from '../packages/faifo-design/src/catalogue/application-switcher.ts'
import { iconGlobe, iconPhone } from '../packages/faifo-design/src/icons/index.ts'

test('application switcher is SSR chrome with one active app and native same-tab links', () => {
  const html = renderToString(
    <AppShell
      applications={{ ...exampleApplications, activeId: 'stay' }}
      sidebar="Navigation"
      main="Content"
    />,
  )
  assert.equal((html.match(/data-ui="app-switcher"/g) ?? []).length, 1)
  const appLinks =
    html.match(/<a data-ui="app-switcher-item" class="fd-app-switcher-item"[^>]* href="[^"]+"[^>]*>/g) ?? []
  assert.equal(appLinks.length, 6)
  for (const link of appLinks) assert.doesNotMatch(link, /\s(?:target|rel)=/)
  assert.equal((html.match(/aria-current="page"/g) ?? []).length, 1)
  assert.match(html, /data-app-id="stay" data-active="true" aria-current="page"/)
  assert.ok(html.indexOf('data-ui="app-switcher"') < html.indexOf('data-ui="app-sidebar"'))
  assert.match(html, /data-ui="app-switcher-footer"/)
  assert.match(html, /data-ui="app-switcher-help" class="fd-app-switcher-help" aria-label="Screen help"/)
  assert.ok(html.indexOf('data-ui="app-switcher-help"') < html.indexOf('data-ui="app-switcher-settings"'))
  assert.match(html, /data-placement="right"/)
  assert.match(html, /aria-label="Settings" title="Settings"/)
  assert.match(html, /href="#settings-application"/)
  const stay = appLinks.find((link) => link.includes('data-app-id="stay"')) ?? ''
  assert.match(stay, /aria-label="Stay"/)
  assert.match(stay, /href="#app-stay"/)
  assert.doesNotMatch(stay, /data-ket-reload/)
  assert.match(
    html,
    /data-ui="app-switcher-tooltip" class="fd-app-switcher-tooltip" aria-hidden="true">(?:<!--[^>]*-->)*Stay/,
  )
  // An app that needs different shell chrome loads a new document.
  const phone =
    html.match(
      /<a data-ui="app-switcher-item" class="fd-app-switcher-item" data-app-id="phone"[^>]*>/,
    )?.[0] ?? ''
  assert.match(phone, /aria-label="Phone"/)
  assert.match(phone, /href="#app-phone"/)
  assert.match(phone, /data-ket-reload=""/)
  assert.doesNotMatch(phone, /target=|rel=|aria-disabled/)
  const escaped = renderToString(
    <AppSwitcher
      {...exampleApplications}
      items={[{ id: 'x', label: '<unsafe>', href: '/?x=1&y=2', icon: iconGlobe }]}
    />,
  )
  assert.doesNotMatch(escaped, /<unsafe>/)
  assert.match(escaped, /&lt;unsafe&gt;/)
  assert.match(escaped, /href="\/\?x=1&amp;y=2"/)
})

test('switcher layout keeps a dark desktop rail and reveals it only with the mobile drawer', () => {
  const css = readFileSync('packages/faifo-design/src/layouts/shell/styles.css', 'utf8')
  assert.match(css, /grid-template-columns: var\(--faifo-app-switcher-width\) var\(--faifo-sidebar-width\)/)
  assert.match(css, /background: var\(--faifo-app-switcher-bg\)/)
  assert.match(css, /app-switcher-item[^{}]+:is\(:hover, :focus-visible\)/)
  assert.match(css, /app-shell > \.fd-app-switcher \{\s*display: none/)
  assert.match(css, /navigation-drawer > \.fd-app-switcher/)
})

test('hosts can hide help/settings and expose coming-soon apps without a navigation destination', () => {
  const html = renderToString(
    <AppSwitcher
      {...exampleApplications}
      helpLabel={undefined}
      settings={undefined}
      items={[{ id: 'phone', label: 'Phone', icon: iconPhone, unavailableLabel: 'Sắp ra mắt' }]}
    />,
  )
  assert.doesNotMatch(html, /app-switcher-help|app-switcher-settings|href=|target=/)
  assert.match(html, /role="link" aria-disabled="true" tabindex="0"/)
  assert.match(html, /aria-label="Phone · Sắp ra mắt"/)
})
