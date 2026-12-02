import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'

const cwd = fileURLToPath(new URL('.', import.meta.url))
const defaults = {
  absWorkingDir: cwd,
  bundle: true,
  format: 'esm',
  jsx: 'automatic',
  jsxImportSource: '@ketvietlab/ketjs-view',
  write: false,
}

// Keep neutral glyph data outside the private React build so the final bundler can share it.
const glyphs = fileURLToPath(
  new URL('../../packages/faifo-design/src/primitives/icon/porto-faifo.generated.ts', import.meta.url),
)

const [reactSpecimens] = (
  await build({
    ...defaults,
    entryPoints: ['specimens.tsx'],
    jsxImportSource: 'faifo-spike',
    tsconfigRaw: { compilerOptions: {} },
    external: ['react', 'react/*'],
    plugins: [
      {
        name: 'react-adapter',
        setup(build) {
          build.onResolve({ filter: /^\.\/porto-faifo\.generated\.ts$/ }, () => ({
            path: 'spike:glyphs',
            external: true,
          }))
          build.onResolve({ filter: /^(faifo-spike\/jsx-runtime|@ketvietlab\/ketjs-view)$/ }, () => ({
            path: fileURLToPath(new URL('adapter.mjs', import.meta.url)),
          }))
        },
      },
    ],
  })
).outputFiles

async function entry(contents, options = {}) {
  return build({
    ...defaults,
    stdin: { contents, resolveDir: cwd },
    plugins: [
      {
        name: 'react-specimens',
        setup(build) {
          build.onResolve({ filter: /^spike:glyphs$/ }, () => ({ path: glyphs }))
          build.onResolve({ filter: /^spike:react$/ }, () => ({ path: 'react', namespace: 'spike' }))
          build.onLoad({ filter: /.*/, namespace: 'spike' }, () => ({
            contents: reactSpecimens.text,
            resolveDir: cwd,
          }))
        },
      },
    ],
    ...options,
  })
}

await mkdir(new URL('dist/', import.meta.url), { recursive: true })
const {
  outputFiles: [nodeEntry],
} = await entry(await readFile(new URL('verify.mjs', import.meta.url), 'utf8'), {
  platform: 'node',
  external: ['react', 'react/*', 'react-dom', 'react-dom/*', 'jsdom'],
})
const checks = new URL('dist/verify.mjs', import.meta.url)
await writeFile(checks, nodeEntry.contents)
await import(checks.href)

const vanilla = "export { renderSpecimens } from './vanilla.ts'"
const react = "export { specimens } from 'spike:react'"
const wrapped = `${react}; export { LightboxHost } from './lightbox-host.ts'`
const mount = "export { createRoot } from 'react-dom/client'"
const rows = {}
for (const [name, body, external] of [
  ['Vanilla string', vanilla, []],
  ['React markup, existing React host', react, ['react', 'react/*']],
  ['React markup + Lightbox, existing React host', wrapped, ['react', 'react/*']],
  ['React markup, standalone client', `${react}; ${mount}`, []],
  ['React markup + Lightbox, standalone client', `${wrapped}; ${mount}`, []],
]) {
  const {
    outputFiles: [bundle],
    metafile,
  } = await entry(body, {
    platform: 'browser',
    target: 'es2022',
    minify: true,
    metafile: true,
    legalComments: 'none',
    external,
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  const [output] = Object.values(metafile.outputs)
  const ketjsView = Object.entries(output.inputs).reduce(
    (bytes, [path, input]) => bytes + (path.includes('/@ketvietlab/ketjs-view/') ? input.bytesInOutput : 0),
    0,
  )
  rows[name] = {
    minified: bundle.contents.length,
    gzip: gzipSync(bundle.contents, { level: 9 }).length,
    ketjsView,
  }
}
console.table(rows)
