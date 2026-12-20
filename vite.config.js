import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const entry = (name) => fileURLToPath(new URL(name, import.meta.url));

// Relative base so the built prototype can be previewed from any sub-path
// (dist/ is a self-contained static site, including the dedicated Spinning page).
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: entry('index.html'),
        spinning: entry('spinning.html'),
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    // WSL projects on /mnt/c do not emit native fs events; polling keeps HMR in sync.
    watch: {
      usePolling: true,
      interval: 300,
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
});
