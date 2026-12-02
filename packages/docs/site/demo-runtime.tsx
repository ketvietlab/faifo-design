// The island of the demo application (site/demo-app.tsx). Its pages are documents of
// their own, shown in a frame on the home page, so the application island of the site
// does not reach them: this one attaches the design-system runtime, follows the theme
// the reader chose on the site, and answers the search forms, which a static host
// cannot.
import { type IslandFactory, signal } from '@ketvietlab/ketjs-view'
import { ToastRegion, type ToastProps } from 'faifo-design'
import { attachDesignSystemInteractions } from 'faifo-design/runtime'

/**
 * The `name` of a button that stands for a command the demo cannot carry out. Its
 * `value` is the sentence shown when it is pressed.
 */
export const SAMPLE_COMMAND = 'demo-command'

/** The key site/app.tsx saves the reader's theme under. */
export const THEME_KEY = 'faifo-design-docs.theme'

/** Lower case without accents, so "cafe" finds "Café". */
export const searchable = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/gu, ' ').trim()

/** How long a notice stays, and how many stay at once. */
const NOTICE_MS = 6000
const NOTICES = 3

const demoRuntime: IslandFactory<Record<string, never>> = () => {
  const notices = signal<readonly ToastProps[]>([])
  let issued = 0
  return {
    view: () => <ToastRegion label="Notifications" toasts={notices()} />,
    mount({ lifetime }) {
      const html = document.documentElement
      const detach = attachDesignSystemInteractions(document)
      html.dataset.faifoInteractions = 'attached'
      lifetime.addEventListener('abort', detach)

      // A command that would change data has nothing to change here. It says so, so that
      // no control of the demo is silent when pressed.
      const notify = (message: string) => {
        const id = `demo-notice-${++issued}`
        notices.set([...notices().slice(1 - NOTICES), { id, title: 'This is a demo', message, tone: 'info' }])
        const timer = window.setTimeout(
          () => notices.set(notices().filter((notice) => notice.id !== id)),
          NOTICE_MS,
        )
        lifetime.addEventListener('abort', () => clearTimeout(timer))
      }
      document.addEventListener(
        'click',
        (event) => {
          const target = event.target instanceof Element ? event.target : null
          const sample = target?.closest<HTMLButtonElement>(`button[name="${SAMPLE_COMMAND}"]`)
          if (sample) return notify(sample.value)
          const application = target?.closest('[data-ui="app-switcher"] a[aria-disabled="true"]')
          if (application)
            notify(`${application.getAttribute('title') ?? 'This application'} is not part of it.`)
        },
        { signal: lifetime },
      )

      // The frame and the site share an origin: a theme chosen on the site arrives here
      // as a storage event.
      window.addEventListener(
        'storage',
        (event) => {
          if (event.key !== THEME_KEY) return
          if (event.newValue === 'light' || event.newValue === 'dark') html.dataset.theme = event.newValue
          else delete html.dataset.theme
        },
        { signal: lifetime },
      )

      // Search is a GET form, as in an application whose server filters the list. Here
      // nothing answers the request, so the rows are filtered in the page.
      const query = searchable(new URLSearchParams(location.search).get('q') ?? '')
      if (!query) return
      const given = new URLSearchParams(location.search).get('q') ?? ''
      for (const input of document.querySelectorAll<HTMLInputElement>('input[type="search"][name="q"]'))
        input.value = given
      const rows = [...document.querySelectorAll<HTMLElement>('[data-ui="list-page"] tbody tr')]
      for (const row of rows) row.hidden = !searchable(row.textContent ?? '').includes(query)
      const summary = document.querySelector('[data-ui="list-page"] [data-ui="pager-summary"]')
      if (summary)
        summary.textContent = `${rows.filter((row) => !row.hidden).length} of ${rows.length} match “${given.trim()}”`
    },
  }
}

export default demoRuntime
