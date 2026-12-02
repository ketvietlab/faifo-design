// Runs after `ket-view build`: writes what a static host needs beside the pages.
//
// A host answers an address without a page with the nearest `404.html`, which is the
// convention Cloudflare Workers static assets, GitHub Pages and others share. The site's
// page for that is built as a directory like every other page (404/index.html), so it is
// copied to where hosts look. Its links are absolute, so it reads the same from any path.
import { copyFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const dist = join(process.cwd(), 'dist')
const page = join(dist, '404/index.html')
if (!existsSync(page)) {
  console.error('dist/404/index.html is missing: run `ket-view build` first.')
  process.exit(1)
}
copyFileSync(page, join(dist, '404.html'))
