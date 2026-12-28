import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import * as csstree from 'css-tree'
import { HOOK_CLASS_PREFIX } from '../packages/faifo-design/src/contract/hook-class.ts'

// A `:has()` that is not in the subject of its selector (`A:has(B) C`) makes the browser restyle
// A's whole subtree whenever anything its argument could match changes under A: Chromium keeps one
// invalidation set for every such rule, and a universal right-hand side (`> *`) turns it into "all
// descendants". On the scope or a shell region that is the whole page, on every DOM change. Such a
// `:has()` may therefore only sit on a small element, or on a sibling before the styled element.

const SOURCE = 'packages/faifo-design/src'

/** Hooks small enough to restyle whole: one row, one cell, one toast, one trigger. */
const SMALL_ANCHORS = new Set([
  'cell',
  'ft-cell',
  'navigation-branch-trigger',
  'notice-copy',
  'row',
  'settings-directory-module-header',
  'toast',
])

type Anchor = { file: string; selector: string; anchor: string; hooks: string[]; next: string | null }

const stylesheets = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return stylesheets(path)
    return entry.name.endsWith('.css') ? [path] : []
  })

const NESTING = new Set(['is', 'where', 'not', 'matches'])

const hooksOf = (nodes: csstree.CssNode[]) =>
  nodes.flatMap((node) => {
    if (node.type === 'ClassSelector' && node.name.startsWith(HOOK_CLASS_PREFIX))
      return [node.name.slice(HOOK_CLASS_PREFIX.length)]
    return node.type === 'AttributeSelector' && node.name.name === 'data-ui' && node.value
      ? [node.value.type === 'String' ? node.value.value : node.value.name]
      : []
  })

/** Lists the `:has()` anchors of one complex selector that are not in its subject compound. */
const anchorsOf = (
  file: string,
  rule: string,
  selector: csstree.Selector,
  subject: boolean,
  outer: { hooks: string[]; next: string | null; text: string } | null,
): Anchor[] => {
  const compounds: { nodes: csstree.CssNode[]; next: string | null }[] = [{ nodes: [], next: null }]
  selector.children.forEach((node) => {
    if (node.type === 'Combinator') {
      compounds.at(-1)!.next = node.name
      compounds.push({ nodes: [], next: null })
    } else compounds.at(-1)!.nodes.push(node)
  })
  const single = compounds.length === 1 && outer !== null
  return compounds.flatMap((compound, index) => {
    const isSubject = subject && index === compounds.length - 1
    const hooks = [...hooksOf(compound.nodes), ...(single ? outer.hooks : [])]
    const next = single ? outer.next : compound.next
    const text = single ? outer.text : compound.nodes.map((node) => csstree.generate(node)).join('')
    return compound.nodes.flatMap((node): Anchor[] => {
      if (node.type !== 'PseudoClassSelector' || !node.children) return []
      const name = node.name.toLowerCase()
      if (name === 'has') return isSubject ? [] : [{ file, selector: rule, anchor: text, hooks, next }]
      if (!NESTING.has(name)) return []
      const found: Anchor[] = []
      node.children.forEach((child) => {
        if (child.type !== 'SelectorList') return
        child.children.forEach((inner) => {
          if (inner.type === 'Selector')
            found.push(...anchorsOf(file, rule, inner, isSubject, { hooks, next, text }))
        })
      })
      return found
    })
  })
}

const nonSubjectAnchors = (file: string, css: string): Anchor[] => {
  const found: Anchor[] = []
  csstree.walk(csstree.parse(css, { parseValue: false }), {
    visit: 'Rule',
    enter(rule) {
      if (rule.prelude.type !== 'SelectorList') return
      rule.prelude.children.forEach((selector) => {
        if (selector.type !== 'Selector') return
        found.push(...anchorsOf(file, csstree.generate(selector), selector, true, null))
      })
    },
  })
  return found
}

// Chromium shares one invalidation set between all selectors keyed on the same attribute *name*, so
// every `[data-ui="…"]` in a `:has()` rule shares a key with every other hook. One `:has()` on a
// selector without a key of its own (`> :not(…):has(~ …)`) then made a rule such as
// `[data-ui="row"]:has(…) [data-ui="cell"]` restyle the whole page on every insertion: about 95 ms
// instead of 1 ms on a 100-row table. Classes are keyed one by one, so hooks in these rules are classes.
const attributeHookedHas = (css: string): string[] => {
  const found: string[] = []
  csstree.walk(csstree.parse(css, { parseValue: false }), {
    visit: 'Rule',
    enter(rule) {
      if (rule.prelude.type !== 'SelectorList') return
      rule.prelude.children.forEach((selector) => {
        const has = csstree.find(
          selector,
          (node) => node.type === 'PseudoClassSelector' && node.name === 'has',
        )
        const attribute = csstree.find(
          selector,
          (node) => node.type === 'AttributeSelector' && node.name.name === 'data-ui',
        )
        if (has && attribute) found.push(csstree.generate(selector))
      })
    },
  })
  return found
}

