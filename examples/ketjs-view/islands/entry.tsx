// Faifo island controllers compose in one mounted view. Signals share the
// picker selection with the gallery and publish a fresh toast for each create.
import { domHost, type IslandElement, mount, signal } from '@ketvietlab/ketjs-view'
import { createLightboxView, createRelationSelectView, Section, Stack, ToastRegion } from 'faifo-design'
import 'faifo-design/styles.css'
import { gallery, owners } from './fixtures.ts'

const root = document.querySelector<HTMLElement>('#example-root')!
const islandRoot = root as unknown as IslandElement
const selection = signal('')
const demoToastCount = signal(0)

const lightbox = createLightboxView({ id: 'project-gallery', config: gallery })
// Local options and callbacks keep this picker independent of a KetJS host.
const relation = createRelationSelectView(
  { id: 'project-owner', config: owners },
  {
    onChange: ([id]) => selection.set(owners.options.find(({ value }) => value === id)?.label ?? ''),
    onCreate: () => {
      demoToastCount.set((count) => count + 1)
    },
  },
)

const view = mount(domHost(document), islandRoot, () => (
  <Stack
    items={[
      <Section
        title="Project gallery"
        body={
          <Stack items={[lightbox.view(), <output>{selection() && `Selected: ${selection()}.`}</output>]} />
        }
      />,
      <Section title="Project owner" body={relation.view()} />,
      <ToastRegion
        label="Owner notifications"
        toasts={
          demoToastCount()
            ? [{ id: `demo-${demoToastCount()}`, title: 'This is a demo: nothing was saved.' }]
            : []
        }
      />,
    ]}
  />
))

const lifetime = new AbortController()
lightbox.mount?.({ root: islandRoot, lifetime: lifetime.signal })
relation.mount?.({ root: islandRoot, lifetime: lifetime.signal })
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return
  lifetime.abort()
  relation.dispose?.()
  view.dispose()
})
