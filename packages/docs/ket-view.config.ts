// File: packages/docs/ket-view.config.ts
import { defineConfig } from '@ketvietlab/ketjs-view-tools'

export default defineConfig({
  pages: 'pages',
  styles: ['site/styles.css'],
  islands: {
    'site-header': 'site/header.tsx',
    // Catalogue specimens name their islands `design-system.<name>`; the static
    // builder takes kebab-case names, so site/demos.mjs rewrites the host to these.
    'ds-faifo-grid': { entry: 'site/islands.ts', export: 'faifoGridIsland' },
    'ds-picture-grid-demo': { entry: 'site/islands.ts', export: 'pictureGridDemoIsland' },
  },
  base: '/',
  host: '127.0.0.1',
  port: 3710,
})
