import { defineConfig } from 'vitest/config';

const source = (p: string) => new URL(p, import.meta.url).pathname;

export default defineConfig({
  test: {
    include: ['packages/*/test/**/*.test.ts'],
    // Packages resolve to their source, not `dist`: on a clean checkout tests
    // run before any build, and resolving to `dist` broke CI that way.
    alias: {
      '@sweetamp/core': source('packages/core/src/index.ts'),
      '@sweetamp/ui': source('packages/ui/src/index.ts'),
      '@sweetamp/plugin-captions': source('packages/plugin-captions/src/index.ts'),
      '@sweetamp/plugin-chapters': source('packages/plugin-chapters/src/index.ts'),
      '@sweetamp/plugin-pip': source('packages/plugin-pip/src/index.ts'),
      '@sweetamp/plugin-audio-tracks': source('packages/plugin-audio-tracks/src/index.ts'),
      '@sweetamp/plugin-media-session': source('packages/plugin-media-session/src/index.ts'),
      '@sweetamp/plugin-quality': source('packages/plugin-quality/src/index.ts'),
      '@sweetamp/plugin-resume': source('packages/plugin-resume/src/index.ts'),
      '@sweetamp/plugin-transcript': source('packages/plugin-transcript/src/index.ts'),
      '@sweetamp/plugin-xapi': source('packages/plugin-xapi/src/index.ts'),
      '@sweetamp/plugin-thumbnails': source('packages/plugin-thumbnails/src/index.ts'),
      '@sweetamp/plugin-cast': source('packages/plugin-cast/src/index.ts'),
      '@sweetamp/playlist': source('packages/playlist/src/index.ts'),
      '@sweetamp/plugin-h5p': source('packages/plugin-h5p/src/index.ts'),
      '@sweetamp/plugin-time-links': source('packages/plugin-time-links/src/index.ts'),
      '@sweetamp/plugin-sign-language': source('packages/plugin-sign-language/src/index.ts'),
      '@sweetamp/plugin-analytics': source('packages/plugin-analytics/src/index.ts'),
      '@sweetamp/engine-hls': source('packages/engine-hls/src/index.ts'),
    },
  },
});
