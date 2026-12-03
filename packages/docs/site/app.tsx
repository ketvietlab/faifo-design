// The application island: the one part of the site that outlives a page. Its view is
// the header (main navigation, search, theme, phone navigation), the same markup the
// static build renders. `mount` makes it the owner of everything that runs in the
// browser: it moves between pages without a document load, attaches the design-system
// runtime to each page, and starts and disposes the islands of its examples.
import {
  createIslandManager,
  domHost,
  ISLAND_TAG,
  type IslandElement,
  type IslandFactory,
} from '@ketvietlab/ketjs-view'
import { Badge, Icon, IconButton, Text } from 'faifo-design'
import { attachDesignSystemInteractions, configureMermaidLoader } from 'faifo-design/runtime'
import { DEFERRED_ISLAND_TAG, exampleIslands } from './islands.ts'
import { startNavigation } from './navigation.ts'
import { searchItems, type SearchItem } from './search.ts'

export type AppProps = { active: string; version: string; repository: string }

export const mainLinks = [
  { label: 'Design', href: '/design/' },
  { label: 'Develop', href: '/develop/' },
  { label: 'Components', href: '/components/' },
  { label: 'Changelog', href: '/changelog/' },
] as const

const THEME_KEY = 'faifo-design-docs.theme'

const app: IslandFactory<AppProps> = (props) => ({
  view: () => (
    <>
      <a class="skip-link" href="#main">
        Skip to content
      </a>
      <header class="site-header">
        <div class="site-header-inner">
          <a class="site-brand" href="/" aria-label="Faifo Design home">
            <img
              src="/_generated/brand/faifo-design-mark-96.png"
              alt=""
              width="28"
              height="28"
              decoding="async"
            />
            <span class="site-wordmark" aria-hidden="true" />
          </a>
          <nav class="site-nav" aria-label="Main">
            {mainLinks.map((link) => (
              <a href={link.href} aria-current={props.active.startsWith(link.href) ? 'page' : null}>
                {link.label}
              </a>
            ))}
          </nav>
          <div class="site-tools">
            <button
              type="button"
              class="search-trigger"
              id="open-search"
              aria-haspopup="dialog"
              aria-label="Search the documentation"
            >
              <Icon name="search" size="small" />
              <span class="search-trigger-label">Search</span>
              <kbd class="search-trigger-key">/</kbd>
            </button>
            <span class="site-version">
              <Badge label={`v${props.version}`} tone="neutral" />
            </span>
            <a class="site-repository" href={props.repository} rel="noreferrer">
              GitHub
            </a>
            <IconButton
              id="theme-toggle"
              label="Switch theme"
              icon={
                <>
                  <span class="theme-icon" data-shows-in="light">
                    <Icon name="moon" />
                  </span>
                  <span class="theme-icon" data-shows-in="dark">
                    <Icon name="sun" />
                  </span>
                </>
              }
            />
            <span class="site-menu-toggle">
              <IconButton
                id="menu-toggle"
                label="Open navigation"
                icon={<Icon name="menu" />}
                expanded={false}
                controls="site-sidebar"
              />
            </span>
          </div>
        </div>
      </header>
      <dialog class="site-search" id="site-search" aria-labelledby="site-search-title">
        <form method="dialog" class="site-search-head">
          <Text as="h2" id="site-search-title" variant="headingMd">
            Search the documentation
          </Text>
          <IconButton label="Close search" icon={<Icon name="x" />} type="submit" size="compact" />
        </form>
        <label class="site-search-field">
          <Icon name="search" />
          <span class="sr-only">Search pages, components and props</span>
          <input
            id="site-search-input"
            type="search"
            autocomplete="off"
            spellcheck={false}
            placeholder="Button, DataTable, tokens…"
            aria-controls="site-search-results"
          />
        </label>
        <p class="site-search-status" id="site-search-status" role="status" aria-live="polite">
          Type to search page titles, component names and descriptions.
        </p>
        <ul class="site-search-results" id="site-search-results" aria-label="Search results" />
      </dialog>
      <p class="sr-only" id="site-route-status" role="status" aria-live="polite" />
    </>
  ),
  mount({ root, lifetime }) {
    if (!(root instanceof HTMLElement)) return
    const listen = { signal: lifetime }
    const html = document.documentElement

    // What belongs to the page on screen: the islands of its examples, the runtime's
    // bindings to its components and the "On this page" marker. `enterPage` starts
    // them and `leavePage` releases them, around each change of page.
    const examples = createIslandManager(domHost(document), exampleIslands)
    // The manager is typed for any host; in the browser its elements are DOM elements.
    const hostElement = (element: HTMLElement) => element as unknown as IslandElement
    const mainLinkElements = [...root.querySelectorAll<HTMLAnchorElement>('.site-nav a')]
    const routeStatus = root.querySelector<HTMLElement>('#site-route-status')
    let detachRuntime: (() => void) | null = null
    let page = new AbortController()
    const leavePage = () => {
      page.abort()
      detachRuntime?.()
      detachRuntime = null
      const body = document.querySelector<HTMLElement>('.site-body')
      if (body) examples.dispose(hostElement(body))
    }
    configureMermaidLoader(async () => (await import('mermaid')).default)
    const enterPage = () => {
      page = new AbortController()
      const body = document.querySelector<HTMLElement>('.site-body')
      if (body) {
        // The static pages write example islands as deferred elements so that this
        // island, and not the page-wide hydration, owns them and can dispose them with
        // their page. Each becomes a host here, keeping its attributes and its nodes.
        for (const deferred of body.querySelectorAll(DEFERRED_ISLAND_TAG)) {
          const host = document.createElement(ISLAND_TAG)
          for (const attribute of deferred.attributes) host.setAttribute(attribute.name, attribute.value)
          host.append(...deferred.childNodes)
          deferred.replaceWith(host)
        }
        examples.hydrate(hostElement(body))
      }
      detachRuntime = attachDesignSystemInteractions(document)
      html.dataset.faifoInteractions = 'attached'
      for (const link of mainLinkElements)
        if (location.pathname.startsWith(new URL(link.href).pathname))
          link.setAttribute('aria-current', 'page')
        else link.removeAttribute('aria-current')
      markTableOfContents(page.signal)
    }
    lifetime.addEventListener('abort', leavePage)

    // Theme: explicit choice wins, otherwise the stylesheet follows the system.
    const themeButton = root.querySelector<HTMLButtonElement>('#theme-toggle')
    const system = matchMedia('(prefers-color-scheme: dark)')
    const currentTheme = () => html.dataset.theme ?? (system.matches ? 'dark' : 'light')
    const describeTheme = () => {
      if (!themeButton) return
      const next = currentTheme() === 'dark' ? 'light' : 'dark'
      themeButton.setAttribute('aria-label', `Switch to ${next} theme`)
      themeButton.title = `Switch to ${next} theme`
      themeButton.dataset.theme = currentTheme()
    }
    describeTheme()
    system.addEventListener('change', describeTheme, listen)
    themeButton?.addEventListener(
      'click',
      () => {
        const next = currentTheme() === 'dark' ? 'light' : 'dark'
        html.dataset.theme = next
        try {
          localStorage.setItem(THEME_KEY, next)
        } catch {
          // Storage can be blocked; the choice then lasts for this page only.
        }
        describeTheme()
      },
      listen,
    )

    // Phone navigation: the sidebar is rendered outside the island and opened as a drawer.
    const menuButton = root.querySelector<HTMLButtonElement>('#menu-toggle')
    const setMenu = (open: boolean) => {
      html.toggleAttribute('data-navigation-open', open)
      menuButton?.setAttribute('aria-expanded', String(open))
      menuButton?.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation')
    }
    menuButton?.addEventListener('click', () => setMenu(!html.hasAttribute('data-navigation-open')), listen)
    document.addEventListener(
      'click',
      (event) => {
        if (!(event.target instanceof Element)) return
        if (event.target.closest('.site-sidebar a, .site-scrim')) setMenu(false)
      },
      listen,
    )

    // Search: the index is fetched the first time the dialog opens.
    const dialog = root.querySelector<HTMLDialogElement>('#site-search')
    const input = root.querySelector<HTMLInputElement>('#site-search-input')
    const results = root.querySelector<HTMLUListElement>('#site-search-results')
    const status = root.querySelector<HTMLElement>('#site-search-status')
    const opener = root.querySelector<HTMLButtonElement>('#open-search')
    let items: SearchItem[] | null = null
    let loading: Promise<void> | null = null
    const load = () =>
      (loading ??= fetch('/search-index.json', { signal: lifetime })
        .then((response) => {
          if (!response.ok) throw new Error(String(response.status))
          return response.json() as Promise<SearchItem[]>
        })
        .then((data) => {
          items = data
        })
        .catch(() => {
          loading = null
          if (status) status.textContent = 'Search is unavailable. Check the connection and try again.'
        }))
    const render = () => {
      if (!input || !results || !status) return
      const query = input.value.trim()
      results.replaceChildren()
      if (!items) return
      if (!query) {
        status.textContent = 'Type to search page titles, component names and descriptions.'
        return
      }
      const found = searchItems(items, query)
      status.textContent = found.length
        ? `${found.length} result${found.length === 1 ? '' : 's'}`
        : `Nothing matches “${query}”.`
      for (const item of found) {
        const link = document.createElement('a')
        link.href = item.route
        const title = document.createElement('strong')
        title.textContent = item.title
        const section = document.createElement('span')
        section.className = 'site-search-section'
        section.textContent = item.section
        const description = document.createElement('span')
        description.className = 'site-search-description'
        description.textContent = item.description
        link.append(title, section, description)
        const row = document.createElement('li')
        row.append(link)
        results.append(row)
      }
    }
    const open = () => {
      if (!dialog || dialog.open) return
      dialog.showModal()
      input?.focus()
      input?.select()
      void load().then(render)
    }
    opener?.addEventListener('click', open, listen)
    input?.addEventListener('input', render, listen)
    input?.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'ArrowDown') {
          event.preventDefault()
          results?.querySelector<HTMLAnchorElement>('a')?.focus()
        } else if (event.key === 'Enter') {
          const first = results?.querySelector<HTMLAnchorElement>('a')
          if (first) navigation.navigate(first.href)
        }
      },
      listen,
    )
    results?.addEventListener(
      'keydown',
      (event) => {
        if (!(event.target instanceof HTMLAnchorElement)) return
        const links = [...results.querySelectorAll<HTMLAnchorElement>('a')]
        const index = links.indexOf(event.target)
        if (event.key === 'ArrowDown') {
          event.preventDefault()
          links[Math.min(index + 1, links.length - 1)]?.focus()
        } else if (event.key === 'ArrowUp') {
          event.preventDefault()
          if (index <= 0) input?.focus()
          else links[index - 1]?.focus()
        }
      },
      listen,
    )
    // A click on the backdrop lands on the dialog element itself.
    dialog?.addEventListener(
      'click',
      (event) => {
        if (event.target === dialog) dialog.close()
      },
      listen,
    )
    document.addEventListener(
      'keydown',
      (event) => {
        const typing =
          event.target instanceof HTMLElement &&
          (event.target.isContentEditable || /^(?:INPUT|TEXTAREA|SELECT)$/u.test(event.target.tagName))
        if (
          (event.key === '/' && !typing) ||
          (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey))
        ) {
          event.preventDefault()
          open()
        } else if (event.key === 'Escape' && html.hasAttribute('data-navigation-open')) {
          setMenu(false)
          menuButton?.focus()
        }
      },
      listen,
    )

    // Copy buttons of code samples anywhere on the page.
    document.addEventListener(
      'click',
      (event) => {
        const button =
          event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-copy]') : null
        if (!button) return
        const source = document.getElementById(button.dataset.copy ?? '')
        const text = source?.textContent ?? ''
        void navigator.clipboard?.writeText(text).then(
          () => {
            const label = button.querySelector('[data-copy-label]')
            if (!label) return
            const before = label.textContent
            label.textContent = 'Copied'
            setTimeout(() => {
              label.textContent = before
            }, 1600)
          },
          () => undefined,
        )
      },
      listen,
    )

    const navigation = startNavigation({
      lifetime,
      // A link inside an example belongs to the specimen's imaginary application.
      ignore: '.demo-stage',
      leave: leavePage,
      enter: () => {
        if (dialog?.open) dialog.close()
        setMenu(false)
        enterPage()
        if (routeStatus) routeStatus.textContent = document.title
      },
    })
    enterPage()
  },
})

/** Mark the heading in view in "On this page" until `until` aborts. */
function markTableOfContents(until: AbortSignal): void {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.site-toc a[href^="#"]')]
  const targets = links
    .map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))))
    .filter((target): target is HTMLElement => target !== null)
  if (!targets.length) return
  const mark = () => {
    const line = 96
    let current = targets[0]
    for (const target of targets) if (target.getBoundingClientRect().top <= line) current = target
    for (const link of links)
      if (link.hash === `#${current?.id}`) link.setAttribute('aria-current', 'location')
      else link.removeAttribute('aria-current')
  }
  mark()
  document.addEventListener('scroll', mark, { passive: true, signal: until })
}

export default app
