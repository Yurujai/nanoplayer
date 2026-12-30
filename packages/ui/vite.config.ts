import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: {
      '@sweetamp/core': fileURLToPath(new URL('../core/src/index.ts', import.meta.url)),
    },
  },
  build: {
    lib: {
      entry: fileURLToPath(new URL('src/index.ts', import.meta.url)),
      name: 'SweetAmpUI',
      formats: ['es'],
      fileName: () => 'index.js',
    },
    // Core stays external: bundling it gives each package its own plugin
    // registry singleton, and plugins silently never activate (e2e dist.mjs).
    rollupOptions: { external: ['@sweetamp/core'] },
    sourcemap: true,
    target: 'es2022',
  },
});
