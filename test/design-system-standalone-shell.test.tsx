import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { html, renderToString } from '@ketvietlab/ketjs-view'
import { AppShell } from '@ketvietlab/design-system'
import { componentGroups } from '@ketvietlab/design-system/catalogue'
import { exampleApplications } from '../packages/design-system/src/catalogue/application-switcher.ts'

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
        assert.match(html, /<aside data-ui="app-sidebar">[\s\S]*<main data-ui="app-main">[\s\S]*Main content/)
      }
    }
  }
})

test('a location-only header fills the standalone shell and stays in main when there is an app switcher', () => {
  const slots = { location: 'Workspace header', sidebar: 'Navigation', main: 'Content' }
  assert.match(
    renderToString(<AppShell {...slots} />),
    /<div data-ui="app-shell-topbar">[\s\S]*Workspace header[\s\S]*<aside data-ui="app-sidebar">/,
  )
  for (const shell of [
    <AppShell {...slots} applications={exampleApplications} />,
    <AppShell {...slots} topbar="Global header" />,
  ]) {
    assert.match(renderToString(shell), /<main data-ui="app-main">[\s\S]*Workspace header[\s\S]*Content/)
  }
})

test('the standalone shell uses its own desktop tracks and reserves no drawer inset for the app switcher', () => {
  const css = readFileSync('packages/design-system/src/layouts/shell/styles.css', 'utf8')
  assert.match(
    css,
    /data-has-applications="false"\] \{\s*grid-template-columns: var\(--kv-sidebar-width\) minmax\(0, 1fr\)/,
  )
  assert.match(
    css,
    /data-has-applications="false"\]\s*> \[data-ui="app-shell-topbar"\] \{\s*grid-column: 1 \/ -1/,
  )
  assert.match(
    css,
    /data-has-topbar="true"\]\s*> :is\(\[data-ui="app-sidebar"\], \[data-ui="app-right-rail"\]\) \{\s*top: var\(--kv-app-topbar-height\);\s*height: calc\(100dvh - var\(--kv-app-topbar-height\)\)/,
  )
  assert.match(css, /app-shell"\]:not\(\[data-has-applications="false"\]\)\s*\[data-ui="navigation-drawer"\]/)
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

test('a standalone mobile header leaves an intrinsic sidebar row before main', () => {
  const css = readFileSync('packages/design-system/src/layouts/shell/styles.css', 'utf8')
  assert.match(
    css,
    /data-has-applications="false"\]\[data-has-topbar="true"\]\s*\{\s*grid-template-rows: var\(--kv-app-topbar-height\) auto minmax\(0, 1fr\)/,
  )
  assert.match(
    css,
    /data-has-applications="false"\]\[data-has-topbar="true"\]\s*> \[data-ui="app-sidebar"\] \{\s*height: auto/,
  )
  assert.match(
    css,
    /data-has-applications="false"\]\[data-has-topbar="true"\]\s*> \[data-ui="app-main"\] \{\s*grid-row: 3/,
  )
})
