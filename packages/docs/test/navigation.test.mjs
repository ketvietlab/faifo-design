import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildOf, destinationOf, isPageRoute, pageKey } from '../site/navigation.ts'

const here = 'https://docs.example/components/button/'
/** @typedef {import('../site/navigation.ts').ClickLike} ClickLike */
/** @typedef {import('../site/navigation.ts').AnchorLike} AnchorLike */

/** @param {Partial<ClickLike>} [overrides] @returns {ClickLike} */
const click = (overrides = {}) => ({
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  defaultPrevented: false,
  ...overrides,
})
/** @param {string} href @param {Record<string, string>} [attributes] @returns {AnchorLike} */
const anchor = (href, attributes = {}) => ({
  href: new URL(href, here).href,
  target: attributes.target ?? '',
  hasAttribute: (name) => name in attributes,
})

test('a plain click on a page of the site is shown without a document load', () => {
  assert.equal(destinationOf(click(), anchor('/components/tabs/'), here)?.pathname, '/components/tabs/')
  assert.equal(destinationOf(click(), anchor('/design/'), here)?.pathname, '/design/')
  // The fragment travels with the page it belongs to.
  assert.equal(destinationOf(click(), anchor('/components/tabs/#api-Tabs'), here)?.hash, '#api-Tabs')
  // The page on screen, without a fragment: back to its top.
  assert.equal(destinationOf(click(), anchor('/components/button/'), here)?.pathname, '/components/button/')
})

test('the browser keeps every click the site cannot answer with a page', () => {
  /** @type {[string, ClickLike, AnchorLike][]} */
  const kept = [
    ['another origin', click(), anchor('https://github.com/ketvietlab/faifo-design/')],
    ['a file', click(), anchor('/search-index.json')],
    ['a path without its closing slash', click(), anchor('/components/tabs')],
    ['a new tab', click(), anchor('/components/tabs/', { target: '_blank' })],
    ['a download', click(), anchor('/components/tabs/', { download: '' })],
    ['a fragment of the page on screen', click(), anchor('/components/button/#api-Button')],
    ['the middle button', click({ button: 1 }), anchor('/components/tabs/')],
    ['a meta click', click({ metaKey: true }), anchor('/components/tabs/')],
    ['a control click', click({ ctrlKey: true }), anchor('/components/tabs/')],
    ['a shift click', click({ shiftKey: true }), anchor('/components/tabs/')],
    ['an alt click', click({ altKey: true }), anchor('/components/tabs/')],
    ['a click something else handled', click({ defaultPrevented: true }), anchor('/components/tabs/')],
  ]
  for (const [name, event, link] of kept) assert.equal(destinationOf(event, link, here), null, name)
  // `_self` is the default target spelled out.
  assert.ok(destinationOf(click(), anchor('/components/tabs/', { target: '_self' }), here))
})

test('a page is identified without its fragment', () => {
  assert.equal(pageKey(new URL('/components/tabs/#api-Tabs', here)), '/components/tabs/')
  assert.equal(pageKey(new URL('/components/tabs/?q=1#x', here)), '/components/tabs/?q=1')
  assert.equal(isPageRoute('/components/tabs/'), true)
  assert.equal(isPageRoute('/assets/app.css'), false)
})

test('a document of another build is recognised by its stylesheets and scripts', () => {
  /** A document reduced to what `buildOf` reads: its stylesheet links and scripts. */
  const page = (/** @type {[string, string][]} */ ...addresses) =>
    /** @type {Document} */ (
      /** @type {unknown} */ ({
        querySelectorAll: () =>
          addresses.map(([attribute, value]) => ({
            getAttribute: (/** @type {string} */ name) => (name === attribute ? value : null),
          })),
      })
    )
  const current = page(
    ['src', '/theme-init.js'],
    ['href', '/assets/app-AAAA.css'],
    ['src', '/assets/app-AAAA.js'],
  )
  const same = page(
    ['src', '/theme-init.js'],
    ['href', '/assets/app-AAAA.css'],
    ['src', '/assets/app-AAAA.js'],
  )
  const restyled = page(
    ['src', '/theme-init.js'],
    ['href', '/assets/app-BBBB.css'],
    ['src', '/assets/app-AAAA.js'],
  )
  const rebuilt = page(
    ['src', '/theme-init.js'],
    ['href', '/assets/app-AAAA.css'],
    ['src', '/assets/app-BBBB.js'],
  )
  assert.equal(buildOf(current), buildOf(same))
  assert.notEqual(buildOf(current), buildOf(restyled))
  assert.notEqual(buildOf(current), buildOf(rebuilt))
})
