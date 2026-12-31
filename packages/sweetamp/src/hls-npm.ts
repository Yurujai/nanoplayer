import { createHlsEngineFactory } from '@sweetamp/engine-hls';
import { pageHls } from './hls-page.js';

/** The page's own hls.js if it has one; otherwise the npm package, downloaded when HLS first plays. */
export const hls = createHlsEngineFactory(
  async () => pageHls() ?? (await import('hls.js')).default,
);
