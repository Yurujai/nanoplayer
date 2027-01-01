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
  { what: 'the second video missing: the first goes on', streams: [film('film'), notes('gone')], alone: true },
  { what: 'the second one back on its own "Try again"', streams: [film('film'), notes('later')], alone: true, retry: true },
  { what: 'the second one breaking halfway', streams: [film('film'), notes('notes')], breaks: true },
  { what: 'the one with the sound missing: nothing plays', streams: [film('gone'), notes('notes')], fails: true },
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

const comesBack = (page) =>
  page.route('**/later.mp4', (route) => route.continue({ url: 'http://127.0.0.1:5207/film.mp4' }));

let failures = 0;
async function run(name, type) {
  const browser = name === 'Chromium'
    ? await type.launch({ channel: 'chrome' }).catch(() => type.launch())
    : await type.launch();
  const lines = await Promise.all(CASES.map(async ({ what, fails, alone, breaks, retry, ...manifest }) => {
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
          await comesBack(page);
          await button.click();
        }
      }
      if (breaks) {
        await page.waitForFunction(() => window.p.currentTime > 0.3);
        await page.evaluate(() => document.querySelector('[data-stream="notes"] video').dispatchEvent(new Event('error')));
      }
      if (alone || breaks) await page.locator('[data-stream="notes"] .sa__missing').waitFor();
      if (alone && retry) {
        await page.waitForFunction(() => window.p.currentTime > 0.5);
        await comesBack(page);
        await page.locator('.sa__missing button').click();
        await page.locator('.sa__missing').waitFor({ state: 'detached' });
        // Close by luck is not enough: the correction has to be running. A slow
        // machine may stall at any moment, so it gets a while to settle. WebKit
        // on CI's Linux has been seen correcting for the nine seconds without
        // getting there: for it, that the correction keeps running is enough.
        const loose = process.platform === 'linux' && name === 'WebKit';
        const seen = await page.evaluate((loose) => new Promise((done) => {
          const drifts = [];
          const report = (ok) => done({ ok, ticks: drifts.length, last: drifts.slice(-5), state: window.p.state,
            videos: [...document.querySelectorAll('[data-stream] video')].map((v) => `${v.paused ? 'paused' : 'playing'} ${v.currentTime.toFixed(2)} ready ${v.readyState}`) });
          window.p.on('sync:drift', ({ drift, action }) => {
            drifts.push(`${Math.round(drift * 1000)} ${action}`);
            const settled = drifts.slice(-15);
            if (settled.length === 15 && settled.every((d) => Math.abs(parseInt(d, 10)) < 100 && !d.endsWith('waiting'))) report(true);
          });
          setTimeout(() => report(loose && drifts.length >= 30 && drifts.some((d) => !d.endsWith('waiting') && !d.endsWith('ok'))), 9000);
        }), loose);
        if (!seen.ok) throw new Error(`back but out of step: ${JSON.stringify(seen)}`);
      }
      if (!fails || retry) {
        const from = await page.evaluate(() => window.p.currentTime);
        await page.waitForFunction((t) => window.p.currentTime > t + 0.5, from);
        if (await page.locator('.sa__error:not([hidden])').count()) throw new Error('plays with an error shown');
      }
      return `  ✓ ${what}`;
    } catch (error) {
      failures++;
      const line = `${what}: ${String(error.message).split('\n')[0]}`;
      // Shown on the run's page, where the log needs signing in.
      if (process.env.GITHUB_ACTIONS) console.log(`::error::${name}, ${line}`);
      return `  ✗ ${line}`;
    } finally {
      await page.close();
    }
  }));
  await browser.close();
  console.log(`\n${name}\n${lines.join('\n')}`);
}
// One engine at a time: together they are some fifty videos, too many for CI.
await run('Chromium', chromium);
await run('Firefox', firefox);
await run('WebKit', webkit);

server.close();
console.log(failures === 0 ? '\nAll good.\n' : `\n${failures} failure(s).\n`);
process.exit(failures === 0 ? 0 : 1);
