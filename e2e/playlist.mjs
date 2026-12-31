/*
 * A playlist moving on by itself, in real browsers.
 *
 * Safari lets a video start with sound on its own if the one before reached the
 * end of its file. A trimmed one stops earlier, and the next was refused: the
 * viewer had to press play again (docs/browser-quirks.md#webkit-next-video).
 *
 * The page reports through the console. Playwright's `evaluate` counts as a user
 * gesture, so asking the page anything would grant what is being tested.
 *
 *   node playlist.mjs        needs `pnpm build` first
 */
import { chromium, firefox, webkit } from 'playwright';
import { serve } from './server.mjs';

const PAGE = `<!doctype html><meta charset="utf-8"><div id="player" style="width:640px"></div>
<script src="/sweetamp.js"></script>
<script>
  const mp4 = (n) => [{ src: '/' + n + '.mp4', type: 'video/mp4' }];
  const film = { id: 'film', role: 'presenter', audio: true, sources: mp4('film') };
  const notes = { id: 'notes', role: 'presentation', audio: false, sources: mp4('notes') };
  const item = (id, start, end, streams, more) => ({ id, title: id, streams,
    annotations: [{ kind: 'trim', start, end }], ...more });
  const list = SweetAmp.createPlaylist('#player', {
    lang: 'en', plugins: { resume: false },
    // The first outlasts the permission the press of play gives to the whole page.
    items: [item('one', 5, 13, [film]), item('two', 12, 18, [film, notes]),
      item('three', 24, 30, [film], { intro: { sources: mp4('intro') } })],
  });
  const watch = () => {
    const { player } = list, id = list.index + 1;
    player.on('error', ({ error }) => console.log('error', id, error.code));
  };
  list.onChange(watch); watch();
  setInterval(() => console.log('state', JSON.stringify({ item: list.index + 1, state: list.player.state,
    phase: document.querySelector('#player').dataset.phase, at: list.player.currentTime,
    sound: [...document.querySelectorAll('#player video')].filter((v) => !v.paused && !v.muted).length,
    videos: document.querySelectorAll('#player video').length })), 200);
</script>`;

const server = await serve(5206, (path) => {
  if (path === '/') return { html: PAGE };
  const file = path === '/sweetamp.js' ? '../packages/sweetamp/dist/sweetamp.min.js' : `../demo/public/film${path}`;
  return new URL(file, import.meta.url);
});

let failures = 0;
const results = await Promise.all([['Chromium', chromium], ['Firefox', firefox], ['WebKit', webkit]].map(async ([name, engine]) => {
  const lines = [`\n[${name}] three trimmed videos, one press of play`];
  const check = (cond, text, detail) => {
    lines.push(`  ${cond ? '✓' : '✗'} ${text}${cond || !detail ? '' : ` — ${detail}`}`);
    if (!cond) failures++;
  };
  const browser = name === 'Chromium'
    ? await engine.launch({ channel: 'chrome' }).catch(() => engine.launch())
    : await engine.launch();
  const page = await browser.newPage();
  const seen = [];
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    const [kind, ...rest] = m.text().split(' ');
    if (kind === 'state') seen.push(JSON.parse(rest.join(' ')));
    if (kind === 'error') errors.push(rest.join(' '));
  });
  await page.goto('http://127.0.0.1:5206/');
  await page.click('#player .sa__poster-play');

  const playing = (item, phase) => seen.some((s) => s.item === item && s.state === 'active'
    && s.phase === phase && s.sound === 1 && s.at > 1);
  const until = async (done) => {
    for (let t = 0; t < 15000 && !done() && !errors.length; t += 100) await new Promise((r) => setTimeout(r, 100));
    return done();
  };
  const last = () => JSON.stringify(seen.at(-1));
  check(await until(() => playing(1)), 'the first plays with sound', last());
  check(await until(() => playing(2)), 'the second starts on its own, with sound', last());
  check(await until(() => seen.some((s) => s.item === 3 && s.phase === 'intro' && s.state === 'active')),
    'so does the third, with its intro', last());
  check(await until(() => playing(3, 'main')), 'and its content after the intro', last());
  check(Math.max(...seen.map((s) => s.videos)) <= 2, 'nothing is left over from one to the next');
  check(errors.length === 0, 'no errors', errors.join(' | '));
  await browser.close();
  return lines.join('\n');
}));

server.close();
console.log(results.join('\n'));
console.log(failures ? `\n${failures} failure(s).` : '\nAll good.');
process.exit(failures ? 1 : 0);
