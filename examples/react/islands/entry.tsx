/** @jsxImportSource react */

import {
  LightboxIsland,
  type LightboxMountProps,
  RelationSelectIsland,
  type RelationSelectMountProps,
  Section,
  Stack,
  ToastRegion,
} from 'faifo-design/react'
import 'faifo-design/styles.css'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'

// These inline images are identical to the Faifo Design Lightbox specimen.
const picture = (fill: string, label: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" viewBox="0 0 960 720"><rect width="960" height="720" fill="${fill}"/><text x="480" y="380" font-family="sans-serif" font-size="64" fill="#fff" text-anchor="middle">${label}</text></svg>`,
  )}`

const gallery: LightboxMountProps['config'] = {
  thumbnails: 'all',
  items: [
    { src: picture('#1d4ed8', 'Front'), alt: 'Jacket, front', caption: 'Front' },
    { src: picture('#b45309', 'Back'), alt: 'Jacket, back', caption: 'Back' },
    { src: picture('#047857', 'Detail'), alt: 'Jacket, collar detail', caption: 'Collar detail' },
  ],
  labels: {
    open: 'Open {alt}',
    close: 'Close',
    previous: 'Previous image',
    next: 'Next image',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    counter: '{index} / {total}',
  },
}

const owner = {
  name: 'owner',
  ariaLabel: 'Project owner',
  options: [
    { value: 'alex-chen', label: 'Alex Chen' },
    { value: 'priya-nair', label: 'Priya Nair' },
    { value: 'sam-okafor', label: 'Sam Okafor' },
  ],
  labels: {
    choose: 'Choose an owner',
    search: 'Search owners',
    more: 'Browse all',
    noRecords: 'No owners found',
    loading: 'Loading owners',
    loadError: 'Could not load owners',
    dialogTitle: 'Choose an owner',
    close: 'Close',
    select: 'Select',
    create: 'Create owner',
    createNamed: 'Create “{query}”',
    edit: 'Edit',
    save: 'Save',
    cancel: 'Cancel',
    remove: 'Remove',
    confirmRemove: 'Confirm removal',
    retry: 'Retry',
    clear: 'Clear',
    chosen: 'Chosen',
  },
} satisfies RelationSelectMountProps['config']

function ProjectIslands() {
  const [selected, setSelected] = useState('')
  const [demoToastCount, setDemoToastCount] = useState(0)

  return (
    <Stack
      items={[
        <Section
          key="gallery"
          title="Project gallery"
          body={<LightboxIsland id="project-gallery" config={gallery} />}
        />,
        <Section
          key="owner"
          title="Project owner"
          body={
            <Stack
              items={[
                <RelationSelectIsland
                  key="picker"
                  id="project-owner"
                  config={owner}
                  onChange={([id]) => {
                    const label = owner.options.find(({ value }) => value === id)?.label
                    const demoName = id?.startsWith('demo:') ? id.slice('demo:'.length) : ''
                    setSelected(label ?? demoName)
                  }}
                  onCreate={(query) => {
                    setDemoToastCount((count) => count + 1)
                    return { value: `demo:${query}`, label: query }
                  }}
                />,
                <output key="selection" id="owner-selection">
                  {selected && `Selected owner: ${selected}.`}
                </output>,
              ]}
            />
          }
        />,
        <ToastRegion
          key="notifications"
          label="Notifications"
          toasts={
            demoToastCount > 0
              ? [{ id: `demo-create-${demoToastCount}`, title: 'This is a demo: nothing was saved.' }]
              : []
          }
        />,
      ]}
    />
  )
}

createRoot(document.querySelector('#example-root')!).render(<ProjectIslands />)
