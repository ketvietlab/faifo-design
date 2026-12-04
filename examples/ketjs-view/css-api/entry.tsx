import { domHost, type IslandElement, mount } from '@ketvietlab/ketjs-view'
import { start, stop } from 'faifo-design/api/runtime'
import 'faifo-design/styles.css'
import 'faifo-design/api.css'

const root = document.querySelector<HTMLElement>('#example-root')!
const card = mount(domHost(document), root as unknown as IslandElement, () => (
  <article class="grid gap-2 rounded border border-solid border-line bg-surface p-[13px] shadow-sm md:grid-cols-2 md:p-6">
    <h2 class="text-balance text-md font-semibold">Release checklist</h2>
    <details class="group">
      <summary class="flex cursor-pointer list-none items-center gap-2 hover:text-accent focus-visible:text-accent motion-safe:transition-colors">
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          class="size-4 fill-none stroke-current stroke-2 drop-shadow-sm motion-safe:transition-transform group-open:rotate-90"
        >
          <path d="m6 3 5 5-5 5" />
        </svg>
        Review steps
      </summary>
      <table class="mt-2 w-full table-fixed border-collapse text-ink-secondary">
        <caption class="sr-only">Release review checklist</caption>
        <tbody>
          <tr>
            <th scope="row" class="py-2 text-start">
              Changelog
            </th>
            <td>Confirm the entry</td>
          </tr>
          <tr>
            <th scope="row" class="py-2 text-start">
              Package
            </th>
            <td>Verify the build</td>
          </tr>
        </tbody>
      </table>
    </details>
  </article>
))
start({ root })

window.addEventListener('pagehide', (event) => {
  if (event.persisted) return
  stop()
  card.dispose()
})
