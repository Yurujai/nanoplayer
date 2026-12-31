import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  build: {
    lib: {
      // The barrel, not `sweetamp.ts`: with that entry the build shipped
      // little more than `create`, leaving out what the README documents.
      entry: fileURLToPath(new URL('src/index.ts', import.meta.url)),
      formats: ['es'],
      fileName: () => 'index.js',
    },
    sourcemap: true,
    target: 'es2022',
  },
});
