import assert from 'node:assert/strict'
import { test } from 'node:test'
import { collectApi, inferDefaults, parseEntryExports, withDesignSystemProject } from '../site/api.mjs'
import { collectDemoSources, dedent } from '../site/demo-sources.mjs'

const { api, demos } = withDesignSystemProject((project) => {
  const read = collectApi(project)
  return { api: read, demos: collectDemoSources(project, new Set(read.entries.map((entry) => entry.name))) }
})
const entry = (/** @type {string} */ name) => {
  const found = api.entries.find((candidate) => candidate.name === name)
  assert.ok(found, `${name} is not in the API`)
  return found
}

test('the entry module is read in declaration order, with type exports marked', () => {
  const listed = parseEntryExports(
    "export { Button, Link as TextLink } from './primitives/actions/index.tsx'\nexport type { ButtonProps } from './primitives/actions/index.tsx'\nexport { attach } from './runtime/index.js'\n",
  )
  assert.deepEqual(listed, [
    { name: 'Button', kind: 'runtime', source: 'primitives/actions' },
    { name: 'TextLink', kind: 'runtime', source: 'primitives/actions' },
    { name: 'ButtonProps', kind: 'type', source: 'primitives/actions' },
    { name: 'attach', kind: 'runtime', source: 'runtime/index' },
  ])
})

test('defaults are read from the fallback a component applies to its own prop', () => {
  const defaults = inferDefaults(
    "const size = props.size ?? 'default'\nconst rows = props.rows ?? 3\nprops.size ?? 'large'",
  )
  assert.deepEqual(
    [...defaults],
    [
      ['size', "'default'"],
      ['rows', '3'],
    ],
  )
})

test('every export of the package is described once, with a kind and a source', () => {
  assert.ok(api.entries.length > 400, `${api.entries.length} entries`)
  assert.equal(new Set(api.entries.map((candidate) => candidate.name)).size, api.entries.length)
  for (const candidate of api.entries) {
    assert.match(candidate.kind, /^(?:component|function|constant|type)$/u, candidate.name)
    assert.ok(candidate.source, candidate.name)
    assert.ok(candidate.signature, `${candidate.name} has no signature`)
  }
  assert.match(api.version, /^\d+\.\d+\.\d+/u)
})

test('a component lists its props with optionality, written types, defaults and JSDoc', () => {
  const button = entry('Button')
  assert.equal(button.kind, 'component')
  assert.equal(button.source, 'primitives/actions')
  assert.equal(button.propsType, 'ButtonProps')
  const prop = (/** @type {string} */ name) => button.members.find((member) => member.name === name)
  assert.deepEqual(
    { required: prop('label')?.required, type: prop('label')?.type },
    { required: true, type: 'string' },
  )
  // The alias the author wrote, not the union it expands to.
  assert.equal(prop('variant')?.type, 'ActionVariant')
  assert.equal(prop('variant')?.required, false)
  assert.equal(prop('variant')?.defaultValue, "'secondary'")
  assert.equal(prop('icon')?.type, 'IconSource')
  assert.match(prop('truncateLabel')?.description ?? '', /tooltip/u)
})

test('every component has properties to show, or takes none', () => {
  const components = api.entries.filter((candidate) => candidate.kind === 'component')
  assert.ok(components.length > 100)
  for (const component of components) assert.ok(Array.isArray(component.members), component.name)
  assert.ok(entry('DataTable').members.some((member) => member.name === 'columns' && member.required))
})

test('layout API tables show both exclusive content sources with their usable types', () => {
  for (const name of ['Page', 'Section', 'Surface', 'Stack', 'Grid']) {
    const props = entry(name).members
    const prop = props.find((member) => member.name === 'children')
    assert.equal(prop?.type, 'JSXChild', name)
    assert.equal(prop?.required, false, name)
    const legacy = props.find((member) => member.name === 'body' || member.name === 'items')
    assert.equal(legacy?.type, name === 'Stack' || name === 'Grid' ? 'readonly JSXChild[]' : 'JSXChild', name)
    assert.equal(legacy?.required, false, name)
  }
  assert.equal(entry('PageProps').members.find((member) => member.name === 'body')?.required, true)
})

test('functions, constants, types and deprecations keep what the source says', () => {
  const grid = entry('createFaifoGrid')
  assert.equal(grid.kind, 'function')
  assert.deepEqual(
    grid.parameters.map((parameter) => parameter.name),
    ['container', 'options'],
  )
  assert.match(grid.returns ?? '', /^FaifoGridApi/u)
  assert.equal(entry('HOOKS').kind, 'constant')
  assert.match(entry('ActionVariant').signature, /^type ActionVariant = 'primary'/u)
  assert.equal(entry('ActionVariant').members.length, 0)
  assert.ok(entry('FaifoGridColumn').members.some((member) => member.name === 'key' && member.required))
  assert.match(entry('FormPage').deprecated ?? '', /RecordPage/u)
})

test('an example shows the specimen with its imports, fixtures and render body', () => {
  assert.ok(demos.size > 80, `${demos.size} specimens`)
  const button = demos.get('actions/button')
  assert.ok(button)
  assert.equal(button.name, 'Button')
  assert.match(button.code, /^import \{ [^}]*\bButton\b[^}]* \} from 'faifo-design'\n/u)
  assert.match(button.code, /export const Example = \(\) => \(\n {2}<ActionGroup/u)
  // A fixture the body reads is printed before it, with the type it needs.
  const table = demos.get('patterns/data-table')
  assert.ok(table)
  assert.ok(table.code.indexOf('type OrderRow') < table.code.indexOf('const orders'))
  assert.ok(table.code.indexOf('const orders') < table.code.indexOf('export const Example'))
  // A name that only labels a prop is not a reference to a fixture.
  assert.doesNotMatch(button.code, /^const /mu)
})

test('dedent removes the indentation a block shares and keeps the rest', () => {
  assert.equal(dedent('<a\n      b="1"\n    />'), '<a\n  b="1"\n/>')
  assert.equal(dedent('one'), 'one')
})

test('example sources import render types from ketjs-view', () => {
  const typedExamples = [...demos.values()].filter(({ code }) => code.includes(': TemplateResult'))
  assert.ok(typedExamples.length > 0)
  for (const { code } of typedExamples) {
    assert.match(code, /^import \{ [^}]*\bTemplateResult\b[^}]* \} from '@faifoapp\/ketjs-view'/u)
  }
})
