import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { migrateCss, migrateMarkup } from '../packages/faifo-design/src/codemod/classes.ts'
import { packageHooks, runMigrateClasses } from '../packages/faifo-design/src/migrate-classes-cli.ts'

const HOOKS = new Set(['action', 'badge', 'field', 'field-row', 'panel-head', 'panel-foot'])
const isHook = (hook: string) => HOOKS.has(hook)

const markup = (source: string, options: { react?: boolean; dynamic?: boolean } = {}) => {
  const first = migrateMarkup(source, { isHook, ...options })
  // A second run changes nothing and leaves the same places by hand.
  const second = migrateMarkup(first.source, { isHook, ...options })
  assert.equal(second.source, first.source, 'the codemod is not idempotent')
  assert.equal(second.changes, 0)
  return { source: first.source, manual: first.manual.map(({ line, reason }) => `${line}: ${reason}`) }
}

test('TSX: the class sits beside data-ui, and a caller’s classes are kept', () => {
  assert.equal(
    markup('<button data-ui="action" type="button">').source,
    '<button data-ui="action" class="fd-action" type="button">',
  )
  assert.equal(
    markup('<div class="mine wide" data-ui="badge" />').source,
    '<div class="mine wide fd-badge" data-ui="badge" />',
  )
  assert.equal(
    markup('<a\n  href={href > 1 ? "a" : `b${x}`}\n  data-ui="action"\n  {...rest}\n>').source,
    '<a\n  href={href > 1 ? "a" : `b${x}`}\n  data-ui="action" class="fd-action"\n  {...rest}\n>',
  )
  assert.equal(
    markup('<p data-ui="badge">{flag ? <span data-ui="field">It isn’t {"<"}</span> : null}</p>').source,
    '<p data-ui="badge" class="fd-badge">{flag ? <span data-ui="field" class="fd-field">It isn’t {"<"}</span> : null}</p>',
  )
  // The application’s own hooks are not the design system’s.
  assert.equal(markup('<div data-ui="my-widget" />').source, '<div data-ui="my-widget" />')
})

test('TSX: React files get className, and HTML in their strings gets class', () => {
  assert.equal(
    markup('<div data-ui="badge" />', { react: true }).source,
    '<div data-ui="badge" className="fd-badge" />',
  )
  assert.equal(
    markup('const html = `<div data-ui="badge"></div>`', { react: true }).source,
    'const html = `<div data-ui="badge" class="fd-badge"></div>`',
  )
})

test('HTML strings: every quoting of the attribute, and a template with holes', () => {
  assert.equal(
    markup(`const row = '<div data-ui="field-row"><b data-ui=badge>1</b></div>'`).source,
    `const row = '<div data-ui="field-row" class="fd-field-row"><b data-ui=badge class="fd-badge">1</b></div>'`,
  )
  assert.equal(
    markup("<div data-ui='field' \${attributes}></div>").source,
    "<div data-ui='field' class='fd-field' \${attributes}></div>",
  )
})

test('objects and DOM assignments get the class too', () => {
  assert.equal(
    markup("const shared = {\n  'data-ui': 'badge',\n  title,\n}").source,
    "const shared = {\n  'data-ui': 'badge', class: 'fd-badge',\n  title,\n}",
  )
  assert.equal(
    markup("  el.dataset.ui = 'badge'\n  el.id = 'x'").source,
    "  el.dataset.ui = 'badge'\n  el.classList.add('fd-badge')\n  el.id = 'x'",
  )
  assert.equal(
    markup("  error.setAttribute('data-ui', 'field');").source,
    "  error.setAttribute('data-ui', 'field');\n  error.classList.add('fd-field');",
  )
  // A selector a script or a test reads is left as it is: data-ui stays in the markup.
  const selector = `root.querySelector('[data-ui="badge"]')\nif (el.dataset.ui === 'badge') el.remove()`
  assert.deepEqual(markup(selector), { source: selector, manual: [] })
})

test('what cannot be rewritten is named with its line, not guessed', () => {
  const source = [
    '<div data-ui={`panel-${part}`} />',
    '<Stack data-ui="field" />',
    '<div data-ui="badge" class={names} />',
    "el.dataset.ui = tone ? 'badge' : 'field'",
    "html += '<div ' + 'data-ui=\"badge\">'",
    "const attrs = { 'data-ui': hook }",
  ].join('\n')
  const result = markup(source)
  assert.equal(result.source, source)
  assert.deepEqual(
    result.manual.map((entry) => entry.split(':')[0]),
    ['1', '2', '3', '4', '5', '6'],
  )
})

