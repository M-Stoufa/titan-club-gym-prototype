import { defineConfig } from 'vite';

// Relative base so the built prototype can be previewed from any sub-path
// (dist/ is a self-contained static site).
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
});
