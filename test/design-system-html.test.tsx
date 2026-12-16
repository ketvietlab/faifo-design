import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { renderToStaticString } from '@faifoapp/ketjs-view'
import { Fragment } from '@faifoapp/ketjs-view/jsx-runtime'
import { build } from 'esbuild'
import * as html from 'faifo-design/html'
import { attachDesignSystemInteractions } from 'faifo-design/runtime'
import { parseHTML } from 'linkedom'
import { componentRegistry } from '../packages/faifo-design/src/catalogue/registry.ts'
import { componentGroups } from '../packages/faifo-design/src/catalogue/specimens.tsx'
import { htmlExclusions } from '../packages/faifo-design/src/html-exclusions.ts'

test('the HTML entry covers the catalogue except for documented exclusions', () => {
  const registered = new Set(componentRegistry.map(({ name }) => name))
  const exported = new Set<string>(Object.keys(html))
  assert.ok(exported.delete('htmlFragment'))
  // Registers icon names for the components; not a component itself.
  assert.ok(exported.delete('registerIcons'))
  for (const name of [
    'mountFaifoGrid',
    'mountFaifoTable',
    'mountLightbox',
    'mountRelationSelect',
    'mountSearchFilter',
  ]) {
    assert.ok(exported.delete(name), name)
  }
  assert.deepEqual(exported, new Set([...registered].filter((name) => !Object.hasOwn(htmlExclusions, name))))
  for (const [name, reason] of Object.entries(htmlExclusions)) {
    assert.ok(registered.has(name), name)
    assert.ok(reason, name)
  }
})

test('catalogue specimens keep their exact markup through the HTML entry', async () => {
  // Run the original specimens with the HTML entry in place of their component imports.
  // The JSX around those calls still renders the specimen's surrounding markup. The bridge
  // treats each returned string as a fragment so it can also occupy a slot in another component.
  // The island demos keep their original views and hydration markers.
  const helpers = new Set(['qrSvg', 'searchFilterRuleLabel', 'sortUploadFiles'])
  const source = fileURLToPath(new URL('../packages/faifo-design/src', import.meta.url))
  const { outputFiles } = await build({
    stdin: {
      contents: `
        import { renderToStaticString } from '@faifoapp/ketjs-view'
        import { Fragment } from '@faifoapp/ketjs-view/jsx-runtime'
        import { componentGroups } from './catalogue/specimens.tsx'
        export const groups = componentGroups.map(({ id, examples }) => ({
          id,
          examples: examples.map(({ id, render }) => ({ id, html: renderToStaticString(Fragment({ children: render() })) })),
        }))
      `,
      loader: 'tsx',
      resolveDir: source,
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    write: false,
    plugins: [
      {
        name: 'html-specimen-components',
        setup(context) {
          context.onLoad({ filter: /\/catalogue\/(?:specimens|date-pickers)\.tsx$/ }, async ({ path }) => {
            const original = await readFile(path, 'utf8')
            const components = new Set<string>()
            const contents = original.replace(
              /import\s+\{([\w\s,]+)\}\s+from\s+('[^']+')/gu,
              (statement, bindings: string, from: string) => {
                if (!from.startsWith("'.") || from.includes('/catalogue/')) return statement
                const remaining = bindings
                  .split(',')
                  .map((name) => name.trim())
                  .filter((name) => {
                    if (name !== 'htmlFragment' && Object.hasOwn(html, name)) {
                      components.add(name)
                      return false
                    }
                    return name
                  })
                  .filter(Boolean)
                return remaining.length ? `import { ${remaining.join(', ')} } from ${from}` : ''
              },
            )
            const bridge = [...components].map((name) =>
              helpers.has(name)
                ? `const ${name} = html.${name}`
                : `const ${name} = (...args) => html.htmlFragment(html.${name}(...args))`,
            )
            return {
              contents: ["import * as html from 'faifo-design/html'", ...bridge, contents].join('\n'),
              loader: 'tsx',
              resolveDir: dirname(path),
            }
          })
        },
      },
    ],
  })
  const adapted: { groups: { id: string; examples: { id: string; html: string }[] }[] } = await import(
    `data:text/javascript;base64,${Buffer.from(outputFiles[0].text + '\n//# sourceURL=html-catalogue-parity.mjs').toString('base64')}`
  )
  assert.equal(adapted.groups.length, componentGroups.length)
  for (const [groupIndex, group] of componentGroups.entries()) {
    const actual = adapted.groups[groupIndex]
    assert.equal(actual.id, group.id)
    assert.equal(actual.examples.length, group.examples.length, group.id)
    for (const [exampleIndex, example] of group.examples.entries()) {
      const adaptedExample = actual.examples[exampleIndex]
      assert.equal(adaptedExample.id, example.id)
      assert.equal(
        adaptedExample.html,
        renderToStaticString(Fragment({ children: example.render() })),
        example.id,
      )
    }
  }
})

test('HTML checkbox markup is enhanced by the data-ui runtime', async () => {
  // The guide imports the stylesheet for presentation. The runtime behavior only needs the DOM.
  const { document, window } = parseHTML(`<!doctype html>
    <html lang="en">
      <body data-faifo-design>${html.Checkbox({
        id: 'select-orders',
        name: 'all',
        label: 'Select all orders',
        checked: 'indeterminate',
      })}</body>
    </html>`)
  const globals = [
    'document',
    'window',
    'Element',
    'HTMLElement',
    'HTMLInputElement',
    'HTMLFormElement',
    'MutationObserver',
  ] as const
  const browserWindow: Window = Object.create(window, {
    matchMedia: { value: () => new window.EventTarget() },
  })
  const descriptors = globals.map((key) => Object.getOwnPropertyDescriptor(globalThis, key))
  globals.forEach((key) => {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value: key === 'document' ? document : key === 'window' ? browserWindow : window[key],
    })
  })
  try {
    const input = document.querySelector<HTMLInputElement>('input')
    assert.ok(input)
    assert.equal(input.getAttribute('aria-checked'), 'mixed')
    assert.ok(!input.indeterminate)
    const dispose = attachDesignSystemInteractions(document)
    try {
      assert.equal(input.indeterminate, true)
      input.checked = true
      input.dispatchEvent(new window.Event('change', { bubbles: true }))
      assert.equal(input.indeterminate, false)
      assert.equal(input.getAttribute('aria-checked'), 'true')
    } finally {
      dispose()
      await setImmediate()
    }
  } finally {
    globals.forEach((key, index) => {
      const previous = descriptors[index]
      if (previous) Object.defineProperty(globalThis, key, previous)
      else Reflect.deleteProperty(globalThis, key)
    })
  }
})
