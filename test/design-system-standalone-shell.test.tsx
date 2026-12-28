import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { html, renderToString } from '@faifoapp/ketjs-view'
import { AppShell } from 'faifo-design'
import { componentGroups } from 'faifo-design/catalogue'
import { exampleApplications } from '../packages/faifo-design/src/catalogue/application-switcher.ts'

test('AppShell preserves its slot contract with and without an app switcher', () => {
  for (const applications of [undefined, exampleApplications]) {
    for (const topbar of [undefined, 'Global header']) {
      for (const rightRail of [undefined, 'Context rail']) {
        const html = renderToString(
          <AppShell
            applications={applications}
            topbar={topbar}
            sidebar="Primary navigation"
            main="Main content"
            rightRail={rightRail}
          />,
        )
        assert.equal(html.includes('data-has-applications="false"'), applications === undefined)
        assert.equal(html.includes('data-ui="app-switcher"'), applications !== undefined)
        assert.equal(html.includes('data-ui="app-shell-topbar"'), topbar !== undefined)
        assert.equal(html.includes('data-ui="app-right-rail"'), rightRail !== undefined)
        assert.match(
          html,
          /<aside data-ui="app-sidebar" class="fd-app-sidebar">[\s\S]*<main data-ui="app-main" class="fd-app-main">[\s\S]*Main content/,
        )
      }
    }
  }
})

test('a location-only header fills the standalone shell and stays in main when there is an app switcher', () => {
  const slots = { location: 'Workspace header', sidebar: 'Navigation', main: 'Content' }
  assert.match(
    renderToString(<AppShell {...slots} />),
    /<div data-ui="app-shell-topbar" class="fd-app-shell-topbar">[\s\S]*Workspace header[\s\S]*<aside data-ui="app-sidebar" class="fd-app-sidebar">/,
  )
  for (const shell of [
    <AppShell {...slots} applications={exampleApplications} />,
    <AppShell {...slots} topbar="Global header" />,
  ]) {
    assert.match(
      renderToString(shell),
      /<main data-ui="app-main" class="fd-app-main">[\s\S]*Workspace header[\s\S]*Content/,
    )
  }
})

test('sidebarless AppShell renders one SSR app rail and a separate native mobile disclosure', () => {
  const markup = renderToString(
    <AppShell
      applications={exampleApplications}
      sidebar={false}
      topbar="Global header"
      location="Workspace context"
      main="Main content"
      rightRail="Context rail"
      mobileApplications={{
        id: 'demo-app-picker',
        openLabel: 'Choose application',
        closeLabel: 'Close picker',
      }}
    />,
  )
  assert.match(markup, /data-has-sidebar="false"/)
  assert.doesNotMatch(markup, /data-ui="app-sidebar"/)
  assert.equal((markup.match(/data-ui="app-switcher"/g) ?? []).length, 1)
  assert.equal((markup.match(/<main\b/g) ?? []).length, 1)
  assert.match(markup, /data-ui="app-shell-topbar"[^>]*>[\s\S]*?Global header/)
  assert.match(markup, /<main[\s\S]*Workspace context[\s\S]*Main content[\s\S]*Context rail/)
  assert.match(
    markup,
    /<details data-ui="app-navigation" class="fd-app-navigation"[^>]*>[\s\S]*?<summary[^>]*aria-controls="demo-app-picker"/,
  )
  assert.match(markup, /Choose application[\s\S]*id="demo-app-picker"[\s\S]*aria-label="Close picker"/)
  assert.match(
    markup,
    /<\/details>[\s\S]*<nav data-ui="app-switcher"[\s\S]*href="#app-phone" data-ket-reload=""/,
  )
  const standalone = renderToString(<AppShell sidebar={false} location="Header" main="Workspace" />)
  assert.doesNotMatch(standalone, /app-sidebar|app-switcher|app-navigation/)
  assert.match(standalone, /data-ui="app-shell-topbar"[\s\S]*Header[\s\S]*<main data-ui="app-main"/)
})

test('the standalone shell uses its own desktop tracks and reserves no drawer inset for the app switcher', () => {
  const css = readFileSync('packages/faifo-design/src/layouts/shell/styles.css', 'utf8')
  assert.match(
    css,
    /data-has-applications="false"\] \{\s*grid-template-columns: var\(--faifo-sidebar-width\) minmax\(0, 1fr\)/,
  )
  assert.match(css, /data-has-applications="false"\]\s*> \.fd-app-shell-topbar \{\s*grid-column: 1 \/ -1/)
  assert.match(
    css,
    /data-has-topbar="true"\]\s*> \.fd-app-sidebar \{\s*top: var\(--faifo-app-topbar-height\);\s*height: calc\(100dvh - var\(--faifo-app-topbar-height\)\)/,
  )
  assert.match(css, /app-shell:not\(\[data-has-applications="false"\]\)\s*\.fd-navigation-drawer/)
})

test('the catalogue specimen connects its mobile navigation toggle to the standalone drawer', () => {
  const group = componentGroups.find(({ id }) => id === 'application-structure')
  const example = group?.examples.find(({ id }) => id === 'standalone-app-shell')
  assert.ok(example)
  const markup = renderToString(html`${example.render()}`)
  assert.match(markup, /data-has-applications="false"/)
  assert.doesNotMatch(markup, /data-ui="app-switcher"/)
  assert.match(markup, /data-ui="app-shell-topbar"[\s\S]*data-ui="app-location-bar"/)
  const toggle = markup.match(/<button[^>]*data-ui="navigation-toggle"[^>]*>/)?.[0]
  const drawer = markup.match(/<div[^>]*data-ui="navigation-drawer"[^>]*>/)?.[0]
  assert.match(toggle ?? '', /aria-controls="demo-navigation-standalone-app-shell-drawer"/)
  assert.match(drawer ?? '', /id="demo-navigation-standalone-app-shell-drawer"/)
})

test('the mobile navigation drawer includes safe areas and contains overscroll', () => {
  const css = readFileSync('packages/faifo-design/src/layouts/app-navigation/styles.css', 'utf8')
  assert.match(
    css,
    /navigation-drawer \{[^}]*box-sizing: border-box;[^}]*padding: env\(safe-area-inset-top\) env\(safe-area-inset-right\) env\(safe-area-inset-bottom\)\s*env\(safe-area-inset-left\);/,
  )
  assert.match(css, /navigation-groups \{\s*overscroll-behavior: contain;/)
})

test('a standalone mobile header leaves an intrinsic sidebar row before main', () => {
  const css = readFileSync('packages/faifo-design/src/layouts/shell/styles.css', 'utf8')
  assert.match(
    css,
    /data-has-applications="false"\]\[data-has-topbar="true"\]\s*\{\s*grid-template-rows: var\(--faifo-app-topbar-height\) auto minmax\(0, 1fr\)/,
  )
  assert.match(
    css,
    /data-has-applications="false"\]\[data-has-topbar="true"\]\s*> \.fd-app-sidebar \{\s*height: auto/,
  )
  assert.match(
    css,
    /data-has-applications="false"\]\[data-has-topbar="true"\]\s*> \.fd-app-main \{\s*grid-row: 3/,
  )
})
