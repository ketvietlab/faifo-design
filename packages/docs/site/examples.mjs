// Scenario source is shared by the code panel and the browser build.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { buildSync } from 'esbuild'
import { repositoryRoot } from './api.mjs'
import { compileMarkdown, escapeHtml, highlight } from './markdown.mjs'

const sourceRoot = join(repositoryRoot, 'examples')
const contentRoot = join(repositoryRoot, 'packages/docs/content/examples')
const entryNames = ['entry.tsx', 'entry.ts', 'entry.jsx', 'entry.js']
const languages = new Map([
  ['.ts', 'typescript'],
  ['.tsx', 'tsx'],
  ['.js', 'javascript'],
  ['.jsx', 'tsx'],
  ['.css', 'css'],
  ['.html', 'html'],
  ['.json', 'json'],
  ['.md', 'markdown'],
])

export const examplesIndex = {
  route: '/examples/',
  title: 'Examples',
  description: 'Compare the same form, list and interactive controls across three platforms.',
}

const scenarios = [
  { id: 'form', title: 'Record form', description: 'Edit a record, validate its fields and submit it.' },
  {
    id: 'list',
    title: 'Searchable list',
    description: 'Filter records with SearchFilter and display them in FaifoTable.',
  },
  {
    id: 'islands',
    title: 'Interactive islands',
    description: 'Open a Lightbox and choose a record with RelationSelect.',
  },
]

export const examplePlatforms = [
  {
    id: 'ketjs-view',
    title: 'ketjs-view',
    description:
      'Mount Faifo Design with ketjs-view signals, stores and form sessions. The same scenarios use HTML strings and standalone mounts in Vanilla, and React state and component wrappers in React.',
  },
  {
    id: 'vanilla',
    title: 'Vanilla',
    description: 'Render HTML strings and attach the Faifo Design runtime.',
  },
  { id: 'react', title: 'React', description: 'Compose Faifo Design components in a React application.' },
].map((platform) => {
  const route = `${examplesIndex.route}${platform.id}/`
  return {
    ...platform,
    route,
    scenarios: scenarios.map((scenario) => ({ ...scenario, route: `${route}${scenario.id}/` })),
  }
})

/** @param {string} directory @returns {string[]} */
function sourcePaths(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((item) => {
    if (item.name.startsWith('.') || item.name === 'node_modules') return []
    const path = join(directory, item.name)
    if (item.isDirectory()) return sourcePaths(path)
    return item.isFile() && languages.has(extname(path)) ? [path] : []
  })
}

/** @param {string} platform @param {string} scenario @param {string} [root] */
export function readExample(platform, scenario, root = sourceRoot) {
  const directory = join(root, platform, scenario)
  const entries = entryNames.map((name) => join(directory, name)).filter(existsSync)
  if (entries.length > 1) throw new Error(`${directory}: use one browser entry file.`)
  const [entry] = entries
  if (!entry) return null
  const files = sourcePaths(directory)
    .filter((path) => path !== entry)
    .sort()
  return {
    entry,
    files: [entry, ...files].map((path) => ({
      name: relative(directory, path),
      html: highlight(readFileSync(path, 'utf8'), languages.get(extname(path))),
    })),
    frame: `/_generated/examples/${platform}/${scenario}/preview.html`,
  }
}

/** @param {string} platform @param {string} scenario */
function readScenarioNotes(platform, scenario) {
  const path = join(contentRoot, platform, `${scenario}.md`)
  return existsSync(path) ? compileMarkdown(readFileSync(path, 'utf8'), { label: path }).html : null
}

export function loadExamples() {
  return examplePlatforms.map((platform) => ({
    ...platform,
    scenarios: platform.scenarios.map((scenario) => ({
      ...scenario,
      example: readExample(platform.id, scenario.id),
      notesHtml: readScenarioNotes(platform.id, scenario.id),
    })),
  }))
}

/**
 * @param {NonNullable<ReturnType<typeof readExample>>} example
 * @param {string} platform
 * @param {string} title
 * @param {string} publicDirectory
 */
export function buildExample(example, platform, title, publicDirectory) {
  const directory = join(publicDirectory, example.frame, '..')
  const { outputFiles } = buildSync({
    entryPoints: [example.entry],
    outfile: join(directory, 'preview.js'),
    nodePaths: [join(publicDirectory, '../node_modules')],
    bundle: true,
    write: false,
    minify: true,
    format: 'esm',
    target: 'es2022',
    jsx: 'automatic',
    jsxImportSource: platform === 'react' ? 'react' : '@ketvietlab/ketjs-view',
    assetNames: 'assets/[hash]',
    loader: { '.woff2': 'file', '.png': 'file', '.jpg': 'file', '.svg': 'file', '.webp': 'file' },
  })
  if (!outputFiles.some((file) => file.path === join(directory, 'preview.css')))
    throw new Error(`${example.entry}: import faifo-design/styles.css in the browser entry.`)

  const frame = `<!doctype html>
<html lang="en" data-faifo-design>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <script src="/theme-init.js"></script>
  <link rel="icon" href="/_generated/brand/faifo-design-mark-96.png" type="image/png">
  <link rel="stylesheet" href="${example.frame.replace(/\.html$/u, '.css')}">
  <style>body { padding: var(--faifo-space-4); background: var(--faifo-page-bg); color: var(--faifo-text-main); }</style>
  <script type="module" src="${example.frame.replace(/\.html$/u, '.js')}"></script>
</head>
<body><main id="example-root"></main></body>
</html>
`
  return [
    ...outputFiles.map(({ path, contents }) => ({ path, contents })),
    {
      path: join(publicDirectory, example.frame),
      contents: frame,
    },
  ]
}
