import { Button, htmlFragment, mountLightbox, mountRelationSelect, Section, Stack } from 'faifo-design/html'
import { attachDesignSystemInteractions } from 'faifo-design/runtime'
import { gallery, relation } from './fixtures.js'

/** @param {HTMLElement} root */
export function startExample(root) {
  root.innerHTML = Stack({
    items: [
      htmlFragment(
        Section({
          id: 'gallery-section',
          title: 'Project gallery',
          body: htmlFragment('<div id="project-gallery"></div>'),
        }),
      ),
      htmlFragment(
        Section({
          id: 'owner-section',
          title: 'Project owner',
          body: htmlFragment('<div id="project-owner"></div>'),
        }),
      ),
      htmlFragment(Button({ id: 'remove-islands', label: 'Unmount controls', type: 'button' })),
      htmlFragment('<output id="island-status"></output>'),
    ],
  })

  const galleryHost = root.querySelector('#project-gallery')
  const relationHost = root.querySelector('#project-owner')
  const remove = root.querySelector('#remove-islands')
  const status = root.querySelector('#island-status')
  if (
    !(galleryHost instanceof HTMLElement) ||
    !(relationHost instanceof HTMLElement) ||
    !(remove instanceof HTMLButtonElement) ||
    !status
  )
    throw new Error('Missing project island controls.')
  const lightbox = mountLightbox(galleryHost, { id: 'gallery', config: gallery })
  const picker = mountRelationSelect(relationHost, { id: 'owner', config: relation })
  const dispose = attachDesignSystemInteractions(root)
  const events = new AbortController()

  function destroyIslands() {
    lightbox.destroy()
    picker.destroy()
  }

  remove.addEventListener(
    'click',
    () => {
      destroyIslands()
      root.querySelector('#gallery-section')?.remove()
      root.querySelector('#owner-section')?.remove()
      remove.disabled = true
      status.textContent = 'Controls unmounted.'
    },
    { signal: events.signal },
  )

  return () => {
    events.abort()
    destroyIslands()
    dispose()
  }
}
