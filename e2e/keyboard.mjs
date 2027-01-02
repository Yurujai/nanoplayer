/*
 * Keyboard walk in three engines, starting **from the document**, not from a
 * programmatic focus(): that shortcut hid that WebKit does not tab into buttons.
 * See docs/browser-quirks.md#webkit-tab.
 *
 * Required of each engine:
 *   - all: the player container is reachable from the document (where shortcuts land);
 *   - all: focus can LEAVE the player (WCAG 2.1.2);
 *   - Chromium and Firefox: every control reachable one by one.
 *
 *   node keyboard.mjs --serve ../demo/dist
 *   node keyboard.mjs http://127.0.0.1:5180/
 */
import { chromium, firefox, webkit } from 'playwright';
import { serveSite } from './server.mjs';

const args = process.argv.slice(2);
let BASE_URL;
let server = null;

if (args[0] === '--serve') {
  server = await serveSite(5202, args[1]);
  BASE_URL = 'http://127.0.0.1:5202/';
} else {
  BASE_URL = args[0] ?? 'http://127.0.0.1:5180/';
}

let failures = 0;
const ok = (t) => console.log(`  ✓ ${t}`);
const fail = (t, d = '') => { console.log(`  ✗ ${t}${d ? ` — ${d}` : ''}`); failures++; };
const note = (t) => console.log(`  · ${t}`);

/** Walks the document with Tab and returns what receives focus. */
// Enough to go through the page's own links and buttons, the player, and out of it.
async function walk(page, steps = 40) {
  await page.evaluate(() => document.body.focus());
  const seen = [];
  for (let i = 0; i < steps; i++) {
    await page.keyboard.press('Tab');
    seen.push(await page.evaluate(() => {
      const a = document.activeElement;
      if (!a || a === document.body) return { what: 'body', inside: false, root: false };
      return {
        what: a.getAttribute('aria-label') || a.tagName.toLowerCase(),
        inside: !!a.closest('.sa'),
        root: a.classList?.contains('sa') ?? false,
      };
    }));
  }
  return seen;
}

const CONTROLS = ['Seek', 'Mute', 'Volume', 'Settings', 'Full screen'];

for (const [name, engine] of [['Chromium', chromium], ['Firefox', firefox], ['WebKit', webkit]]) {
  console.log(`\n[${name}] Tab walk from the document`);
  let browser;
  try {
    browser = await engine.launch();
  } catch (error) {
    fail(`${name} could not be launched`, String(error).slice(0, 80));
    continue;
  }
  const page = await browser.newPage();
  await page.goto(new URL('video/', BASE_URL).href, { waitUntil: 'load' });
  await page.waitForTimeout(500);

  const covered = (await walk(page)).filter((v) => v.inside && !v.root).map((v) => v.what);
  if (covered.every((what) => what === 'Play video')) ok('behind the poster, no hidden control takes the focus');
  else fail('the focus goes through controls the poster covers', covered.join(', '));

  await page.focus('.sa__poster-play');
  await page.keyboard.press('Enter');
  const kept = await page.evaluate(() => !!document.activeElement?.closest('.sa'));
  if (kept) ok('pressing play keeps the focus in the player');
  else fail('pressing play drops the focus out of the player');
  await page.waitForFunction(() => document.querySelector('.sa video')?.currentTime > 0.2);
  // Paused, so that the bar stays and Space below starts it again.
  await page.keyboard.press('Space');
  await page.waitForFunction(() => [...document.querySelectorAll('.sa video')].every((v) => v.paused));

  await page.evaluate(() => document.activeElement?.blur());
  const seen = await walk(page);
  note('order: ' + seen.map((v) => v.what).join(' → '));

  if (seen.some((v) => v.root)) ok('the player container is reachable');
  else fail('the container is NOT reachable with Tab from the document');

  const enters = seen.findIndex((v) => v.inside);
  if (enters < 0) {
    // Focus never gets in, so there is nothing to escape: the failure is the one above.
    note('focus never enters the player; leaving it cannot be evaluated');
  } else if (seen.slice(enters).some((v) => !v.inside)) {
    ok('focus can leave the player');
  } else {
    fail('focus does NOT leave the player: possible keyboard trap');
  }

  const inside = seen.filter((v) => v.inside).map((v) => v.what);
  const missing = CONTROLS.filter((c) => !inside.includes(c));
  if (missing.length === 0) {
    ok('every control is reachable one by one');
  } else if (name !== 'WebKit') {
    fail('controls not reachable', missing.join(', '));
  } else {
    note(`WebKit does not tab to ${missing.length} controls (a system setting, not the player)`);
    note('that is why the container is required: shortcuts land there');
  }

  if (name !== 'WebKit') {
    await page.evaluate(() => document.querySelector('.sa')?.focus());
    await page.keyboard.press('Space');
    await page.waitForTimeout(1200);
    const playing = await page.evaluate(() =>
      [...document.querySelectorAll('.sa video')].some((v) => !v.paused));
    if (playing) ok('Space on the container starts playback');
    else fail('Space on the container does not start playback');
  }

  await browser.close();
}

server?.close();
console.log(failures === 0 ? '\nAll good.\n' : `\n${failures} failure(s).\n`);
process.exit(failures === 0 ? 0 : 1);
