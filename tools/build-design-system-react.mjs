import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'

const require = createRequire(import.meta.url)
const sourceRoot = fileURLToPath(new URL('../packages/faifo-design/src/', import.meta.url))

/** @type {import('esbuild').Plugin} */
export const reactMarkup = {
  name: 'faifo-react-markup',
  setup(context) {
    context.onResolve({ filter: /^\.\/table-state\.ts$/ }, ({ importer }) => {
      if (importer === join(sourceRoot, 'interactions/faifo-table/index.tsx')) {
        return { path: join(sourceRoot, 'react/table-state.ts') }
      }
    })
    context.onResolve(
      { filter: /^@ketvietlab\/ketjs-view\/jsx-runtime$|^\.\.?\/(?:\.\.\/)*renderer\.(?:js|ts)$/ },
      () => ({
        path: join(sourceRoot, 'react/renderer.ts'),
      }),
    )
  },
}

/** @param {string} path @returns {import('esbuild').Plugin} */
export function externalReactIslands(path) {
  return {
    name: 'faifo-react-islands',
    setup(context) {
      // Islands keep their own ketjs-view renderer outside the React markup bundle.
      context.onResolve({ filter: /^\.\/islands\.ts$/ }, ({ importer }) => {
        if (importer === join(sourceRoot, 'react/index.ts')) return { path, external: true }
      })
    },
  }
}

/**
 * Reuse the canonical declarations, with the React renderer types substituted at
 * the root of their dependency graph. Mirror only declarations reachable from
 * the markup entry so the existing ketjs-view declarations stay intact.
 * @param {string} stage
 */
function writeReactDeclarations(stage) {
  const output = join(stage, 'react')
  // The island declarations already reference the compiled mount API.
  const visited = new Set(['renderer.d.ts', 'islands.d.ts'])
  /** @param {string} relativePath @param {string} original */
  function visit(relativePath, original) {
    if (visited.has(relativePath)) return
    visited.add(relativePath)
    const declaration = readFileSync(original, 'utf8').replace(
      /(["'])(\.\.?\/[^"']+)\.(?:tsx?|js)\1/g,
      (_, quote, specifier) => {
        // The entry source sits one level deeper than the rest of the source graph.
        const mirrored = relativePath === 'index.d.ts' ? specifier.replace(/^\.\.\//, './') : specifier
        visit(
          join(dirname(relativePath), `${mirrored}.d.ts`),
          resolve(dirname(original), `${specifier}.d.ts`),
        )
        return `${quote}${mirrored}.js${quote}`
      },
    )
    if (/^(?!import type )[^\n]*['"]@ketvietlab\/ketjs-view/mu.test(declaration)) {
      throw new Error(`React declaration ${relativePath} references ketjs-view`)
    }
    const path = join(output, relativePath)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, declaration)
  }
  visit('index.d.ts', join(output, 'index.d.ts'))
}

/** @param {string} stage */
export async function buildDesignSystemReact(stage) {
  const entry = join(stage, 'react/index.js')
  const { metafile, outputFiles } = await build({
    entryPoints: [join(sourceRoot, 'react/index.ts')],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    jsx: 'automatic',
    jsxImportSource: '@ketvietlab/ketjs-view',
    external: ['react', 'react/*'],
    minify: true,
    outfile: entry,
    metafile: true,
    write: false,
    plugins: [reactMarkup, externalReactIslands('./islands.js')],
  })
  const ketjs = Object.keys(metafile.inputs).filter((path) => path.includes('/@ketvietlab/ketjs-view/'))
  if (ketjs.length) throw new Error(`React entry includes ketjs-view: ${ketjs.join(', ')}`)
  // The bundle replaces the JavaScript emitted by TypeScript for this entry.
  for (const file of readdirSync(dirname(entry))) {
    if (file === 'islands.js' || file === 'islands.js.map') continue
    if (file.endsWith('.js') || file.endsWith('.js.map')) rmSync(join(dirname(entry), file))
  }
  // The table shim is internal to the bundle and has no public declaration.
  rmSync(join(dirname(entry), 'table-state.d.ts'))
  writeReactDeclarations(stage)
  const [bundle] = outputFiles
  writeFileSync(entry, bundle.contents)
  // A consumer of only markup can drop the standalone island module and its runtime.
  writeFileSync(join(dirname(entry), 'package.json'), '{"type":"module","sideEffects":["./index.js"]}\n')
  const cssTree = dirname(require.resolve('css-tree/package.json'))
  copyFileSync(join(cssTree, 'LICENSE'), join(dirname(entry), 'CSS-TREE-LICENSE.txt'))
  console.log(
    `React markup bundle: ${bundle.contents.length} bytes, ${gzipSync(bundle.contents).length} gzip (islands compiled separately)`,
  )
}
