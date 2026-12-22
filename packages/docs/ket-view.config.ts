// File: packages/docs/ket-view.config.ts
import { defineConfig } from '@faifoapp/ketjs-view-tools'

export default defineConfig({
  pages: 'pages',
  styles: ['site/styles.css'],
  islands: {
    // The application island: header, navigation between pages, runtime and examples.
    'site-app': 'site/app.tsx',
    // Catalogue specimens name their islands `design-system.<name>`; the static
    // builder takes kebab-case names, so site/demos.tsx rewrites the host to these.
    // The application island starts them (site/islands.ts lists the same names).
    'ds-faifo-grid': { entry: 'site/islands.ts', export: 'faifoGridIsland' },
    'ds-lightbox-update-demo': { entry: 'site/islands.ts', export: 'lightboxUpdateDemoIsland' },
    'ds-timeline-board-demo': { entry: 'site/islands.ts', export: 'timelineBoardDemoIsland' },
    'ds-picture-grid-demo': { entry: 'site/islands.ts', export: 'pictureGridDemoIsland' },
    // The demo application the home page frames: pages of their own, outside the site shell.
    'demo-app': 'site/demo-runtime.tsx',
  },
  base: '/',
  host: '127.0.0.1',
  port: 3710,
})
