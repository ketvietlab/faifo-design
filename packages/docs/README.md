# Faifo Design documentation

The documentation site of Faifo Design: a static site built with native ketjs-view TSX, Markdown
content and `ket-view build`. Its deployment artifact is `dist/`; it needs no application server.

It has three sections, the way component libraries usually arrange them:

- **Design**: the values of the system and its foundations (colour, type, spacing, elevation,
  icons, layout rules, accessibility, the token reference).
- **Develop**: installation, ketjs-view usage, theming, the runtime, the `data-ui` contract,
  the KetAtlas adapter, the agent skill, migration and contributing.
- **Components**: one page per component family, with when to use it, live examples and their
  source, the contract text from the package README, the API and the hooks.

## Commands

The site renders the package from `packages/faifo-design/dist`, so build the package first.

```bash
# Run from: repository root
npm ci
npm run build         # packages/faifo-design/dist
npm run docs:dev      # build, watch and serve at http://127.0.0.1:3710
npm run docs:check    # type-check, pages and island registration
npm run docs:test     # the extractors, the content model and search
npm run docs:build    # write dist/, then verify links, fragments and assets
npm run docs:preview  # serve the built dist/
```

`dist/` is the whole site: any static host that serves directory indexes at the root of a domain
(`base` is `/`) can publish it. The build also writes `404.html` at the root, the page hosts answer
an unknown address with. Set `FAIFO_DOCS_ORIGIN` to the public address at build time to get
canonical links, `sitemap.xml` and `robots.txt`.

## Deployment

The site's address is <https://design.faifo.app>. Production is the Cloudflare Worker
`faifo-design-docs`, which serves `dist/` as static assets and has no code of its own. [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)
builds it from this repository with `main` as its production branch, so the site documents
released code and follows a release merge. A build reports a `Workers Builds: faifo-design-docs`
check on the commit it built.

In **Workers & Pages → Create application**, connect `ketvietlab/faifo-design` to a Worker. The
form opens with Cloudflare's defaults; replace them with these.

| Field | Value |
| --- | --- |
| Project name | `faifo-design-docs`, the `name` in the Wrangler configuration |
| Build command | `npm ci --ignore-scripts && npm run build && npm run docs:check && npm run docs:build` |
| Deploy command | `npx --yes wrangler@4.168.0 deploy --config packages/docs/wrangler.jsonc` |
| Preview command | The default; it never runs while preview builds are off |
| Enable Preview builds | Off |
| Protect with Cloudflare Access | Off |
| Path (root directory), under **Advanced settings** | `/`, the repository root |

The root directory is the repository root because the site is a workspace that renders the
package from its build: `npm run build` writes `packages/faifo-design/dist` before the site is
built. Under **Advanced settings**, add these build variables:

| Variable | Value |
| --- | --- |
| `NODE_VERSION` | `26.13.1` |
| `SKIP_DEPENDENCY_INSTALL` | `true` (the build command installs) |
| `FAIFO_DOCS_ORIGIN` | `https://design.faifo.app` |

All dependencies are public; the build needs no token of its own. The API token the form asks
for is the one Cloudflare deploys with: let it create one for this Worker.

Once the Worker exists, check under **Settings → Build** that **Git branch** is `main`. The
repository's default branch is `integration`, which must not be what the public site shows.

[The Wrangler configuration](wrangler.jsonc) serves `dist/` with canonical directory addresses
(`/design` redirects to `/design/`) and answers an unknown address with `404.html` and status
404. Every response keeps the host's default caching: stored, and revalidated by its `ETag` on
each use. There is no `_headers` rule that keeps `/assets/` for good, because the host would put
the same header on the 404 it answers for a name under `/assets/` that is gone.
`compatibility_date` must be a date the pinned Wrangler knows: raise the two together.

After the first deployment, add `design.faifo.app` under **Settings → Domains & Routes → Add →
Custom Domain**. The `faifo.app` zone must be in the same Cloudflare account, and the name must
not already have a CNAME record. `FAIFO_DOCS_ORIGIN` only writes the address into canonical
links, `sitemap.xml` and `robots.txt`, so it can be set before the domain answers.

To rebuild without a new commit, create a **Deploy Hook** for `main` in the Worker's build
settings and save its address as the GitHub Actions repository secret
`FAIFO_DESIGN_DOCS_DEPLOY_HOOK`. Then run
[Rebuild documentation site](../../.github/workflows/rebuild-docs.yml) on `main` from the Actions
tab. The hook address needs no other credential, so keep it secret and recreate it if it leaks.
The site is built from this repository's source and not from the published package, so an npm
release needs no rebuild of its own.

To try the host's behaviour locally, with the pages built:

```bash
# Run from: repository root
npx --yes wrangler@4.168.0 dev --config packages/docs/wrangler.jsonc
```

