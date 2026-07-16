import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    // Three.js is isolated and lazy-loaded; its minified vendor chunk is intentionally ~556 kB.
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 20 },
            { name: 'gameplay', test: /src[\\/](boss|enemies|weapons|game)[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
})
