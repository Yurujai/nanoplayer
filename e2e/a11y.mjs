/**
 * Accessibility check in a real browser, blocking in CI: axe-core's WCAG 2.1
 * A/AA rules plus keyboard-only operation. axe catches about a third of real
 * problems: passing does not replace a screen reader review.
 *
 *   node a11y.mjs http://127.0.0.1:5180/     (dev server)
 *   node a11y.mjs --serve ../demo/dist       (static build, what CI uses)
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { serveSite } from './server.mjs';

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const args = process.argv.slice(2);
let server = null;
let BASE_URL;
if (args[0] === '--serve') {
  const root = args[1];
  if (!root) { console.error('Missing the directory to serve'); process.exit(2); }
  server = await serveSite(5199, root);
  BASE_URL = 'http://127.0.0.1:5199/';
  console.log(`Serving ${root}`);
} else {
  BASE_URL = args[0] ?? 'http://127.0.0.1:5180/';
}

const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'];

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

const problems = [];
const fail = (m) => { problems.push(m); console.log('  ✗ ' + m); };
const ok = (m) => console.log('  ✓ ' + m);

async function audit(label) {
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(
    (tags) => window.axe.run(document, { runOnly: { type: 'tag', values: tags } }),
    RULES,
  );
  const serious = r.violations.filter((v) => v.impact !== 'minor');
  console.log(`\n[axe] ${label}: ${r.passes.length} rules passed, ${r.violations.length} violated`);
  for (const v of r.violations) {
    const line = `${v.id} (${v.impact}) — ${v.help} · ${v.nodes.length} node(s)`;
    if (serious.includes(v)) fail(`${label}: ${line}`);
    else console.log('  · ' + line + '  [minor]');
    for (const n of v.nodes.slice(0, 2)) console.log(`      ${n.html.slice(0, 110)}`);
  }
  if (r.violations.length === 0) ok(`${label}: no violations`);
}

await page.goto(BASE_URL, { waitUntil: 'load' });
await audit('home page');
await page.click('[data-press="panel-transcript"]');
await page.waitForSelector('.sa video');
await page.waitForSelector('.sa-transcript__cue');
await audit('home page, playing with the transcript open');

for (const path of ['live/', 'playlist/', 'bench/', 'manifest/', 'frameworks/', 'analytics/', 'api/', 'guides/', 'help/']) {
  await page.goto(new URL(path, BASE_URL).href, { waitUntil: 'load' });
  const ready = {
    'bench/': '#stage', 'frameworks/': '[data-copy]', 'api/': '#events', 'guides/': '[data-copy]', 'help/': '#codes',
  }[path] ?? '#player .sa__poster-play';
  await page.waitForSelector(ready);
  await audit(path);
}

const DEMO_URL = new URL('video/', BASE_URL).href;
console.log(`Auditing ${DEMO_URL}\n`);
await page.goto(DEMO_URL, { waitUntil: 'load' });

await audit('initial state (poster)');

const posterButton = await page.evaluate(() => {
  const b = document.querySelector('.sa__poster-play');
  return b ? { tag: b.tagName.toLowerCase(), label: b.getAttribute('aria-label') } : null;
});
if (posterButton?.tag === 'button' && posterButton.label) {
  ok(`the poster button is accessible ("${posterButton.label}")`);
} else {
  fail('the poster play button is not a button with an accessible name');
}

const mp4Before = await page.evaluate(() => performance.getEntriesByType('resource')
  .filter((r) => r.name.endsWith('.mp4')).length);
if (mp4Before === 0) ok('no video downloaded while the poster is showing');
else fail(`${mp4Before} video requests before any interaction`);

await page.click('.sa__poster-play');
await page.waitForFunction(() => document.querySelectorAll('.sa video').length > 0,
  null, { timeout: 20000 });
await page.waitForTimeout(1200);
await page.hover('#player');

await audit('with the control bar');

/* --- settings menu, open -------------------------------------------------- */

// Menu semantics only exist while it is open.
await page.evaluate(() => document.querySelector('.sa__btn--settings')?.focus());
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
await audit('settings menu open');

console.log('\n[menu] WAI-ARIA menu button pattern');
const menuRole = await page.evaluate(() =>
  document.querySelector('.sa__menu [role="menu"]') !== null);
if (menuRole) ok('the container declares role="menu"');
else fail('the menu does not declare role="menu"');

const expanded = await page.evaluate(() =>
  document.querySelector('.sa__btn--settings')?.getAttribute('aria-expanded'));
if (expanded === 'true') ok('aria-expanded reflects that it is open');
else fail(`aria-expanded is "${expanded}" with the menu open`);

