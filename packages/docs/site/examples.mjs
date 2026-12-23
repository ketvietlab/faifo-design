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
  description:
    'Try interactive scenarios on ketjs-view, Vanilla and React. Choose the platform that matches your project, then open a scenario to run it and read its source.',
}

const scenarios = [
  {
    id: 'form',
    title: 'Record form',
    description: 'Use this project form when people need to enter and check several details before saving.',
    guide: {
      whatYouWillSee:
        'The form asks for a project name, contact email, owner and due date. A confirmation appears below it after a successful submission.',
      tryIt: [
        'Enter a project name, leave Contact email blank and select Save project to see the required-field message.',
        'Enter a valid email address, choose an owner and pick a due date.',
        'Select Save project again and look for the confirmation below the form.',
      ],
      components: [
        { name: 'RecordForm', slug: 'record-form' },
        { name: 'Stack', slug: 'layout' },
      ],
    },
  },
  {
    id: 'list',
    title: 'Searchable list',
    description:
      'Use this searchable project list when people need to find records by name, owner or status.',
    guide: {
      whatYouWillSee:
        'A search box and status filters sit above a table with each project’s name, owner, status and due date. In ketjs-view, Export projects shows a demo notification below the table.',
      tryIt: [
        'Type Alex in Search projects to see projects owned by Alex Chen.',
        'Open the search options and turn on Done to narrow the results to Support portal.',
        'Remove the search and filter to show all projects again.',
      ],
      components: [
        { name: 'SearchFilter', slug: 'search-filter' },
        { name: 'FaifoTable', slug: 'faifo-table' },
        { name: 'Stack', slug: 'layout' },
        { name: 'Button', slug: 'button', platform: 'ketjs-view' },
        { name: 'ToastRegion', slug: 'toast', platform: 'ketjs-view' },
      ],
    },
  },
  {
    id: 'islands',
    title: 'Image viewer and owner picker',
    description:
      'Use these interactive controls when people need to inspect project images or choose a project owner.',
    guide: {
      whatYouWillSee:
        'A gallery opens images at a larger size, and an owner picker shows the person you select.',
      explanation:
        'An island is a part of a page with its own behavior and state, such as which image is open. It can be attached to a static HTML page and cleans up its event listeners when removed.',
      tryIt: [
        'Open a gallery image, move to the next image and close the viewer.',
        'Open the owner picker, search for Alex and select Alex Chen.',
        'Search for a new name such as Morgan Lee and select the Create option to try the creation flow.',
      ],
      components: [
        { name: 'Lightbox', slug: 'media' },
        { name: 'RelationSelect', slug: 'relation-picker' },
        { name: 'Section', slug: 'surface' },
        { name: 'Stack', slug: 'layout' },
        { name: 'ToastRegion', slug: 'toast' },
      ],
    },
  },
  {
    id: 'room-plan',
    title: 'Room plan',
    description:
      'Use this timeline when people need to see which resources are taken, by whom and for how long.',
    guide: {
      whatYouWillSee:
        'A hotel with 320 rooms down the side and six weeks across. Each bar is a stay, from the afternoon it arrives to the morning it leaves, and two rows under the dates count free rooms and arrivals without a room.',
      tryIt: [
        'Scroll the plan: the dates and room numbers stay, and the floor menu names the floor at the top.',
        'Press Tab until a bar or a free night has focus, move with the arrow keys and press Enter on a bar to open its summary.',
        'Choose 7 days, a room type or Free tonight, or search for Alex, and see the rows and totals follow.',
      ],
      components: [
        { name: 'TimelineBoard', slug: 'timeline-board' },
        { name: 'ListChrome', slug: 'list-page' },
        { name: 'Peek', slug: 'peek' },
      ],
    },
  },
  {
    id: 'todo',
    title: 'Todo list',
    description: 'Use this list to add tasks, track their completion and remove them.',
    guide: {
      whatYouWillSee:
        'Three tasks, one already completed, appear with a count of active tasks. The list resets when you reload the preview.',
      tryIt: [
        'Select Add task with a blank title to see the field error, then enter a title and add the task.',
        'Check off a task and switch between All, Active and Completed to see how the list and count respond.',
        'Delete a task or select Clear completed to remove all finished tasks.',
      ],
      components: [
        { name: 'Field', slug: 'field' },
        { name: 'Checkbox', slug: 'field' },
        { name: 'Button', slug: 'button' },
        { name: 'ActionGroup', slug: 'button' },
        { name: 'EmptyState', slug: 'empty-state' },
      ],
    },
  },
]

export const examplePlatforms = [
  {
    id: 'ketjs-view',
    title: 'ketjs-view',
    description:
      'Use ketjs-view when you render HTML on the server and want parts of the page to update as people interact with them. These examples use signals, stores and form sessions. The same scenarios use HTML strings and standalone mounts in Vanilla, and React state and component wrappers in React.',
  },
  {
    id: 'vanilla',
    title: 'Vanilla',
    description: 'Use Vanilla when your project uses plain HTML and JavaScript without a framework.',
  },
  { id: 'react', title: 'React', description: 'Use React when you already have a React application.' },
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
    jsxImportSource: platform === 'react' ? 'react' : '@faifoapp/ketjs-view',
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
  <link rel="icon" href="/_generated/brand/faifo-design-mark-96.png" type="image/png">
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
