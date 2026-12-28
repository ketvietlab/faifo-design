import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { AppShell, FullScreenPage } from 'faifo-design'
import { FullScreenPage as HtmlFullScreenPage } from 'faifo-design/html'
import { exampleApplications } from '../packages/faifo-design/src/catalogue/application-switcher.ts'

const bare = (html: string) => html.replace(/<!--[^>]*-->/g, '')

test('a full-screen page is the screen: a hidden heading and a body holding the native content', () => {
  const html = bare(renderToString(<FullScreenPage title="Inbox" body={<p data-test="thread">Thread</p>} />))
  assert.match(html, /^<section data-ui="full-screen-page" class="fd-full-screen-page">/)
  assert.match(html, /<h1 data-ui="visually-hidden" class="fd-visually-hidden">Inbox<\/h1>/)
  assert.match(
    html,
    /<div data-ui="full-screen-page-body" class="fd-full-screen-page-body"><p data-test="thread">Thread<\/p><\/div>/,
  )
  assert.doesNotMatch(html, /<iframe/)
  assert.match(
    String(HtmlFullScreenPage({ title: 'Inbox', body: 'Thread' })),
    /data-ui="full-screen-page-body"/,
  )
})

test('the shell lays a full-screen page out under its location bar', () => {
  const html = bare(
    renderToString(
      <AppShell
        applications={exampleApplications}
        location={<span>Inbox</span>}
        sidebar={<nav />}
        main={<FullScreenPage title="Inbox" body={<p>Thread</p>} />}
      />,
    ),
  )
  assert.match(html, /data-mode="viewport"/)
  assert.match(
    html,
    /<main data-ui="app-main" class="fd-app-main"><span>Inbox<\/span><section data-ui="full-screen-page" class="fd-full-screen-page">/,
  )
})

test('a full-screen page takes exactly what the bars leave and keeps the document from scrolling', () => {
  // Compare selectors with their whitespace collapsed, so a formatter's line breaks do not matter.
  const css = readFileSync('packages/faifo-design/src/patterns/full-screen-page/styles.css', 'utf8')
    .replace(/\s+/g, ' ')
    .replace(/\( /g, '(')
    .replace(/ \)/g, ')')
  const rule = (selector: string) => {
    const at = css.indexOf(`${selector} {`)
    assert.notEqual(at, -1, `missing rule ${selector}`)
    return css.slice(at, css.indexOf('}', at))
  }
  // A viewport shell is one viewport high, so the main column's grid row has a definite height
  // whatever the location bar's height: no fixed bar token is subtracted.
  const shell = rule(
    String.raw`.fd-app-shell[data-mode="viewport"]:has(> .fd-app-main > .fd-full-screen-page, > .fd-app-main > * > .fd-full-screen-page)`,
  )
  assert.match(shell, /[{;] block-size: 100dvh;/)
  assert.match(shell, /min-block-size: 0;/)
  assert.doesNotMatch(css, /--faifo-app-topbar-height/)
  const main = rule(String.raw`.fd-app-main:has(> .fd-full-screen-page, > * > .fd-full-screen-page)`)
  for (const declaration of [
    'display: flex;',
    'flex-direction: column;',
    'min-block-size: 0;',
    'overflow: hidden;',
  ]) {
    assert.ok(main.includes(declaration), `main column lacks ${declaration}`)
  }
  const slot = rule(String.raw`.fd-app-main > :has(> .fd-full-screen-page)`)
  assert.match(slot, /flex: 1 1 auto;[^}]*min-block-size: 0;/)
  const page = rule('.fd-full-screen-page')
  for (const declaration of ['display: flex;', 'flex: 1;', 'min-block-size: 0;', 'overflow: hidden;']) {
    assert.ok(page.includes(declaration), `page lacks ${declaration}`)
  }
  assert.match(rule('.fd-full-screen-page-body'), /flex: 1;[^}]*min-block-size: 0;/)
  const all = readFileSync('packages/faifo-design/src/styles.css', 'utf8')
  assert.match(all, /@import "\.\/patterns\/full-screen-page\/styles\.css";/)
})
