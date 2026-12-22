import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { renderToStaticString } from '@faifoapp/ketjs-view'
import { Fragment } from '@faifoapp/ketjs-view/jsx-runtime'
import { parse } from 'css-tree'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { act, createElement, isValidElement, type ReactNode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import * as html from '../packages/faifo-design/src/html.ts'
import { componentGroups } from '../packages/faifo-design/src/catalogue/specimens.tsx'
import { each, jsx as faifoJsx, jsxs as faifoJsxs } from '../packages/faifo-design/src/react/renderer.ts'
import { Checkbox } from '../packages/faifo-design/src/forms/scalar-fields/index.tsx'
import { attachDesignSystemInteractions } from '../packages/faifo-design/src/runtime/index.js'
import { externalReactIslands, reactMarkup } from '../tools/build-design-system-react.mjs'
import { dashboardWithChildren } from './fixtures/jsx-children-dashboard.tsx'

const root = fileURLToPath(new URL('..', import.meta.url))
const specimenSource = 'packages/faifo-design/src/catalogue/specimens.tsx'
const entrySource = 'packages/faifo-design/src/react/index.ts'
const islandsSource = new URL('../packages/faifo-design/src/react/islands.ts', import.meta.url)
const builtReactEntry = new URL('../packages/faifo-design/dist/react/index.js', import.meta.url)

const islandExamples = new Set([
  'search-filter',
  'search-filter-expanded',
  'search-filter-list-chrome',
  'search-filter-presets',
  'faifo-table-island',
  'relation-select',
  'lightbox',
  'lightbox-update',
  'upload-picture-islands',
  'faifo-grid',
  'timeline-board',
])

const booleanAttributes = new Set([
  'checked',
  'controls',
  'disabled',
  'formnovalidate',
  'hidden',
  'multiple',
  'novalidate',
  'open',
  'readonly',
  'required',
  'selected',
])

test('built consumer bundles include ketjs-view only when importing a React island', {
  skip: !existsSync(builtReactEntry) && 'Run npm run build first to check the published package layout.',
}, async () => {
  const bundles = await Promise.all(
    ['Button', 'LightboxIsland'].map((component) =>
      build({
        stdin: { contents: `export { ${component} } from 'faifo-design/react'`, resolveDir: root },
        bundle: true,
        minify: true,
        format: 'esm',
        platform: 'browser',
        external: ['react', 'react/*'],
        write: false,
        metafile: true,
      }),
    ),
  )
  const includesKetjsView = bundles.map(({ metafile }) =>
    Object.values(metafile.outputs).some(({ inputs }) =>
      Object.entries(inputs).some(
        ([path, { bytesInOutput }]) => path.includes('/@faifoapp/ketjs-view/') && bytesInOutput > 0,
      ),
    ),
  )
  assert.deepEqual(includesKetjsView, [false, true])
})

// HTML parsing accounts for void syntax and equivalent escapes. Attribute order
// is immaterial. Only boolean spelling, CSS delimiter whitespace, and React's
// leading image preloads are normalized. Preserve comments, text, and child order.
function normalizedStyle(source: string): unknown {
  const list = parse(source, { context: 'declarationList', positions: true, parseValue: false })
  if (list.type !== 'DeclarationList') return source
  return list.children.toArray().map((entry) => {
    if (entry.type !== 'Declaration' || !entry.value.loc) return entry
    return [
      entry.property,
      source.slice(entry.value.loc.start.offset, entry.value.loc.end.offset).trim(),
      entry.important,
    ]
  })
}

function markup(document: Document, html: string, react = false) {
  const template = document.createElement('template')
  template.innerHTML = html
  if (react) {
    while (template.content.firstChild instanceof document.defaultView!.HTMLLinkElement) {
      const link = template.content.firstChild
      const href = link.getAttribute('href')
      const hasImage = Array.from(template.content.querySelectorAll('img')).some(
        (image) => image.getAttribute('src') === href,
      )
      if (link.rel !== 'preload' || link.as !== 'image' || !hasImage || link.attributes.length !== 3) {
        break
      }
      link.remove()
    }
  }
  function nodes(parent: Node): unknown[] {
    return Array.from(parent.childNodes, (node) => {
      if (node.nodeType !== 1) return [node.nodeType, node.nodeValue]
      const element = node as Element
      const attributes = Array.from(element.attributes, ({ name, value }) => {
        return [
          name,
          booleanAttributes.has(name) ? '' : name === 'style' ? normalizedStyle(value) : value,
        ] as const
      }).sort(([a], [b]) => a.localeCompare(b))
      let content: Node = element
      if (element instanceof document.defaultView!.HTMLTemplateElement) content = element.content
      if (
        element.localName === 'noscript' &&
        element.childNodes.length === 1 &&
        element.firstChild?.nodeType === 3
      ) {
        const fallback = document.createElement('template')
        fallback.innerHTML = element.textContent ?? ''
        content = fallback.content
      }
      return [element.namespaceURI, element.localName, attributes, nodes(content)]
    })
  }
  return nodes(template.content)
}

test('React adapter preserves semicolons and declaration priority in SSR styles', () => {
  const dom = new JSDOM()
  try {
    const source = 'content: "a; b:c"; --custom: url("data:text/plain;a"); width: 2rem !important;'
    const markup = renderToStaticMarkup(faifoJsx('span', { style: source }))
    const template = dom.window.document.createElement('template')
    template.innerHTML = markup
    assert.equal(
      template.content.firstElementChild?.getAttribute('style'),
      'content:"a; b:c";--custom:url("data:text/plain;a");width:2rem !important',
    )
  } finally {
    dom.window.close()
  }
})

test('React adapter preserves multipart encoding and the external file input form in SSR', () => {
  const form = faifoJsx('form', {
    id: 'invoice-upload',
    method: 'post',
    enctype: 'multipart/form-data',
  })
  assert.ok(isValidElement<{ encType?: string }>(form))
  assert.equal(form.props.encType, 'multipart/form-data')

  const input = faifoJsx('input', { type: 'file', name: 'invoice', form: 'invoice-upload' })
  const dom = new JSDOM(renderToStaticMarkup(faifoJsxs('div', { children: [form, input] })))
  try {
    const { document } = dom.window
    const renderedForm = document.querySelector('form')
    const renderedInput = document.querySelector('input[type="file"]')
    assert.equal(renderedForm?.enctype, 'multipart/form-data')
    assert.ok(renderedInput instanceof dom.window.HTMLInputElement)
    assert.equal(renderedInput.form, renderedForm)
  } finally {
    dom.window.close()
  }
})

test('React adapter keeps each keys when items move in a JSX slot', () => {
  function slotKeys(ids: string[]) {
    const list = each(
      ids,
      (id) => id,
      (id) => faifoJsx('li', { children: id }),
    )
    const listElement = faifoJsxs('ul', {
      children: [faifoJsx('li', { children: 'Header' }), list],
    })
    assert.ok(isValidElement<{ children: [ReactNode, ReactNode[]] }>(listElement))
    const [, children] = listElement.props.children
    return children.map((child) => {
      assert.ok(isValidElement(child))
      return child.key
    })
  }

  assert.deepEqual(slotKeys(['item-b', 'item-a']), ['item-b', 'item-a'])
  assert.deepEqual(slotKeys(['item-a', 'item-b']), ['item-a', 'item-b'])
})

test('React SSR matches markup catalogue specimens without warnings', async (t) => {
  const temp = await mkdtemp(join(root, 'node_modules/.faifo-react-test-'))
  t.after(() => rm(temp, { recursive: true, force: true }))
  const common = {
    absWorkingDir: root,
    bundle: true,
    format: 'esm',
    jsx: 'automatic',
    jsxImportSource: '@faifoapp/ketjs-view',
    external: ['react', 'react/*', '@faifoapp/ketjs-view'],
    outExtension: { '.js': '.mjs' },
    plugins: [reactMarkup, externalReactIslands(islandsSource.href)],
  } as const
  await build({
    ...common,
    external: [...common.external],
    plugins: [...common.plugins],
    entryPoints: {
      specimens: specimenSource,
      entry: entrySource,
      dashboard: 'test/fixtures/jsx-children-dashboard.tsx',
    },
    outdir: temp,
  })
  const react = (await import(
    pathToFileURL(join(temp, 'entry.mjs')).href
  )) as typeof import('../packages/faifo-design/src/react/index.ts')
  await t.test('matches the HTML markup and standalone island exports', () => {
    const htmlHelpers = new Set(['htmlFragment', 'qrSvg', 'searchFilterRuleLabel', 'sortUploadFiles'])
    assert.deepEqual(
      Object.keys(react).sort(),
      Object.keys(html)
        .filter((name) => !htmlHelpers.has(name))
        .map((name) => (name.startsWith('mount') ? `${name.slice(5)}Island` : name))
        .sort(),
    )
  })
  const loaded = await import(pathToFileURL(join(temp, 'specimens.mjs')).href)
  const reactGroups = loaded.componentGroups as readonly {
    examples: readonly { id: string; render: () => ReactNode }[]
  }[]
  const reactById = new Map(
    reactGroups.flatMap(({ examples }) => examples.map((example) => [example.id, example] as const)),
  )
  const dom = new JSDOM()
  t.after(() => dom.window.close())
  const { document } = dom.window
  const warnings = t.mock.method(console, 'error', () => {})
  let count = 0
  for (const example of componentGroups.flatMap(({ examples }) => examples)) {
    if (islandExamples.has(example.id)) continue
    await t.test(example.id, () => {
      warnings.mock.resetCalls()
      const counterpart = reactById.get(example.id)
      assert.ok(counterpart)
      const actual = renderToStaticMarkup(counterpart.render())
      const expected = renderToStaticString(Fragment({ children: example.render() }))
      assert.deepEqual(
        warnings.mock.calls.map(({ arguments: args }) => args),
        [],
      )
      assert.deepEqual(markup(document, actual, true), markup(document, expected))
      count += 1
    })
  }
  t.diagnostic(`Verified ${count} catalogue specimens`)

  await t.test('hydrates a dashboard composed with JSX children over legacy React SSR', async () => {
    const { dashboardWithChildren: reactDashboard } = (await import(
      pathToFileURL(join(temp, 'dashboard.mjs')).href
    )) as { dashboardWithChildren: (legacy: boolean, control: ReactNode) => ReactNode }
    const props = { id: 'react-test', name: 'choice', label: 'Choice', checked: 'indeterminate' } as const
    const checkbox = createElement(
      react.Checkbox as unknown as (checkboxProps: typeof props) => ReactNode,
      props,
    )
    const view = reactDashboard(false, checkbox)
    const host = document.createElement('div')
    const serverMarkup = renderToString(reactDashboard(true, checkbox))
    assert.equal(renderToString(view), serverMarkup)
    host.innerHTML = serverMarkup
    document.body.append(host)
    assert.deepEqual(
      markup(document, host.innerHTML, true),
      markup(document, renderToStaticString(dashboardWithChildren(true, Checkbox(props)))),
    )

    Object.defineProperty(dom.window, 'matchMedia', {
      value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    })
    const globals = { window: dom.window, document, IS_REACT_ACT_ENVIRONMENT: true }
    for (const name of [
      'Element',
      'HTMLElement',
      'HTMLInputElement',
      'HTMLFormElement',
      'MutationObserver',
    ]) {
      Object.defineProperty(globals, name, { value: Reflect.get(dom.window, name), enumerable: true })
    }
    const previous = new Map(
      Object.keys(globals).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]),
    )
    for (const [name, value] of Object.entries(globals)) {
      Object.defineProperty(globalThis, name, { configurable: true, value })
    }
    const errors: unknown[] = []
    const errorCount = warnings.mock.callCount()
    let hydrated: ReturnType<typeof hydrateRoot> | undefined
    let dispose: (() => void) | undefined
    try {
      const input = host.querySelector('input')
      assert.ok(input)
      await act(() => {
        hydrated = hydrateRoot(host, view, { onRecoverableError: (error) => errors.push(error) })
      })
      assert.deepEqual(errors, [])
      assert.equal(warnings.mock.callCount(), errorCount)
      assert.equal(host.querySelector('input'), input)
      assert.equal(input.indeterminate, false)
      dispose = attachDesignSystemInteractions(document)
      assert.equal(input.indeterminate, true)
      input.click()
      assert.equal(input.getAttribute('aria-checked'), 'true')
      assert.equal(input.indeterminate, false)
    } finally {
      dispose?.()
      await act(() => hydrated?.unmount())
      for (const [name, descriptor] of previous) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor)
        else Reflect.deleteProperty(globalThis, name)
      }
    }
  })
})