const anchors = stylesheets(SOURCE).flatMap((file) => nonSubjectAnchors(file, readFileSync(file, 'utf8')))

test('no :has() before a descendant or sibling selector is anchored on the design-system scope', () => {
  const onScope = anchors.filter((anchor) => anchor.anchor.includes('data-faifo-design'))
  assert.deepEqual(
    onScope.map((anchor) => `${anchor.file}: ${anchor.selector}`),
    [],
  )
})

test('a :has() outside the subject sits on a small element or on a sibling before the styled one', () => {
  const large = anchors.filter((anchor) =>
    anchor.hooks.length > 0
      ? !anchor.hooks.some((hook) => SMALL_ANCHORS.has(hook))
      : anchor.next !== '~' && anchor.next !== '+',
  )
  assert.deepEqual(
    large.map((anchor) => `${anchor.file}: ${anchor.anchor} in ${anchor.selector}`),
    [],
  )
})

test('the anchor check finds the shapes it guards against', () => {
  const found = (css: string) => nonSubjectAnchors('fixture.css', css)
  // The former dock rule: the scope as anchor, the page region as subject.
  const [scope] = found(
    ':where([data-faifo-design]):has([data-ui="dock-region"] > [data-ui="dock"]) [data-ui="app-main"] {}',
  )
  assert.ok(scope?.anchor.includes('data-faifo-design'))
  // A large region as anchor, nested in :is() and :not().
  assert.deepEqual(
    found('[data-ui="record-page"]:is(:has([data-ui="faifo-grid-island"])) [data-ui="x"] {}')[0]?.hooks,
    ['record-page'],
  )
  assert.deepEqual(found('[data-ui="dock"]:not(:has(> [data-ui="dock-foot"])) > * {}')[0]?.hooks, ['dock'])
  // A sibling anchor and a subject :has() are allowed shapes.
  assert.equal(found('[data-ui="a"] > :has(> [data-ui="b"]) ~ [data-ui="c"] {}')[0]?.next, '~')
  assert.deepEqual(found('[data-ui="a"] > [data-ui="c"]:has(~ [data-ui="b"]) {}'), [])
  assert.deepEqual(found('[data-ui="a"] [data-ui="c"]:not(:has([data-ui="b"]))::after {}'), [])
})

test('the anchor check reads hooks written as classes', () => {
  const found = (css: string) => nonSubjectAnchors('fixture.css', css)
  assert.deepEqual(found('.fd-record-page:is(:has(.fd-faifo-grid-island)) .fd-x {}')[0]?.hooks, [
    'record-page',
  ])
  assert.deepEqual(found('.fd-dock:not(:has(> .fd-dock-foot)) > * {}')[0]?.hooks, ['dock'])
  // A small element written as a class is as small as one written as an attribute.
  assert.deepEqual(found('.fd-row:has(.fd-badge) .fd-cell {}')[0]?.hooks, ['row'])
  // A class of the application is no hook: only the sibling position can excuse its :has().
  assert.deepEqual(found('.panel:has(.fd-badge) .fd-cell {}')[0]?.hooks, [])
})

test('a rule with :has() names its hooks by class, never by data-ui', () => {
  assert.deepEqual(
    stylesheets(SOURCE).flatMap((file) =>
      attributeHookedHas(readFileSync(file, 'utf8')).map((selector) => `${file}: ${selector}`),
    ),
    [],
  )
})

test('the data-ui check finds the former rules, whichever part carries the attribute', () => {
  const rejected = [
    '[data-ui="row"]:has([data-ui="row-select"]:checked) [data-ui="cell"] {}',
    '.fd-row:has(.fd-row-select:checked) [data-ui="cell"] {}',
    '.fd-metric > :not(.fd-x):is(.fd-x ~ *, :has(~ [data-ui="metric-icon"])) {}',
    '.fd-notice-copy:not(:has([data-ui="notice-message"] > :not(:empty))) .fd-notice-title::after {}',
  ]
  for (const css of rejected) assert.equal(attributeHookedHas(css).length, 1, css)
  assert.deepEqual(attributeHookedHas('.fd-row:has(.fd-row-select[data-state="on"]) .fd-cell {}'), [])
  assert.deepEqual(attributeHookedHas('[data-ui="row"] .fd-cell {}'), [])
})
