import { defineConfig } from 'vite';

// The v4 redesign is a static single-page site (index.html + public/assets).
// Three.js is loaded from CDN via an import map at runtime, so Rollup must
// treat "three" (and its addons) as external instead of bundling them.
// Vite copies public/ verbatim and emits dist/index.html; the Express
// backend serves dist/ and the /api routes on the same origin in production.
export default defineConfig({
  build: {
    outDir: 'dist',
    rollupOptions: {
      external: [/^three($|\/)/],
    },
  },
  server: {
    proxy: {
      // Proxy API requests to the Express backend during development
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
