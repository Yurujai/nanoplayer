import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const src = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Unlike the other packages nothing is externalised: a `<script>` tag cannot resolve imports.
export default defineConfig({
  resolve: {
    alias: {
      '@sweetamp/core': src('../core/src/index.ts'),
      '@sweetamp/ui': src('../ui/src/index.ts'),
      '@sweetamp/engine-hls': src('../engine-hls/src/index.ts'),
      '@sweetamp/plugin-captions': src('../plugin-captions/src/index.ts'),
      '@sweetamp/plugin-chapters': src('../plugin-chapters/src/index.ts'),
      '@sweetamp/plugin-pip': src('../plugin-pip/src/index.ts'),
      '@sweetamp/plugin-audio-tracks': src('../plugin-audio-tracks/src/index.ts'),
      '@sweetamp/plugin-media-session': src('../plugin-media-session/src/index.ts'),
      '@sweetamp/plugin-quality': src('../plugin-quality/src/index.ts'),
      '@sweetamp/plugin-resume': src('../plugin-resume/src/index.ts'),
      '@sweetamp/plugin-transcript': src('../plugin-transcript/src/index.ts'),
      '@sweetamp/plugin-xapi': src('../plugin-xapi/src/index.ts'),
      '@sweetamp/plugin-thumbnails': src('../plugin-thumbnails/src/index.ts'),
      '@sweetamp/plugin-cast': src('../plugin-cast/src/index.ts'),
      '@sweetamp/playlist': src('../playlist/src/index.ts'),
      '@sweetamp/plugin-h5p': src('../plugin-h5p/src/index.ts'),
      '@sweetamp/plugin-time-links': src('../plugin-time-links/src/index.ts'),
      '@sweetamp/plugin-sign-language': src('../plugin-sign-language/src/index.ts'),
      '@sweetamp/plugin-analytics': src('../plugin-analytics/src/index.ts'),
    },
  },
  build: {
    lib: {
      entry: src('src/index.ts'),
      name: 'SweetAmp',
      // UMD does not replace the IIFE: with RequireJS on the page (Moodle) a UMD
      // `<script src>` registers as an anonymous module and creates no global.
      // Checked by e2e/integration.mjs.
      formats: ['es', 'iife', 'umd'],
      fileName: (format) => {
        if (format === 'iife') return 'sweetamp.min.js';
        if (format === 'umd') return 'sweetamp.umd.js';
        return 'index.js';
      },
    },
    sourcemap: true,
    target: 'es2022',
    rollupOptions: { output: { exports: 'named' } },
  },
});
