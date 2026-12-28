import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  designSystemHookRestyles,
  formatHookBaselineGrowth,
  formatHookRatchet,
  type HookBaseline,
  hookBaselineGrowth,
  HOOKS,
  hookRestyleRatchet,
} from '../packages/faifo-design/src/contract/index.ts'

// The ratchet is the contract a consumer runs over its own stylesheets with its own
// baseline. These tests hold the rule itself; no application stylesheet lives here.

const hooks = (css: string, known: readonly string[] = HOOKS) =>
  designSystemHookRestyles(css, known).map((restyle) => `${restyle.hook}:${restyle.line}`)

test('hook restyles: a declaration on a design-system subject, any property', () => {
  assert.deepEqual(hooks('.panel [data-ui="surface"] {\n  color: red;\n}'), ['surface:1'])
  assert.deepEqual(hooks("[data-ui='badge' i] { display: none }"), ['badge:1'])
  assert.deepEqual(hooks('[data-ui=tag] { gap: 0 }'), ['tag:1'])
  assert.deepEqual(hooks('.x :is([data-ui="badge"], [data-ui="tag"]) { opacity: 0.5 }'), ['badge:1', 'tag:1'])
  assert.deepEqual(
    hooks('@media (width < 40rem) {\n  .x {\n    & > [data-ui="icon"] { color: red }\n  }\n}'),
    ['icon:3'],
  )
})

