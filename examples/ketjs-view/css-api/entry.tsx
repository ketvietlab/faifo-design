import { domHost, type IslandElement, mount } from '@ketvietlab/ketjs-view'
import { start, stop } from 'faifo-design/api/runtime'
import 'faifo-design/styles.css'
import 'faifo-design/api.css'

const root = document.querySelector<HTMLElement>('#example-root')!
const card = mount(domHost(document), root as unknown as IslandElement, () => (
  <article class="grid gap-2 rounded border border-solid border-line bg-surface p-[13px] shadow-sm md:grid-cols-2 md:p-6">
    <h2 class="text-balance text-md font-semibold">Release checklist</h2>
    <details>
      <summary class="hover:text-accent focus-visible:text-accent">Review steps</summary>
      <p class="mt-2 text-ink-secondary">Check the changelog and verify the package build.</p>
    </details>
  </article>
))
start({ root })

window.addEventListener('pagehide', (event) => {
  if (event.persisted) return
  stop()
  card.dispose()
})
