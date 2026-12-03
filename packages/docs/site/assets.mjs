// Prepares the files the pages link to but ket-view does not build: the search index,
// brand images and, when the site has a public address, the sitemap. Files are rewritten only when they change, so the development
// watcher does not rebuild in a loop.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { buildSync } from 'esbuild'
import { packageRoot } from './api.mjs'
import { cssApiExamples } from './css-api.mjs'
import { buildExample, examplesIndex } from './examples.mjs'
import { docsRoot, origin } from './site-data.mjs'

const generated = join(docsRoot, 'public/_generated')

/** @param {string} path @param {string | Uint8Array} value */
const writeChanged = (path, value) => {
  mkdirSync(dirname(path), { recursive: true })
  const next = typeof value === 'string' ? Buffer.from(value) : Buffer.from(value)
  if (existsSync(path) && readFileSync(path).equals(next)) return
  writeFileSync(path, next)
}

/**
 * @param {ReturnType<typeof import('./site-data.mjs').loadSite>} site
 * @param {ReturnType<typeof import('./examples.mjs').loadExamples>} examples
 */
export function prepareAssets(site, examples) {
  // The pages import the package the way a consumer does, through its built entry points.
  if (!existsSync(join(packageRoot, 'dist/runtime/index.js')))
    throw new Error(
      'packages/faifo-design/dist is missing. Run `npm run build` at the repository root first.',
    )
  const renderer = buildSync({
    stdin: {
      contents: "export { default } from 'mermaid'",
      resolveDir: docsRoot,
    },
    bundle: true,
    format: 'esm',
    minify: true,
    write: false,
  })
  writeChanged(join(generated, 'mermaid.js'), renderer.outputFiles[0].contents)
  for (const name of ['faifo-design-mark-96.png', 'faifo-design-mark.png'])
    writeChanged(join(generated, 'brand', name), readFileSync(join(packageRoot, 'src/brand', name)))

  for (const platform of examples) {
    for (const scenario of platform.scenarios) {
      if (!scenario.example) {
        rmSync(join(generated, 'examples', platform.id, scenario.id), { recursive: true, force: true })
        continue
      }
      for (const file of buildExample(
        scenario.example,
        platform.id,
        `${scenario.title} in ${platform.title}`,
        join(docsRoot, 'public'),
      ))
        writeChanged(file.path, file.contents)
    }
  }

  for (const { id, title, example } of cssApiExamples()) {
    for (const file of buildExample(example, id, `CSS API card in ${title}`, join(docsRoot, 'public')))
      writeChanged(file.path, file.contents)
  }

  const pages = [
    ...[examplesIndex, ...examples.flatMap((platform) => [platform, ...platform.scenarios])].map((page) => ({
      ...page,
      section: 'Examples',
      keywords: [],
    })),
    ...site.design.map((page) => ({
      ...page,
      section: 'Design',
      keywords: page.toc.map((item) => item.title),
    })),
    ...site.develop.map((page) => ({
      ...page,
      section: 'Develop',
      keywords: page.toc.map((item) => item.title),
    })),
    ...site.components.map((page) => ({
      ...page,
      section: page.category,
      keywords: page.entries.map((entry) => entry.name),
    })),
  ]
  writeChanged(
    join(docsRoot, 'public/search-index.json'),
    JSON.stringify(
      pages.map((page) => ({
        title: page.title,
        description: page.description,
        route: page.route,
        section: page.section,
        keywords: page.keywords.join(' '),
      })),
    ),
  )
  if (origin) {
    const routes = ['/', '/components/', '/changelog/', ...pages.map((page) => page.route)]
    writeChanged(
      join(docsRoot, 'public/sitemap.xml'),
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((route) => `<url><loc>${origin}${route}</loc></url>`).join('')}</urlset>\n`,
    )
    writeChanged(
      join(docsRoot, 'public/robots.txt'),
      `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`,
    )
  }
}
