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

Publish the contents of `dist/` on a static host that serves directory indexes at the root of a
domain (`base` is `/`) and `404/index.html` for missing routes. Set `FAIFO_DOCS_ORIGIN` to the
public address at build time to get canonical links, `sitemap.xml` and `robots.txt`.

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
built, a fragment no element answers, a missing asset, a duplicated anchor or a page without a
heading.

## Content

- `content/design/*.md` and `content/develop/*.md`: frontmatter `title`, `description`, `group`
  (the sidebar heading) and `order`.
- `content/components/*.md`: frontmatter `title`, `description`, `category`, `order`, and:
  - `sources`: the package modules whose exports the page documents, as they appear in
    `src/index.ts` (`primitives/actions`, `interactions/faifo-grid`);
  - `only`: optional list of export names, when one module is split across pages;
  - `specimens`: catalogue specimens to render, as `group/example`;
  - `readme`: optional README section titles to quote under **Contract**.
- Placeholders on a line of their own: a README section, a token table (optionally one family)
  and the icon gallery. The pages under `content/design` show each form.
- `:::note[Title]` … `:::` and `:::warning[Title]` … `:::` are callouts.

## Rendering

- `pages/index.tsx` returns one `definePages()` collection; `site/pages.tsx` holds the views.
- `site/header.tsx` is the site's own island: navigation, search, theme, the phone drawer, copy
  buttons and the "On this page" marker. Everything else is static HTML.
- Examples that are islands in the catalogue (`FaifoGrid`, the picture grid) hydrate through the
  entries in `ket-view.config.ts`; `site/demos.tsx` renames their hosts to the kebab-case names
  the static builder takes. Other examples get their behaviour from the package runtime, bundled
  into `public/_generated/` by `site/assets.mjs`.
- `site/styles.css` imports the package stylesheet from source, so fonts are emitted as files,
  and styles the site with the same tokens. Its rules are class-scoped: they never select an
  element a component renders.

`typescript/unstable/sync` is the checker API of TypeScript 7. It is pinned by the lockfile and
`test/api.test.mjs` holds the shapes the extractor relies on, so an upgrade that changes them
fails the tests rather than the published reference.
