// Every route of the site as a ket-view page. Views are pure: they render the data
// site-data.mjs read. The application island (site/app.tsx) is what runs in the browser.
import { type JSXChild, renderToStaticString, trustedMarkup, type TemplateResult } from '@faifoapp/ketjs-view'
import { definePage, island, type PageDefinition } from '@faifoapp/ketjs-view-tools'
import { AppNavigation, Badge, Icon, type IconData, LinkButton, Text } from 'faifo-design'
import { ApiReference, type TypeLinks } from './api-view.tsx'
import { DEMO_START } from './demo-app.tsx'
import { renderDemo } from './demos.tsx'
import app, { mainLinks, SITE_NAVIGATION_ID } from './app.tsx'
import { examplesIndex, type loadExamples } from './examples.mjs'
import { highlight, slugify } from './markdown.mjs'
import { categories, origin, repositoryUrl } from './site-data.mjs'
import type { ArticlePage, ComponentPage, TocItem, loadSite } from './site-data.mjs'
import * as icons from 'faifo-design/icons'
import { iconArrowUpRight, iconBookmark, iconLayers3, iconLayoutGrid, iconPlug } from 'faifo-design/icons'

export type Site = ReturnType<typeof loadSite>

type SidebarGroup = { title: string; links: readonly { title: string; route: string }[] }

const MobileNavigation = (props: { route: string; groups: readonly SidebarGroup[] }) => (
  <div class="site-mobile-navigation">
    <AppNavigation
      id={SITE_NAVIGATION_ID}
      label="Documentation navigation"
      identity={<Text variant="headingMd">Navigation</Text>}
      externalTrigger
      groups={mainLinks.map((section) => {
        const id = section.href.slice(1, -1)
        const sectionGroups = props.route.startsWith(section.href) ? props.groups : []
        return {
          id,
          caret: true,
          items: [
            { id, label: section.label, href: section.href, active: section.href === props.route },
            ...sectionGroups.flatMap((group, index) => {
              const children = group.links
                .filter((link) => link.route !== section.href)
                .map((link) => ({
                  id: link.route,
                  label: link.title,
                  href: link.route,
                  active: link.route === props.route,
                }))
              return children.length ? [{ id: `${id}-${index}`, label: group.title, children }] : []
            }),
          ],
        }
      })}
    />
  </div>
)

const head = (title: string, description: string, route: string): PageDefinition['head'] => ({
  title:
    route === '/' ? 'Faifo Design: a design system for operational applications' : `${title} · Faifo Design`,
  description,
  lang: 'en',
  scripts: [{ src: '/theme-init.js' }],
  links: [
    { rel: 'icon', href: '/_generated/brand/faifo-design-mark-96.png', type: 'image/png' },
    ...(origin ? [{ rel: 'canonical', href: `${origin}${route}` }] : []),
  ],
  meta: [
    { property: 'og:title', content: `${title} · Faifo Design` },
    { property: 'og:description', content: description },
    { property: 'og:type', content: 'website' },
    { name: 'color-scheme', content: 'light dark' },
  ],
})

const Heading = (props: { level: 2 | 3; id: string; children: string }) => {
  const anchor = (
    <a class="heading-anchor" href={`#${props.id}`} aria-label={`Link to ${props.children}`}>
      #
    </a>
  )
  return props.level === 2 ? (
    <h2 id={props.id}>
      {anchor}
      {props.children}
    </h2>
  ) : (
    <h3 id={props.id}>
      {anchor}
      {props.children}
    </h3>
  )
}