## What is written and what is generated

| Part of a page | Comes from |
| --- | --- |
| Prose: introductions, when to use, guides | Markdown under `content/` |
| Contract text | Sections of `packages/faifo-design/README.md`, quoted by title |
| Examples | Specimens of the package catalogue (`src/catalogue/specimens.tsx`), rendered live |
| Example code | The same specimen's `render` body, with its imports and fixtures |
| API tables | The package source, read with the TypeScript checker |
| Hooks | The `HOOKS` each component module exports |
| Token tables, icon gallery | `foundations/tokens.css` and the generated symbol set |
| Changelog | `packages/faifo-design/CHANGELOG.md` |

Because the generated parts are read from source at build time, they cannot drift from the code
and cannot be edited here. To change an API description, change its JSDoc; to change an example,
change the specimen.

## Completeness is a build failure

`site/site-data.mjs` reports, and `pages/index.tsx` refuses to build with:

- a public export that no component page documents, or that two pages document;
- a catalogue specimen that no page shows;
- a page that names a specimen, a source module, an export or a README section that does not exist.

After the build, `site/verify.mjs` reads `dist/` and fails on a link to a page that was not
built, a fragment no element answers, a missing asset, a duplicated anchor, a page without a
heading, a page navigation could not replace in place (no site regions, no application island,
an example island that is not deferred to it) and a button of the demo application that does
nothing when pressed. It also checks what the host relies on: `404.html` is the page built at
`/404/`, that page asks search engines to leave it out, and no name under `/assets/` holds a
character the host answers with a redirect.

## Content

- `content/design/*.md` and `content/develop/*.md`: frontmatter `title`, `description`, `group`
  (the sidebar heading) and `order`.
- `content/components/*.md`: frontmatter `title`, `description`, `category`, `order`, and:
  - `sources`: the package modules whose exports the page documents, as they appear in
    `src/index.ts` (`primitives/actions`, `interactions/faifo-grid`);
  - `only`: optional list of export names, when one module is split across pages;
  - `specimens`: catalogue specimens to render, as `group/example`;
  - `wide`: optional list of those specimens whose example may be wider than the article and
    take the whole main column, for a layout that needs room (an application shell);
  - `readme`: optional README section titles to quote under **Contract**.
- Placeholders on a line of their own: a README section, a token table (optionally one family)
  and the icon gallery. The pages under `content/design` show each form.
- `:::note[Title]` … `:::` and `:::warning[Title]` … `:::` are callouts.

## Rendering

- `pages/index.tsx` returns one `definePages()` collection; `site/pages.tsx` holds the views.
- `site/app.tsx` is the application island, the one part of the site that outlives a page. Its
  view is the header (navigation, search, theme, the phone drawer); its `mount` owns everything
  that runs in the browser: navigation between pages, the package runtime, the islands of the
  examples, copy buttons and the "On this page" marker. Everything else is static HTML.
- `site/navigation.ts` moves between pages without a document load: a click on a link of the
  site fetches the next document and replaces the title, the description and the body of the
  site in place, so the stylesheet, the fonts and the scripts stay loaded. Every page remains a
  complete document, so links work without script, and a document from another build (other
  stylesheet or script addresses) is loaded the ordinary way. History entries carry their scroll
  position.
- Examples that are islands in the catalogue (`FaifoGrid`, the picture grid) are registered in
  `ket-view.config.ts` and listed in `site/islands.ts`. `site/demos.tsx` renames their hosts to
  the kebab-case names the static builder takes and writes them as `<deferred-island>`, which the
  page-wide hydration skips: the application island turns them into hosts, starts them, and
  disposes them when the page changes. Other examples get their behaviour from the package
  runtime, which the application island attaches to each page.
- `site/demo-app.tsx` is the demo application the home page shows in a frame: a few screens
  under `/demo/`, built from the public components and outside the site shell. Its island
  (`site/demo-runtime.tsx`) attaches the runtime, follows the theme chosen on the site, filters
  a list for its search form and answers a sample command with a notice. A button that the demo
  cannot carry out carries `name={SAMPLE_COMMAND}` and the sentence to show as its `value`; the
  build fails on a demo button without one.
- `site/styles.css` imports the package stylesheet from source, so fonts are emitted as files,
  and styles the site with the same tokens. Its rules are class-scoped: they never select an
  element a component renders. It also imports the catalogue stylesheet, which the specimens'
  own helper markup needs; an example stage is marked `data-ui="catalogue-stage"` for it.

`typescript/unstable/sync` is the checker API of TypeScript 7. It is pinned by the lockfile and
`test/api.test.mjs` holds the shapes the extractor relies on, so an upgrade that changes them
fails the tests rather than the published reference.
