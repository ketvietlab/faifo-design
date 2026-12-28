import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { ContentCard, Thumbnail } from 'faifo-design'

/** Hydration markers are not part of the structure under test. */
const markup = (view: Parameters<typeof renderToString>[0]) =>
  renderToString(view).replace(/<!--[\s\S]*?-->/g, '')

test('ContentCard keeps a catalogue picture beside all of its content when media is placed at the start', () => {
  const beside = markup(
    <ContentCard
      title="Apple"
      href="/products/apple"
      media={<Thumbnail alt="" />}
      mediaPlacement="start"
      summary="SKU-1"
      body="Available: 3"
      meta="10 ₫"
    />,
  )
  assert.match(beside, /^<article data-ui="content-card" class="fd-content-card"[^>]*data-media="start">/)
  assert.match(
    beside,
    /<div data-ui="card-media" class="fd-card-media"><span data-ui="thumbnail"[\s\S]*?<\/div><div data-ui="card-content" class="fd-card-content"><header data-ui="card-head" class="fd-card-head">[\s\S]*<div data-ui="card-meta" class="fd-card-meta">10 ₫<\/div><\/div><\/article>$/,
  )
  // The default keeps media above the card and adds no wrapper.
  for (const card of [
    markup(<ContentCard title="Banner" media={<img src="/a.jpg" alt="" />} body="Body" />),
    markup(<ContentCard title="Plain" mediaPlacement="start" body="No media, nothing to place" />),
  ]) {
    assert.doesNotMatch(card, /data-media=|data-ui="card-content"/)
  }

  const css = readFileSync('packages/faifo-design/src/layouts/layout/styles.css', 'utf8')
  assert.match(
    css,
    /\.fd-content-card\[data-media="start"\] \{[^}]*grid-template-columns: 6rem minmax\(0, 1fr\);/,
  )
  assert.match(css, /> :is\(img, video, \.fd-thumbnail\) \{[^}]*inline-size: 100%;[^}]*aspect-ratio: 1;/)
  assert.match(
    css,
    /\.fd-card-content > \.fd-card-meta \{[^}]*align-self: stretch;[^}]*margin-top: auto;/,
    'the figure row spans the content and sits at its end',
  )
  assert.match(
    css,
    /\.fd-card-leading:has\(> \.fd-thumbnail\) \{[^}]*width: auto;[^}]*height: auto;[^}]*background: none;/,
    'a Thumbnail in the leading slot keeps its own size',
  )
})

test('a filter section panel is as wide as its values, not the 26rem the forms need', () => {
  const css = readFileSync('packages/faifo-design/src/interactions/search-filter/styles.css', 'utf8')
  assert.match(
    css,
    /\[data-variant="search-filter"\]\[data-section="filter"\]\s*\.fd-menu-panel \{\s*inline-size: max-content;\s*min-inline-size: min\(max\(100%, 12rem\), 100cqi\);\s*\}/,
  )
  // The other sections keep the shared width for their forms.
  assert.match(css, /\.fd-menu-panel \{[^}]*inline-size: min\(26rem, 100cqi\);/)
})

test('a between-aligned Inline spreads across its row', () => {
  // The public Inline is a full-width flex row by its own rule.
  const layout = readFileSync('packages/faifo-design/src/layouts/layout/styles.css', 'utf8')
  assert.match(layout, /\.fd-inline \{\s*display: flex;/)
})