const Sidebar = (props: { label: string; groups: readonly SidebarGroup[]; active: string }) => (
  <aside class="site-sidebar" id="site-sidebar" aria-label={props.label}>
    <nav aria-label={props.label}>
      {props.groups.map((group) => (
        <section class="site-sidebar-group">
          <h2>{group.title}</h2>
          <ul>
            {group.links.map((link) => (
              <li>
                <a href={link.route} aria-current={link.route === props.active ? 'page' : null}>
                  {link.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  </aside>
)

const Toc = ({ items }: { items: readonly TocItem[] }): TemplateResult =>
  items.length > 1 ? (
    <nav class="site-toc" aria-label="On this page">
      <h2>On this page</h2>
      <ul>
        {items.map((item) => (
          <li data-depth={String(item.depth)}>
            <a href={`#${item.id}`}>{item.title}</a>
          </li>
        ))}
      </ul>
    </nav>
  ) : (
    <></>
  )

const Footer = ({ site }: { site: Site }) => (
  <footer class="site-footer">
    <div class="site-footer-inner">
      <p>
        <strong>Faifo Design</strong> {site.version}. MIT licensed; icons ISC, fonts SIL OFL 1.1.
      </p>
      <nav aria-label="Footer">
        <a href="/develop/getting-started/">Get started</a>
        <a href="/components/">Components</a>
        <a href="/changelog/">Changelog</a>
        <a href={repositoryUrl} rel="noreferrer">
          GitHub
        </a>
      </nav>
      <p class="site-footer-note">© 2026 KETVIET JSC. Built with ketjs-view and Faifo Design.</p>
    </div>
  </footer>
)

const Shell = (props: {
  site: Site
  route: string
  sidebar?: { label: string; groups: readonly SidebarGroup[] }
  toc?: readonly TocItem[]
  wide?: boolean
  children: JSXChild
}): TemplateResult => (
  <div class="site" data-faifo-design="" data-layout={props.sidebar ? 'docs' : 'plain'}>
    {island(
      'site-app',
      app,
      { active: props.route, version: props.site.version, repository: repositoryUrl },
      { key: [] },
    )}
    <div class="site-body">
      <MobileNavigation route={props.route} groups={props.sidebar?.groups ?? []} />
      {props.sidebar ? (
        <Sidebar label={props.sidebar.label} groups={props.sidebar.groups} active={props.route} />
      ) : (
        <Sidebar label="Sections" groups={[]} active={props.route} />
      )}
      <main class="site-main" id="main" tabindex="-1" data-wide={props.wide ? 'true' : null}>
        {props.children}
      </main>
      {props.toc ? <Toc items={props.toc} /> : null}
    </div>
    <Footer site={props.site} />
  </div>
)

const groupsOf = (pages: readonly ArticlePage[]): SidebarGroup[] => {
  const groups = new Map<string, { title: string; route: string }[]>()
  for (const page of pages) {
    const list = groups.get(page.group) ?? []
    list.push({ title: page.title, route: page.route })
    groups.set(page.group, list)
  }
  return [...groups].map(([title, links]) => ({ title, links }))
}

const componentGroups = (site: Site): SidebarGroup[] => [
  { title: 'Components', links: [{ title: 'Overview', route: '/components/' }] },
  ...categories
    .map((category) => ({
      title: category,
      links: site.components
        .filter((page) => page.category === category)
        .map((page) => ({ title: page.title, route: page.route })),
    }))
    .filter((group) => group.links.length > 0),
]

const PageHeader = (props: { kicker?: string; title: string; description: string }) => (
  <header class="doc-header">
    {props.kicker && <p class="doc-kicker">{props.kicker}</p>}
    <h1>{props.title}</h1>
    <p class="doc-lead">{props.description}</p>
  </header>
)

const Pager = (props: {
  previous?: { title: string; route: string }
  next?: { title: string; route: string }
}): TemplateResult =>
  props.previous || props.next ? (
    <nav class="doc-pager" aria-label="Pagination">
      {props.previous ? (
        <a href={props.previous.route} rel="prev">
          <span>Previous</span>
          <strong>{props.previous.title}</strong>
        </a>
      ) : (
        <span />
      )}
      {props.next ? (
        <a href={props.next.route} rel="next" data-next="true">
          <span>Next</span>
          <strong>{props.next.title}</strong>
        </a>
      ) : null}
    </nav>
  ) : (
    <></>
  )

/** Draws each symbol into its gallery tile from its own export; the names came from the generated symbol set. */
const withIcons = (html: string): string =>
  html.replace(
    /<span class="icon-tile" data-icon="([a-z0-9-]+)" data-export="(icon[A-Za-z0-9]+)">/gu,
    (tile, _name: string, exported: string) =>
      `${tile}${renderToStaticString(<Icon icon={(icons as unknown as Record<string, IconData>)[exported]} size="large" />)}`,
  )

export function articlePage(site: Site, page: ArticlePage): PageDefinition {
  const pages = site[page.kind]
  const index = pages.indexOf(page)
  const label = page.kind === 'design' ? 'Design' : 'Develop'
  return definePage({
    path: page.route,
    head: head(page.title, page.description, page.route),
    view: () => (
      <Shell site={site} route={page.route} sidebar={{ label, groups: groupsOf(pages) }} toc={page.toc}>
        <article class="doc">
          <PageHeader kicker={label} title={page.title} description={page.description} />
          <div class="prose">{trustedMarkup(withIcons(page.html))}</div>
          <Pager previous={pages[index - 1]} next={pages[index + 1]} />
        </article>
      </Shell>
    ),
  })
}

const Demo = ({ demo }: { demo: ComponentPage['demos'][number] }) => {
  const id = `example-${slugify(demo.key)}`
  return (
    <section class="demo" aria-labelledby={id} data-stage={demo.stage === 'wide' ? 'wide' : null}>
      <header class="demo-head">
        <Heading level={3} id={id}>
          {demo.name}
        </Heading>
        <p>{demo.description}</p>
      </header>
      <div class="demo-stage fd-catalogue-stage" data-ui="catalogue-stage">
        {trustedMarkup(renderDemo(demo.key))}
      </div>
      <details class="demo-code">
        <summary>
          <span class="demo-code-show">Show code</span>
          <span class="demo-code-hide">Hide code</span>
        </summary>
        <div class="demo-code-body">
          <button type="button" class="copy-button" data-copy={`${id}-source`}>
            <span data-copy-label="">Copy</span>
          </button>
          <div id={`${id}-source`}>{trustedMarkup(demo.codeHtml)}</div>
        </div>
      </details>
    </section>
  )
}

export function componentPage(site: Site, page: ComponentPage, links: TypeLinks): PageDefinition {
  const index = site.components.indexOf(page)
  const imports = page.importNames.length
    ? `import { ${page.importNames.join(', ')} } from 'faifo-design'`
    : null
  return definePage({
    path: page.route,
    head: head(page.title, page.description, page.route),
    view: () => (
      <Shell
        site={site}
        route={page.route}
        sidebar={{ label: 'Components', groups: componentGroups(site) }}
        toc={page.toc}
      >
        <article class="doc">
          <PageHeader kicker={page.category} title={page.title} description={page.description} />
          {imports && <div class="doc-import">{trustedMarkup(highlight(imports, 'typescript'))}</div>}
          <div class="prose">{trustedMarkup(page.html)}</div>
          {page.demos.length > 0 && (
            <section class="examples" aria-labelledby="examples">
              <Heading level={2} id="examples">
                Examples
              </Heading>
              <p class="examples-note">
                Each example is a specimen of the package catalogue, rendered on the server exactly as shown
                in its code.
              </p>
              {page.demos.map((demo) => (
                <Demo demo={demo} />
              ))}
            </section>
          )}
          {page.contractHtml && (
            <section class="prose contract" aria-labelledby="contract">
              <Heading level={2} id="contract">
                Contract
              </Heading>
              {trustedMarkup(page.contractHtml)}
            </section>
          )}
          {page.entries.length > 0 && <ApiReference entries={page.entries} links={links} here={page.route} />}
          {page.hooks.length > 0 && (
            <section class="hooks" aria-labelledby="hooks">
              <Heading level={2} id="hooks">
                Hooks
              </Heading>
              <p>
                The <code>data-ui</code> values these components render. Select them in tests and behaviour;
                their look belongs to the design system. See <a href="/components/contract/">Contract</a>.
              </p>
              <ul class="hook-list">
                {page.hooks.map((hook) => (
                  <li>
                    <code>{hook}</code>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Pager previous={site.components[index - 1]} next={site.components[index + 1]} />
        </article>
      </Shell>
    ),
  })
}

export function componentsOverview(site: Site): PageDefinition {
  const route = '/components/'
  const description = `${site.components.length} pages document every export of faifo-design ${site.version}: when to use it, live examples and the API.`
  return definePage({
    path: route,
    head: head('Components', description, route),
    view: () => (
      <Shell site={site} route={route} sidebar={{ label: 'Components', groups: componentGroups(site) }} wide>
        <article class="doc">
          <PageHeader kicker="Components" title="Components overview" description={description} />
          <div class="doc-import">
            {trustedMarkup(
              highlight("import { Button, DataTable, ListPage } from 'faifo-design'", 'typescript'),
            )}
          </div>
          {categories
            .filter((category) => site.components.some((page) => page.category === category))
            .map((category) => {
              const pages = site.components.filter((page) => page.category === category)
              return (
                <section class="overview-group" aria-labelledby={`group-${slugify(category)}`}>
                  <h2 id={`group-${slugify(category)}`}>
                    {category} <Badge label={String(pages.length)} tone="neutral" />
                  </h2>
                  <ul class="overview-grid">
                    {pages.map((page) => (
                      <li>
                        <a class="overview-card" href={page.route}>
                          <strong>{page.title}</strong>
                          <span>{page.description}</span>
                          <span class="overview-card-names">
                            {page.entries
                              .filter((entry) => entry.kind !== 'type')
                              .map((entry) => entry.name)
                              .join(' · ')}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
        </article>
      </Shell>
    ),
  })
}

type ExamplePlatforms = ReturnType<typeof loadExamples>
type ExamplePlatform = ExamplePlatforms[number]
type ExampleScenario = ExamplePlatform['scenarios'][number]

const ScenarioLinks = ({ scenarios }: { scenarios: ExamplePlatform['scenarios'] }) => (
  <ul class="overview-grid">
    {scenarios.map((scenario) => (
      <li>
        <a class="overview-card" href={scenario.route}>
          <strong>{scenario.title}</strong>
          <span>{scenario.description}</span>
          {!scenario.example && <span>Coming soon</span>}
        </a>
      </li>
    ))}
  </ul>
)

const ScenarioGuide = ({ guide }: { guide: ExampleScenario['guide'] }) => (
  <div class="prose">
    <Heading level={2} id="example-guide-overview">
      What you will see
    </Heading>
    <p>{guide.whatYouWillSee}</p>
    {guide.explanation && <p>{guide.explanation}</p>}
    <Heading level={2} id="example-guide-steps">
      Try it
    </Heading>
    <ol>
      {guide.tryIt.map((step) => (
        <li>{step}</li>
      ))}
    </ol>
    <Heading level={2} id="example-guide-components">
      Faifo Design components
    </Heading>
    <ul>
      {guide.components.map((component) => (
        <li>
          <a href={`/components/${component.slug}/`}>{component.name}</a>
          {'platform' in component && ` (${component.platform} only)`}
        </li>
      ))}
    </ul>
  </div>
)

export function examplePages(site: Site, platforms: ExamplePlatforms): PageDefinition[] {
  const sidebar = {
    label: 'Examples',
    groups: [
      { title: 'Overview', links: [examplesIndex] },
      ...platforms.map((platform) => ({ title: platform.title, links: [platform, ...platform.scenarios] })),
    ],
  }
  const page = (
    { title, description, route }: { title: string; description: string; route: string },
    content: JSXChild,
  ) =>
    definePage({
      path: route,
      head: head(title, description, route),
      view: () => (
        <Shell site={site} route={route} sidebar={sidebar}>
          <article class="doc">
            <PageHeader title={title} description={description} />
            {content}
          </article>
        </Shell>
      ),
    })

  const scenarioPage = (platform: ExamplePlatform, scenario: ExampleScenario) =>
    page(
      { ...scenario, title: `${scenario.title} in ${platform.title}` },
      <>
        <ScenarioGuide guide={scenario.guide} />
        {scenario.notesHtml && <div class="prose">{trustedMarkup(scenario.notesHtml)}</div>}
        {scenario.example ? (
          <>
            <section class="demo" aria-labelledby="example-preview">
              <header class="demo-head">
                <Heading level={2} id="example-preview">
                  Live preview
                </Heading>
                <a href={scenario.example.frame} target="_blank" rel="noopener">
                  Open preview in a new tab
                </a>
              </header>
              <iframe
                class="example-frame"
                title={`${scenario.title} in ${platform.title}`}
                src={scenario.example.frame}
              />
            </section>
            <section aria-labelledby="example-source">
              <Heading level={2} id="example-source">
                Source code
              </Heading>
              {scenario.example.files.map((file, index) => (
                <section class="demo">
                  <header class="demo-head">
                    <h3>{file.name}</h3>
                  </header>
                  <div class="demo-code-body">
                    <button type="button" class="copy-button" data-copy={`example-source-${index}`}>
                      <span data-copy-label="">Copy</span>
                    </button>
                    <div id={`example-source-${index}`}>{trustedMarkup(file.html)}</div>
                  </div>
                </section>
              ))}
            </section>
          </>
        ) : (
          <p>This example is coming soon.</p>
        )}
      </>,
    )

  return [
    page(
      examplesIndex,
      platforms.map((platform) => (
        <section class="overview-group" aria-labelledby={`platform-${platform.id}`}>
          <h2 id={`platform-${platform.id}`}>
            <a href={platform.route}>{platform.title}</a>
          </h2>
          <div class="prose">
            <p>{platform.description}</p>
          </div>
          <ScenarioLinks scenarios={platform.scenarios} />
        </section>
      )),
    ),
    ...platforms.flatMap((platform) => [
      page(platform, <ScenarioLinks scenarios={platform.scenarios} />),
      ...platform.scenarios.map((scenario) => scenarioPage(platform, scenario)),
    ]),
  ]
}

export function changelogPage(site: Site): PageDefinition {
  const route = '/changelog/'
  const description = 'What changed in each release of faifo-design, and what is waiting for the next one.'
  return definePage({
    path: route,
    head: head('Changelog', description, route),
    view: () => (
      <Shell
        site={site}
        route={route}
        sidebar={{ label: 'Develop', groups: groupsOf(site.develop) }}
        toc={site.changelog.toc.filter((item) => item.depth === 2)}
      >
        <article class="doc">
          <PageHeader kicker="Develop" title="Changelog" description={description} />
          <div class="prose">{trustedMarkup(site.changelog.html)}</div>
        </article>
      </Shell>
    ),
  })
}

const homeSections = [
  {
    title: 'Design',
    href: '/design/',
    icon: iconLayers3,
    text: 'The values behind the system and its foundations: colour, type, spacing, elevation, icons and layout rules.',
  },
  {
    title: 'Develop',
    href: '/develop/',
    icon: iconPlug,
    text: 'Install the package, load one stylesheet, render on the server with ketjs-view and attach the runtime.',
  },
  {
    title: 'Components',
    href: '/components/',
    icon: iconLayoutGrid,
    text: 'Every component with when to use it, live examples and an API reference generated from the source.',
  },
  {
    title: 'Examples',
    href: '/examples/',
    icon: iconBookmark,
    text: 'Run the same scenarios in ketjs-view, vanilla and React and read their source.',
  },
] as const

const homeFacts = [
  {
    title: 'Server-rendered first',
    text: 'Components return plain HTML from ketjs-view. A page works before any script runs, and islands hydrate only where a screen needs state.',
  },
  {
    title: 'Dense by design',
    text: 'Thirteen-pixel type, 32-pixel controls and one spacing scale, tuned for lists, records and grids people work in all day.',
  },
  {
    title: 'One stylesheet, three token tiers',
    text: 'Reference, semantic and component tokens in one file. Light and dark come from the same declarations through light-dark().',
  },
  {
    title: 'A contract you can test',
    text: 'Every element carries a data-ui hook owned by its component, with a ratchet that keeps host stylesheets from restyling it.',
  },
] as const

export function homePage(site: Site): PageDefinition {
  const componentCount = site.entries.filter((entry) => entry.kind === 'component').length
  const description =
    'Faifo Design is a public, server-rendered design system for dense operational applications, built on ketjs-view.'
  return definePage({
    path: '/',
    head: head('Faifo Design', description, '/'),
    view: () => (
      <Shell site={site} route="/">
        <section class="hero" aria-labelledby="hero-title">
          <div class="hero-copy">
            <p class="doc-kicker">Faifo Design {site.version}</p>
            <h1 id="hero-title">The interface language for operational applications.</h1>
            <p class="doc-lead">
              Server-rendered components for lists, records, forms and grids. One package, one stylesheet, and
              a runtime only where HTML is not enough.
            </p>
            <div class="hero-actions">
              <LinkButton
                label="Get started"
                href="/develop/getting-started/"
                variant="primary"
                size="large"
              />
              <LinkButton label="Browse components" href="/components/" size="large" />
            </div>
            <dl class="hero-stats">
              <div>
                <dt>Components</dt>
                <dd>{componentCount}</dd>
              </div>
              <div>
                <dt>Design tokens</dt>
                <dd>{site.tokens.length}</dd>
              </div>
              <div>
                <dt>Symbols</dt>
                <dd>{site.icons.length}</dd>
              </div>
            </dl>
          </div>
        </section>
        <section class="hero-demo" aria-labelledby="hero-demo-title">
          <div class="hero-demo-bar">
            <h2 id="hero-demo-title">A sales application, built with the package</h2>
            <a href={DEMO_START} target="_blank" rel="noopener">
              Open it in its own tab
              <Icon icon={iconArrowUpRight} size="small" />
            </a>
          </div>
          <div class="hero-demo-frame">
            <div class="hero-demo-view">
              <iframe src={DEMO_START} title="Demo sales application built with Faifo Design" />
            </div>
          </div>
          <p class="hero-demo-note">
            Every screen is server-rendered HTML from the public components: an application shell, list pages
            with filters, records and a dashboard. Follow its links, search it, and switch the theme above.
          </p>
        </section>
        <section class="home-install" aria-labelledby="home-install-title">
          <h2 id="home-install-title">Three lines to a styled page</h2>
          <div class="home-install-steps">
            {trustedMarkup(highlight('npm install faifo-design @faifoapp/ketjs-view', 'bash'))}
            {trustedMarkup(highlight('@import "faifo-design/styles.css";', 'css'))}
            {trustedMarkup(
              highlight(
                [
                  "import { Button } from 'faifo-design'",
                  "import { iconPlus } from 'faifo-design/icons'",
                  '',
                  'export const view = () => (',
                  '  <main data-faifo-design>',
                  '    <Button label="Create order" variant="primary" icon={iconPlus} />',
                  '  </main>',
                  ')',
                ].join('\n'),
                'tsx',
              ),
            )}
          </div>
        </section>
        <section class="home-sections" aria-label="Documentation sections">
          <ul>
            {homeSections.map((section) => (
              <li>
                <a class="overview-card" href={section.href}>
                  <span class="home-section-icon">
                    <Icon icon={section.icon} size="large" />
                  </span>
                  <strong>{section.title}</strong>
                  <span>{section.text}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section class="home-facts" aria-labelledby="home-facts-title">
          <h2 id="home-facts-title">What the system holds to</h2>
          <ul>
            {homeFacts.map((fact) => (
              <li>
                <h3>{fact.title}</h3>
                <p>{fact.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </Shell>
    ),
  })
}

export function notFoundPage(site: Site): PageDefinition {
  return definePage({
    path: '/404/',
    head: head('Page not found', 'This address has no page.', '/404/'),
    view: () => (
      <Shell site={site} route="/404/">
        <article class="doc doc-narrow">
          <PageHeader
            kicker="404"
            title="This page does not exist"
            description="The address may be mistyped, or the page moved when a component was renamed."
          />
          <div class="hero-actions">
            <LinkButton label="Components overview" href="/components/" variant="primary" />
            <LinkButton label="Home" href="/" />
          </div>
        </article>
      </Shell>
    ),
  })
}

/** Where each exported type is documented. */
export const typeLinks = (site: Site): TypeLinks =>
  new Map(
    site.components.flatMap((page) =>
      page.entries.filter((entry) => entry.kind === 'type').map((entry) => [entry.name, page.route] as const),
    ),
  )