const focusInside = await page.evaluate(() =>
  !!document.activeElement?.closest('.sa__menu'));
if (focusInside) ok('focus enters the menu when it opens');
else fail('focus did not enter the menu');

const tabbables = await page.evaluate(() =>
  [...document.querySelectorAll('.sa__menu [role^="menuitem"]')]
    .filter((el) => el.tabIndex === 0).length);
if (tabbables === 1) ok('only one menu item is tabbable (roving tabindex)');
else fail(`${tabbables} menu items are tabbable; should be 1`);

await page.keyboard.press('ArrowDown');
const moved = await page.evaluate(() =>
  document.activeElement?.getAttribute('aria-label'));
if (moved) ok(`arrows move focus (now on "${moved}")`);
else fail('arrows do not move focus inside the menu');

await page.keyboard.press('Enter');
await page.waitForTimeout(250);
const checked = await page.evaluate(() =>
  document.querySelectorAll('.sa__menu [role="menuitemradio"][aria-checked="true"]').length);
if (checked === 1) ok('the active option is marked with aria-checked');
else fail(`${checked} options marked with aria-checked; should be 1`);

const clip = await page.evaluate(() => {
  const m = document.querySelector('.sa__menu');
  const sa = document.querySelector('.sa');
  const a = m.getBoundingClientRect(), b = sa.getBoundingClientRect();
  return { overflows: a.top < b.top - 1, height: Math.round(a.height) };
});
if (!clip.overflows) ok(`the menu fits inside the player (${clip.height}px)`);
else fail('the menu overflows the player and is clipped by overflow:hidden');

await page.keyboard.press('Escape');
await page.keyboard.press('Escape');
await page.waitForTimeout(250);
const focusBack = await page.evaluate(() =>
  document.activeElement?.classList.contains('sa__btn--settings'));
if (focusBack) ok('closing returns focus to the gear');
else fail('closing does not return focus to the button that opened the menu');

/* --- keyboard navigation -------------------------------------------------- */

console.log('\n[keyboard] Tab walk');
const focused = async () => page.evaluate(() => {
  const a = document.activeElement;
  if (!a) return null;
  return { tag: a.tagName.toLowerCase(), label: a.getAttribute('aria-label'), inside: !!a.closest('.sa') };
});

await page.evaluate(() => document.querySelector('.sa')?.focus());
const reached = [];
// A ceiling, not the expected count: the walk stops on leaving the player, and
// each plugin button adds a stop.
for (let i = 0; i < 20; i++) {
  await page.keyboard.press('Tab');
  const f = await focused();
  if (!f?.inside) break;
  reached.push(`${f.tag}[${f.label ?? 'no label'}]`);
}
console.log('  reached: ' + (reached.join(', ') || 'none'));

const EXPECTED = ['Pause', 'Mute', 'Volume', 'Seek', 'Full screen'];
for (const e of EXPECTED) {
  if (reached.some((a) => a.includes(e))) ok(`"${e}" is reachable with Tab`);
  else fail(`"${e}" is NOT reachable with Tab`);
}

/* --- what a plugin adds --------------------------------------------------- */

// Plugins declare and the UI builds, so their controls obey the same rules.
console.log('\n[plugins] contributed controls meet the same contract');
const pluginControl = await page.evaluate(() => {
  const b = document.querySelector('[data-control]');
  if (!b) return null;
  return {
    id: b.dataset.control,
    tag: b.tagName.toLowerCase(),
    label: b.getAttribute('aria-label'),
    pressed: b.getAttribute('aria-pressed'),
  };
});
if (!pluginControl) {
  fail('no plugin added a control to the bar: the contract cannot be checked');
} else {
  if (pluginControl.tag === 'button') ok(`"${pluginControl.id}" is a native <button>`);
  else fail(`"${pluginControl.id}" is not a <button>: it loses native role and keyboard`);

  if (pluginControl.label) ok(`"${pluginControl.id}" has an accessible name ("${pluginControl.label}")`);
  else fail(`"${pluginControl.id}" has no accessible name`);

  if (pluginControl.pressed !== null) ok(`"${pluginControl.id}" exposes aria-pressed`);
  else fail(`"${pluginControl.id}" is a toggle without aria-pressed`);

  if (reached.some((a) => a.includes(pluginControl.label))) ok(`"${pluginControl.id}" is reachable with Tab`);
  else fail(`"${pluginControl.id}" is NOT reachable with Tab`);
}

/* --- keyboard operation --------------------------------------------------- */

console.log('\n[keyboard] shortcuts');
await page.evaluate(() => document.querySelector('.sa')?.focus());

