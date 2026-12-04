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
      <details>
        <summary className="hover:text-accent focus-visible:text-accent">Review steps</summary>
        <p className="mt-2 text-ink-secondary">Check the changelog and verify the package build.</p>
      </details>
    </article>
  )
}

const root = createRoot(document.querySelector<HTMLElement>('#example-root')!)
root.render(<ReleaseCard />)

window.addEventListener('pagehide', (event) => {
  if (!event.persisted) root.unmount()
})
