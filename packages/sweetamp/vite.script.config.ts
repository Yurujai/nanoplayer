import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { banner } from './banner.mjs';
import { alias } from './parts.mjs';

const src = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Everything in one file: a `<script>` tag cannot resolve imports.
export default defineConfig({
  resolve: { alias: { ...alias, './hls-npm.js': src('src/hls-page.ts') } },
  build: {
    emptyOutDir: false,
    lib: {
      entry: src('src/index.ts'),
      name: 'SweetAmp',
      // UMD does not replace the IIFE: with RequireJS on the page (Moodle) a UMD
      // `<script src>` registers as an anonymous module and creates no global.
      // Checked by e2e/integration.mjs.
      formats: ['iife', 'umd'],
      fileName: (format) => (format === 'iife' ? 'sweetamp.min.js' : 'sweetamp.umd.js'),
    },
    sourcemap: true,
    target: 'es2022',
    rollupOptions: { output: { exports: 'named', postBanner: banner } },
  },
});
