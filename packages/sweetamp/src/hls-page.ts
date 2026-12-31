import { createHlsEngineFactory, type HlsConstructor } from '@sweetamp/engine-hls';

export const pageHls = () => (globalThis as { Hls?: HlsConstructor }).Hls;

/**
 * HLS on Chrome, Firefox and Edge through a `window.Hls` the page loaded from a
 * CDN. The `<script>` file never carries hls.js: it cannot resolve the npm
 * package, and MP4-only pages would pay for it. Without it, Safari and iOS
 * still play HLS natively.
 */
export const hls = createHlsEngineFactory(
  async () => {
    const Hls = pageHls();
    if (!Hls) throw new Error('window.Hls is gone');
    return Hls;
  },
  { isAvailable: () => typeof pageHls() === 'function' },
);