test('comments are not reported as work', () => {
  const source = [
    '// data-ui="badge" is the hook',
    '/** Keeps data-ui="field". */',
    ' * `data-ui="badge"`',
  ].join('\n')
  assert.deepEqual(markup(source).manual, [])
  const css = '/* The [data-ui] attributes are\n   stable. */\n[data-ui] {}'
  assert.deepEqual(
    migrateCss(css, isHook).manual.map((change) => change.line),
    [3],
  )
})

test('CSS: an element without any data-ui is selected the same way as before', () => {
  const css = '[data-control="action"]:not([data-ui]) {}'
  assert.deepEqual(migrateCss(css, isHook), { source: css, changes: 0, manual: [] })
})

test('dynamic: a computed hook follows its own expression', () => {
  const dynamic = (source: string) => markup(source, { dynamic: true }).source
  assert.equal(
    dynamic('<div data-ui={`${kind}-head`} />'),
    '<div data-ui={`${kind}-head`} class={`fd-${kind}-head`} />',
  )
  assert.equal(
    dynamic("<div data-ui={drop ? 'field' : 'badge'} />"),
    "<div data-ui={drop ? 'field' : 'badge'} class={drop ? 'fd-field' : 'fd-badge'} />",
  )
  assert.equal(dynamic('<nav data-ui={props.ui} />'), '<nav data-ui={props.ui} class={`fd-${props.ui}`} />')
})

test('CSS: a hook attribute becomes its class, and patterns are reported', () => {
  const css = [
    ':where([data-faifo-design]) [data-ui="field"][data-state="x"] > [data-ui=\'badge\'] {}',
    'a[data-ui=action]:not([data-ui="my-widget"]) {}',
    '[data-ui^="panel"] {}',
    '[data-ui] {}',
    '[data-ui="badge" i] {}',
  ].join('\n')
  const first = migrateCss(css, isHook)
  assert.equal(
    first.source,
    [
      ':where([data-faifo-design]) .fd-field[data-state="x"] > .fd-badge {}',
      'a.fd-action:not([data-ui="my-widget"]) {}',
      '[data-ui^="panel"] {}',
      '[data-ui] {}',
      '[data-ui="badge" i] {}',
    ].join('\n'),
  )
  assert.equal(first.changes, 3)
  assert.deepEqual(
    first.manual.map((change) => change.line),
    [3, 4, 5],
  )
  assert.equal(migrateCss(first.source, isHook).changes, 0)
})

test('the command rewrites a tree once, and --check says what is left', () => {
  const directory = mkdtempSync(join(tmpdir(), 'faifo-migrate-'))
  try {
    writeFileSync(join(directory, 'page.tsx'), '<div data-ui="badge" />\n')
    writeFileSync(
      join(directory, 'page.html'),
      '<style>[data-ui="badge"] {}</style>\n<b data-ui="badge">1</b>\n',
    )
    writeFileSync(join(directory, 'app.css'), '[data-ui="badge"] {}\n')
    const check = runMigrateClasses(['--check', '.'], directory, HOOKS)
    assert.equal(check.code, 1)
    assert.equal(readFileSync(join(directory, 'app.css'), 'utf8'), '[data-ui="badge"] {}\n')
    assert.equal(runMigrateClasses(['.'], directory, HOOKS).code, 0)
    assert.equal(readFileSync(join(directory, 'app.css'), 'utf8'), '.fd-badge {}\n')
    assert.equal(
      readFileSync(join(directory, 'page.html'), 'utf8'),
      '<style>.fd-badge {}</style>\n<b data-ui="badge" class="fd-badge">1</b>\n',
    )
    assert.equal(runMigrateClasses(['--check', '.'], directory, HOOKS).code, 0)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
  assert.equal(runMigrateClasses([], process.cwd(), HOOKS).code, 2)
})

test('the hooks the command knows include those only a stylesheet names', () => {
  const hooks = packageHooks()
  for (const hook of ['action', 'field-row', 'context-button', 'table-scroll'])
    assert.ok(hooks.has(hook), hook)
})
