// Navigation without a document load. Every page of the site is a complete static
// document, so a link works with no script at all; with the application island
// running, a click fetches the next document and replaces the parts of this one that
// differ. The stylesheet, the fonts and every script stay loaded, which is what keeps
// a page change from repainting text in a fallback font.

export type ClickLike = {
  button: number
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
  defaultPrevented: boolean
}

export type AnchorLike = {
  href: string
  target: string
  hasAttribute: (name: string) => boolean
}

/** Every page of the site is a directory with an index document. */
export const isPageRoute = (pathname: string): boolean => pathname.endsWith('/')

/** The address of a page without its fragment: what decides which document is on screen. */
export const pageKey = (url: URL): string => `${url.pathname}${url.search}`

/**
 * The page a click leads to when the site can show it without a document load, or
 * `null` when the browser must handle the click: another origin, a file, a new tab,
 * a modified click, or a fragment of the page already on screen.
 */
export function destinationOf(click: ClickLike, anchor: AnchorLike, here: string): URL | null {
  if (click.defaultPrevented || click.button !== 0) return null
  if (click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return null
  if ((anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return null
  const current = new URL(here)
  let url: URL
  try {
    url = new URL(anchor.href, current)
  } catch {
    return null
  }
  if (url.origin !== current.origin || !isPageRoute(url.pathname)) return null
  if (pageKey(url) === pageKey(current) && url.hash) return null
  return url
}

/** The stylesheets and scripts a document loads. Another set means another build of the site. */
export const buildOf = (page: Document): string =>
  [...page.querySelectorAll('link[rel="stylesheet"][href], script[src]')]
    .map((element) => element.getAttribute('href') ?? element.getAttribute('src'))
    .join('\n')

const SITE = '.site'
const BODY = '.site-body'
const SIDEBAR = '.site-sidebar'
const HEAD_FIELDS = [
  ['meta[name="description"]', 'content'],
  ['meta[property="og:title"]', 'content'],
  ['meta[property="og:description"]', 'content'],
  ['link[rel="canonical"]', 'href'],
] as const

/** Whether `page` has the regions `replacePage` moves into the document. */
export const isSitePage = (page: Document): boolean => page.querySelector(`${SITE} > ${BODY}`) !== null

/**
 * Put the regions of `next` into `current`: the title and description, the layout, and
 * everything in the body of the site. A sidebar that lists the same section stays in
 * the document, with its scroll position, and only moves its current-page mark.
 */
export function replacePage(current: Document, next: Document): void {
  const site = current.querySelector<HTMLElement>(SITE)
  const body = current.querySelector<HTMLElement>(`${SITE} > ${BODY}`)
  const nextSite = next.querySelector<HTMLElement>(SITE)
  const nextBody = next.querySelector<HTMLElement>(`${SITE} > ${BODY}`)
  if (!site || !body || !nextSite || !nextBody) throw new Error('The document is not a page of this site.')

  current.title = next.title
  current.documentElement.lang = next.documentElement.lang
  for (const [selector, attribute] of HEAD_FIELDS) {
    const value = next.head.querySelector(selector)?.getAttribute(attribute)
    if (value != null) current.head.querySelector(selector)?.setAttribute(attribute, value)
  }
  if (nextSite.dataset.layout) site.dataset.layout = nextSite.dataset.layout

  const sidebar = body.querySelector<HTMLElement>(`:scope > ${SIDEBAR}`)
  const nextSidebar = nextBody.querySelector<HTMLElement>(`:scope > ${SIDEBAR}`)
  const sameSection =
    sidebar !== null &&
    nextSidebar !== null &&
    sidebar.getAttribute('aria-label') === nextSidebar.getAttribute('aria-label')
  if (!sameSection) {
    body.replaceChildren(...nextBody.childNodes)
    return
  }
  const marks = new Map(
    [...nextSidebar.querySelectorAll('a[href]')].map((link) => [
      link.getAttribute('href'),
      link.getAttribute('aria-current'),
    ]),
  )
  for (const link of sidebar.querySelectorAll('a[href]')) {
    const mark = marks.get(link.getAttribute('href'))
    if (mark) link.setAttribute('aria-current', mark)
    else link.removeAttribute('aria-current')
  }
  const arriving = [...nextBody.childNodes]
  const pivot = arriving.indexOf(nextSidebar)
  for (const node of [...body.childNodes]) if (node !== sidebar) node.remove()
  sidebar.before(...arriving.slice(0, pivot))
  sidebar.after(...arriving.slice(pivot + 1))
}

/** Bring the current-page link of a kept sidebar into its scroll area. */
function revealCurrentLink(page: Document): void {
  const sidebar = page.querySelector<HTMLElement>(SIDEBAR)
  const link = sidebar?.querySelector<HTMLElement>('ul a[aria-current="page"]')
  if (!sidebar || !link || sidebar.scrollHeight <= sidebar.clientHeight) return
  const area = sidebar.getBoundingClientRect()
  const box = link.getBoundingClientRect()
  if (box.top < area.top) sidebar.scrollTop -= area.top - box.top + box.height
  else if (box.bottom > area.bottom) sidebar.scrollTop += box.bottom - area.bottom + box.height
}

export type NavigationOptions = {
  /** Navigation stops, and every listener is removed, when this aborts. */
  lifetime: AbortSignal
  /** The page on screen is about to leave the document: release what was bound to it. */
  leave: () => void
  /** The next page is in the document. */
  enter: () => void
  /** Links under these elements belong to an example, not to the site. */
  ignore?: string
}

export type Navigation = {
  /** Show a page of the site; anything else is handed to the browser. */
  navigate: (address: string) => void
}

const PLAIN_CLICK: ClickLike = {
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  defaultPrevented: false,
}
const CACHED_PAGES = 24
const HOVER_INTENT_MS = 65
const BUSY_AFTER_MS = 150
const SCROLL_SETTLE_MS = 120

export function startNavigation(options: NavigationOptions): Navigation {
  const { lifetime } = options
  const listen = { signal: lifetime }
  const root = document.documentElement
  const build = buildOf(document)
  /** Documents by page key, in the order they were asked for. A failed load is forgotten. */
  const pages = new Map<string, Promise<string | null>>()
  let shown = pageKey(new URL(location.href))
  let turn = 0

  const load = (url: URL): Promise<string | null> => {
    const key = pageKey(url)
    const known = pages.get(key)
    if (known) return known
    const page = fetch(key, { headers: { accept: 'text/html' }, signal: lifetime })
      .then((response) =>
        response.ok && (response.headers.get('content-type') ?? '').includes('text/html')
          ? response.text()
          : null,
      )
      .catch(() => null)
    pages.set(key, page)
    void page.then((html) => {
      if (html === null && pages.get(key) === page) pages.delete(key)
    })
    for (const stale of [...pages.keys()].slice(0, Math.max(0, pages.size - CACHED_PAGES)))
      pages.delete(stale)
    return page
  }

  // The scroll position of each history entry travels in its state, because the
  // browser restores a position before the page it belongs to is back on screen.
  const rememberScroll = () => {
    try {
      history.replaceState({ ...(history.state as object | null), scrollY: window.scrollY }, '')
    } catch {
      // Some browsers limit how often state may be replaced; the next call succeeds.
    }
  }
  let settle = 0
  window.addEventListener(
    'scroll',
    () => {
      clearTimeout(settle)
      settle = window.setTimeout(rememberScroll, SCROLL_SETTLE_MS)
    },
    { passive: true, signal: lifetime },
  )

  const show = async (url: URL, entry: 'push' | 'traverse', top: number | null) => {
    const current = ++turn
    const busy = window.setTimeout(() => root.setAttribute('data-navigating', ''), BUSY_AFTER_MS)
    const html = await load(url)
    clearTimeout(busy)
    if (current !== turn || lifetime.aborted) return
    root.removeAttribute('data-navigating')
    const next = html === null ? null : new DOMParser().parseFromString(html, 'text/html')
    if (!next || !isSitePage(next) || buildOf(next) !== build) {
      // Not a page of this build: a missing page, an error, or a newer deployment.
      if (entry === 'push') location.assign(url)
      else location.reload()
      return
    }
    if (entry === 'push') {
      clearTimeout(settle)
      rememberScroll()
      history.pushState({ scrollY: 0 }, '', url)
    }
    options.leave()
    replacePage(document, next)
    shown = pageKey(url)
    options.enter()
    revealCurrentLink(document)

    const target = url.hash ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null
    if (top !== null) window.scrollTo({ top, behavior: 'instant' })
    else if (target) target.scrollIntoView({ behavior: 'instant' })
    else window.scrollTo({ top: 0, behavior: 'instant' })
    // Keyboard and screen-reader users continue from the new page, not from the link.
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
  }

  const navigate = (address: string) => {
    const url = new URL(address, location.href)
    const here = new URL(location.href)
    if (url.origin !== here.origin || !isPageRoute(url.pathname)) {
      location.assign(url)
      return
    }
    if (pageKey(url) === shown) {
      // The page on screen: go to its fragment, or back to its top.
      if (url.href !== here.href) {
        rememberScroll()
        history.pushState({ scrollY: 0 }, '', url)
      }
      const target = url.hash ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null
      if (target) target.scrollIntoView({ behavior: 'instant' })
      else window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    void show(url, 'push', null)
  }

  const siteLink = (target: EventTarget | null): HTMLAnchorElement | null => {
    const anchor = target instanceof Element ? target.closest('a[href]') : null
    if (!(anchor instanceof HTMLAnchorElement)) return null
    return options.ignore && anchor.closest(options.ignore) ? null : anchor
  }

  document.addEventListener(
    'click',
    (event) => {
      const anchor = siteLink(event.target)
      const url = anchor ? destinationOf(event, anchor, location.href) : null
      if (!url) return
      event.preventDefault()
      navigate(url.href)
    },
    listen,
  )

  window.addEventListener(
    'popstate',
    (event) => {
      const url = new URL(location.href)
      // Entries of the page on screen differ only by fragment; the browser scrolls to them.
      if (pageKey(url) === shown) return
      const state = event.state as { scrollY?: unknown } | null
      void show(url, 'traverse', typeof state?.scrollY === 'number' ? state.scrollY : null)
    },
    listen,
  )

  // A link the pointer rests on, or the keyboard reaches, is fetched ahead of the click.
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (!connection?.saveData) {
    let intent = 0
    const ahead = (target: EventTarget | null, delay: number) => {
      const anchor = siteLink(target)
      const url = anchor ? destinationOf(PLAIN_CLICK, anchor, location.href) : null
      clearTimeout(intent)
      if (!url || pageKey(url) === shown) return
      intent = window.setTimeout(() => void load(url), delay)
    }
    document.addEventListener('pointerover', (event) => ahead(event.target, HOVER_INTENT_MS), listen)
    document.addEventListener('focusin', (event) => ahead(event.target, 0), listen)
    document.addEventListener('touchstart', (event) => ahead(event.target, 0), {
      passive: true,
      signal: lifetime,
    })
  }

  lifetime.addEventListener('abort', () => {
    clearTimeout(settle)
    root.removeAttribute('data-navigating')
  })

  return { navigate }
}
