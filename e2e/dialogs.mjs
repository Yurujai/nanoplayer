/*
 * Dialogs over the player keep the keyboard: Tab never reaches the controls
 * behind, nor an activity's own page leaves the viewer out of it, and closing
 * gives the focus back.
 *
 *   node dialogs.mjs        needs `pnpm build` first
 */
import { chromium, firefox } from 'playwright';
import { serve } from './server.mjs';

const player = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Test</title>
<a href="#before">Before</a><div id="player" style="width:900px"></div><a href="#after">After</a>
<script src="/sweetamp.js"></script><script>
  window.player = SweetAmp.create('#player', { lang: 'en', muted: true, plugins: { resume: false }, manifest: { id: 'x',
    streams: [{ id: 'film', role: 'presenter', audio: true, sources: [{ src: '/film.mp4', type: 'video/mp4' }] }],
    annotations: [{ kind: 'h5p', start: 1, data: { src: '/activity', title: 'Quick check' } }] } });
</script></html>`;
const activity = '<!doctype html><html lang="en"><title>Activity</title><button>One</button><button>Two</button></html>';

const server = await serve(5208, (path) => {
  if (path === '/') return { html: player };
  if (path === '/activity') return { html: activity };
  const file = path === '/sweetamp.js' ? '../packages/sweetamp/dist/sweetamp.min.js' : `../demo/public/film${path}`;
  return new URL(file, import.meta.url);
});

let failures = 0;
// Not WebKit: by default it does not tab to buttons (docs/browser-quirks.md#webkit-tab).
const results = await Promise.all([['Chromium', chromium], ['Firefox', firefox]].map(async ([name, engine]) => {
  const lines = [`\n[${name}] dialogs`];
  const check = (what, good, detail = '') => {
    lines.push(`  ${good ? '✓' : '✗'} ${what}${good || !detail ? '' : ` — ${detail}`}`);
    if (!good) failures++;
  };
  const browser = await engine.launch();
  const p = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  await p.goto('http://127.0.0.1:5208/');

  /** Where the focus goes in a full turn each way, by what it is inside of. */
  const escapes = async (dialog) => {
    const out = new Set();
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 8; i++) {
        await p.keyboard.press(key);
        const where = await p.evaluate((selector) => {
          const a = document.activeElement;
          return a?.closest(selector) ? null : a?.getAttribute('aria-label') ?? a?.textContent?.slice(0, 20) ?? 'nothing';
        }, dialog);
        if (where !== null) out.add(where);
      }
    }
    return [...out];
  };

  await p.focus('#player');
  await p.keyboard.press('?');
  let out = await escapes('.sa__dialog');
  check('the shortcuts keep the focus', out.length === 0, out.join(', '));
  await p.keyboard.press('Escape');
  check('closing them gives it back', await p.evaluate(() => document.activeElement?.id === 'player'));

  await p.focus('.sa__poster-play');
  await p.keyboard.press('Enter');
  await p.waitForSelector('.sa-h5p');
  await p.frameLocator('.sa-h5p iframe').locator('button').first().waitFor();
  out = await escapes('.sa-h5p');
  check('an activity keeps the focus, its own page included', out.length === 0, out.join(', '));
  await p.focus('.sa-h5p__continue');
  await p.keyboard.press('Enter');
  check('continuing gives it back and plays on', await p.evaluate(() => !!document.activeElement?.closest('#player')
    && !document.querySelector('.sa [inert]') && !window.player.paused));
  await browser.close();
  return lines.join('\n');
}));

server.close();
console.log(results.join('\n'));
console.log(failures ? `\n${failures} failure(s).` : '\nAll good.');
process.exit(failures ? 1 : 0);
