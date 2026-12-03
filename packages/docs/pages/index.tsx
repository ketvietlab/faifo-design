// File: packages/docs/pages/index.tsx
import { definePages } from '@ketvietlab/ketjs-view-tools'
import { prepareAssets } from '../site/assets.mjs'
import { loadExamples } from '../site/examples.mjs'
import { demoPages } from '../site/demo-app.tsx'
import {
  articlePage,
  changelogPage,
  componentPage,
  componentsOverview,
  examplePages,
  homePage,
  notFoundPage,
  typeLinks,
} from '../site/pages.tsx'
import { loadSite } from '../site/site-data.mjs'

const site = loadSite()
// A gap is a build failure: an export without a page, a specimen nobody shows, a
// placeholder that names nothing.
if (site.problems.length)
  throw new Error(
    `The documentation is incomplete:\n${site.problems.map((problem) => `- ${problem}`).join('\n')}`,
  )
const examples = loadExamples()
prepareAssets(site, examples)
const links = typeLinks(site)

export default definePages([
  homePage(site),
  ...site.design.map((page) => articlePage(site, page)),
  ...site.develop.map((page) => articlePage(site, page)),
  componentsOverview(site),
  ...site.components.map((page) => componentPage(site, page, links)),
  ...examplePages(site, examples),
  changelogPage(site),
  notFoundPage(site),
  ...demoPages(),
])
