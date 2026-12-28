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
    markup('<a\n  {...rest}\n  href={href > 1 ? "a" : `b${x}`}\n  data-ui="action"\n  class="mine"\n>')
      .source,
    '<a\n  {...rest}\n  href={href > 1 ? "a" : `b${x}`}\n  data-ui="action"\n  class="mine fd-action"\n>',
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
    `const row = '<div data-ui="field-row" class="fd-field-row"><b data-ui=badge class=fd-badge>1</b></div>'`,
  )
  assert.equal(
    markup("<div class='mine' data-ui='field' \${attributes}></div>").source,
    "<div class='mine fd-field' data-ui='field' \${attributes}></div>",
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

/** The codemod leaves the source as it was and names the line. */
const byHand = (source: string, line = 1) => {
  const result = markup(source)
  assert.equal(result.source, source)
  assert.deepEqual(
    result.manual.map((entry) => Number(entry.split(':')[0])),
    [line],
    source,
  )
}

test('a spread or a template that can bring a class is left to a person', () => {
  byHand('<div data-ui="badge" {...props} />')
  byHand('<div {...props} data-ui="badge" />')
  byHand('<div data-ui="badge" class="fd-badge" {...props} />')
  byHand("<div data-ui='field' ${attributes}></div>")
  byHand('<div ${attributes} data-ui="field" class="mine"></div>')
  // A Svelte shorthand is one attribute, not a spread.
  assert.equal(
    markup('<b data-ui="badge" {title} />').source,
    '<b data-ui="badge" class="fd-badge" {title} />',
  )
})

test('an unquoted hook in a string gets an unquoted class, so the string still parses', () => {
  const source = 'const row = "<span data-ui=badge>hi</span>"'
  const result = markup(source).source
  assert.equal(result, 'const row = "<span data-ui=badge class=fd-badge>hi</span>"')
  assert.doesNotThrow(() => new Function(result))
})

test('an assignment that is the body of a statement without braces is left to a person', () => {
  for (const head of [
    'if (ready)',
    'else',
    'for (const x of list)',
    'while (more())',
    'do',
    'ready &&',
    '() =>',
  ])
    byHand(`${head}\n  el.dataset.ui = 'badge'`, 2)
  byHand("if (a) b()\nelse if (c(d))\n  // note\n  el.setAttribute('data-ui', 'badge');", 4)
  byHand("el.dataset.ui = 'badge'\n  + suffix")
  // After a finished statement the class follows, and the result parses.
  const source = "const el = make('div')\nif (ready) {\n  el.dataset.ui = 'badge'\n} else el.remove()"
  const result = markup(source)
  assert.deepEqual(result.manual, [])
  assert.doesNotThrow(() => new Function(result.source))
  assert.match(result.source, /classList\.add\('fd-badge'\)/u)
})

test('an object with a class of its own gets no second one, and a type is not an object', () => {
  for (const key of ['"class"', "'className'", 'class'])
    byHand(`const a = { ${key}: 'mine', 'data-ui': 'badge' }`)
  byHand("const a = { class: names, 'data-ui': 'badge', ...rest }")
  byHand("const a = { 'data-ui': 'badge', ...rest }")
  for (const type of [
    "type Props = { 'data-ui': 'badge' | 'action' }",
    "type Props = { 'data-ui': 'badge' }",
    "interface Props extends Base {\n  'data-ui': 'badge'\n}",
    "const f = (props: { 'data-ui': 'badge' }) => props",
    "const list: Array<{ 'data-ui': 'badge' }> = []",
    "let a: Record<string, { 'data-ui': 'badge' }>",
    "type Props = { child: { 'data-ui': 'badge'; id: string } }",
  ])
    assert.deepEqual(markup(type), { source: type, manual: [] }, type)
  for (const [source, expected] of [
    ["h('div', { 'data-ui': 'badge' })", "h('div', { 'data-ui': 'badge', class: 'fd-badge' })"],
    ["<A attrs={{ 'data-ui': 'badge' }} />", "<A attrs={{ 'data-ui': 'badge', class: 'fd-badge' }} />"],
    [
      "const a = { child: { 'data-ui': 'badge' as const } }",
      "const a = { child: { 'data-ui': 'badge' as const, class: 'fd-badge' } }",
    ],
    [
      "const p: Props<true>[] = [{ 'data-ui': 'badge' }]",
      "const p: Props<true>[] = [{ 'data-ui': 'badge', class: 'fd-badge' }]",
    ],
    ["export default { 'data-ui': 'badge' }", "export default { 'data-ui': 'badge', class: 'fd-badge' }"],
    ["attrs.row = { 'data-ui': 'badge' }", "attrs.row = { 'data-ui': 'badge', class: 'fd-badge' }"],
  ])
    assert.equal(markup(source!).source, expected)
})

test('CSS: spaces around the operator are read, and text in a string or a comment stays', () => {
  const css = [
    '[data-ui = "badge"] {}',
    'a::after { content: \'[data-ui="badge"] [data-ui]\' }',
    '/* [data-ui="badge"] */',
    '[ data-ui=badge ] {}',
  ].join('\n')
  assert.deepEqual(migrateCss(css, isHook), {
    source: css
      .replace('[data-ui = "badge"] {}', '.fd-badge {}')
      .replace('[ data-ui=badge ] {}', '.fd-badge {}'),
    changes: 2,
    manual: [],
  })
})

test('an object that may be a type is left to a person', () => {
  for (const source of [
    "type Props<T> = T extends true ? { 'data-ui': 'badge' } : { 'data-ui': 'action' }",
    "type Props<T> = T extends true ? [{ 'data-ui': 'badge' }] : never",
    "type Props<T> = T extends true ? { child: { 'data-ui': 'badge' } } : never",
    "type F = () => ({ 'data-ui': 'badge' })",
    "type F<T> = T extends ({ 'data-ui': 'badge' }) ? 1 : 2",
    "function f<T = { 'data-ui': 'badge' }>() {}",
    "const a = on ? b : { 'data-ui': 'badge' }",
  ]) {
    const result = markup(source)
    assert.equal(result.source, source)
    assert.ok(result.manual.length > 0, source)
  }
})

test('a computed key counts as the key it spells, or leaves the object to a person', () => {
  byHand("const a = { ['class']: 'mine', 'data-ui': 'badge' }")
  byHand("const a = { [`className`]: 'mine', 'data-ui': 'badge' }")
  byHand("const a = { [name]: 'mine', 'data-ui': 'badge' }")
  byHand("const a = { get class() { return 'mine' }, 'data-ui': 'badge' }")
  byHand("const a = { ['data-ui']: 'badge' }")
  assert.equal(
    markup("const a = { ['title']: 'x', 'data-ui': 'badge' }").source,
    "const a = { ['title']: 'x', 'data-ui': 'badge', class: 'fd-badge' }",
  )
})

test('a longer class that starts like the hook class is not the hook class', () => {
  byHand("<div data-ui=\"badge\" class={tone ? 'fd-badge-label' : ''} />")
  byHand('<div data-ui=badge class=fd-badge-label></div>')
  byHand("const a = { class: 'fd-badge-label', 'data-ui': 'badge' }")
  assert.deepEqual(markup('<div data-ui=badge class=fd-badge></div>').manual, [])
  assert.deepEqual(markup('<div data-ui="badge" class={cx(\'fd-badge\', tone)} />').manual, [])
})

test('a class the codemod would lose or double is left to a person', () => {
  byHand("el.dataset.ui = 'badge'\nel.className = 'mine'")
  byHand("el.dataset.ui = 'badge'\nel.setAttribute('class', 'mine')")
  byHand('<div class:list={names} data-ui="badge" />')
  assert.equal(
    markup('<div CLASS="mine" data-ui="badge"></div>').source,
    '<div CLASS="mine fd-badge" data-ui="badge"></div>',
  )
  assert.deepEqual(markup("el.className = 'mine'\nel.dataset.ui = 'badge'").manual, [])
})
