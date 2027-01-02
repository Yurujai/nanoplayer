import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { siteChrome } from './site-chrome';

// Points at the packages' source, not their build, so changes show up at once.
export default defineConfig({
  // Relative paths: a fork's GitHub Pages serves the site under /<repo>/.
  base: './',
  plugins: [siteChrome()],
  resolve: {
    alias: {
      sweetamp: fileURLToPath(new URL('../packages/sweetamp/src/index.ts', import.meta.url)),
      '@sweetamp/core': fileURLToPath(new URL('../packages/core/src/index.ts', import.meta.url)),
      '@sweetamp/ui': fileURLToPath(new URL('../packages/ui/src/index.ts', import.meta.url)),
      '@sweetamp/engine-hls': fileURLToPath(
        new URL('../packages/engine-hls/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-captions': fileURLToPath(
        new URL('../packages/plugin-captions/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-chapters': fileURLToPath(
        new URL('../packages/plugin-chapters/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-pip': fileURLToPath(
        new URL('../packages/plugin-pip/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-audio-tracks': fileURLToPath(
        new URL('../packages/plugin-audio-tracks/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-media-session': fileURLToPath(
        new URL('../packages/plugin-media-session/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-quality': fileURLToPath(
        new URL('../packages/plugin-quality/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-resume': fileURLToPath(
        new URL('../packages/plugin-resume/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-transcript': fileURLToPath(
        new URL('../packages/plugin-transcript/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-thumbnails': fileURLToPath(
        new URL('../packages/plugin-thumbnails/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-cast': fileURLToPath(
        new URL('../packages/plugin-cast/src/index.ts', import.meta.url)),
      '@sweetamp/playlist': fileURLToPath(
        new URL('../packages/playlist/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-xapi': fileURLToPath(
        new URL('../packages/plugin-xapi/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-analytics': fileURLToPath(
        new URL('../packages/plugin-analytics/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-h5p': fileURLToPath(
        new URL('../packages/plugin-h5p/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-time-links': fileURLToPath(
        new URL('../packages/plugin-time-links/src/index.ts', import.meta.url)),
      '@sweetamp/plugin-sign-language': fileURLToPath(
        new URL('../packages/plugin-sign-language/src/index.ts', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      input: {
        index: fileURLToPath(new URL('index.html', import.meta.url)),
        video: fileURLToPath(new URL('video/index.html', import.meta.url)),
        live: fileURLToPath(new URL('live/index.html', import.meta.url)),
        bench: fileURLToPath(new URL('bench/index.html', import.meta.url)),
        playlist: fileURLToPath(new URL('playlist/index.html', import.meta.url)),
        manifest: fileURLToPath(new URL('manifest/index.html', import.meta.url)),
        frameworks: fileURLToPath(new URL('frameworks/index.html', import.meta.url)),
        api: fileURLToPath(new URL('api/index.html', import.meta.url)),
        guides: fileURLToPath(new URL('guides/index.html', import.meta.url)),
        help: fileURLToPath(new URL('help/index.html', import.meta.url)),
        analytics: fileURLToPath(new URL('analytics/index.html', import.meta.url)),
      },
    },
  },
  server: { port: 5180 },
});