await page.keyboard.press('Space');
await page.waitForTimeout(700);
const paused = await page.evaluate(() => document.querySelector('.sa video')?.paused);
if (paused) ok('Space pauses playback');
else fail('Space did not pause playback');
await page.keyboard.press('Space');
await page.waitForTimeout(500);

const before = await page.evaluate(() => document.querySelector('.sa video').currentTime);
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(400);
const after = await page.evaluate(() => document.querySelector('.sa video').currentTime);
if (after > before + 3) ok('Right arrow seeks forward');
else fail(`Right arrow did not seek (${before.toFixed(2)} → ${after.toFixed(2)})`);

await page.keyboard.press('m');
await page.waitForTimeout(200);
const muted = await page.evaluate(() =>
  document.querySelector('.sa__volume input').value === '0');
if (muted) ok('M mutes');
else fail('M did not mute');

/* --- focus is not lost ---------------------------------------------------- */

console.log('\n[focus] the bar does not hide with focus inside');
await page.evaluate(() => document.querySelector('.sa__bar button')?.focus());
await page.waitForTimeout(3200);   // longer than the inactivity timeout
const visible = await page.evaluate(() => {
  const bar = document.querySelector('.sa__bar');
  return Number(getComputedStyle(bar).opacity) > 0.5;
});
if (visible) ok('the bar stays visible with focus inside');
else fail('the bar hid with focus inside: the control in use is lost from sight');

/* --- what axe does not measure ------------------------------------------- */

const fresh = async (width) => {
  const p = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: 'light' });
  await p.goto(DEMO_URL, { waitUntil: 'load' });
  await p.click('.sa__poster-play');
  await p.waitForFunction(() => document.querySelector('.sa video')?.currentTime > 0.3);
  return p;
};
const luminance = ([r, g, b]) => {
  const f = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};
const atLeast = (what, ratio, minimum) =>
  (ratio >= minimum ? ok : fail)(`${what}: ${ratio.toFixed(1)}, at least ${minimum}`);

for (const width of [1280, 375]) {
  console.log(`\n[contrast] over a white picture, ${width} px wide`);
  const p = await fresh(width);
  await p.addStyleTag({ content: '.sa__stage,.sa__stage *{background:#fff!important}.sa__stage video{visibility:hidden}.sa__overlay--captions{display:none!important}' });
  // Still, or the dot moves on between the picture and the measure.
  // With the keyboard, which also keeps the bar from hiding.
  await p.focus('.sa__bar [aria-label="Pause"]');
  await p.keyboard.press('Enter');
  await p.keyboard.press('5');
  await p.waitForTimeout(400);
  const png = (await p.screenshot()).toString('base64');
  const seen = await p.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const pixel = (x, y) => [...ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(0, 3);
    const bar = document.querySelector('.sa__row--progress .sa__range').getBoundingClientRect();
    const line = document.querySelector('.sa__row--progress').getBoundingClientRect();
    const time = document.querySelector('.sa__time').getBoundingClientRect();
    const middle = line.top + line.height / 2;
    // The dot is the accent's brightest spot along the bar: look where it must be.
    const at = bar.left + 6.5 + (bar.width - 13) * Number(document.querySelector('.sa__row--progress .sa__range').value);
    const color = getComputedStyle(document.querySelector('.sa__time')).color.match(/[\d.]+/g).map(Number);
    const behind = pixel(time.left + 2, time.top + time.height / 2);
    const alpha = color[3] ?? 1;
    return {
      time: color.slice(0, 3).map((c, i) => c * alpha + behind[i] * (1 - alpha)), behind,
      track: pixel(bar.left + bar.width * 0.9, middle), above: pixel(bar.left + bar.width * 0.9, line.top - 4),
      dot: pixel(at, middle - 3.5), aboveDot: pixel(at, middle - 9),
    };
  }, png);
  atLeast('the time', contrast(seen.time, seen.behind), 4.5);
  atLeast('the progress bar', contrast(seen.track, seen.above), 3);
  atLeast('the dot that marks the position', contrast(seen.dot, seen.aboveDot), 3);

  console.log(`\n[EN 301 549, 7.3] as near as play, ${width} px wide`);
  for (const id of ['captions', 'descriptions']) {
    const there = await p.evaluate((x) => !!document.querySelector(`.sa__bar [data-control="${x}"]`)?.offsetWidth, id);
    if (there) ok(`"${id}" is in the bar`);
    else fail(`"${id}" is not in the bar: it takes more steps than play`);
  }
  await p.close();
}