test('hook restyles: every attribute form that selects a hook counts', () => {
  // Case-insensitive values, and any operator whose match includes a hook.
  assert.deepEqual(hooks('[data-ui="BADGE" i] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[DATA-UI="badge"] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="BADGE"] { color: red }'), [])
  assert.deepEqual(hooks('[data-ui^="bad"] { color: red }', ['badge', 'tag']), ['badge:1'])
  assert.deepEqual(hooks('[data-ui$="dge"] { color: red }', ['badge', 'tag']), ['badge:1'])
  assert.deepEqual(hooks('[data-ui*="a"] { color: red }', ['badge', 'tag', 'icon']), ['badge:1', 'tag:1'])
  assert.deepEqual(hooks('[data-ui|="section"] { color: red }', ['section', 'section-body', 'sections']), [
    'section:1',
    'section-body:1',
  ])
  assert.deepEqual(hooks('[data-ui~="badge"] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui^=""] { color: red }'), [])
  // A bare attribute selects every element the design system renders.
  assert.deepEqual(hooks('[data-ui] { color: red }', ['badge', 'tag']), ['badge:1', 'tag:1'])
  // :is() and :where() count through each argument's own subject.
  assert.deepEqual(hooks(':where([data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks(':is([data-ui="badge"] .mine) { color: red }'), [])
  assert.deepEqual(hooks(':is(.mine, .x > [data-ui="tag"]) { color: red }'), ['tag:1'])
  assert.deepEqual(hooks(':is(:not([data-ui="badge"])) { color: red }'), [])
  // The element itself must match the `of` list of :nth-child() and :nth-last-child().
  assert.deepEqual(hooks(':nth-child(1 of [data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('.x > :nth-last-child(2n of .y, [data-ui="tag"]) { color: red }'), ['tag:1'])
  assert.deepEqual(hooks('[data-ui="section-body"] :nth-child(1 of .mine) { color: red }'), [])
  // Rules inside @starting-style style the element too.
  assert.deepEqual(hooks('@starting-style {\n  [data-ui="badge"] { opacity: 0 }\n}'), ['badge:2'])
  assert.deepEqual(hooks('.x [data-ui="badge"] {\n  @starting-style { opacity: 0 }\n}'), ['badge:1'])
})

test('hook restyles: the conditions of one compound all hold at once', () => {
  // A bare [data-ui] narrowed to an application hook selects only that hook.
  assert.deepEqual(hooks('[data-ui][data-ui="app-widget"] { color: red }', ['badge', 'tag']), [])
  assert.deepEqual(hooks('[data-ui][data-ui="badge"] { color: red }', ['badge', 'tag']), ['badge:1'])
  assert.deepEqual(hooks('[data-ui^="ba"][data-ui$="dge"] { color: red }', ['badge', 'bar', 'edge']), [
    'badge:1',
  ])
  assert.deepEqual(hooks('[data-ui="badge"]:is([data-ui="tag"]) { color: red }', ['badge', 'tag']), [])
  // An :is() alternative without a hook does not narrow the compound it sits in.
  assert.deepEqual(hooks('[data-ui="badge"]:is(.a, [data-ui="tag"]) { color: red }', ['badge', 'tag']), [
    'badge:1',
  ])
  assert.deepEqual(hooks('[data-ui="badge"]:where(.a) { color: red }', ['badge', 'tag']), ['badge:1'])
})

test('hook restyles: @scope roots count through :scope, & and bare declarations', () => {
  assert.deepEqual(hooks('@scope ([data-ui="badge"]) {\n  :scope { color: red }\n}'), ['badge:2'])
  assert.deepEqual(hooks('@scope ([data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('@scope ([data-ui="badge"]) { & > * { color: red } }'), ['badge:1'])
  assert.deepEqual(hooks('.x {\n  @scope ([data-ui="tag"]) { :scope { color: red } }\n}'), ['tag:2'])
  assert.deepEqual(hooks('@scope (.card) { [data-ui="badge"] { color: red } }'), ['badge:1'])
  // Descendants of the root, the limit, and a nested rule's own subject are other elements.
  assert.deepEqual(hooks('@scope ([data-ui="badge"]) { .mine { color: red } }'), [])
  assert.deepEqual(hooks('@scope ([data-ui="badge"]) { :scope .mine { color: red } }'), [])
  assert.deepEqual(hooks('@scope ([data-ui="badge"]) { .a { :scope > & { color: red } } }'), [])
  assert.deepEqual(hooks('@scope (.card) to ([data-ui="badge"]) { :scope { color: red } }'), [])
})

test('hook restyles: the @scope root is read from the prelude, never from a comment or the limit', () => {
  assert.deepEqual(hooks('@scope /* ( */ ([data-ui="badge"]) { :scope { color: red } }'), ['badge:1'])
  assert.deepEqual(hooks('@scope/* x */([data-ui="badge"]) to (.y) { color: red }'), ['badge:1'])
  // Without a root, a hook named only in `to (...)` is the limit, not what is styled.
  assert.deepEqual(hooks('@scope to ([data-ui="badge"]) { :scope { color: red } }'), [])
  assert.deepEqual(hooks('@scope to ([data-ui="badge"]) { color: red }'), [])
})

test('hook restyles: :not() removes only the hooks it rules out for certain', () => {
  assert.deepEqual(hooks('[data-ui^="ba"]:not([data-ui="badge"]) { color: red }', ['badge', 'bar']), [
    'bar:1',
  ])
  assert.deepEqual(hooks('[data-ui="badge"]:not([data-ui]) { color: red }'), [])
  assert.deepEqual(hooks('[data-ui="badge"]:not(.a, [data-ui="badge"]) { color: red }'), [])
  assert.deepEqual(hooks('[data-ui="badge"]:not(*[data-ui="BADGE" i]) { color: red }'), [])
  assert.deepEqual(hooks('[data-ui="badge"]:not([data-ui="b\\61 dge"]) { color: red }'), [])
  // A class, an ancestor or another hook in :not() may leave the hook selected.
  assert.deepEqual(hooks('[data-ui="badge"]:not(.disabled) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="badge"]:not([data-ui="badge"].on) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="badge"]:not(.x [data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="badge"]:not([data-ui] [data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="badge"]:not([data-ui="tag"]) { color: red }'), ['badge:1'])
})

test('hook restyles: brackets, commas and combinators inside strings or escapes are not syntax', () => {
  assert.deepEqual(hooks(':is([aria-label=")"], [data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks(':is([aria-label="("], [data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks(':is(.a\\)\\(, [data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks(':nth-child(1 of [title=" of "], [data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[title="x > y"] [data-ui="badge"] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[aria-label="/* x */"] [data-ui="badge"] { color: red }'), ['badge:1'])
  // The same structure with plain text behaves the same, and a hook spelled inside a string is text.
  assert.deepEqual(hooks(':is([aria-label="Close"], [data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks(':is([aria-label=",)"], .x) { color: red }'), [])
  assert.deepEqual(hooks(':is([aria-label="a, [data-ui=badge]"]) { color: red }'), [])
  assert.deepEqual(hooks('[data-ui="badge"] [title="a + b"] { color: red }'), [])
  assert.deepEqual(hooks('[data-ui="badge"]:not([title=")"], [data-ui="badge"]) { color: red }'), [])
})

test('hook restyles: characters beyond the Basic Multilingual Plane keep offsets and lines', () => {
  // An emoji is two UTF-16 code units; masking it as one would shift every later offset.
  assert.deepEqual(hooks('/* theme */ [data-ui="badge"] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('/* 🎨 */ [data-ui="badge"] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('/* 🎨🎨🎨 */\n\n[data-ui="badge"] { color: red }'), ['badge:3'])
  // A rule's line is where its prelude starts, the same with or without the emoji.
  assert.deepEqual(hooks('/* a\nb */ .x,\n[data-ui="badge"] { color: red }'), ['badge:2'])
  assert.deepEqual(hooks('/* 🎨\n🎨 */ .x,\n[data-ui="badge"] { color: red }'), ['badge:2'])
  assert.deepEqual(hooks('[title="🎨"] [data-ui="badge"] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks(':is([aria-label="🎨)"], [data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('.a\\🎨 [data-ui="badge"] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="badge"]::before { content: "🎨"; color: red }'), ['badge:1'])
  // The selector and line a report names are the ones written after the emoji.
  const [restyle] = designSystemHookRestyles('/* 🎨 */\n.x [data-ui="badge"] { color: red }', HOOKS)
  assert.deepEqual([restyle?.selector, restyle?.line], ['.x [data-ui="badge"]', 2])
  // An emoji inside a string is text: a hook spelled there is not a hook.
  assert.deepEqual(hooks('[title="🎨 [data-ui=badge]"] { color: red }'), [])
})

test('hook restyles: a comment between simple selectors is not a descendant combinator', () => {
  // Without whitespace a comment only separates tokens: the badge stays the subject.
  assert.deepEqual(hooks('[data-ui="badge"]/**/.t1 { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="badge"]/* 🎨 */.t1 { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="badge"]/* a *//* b */:hover { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="badge"].a/**/.t1 { color: red }'), ['badge:1'])
  // A comment after `.` or `:` drops out of the token stream too, so these are `.t1` and `:hover`.
  assert.deepEqual(hooks('[data-ui="badge"]./**/t1 { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('.t1 [data-ui="badge"]:/**/hover { color: red }'), ['badge:1'])
  // Whitespace on either side of the comment is a combinator, and the subject is `.t1`.
  assert.deepEqual(hooks('[data-ui="badge"] /**/.t1 { color: red }'), [])
  assert.deepEqual(hooks('[data-ui="badge"]/**/ .t1 { color: red }'), [])
  assert.deepEqual(hooks('[data-ui="badge"]\n/* 🎨 */\n.t1 { color: red }'), [])
  // A comment opening the rule, inside a function or before `of` is not syntax either.
  assert.deepEqual(hooks('/* 🎨 */[data-ui="badge"]/**/.t1 { color: red }'), ['badge:1'])
  assert.deepEqual(hooks(':is(/**/[data-ui="badge"]/**/.t1/**/) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks(':is([data-ui="badge"] /**/.t1) { color: red }'), [])
  assert.deepEqual(hooks(':nth-child(2n/**/of/**/[data-ui="badge"]) { color: red }'), ['badge:1'])
  // `/**/` inside an attribute string is text and joins nothing.
  assert.deepEqual(hooks('[title="a/**/b"][data-ui="badge"] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="badge/**/"] { color: red }'), [])
  // The selector a report names drops the comment; the line is still the prelude's.
  const [restyle] = designSystemHookRestyles(
    '/* 🎨\n🎨 */\n[data-ui="badge"]/* 🎨 */.t1 { color: red }',
    HOOKS,
  )
  assert.deepEqual([restyle?.selector, restyle?.line], ['[data-ui="badge"].t1', 3])
})

test('hook ratchet: a comment joining a hook and a class in an application stylesheet fails', () => {
  const file = 'app/screens.css'
  const source = '.login {\n  color: red;\n}\n'
  const baseline: HookBaseline = {}
  assert.ok(!baseline[file]?.includes('badge'), `${file} must not list badge for this check to mean anything`)
  const line = source.split('\n').length + (source.endsWith('\n') ? 0 : 1)
  const ratchet = (rule: string) =>
    hookRestyleRatchet([{ file, source: `${source}${source.endsWith('\n') ? '' : '\n'}${rule}\n` }], HOOKS, {
      [file]: baseline[file] ?? [],
    }).added.map(({ hook, line: at }) => `${hook}:${at}`)
  assert.deepEqual(ratchet('[data-ui="badge"]/* 🎨 */.t1 { color: red }'), [`badge:${line}`])
  assert.deepEqual(ratchet('[data-ui="badge"] /* 🎨 */.t1 { color: red }'), [])
})

test('hook ratchet: a new pair after an emoji comment in an application stylesheet fails', () => {
  const file = 'app/screens.css'
  const source = '.login {\n  color: red;\n}\n'
  const baseline: HookBaseline = {}
  assert.ok(!baseline[file]?.includes('badge'), `${file} must not list badge for this check to mean anything`)
  const line = source.split('\n').length + (source.endsWith('\n') ? 0 : 1)
  for (const comment of ['/* theme */', '/* 🎨 */']) {
    const sheet = {
      file,
      source: `${source}${source.endsWith('\n') ? '' : '\n'}${comment} [data-ui="badge"] { color: red }\n`,
    }
    const report = hookRestyleRatchet([sheet], HOOKS, { [file]: baseline[file] ?? [] })
    assert.deepEqual(
      report.added.map(({ hook, line: at }) => `${hook}:${at}`),
      [`badge:${line}`],
      comment,
    )
  }
})

test('hook restyles: at-rule and pseudo-class names compare case-insensitively', () => {
  assert.deepEqual(hooks('@MEDIA all { [data-ui="badge"] { color: red } }'), ['badge:1'])
  assert.deepEqual(hooks('@Supports (display: grid) { [data-ui="badge"] { color: red } }'), ['badge:1'])
  assert.deepEqual(hooks('@SCOPE ([data-ui="badge"]) { :SCOPE { color: red } }'), ['badge:1'])
  assert.deepEqual(hooks(':IS([data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="badge"]:NOT([data-ui]) { color: red }'), [])
  // A block that holds no style rules stays skipped whatever its case.
  assert.deepEqual(hooks('@FONT-FACE { [data-ui="badge"] { color: red } }'), [])
})

test('hook restyles: CSS escapes are decoded before comparing hooks', () => {
  assert.deepEqual(hooks('[data-ui="b\\61 dge"] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="b\\000061dge"] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui=b\\61 dge] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-\\75 i="badge"] { color: red }'), ['badge:1'])
  // An escape that decodes to another value, or a quote kept inside the value, does not match.
  assert.deepEqual(hooks('[data-ui="b\\62 dge"] { color: red }'), [])
  assert.deepEqual(hooks('[data-ui="badge\\"]"] { color: red }'), [])
  assert.deepEqual(hooks('[data-\\75 x="badge"] { color: red }'), [])
})

test('hook restyles: a namespace prefix selects the HTML attribute only when it allows no namespace', () => {
  assert.deepEqual(hooks('[|data-ui="badge"] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[*|data-ui="badge"] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[*|data-ui|="badge"] { color: red }', ['badge', 'card']), ['badge:1'])
  assert.deepEqual(hooks('[|data-ui] { color: red }', ['badge', 'card']), ['badge:1', 'card:1'])
  assert.deepEqual(hooks('[data-ui="badge"]:not([*|data-ui="badge"]) { color: red }'), [])
  // A named namespace never holds an HTML attribute, so these select no hook.
  assert.deepEqual(
    hooks('@namespace svg url(http://www.w3.org/2000/svg); [svg|data-ui="badge"] { color: red }'),
    [],
  )
  assert.deepEqual(hooks('[data-ui="badge"]:not([svg|data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui|="badge"] { color: red }', ['badge', 'card']), ['badge:1'])
})

test('hook restyles: escaped pseudo-class, keyword and at-rule names read as written out', () => {
  assert.deepEqual(hooks(':\\69 s([data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks(':\\69s([data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks(':\\77 here([data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('.list > :\\69 s([data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks(':nth-child(2n of [data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks(':\\6e th-child(2n \\6f f [data-ui="badge"]) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="badge"]:\\6e ot([data-ui]) { color: red }'), [])
  assert.deepEqual(hooks('.row:\\68 as([data-ui="badge"]) { color: red }'), [])
  assert.deepEqual(hooks('@\\6d edia all { [data-ui="badge"] { color: red } }'), ['badge:1'])
  assert.deepEqual(hooks('@\\73 cope ([data-ui="badge"]) { :\\73 cope { color: red } }'), ['badge:1'])
  // An `&` in a string or an escape is not the nesting selector, so the rule
  // still styles the parent's descendants.
  assert.deepEqual(hooks('[data-ui="badge"] { *:not([title="&"]) { color: red } }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="badge"] { *:not(.x\\&) { color: red } }'), ['badge:1'])
  // An escape that decodes to another name stays that other pseudo-class.
  assert.deepEqual(hooks(':\\69 x([data-ui="badge"]) { color: red }'), [])
  assert.deepEqual(hooks(':\\68 over([data-ui="badge"]) { color: red }'), [])
  assert.deepEqual(hooks('@\\66 ont-face { [data-ui="badge"] { color: red } }'), [])
})

test('hook restyles: a sibling combinator reaches another element', () => {
  assert.deepEqual(hooks('[data-ui="badge"] + :not([data-ui]) { color: red }'), [])
  assert.deepEqual(hooks('[data-ui="badge"] ~ * { color: red }'), [])
  assert.deepEqual(hooks('.x [data-ui="badge"] + .mine { color: red }'), [])
  // A sibling that is a hook is itself the subject; universal siblings share the hook's parent.
  assert.deepEqual(hooks('[data-ui="badge"] + [data-ui="tag"] { color: red }'), ['tag:1'])
  assert.deepEqual(hooks('[data-ui="badge"] > * + * { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[data-ui="badge"] > :first-child ~ * { color: red }'), ['badge:1'])
})

test('hook restyles: the application’s own elements and tokens are not counted', () => {
  // The subject is the app's element, merely placed inside or beside a component.
  assert.deepEqual(hooks('[data-ui="section-body"] .product-list { padding: 4px }'), [])
  assert.deepEqual(hooks('.row:has([data-ui="badge"]) { gap: 4px }'), [])
  assert.deepEqual(hooks('.divider:not([data-ui="badge"]) { margin: 0 }'), [])
  // A hook the design system does not render belongs to the application.
  assert.deepEqual(hooks('[data-ui="mail-indicator-icon"] { color: red }'), [])
  // Setting a token the component reads is theming, and an empty rule declares nothing.
  assert.deepEqual(hooks('[data-ui="surface"] { --admin-gap: 4px }'), [])
  assert.deepEqual(hooks('[data-ui="surface"] { }'), [])
  // Comments and strings never count as selectors.
  assert.deepEqual(
    hooks('/* [data-ui="surface"] { color: red } */ .x::before { content: "[data-ui=\\"tag\\"]" }'),
    [],
  )
})

test('hook ratchet: a new pair and a stale entry both fail, naming file, selector and fix', () => {
  const sheets = [
    {
      file: 'a.css',
      source: '[data-ui="surface"] { color: red }\n.x [data-ui="badge"] { color: red }',
    },
    { file: 'b.css', source: '.mine { color: red }' },
  ]
  const baseline: HookBaseline = { 'a.css': ['surface'], 'b.css': ['tag'] }
  const report = hookRestyleRatchet(sheets, HOOKS, baseline)
  assert.deepEqual(report.current, { 'a.css': ['badge', 'surface'] })
  assert.deepEqual(report.added, [
    { file: 'a.css', hook: 'badge', line: 2, selector: '.x [data-ui="badge"]' },
  ])
  assert.deepEqual(report.stale, [{ file: 'b.css', hook: 'tag' }])
  const message = formatHookRatchet(report, 'baseline.json')
  assert.match(message, /a\.css:2 {2}badge {2}\.x \[data-ui="badge"\]/)
  assert.match(message, /Change the component in packages\/faifo-design/)
  assert.match(message, /baseline\.json lists restyles that are gone/)
  assert.match(message, /b\.css {2}tag/)
  const held = hookRestyleRatchet(sheets, HOOKS, { 'a.css': ['badge', 'surface'] })
  assert.equal(formatHookRatchet(held, 'baseline.json'), '')
})

test('hook baseline: an entry the target branch does not list fails, naming it', () => {
  const base: HookBaseline = { 'a.css': ['surface'] }
  assert.deepEqual(hookBaselineGrowth({ 'a.css': ['surface'] }, base), [])
  assert.deepEqual(hookBaselineGrowth({}, base), [])
  const grown = hookBaselineGrowth({ 'a.css': ['badge', 'surface'], 'b.css': ['tag'] }, base)
  assert.deepEqual(grown, [
    { file: 'a.css', hook: 'badge' },
    { file: 'b.css', hook: 'tag' },
  ])
  const message = formatHookBaselineGrowth(grown, 'baseline.json', 'origin/develop')
  assert.match(message, /baseline\.json lists restyles that origin\/develop does not/)
  assert.match(message, /a\.css {2}badge/)
  assert.match(message, /packages\/faifo-design/)
  assert.equal(formatHookBaselineGrowth([], 'baseline.json', 'origin/develop'), '')
})

test('hook restyles: the class of a hook counts like its attribute', () => {
  assert.deepEqual(hooks('.panel .fd-surface {\n  color: red;\n}'), ['surface:1'])
  assert.deepEqual(hooks('.x :is(.fd-badge, .fd-tag) { opacity: 0.5 }'), ['badge:1', 'tag:1'])
  assert.deepEqual(hooks('button.fd-action.mine:hover { color: red }'), ['action:1'])
  assert.deepEqual(hooks('.fd-\\62 adge { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[class~="fd-badge"] { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('[class*="fd-ta"] { color: red }', ['tag', 'table', 'badge']), ['table:1', 'tag:1'])
  assert.deepEqual(hooks('.fd-section-head[data-ui="section-head"] { color: red }'), ['section-head:1'])
  // The subject decides, as for the attribute.
  assert.deepEqual(hooks('.fd-badge .mine { color: red }'), [])
  assert.deepEqual(hooks('.row:has(.fd-badge) { color: red }'), [])
  assert.deepEqual(hooks(':is(.fd-badge .mine) { color: red }'), [])
  assert.deepEqual(hooks('.fd-badge:not(.disabled) { color: red }'), ['badge:1'])
  assert.deepEqual(hooks('.x:not(.fd-badge) { color: red }'), [])
  assert.deepEqual(hooks('[data-ui]:not(.fd-badge) { color: red }', ['badge', 'tag']), ['tag:1'])
  // Another class that only looks alike, and a dot inside a string, are not hooks.
  assert.deepEqual(hooks('.badge, .x-fd-badge, .my[title=".fd-badge"] { color: red }'), [])
  // The attribute holds the application's classes as well, before or after the hook's.
  for (const selector of [
    '[class="mine fd-badge"]',
    '[class="fd-badge mine"]',
    '[class^="mine fd-ba"]',
    '[class$="fd-badge mine"]',
    '[class*="mine fd-badge wide"]',
    '.fd-badge:not([class="fd-badge"])',
    '.fd-badge:not([class^="fd-badge"])',
    '.fd-badge:not([class$="fd-badge"])',
  ])
    assert.deepEqual(hooks(`${selector} { color: red }`, ['badge', 'tag']), ['badge:1'], selector)
  assert.deepEqual(hooks('.fd-badge:not([class~="fd-badge"]) { color: red }'), [])
  assert.deepEqual(hooks('[class~="badge"], [class] { color: red }'), [])
})

test('the ratchet fails on a restyle written with a class', () => {
  const report = hookRestyleRatchet([{ file: 'a.css', source: '.x .fd-badge { color: red }' }], HOOKS, {})
  assert.deepEqual(report.added, [{ file: 'a.css', hook: 'badge', line: 1, selector: '.x .fd-badge' }])
  assert.match(formatHookRatchet(report, 'baseline.json'), /a\.css:1 {2}badge {2}\.x \.fd-badge/)
})
