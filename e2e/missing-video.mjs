/*
 * Files that do not exist. Browsers report that on the <source>, not on the
 * <video>, so only a real one can tell (docs/browser-quirks.md#source-error).
 *
 *   pnpm build && node missing-video.mjs
 */
import { chromium, firefox, webkit } from 'playwright';
import { serve } from './server.mjs';

const mp4 = (...files) => files.map((f) => ({ src: `/${f}.mp4`, type: 'video/mp4' }));
const film = (...files) => ({ id: 'film', role: 'presenter', audio: true, sources: mp4(...files) });
const notes = (...files) => ({ id: 'notes', role: 'presentation', audio: false, sources: mp4(...files) });
const CASES = [
  { what: 'one video, missing', streams: [film('gone')], fails: true },
  { what: 'the second video missing', streams: [film('film'), notes('gone')], fails: true },
  { what: 'every alternative missing', streams: [film('gone', 'gone-too')], fails: true },
  { what: 'the first alternative missing, the second there', streams: [film('gone', 'film')] },
  { what: 'the intro missing', streams: [film('film')], intro: { sources: mp4('gone') } },
  { what: 'missing, and there on "Try again"', streams: [film('later')], fails: true, retry: true },
];

const DIST = new URL('../packages/sweetamp/dist/', import.meta.url);
const FILM = new URL('../demo/public/film/', import.meta.url);
const server = await serve(5207, (path) => {
  if (path === '/sweetamp.min.js') return new URL(path.slice(1), DIST);
  if (path === '/film.mp4' || path === '/notes.mp4') return new URL(path.slice(1), FILM);
  if (path !== '/') return undefined;
  return { html: '<!doctype html><html lang="en"><body><div id="p"></div><script src="/sweetamp.min.js"></script>' };
});

let failures = 0;
async function run(name, type) {
  const browser = name === 'Chromium'
    ? await type.launch({ channel: 'chrome' }).catch(() => type.launch())
    : await type.launch();
  const lines = await Promise.all(CASES.map(async ({ what, fails, retry, ...manifest }) => {
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    try {
      await page.goto('http://127.0.0.1:5207/');
      await page.evaluate((m) => { window.p = SweetAmp.create('#p', { manifest: { id: 'x', ...m } }); }, manifest);
      await page.click('.sa__poster-play');
      if (fails) {
        const button = page.locator('.sa__error:not([hidden]) .sa__error-retry');
        await button.waitFor();
        if (retry) {
          await page.route('**/later.mp4', (route) => route.continue({ url: 'http://127.0.0.1:5207/film.mp4' }));
          await button.click();
        }
      }
      if (!fails || retry) {
        await page.waitForFunction(() => window.p.currentTime > 0.5);
        if (await page.locator('.sa__error:not([hidden])').count()) throw new Error('plays with an error shown');
      }
      return `  ✓ ${what}`;
    } catch (error) {
      failures++;
      return `  ✗ ${what}: ${String(error.message).split('\n')[0]}`;
    } finally {
      await page.close();
    }
  }));
  await browser.close();
  console.log(`\n${name}\n${lines.join('\n')}`);
}
await Promise.all([run('Chromium', chromium), run('Firefox', firefox), run('WebKit', webkit)]);

server.close();
console.log(failures === 0 ? '\nAll good.\n' : `\n${failures} failure(s).\n`);
process.exit(failures === 0 ? 0 : 1);
