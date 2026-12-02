import type { LightboxConfig, RelationSelectConfig } from 'faifo-design'

function picture(fill: string, label: string) {
  // The catalogue Lightbox uses these same inline SVG specimens.
  const image = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" viewBox="0 0 960 720"><rect width="960" height="720" fill="${fill}"/><text x="480" y="380" font-family="sans-serif" font-size="64" fill="#fff" text-anchor="middle">${label}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(image)}`
}

export const gallery: LightboxConfig = {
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

export const owners = {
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
} satisfies RelationSelectConfig
