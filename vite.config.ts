import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// Relative base so the build works from any path, including GitHub Pages'
// /inheritance/ subpath. The atlas ships alongside the game.
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        habitat: resolve(import.meta.dirname, 'habitat.html'),
      },
    },
  },
})
