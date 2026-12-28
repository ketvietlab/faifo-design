import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { migrateCss, migrateMarkup } from '../packages/faifo-design/src/codemod/classes.ts'
import { packageHooks, runMigrateClasses } from '../packages/faifo-design/src/migrate-classes-cli.ts'

const HOOKS = new Set(['action', 'badge', 'field', 'field-row', 'panel-head', 'panel-foot'])
const isHook = (hook: string) => HOOKS.has(hook)

const markup = (source: string, options: { react?: boolean } = {}) => {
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
  // A spread before the class cannot override it, but the tag is not one the text alone decides.
  byHand('<a\n  {...rest}\n  data-ui="action"\n  class="mine"\n>')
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
    markup("<div class='mine' data-ui='field'></div>").source,
    "<div class='mine fd-field' data-ui='field'></div>",
  )
})

test('objects and scripts are named, never edited', () => {
  byHand("const shared = {\n  'data-ui': 'badge',\n  title,\n}", 2)
  byHand("h('div', { 'data-ui': 'badge' })")
  byHand("<A attrs={{ 'data-ui': 'badge' }} />")
  // A type and a value of that type: neither gets a key the type may not allow.
  const typed = "type Props = { 'data-ui': 'badge' }\nconst attrs: Props = { 'data-ui': 'badge' }"
  assert.equal(markup(typed).source, typed)
  assert.deepEqual(
    markup(typed).manual.map((entry) => entry.split(':')[0]),
    ['1', '2'],
  )
  byHand("  el.dataset.ui = 'badge'\n  el.id = 'x'")
  byHand("  error.setAttribute('data-ui', 'field');")
  byHand("el.dataset.ui = tone ? 'badge' : 'field'")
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

test('a computed hook or class is named until the tag holds the class', () => {
  byHand('<div data-ui={`${kind}-head`} />')
  byHand("<div data-ui={drop ? 'field' : 'badge'} />")
  byHand('<nav data-ui={props.ui} />')
  byHand('<div data-ui="badge" class={names} />')
  byHand('<div data-ui="badge" class="mine ${extra}"></div>')
  for (const done of [
    '<div data-ui={`${kind}-head`} class={`fd-${kind}-head`} />',
    "<div data-ui={drop ? 'field' : 'badge'} class={drop ? 'fd-field' : 'fd-badge'} />",
    '<nav data-ui={props.ui} class={`fd-${props.ui}`} />',
  ])
    assert.deepEqual(markup(done), { source: done, manual: [] }, done)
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

test('a script is done when the next line adds the class', () => {
  for (const done of [
    "el.dataset.ui = 'badge'\nel.classList.add('fd-badge')",
    "el.setAttribute('data-ui', 'badge')\nel.classList.add('mine', 'fd-badge')\nel.setAttribute('title', 'Badge')",
    "el.dataset.ui = 'badge'\nel.classList.add('fd-badge')\nel.className += ' mine'",
    'el.dataset.ui = kind\nel.classList.add(`fd-${kind}`)',
  ])
    assert.deepEqual(markup(done), { source: done, manual: [] }, done)
  byHand("el.dataset.ui = 'badge'\nif (ready) el.classList.add('fd-badge')")
  byHand("el.dataset.ui = 'badge'\nother.classList.add('fd-badge')")
  byHand("el.dataset.ui = 'badge'\nel.classList.add('fd-badge-label')")
  byHand("el.dataset.ui = 'badge'\nel.classList.add('fd-badge')\nel.className = 'mine'")
  byHand("el.dataset.ui = 'badge'\nel.classList.add('fd-badge')\nel.setAttribute('class', 'mine')")
})

test('an object is done only when its class holds the hook class and nothing can replace it', () => {
  for (const key of ['"class"', "'className'", 'class', "['class']", '[`className`]']) {
    byHand(`const a = { ${key}: 'mine', 'data-ui': 'badge' }`)
    const done = `const a = { ${key}: 'fd-badge', 'data-ui': 'badge' }`
    assert.deepEqual(markup(done), { source: done, manual: [] }, done)
  }
  byHand("const a = { class: names, 'data-ui': 'badge' }")
  byHand("const a = { class: 'fd-badge', 'data-ui': 'badge', ...rest }")
  byHand("const a = { class: 'fd-badge', [name]: 'mine', 'data-ui': 'badge' }")
  byHand("const a = { ['data-ui']: 'badge' }")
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

test('a longer class that starts like the hook class is not the hook class', () => {
  byHand("<div data-ui=\"badge\" class={tone ? 'fd-badge-label' : ''} />")
  byHand('<div data-ui=badge class=fd-badge-label></div>')
  byHand("const a = { class: 'fd-badge-label', 'data-ui': 'badge' }")
  byHand("<div data-ui=\"badge\" class={on ? 'fd-badge' : ''} />")
  byHand('<div data-ui="badge" class={on && \'fd-badge\'} />')
  assert.deepEqual(markup('<div data-ui=badge class=fd-badge></div>').manual, [])
  assert.deepEqual(markup('<div data-ui="badge" class={cx(\'fd-badge\', tone)} />').manual, [])
})

test('a class that only contains the hook class does not count', () => {
  for (const other of ['group/fd-badge', 'fd-badge/large', 'md:fd-badge', 'fd-badge.x', 'fd-badge${size}']) {
    byHand(`<Box data-ui="badge" class="${other}" />`)
    byHand(`el.dataset.ui = 'badge'\nel.classList.add('${other}')`)
  }
  byHand('<div data-ui={`${kind}-head`} class={`group/fd-${kind}-head`} />')
  byHand('<nav data-ui={props.ui} class={`fd-${props.ui}/large`} />')
  for (const other of ['group/fd-badge', 'fd-badge/large'])
    assert.equal(
      markup(`<div data-ui="badge" class="${other}"></div>`).source,
      `<div data-ui="badge" class="${other} fd-badge"></div>`,
    )
})

test('a class the codemod would lose or double is left to a person', () => {
  byHand('<div class:list={names} data-ui="badge" />')
  assert.equal(
    markup('<div CLASS="mine" data-ui="badge"></div>').source,
    '<div CLASS="mine fd-badge" data-ui="badge"></div>',
  )
})

test('a reason on the line above accepts a place that needs no class', () => {
  for (const source of [
    "// faifo-migrate-ignore: a type\ntype Props = { 'data-ui': 'badge' }",
    '{/* faifo-migrate-ignore: the component adds it */}\n<Stack data-ui="field" />',
    "// faifo-migrate-ignore: added by the caller\nel.dataset.ui = 'badge'",
  ])
    assert.deepEqual(markup(source), { source, manual: [] }, source)
  byHand("// faifo-migrate-ignore:\ntype Props = { 'data-ui': 'badge' }", 2)
  byHand("// faifo-migrate-ignore: too far\n\ntype Props = { 'data-ui': 'badge' }", 3)
  const css = '/* faifo-migrate-ignore: every hook at once */\n[data-ui] {}'
  assert.deepEqual(migrateCss(css, isHook), { source: css, changes: 0, manual: [] })
})

test('a component’s class has to be the one of its hook', () => {
  byHand('<Box data-ui="badge" class="fd-badge-label" />')
  byHand('<Box data-ui="badge" class="fd-field" />')
  byHand("<div data-ui={on ? 'badge' : 'field'} class=\"fd-badge\" />")
  assert.deepEqual(markup('<Box data-ui="badge" class="fd-badge" />').manual, [])
  assert.deepEqual(markup("<Box data-ui={on ? 'badge' : 'field'} class=\"fd-badge fd-field\" />").manual, [])
})
