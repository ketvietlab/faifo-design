// Browser entries for the islands catalogue specimens render. They are imported from
// the package source rather than its entry so the documentation bundle carries these
// islands and not the whole catalogue.
import type { IslandRegistry } from '@faifoapp/ketjs-view'
import { lightboxUpdateDemo } from '../../faifo-design/src/catalogue/lightbox-update-demo.tsx'
import { pictureGridDemo } from '../../faifo-design/src/catalogue/picture-grid-demo.tsx'
import { timelineBoardDemo } from '../../faifo-design/src/catalogue/timeline-board-demo.tsx'
import { faifoGrid } from '../../faifo-design/src/interactions/faifo-grid/index.tsx'

export {
  faifoGrid as faifoGridIsland,
  lightboxUpdateDemo as lightboxUpdateDemoIsland,
  pictureGridDemo as pictureGridDemoIsland,
  timelineBoardDemo as timelineBoardDemoIsland,
}

/**
 * The static pages write the host of an example island as this element in place of the
 * island host, so the page-wide hydration passes over it. The application island turns
 * it back into a host and hydrates it itself: it is what replaces a page without a
 * document load, and only the manager that started an island can dispose it.
 */
export const DEFERRED_ISLAND_TAG = 'deferred-island'

/** Every island an example may render, by the name ket-view.config.ts registers it under. */
export const exampleIslands: IslandRegistry = {
  'ds-faifo-grid': faifoGrid,
  'ds-lightbox-update-demo': lightboxUpdateDemo,
  'ds-picture-grid-demo': pictureGridDemo,
  'ds-timeline-board-demo': timelineBoardDemo,
}
