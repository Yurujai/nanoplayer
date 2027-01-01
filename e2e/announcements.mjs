/*
 * What a screen reader is given to say, in three engines: every message the live
 * region gets while playing, using shortcuts, dragging and pressing toggles.
 *
 * Heard with VoiceOver in Safari: the region's name came twice before each
 * message, and the volume, the position and the toggles changed in silence.
 * axe sees nothing wrong in any of that. It does not replace listening.
 *
 *   node announcements.mjs        needs `pnpm build` first
 */
import { chromium, firefox, webkit } from 'playwright';
import { serve } from './server.mjs';

const page = (intro) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>Test</title>
<div id="player" style="width:900px"></div><script src="/sweetamp.js"></script><script>
  SweetAmp.create('#player', { lang: 'en', plugins: { resume: false }, manifest: { id: 'x', title: 'Film',
    ${intro ? "intro: { sources: [{ src: '/intro.mp4', type: 'video/mp4' }] }," : ''}
    streams: [{ id: 'film', role: 'presenter', audio: true, sources: [{ src: '/film.mp4', type: 'video/mp4' }] }],
    textTracks: [{ src: '/en.vtt', lang: 'en', label: 'English', kind: 'captions', default: true }] } });
  window.heard = [];
  const region = document.querySelector('#player > [role=status]');
  new MutationObserver(() => window.heard.push(region.textContent)).observe(region, { childList: true, characterData: true, subtree: true });
</script></html>`;

const server = await serve(5207, (path) => {
  if (path === '/' || path === '/intro') return { html: page(path === '/intro') };
  const file = path === '/sweetamp.js' ? '../packages/sweetamp/dist/sweetamp.min.js' : `../demo/public/film${path}`;
  return new URL(file, import.meta.url);
});

let failures = 0;
const results = await Promise.all([['Chromium', chromium], ['Firefox', firefox], ['WebKit', webkit]].map(async ([name, engine]) => {
  const lines = [`\n[${name}] what is announced`];
  const browser = name === 'Chromium'
    ? await engine.launch({ channel: 'chrome' }).catch(() => engine.launch())
    : await engine.launch();
  const p = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  /** Does something, waits for the messages to settle and checks them all. */
  const heard = async (what, expected, act) => {
    await p.evaluate(() => { window.heard.length = 0; });
    await act();
    await p.waitForTimeout(1300);
    const got = await p.evaluate(() => window.heard);
    const ok = got.length === expected.length && expected.every((e, i) => (e instanceof RegExp ? e.test(got[i]) : e === got[i]));
    lines.push(`  ${ok ? '✓' : '✗'} ${what}: ${JSON.stringify(got)}${ok ? '' : ` — expected ${expected.join(', ')}`}`);
    if (!ok) failures++;
  };
  const key = (k) => () => p.keyboard.press(k);
  const slider = (label) => p.locator(`#player input[aria-label="${label}"]`);

  // However long it takes to load: the wait for the message counts from there.
  const start = async () => {
    await p.click('.sa__poster-play');
    await p.waitForFunction(() => [...document.querySelectorAll('#player video')].some((v) => v.currentTime > 0));
  };

  await p.goto('http://127.0.0.1:5207/');
  await heard('starting', ['Playing'], start);
  await p.focus('#player');
  await heard('space', ['Paused'], key('Space'));
  await heard('volume down', ['Volume 95%'], key('ArrowDown'));
  await heard('mute', ['Muted'], key('m'));
  await heard('unmute', ['Volume 95%'], key('m'));
  await heard('forward', [/^\d+ seconds$/], key('ArrowRight'));
  await heard('to the middle', [/^\d+ seconds$/], key('5'));
  await heard('the bar, with the mouse', [/^\d+ seconds$/], async () => {
    const box = await slider('Seek').boundingBox();
    await p.mouse.click(box.x + box.width * 0.25, box.y + box.height / 2);
  });
  await p.focus('#player');
  await heard('subtitles, pressed from outside', ['Subtitles: off'],
    () => p.evaluate(() => document.querySelector('#player [data-control=captions]').click()));

  await slider('Seek').focus();
  const before = await slider('Seek').getAttribute('aria-valuetext');
  await heard('an arrow on the bar, which speaks for itself', [], key('ArrowRight'));
  const after = await slider('Seek').getAttribute('aria-valuetext');
  const moved = parseInt(after, 10) - parseInt(before, 10);
  lines.push(`  ${moved === 5 ? '✓' : '✗'} and moves five seconds: ${before} → ${after}`);
  if (moved !== 5) failures++;

  await p.goto('http://127.0.0.1:5207/intro');
  await heard('starting with an intro', ['Intro'], start);
  await browser.close();
  return lines.join('\n');
}));

server.close();
console.log(results.join('\n'));
console.log(failures ? `\n${failures} failure(s).` : '\nAll good.');
process.exit(failures ? 1 : 0);
