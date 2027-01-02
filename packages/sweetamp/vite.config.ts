import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { banner } from './banner.mjs';
import { alias, parts } from './parts.mjs';

// One build for every entry, so they share the core through common chunks: with
// a copy in each, a plugin registers in a registry nobody reads and never
// activates, silently (e2e/dist.mjs).
export default defineConfig({
  resolve: { alias },
  build: {
    lib: {
      entry: {
        index: fileURLToPath(new URL('src/index.ts', import.meta.url)),
        ...Object.fromEntries(parts.map(({ subpath, source }) => [subpath, source])),
      },
      formats: ['es'],
      fileName: (_format, entry) => `${entry}.js`,
    },
    rollupOptions: {
      external: ['hls.js'],
      output: {
        chunkFileNames: 'chunks/[name]-[hash].js',
        // Only the two a player can be created from, not to repeat it in every bundle.
        postBanner: ({ isEntry, name }) => (isEntry && ['index', 'core'].includes(name) ? banner : ''),
      },
    },
    sourcemap: true,
    target: 'es2022',
  },
});
