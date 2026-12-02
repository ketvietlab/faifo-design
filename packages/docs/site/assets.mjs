// Prepares the files the pages link to but ket-view does not build: the search index,
// the bundled design-system runtime, brand images and, when the site has a public
// address, the sitemap. Files are rewritten only when they change, so the development
// watcher does not rebuild in a loop.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { buildSync } from 'esbuild'
import { packageRoot } from './api.mjs'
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
 */
export function prepareAssets(site) {
  const runtime = join(packageRoot, 'dist/runtime/auto.js')
  if (!existsSync(runtime))
    throw new Error(
      'packages/faifo-design/dist is missing. Run `npm run build` at the repository root first.',
    )
  // Server-rendered examples get their behaviour from the package's own runtime.
  const bundle = buildSync({
    entryPoints: [runtime],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    write: false,
    logLevel: 'silent',
  })
  writeChanged(
    join(generated, 'faifo-design-runtime.js'),
    /** @type {Uint8Array} */ (bundle.outputFiles[0]?.contents),
  )
  for (const name of ['faifo-design-mark-96.png', 'faifo-design-mark.png'])
    writeChanged(join(generated, 'brand', name), readFileSync(join(packageRoot, 'src/brand', name)))

  const pages = [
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
