// Runs after `ket-view build`: reads the built site as a visitor's browser would and
// fails on a link that leads nowhere, a fragment no element answers, a missing asset,
// a page that lost its content, or a page navigation could not replace in place.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const dist = join(process.cwd(), 'dist')
if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/index.html is missing: run `ket-view build` first.')
  process.exit(1)
}

/** @param {string} directory @returns {string[]} */
const htmlFiles = (directory) =>
  readdirSync(directory).flatMap((name) => {
    const path = join(directory, name)
    if (statSync(path).isDirectory()) return htmlFiles(path)
    return name === 'index.html' ? [path] : []
  })

const routeOf = (/** @type {string} */ file) =>
  `/${file.slice(dist.length + 1).replace(/index\.html$/u, '')}`.replace(/\\/gu, '/')

/** @type {Map<string, { html: string, ids: Set<string> }>} */
const pages = new Map()
for (const file of htmlFiles(dist)) {
  const html = readFileSync(file, 'utf8')
  // Escaped attribute values hold examples of markup, not elements of this page.
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/gu)].map((match) => /** @type {string} */ (match[1])))
  pages.set(routeOf(file), { html, ids })
}

/** @type {string[]} */
const problems = []
const decode = (/** @type {string} */ value) => value.replaceAll('&amp;', '&').replaceAll('&quot;', '"')

for (const [route, page] of pages) {
  if (!/<h1[\s>]/u.test(page.html)) problems.push(`${route}: no h1`)
  if (!/<main[\s>]/u.test(page.html)) problems.push(`${route}: no main landmark`)
  const duplicate = [...page.html.matchAll(/\sid="([^"]+)"/gu)]
    .map((match) => /** @type {string} */ (match[1]))
    .filter((id, index, all) => all.indexOf(id) !== index && /^(?:api|type|example|main|site)-?/u.test(id))
  for (const id of new Set(duplicate)) problems.push(`${route}: the id "${id}" is used twice`)

  // Links and sources the site itself wrote. Markup inside an example stage belongs to
  // the specimen, which links to places of its own imaginary application.
  const own = page.html.replace(/<div class="demo-stage"[^>]*>[\s\S]*?<details class="demo-code">/gu, '')
  for (const match of own.matchAll(/\s(?:href|src)="([^"]+)"/gu)) {
    const target = decode(/** @type {string} */ (match[1]))
    if (/^(?:https?:|mailto:|data:|#$)/u.test(target)) continue
    if (target.startsWith('#')) {
      if (!page.ids.has(decodeURIComponent(target.slice(1))))
        problems.push(`${route}: no element answers ${target}`)
      continue
    }
    if (!target.startsWith('/')) {
      problems.push(`${route}: "${target}" is not an absolute site path`)
      continue
    }
    const [address = '', fragment] = target.split('#')
    // A query is read by the page it is sent to; the page is what must exist.
    const path = address.split('?')[0] ?? ''
    if (path.endsWith('/')) {
      const destination = pages.get(path)
      if (!destination) problems.push(`${route}: links to ${path}, which is not a page`)
      else if (fragment && !destination.ids.has(decodeURIComponent(fragment)))
        problems.push(`${route}: ${path} has no element "${fragment}"`)
    } else if (!existsSync(join(dist, path))) problems.push(`${route}: the file ${path} is missing`)
  }
}

// What navigation without a document load relies on in every page: the regions it
// replaces, the one island that runs it, and example islands left for that island to
// start. A live host in an example would be hydrated by the page and never disposed.
for (const [route, page] of pages) {
  if (route.startsWith('/demo/')) {
    // The demo application is framed by the home page and has an island of its own.
    const runtimes = page.html.match(/<div data-ket-island="" data-island="demo-app"/gu) ?? []
    if (runtimes.length !== 1) problems.push(`${route}: expected one demo island, found ${runtimes.length}`)
    if (/class="site"/u.test(page.html)) problems.push(`${route}: the demo is inside the site shell`)
    // No control of the demo may be silent: a command it cannot carry out is a sample
    // command, which the demo island answers with a notice (site/demo-runtime.tsx).
    for (const button of page.html.match(/<button[^>]*data-ui="action"[^>]*type="button"[^>]*>/gu) ?? [])
      if (!/\sname="demo-command"/u.test(button) || !/\svalue="[^"]+"/u.test(button))
        problems.push(`${route}: a button of the demo does nothing when pressed: ${button}`)
    continue
  }
  if (!/<div class="site"[^>]*>/u.test(page.html) || !/<div class="site-body">/u.test(page.html))
    problems.push(`${route}: the site and site-body regions are missing`)
  const apps = page.html.match(/<div data-ket-island="" data-island="site-app"/gu) ?? []
  if (apps.length !== 1) problems.push(`${route}: expected one application island, found ${apps.length}`)
  const live = page.html.match(/<ket-island\b|<div data-ket-island="" data-island="(?!site-app")/u)
  if (live) problems.push(`${route}: an example island is not deferred to the application island`)
  if (!/<link rel="stylesheet" href="\/assets\/[^"]+\.css">/u.test(page.html))
    problems.push(`${route}: no stylesheet to recognise the build by`)
}

for (const required of ['/', '/design/', '/develop/', '/components/', '/changelog/', '/404/', '/demo/'])
  if (!pages.has(required)) problems.push(`the page ${required} was not built`)

// What the static host relies on (wrangler.jsonc): the page it answers an unknown address
// with, and asset names it serves as they are asked for.
const notFound = join(dist, '404.html')
if (!existsSync(notFound)) problems.push('404.html is missing: the host has no page for an unknown address')
else if (readFileSync(notFound, 'utf8') !== pages.get('/404/')?.html)
  problems.push('404.html is not the page built at /404/')
// That page is also served at /404/ with status 200, where a search engine would take it
// for a page of the site.
const notFoundHtml = pages.get('/404/')?.html ?? ''
if (!/<meta name="robots" content="noindex">/u.test(notFoundHtml))
  problems.push('/404/ does not ask search engines to leave it out (robots noindex)')
if (/<link rel="canonical"/u.test(notFoundHtml)) problems.push('/404/ names a canonical address')
// A browser asks for "[" and "," as written, and the host redirects that address to the
// encoded one: a request more for every reader.
for (const name of readdirSync(join(dist, 'assets')))
  if (/[^A-Za-z0-9._-]/u.test(name))
    problems.push(`/assets/${name} has a character a host answers with a redirect; rename the source file`)

if (problems.length) {
  console.error(`The built site has ${problems.length} problem${problems.length === 1 ? '' : 's'}:`)
  for (const problem of problems.slice(0, 80)) console.error(`- ${problem}`)
  process.exit(1)
}
console.log(
  `Verified ${pages.size} pages: links, fragments, assets, landmarks, navigation regions and host files.`,
)
