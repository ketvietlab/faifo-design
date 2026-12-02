// Runs after `ket-view build`: reads the built site as a visitor's browser would and
// fails on a link that leads nowhere, a fragment no element answers, a missing asset,
// or a page that lost its content.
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
  const own = page.html
    .replace(/<div class="demo-stage">[\s\S]*?<details class="demo-code">/gu, '')
    .replace(/<div class="hero-stage"[\s\S]*?<\/section>/u, '')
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
    const [path = '', fragment] = target.split('#')
    if (path.endsWith('/')) {
      const destination = pages.get(path)
      if (!destination) problems.push(`${route}: links to ${path}, which is not a page`)
      else if (fragment && !destination.ids.has(decodeURIComponent(fragment)))
        problems.push(`${route}: ${path} has no element "${fragment}"`)
    } else if (!existsSync(join(dist, path))) problems.push(`${route}: the file ${path} is missing`)
  }
}

for (const required of ['/', '/design/', '/develop/', '/components/', '/changelog/', '/404/'])
  if (!pages.has(required)) problems.push(`the page ${required} was not built`)

if (problems.length) {
  console.error(`The built site has ${problems.length} problem${problems.length === 1 ? '' : 's'}:`)
  for (const problem of problems.slice(0, 80)) console.error(`- ${problem}`)
  process.exit(1)
}
console.log(`Verified ${pages.size} pages: links, fragments, assets and landmarks.`)