{
  console.log('\n[focus] the ring of the player on a light page');
  const p = await fresh(1280);
  await p.keyboard.press('Tab');
  await p.focus('.sa');
  const edge = await p.evaluate(() => {
    const style = getComputedStyle(document.querySelector('.sa'));
    const rgb = (c) => c.match(/[\d.]+/g).slice(0, 3).map(Number);
    return { shadow: style.boxShadow === 'none' ? null : rgb(style.boxShadow), ring: rgb(style.outlineColor), page: rgb(getComputedStyle(document.body).backgroundColor) };
  });
  if (edge.shadow) {
    atLeast('its dark edge against the page', contrast(edge.shadow, edge.page), 3);
    atLeast('the ring against its dark edge', contrast(edge.ring, edge.shadow), 3);
  } else fail('the ring has no dark edge, and is nearly invisible on a light page');

  console.log('\n[WCAG 1.4.13] the label over the progress bar');
  const tip = () => p.evaluate(() => !document.querySelector('.sa__tip').hidden);
  const bar = await p.locator('.sa__row--progress .sa__range').boundingBox();
  const over = [bar.x + bar.width / 2, bar.y + bar.height / 2];
  await p.mouse.move(...over);
  if (await tip()) ok('shows on hover');
  else fail('does not show on hover');
  await p.mouse.move(over[0], over[1] - 40, { steps: 20 });
  if (await tip()) ok('the pointer can go over it');
  else fail('it goes away when the pointer reaches it');
  await p.keyboard.press('Escape');
  if (!(await tip())) ok('Escape closes it');
  else fail('Escape does not close it');
  await p.close();
}

{
  console.log('\n[touch] the progress bar takes more than its line');
  const p = await fresh(375);
  await p.focus('.sa__bar [aria-label="Pause"]');
  await p.keyboard.press('Enter');
  const line = await p.locator('.sa__row--progress').boundingBox();
  const middle = line.y + line.height / 2;
  const taken = await p.evaluate(([x, from]) => Array.from({ length: 60 }, (_, i) => from + i)
    .filter((y) => document.elementFromPoint(x, y)?.matches('.sa__row--progress .sa__range')).length,
  [line.x + line.width * 0.7, middle - 30]);
  atLeast('its height, in pixels', taken, 24);
  await p.mouse.click(line.x + line.width * 0.7, line.y - 9);
  const at = await p.evaluate(() => Number(document.querySelector('.sa__row--progress .sa__range').value));
  if (Math.abs(at - 0.7) < 0.05) ok('a little above the line, it seeks there');
  else fail(`a little above the line, it does not seek (${at})`);
  await p.close();
}

{
  console.log('\n[forced colours] what has played can be told from what has not');
  const p = await fresh(1280);
  await p.emulateMedia({ forcedColors: 'active' });
  await p.focus('.sa__bar [aria-label="Pause"]');
  await p.keyboard.press('Enter');
  await p.keyboard.press('5');
  await p.waitForTimeout(400);
  const line = await p.locator('.sa__row--progress').boundingBox();
  const png = (await p.screenshot({ clip: { ...line, y: line.y - 6, height: line.height + 12 } })).toString('base64');
  const seen = await p.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const pixel = (x, y) => [...ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(0, 3);
    const middle = image.height / 2;
    const column = (x) => Array.from({ length: image.height }, (_, y) => pixel(x, y));
    const at = Number(document.querySelector('.sa__row--progress .sa__range').value);
    return {
      played: pixel(image.width * 0.1, middle), left: pixel(image.width * 0.9, middle),
      behind: pixel(image.width * 0.9, 1), edge: column(image.width * 0.9),
      dot: pixel(6.5 + (image.width - 13) * at, middle),
    };
  }, png);
  atLeast('the part played against the rest', contrast(seen.played, seen.left), 3);
  atLeast('the dot against the rest', contrast(seen.dot, seen.left), 3);
  atLeast('the edge of the line', Math.max(...seen.edge.map((c) => contrast(c, seen.behind))), 3);
  await p.close();
}

/* --- verdict -------------------------------------------------------------- */

await browser.close();
server?.close();
console.log('\n' + '─'.repeat(66));
if (problems.length === 0) {
  console.log('ACCESSIBILITY: no automatable problems found.');
  console.log('Reminder: axe covers ~1/3 of real problems. A screen reader');
  console.log('review is still needed.');
} else {
  console.log(`ACCESSIBILITY: ${problems.length} problem(s):`);
  for (const p of problems) console.log('  · ' + p);
}
console.log('─'.repeat(66) + '\n');
process.exit(problems.length ? 1 : 0);
