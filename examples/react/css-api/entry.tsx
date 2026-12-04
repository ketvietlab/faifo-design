/** @jsxImportSource react */

import { start, stop } from 'faifo-design/api/runtime'
import { useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import 'faifo-design/styles.css'
import 'faifo-design/api.css'

function ReleaseCard() {
  const card = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!card.current) return
    start({ root: card.current })
    return stop
  }, [])

  return (
    <article
      ref={card}
      className="grid gap-2 rounded border border-solid border-line bg-surface p-[13px] shadow-sm md:grid-cols-2 md:p-6"
    >
      <h2 className="text-balance text-md font-semibold">Release checklist</h2>
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-2 hover:text-accent focus-visible:text-accent motion-safe:transition-colors">
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-4 fill-none stroke-current stroke-2 drop-shadow-sm motion-safe:transition-transform group-open:rotate-90"
          >
            <path d="m6 3 5 5-5 5" />
          </svg>
          Review steps
        </summary>
        <table className="mt-2 w-full table-fixed border-collapse text-ink-secondary">
          <caption className="sr-only">Release review checklist</caption>
          <tbody>
            <tr>
              <th scope="row" className="py-2 text-start">
                Changelog
              </th>
              <td>Confirm the entry</td>
            </tr>
            <tr>
              <th scope="row" className="py-2 text-start">
                Package
              </th>
              <td>Verify the build</td>
            </tr>
          </tbody>
        </table>
      </details>
    </article>
  )
}

const root = createRoot(document.querySelector<HTMLElement>('#example-root')!)
root.render(<ReleaseCard />)

window.addEventListener('pagehide', (event) => {
  if (!event.persisted) root.unmount()
})
