import {
  Button,
  htmlFragment,
  mountLightbox,
  mountRelationSelect,
  Section,
  Stack,
  Toast,
  ToastRegion,
} from 'faifo-design/html'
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
      htmlFragment(ToastRegion({ label: 'Demo notifications', toasts: [] })),
    ],
  })

  const galleryHost = root.querySelector('#project-gallery')
  const relationHost = root.querySelector('#project-owner')
  const remove = root.querySelector('#remove-islands')
  const status = root.querySelector('#island-status')
  const notifications = root.querySelector('[data-ui="toast-region"]')
  if (
    !(galleryHost instanceof HTMLElement) ||
    !(relationHost instanceof HTMLElement) ||
    !(remove instanceof HTMLButtonElement) ||
    !status ||
    !notifications
  )
    throw new Error('Missing project island controls.')
  const lightbox = mountLightbox(galleryHost, { id: 'gallery', config: gallery })
  const picker = mountRelationSelect(relationHost, {
    id: 'owner',
    config: relation,
    onCreate(query) {
      notifications.innerHTML = Toast({
        id: 'demo-create-owner',
        title: 'This is a demo: nothing was saved.',
      })
      // Returning an option adds it to the picker for this preview only.
      return { value: `demo:${query}`, label: query }
    },
  })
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
